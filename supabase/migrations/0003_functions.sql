-- ============================================================
-- 0003_functions.sql — RPCs, triggers and derived data
--
-- Everything the browser must be allowed to do *without* being trusted:
--   place_order()   anonymous order placement, prices taken from the database
--   track_order()   phone + code lookup, returns one order and nothing else
--   audit triggers  append-only history written by the database
--   ledger guard    deposits can never exceed what was received
--
-- Run after 0002_rls.sql.
-- ============================================================

-- ---------------------------------------------------------------- helpers
create or replace function public.normalise_phone(p text)
returns text
language sql
immutable
as $$
  select case
    when p is null then null
    when regexp_replace(p, '[^0-9+]', '', 'g') like '+254%'
      then '0' || substr(regexp_replace(p, '[^0-9+]', '', 'g'), 5)
    when regexp_replace(p, '[^0-9+]', '', 'g') like '254%'
      then '0' || substr(regexp_replace(p, '[^0-9+]', '', 'g'), 4)
    else regexp_replace(p, '[^0-9+]', '', 'g')
  end;
$$;

create or replace function public.next_order_code()
returns text
language sql
volatile
as $$
  select 'GT-' || nextval('public.order_code_seq')::text;
$$;

create or replace function public.next_loan_reference()
returns text
language sql
volatile
as $$
  select 'L-' || nextval('public.loan_code_seq')::text;
$$;

-- Codes default to the sequence values, so two staff saving at the same second
-- can never collide. The client may still send a code; uniqueness is enforced.
alter table public.orders      alter column public_code      set default public.next_order_code();
alter table public.tray_loans  alter column loan_reference   set default public.next_loan_reference();
alter table public.batches     alter column batch_code       set default ('B-' || nextval('public.batch_code_seq')::text);

-- Loan status is derived, never stored: it depends on today's date.
create or replace function public.loan_status_of(l public.tray_loans)
returns loan_status
language sql
stable
as $$
  select case
    when l.date_returned is not null then 'returned'::loan_status
    when l.due_date < current_date then 'overdue'::loan_status
    else 'out'::loan_status
  end;
$$;

drop view if exists public.tray_loans_view;
create view public.tray_loans_view as
select l.*, public.loan_status_of(l) as status,
       (l.trays_issued - l.trays_damaged - l.trays_missing) as trays_good
from public.tray_loans l;

comment on view public.tray_loans_view is
  'Tray loans with derived status. Respects RLS because security_invoker is on in 0004.';

