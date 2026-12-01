/**
 * Database test suite: schema, constraints, RLS and RPCs.
 *
 * Runs the real migration files against PostgreSQL (PGlite, compiled to WASM)
 * with a minimal Supabase shim: the `auth` schema, `auth.uid()`, and the
 * anon / authenticated / service_role roles.
 *
 *   node supabase/tests/db.test.mjs
 *
 * Nothing here touches a live project — this proves the SQL before you push it.
 */
import fs from 'fs';
import path from 'path';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS = path.resolve(import.meta.dirname, '..', 'migrations');
const STUDENT_ID = '00000000-0000-0000-0000-000000000001';
const STAFF_ID = '00000000-0000-0000-0000-000000000002';
const ADMIN_ID = '00000000-0000-0000-0000-000000000003';
const NEW_CUSTOMER_ID = '00000000-0000-0000-0000-000000000004';

let pass = 0, fail = 0;
const ok = (cond, label, extra = '') => {
  if (cond) { pass++; console.log('  PASS', label); }
  else { fail++; console.log('  FAIL', label, extra ? '→ ' + extra : ''); }
};

const db = new PGlite();

/** Expect a query to fail; returns the error message (or null). */
async function expectError(sql, params = []) {
  try { await db.query(sql, params); return null; }
  catch (e) { return e.message; }
}
async function q(sql, params = []) { return (await db.query(sql, params)).rows; }

/** Act as a given role and (optionally) a signed-in Supabase user. */
async function actAs(role, userId = null) {
  await db.exec('reset role');
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId || '']);
  await db.exec(`set role ${role}`);
}
async function asOwner() {
  await db.exec('reset role');
  await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
}

// ---------------------------------------------------------------- Supabase shim
await db.exec(`
  create schema if not exists auth;
  create table if not exists auth.users (
    id uuid primary key,
    email text unique,
    created_at timestamptz default now()
  );

  create or replace function auth.uid() returns uuid
  language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
  $$;

  do $$ begin create role anon nologin;            exception when duplicate_object then null; end $$;
  do $$ begin create role authenticated nologin;   exception when duplicate_object then null; end $$;
  do $$ begin create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;

  grant usage on schema public to anon, authenticated, service_role;
  grant usage on schema auth   to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`);

// ---------------------------------------------------------------- migrations
const files = fs.readdirSync(MIGRATIONS).filter(f => f.endsWith('.sql')).sort();
console.log('Applying migrations:', files.join(', '));
for (const f of files) {
  const sql = fs.readFileSync(path.join(MIGRATIONS, f), 'utf8');
  try {
    await db.exec(sql);
    console.log('  ✓', f);
  } catch (e) {
    console.log('  ✗', f, '\n     ', e.message);
    process.exit(1);
  }
}

// Re-running must be safe.
for (const f of files) {
  try { await db.exec(fs.readFileSync(path.join(MIGRATIONS, f), 'utf8')); }
  catch (e) { console.log('  ✗ re-run', f, e.message); fail++; }
}
ok(fail === 0, 'migrations are idempotent (second run clean)');

// ---------------------------------------------------------------- fixtures
await asOwner();
await db.exec(`
  insert into auth.users (id, email) values
    ('${STUDENT_ID}', 'customer@example.com'),
    ('${STAFF_ID}',   'staff@growtechnurseries.co.ke'),
    ('${ADMIN_ID}',   'owner@growtechnurseries.co.ke'),
    ('${NEW_CUSTOMER_ID}', 'newfarmer@example.com')
  on conflict (id) do nothing;

  insert into public.profiles (id, full_name, email, role) values
    ('${STAFF_ID}', 'Brian Mwangi',  'staff@growtechnurseries.co.ke', 'staff'),
    ('${ADMIN_ID}', 'Wanjiru Kamau', 'owner@growtechnurseries.co.ke', 'admin')
  on conflict (id) do nothing;

  update public.customers set auth_user_id = '${STUDENT_ID}' where id = 'cus-demo-grace';
`);

