# Production readiness — what Growtech still needs

An honest gap analysis of the current project and the work required to turn it
into a real, operating business system rather than a front-end demonstration.

Written against the code as it stands: **3,593 lines of JavaScript across 60 ES
modules, 21 stylesheets, all assets local, no backend.** The UI layer is
complete; everything below is about making it *true*, *safe* and *operable*.

---

## 1. Where it stands today

| Area | Status | Reality |
| --- | --- | --- |
| Public site (home, catalogue, variety detail, order, track, about, contact, tray lending, account) | ✅ Done | Fully designed and working |
| Staff workspace (overview, orders, loans, batches, customers, deliveries, team, activity, reports) | ✅ Done | Working, with permission gating for admin |
| Design system + dark mode + responsive | ✅ Done | Tokens in `css/base/tokens.css`, dark overrides isolated |
| Typography, photography, print slips, CSV export | ✅ Done | Self-hosted fonts, local images, `@media print` rules |
| Data persistence | ✅ Built, needs keys | Supabase Postgres behind `js/core/cloud.js`; demo mode until keys are pasted |
| Authentication | ✅ Built, needs keys | Supabase Auth for staff + customers, roles from `profiles`, RLS re-checks every request |
| Multi-user / concurrency | ✅ Built | Shared database, server-issued order codes (no `max + 1` races) |
| Database security | ✅ Tested | 67 assertions cover RLS per role, constraints, RPC validation and the deposit ledger |
| Payments, SMS, WhatsApp | ❌ Simulated | UI hooks exist; nothing is sent or charged |
| Testing, CI, monitoring, backups | ❌ Missing | No `package.json`, no test runner, no error tracking |
| Legal / compliance / domain / email | ❌ Missing | No privacy policy, terms, DPA registration, or business email |

**The single most important sentence:** the database, its security rules and the
authentication are now built and tested — they just need your Supabase project
keys pasted into `js/config/supabase.config.js` (see
[SUPABASE-SETUP.md](SUPABASE-SETUP.md)). Until then every order still lives in one
person's browser and disappears when they clear site data.

---

## 2. The six layers still needed

### Layer 1 — Backend and database ✅ **built**

`supabase/migrations/` now contains the schema, and `js/core/cloud.js` keeps the
in-memory store in step with Postgres. What remains is operational, not
architectural: import your real catalogue/batches, then set up backups.

Tables already designed in `/notes` and mirrored in `js/data/seed.js`:

```
profiles        staff/admin accounts (role: staff | admin)
customers       nursery customer records (unique phone)
varieties       seedling catalogue + growing notes + photo
batches         sowing → ready → completed, with counts
orders          public_code, status, delivery date/location, totals
order_items     variety × trays × unit price per order
tray_loans      trays issued/returned/damaged/missing, due date, deposit
tray_deposit_events   append-only ledger: received | retained | refunded
order_events    status timeline per order
customer_requests     customer → nursery messages (change date, add trays…)
payments        M-Pesa records (new)
settings        loan period, deposit per tray, replacement fee, low-stock threshold
audit_log       append-only, written by DB triggers
```

Rules to enforce **in the database**, not the browser:

- `status` values constrained with `CHECK`.
- `trays_damaged + trays_missing <= trays_issued`.
- `date_returned >= date_issued`; unique customer phone; unique order code.
- **Order codes must be generated server-side** (`GT-1050`). Today
  `orderCodeNext()` does `max + 1` in the browser — two orders created at the
  same moment will collide. Use a Postgres sequence or ULID.
- Loan status derived in SQL (returned / overdue / out), not in JS.

*Effort: 4–6 days (schema + migrations + store rewrite + data import of the
seed content as real catalogue data).*

### Layer 2 — Auth, permissions and security ✅ **built**

The list below was the plan; the SQL in `supabase/migrations/` implements it. ✅ =
already enforced by the database today:

1. **Real authentication** ✅ Supabase Auth for staff and customers. Demo password
   fields are gone in live mode. (Phone OTP for farmers without email is still an
   option to add.)
2. **Two separate identity realms** ✅: staff `profiles` and customer accounts must
   never share a session model (the UI already separates them).
3. **Row Level Security on every table** ✅, including `settings` and `audit_log`:
   - anonymous → read active varieties only; create orders only through one RPC
     that forces `status = 'new'`;
   - tracking → a `SECURITY DEFINER` function needing **both** phone and order
     code, returning only that order's safe fields;
   - staff → read/write orders, customers, batches, loans; no deletes;
   - admin → deletes, roles, reports, audit log;
   - customer → only their own row, orders, loans, deposits, requests.
