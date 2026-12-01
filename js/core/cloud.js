/* ============================================================
   js/core/cloud.js
   The Supabase adapter.

   The rest of the app is written against a synchronous in-memory object (`db`)
   plus a handful of functions in core/store.js. Rather than rewriting 60 view
   modules to be async, this module keeps that shape and does the talking:

     boot      initCloud()   → restore session, work out the role
               hydrate(db)   → pull the rows this role may read into `db`
     writes    persist(db)   → diff `db` against the last synced snapshot and
                               push only what changed (insert / update / delete)
     actions   placeOrder()  → RPC, prices computed by the database
               trackOrder()  → RPC, requires code + phone
     auth      staffSignIn / customerSignIn / customerSignUp / signOut

   If Supabase is not configured — or the network is down — every function here
   is skipped and the app stays in demo mode on localStorage.
   ============================================================ */
import { SUPABASE_URL, SUPABASE_ANON_KEY, SYNC_TABLES, COLUMNS, ROLE_TABLES } from '../config/supabase.config.js';

let client = null;
let ready = false;
let sdkPromise = null;

/** Live state, read by the UI to show which mode the app is in. */
export const cloud = {
  configured: Boolean(SUPABASE_URL && SUPABASE_ANON_KEY),
  status: 'demo',        // demo | connecting | live | offline | error
  role: null,            // 'staff' | 'admin' | 'customer' | null
  profile: null,
  customerId: null,
  lastError: '',
};

/** How the store talks to us. `cloud.mode` is the flag everything keys off. */
export function isCloud() {
  return cloud.status === 'live';
}

// ---------------------------------------------------------------- SDK
// The Supabase bundle is vendored in assets/vendor/supabase.js and loaded on
// demand, so the demo build stays tiny and nothing breaks when offline.
function loadSdk() {
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && window.supabase?.createClient) return resolve(window.supabase);
    const script = document.createElement('script');
    script.src = new URL('../../assets/vendor/supabase.js', import.meta.url).href;
    script.async = true;
    script.onload = () => window.supabase?.createClient
      ? resolve(window.supabase)
      : reject(new Error('Supabase SDK loaded but createClient is missing.'));
    script.onerror = () => reject(new Error('Could not load the Supabase SDK.'));
    document.head.appendChild(script);
  });
  return sdkPromise;
}

function getClient() {
  if (!client) throw new Error('Supabase client is not ready.');
  return client;
}

// ---------------------------------------------------------------- boot
/**
 * Restore any existing Supabase session and work out the role.
 * Returns true when the app should run against the live database.
 */
export async function initCloud() {
  if (!cloud.configured) { cloud.status = 'demo'; return false; }

  cloud.status = 'connecting';
  try {
    const sdk = await loadSdk();
    client = sdk.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });

    const { data: { session } } = await client.auth.getSession();
    if (session?.user) await resolveRole(session.user);

    cloud.status = 'live';
    ready = true;
    return true;
  } catch (error) {
    cloud.status = 'offline';
    cloud.lastError = error.message || String(error);
    console.warn('Supabase unavailable, staying in demo mode:', error);
    return false;
  }
}

/** Work out whether the signed-in auth user is staff, admin or a customer. */
async function resolveRole(authUser) {
  cloud.role = null;
  cloud.profile = null;
  cloud.customerId = null;
  if (!authUser) return null;

  const { data: profile, error: profileError } = await client
    .from('profiles').select('id, full_name, email, role').eq('id', authUser.id).maybeSingle();

  if (!profileError && profile) {
    cloud.role = profile.role === 'admin' ? 'admin' : 'staff';
    cloud.profile = profile;
    return cloud.role;
  }

  const { data: customerRow } = await client
    .from('customers').select('id, name, email').eq('auth_user_id', authUser.id).maybeSingle();

  if (customerRow) {
    cloud.role = 'customer';
    cloud.customerId = customerRow.id;
    return cloud.role;
  }

  return null;
}

export function currentRole() {
  return cloud.role;
}

// ---------------------------------------------------------------- reads
const asList = table => (table === 'settings' ? 'settings' : table);

/** Convert a profiles row into the shape the UI expects for db.users. */
function profileToUser(p) {
  return {
    id: p.id,
    full_name: p.full_name,
    email: p.email,
    role: p.role,
    is_demo: false,
    created_at: p.created_at,
    password: '',           // never leaves the server
  };
}

/**
 * Pull the rows this role is allowed to read into the in-memory db object.
 * Permissions are enforced by Postgres; a table the role cannot read simply
 * comes back as an error and is skipped, so anon boots fine.
 */
