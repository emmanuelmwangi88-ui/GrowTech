# Growtech Nurseries

Ordering and nursery-operations web app for a Kenyan vegetable-seedling nursery.
Farmers browse seedlings, order by the tray, borrow seedling trays and track their
order; the nursery team runs orders, tray loans, batches, deliveries and customers
from a staff workspace.

This is the **full project** rebuilt from the original single-file prototype:
markup, styles and scripts are split into the folders below, every asset (fonts,
photos) is stored locally, and the data layer is wired to **Supabase** — Postgres
with Row Level Security, plus real authentication for staff and customers.

It runs in two modes, chosen automatically:

| Mode | When | Data lives in |
| --- | --- | --- |
| **Demo** | `js/config/supabase.config.js` has no keys | this browser's `localStorage` |
| **Live** | keys are filled in | your Supabase Postgres, shared by every device |

See **[docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md)** for the 30-minute setup,
and **[docs/PRODUCTION-READINESS.md](docs/PRODUCTION-READINESS.md)** for what is
still ahead (M-Pesa, SMS, monitoring, compliance).

---

## Run it

Any static file server works — there is no build step and no dependencies.

```bash
# option 1 — Python (already installed on most machines)
cd growtech
python3 -m http.server 8080
# then open http://localhost:8080

# option 2 — Node
npx serve .

# option 3 — VS Code
Right-click index.html → "Open with Live Server"
```

Opening `index.html` straight from the file system also works, because all paths
are relative — but a server is recommended so `localStorage` behaves normally.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Owner (admin) | `owner@growtechnurseries.co.ke` | `growtech` |
| Staff | `staff@growtechnurseries.co.ke` | `growtech` |
| Staff | `faith@growtechnurseries.co.ke` | `growtech` |
| Customer | `grace@example.com` | `growtech` |
| Customer | `peter@example.com` | `growtech` |

These accounts exist **in demo mode only**. In live mode you sign in with real
Supabase users, and demo buttons explain that they are switched off.

Demo data lives in `localStorage` under `growtech.prototype.v5`; the "Reset demo
data" action rebuilds it.

---

## Folder structure

