# Connecting Growtech to Supabase

Everything on the code side is finished and tested. This page is the **30-minute
setup** you do once in the Supabase dashboard, followed by the two keys you paste
into the app.

Until you paste those keys the site keeps running in **demo mode** (localStorage).
Nothing breaks; it just isn't shared between devices.

---

## 0. What you need

- A Supabase account (free tier is enough to start) — <https://supabase.com>
- The project folder you are reading this in
- A terminal for the optional CLI route, or just a browser for the SQL editor

---

## 1. Create the project

1. Supabase dashboard → **New project**
2. Name: `growtech` · Database password: generate one and **save it in a password manager**
3. Region: pick the closest to Nairobi — **`eu-central-1` (Frankfurt)** or
   **`eu-west-2` (London)** give the lowest latency to Kenya today.
4. Wait ~2 minutes for the database to provision.

---

## 2. Create the schema

### Option A — SQL editor (no tools needed)

Dashboard → **SQL Editor** → **New query**. Paste each file from
`supabase/migrations/` **in order**, one at a time, and press **Run**:

| # | File | What it does |
| --- | --- | --- |
| 1 | `0001_schema.sql` | Tables, enums, constraints, indexes, sequences, the `variety_stock` view |
| 2 | `0002_rls.sql` | Enables Row Level Security and writes every policy |
| 3 | `0003_functions.sql` | `place_order`, `track_order`, `register_customer`, audit triggers, ledger guard |
| 4 | `0004_views_grants.sql` | View security model + explicit grants |
| 5 | `0005_seed_catalogue.sql` | Your 10 real varieties + settings (this is content, not demo) |
| 6 | `0006_demo_data.sql` | **Optional** sample farmers/orders/loans so the dashboard isn't empty |

All files are idempotent — re-running one is safe.

### Option B — Supabase CLI

```bash
npm i -g supabase
supabase login
supabase link --project-ref <your-project-ref>
supabase db push          # applies every file in supabase/migrations/
```

---

## 3. Create your first admin (you can't sign in yet)

Staff accounts do **not** sign themselves up — that would be a security hole. You
create them deliberately.

1. Dashboard → **Authentication** → **Users** → **Add user**
   - Email: your work email
   - Password: something strong
   - ✅ **Auto Confirm User** (otherwise you must click a confirmation email first)
2. Copy the new user's **UID**.
3. Back in the **SQL Editor**:

```sql
insert into public.profiles (id, full_name, email, role)
values ('<paste-the-uid-here>', 'Wanjiru Kamau', 'you@example.com', 'admin');
```

That row is what makes the account "nursery staff". Without it, sign-in is
refused with *"That account is not part of the nursery team."*

Add the rest of the team the same way with `role = 'staff'` (or through the app's
**Team** page once you are signed in as admin).

---

## 4. Paste the two keys into the app

Dashboard → **Project Settings** → **API**. Copy:

- **Project URL** — `https://xxxxxxxxxxxx.supabase.co`
- **anon / public** key — the long `eyJhbGciOi…` string

Open `js/config/supabase.config.js` and fill them in:

```js
export const SUPABASE_URL = 'https://xxxxxxxxxxxx.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
```

Reload the site. The staff login page now says *"Signed in with Supabase Auth"*,
and everything you do is shared between devices.

> The anon key is **public by design** — it only identifies the project. All the
> protection lives in the RLS policies. The **service_role** key is different and
> must never appear in this file or anywhere in the front end.

---

## 5. Auth settings to check

Dashboard → **Authentication**:

- **Providers → Email**: enabled. Keep **Confirm email** ON for customers in
  production (the app handles the "check your inbox" step) and OFF while you are
  testing with your own addresses.
- **URL Configuration → Site URL**: your real site, e.g.
  `https://growtechnurseries.co.ke`. Add `http://localhost:8080` as an extra
  redirect URL for local work.
- **Password minimum length**: 8 or more is a sensible floor.

---

## 6. Verify it is actually locked down

Don't take the policies on trust — run the checks. Two ways:

**Automated (no project needed).** The migrations are tested against real
Postgres locally:

```bash
npm i -D esbuild jsdom @electric-sql/pglite
bash supabase/tests/run-all.sh
# → 67 database assertions, 24 adapter assertions, 34 UI assertions
```

**Against your live project.** Open the browser console while signed out and try
to read private data — it must fail:

```js
// signed out, on the public site
const { createClient } = supabase;   // the SDK is loaded by the app
await client.from('customers').select('*')   // → [] or permission denied
await client.from('orders').select('*')      // → [] or permission denied
await client.from('varieties').select('*')   // → your catalogue ✅
```

Then sign in as staff and repeat: the same queries return rows. That difference
is RLS doing its job.

---

## 7. Going live with real data

1. Turn the demo history off (only if you ran `0006_demo_data.sql`):
   sign in as admin → the app's reset action, or in SQL:
   `select public.reset_demo_data();`
2. Edit the catalogue for real: prices, tray capacity, growing notes. Either in
   the **Table Editor** → `varieties`, or through the staff UI.
3. Check `settings`: nursery phone, WhatsApp number, loan period, deposit per
   tray, replacement fee.
4. Create the batches that actually exist in your nursery today, so stock levels
   are honest from day one.

---

## 8. Photo storage (optional, later)

Today the variety photos are the local files in `assets/img/`. When you want to
upload your own from the dashboard:

1. **Storage → New bucket** → `variety-photos` → ✅ Public bucket
2. Upload images; copy each **public URL**
3. Paste the URL into `varieties.photo_url`

The app simply renders whatever `photo_url` contains, so local paths and Storage
URLs both work.

---

## 9. What is still mock, on purpose

| Thing | Status | Why |
| --- | --- | --- |
| M-Pesa payments | Not connected | Needs your Daraja paybill + a server route (`docs/PRODUCTION-READINESS.md` phase 3) |
| SMS / WhatsApp | Not connected | Needs Africa's Talking / WhatsApp Cloud credentials — server side only |
| Service role key | Not used yet | Only required by those server routes; never in the browser |
| Emails | Supabase's built-in sender | Fine for confirmation links; use your own SMTP before scale |

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| "That account is not part of the nursery team." | Auth user exists but has no `profiles` row | Insert the `profiles` row (step 3) |
| Everything shows as empty after sign-in | RLS policies not applied, or you signed in as a customer | Re-run `0002_rls.sql`; check the role in `profiles` |
| "Could not reach the nursery server" toast | Wrong URL/key, or the project is paused (free tier pauses after a week of inactivity) | Check `js/config/supabase.config.js`, resume the project |
| Orders save but the code never changes | You are still in demo mode — the keys are empty | Fill in step 4 |
| `new row violates row-level security policy` | A table is missing its policy | Re-run `0002_rls.sql`; it is idempotent |
| Duplicate key on `public_code` | Two writes raced in an old build | Codes are now issued by `order_code_seq` on the server; hard-refresh |