export async function hydrate(db) {
  if (!isCloud()) return false;
  // Admins read everything staff can (RLS still decides what they actually get).
  const roleKey = cloud.role === 'admin' ? 'staff' : (cloud.role || 'anon');
  const tables = ROLE_TABLES[roleKey] || ROLE_TABLES.anon;
  const results = await Promise.all(tables.map(table =>
    getClient().from(table).select('*').then(
      ({ data, error }) => ({ table, rows: data || [], error }),
      error => ({ table, rows: [], error }),
    )));

  for (const { table, rows, error } of results) {
    if (error) { console.warn(`[growtech] could not load ${table}:`, error.message); continue; }

    if (table === 'settings') {
      if (rows[0]) Object.assign(db.settings, rows[0]);
    } else if (table === 'profiles') {
      db.users = rows.map(profileToUser);
    } else if (table === 'variety_stock') {
      // Anon cannot see batch rows, so synthesise the availability the UI needs.
      db.stock = rows;
      if (cloud.role !== 'staff' && cloud.role !== 'admin') {
        db.batches = rows.map(s => ({
          id: `stock-${s.variety_id}`,
          variety_id: s.variety_id,
          quantity_available: (s.trays_ready || 0) + (s.trays_growing || 0),
          quantity_sown: (s.trays_ready || 0) + (s.trays_growing || 0),
          status: (s.trays_ready || 0) > 0 ? 'ready' : 'growing',
          expected_ready_date: s.next_ready_date || null,
          date_sown: null,
          batch_code: '',
        }));
      }
    } else {
      db[table] = rows;
    }
  }

  // dates come back as ISO strings / Date objects depending on PostgREST
  normaliseDates(db);
  takeSnapshot(db);
  return true;
}

const DATE_FIELDS = {
  orders: ['delivery_date', 'created_at', 'updated_at'],
  batches: ['date_sown', 'expected_ready_date', 'created_at', 'updated_at'],
  tray_loans: ['date_issued', 'due_date', 'date_returned', 'created_at', 'updated_at'],
  customers: ['created_at', 'updated_at'],
  order_events: ['created_at'],
  tray_deposit_events: ['created_at'],
  customer_requests: ['created_at', 'resolved_at', 'updated_at'],
};

function toDay(value) {
  if (!value) return value;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function normaliseDates(db) {
  for (const [table, fields] of Object.entries(DATE_FIELDS)) {
    const rows = db[table];
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      for (const field of fields) {
        if (row[field] === undefined || row[field] === null) continue;
        // calendar days stay YYYY-MM-DD; timestamps keep their full value
        row[field] = field.startsWith('date_') || field === 'due_date' ? toDay(row[field]) : row[field];
      }
    }
  }
}

// ---------------------------------------------------------------- writes
/** Last known server state, used to compute the smallest possible write set. */
const snapshot = new Map();   // table -> Map(id -> JSON string)

export function takeSnapshot(db) {
  for (const table of SYNC_TABLES) {
    const map = new Map();
    if (table === 'settings') {
      map.set(db.settings?.id || 'default', JSON.stringify(pick(table, db.settings || {})));
    } else {
      for (const row of db[table] || []) map.set(row.id, JSON.stringify(pick(table, row)));
    }
    snapshot.set(table, map);
  }
}

function pick(table, row) {
  const cols = COLUMNS[table] || Object.keys(row);
  const out = {};
  for (const col of cols) {
    if (row[col] !== undefined) out[col] = row[col];
  }
  if (table !== 'settings' && out.id === undefined) out.id = row.id;
  return out;
}

let flushing = null;
let pendingAgain = false;

/**
 * Push local changes to Postgres. Safe to call often: calls are serialised and
 * coalesced, and only rows that actually changed are sent.
 */
export function persist(db) {
  if (!isCloud()) return Promise.resolve();
  if (flushing) { pendingAgain = true; return flushing; }

  flushing = (async () => {
    const problems = [];
    for (const table of SYNC_TABLES) {
      try { await syncTable(table, db, problems); }
      catch (error) { problems.push(`${table}: ${error.message}`); }
    }
    // Re-baseline: without this, the next save would try to insert the same
    // row again because the snapshot still predates the successful write.
    takeSnapshot(db);
    flushing = null;
    if (pendingAgain) { pendingAgain = false; return persist(db); }
    if (problems.length) {
      console.warn('[growtech] some changes did not reach the server:', problems);
      cloud.lastError = problems.join(' · ');
      throw new Error(problems.join('\n'));
    }
  })();

  return flushing;
}

async function syncTable(table, db, problems) {
  const previous = snapshot.get(table) || new Map();
  const current = new Map();

  const rows = table === 'settings' ? [db.settings].filter(Boolean) : (db[table] || []);
  for (const row of rows) current.set(table === 'settings' ? (row.id || 'default') : row.id, pick(table, row));

  const inserts = [];
  const updates = [];
  const deletes = [];

  for (const [id, payload] of current) {
    const before = previous.get(id);
    if (!before) inserts.push(payload);
    else if (before !== JSON.stringify(payload)) updates.push(payload);
  }
  for (const id of previous.keys()) {
    if (!current.has(id)) deletes.push(id);
  }

  if (!inserts.length && !updates.length && !deletes.length) return;

  const api = getClient();

  if (inserts.length) {
    const { data, error } = await api.from(table).insert(inserts).select();
    if (error) { problems.push(`${table} insert: ${error.message}`); return; }
    // Adopt server-generated values (public_code, batch_code, loan_reference,
    // created_at …) so the UI and the next snapshot agree with Postgres.
    if (table !== 'settings' && Array.isArray(data)) {
      for (const serverRow of data) {
        const local = (db[table] || []).find(r => r.id === serverRow.id);
        if (local) Object.assign(local, serverRow);
      }
    }
  }

  for (const payload of updates) {
    const patch = { ...payload };
    const id = patch.id;
    delete patch.id;
    const { error } = await api.from(table).update(patch).eq('id', id);
    if (error) problems.push(`${table} update ${id}: ${error.message}`);
  }

  for (const id of deletes) {
    const { error } = await api.from(table).delete().eq('id', id);
    if (error) problems.push(`${table} delete ${id}: ${error.message}`);
  }
}