```
growtech/
├── index.html                  single HTML shell: head, mount points, script tags
├── css/
│   ├── base/
│   │   ├── fonts.css           self-hosted @font-face (Bricolage Grotesque, Instrument Sans)
│   │   ├── tokens.css          design tokens: colour, type, radii, shadows, dark palette
│   │   └── reset.css           reset, base typography, a11y helpers, .container
│   ├── components/
│   │   ├── buttons.css         buttons, icon buttons, text links
│   │   ├── tables.css          data tables, toolbars, tabs, mobile list cards, status badges
│   │   └── modal.css           modals, toasts, boot + fatal-error screens
│   ├── layout/
│   │   ├── header.css          top note + public site header / navigation
│   │   ├── footer.css          public footer
│   │   └── staff-shell.css     staff sidebar, topbar, workspace layout
│   ├── pages/
│   │   ├── home.css            hero, tray signature, variety cards, promise steps
│   │   ├── catalogue.css       catalogue grid + variety detail / planting guide
│   │   ├── order.css           order form, cart lines, summary, success page
│   │   ├── account.css         customer account, orders, tray loans, notifications
│   │   ├── track.css           order tracking
│   │   └── about.css           about, contact, tray lending
│   ├── staff/
│   │   └── registers.css       batches, customers, deliveries, team, activity log
│   ├── auth.css                sign-in / registration screens (customer + staff)
│   ├── responsive.css          breakpoints
│   ├── theme-dark.css          "night greenhouse" dark mode (overrides only)
│   ├── polish.css              phone-fit corrections, late UI polish
│   └── catalogue-compact.css   compact catalogue + planting-guide layout
│
├── js/
│   ├── main.js                 entry point: theme + Supabase boot, first render, error handlers
│   ├── config/
│   │   └── supabase.config.js  ← YOUR KEYS GO HERE, plus sync tables and column whitelists
│   ├── legacy-fallback.js      classic-script safety net for blocked-JS previews
│   ├── app/
│   │   └── router.js           hash router, page dispatch, fatal-error screen
│   ├── core/
│   │   ├── constants.js        storage keys, categories, status vocabularies
│   │   ├── format.js           esc, money, dates, phone validation, ids
│   │   ├── icons.js            inline SVG icon set + icon() helper
│   │   ├── storage.js          localStorage with in-memory fallback
│   │   ├── store.js            the data store: persistence, sessions, audit log
│   │   ├── selectors.js        derived data: lookups, stock maths, tray models, status chips
│   │   ├── ui.js               view state, toasts, modals, form errors, route parsing
│   │   ├── cloud.js            the Supabase adapter: auth, hydration, write-through, RPCs
│   │   └── theme.js            light / dark theme application
│   ├── data/
│   │   └── seed.js             seed data + buildSeedData() (stands in for the database)
│   ├── components/
│   │   └── public-shell.js     public header, footer, hero, stock pill, variety card
│   ├── pages/
│   │   ├── home.js             home
│   │   ├── catalogue.js        catalogue + variety detail
│   │   ├── order.js            order form, cart maths, success page
│   │   ├── track.js            order tracking
│   │   ├── info.js             tray lending, about, contact
│   │   ├── notes.js            build & security notes
│   │   └── account.js          customer sign-in, register, account dashboard
│   ├── staff/
│   │   ├── login.js            staff sign-in
│   │   ├── shell.js            staff shell, nav, permission gate, table helpers
│   │   ├── dashboard.js        overview
│   │   ├── orders.js           order register
│   │   ├── loans.js            tray loan register
│   │   ├── batches.js          batches & stock
│   │   ├── customers.js        customer register
│   │   ├── deliveries.js       delivery run sheet
│   │   ├── team.js             team (admin only)
│   │   ├── activity.js         activity log (admin only)
│   │   └── reports.js          printable slips + admin reports
│   └── features/
│       ├── events.js           global event delegation + hashchange listener
│       ├── forms.js            every form submission handler
│       ├── loan-forms.js       loan modals, returns, deposit refunds, CSV export
│       ├── order-modals.js     order detail / status modal
│       ├── batch-forms.js      batch create + edit
│       ├── customer-forms.js   customer create + history
│       ├── team-forms.js       invite, role change, password reset
│       └── deletes.js          destructive confirmation dialogs
│
├── supabase/
│   ├── migrations/             the database, as runnable SQL (schema → RLS → functions → content)
│   │   ├── 0001_schema.sql     tables, enums, constraints, indexes, sequences, stock view
│   │   ├── 0002_rls.sql        Row Level Security: one policy set per role
│   │   ├── 0003_functions.sql  place_order, track_order, register_customer, audit triggers
│   │   ├── 0004_views_grants.sql  view security model + explicit grants
│   │   ├── 0005_seed_catalogue.sql  your 10 real varieties + settings
│   │   └── 0006_demo_data.sql  optional sample trading history
│   └── tests/
│       ├── db.test.mjs         67 assertions: constraints, RLS per role, RPCs (runs on PGlite)
│       └── run-all.sh          every test in the project
│
├── assets/
│   ├── fonts/                  3 self-hosted woff2 files (variable fonts)
│   ├── img/                    18 nursery photos served locally
│   └── vendor/supabase.js      the Supabase SDK, vendored (no CDN, no build step)
│
└── docs/
    ├── SUPABASE-SETUP.md       step-by-step: create project, run SQL, first admin, keys
    └── PRODUCTION-READINESS.md what is done, what is left, in what order
```

### How the pieces fit

* **`index.html`** contains only the head, the three mount points
  (`#app`, `#modalRoot`, `#toastRoot`), and the two script tags. All styles are
  linked from `css/` in cascade order; the last three files (`responsive`,
  `theme-dark`, `polish`, `catalogue-compact`) deliberately load last.
* **Routing** is hash based (`#/catalogue`, `#/staff/orders`, …). `app/router.js`
  renders the matching page function into `#app`.
* **Views** are plain functions returning HTML strings — `renderHome()`,
  `renderStaffOrders()`, … There is no framework, so the app stays readable and
  trivially portable.
