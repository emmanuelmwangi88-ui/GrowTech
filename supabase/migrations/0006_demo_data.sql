-- ============================================================
-- 0006_demo_data.sql — OPTIONAL sample trading history
--
-- Gives the staff dashboard something to show while you are setting things up:
-- five farmers, batches, orders in every status, tray loans (including an
-- overdue one and one already returned with damage) and a customer request.
--
-- Every row is marked is_demo = true. When the nursery goes live, sign in as an
-- admin and run:   select public.reset_demo_data();
-- …or simply skip this file entirely.
--
-- Dates are relative to the day you run it, so "overdue" always looks overdue.
--
-- Run after 0005_seed_catalogue.sql.
-- ============================================================

insert into public.customers (id, name, phone, email, location, notes, sms_updates, whatsapp_updates, is_demo)
values
  ('cus-demo-grace',  'Grace Wambui',  '0712345678', 'grace@example.com', 'Juja',       'Prefers seedlings delivered before 10am.', true,  true,  true),
  ('cus-demo-peter',  'Peter Kariuki', '0722334455', 'peter@example.com', 'Ruiru',      'Borrows 6 trays each tomato season.',      true,  false, true),
  ('cus-demo-mary',   'Mary Njeri',    '0733445566', null,                'Githurai',   'Pays by M-Pesa on delivery.',              true,  false, true),
  ('cus-demo-samuel', 'Samuel Otieno', '0744556677', null,                'Kikuyu',     '',                                         false, false, true),
  ('cus-demo-esther', 'Esther Muthoni','0755667788', null,                'Thika',      'School kitchen garden contact.',           false, false, true)
on conflict (id) do nothing;

insert into public.batches
  (id, batch_code, variety_id, date_sown, expected_ready_date, quantity_sown, quantity_available, status, notes)
values
  ('bat-demo-1', 'B-2001', 'var-tomato',       current_date - 24, current_date + 2,  2400,  300, 'ready',     'demo'),
  ('bat-demo-2', 'B-2002', 'var-sukuma',       current_date - 19, current_date + 4,  2000,  880, 'ready',     'demo'),
  ('bat-demo-3', 'B-2003', 'var-cabbage',      current_date - 30, current_date + 1,  3000,  150, 'ready',     'demo'),
  ('bat-demo-4', 'B-2004', 'var-onion',        current_date - 40, current_date + 5,  2500,  600, 'growing',   'demo'),
  ('bat-demo-5', 'B-2005', 'var-capsicum',     current_date - 12, current_date + 18, 1800, 1800, 'growing',   'demo'),
  ('bat-demo-6', 'B-2006', 'var-spinach',      current_date - 8,  current_date + 14, 2200, 2200, 'growing',   'demo')
on conflict (id) do nothing;

insert into public.orders
  (id, public_code, customer_id, status, delivery_location, delivery_date,
   total_amount, payment_status, channel, notes, created_at)
values
  ('ord-demo-1', 'GT-9001', 'cus-demo-grace',  'delivered', 'Juja',      current_date - 4,  3600, 'paid',   'walk-in', 'Call on arrival at the gate.', now() - interval '7 days'),
  ('ord-demo-2', 'GT-9002', 'cus-demo-peter',  'ready',     'Ruiru',     current_date + 1,  3600, 'unpaid', 'phone',   '',                            now() - interval '5 days'),
  ('ord-demo-3', 'GT-9003', 'cus-demo-mary',   'confirmed', 'Githurai',  current_date + 2,   850, 'partial','website', '',                            now() - interval '2 days'),
  ('ord-demo-4', 'GT-9004', 'cus-demo-samuel', 'new',       'Kikuyu',    current_date + 3,  1900, 'unpaid', 'website', 'Please deliver in the morning.', now() - interval '1 day'),
  ('ord-demo-5', 'GT-9005', 'cus-demo-esther', 'cancelled', 'Thika',     current_date - 1,  1200, 'unpaid', 'phone',   'Cancelled — school closed early.', now() - interval '6 days')
on conflict (id) do nothing;

insert into public.order_items (id, order_id, variety_id, quantity_trays, unit_price, quantity)
values
  ('itm-demo-1', 'ord-demo-1', 'var-tomato',  2, 1800, 200),
  ('itm-demo-2', 'ord-demo-2', 'var-cabbage', 3, 1200, 300),
  ('itm-demo-3', 'ord-demo-3', 'var-spinach', 1,  850, 100),
  ('itm-demo-4', 'ord-demo-4', 'var-tomato-anna', 1, 1900, 100),
  ('itm-demo-5', 'ord-demo-5', 'var-cabbage', 1, 1200, 100)