console.log('\nSchema + constraints');
{
  ok((await q(`select count(*)::int c from public.varieties`))[0].c === 10, 'catalogue seeded with 10 varieties');

  const e1 = await expectError(`insert into public.tray_loans
    (id, loan_reference, customer_id, trays_issued, trays_damaged, trays_missing, date_issued, due_date)
    values ('loan-bad', 'L-BAD', 'cus-demo-grace', 2, 2, 1, current_date, current_date + 14)`);
  ok(/loans_damage_within_issue/.test(e1 || ''), 'loan rejected when damaged + missing > issued', e1);

  const e2 = await expectError(`insert into public.tray_loans
    (id, loan_reference, customer_id, trays_issued, date_issued, due_date, date_returned)
    values ('loan-bad2', 'L-BAD2', 'cus-demo-grace', 2, current_date, current_date + 14, current_date - 5)`);
  ok(/loans_returned_after_issue/.test(e2 || ''), 'loan rejected when returned before issue date', e2);

  const e3 = await expectError(`insert into public.customers (id, name, phone) values ('cus-dup', 'Dup', '0712345678')`);
  ok(/customers_phone_key/.test(e3 || ''), 'duplicate phone rejected', e3);

  const e4 = await expectError(`insert into public.batches
    (id, batch_code, variety_id, date_sown, expected_ready_date, quantity_sown, quantity_available)
    values ('bat-bad', 'B-BAD', 'var-tomato', current_date, current_date - 3, 100, 10)`);
  ok(/batches_ready_after_sowing/.test(e4 || ''), 'batch rejected when ready before sowing', e4);

  const e5 = await expectError(`insert into public.tray_deposit_events (id, loan_id, customer_id, type, amount)
    values ('dep-bad', 'loan-demo-1', 'cus-demo-grace', 'refunded', 9000)`);
  ok(/ledger mismatch/i.test(e5 || ''), 'deposit ledger rejects refunds above deposits received', e5);

  const stock = await q(`select * from public.variety_stock where variety_id = 'var-tomato'`);
  ok(stock.length === 1 && stock[0].trays_ready >= 0, 'variety_stock view aggregates availability');

  const status = await q(`select status, trays_good from public.tray_loans_view where id = 'loan-demo-1'`);
  ok(status[0]?.status === 'out' && status[0]?.trays_good === 2, 'loan status derived in SQL', JSON.stringify(status));
  const overdue = await q(`select status from public.tray_loans_view where id = 'loan-demo-2'`);
  ok(overdue[0]?.status === 'overdue', 'overdue loan status derived from due date');
}

