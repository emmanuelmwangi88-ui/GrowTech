-- ============================================================
-- 0002_rls.sql — Row Level Security
--
-- The golden rule: the browser is not trusted. Every table is locked down and
-- then re-opened one verb at a time, per role.
--
--   anon          signed-out visitor → catalogue + order placement + tracking
--   authenticated signed-in user     → staff (profiles) or customer (customers)
--   service_role  server only        → used by API routes, bypasses RLS
--
-- Run after 0001_schema.sql.
-- ============================================================

-- ---------------------------------------------------------------- helpers
-- SECURITY DEFINER so the policies can look up the caller's role without
-- recursing back into RLS on profiles/customers.
create or replace function public.current_profile()
returns public.profiles
language sql
stable
security definer
set search_path = public, auth
as $$
  select * from public.profiles where id = auth.uid();
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('staff','admin')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.current_customer_id()
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select c.id from public.customers c where c.auth_user_id = auth.uid();
$$;

-- ---------------------------------------------------------------- enable RLS
do $$
declare t text;
begin
  foreach t in array array[
    'settings','profiles','customers','varieties','batches','orders','order_items',
    'order_events','tray_loans','tray_deposit_events','customer_requests','payments','audit_log'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- settings
drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings
  for select to anon, authenticated using (true);

drop policy if exists settings_admin_write on public.settings;
create policy settings_admin_write on public.settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- profiles
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles
  for select to authenticated using (public.is_staff() or id = auth.uid());

drop policy if exists profiles_admin_write on public.profiles;
create policy profiles_admin_write on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- customers
drop policy if exists customers_read on public.customers;
create policy customers_read on public.customers
  for select to authenticated
  using (public.is_staff() or auth_user_id = auth.uid());

drop policy if exists customers_staff_insert on public.customers;
create policy customers_staff_insert on public.customers
  for insert to authenticated with check (public.is_staff());

drop policy if exists customers_update on public.customers;
create policy customers_update on public.customers
  for update to authenticated
  using (public.is_staff() or auth_user_id = auth.uid())
  with check (public.is_staff() or auth_user_id = auth.uid());

drop policy if exists customers_admin_delete on public.customers;
create policy customers_admin_delete on public.customers
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------- varieties
-- Public catalogue: active varieties only. Staff see everything, including drafts.
drop policy if exists varieties_read on public.varieties;
create policy varieties_read on public.varieties
  for select to anon, authenticated using (is_active or public.is_staff());

drop policy if exists varieties_staff_write on public.varieties;
create policy varieties_staff_write on public.varieties
  for insert to authenticated with check (public.is_staff());

drop policy if exists varieties_staff_update on public.varieties;
create policy varieties_staff_update on public.varieties
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists varieties_admin_delete on public.varieties;
create policy varieties_admin_delete on public.varieties
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------- batches
-- Never public: batch codes, sowing dates and stock levels are internal.
drop policy if exists batches_read on public.batches;
create policy batches_read on public.batches
  for select to authenticated using (public.is_staff());

drop policy if exists batches_staff_insert on public.batches;
create policy batches_staff_insert on public.batches
  for insert to authenticated with check (public.is_staff());

drop policy if exists batches_staff_update on public.batches;
create policy batches_staff_update on public.batches
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists batches_admin_delete on public.batches;
create policy batches_admin_delete on public.batches
  for delete to authenticated using (public.is_admin());

-- Public availability (aggregated only).
grant select on public.variety_stock to anon, authenticated;

-- ---------------------------------------------------------------- orders
drop policy if exists orders_read on public.orders;
create policy orders_read on public.orders
  for select to authenticated
  using (public.is_staff() or customer_id = public.current_customer_id());

-- Signed-out visitors cannot insert orders directly; place_order() does it.
drop policy if exists orders_staff_insert on public.orders;
create policy orders_staff_insert on public.orders
  for insert to authenticated with check (public.is_staff());

drop policy if exists orders_staff_update on public.orders;
create policy orders_staff_update on public.orders
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists orders_admin_delete on public.orders;
create policy orders_admin_delete on public.orders
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------- order_items
drop policy if exists order_items_read on public.order_items;
create policy order_items_read on public.order_items
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.customer_id = public.current_customer_id()
    )
  );