* **State** lives in `core/store.js` (the `db` object plus staff/customer
  sessions). Modules read it through `selectors.js`, and mutate it only through
  the store's exported functions, so swapping `localStorage` for a real API later
  is a contained change.
* **Interaction** is delegated: `features/events.js` listens once on `document`
  and dispatches on `data-action`, `data-form` and `data-route` attributes.
* **Security** — every piece of user text passes through `esc()` before it
  reaches the DOM.

### How the data layer works

The views stayed synchronous: they render from an in-memory `db` object exactly
as before. `js/core/cloud.js` keeps that object in step with Postgres.

```
boot      initCloud()  → restores the Supabase session, works out staff / admin / customer
          hydrate(db)  → pulls only the rows that role may read (RLS decides)
writes    saveDb()     → diffs `db` against the last synced snapshot and sends
                         just the changed rows (insert / update / delete)
public    place_order  → RPC: the database validates, prices and codes the order
          track_order  → RPC: requires the code *and* the phone on the order
auth      Supabase Auth for staff and customers, with roles from `profiles`
```

Consequences worth knowing:

* **The browser is never trusted.** Prices, order codes, totals, tray limits and
  phone formats are computed or re-checked in Postgres.
* **No secret ships to the client.** The anon key is public by design; RLS is the
  security boundary.
* **Offline/degraded is safe.** If Supabase is unreachable the app falls back to
  demo mode rather than showing stale data as if it were live.
* Two staff editing the *same row at the same second* is last-write-wins. Fine for
  a nursery counter; revisit if you add many concurrent users.

---

## Screens

**Public** — home, catalogue, variety detail with planting guide, order form
(with tray cart + summary), order success, order tracking, tray lending, about,
contact, customer sign-in / register / account, build notes, 404.

**Staff workspace** — overview, orders, tray loans, batches & stock, customers,
deliveries, team (admin), activity log (admin), reports (admin), plus printable
order and tray-loan slips.

---

## What is still demo-only

Deliberately left for the next stage of the project:

1. **No backend.** Data is per-browser `localStorage`; two people cannot see the
   same order. Plan: Supabase (Postgres + Row Level Security + Auth) behind the
   same `core/store.js` interface.
2. **Passwords are stored in plain text in the demo seed** and compared
   client-side. Real auth must move to Supabase Auth / a server.
3. **Notifications are simulated** — the WhatsApp / SMS confirmations and the
   customer request feed only write to the local data and audit log.
4. **Payments are out of scope** so far: M-Pesa STK push would sit behind the same
   order confirmation step.
5. **Tests** — 125 automated assertions across four suites (see below). They do
   not yet run in CI.

---

## Tests

```bash
npm i -D esbuild jsdom @electric-sql/pglite   # test-only dependencies
bash supabase/tests/run-all.sh
```

| Suite | What it proves |
| --- | --- |
| `supabase/tests/db.test.mjs` (67) | Runs the migrations on real Postgres (PGlite). Constraints reject bad loans and duplicate phones; RLS hides customers/orders from visitors and other customers; staff can't delete or escalate roles; `place_order` ignores tampered prices and throttles spam; `track_order` needs code **and** phone; the deposit ledger balances; migrations are idempotent. |
| `tools/cloud-test.mjs` (24) | The Supabase adapter against a fake client: what is hydrated per role, that only changed rows are written, that server-generated codes are adopted, and that demo passwords never leave the browser. |
| `tools/smoke-test.mjs` (34) | Boots the real app in jsdom: every public route, theme toggle, cart, staff sign-in, all staff pages, modals, a full public order submission. |
| `tools/imports-test.mjs` (40) | Boots every ES module as its own entry point, proving no circular-import ordering can crash the app. |

## Design notes

* Light theme: warm paper surfaces, deep green ink, amber for warnings.
* Dark theme ("night greenhouse"): petrol-teal surfaces, citrus-lime actions,
  seafoam trays — implemented purely as overrides in `css/theme-dark.css`.
* Type: Bricolage Grotesque for headings, Instrument Sans for body text, both
  self-hosted in `assets/fonts/`.
* Colours, radii and shadows all come from `css/base/tokens.css`; change a token
  and the whole product follows.