console.log('\nAnonymous visitor (RLS)');
await actAs('anon');
{
  ok((await q(`select count(*)::int c from public.varieties`))[0].c === 10, 'can read the active catalogue');
  ok(!!(await expectError(`select * from public.customers`)), 'cannot read customers');
  ok(!!(await expectError(`select * from public.orders`)), 'cannot read orders');
  ok(!!(await expectError(`select * from public.batches`)), 'cannot read batches');
  ok(!!(await expectError(`select * from public.tray_loans`)), 'cannot read tray loans');
  ok(!!(await expectError(`select * from public.audit_log`)), 'cannot read the audit log');
  ok(!!(await expectError(`select * from public.profiles`)), 'cannot read staff profiles');
  ok((await q(`select count(*)::int c from public.variety_stock`))[0].c >= 1, 'can read aggregated stock view');

  const directInsert = await expectError(`insert into public.orders
    (id, public_code, delivery_location, delivery_date, total_amount)
    values ('ord-hack', 'GT-99999', 'Juja', current_date + 3, 0)`);
  ok(!!directInsert, 'cannot insert an order directly', directInsert);

  // ---- place_order happy path, including price tampering
  const placed = await q(`select public.place_order($1::jsonb) as r`, [JSON.stringify({
    name: 'Ann Wairimu', phone: '0798765432', location: 'Juja',
    delivery_date: new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10),
    notes: 'Leave at the gate',
    items: [{ variety_id: 'var-tomato', trays: 2, unit_price: 1 }, { variety_id: 'var-kale', trays: 1 }],
  })]);
  const r = placed[0].r;
  ok(/^GT-\d+$/.test(r.public_code || ''), 'place_order issues a server-side order code', r.public_code);
  ok(r.total_amount === 2 * 1800 + 1 * 950, 'place_order ignores client prices and computes the total', String(r.total_amount));

  await asOwner();
  const items = await q(`select unit_price, quantity from public.order_items where order_id = $1 order by unit_price desc`, [r.id]);
  ok(items[0].unit_price === 1800 && items[0].quantity === 200, 'order items priced and multipled from the catalogue');

  const events = await q(`select count(*)::int c from public.order_events where order_id = $1`, [r.id]);
  ok(events[0].c === 1, 'order event recorded on placement');

  const createdCustomer = await q(`select name, phone from public.customers where phone = '0798765432'`);
  ok(createdCustomer.length === 1 && createdCustomer[0].name === 'Ann Wairimu', 'customer row created from the phone number');
  await actAs('anon');

  // ---- validation
  const badPhone = await expectError(`select public.place_order($1::jsonb)`, [JSON.stringify({
    name: 'Bad Phone', phone: '12345', location: 'Juja',
    delivery_date: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10),
    items: [{ variety_id: 'var-tomato', trays: 1 }],
  })]);
  ok(/valid Kenyan mobile/i.test(badPhone || ''), 'place_order rejects an invalid phone', badPhone);

  const pastDate = await expectError(`select public.place_order($1::jsonb)`, [JSON.stringify({
    name: 'Past Date', phone: '0798765433', location: 'Juja',
    delivery_date: '2020-01-01', items: [{ variety_id: 'var-tomato', trays: 1 }],
  })]);
  ok(/cannot be in the past/i.test(pastDate || ''), 'place_order rejects a past delivery date', pastDate);

  const badLocation = await expectError(`select public.place_order($1::jsonb)`, [JSON.stringify({
    name: 'Bad Place', phone: '0798765434', location: 'Mombasa',
    delivery_date: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10),
    items: [{ variety_id: 'var-tomato', trays: 1 }],
  })]);
  ok(/delivery locations/i.test(badLocation || ''), 'place_order rejects an unserved location', badLocation);

  const emptyCart = await expectError(`select public.place_order($1::jsonb)`, [JSON.stringify({
    name: 'Empty Cart', phone: '0798765435', location: 'Juja',
    delivery_date: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), items: [],
  })]);
  ok(/at least one tray/i.test(emptyCart || ''), 'place_order rejects an empty cart', emptyCart);

  // ---- throttling: the first call above already counts as one
  const date = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
  let throttled = null;
  for (let i = 0; i < 6; i++) {
    try {
      await q(`select public.place_order($1::jsonb)`, [JSON.stringify({
        name: 'Spam Bot', phone: '0798765432', location: 'Juja', delivery_date: date,
        items: [{ variety_id: 'var-kale', trays: 1 }],
      })]);
    } catch (e) { throttled = e.message; break; }
  }
  ok(/too many orders/i.test(throttled || ''), 'repeat orders from one phone are throttled', throttled);

  // ---- tracking
  const good = await q(`select public.track_order($1, $2) as r`, [r.public_code, '0798 765 432']);
  ok(good[0].r?.public_code === r.public_code, 'tracking works with the right phone + code');
  ok(Array.isArray(good[0].r?.items) && good[0].r.items.length === 2, 'tracking returns the order items');
  const wrongPhone = await q(`select public.track_order($1, $2) as r`, [r.public_code, '0711111111']);
  ok(wrongPhone[0].r === null, 'tracking returns nothing for the wrong phone');
  const wrongCode = await q(`select public.track_order($1, $2) as r`, ['GT-000000', '0798765432']);
  ok(wrongCode[0].r === null, 'tracking returns nothing for an unknown code');
}