drop policy if exists order_items_staff_insert on public.order_items;
create policy order_items_staff_insert on public.order_items
  for insert to authenticated with check (public.is_staff());

drop policy if exists order_items_staff_update on public.order_items;
create policy order_items_staff_update on public.order_items
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists order_items_admin_delete on public.order_items;
create policy order_items_admin_delete on public.order_items
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------- order_events
drop policy if exists order_events_read on public.order_events;
create policy order_events_read on public.order_events
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.orders o
      where o.id = order_events.order_id and o.customer_id = public.current_customer_id()
    )
  );

drop policy if exists order_events_staff_insert on public.order_events;
create policy order_events_staff_insert on public.order_events
  for insert to authenticated with check (public.is_staff());

-- ---------------------------------------------------------------- tray loans
drop policy if exists loans_read on public.tray_loans;
create policy loans_read on public.tray_loans
  for select to authenticated
  using (public.is_staff() or customer_id = public.current_customer_id());

drop policy if exists loans_staff_insert on public.tray_loans;
create policy loans_staff_insert on public.tray_loans
  for insert to authenticated with check (public.is_staff());

drop policy if exists loans_staff_update on public.tray_loans;
create policy loans_staff_update on public.tray_loans
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists loans_admin_delete on public.tray_loans;
create policy loans_admin_delete on public.tray_loans
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------- deposits
drop policy if exists deposits_read on public.tray_deposit_events;
create policy deposits_read on public.tray_deposit_events
  for select to authenticated
  using (public.is_staff() or customer_id = public.current_customer_id());

-- Append-only: staff may record events, nobody may edit or delete them.
drop policy if exists deposits_staff_insert on public.tray_deposit_events;
create policy deposits_staff_insert on public.tray_deposit_events
  for insert to authenticated with check (public.is_staff());

-- ---------------------------------------------------------------- requests
drop policy if exists requests_read on public.customer_requests;
create policy requests_read on public.customer_requests
  for select to authenticated
  using (public.is_staff() or customer_id = public.current_customer_id());

drop policy if exists requests_customer_insert on public.customer_requests;
create policy requests_customer_insert on public.customer_requests
  for insert to authenticated
  with check (
    public.is_staff()
    or (
      customer_id = public.current_customer_id()
      and created_by = 'customer'
      and (
        order_id is null
        or exists (
          select 1 from public.orders o
          where o.id = customer_requests.order_id and o.customer_id = public.current_customer_id()
        )
      )
    )
  );

drop policy if exists requests_staff_update on public.customer_requests;
create policy requests_staff_update on public.customer_requests
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists requests_delete on public.customer_requests;
create policy requests_delete on public.customer_requests
  for delete to authenticated
  using (public.is_admin() or customer_id = public.current_customer_id());

-- ---------------------------------------------------------------- payments
drop policy if exists payments_read on public.payments;
create policy payments_read on public.payments
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.orders o
      where o.id = payments.order_id and o.customer_id = public.current_customer_id()
    )
  );

-- Payments are recorded by staff or by the M-Pesa callback (service_role).
drop policy if exists payments_staff_insert on public.payments;
create policy payments_staff_insert on public.payments
  for insert to authenticated with check (public.is_staff());

drop policy if exists payments_staff_update on public.payments;
create policy payments_staff_update on public.payments
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists payments_admin_delete on public.payments;
create policy payments_admin_delete on public.payments
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------- audit log
-- Readable by admins only. Written exclusively by triggers (see 0003) and the
-- service role. No update or delete policy exists, so entries are immutable
-- for every client role — which is the point of an audit log.
drop policy if exists audit_admin_read on public.audit_log;
create policy audit_admin_read on public.audit_log
  for select to authenticated using (public.is_admin());

revoke insert, update, delete on public.audit_log from anon, authenticated;