4. **Server-side validation** ✅ (see `place_order` / `register_customer`) of every input the client validates today
   (`isValidPhone`, required fields, tray quantities). Client checks stay for UX;
   they are not security.
5. **Spam protection on the public order form** ✅ per-phone throttle; a captcha is still worth adding — rate limiting + a captcha or
   honeypot. Today anyone can script thousands of fake orders.
6. **Audit log via triggers** ✅ so it cannot be forged or deleted by a client.
7. **Secrets never in front-end code** ✅ (anon key only; no service key in the bundle): service role key, M-Pesa keys, SMS keys
   live only in server environment variables.
8. **Headers** ❌ not yet — add at the host/CDN level: CSP, HSTS, `X-Content-Type-Options`, referrer policy. (The code
   already escapes all user text through `esc()`, which is the hard part.)

*Effort: 3–4 days, including writing the RLS test checklist that already exists
on the `/notes` page and running it.*

### Layer 3 — Money and messaging (the business features)

| Feature | What it needs | Why it matters here |
| --- | --- | --- |
| **M-Pesa payment** | Safaricom Daraja: STK push from `/api/mpesa-stk.js`, callback to `/api/mpesa-callback.js`, `payments` table, idempotent callback handling | The order flow currently ends at "we'll confirm on WhatsApp" |
| **Receipts / invoices** | Server-generated order receipt (already have print slips to model it on); optional KRA-compliant tax invoice | Customers ask for proof of payment |
| **SMS confirmations** | Africa's Talking (short codes, cheap in KE) for order confirmed / ready / tray due | Not everyone uses WhatsApp |
| **WhatsApp** | WhatsApp Cloud API templates for order + tray reminders | Matches how the nursery actually talks to farmers today |
| **Tray loan reminders** | Scheduled job (cron) that finds loans due in 3 days / overdue and sends SMS | This is the core differentiator of the product |
| **Delivery run sheet** | Server-side grouping by date + location, printable | Exists in UI, needs real data + ordering |

*Effort: 5–7 days. M-Pesa sandbox → production paybill is mostly an
onboarding/paperwork wait, so start that early.*

### Layer 4 — Operability: tests, CI, monitoring, backups

- **Test runner in the repo**: Vitest for the store/selectors logic, Playwright
  for the flows that already pass in `tools/smoke-test.mjs` (public order, staff
  sign-in, loan issue/return, tray deposit refund).
- **A build step**: today the browser loads ~60 module files. That is fine for
  development but should be bundled + minified for production (Vite), with
  hashed filenames and long-cache headers.
- **CI on every push**: lint (ESLint), typecheck (JSDoc + `tsc --checkJs`, or
  migrate to TypeScript), tests, build, and a deploy preview.
- **Error monitoring**: Sentry (front-end + API routes). Today a user-facing
  crash shows the "hit a snag" card and nothing is recorded anywhere.
- **Analytics**: privacy-friendly page/route events (Plausible or Umami) to see
  which varieties and pages actually get traffic.
- **Backups + restore drill**: Supabase daily backups, plus a documented
  "restore to a new project" procedure. A nursery's order history is
  business-critical during a dispute over trays.
- **Uptime + cron monitoring** so a dead SMS job is noticed.
- **Staging environment** with its own Supabase project and M-Pesa sandbox.

*Effort: 3–4 days upfront, then a small ongoing tax.*

### Layer 5 — Compliance, legal and business plumbing

This app stores Kenyan farmers' names, phone numbers and purchase history, so:

- **Kenya Data Protection Act 2019**: register as a data controller/processor
  with the ODPC, publish a privacy notice, state retention periods, and record
  consent for SMS/WhatsApp marketing (the customer record already has
  `sms_updates` / `whatsapp_updates` flags — good, make them meaningful).
- **Terms of service** covering orders, cancellation, tray deposits, damage and
  replacement fees (the settings already model a KES 450 replacement fee).
- **Data minimisation**: don't collect what you don't use; give customers an
  export/delete path.
- **Business plumbing**: domain (`growtechnurseries.co.ke`), business email,
  HTTPS, a real phone number (the UI still hard-codes `+254 700 123 456` in
  several modules — should move into `settings`), Google Business/Maps listing,
  and a support inbox.