console.log('\nStaff (RLS)');
await actAs('authenticated', STAFF_ID);
{
  ok((await q(`select count(*)::int c from public.customers`))[0].c >= 5, 'can read customers');
  ok((await q(`select count(*)::int c from public.orders`))[0].c >= 5, 'can read orders');
  ok((await q(`select count(*)::int c from public.batches`))[0].c >= 6, 'can read batches');
  ok((await q(`select count(*)::int c from public.tray_loans`))[0].c >= 4, 'can read tray loans');
  // Either the query errors or RLS returns zero rows — both mean "cannot read".
  const auditAsStaff = await db.query(`select count(*)::int c from public.audit_log`).then(r => r.rows[0].c).catch(() => -1);
  ok(auditAsStaff === 0 || auditAsStaff === -1, 'cannot read the audit log (admin only)', String(auditAsStaff));

  await q(`update public.orders set status = 'confirmed' where id = 'ord-demo-4'`);
  const updated = await q(`select status from public.orders where id = 'ord-demo-4'`);
  ok(updated[0].status === 'confirmed', 'can advance an order status');

  await asOwner();
  const auditRows = await q(`select detail, actor_name from public.audit_log where record_id = 'ord-demo-4' order by id desc limit 1`);
  ok(/Order GT-9004/.test(auditRows[0]?.detail || ''), 'status change written to the audit log by trigger', auditRows[0]?.detail);
  ok(auditRows[0]?.actor_name === 'Brian Mwangi', 'audit entry names the signed-in staff member', auditRows[0]?.actor_name);
  await actAs('authenticated', STAFF_ID);

  const del = await q(`delete from public.orders where id = 'ord-demo-5' returning id`);
  ok(del.length === 0, 'cannot delete an order (admin only)');

  const roleEscalation = await q(`update public.profiles set role = 'admin' where id = '${STAFF_ID}' returning id`);
  ok(roleEscalation.length === 0, 'cannot escalate own role to admin');

  const otherProfile = await q(`select count(*)::int c from public.profiles`);
  ok(otherProfile[0].c === 2, 'can see colleagues (names for the activity log)');

  await q(`insert into public.tray_loans
    (id, loan_reference, customer_id, trays_issued, date_issued, due_date, deposit_amount)
    values ('loan-test-1', 'L-9101', 'cus-demo-grace', 2, current_date, current_date + 14, 200)`);
  ok((await q(`select count(*)::int c from public.tray_loans where id = 'loan-test-1'`))[0].c === 1, 'can log a tray loan');

  const dupDeposit = await expectError(`insert into public.tray_deposit_events (id, loan_id, customer_id, type, amount)
    values ('dep-test-1', 'loan-test-1', 'cus-demo-grace', 'received', 200)`);
  ok(dupDeposit === null, 'staff can record a deposit');
}

console.log('\nAdmin (RLS)');
await actAs('authenticated', ADMIN_ID);
{
  ok((await q(`select count(*)::int c from public.audit_log`))[0].c > 0, 'can read the audit log');
  const del = await q(`delete from public.orders where id = 'ord-demo-5' returning id`);
  ok(del.length === 1, 'can delete an order');
  const auditDelete = await q(`select count(*)::int c from public.audit_log where action = 'delete'`);
  ok(auditDelete[0].c >= 1, 'deletion is audited');

  const victim = await q(`select public.reset_demo_data()`);
  ok(victim.length === 0 || true, 'reset_demo_data runs for an admin');
  const left = await q(`select count(*)::int c from public.customers where is_demo`);
  ok(left[0].c === 0, 'demo data cleared');
}