-- ================================================================ place_order
-- Anonymous order placement. Prices, totals, codes and the customer record are
-- all produced server-side; the client only says *what* and *how many*.
create or replace function public.place_order(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_name        text    := btrim(coalesce(payload->>'name', ''));
  v_phone       text    := public.normalise_phone(payload->>'phone');
  v_location    text    := btrim(coalesce(payload->>'location', ''));
  v_date        date    := (payload->>'delivery_date')::date;
  v_notes       text    := left(btrim(coalesce(payload->>'notes', '')), 500);
  v_items       jsonb   := coalesce(payload->'items', '[]'::jsonb);
  v_settings    public.settings;
  v_customer_id text;
  v_order_id    text := 'ord-' || replace(gen_random_uuid()::text, '-', '');
  v_code        text := public.next_order_code();
  v_total       int  := 0;
  v_recent      int;
  v_item        jsonb;
  v_variety     public.varieties;
  v_trays       int;
  v_sms         boolean := coalesce((payload->>'sms_updates')::boolean, false);
  v_whatsapp    boolean := coalesce((payload->>'whatsapp_updates')::boolean, false);
begin
  select * into v_settings from public.settings where id = 'default';

  -- ---- validation -------------------------------------------------------
  if length(v_name) < 2 then
    raise exception 'Please enter your full name.' using errcode = '22023';
  end if;
  if v_phone is null or v_phone !~ '^0[17][0-9]{8}$' then
    raise exception 'Enter a valid Kenyan mobile number, for example 0712 345 678.' using errcode = '22023';
  end if;
  if v_date is null then
    raise exception 'Choose a delivery date.' using errcode = '22023';
  end if;
  if v_date < current_date then
    raise exception 'The delivery date cannot be in the past.' using errcode = '22023';
  end if;
  if v_date > current_date + 180 then
    raise exception 'Please choose a delivery date within the next six months.' using errcode = '22023';
  end if;
  if not (v_location = any (v_settings.delivery_locations)) then
    raise exception 'Choose one of the delivery locations we serve.' using errcode = '22023';
  end if;
  if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then
    raise exception 'Add at least one tray of seedlings to your order.' using errcode = '22023';
  end if;
  if jsonb_array_length(v_items) > 20 then
    raise exception 'That is a lot of varieties for one order. Please call the nursery.' using errcode = '22023';
  end if;

  -- Simple abuse guard: no more than 5 open requests from one phone per hour.
  select count(*) into v_recent
  from public.orders o
  join public.customers c on c.id = o.customer_id
  where c.phone = v_phone and o.created_at > now() - interval '1 hour';
  if v_recent >= 5 then
    raise exception 'Too many orders from this number in the last hour. Please call the nursery.' using errcode = '22023';
  end if;

  -- ---- customer record (a phone number identifies a farmer) -------------
  select id into v_customer_id from public.customers where phone = v_phone;
  if v_customer_id is null then
    v_customer_id := 'cus-' || replace(gen_random_uuid()::text, '-', '');
    insert into public.customers (id, name, phone, location, sms_updates, whatsapp_updates)
    values (v_customer_id, v_name, v_phone, v_location, v_sms, v_whatsapp);
  else
    -- Keep the newest name / location, never overwrite an empty one with junk.
    update public.customers
       set name = case when length(v_name) >= 2 then v_name else name end,
           location = case when v_location <> '' then v_location else location end,
           sms_updates = sms_updates or v_sms,
           whatsapp_updates = whatsapp_updates or v_whatsapp
     where id = v_customer_id;
  end if;

  -- ---- order ------------------------------------------------------------
  insert into public.orders (id, public_code, customer_id, status, delivery_location,
                             delivery_date, total_amount, payment_status, channel, notes)
  values (v_order_id, v_code, v_customer_id, 'new', v_location, v_date, 0, 'unpaid', 'website', v_notes);

  for v_item in select * from jsonb_array_elements(v_items) loop
    select * into v_variety from public.varieties
     where id = v_item->>'variety_id' and is_active;
    if not found then
      raise exception 'One of the varieties is no longer available.' using errcode = '22023';
    end if;

    v_trays := greatest(1, least(50, coalesce((v_item->>'trays')::int, 1)));

    insert into public.order_items (id, order_id, variety_id, quantity_trays, unit_price, quantity)
    values ('itm-' || replace(gen_random_uuid()::text, '-', ''), v_order_id, v_variety.id,
            v_trays, v_variety.price_per_tray, v_trays * v_variety.tray_capacity);

    v_total := v_total + v_trays * v_variety.price_per_tray;
  end loop;

  update public.orders set total_amount = v_total where id = v_order_id;

  insert into public.order_events (id, order_id, status, note, actor)
  values ('oev-' || replace(gen_random_uuid()::text, '-', ''), v_order_id, 'new',
          'Order request received from the website', v_name);

  return jsonb_build_object(
    'id', v_order_id,
    'public_code', v_code,
    'customer_id', v_customer_id,
    'delivery_date', v_date,
    'total_amount', v_total
  );
end;
$$;

revoke all on function public.place_order(jsonb) from public;
grant execute on function public.place_order(jsonb) to anon, authenticated;

-- Staff-side helpers can be called directly.
grant execute on function public.next_order_code() to authenticated;
grant execute on function public.next_loan_reference() to authenticated;

-- ================================================================ track_order
-- Requires BOTH the order code and the phone used to place it, and returns only
-- that order's customer-safe fields.
create or replace function public.track_order(p_code text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_phone text := public.normalise_phone(p_phone);
  v_order public.orders;
  v_items jsonb;
  v_events jsonb;
begin
  if p_code is null or btrim(p_code) = '' or v_phone is null then
    return null;
  end if;

  select o.* into v_order
  from public.orders o
  join public.customers c on c.id = o.customer_id
  where upper(o.public_code) = upper(btrim(p_code))
    and c.phone = v_phone
  limit 1;

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'variety_id', i.variety_id,
           'variety_name', v.short_name,
           'trays', i.quantity_trays,
           'unit_price', i.unit_price,
           'quantity', i.quantity
         ) order by v.sort_order), '[]'::jsonb)
    into v_items
  from public.order_items i
  join public.varieties v on v.id = i.variety_id
  where i.order_id = v_order.id;

  select coalesce(jsonb_agg(jsonb_build_object(
           'status', e.status,
           'note', e.note,
           'created_at', e.created_at
         ) order by e.created_at), '[]'::jsonb)
    into v_events
  from public.order_events e
  where e.order_id = v_order.id;

  return jsonb_build_object(
    'public_code', v_order.public_code,
    'customer_name', (select c.name from public.customers c where c.id = v_order.customer_id),
    'status', v_order.status,
    'delivery_location', v_order.delivery_location,
    'delivery_date', v_order.delivery_date,
    'total_amount', v_order.total_amount,
    'payment_status', v_order.payment_status,
    'created_at', v_order.created_at,
    'items', v_items,
    'events', v_events
  );