// ---------------------------------------------------------------- auth
function authError(error) {
  const message = String(error?.message || error || '');
  if (/invalid login credentials/i.test(message)) return 'That email and password do not match. Check your details and try again.';
  if (/email not confirmed/i.test(message)) return 'Confirm your email address first — check your inbox for the link.';
  if (/user already registered/i.test(message)) return 'That email already has an account. Sign in instead.';
  if (/rate limit|too many/i.test(message)) return 'Too many attempts. Wait a minute and try again.';
  return message || 'Sign-in could not be completed.';
}

/**
 * Staff sign-in. Supabase Auth authenticates; the profiles table decides whether
 * this person is nursery staff at all.
 */
export async function staffSignIn(email, password) {
  if (!cloud.configured) return { error: 'Supabase is not configured.' };
  try {
    if (!client) await initCloud();
    const { data, error } = await getClient().auth.signInWithPassword({
      email: String(email || '').trim(), password,
    });
    if (error) return { error: authError(error) };

    cloud.status = 'live';
    cloud.role = await resolveRole(data.user);
    if (!cloud.role || cloud.role === 'customer') {
      await getClient().auth.signOut();
      cloud.role = null; cloud.profile = null;
      return { error: 'That account is not part of the nursery team.' };
    }

    return { user: profileToUser({ ...cloud.profile, created_at: null }) };
  } catch (error) {
    return { error: authError(error) };
  }
}

/** Customer sign-in against the same auth system, resolved to a customers row. */
export async function customerSignIn(email, password) {
  if (!cloud.configured) return { error: 'Supabase is not configured.' };
  try {
    if (!client) await initCloud();
    const { data, error } = await getClient().auth.signInWithPassword({
      email: String(email || '').trim(), password,
    });
    if (error) return { error: authError(error) };

    cloud.status = 'live';
    cloud.role = await resolveRole(data.user);
    if (cloud.role !== 'customer') {
      await getClient().auth.signOut();
      cloud.role = null; cloud.customerId = null;
      return { error: 'That email is not linked to a customer account yet. Create one first.' };
    }
    return { customerId: cloud.customerId };
  } catch (error) {
    return { error: authError(error) };
  }
}

/**
 * Create a customer account: a Supabase Auth user, then a customers row linked
 * to it. The RPC refuses to claim a phone number that is already on file.
 */
export async function customerSignUp({ name, phone, email, password, location, sms, whatsapp }) {
  if (!cloud.configured) return { error: 'Supabase is not configured.' };
  try {
    if (!client) await initCloud();
    const api = getClient();

    const { data, error } = await api.auth.signUp({ email: String(email).trim(), password });
    if (error) return { error: authError(error) };

    if (!data.session) {
      return { needsConfirmation: true, email: String(email).trim() };
    }

    const { data: registered, error: rpcError } = await api.rpc('register_customer', {
      p_name: name, p_phone: phone, p_email: email, p_location: location,
      p_sms: Boolean(sms), p_whatsapp: Boolean(whatsapp),
    });
    if (rpcError) {
      // Roll the auth user back so the email can be reused after they fix the phone.
      await api.auth.signOut();
      return { error: rpcError.message };
    }

    cloud.role = 'customer';
    cloud.customerId = registered?.id || null;
    return { customerId: cloud.customerId };
  } catch (error) {
    return { error: authError(error) };
  }
}

export async function signOut() {
  cloud.role = null;
  cloud.profile = null;
  cloud.customerId = null;
  if (!client) return;
  try { await client.auth.signOut(); } catch (error) { console.warn('sign-out failed', error); }
}

// ---------------------------------------------------------------- RPCs
/** Anonymous order placement — the database prices it. */
export const placeOrder = payload =>
  getClient().rpc('place_order', { payload });

/** Tracking requires both the code and the phone used to order. */
export const trackOrder = (code, phone) =>
  getClient().rpc('track_order', { p_code: code, p_phone: phone });

/** Ask the database for the next code (used when staff start a new order). */
export const nextOrderCode = () =>
  getClient().rpc('next_order_code');

/** Admin-only: clear the optional sample trading history (migration 0003). */
export const resetDemoData = () =>
  getClient().rpc('reset_demo_data');