on conflict (id) do nothing;

insert into public.order_events (id, order_id, status, note, actor, created_at)
values
  ('oev-demo-1', 'ord-demo-1', 'new',       'Order request received',                 'Public order form', now() - interval '7 days'),
  ('oev-demo-2', 'ord-demo-1', 'confirmed', 'Availability checked and order confirmed','Brian Mwangi',      now() - interval '6 days'),
  ('oev-demo-3', 'ord-demo-1', 'delivered', 'Delivered to the farm gate',             'Brian Mwangi',      now() - interval '4 days'),
  ('oev-demo-4', 'ord-demo-2', 'new',       'Order request received',                 'Public order form', now() - interval '5 days'),
  ('oev-demo-5', 'ord-demo-2', 'ready',     'Seedlings packed and ready',              'Wanjiru Kamau',     now() - interval '1 day'),
  ('oev-demo-6', 'ord-demo-3', 'new',       'Order request received',                 'Public order form', now() - interval '2 days'),
  ('oev-demo-7', 'ord-demo-3', 'confirmed', 'Confirmed by phone, deposit received',    'Wanjiru Kamau',     now() - interval '2 days'),
  ('oev-demo-8', 'ord-demo-4', 'new',       'Order request received',                 'Public order form', now() - interval '1 day')
on conflict (id) do nothing;

insert into public.tray_loans
  (id, loan_reference, order_id, customer_id, trays_issued, trays_damaged, trays_missing,
   date_issued, due_date, date_returned, deposit_amount, notes)
values
  ('loan-demo-1', 'L-9001', 'ord-demo-1', 'cus-demo-grace',  2, 0, 0, current_date - 5,  current_date + 9,  null,             500,  'Standard 14-day loan.'),
  ('loan-demo-2', 'L-9002', 'ord-demo-2', 'cus-demo-peter',  6, 0, 0, current_date - 20, current_date - 6,  null,             1000, 'Reminder sent by SMS.'),
  ('loan-demo-3', 'L-9003', 'ord-demo-3', 'cus-demo-mary',   3, 1, 0, current_date - 21, current_date - 7,  current_date - 8, 300,  'One tray cracked; deposit partly retained.'),
  ('loan-demo-4', 'L-9004', null,         'cus-demo-samuel', 4, 0, 0, current_date - 18, current_date - 4,  null,             400,  'Walk-in customer. Follow up by phone.')
on conflict (id) do nothing;

insert into public.tray_deposit_events (id, loan_id, customer_id, type, amount, note, actor, created_at)
values
  ('dep-demo-1', 'loan-demo-1', 'cus-demo-grace',  'received', 500, 'Deposit received when trays were issued', 'Wanjiru Kamau',  now() - interval '5 days'),
  ('dep-demo-2', 'loan-demo-2', 'cus-demo-peter',  'received', 1000,'Deposit received when trays were issued', 'Brian Mwangi',   now() - interval '20 days'),
  ('dep-demo-3', 'loan-demo-3', 'cus-demo-mary',   'received', 300, 'Deposit received when trays were issued', 'Brian Mwangi',   now() - interval '21 days'),
  ('dep-demo-4', 'loan-demo-3', 'cus-demo-mary',   'retained', 300, 'Deposit retained for one damaged tray',   'Wanjiru Kamau',  now() - interval '8 days'),
  ('dep-demo-5', 'loan-demo-4', 'cus-demo-samuel', 'received', 400, 'Deposit received at the counter',         'Brian Mwangi',   now() - interval '18 days')
on conflict (id) do nothing;

insert into public.payments (id, order_id, amount, method, status, mpesa_receipt, recorded_by, reference)
values
  ('pay-demo-1', 'ord-demo-1', 3600, 'mpesa', 'confirmed', 'QK12AB34CD', null, 'Settlement on delivery'),
  ('pay-demo-2', 'ord-demo-3', 400,  'mpesa', 'confirmed', 'QK98ZY76XW', null, 'Deposit')
on conflict (id) do nothing;

insert into public.customer_requests
  (id, customer_id, order_id, type, message, status, created_by, staff_note, created_at)
values
  ('req-demo-1', 'cus-demo-peter', 'ord-demo-2', 'Change delivery date',
   'Can the cabbage order come one day later? I will be at the farm on the original day.',
   'open', 'customer', '', now() - interval '1 day'),
  ('req-demo-2', 'cus-demo-mary', 'ord-demo-3', 'Add more trays',
   'Please add one more tray of sukuma wiki if it is available with the same delivery.',
   'open', 'customer', '', now() - interval '1 day')
on conflict (id) do nothing;