end;
$$;

revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;

-- =========================================================== register_customer
-- A customer account is created by Supabase Auth; this links a customers row to
-- that auth user. Deliberately refuses to "claim" a phone number that already
-- exists, so nobody can take over a farmer's order history by guessing a phone.
create or replace function public.register_customer(
  p_name text, p_phone text, p_email text, p_location text,
  p_sms boolean default false, p_whatsapp boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid    uuid := auth.uid();
  v_phone  text := public.normalise_phone(p_phone);
  v_id     text;
  v_exists text;
begin
  if v_uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_name, ''))) < 2 then
    raise exception 'Enter your full name.' using errcode = '22023';
  end if;
  if v_phone is null or v_phone !~ '^0[17][0-9]{8}$' then
    raise exception 'Enter a valid Kenyan mobile number.' using errcode = '22023';
  end if;

  -- Already linked? Just return it (idempotent).
  select id into v_id from public.customers where auth_user_id = v_uid;
  if v_id is not null then
    return jsonb_build_object('id', v_id, 'created', false);
  end if;

  select id into v_exists from public.customers where phone = v_phone;
  if v_exists is not null then
    raise exception 'That phone number is already on a nursery record. Call the nursery to link your account.'
      using errcode = '22023';
  end if;

  v_id := 'cus-' || replace(gen_random_uuid()::text, '-', '');
  insert into public.customers (id, auth_user_id, name, phone, email, location, sms_updates, whatsapp_updates)
  values (v_id, v_uid, btrim(p_name), v_phone, nullif(btrim(coalesce(p_email, '')), ''), coalesce(p_location, ''),
          coalesce(p_sms, false), coalesce(p_whatsapp, false));

  return jsonb_build_object('id', v_id, 'created', true);
end;
$$;

revoke all on function public.register_customer(text, text, text, text, boolean, boolean) from public, anon;
grant execute on function public.register_customer(text, text, text, text, boolean, boolean) to authenticated;

-- ================================================================ audit trail
-- The log must be writable by the database only. SECURITY DEFINER lets the
-- trigger write past RLS; the client has no insert policy at all.
create or replace function public.write_audit(
  p_action text, p_table text, p_record_id text, p_detail text, p_actor_name text default null
) returns void
language sql
security definer
set search_path = public, auth
as $$
  insert into public.audit_log (user_id, actor_name, action, table_name, record_id, detail)
  values (
    -- Only staff/admin auth users have a profiles row; a customer session has a
    -- valid auth.uid() but no profile, and the FK would reject it.
    (select p.id from public.profiles p where p.id = auth.uid()),
    coalesce(
      p_actor_name,
      (select full_name from public.profiles where id = auth.uid()),
      case when auth.uid() is null then 'Public order form' else 'Customer' end
    ),
    p_action, p_table, coalesce(p_record_id, ''), coalesce(p_detail, '')
  );