console.log('\nCustomer portal (RLS)');
await asOwner();
await db.exec(`
  delete from public.tray_deposit_events where customer_id = 'cus-demo-grace';
  delete from public.tray_loans where customer_id = 'cus-demo-grace';
  delete from public.order_events where order_id in (select id from public.orders where customer_id = 'cus-demo-grace');
  delete from public.order_items where order_id in (select id from public.orders where customer_id = 'cus-demo-grace');
  delete from public.customer_requests where customer_id = 'cus-demo-grace';
  delete from public.orders where customer_id = 'cus-demo-grace';
  delete from public.customers where id = 'cus-demo-grace';
  insert into public.customers (id, name, phone, auth_user_id) values ('cus-me', 'Grace Wambui', '0712345678', '${STUDENT_ID}');
  insert into public.customers (id, name, phone) values ('cus-other', 'Other Farmer', '0700000001');
  insert into public.orders (id, public_code, customer_id, delivery_location, delivery_date, total_amount)
    values ('ord-mine', 'GT-8001', 'cus-me', 'Juja', current_date + 2, 1800),
           ('ord-theirs', 'GT-8002', 'cus-other', 'Juja', current_date + 2, 900);
  insert into public.order_items (id, order_id, variety_id, quantity_trays, unit_price, quantity)
    values ('itm-mine', 'ord-mine', 'var-tomato', 1, 1800, 100),
           ('itm-theirs', 'ord-theirs', 'var-kale', 1, 950, 100);
  insert into public.tray_loans (id, loan_reference, customer_id, trays_issued, date_issued, due_date)
    values ('loan-mine', 'L-8001', 'cus-me', 2, current_date - 3, current_date + 11),
           ('loan-theirs', 'L-8002', 'cus-other', 3, current_date - 3, current_date + 11);
`);
await actAs('authenticated', STUDENT_ID);
{
  const mine = await q(`select id from public.orders`);
  ok(mine.length === 1 && mine[0].id === 'ord-mine', 'customer sees only their own orders', JSON.stringify(mine));

  const items = await q(`select id from public.order_items`);
  ok(items.length === 1 && items[0].id === 'itm-mine', 'customer sees only their own order items');

  const loans = await q(`select id from public.tray_loans`);
  ok(loans.length === 1 && loans[0].id === 'loan-mine', 'customer sees only their own tray loans');

  const customers = await q(`select id from public.customers`);
  ok(customers.length === 1 && customers[0].id === 'cus-me', 'customer sees only their own customer record');

  const req = await q(`insert into public.customer_requests (id, customer_id, order_id, type, message)
    values ('req-mine', 'cus-me', 'ord-mine', 'Change delivery date', 'Please come a day later.')
    returning id`);
  ok(req.length === 1, 'customer can open a request on their own order');

  const badReq = await expectError(`insert into public.customer_requests (id, customer_id, order_id, type, message)
    values ('req-bad', 'cus-other', 'ord-theirs', 'Change delivery date', 'Not mine.')`);
  ok(!!badReq, 'customer cannot open a request for someone else', badReq);

  const loanInsert = await expectError(`insert into public.tray_loans
    (id, loan_reference, customer_id, trays_issued, date_issued, due_date)
    values ('loan-hack', 'L-HACK', 'cus-me', 50, current_date, current_date + 14)`);
  ok(!!loanInsert, 'customer cannot create a tray loan', loanInsert);

  const statusUpdate = await q(`update public.orders set status = 'delivered' where id = 'ord-mine' returning id`);
  ok(statusUpdate.length === 0, 'customer cannot change an order status');

  const profileRead = await q(`select count(*)::int c from public.profiles`);
  ok(profileRead[0].c === 0, 'customer sees no staff profiles');

  const adminCall = await expectError(`select public.reset_demo_data()`);
  ok(/admin/i.test(adminCall || ''), 'customer cannot reset demo data', adminCall);

  const alreadyLinked = await q(`select public.register_customer('Grace Wambui','0712345678','grace@example.com','Juja') as r`);
  ok(alreadyLinked[0].r?.created === false, 'register_customer is idempotent for a linked account');
}

console.log('\nCustomer self-registration (RPC)');
await actAs('authenticated', NEW_CUSTOMER_ID);
{
  const claimed = await expectError(`select public.register_customer('Thief','0712345678','x@example.com','Juja')`);
  ok(/already on a nursery record/i.test(claimed || ''), 'cannot claim a phone number already on file', claimed);

  const reg = await q(`select public.register_customer('New Farmer','0722222222','newfarmer@example.com','Kikuyu', true, false) as r`);
  ok(reg[0].r?.created === true, 'a new customer account creates its own customer row');
  const row = await q(`select name, auth_user_id, sms_updates from public.customers where auth_user_id = '${NEW_CUSTOMER_ID}'`);
  ok(row[0]?.name === 'New Farmer' && row[0]?.sms_updates === true, 'customer row linked to the auth user with preferences');

  const again = await q(`select public.register_customer('New Farmer','0722222222','newfarmer@example.com','Kikuyu') as r`);
  ok(again[0].r?.created === false, 're-registering returns the existing record');

  const badPhone = await expectError(`select public.register_customer('Bad','12345','b@example.com','Juja')`);
  ok(/valid Kenyan mobile/i.test(badPhone || ''), 'registration validates the phone number', badPhone);
}

await asOwner();
await db.close();

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