- **Accessibility statement**: the UI is already strong here (skip link, focus
  styles, ARIA on modals/toasts, text-not-colour tray states) — finish with an
  audit of contrast and keyboard paths and publish a short statement.

*Effort: 2–3 days of work + external waiting time (ODPC registration, domain).*

### Layer 6 — Product gaps worth closing

- **PWA + offline**: manifest, service worker, "add to home screen". Farmers on
  patchy data benefit hugely; the nursery staff on phones even more.
- **Installable staff app shell** with cached catalogue so a delivery run works
  with no signal.
- **Order editing / cancellation by the customer** (the requests feed exists;
  make it actionable instead of a message thread).
- **Batch → order linkage**: show staff which batch will fill which order, and warn
  when a batch is short.
- **Delivery proof**: photo / signature capture at handover, stored with the
  delivery record.
- **Multi-branch readiness**: `location` is currently a fixed list; a real
  nursery group will want branches, stock per branch, staff per branch.
- **Reports**: the admin reports page is good; add a month/quarter filter, CSV
  export for the accountant, and a per-variety margin view (cost per tray is not
  modelled yet — add `cost_per_tray` to varieties).

---

## 3. Suggested build order

| Phase | Deliverable | Outcome | Est. |
| --- | --- | --- | --- |
| **0. Harden the demo** ✅ | Module graph fixed, 125 tests, SQL migrations | Safe to show to investors/clients | done |
| **1. Backend + auth** ✅ *built* | Migrations, RLS, RPCs, store rewrite, real staff/customer login | One shared database, real accounts | create the project + paste 2 keys |
| **2. Go live with orders** | Deploy to Vercel, custom domain, real catalogue data, notifications to the nursery on new order | The nursery can take real orders that day | 2d |
| **3. Money + messaging** | M-Pesa STK + callback, receipts, SMS/WhatsApp confirmations, tray reminders cron | Paid orders and automated follow-up | 5–7d |
| **4. Operability** | CI, Playwright suite, Sentry, backups, staging | You can change things without fear | 3–4d |
| **5. Compliance + polish** | Privacy/terms, ODPC, PWA, accessibility statement, real phone/settings | Legally and commercially sellable | 3d |

**Minimum viable production = phases 1 + 2.** Phase 1 is code-complete: create
the Supabase project, run six SQL files, add your admin, paste two keys. Phase 2
is a deploy — the app is already a static bundle.

---

## 4. Definition of done (use as a checklist)

**Data**
- [ ] Every record lives in Postgres, not a browser
- [ ] Order codes and loan references are generated server-side
- [ ] Constraints reject bad loans, duplicate phones, invalid statuses
- [ ] Daily backups exist and a restore has actually been tested

**Access**
- [ ] No password is ever stored or compared in client code
- [ ] RLS verified logged-out, as staff, as admin, as customer
- [ ] Tracking requires phone **and** code and leaks nothing else
- [ ] Audit log is append-only and written by triggers
- [ ] No secret appears in the shipped bundle

**Money**
- [ ] M-Pesa callbacks are idempotent and reconciled against orders
- [ ] Every payment appears in `payments` with an M-Pesa receipt number
- [ ] Deposit ledger balances: received = refunded + retained + held

**Operations**
- [ ] CI runs lint + tests + build on every push
- [ ] Staging and production are separate projects with separate keys
- [ ] Errors reach an alerting channel, not just the user's screen
- [ ] Tray reminder job is monitored; a silent failure is visible

**Business**
- [ ] Privacy notice, terms, and SMS/WhatsApp consent are published
- [ ] Real domain, business email, real phone number in `settings`
- [ ] Offline/patchy-network behaviour is acceptable on a 3G phone
- [ ] A new staff member can be onboarded from the UI alone

---

## 5. What's next, concretely

Done: schema, constraints, triggers, RLS, RPCs, the store rewrite and real auth —
all tested (`bash supabase/tests/run-all.sh` → 125 assertions).

Next, in order:

1. **Create the Supabase project and run the migrations** — follow
   [SUPABASE-SETUP.md](SUPABASE-SETUP.md). ~30 minutes.
2. **Load your real data** — varieties, prices, today's batches.
3. **Put it on a domain** — static deploy (Vercel/Netlify/Cloudflare Pages).
4. **Then M-Pesa + SMS** — they need a live order pipeline to be meaningful, and
   they need server routes, not browser code.
5. **Then monitoring, backups and the compliance paperwork.**

Point 4 is the next chunk of engineering work; 1–3 you can do today without
touching any code.