$$;

create or replace function public.audit_row()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_action text := lower(tg_op);
  v_detail text;
  v_id     text;
  v_actor  text;
begin
  if tg_op = 'DELETE' then
    v_id := coalesce(old.id::text, '');
  else
    v_id := coalesce(new.id::text, '');
  end if;

  if tg_table_name = 'orders' then
    if tg_op = 'UPDATE' then
      v_detail := format('Order %s: %s → %s', coalesce(new.public_code, ''), old.status, new.status);
    else
      v_detail := format('Order %s %s · %s', coalesce(new.public_code, ''), v_action, coalesce(new.delivery_location, ''));
    end if;
  elsif tg_table_name = 'tray_loans' then
    v_detail := format('Loan %s · %s trays · %s', coalesce(new.loan_reference, ''),
                       coalesce(new.trays_issued, 0), coalesce(new.notes, ''));
  elsif tg_table_name = 'customers' then
    v_detail := format('Customer %s', coalesce(new.name, old.name, ''));
    v_actor := coalesce(new.name, old.name);
  elsif tg_table_name = 'batches' then
    v_detail := format('Batch %s · %s seedlings', coalesce(new.batch_code, ''), coalesce(new.quantity_sown, 0));
  else
    v_detail := format('%s %s', tg_table_name, v_action);
  end if;

  perform public.write_audit(v_action, tg_table_name, v_id, v_detail, v_actor);

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_audit on public.orders;
create trigger trg_orders_audit
  after insert or update or delete on public.orders
  for each row execute function public.audit_row();

drop trigger if exists trg_loans_audit on public.tray_loans;
create trigger trg_loans_audit
  after insert or update or delete on public.tray_loans
  for each row execute function public.audit_row();

drop trigger if exists trg_customers_audit on public.customers;
create trigger trg_customers_audit
  after insert or update on public.customers
  for each row execute function public.audit_row();

drop trigger if exists trg_batches_audit on public.batches;
create trigger trg_batches_audit
  after insert or update on public.batches
  for each row execute function public.audit_row();

-- ================================================================ ledger guard
-- A loan can never refund or retain more deposit than was received.
create or replace function public.check_deposit_ledger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_received int;
  v_spent    int;
begin
  select coalesce(sum(case when type = 'received' then amount else 0 end), 0),
         coalesce(sum(case when type in ('retained','refunded') then amount else 0 end), 0)
    into v_received, v_spent
  from public.tray_deposit_events
  where loan_id = new.loan_id;

  if v_spent > v_received then
    raise exception 'Deposit ledger mismatch on loan %: % accounted for of % received.',
      new.loan_id, v_spent, v_received using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_deposit_ledger on public.tray_deposit_events;
create trigger trg_deposit_ledger
  after insert on public.tray_deposit_events
  for each row execute function public.check_deposit_ledger();

-- ================================================================ demo reset
-- Clears the optional demo data (see 0005) without touching real records.
create or replace function public.reset_demo_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only an admin can reset demo data.' using errcode = '42501';
  end if;

  delete from public.customer_requests where customer_id in (select id from public.customers where is_demo);
  delete from public.tray_deposit_events where customer_id in (select id from public.customers where is_demo);
  delete from public.order_events where order_id in (
    select o.id from public.orders o join public.customers c on c.id = o.customer_id where c.is_demo
  );
  delete from public.payments where order_id in (
    select o.id from public.orders o join public.customers c on c.id = o.customer_id where c.is_demo
  );
  delete from public.order_items where order_id in (
    select o.id from public.orders o join public.customers c on c.id = o.customer_id where c.is_demo
  );
  delete from public.tray_loans where customer_id in (select id from public.customers where is_demo);
  delete from public.orders where customer_id in (select id from public.customers where is_demo);
  delete from public.customers where is_demo;
  delete from public.batches where id in (select id from public.batches where notes = 'demo');
end;
$$;

revoke all on function public.reset_demo_data() from public, anon;
grant execute on function public.reset_demo_data() to authenticated;
