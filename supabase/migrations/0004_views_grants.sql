-- ============================================================
-- 0004_views_grants.sql — view security and explicit grants
--
-- Two views behave differently on purpose:
--
--   variety_stock    runs as its owner (definer rights) so signed-out visitors
--                    can read aggregated availability without being able to
--                    read the batches table itself.
--
--   tray_loans_view  runs as the caller (security_invoker) so RLS on
--                    tray_loans decides which loans are visible.
--
-- Run after 0003_functions.sql.
-- ============================================================

-- Postgres 15+ (Supabase is on 15/17).
alter view public.tray_loans_view set (security_invoker = on);

grant select on public.tray_loans_view to authenticated;
grant select on public.variety_stock to anon, authenticated;

-- The public catalogue only ever needs these columns; keep the surface small.
grant select (id, name, short_name, botanical, category, price_per_tray,
              price_per_seedling, tray_capacity, description, photo_url,
              growing_notes, is_active, sort_order)
  on public.varieties to anon;

-- Signed-out visitors get no table access at all beyond the catalogue.
revoke all on public.customers, public.orders, public.order_items, public.tray_loans,
              public.tray_deposit_events, public.customer_requests, public.payments,
              public.batches, public.profiles, public.audit_log, public.settings
  from anon;

grant select on public.settings to anon;

-- Order placement and tracking are the only anonymous writes, and they happen
-- through security-definer functions (0003), never through table access.
revoke all on public.orders, public.order_items, public.customers from anon;

comment on view public.variety_stock is
  'Aggregated public availability. Runs with definer rights: no batch identities, costs or sowing dates leak.';

comment on view public.tray_loans_view is
  'Tray loans + derived status. security_invoker = on, so RLS on tray_loans still applies.';
