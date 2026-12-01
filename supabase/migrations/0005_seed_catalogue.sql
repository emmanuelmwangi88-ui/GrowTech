-- ============================================================
-- 0005_seed_catalogue.sql — the real product catalogue and settings
--
-- This is content, not demo data: edit these rows in the staff dashboard or
-- here. Photo paths are relative to the site root; move them to Supabase
-- Storage (see docs/SUPABASE-SETUP.md) when you upload your own photography.
--
-- Run after 0003_functions.sql.
-- ============================================================

update public.settings set
  nursery_name          = 'Growtech Nurseries',
  nursery_phone         = '+254 700 123 456',
  nursery_whatsapp      = '254700123456',
  nursery_email         = 'hello@growtechnurseries.co.ke',
  loan_period_days      = 14,
  low_stock_threshold   = 600,
  tray_deposit_per_tray = 100,
  tray_replacement_fee  = 450
where id = 'default';

insert into public.varieties
  (id, name, short_name, botanical, category, price_per_tray, price_per_seedling,
   tray_capacity, description, photo_url, growing_notes, is_active, sort_order)
values
  ('var-tomato', 'Tomato — Rio Grande F1', 'Tomato', 'Solanum lycopersicum', 'Tomato', 1800, 20, 100, 'A firm, plum-shaped tomato that travels well and is a dependable choice for open-field growing. Our Rio Grande seedlings are raised under shade net and hardened off before collection.', 'assets/img/pexels-36780006-900x675.jpg', '{"spacing":"60 cm between rows · 45 cm between plants","days_to_transplant":"21–28 days from sowing","season":"Year-round; best in the long rains and early dry season","sun":"Full sun · 6–8 hours a day","soil":"Well-drained loam, pH 5.8–6.8","feeding":"Top-dress at flowering; stake or trellis at 30 cm"}', true, 1),
  ('var-sukuma', 'Sukuma wiki — KH1 Improved', 'Sukuma wiki', 'Brassica oleracea var. acephala', 'Leafy greens', 900, 10, 100, 'The everyday Kenyan greens, bred for steady leaf production and good tolerance to heat. Cut-and-come-again harvesting starts about six weeks after transplanting.', 'assets/img/pexels-18764109-900x675.jpg', '{"spacing":"45 cm between rows · 30 cm between plants","days_to_transplant":"21–28 days from sowing","season":"Year-round · performs well in cool, highland areas","sun":"Full sun to light shade","soil":"Fertile, well-drained loam rich in organic matter","feeding":"Harvest outer leaves; foliar feed after each cut"}', true, 2),
  ('var-onion', 'Onion — Red Creole', 'Onion', 'Allium cepa', 'Onion', 1100, 12, 100, 'A well-known red-skinned onion with good storage life. Seedlings are uniform and ready for a sunny, well-prepared bed.', 'assets/img/pexels-7457205-900x675.jpg', '{"spacing":"30 cm between rows · 10 cm between plants","days_to_transplant":"35–45 days from sowing","season":"Plant in the dry season; harvest before the long rains","sun":"Full sun","soil":"Loose, sandy loam · avoid heavy clay","feeding":"Low nitrogen; stop watering as tops begin to fall"}', true, 3),
  ('var-cabbage', 'Cabbage — Gloria F1', 'Cabbage', 'Brassica oleracea var. capitata', 'Cabbage', 1200, 14, 100, 'A compact, dark-green cabbage with a solid head and a steady market. It is our most requested variety for school gardens and market plots.', 'assets/img/pexels-10954299-900x675.jpg', '{"spacing":"60 cm between rows · 40 cm between plants","days_to_transplant":"25–30 days from sowing","season":"Year-round · strongest in cool months","sun":"Full sun to afternoon shade","soil":"Moist, well-drained loam pH 6.0–6.8","feeding":"Earth up at 4 weeks; watch for aphids on new leaves"}', true, 4),
  ('var-capsicum', 'Capsicum — California Wonder', 'Capsicum', 'Capsicum annuum', 'Capsicum', 1600, 18, 100, 'A blocky green-to-red sweet pepper for greenhouse and open-field growers. Seedlings arrive well-rooted for a strong start.', 'assets/img/pexels-9510451-900x675.jpg', '{"spacing":"60 cm between rows · 45 cm between plants","days_to_transplant":"30–35 days from sowing","season":"Warm months; avoid cold nights below 12°C","sun":"Full sun · sheltered from strong wind","soil":"Rich, well-drained loam · consistent moisture","feeding":"Mulch and stake; feed potassium as fruit sets"}', true, 5),
  ('var-spinach', 'Spinach — Fordhook Giant', 'Spinach', 'Spinacia oleracea', 'Leafy greens', 850, 10, 100, 'A fast, broad-leaved spinach for kitchen gardens and quick market crops. Ready to start harvesting just over a month after transplanting.', 'assets/img/pexels-7658769-900x675.jpg', '{"spacing":"30 cm between rows · 15 cm between plants","days_to_transplant":"18–24 days from sowing","season":"Cool season · grows well under light shade","sun":"Partial shade to full sun","soil":"Loose, fertile soil with steady moisture","feeding":"Succession-sow every 3 weeks; harvest outer leaves"}', true, 6),
  ('var-tomato-anna', 'Tomato — Anna F1', 'Anna tomato', 'Solanum lycopersicum', 'Tomato', 1900, 21, 100, 'A high-yielding indeterminate tomato for greenhouse and open-field growers. Strong, uniform seedlings with good early vigour for a long harvest window.', 'assets/img/pexels-31677155-900x675.jpg', '{"spacing":"60 cm between rows · 45 cm between plants","days_to_transplant":"21–28 days from sowing","season":"Year-round under cover · protect from heavy rain","sun":"Full sun · 6–8 hours a day","soil":"Well-drained loam, pH 5.8–6.8, with compost","feeding":"Stake early; top-dress at flowering and keep moisture even"}', true, 7),
  ('var-kale', 'Kale — Thousand Headed', 'Kale', 'Brassica oleracea var. acephala', 'Leafy greens', 950, 11, 100, 'A hardy, continuous-harvest collard green with broad tender leaves. A steady choice for market gardens and school plots through cool and warm months.', 'assets/img/pexels-1634356-900x675.jpg', '{"spacing":"45 cm between rows · 30 cm between plants","days_to_transplant":"21–28 days from sowing","season":"Year-round · strongest in cool, highland conditions","sun":"Full sun to light afternoon shade","soil":"Fertile loam with plenty of compost and steady moisture","feeding":"Cut outer leaves first; foliar feed after each harvest"}', true, 8),
  ('var-chilli', 'Chilli — Cayenne', 'Chilli', 'Capsicum annuum', 'Capsicum', 1500, 17, 100, 'A productive, pungent chilli for open-field and tunnel growing. Plants carry well through a long picking season and suit fresh-market and processing buyers.', 'assets/img/pexels-14944635-900x675.jpg', '{"spacing":"50 cm between rows · 40 cm between plants","days_to_transplant":"30–35 days from sowing","season":"Warm months · plant after the last cold nights","sun":"Full sun · sheltered from strong wind","soil":"Loose, well-drained loam; avoid waterlogging","feeding":"Pinch early flowers if needed; feed potassium at fruit set"}', true, 9),
  ('var-broccoli', 'Broccoli — Calabrese', 'Broccoli', 'Brassica oleracea var. italica', 'Broccoli', 1250, 14, 100, 'A dependable green broccoli with a firm central head and good side-shoot production. Well-rooted seedlings that establish quickly in a prepared bed.', 'assets/img/pexels-5306215-900x675.jpg', '{"spacing":"60 cm between rows · 45 cm between plants","days_to_transplant":"24–30 days from sowing","season":"Cooler months · can be succession-planted","sun":"Full sun · light shade in hot weather","soil":"Moist, fertile loam pH 6.0–6.8","feeding":"Earth up once; water steadily and harvest while heads are tight"}', true, 10)
on conflict (id) do update set
  name               = excluded.name,
  short_name         = excluded.short_name,
  botanical          = excluded.botanical,
  category           = excluded.category,
  price_per_tray     = excluded.price_per_tray,
  price_per_seedling = excluded.price_per_seedling,
  tray_capacity      = excluded.tray_capacity,
  description        = excluded.description,
  photo_url          = excluded.photo_url,
  growing_notes      = excluded.growing_notes,
  is_active          = excluded.is_active,
  sort_order         = excluded.sort_order;

-- A starting batch per variety so the stock screens are not empty on day one.
insert into public.batches
  (id, batch_code, variety_id, date_sown, expected_ready_date, quantity_sown, quantity_available, status)
select
  'bat-' || v.id,
  'B-' || (1000 + row_number() over (order by v.sort_order))::text,
  v.id,
  current_date - 21,
  current_date + 7,
  2000,
  1200,
  'ready'
from public.varieties v
where not exists (select 1 from public.batches b where b.variety_id = v.id);
