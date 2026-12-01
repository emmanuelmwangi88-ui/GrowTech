/* ============================================================
   js/data/seed.js
   Prototype seed data (stands in for Supabase fixtures) and buildSeedData().
   ============================================================ */
import { addDays, todayISO, uid } from '../core/format.js';

export const SEED_VARIETIES = [
  {id:'var-tomato',name:'Tomato — Rio Grande F1',short_name:'Tomato',botanical:'Solanum lycopersicum',category:'Tomato',price_per_tray:1800,price_per_seedling:20,tray_capacity:100,photo_url:'assets/img/pexels-36780006-900x675.jpg',is_active:true,description:'A firm, plum-shaped tomato that travels well and is a dependable choice for open-field growing. Our Rio Grande seedlings are raised under shade net and hardened off before collection.',growing_notes:{spacing:'60 cm between rows · 45 cm between plants',days_to_transplant:'21–28 days from sowing',season:'Year-round; best in the long rains and early dry season',sun:'Full sun · 6–8 hours a day',soil:'Well-drained loam, pH 5.8–6.8',feeding:'Top-dress at flowering; stake or trellis at 30 cm'}},
  {id:'var-sukuma',name:'Sukuma wiki — KH1 Improved',short_name:'Sukuma wiki',botanical:'Brassica oleracea var. acephala',category:'Leafy greens',price_per_tray:900,price_per_seedling:10,tray_capacity:100,photo_url:'assets/img/pexels-18764109-900x675.jpg',is_active:true,description:'The everyday Kenyan greens, bred for steady leaf production and good tolerance to heat. Cut-and-come-again harvesting starts about six weeks after transplanting.',growing_notes:{spacing:'45 cm between rows · 30 cm between plants',days_to_transplant:'21–28 days from sowing',season:'Year-round · performs well in cool, highland areas',sun:'Full sun to light shade',soil:'Fertile, well-drained loam rich in organic matter',feeding:'Harvest outer leaves; foliar feed after each cut'}},
  {id:'var-onion',name:'Onion — Red Creole',short_name:'Onion',botanical:'Allium cepa',category:'Onion',price_per_tray:1100,price_per_seedling:12,tray_capacity:100,photo_url:'assets/img/pexels-7457205-900x675.jpg',is_active:true,description:'A well-known red-skinned onion with good storage life. Seedlings are uniform and ready for a sunny, well-prepared bed.',growing_notes:{spacing:'30 cm between rows · 10 cm between plants',days_to_transplant:'35–45 days from sowing',season:'Plant in the dry season; harvest before the long rains',sun:'Full sun',soil:'Loose, sandy loam · avoid heavy clay',feeding:'Low nitrogen; stop watering as tops begin to fall'}},
  {id:'var-cabbage',name:'Cabbage — Gloria F1',short_name:'Cabbage',botanical:'Brassica oleracea var. capitata',category:'Cabbage',price_per_tray:1200,price_per_seedling:14,tray_capacity:100,photo_url:'assets/img/pexels-10954299-900x675.jpg',is_active:true,description:'A compact, dark-green cabbage with a solid head and a steady market. It is our most requested variety for school gardens and market plots.',growing_notes:{spacing:'60 cm between rows · 40 cm between plants',days_to_transplant:'25–30 days from sowing',season:'Year-round · strongest in cool months',sun:'Full sun to afternoon shade',soil:'Moist, well-drained loam pH 6.0–6.8',feeding:'Earth up at 4 weeks; watch for aphids on new leaves'}},
  {id:'var-capsicum',name:'Capsicum — California Wonder',short_name:'Capsicum',botanical:'Capsicum annuum',category:'Capsicum',price_per_tray:1600,price_per_seedling:18,tray_capacity:100,photo_url:'assets/img/pexels-9510451-900x675.jpg',is_active:true,description:'A blocky green-to-red sweet pepper for greenhouse and open-field growers. Seedlings arrive well-rooted for a strong start.',growing_notes:{spacing:'60 cm between rows · 45 cm between plants',days_to_transplant:'30–35 days from sowing',season:'Warm months; avoid cold nights below 12°C',sun:'Full sun · sheltered from strong wind',soil:'Rich, well-drained loam · consistent moisture',feeding:'Mulch and stake; feed potassium as fruit sets'}},
  {id:'var-spinach',name:'Spinach — Fordhook Giant',short_name:'Spinach',botanical:'Spinacia oleracea',category:'Leafy greens',price_per_tray:850,price_per_seedling:10,tray_capacity:100,photo_url:'assets/img/pexels-7658769-900x675.jpg',is_active:true,description:'A fast, broad-leaved spinach for kitchen gardens and quick market crops. Ready to start harvesting just over a month after transplanting.',growing_notes:{spacing:'30 cm between rows · 15 cm between plants',days_to_transplant:'18–24 days from sowing',season:'Cool season · grows well under light shade',sun:'Partial shade to full sun',soil:'Loose, fertile soil with steady moisture',feeding:'Succession-sow every 3 weeks; harvest outer leaves'}},
  {id:'var-tomato-anna',name:'Tomato — Anna F1',short_name:'Anna tomato',botanical:'Solanum lycopersicum',category:'Tomato',price_per_tray:1900,price_per_seedling:21,tray_capacity:100,photo_url:'assets/img/pexels-31677155-900x675.jpg',is_active:true,description:'A high-yielding indeterminate tomato for greenhouse and open-field growers. Strong, uniform seedlings with good early vigour for a long harvest window.',growing_notes:{spacing:'60 cm between rows · 45 cm between plants',days_to_transplant:'21–28 days from sowing',season:'Year-round under cover · protect from heavy rain',sun:'Full sun · 6–8 hours a day',soil:'Well-drained loam, pH 5.8–6.8, with compost',feeding:'Stake early; top-dress at flowering and keep moisture even'}},
  {id:'var-kale',name:'Kale — Thousand Headed',short_name:'Kale',botanical:'Brassica oleracea var. acephala',category:'Leafy greens',price_per_tray:950,price_per_seedling:11,tray_capacity:100,photo_url:'assets/img/pexels-1634356-900x675.jpg',is_active:true,description:'A hardy, continuous-harvest collard green with broad tender leaves. A steady choice for market gardens and school plots through cool and warm months.',growing_notes:{spacing:'45 cm between rows · 30 cm between plants',days_to_transplant:'21–28 days from sowing',season:'Year-round · strongest in cool, highland conditions',sun:'Full sun to light afternoon shade',soil:'Fertile loam with plenty of compost and steady moisture',feeding:'Cut outer leaves first; foliar feed after each harvest'}},
  {id:'var-chilli',name:'Chilli — Cayenne',short_name:'Chilli',botanical:'Capsicum annuum',category:'Capsicum',price_per_tray:1500,price_per_seedling:17,tray_capacity:100,photo_url:'assets/img/pexels-14944635-900x675.jpg',is_active:true,description:'A productive, pungent chilli for open-field and tunnel growing. Plants carry well through a long picking season and suit fresh-market and processing buyers.',growing_notes:{spacing:'50 cm between rows · 40 cm between plants',days_to_transplant:'30–35 days from sowing',season:'Warm months · plant after the last cold nights',sun:'Full sun · sheltered from strong wind',soil:'Loose, well-drained loam; avoid waterlogging',feeding:'Pinch early flowers if needed; feed potassium at fruit set'}},
  {id:'var-broccoli',name:'Broccoli — Calabrese',short_name:'Broccoli',botanical:'Brassica oleracea var. italica',category:'Broccoli',price_per_tray:1250,price_per_seedling:14,tray_capacity:100,photo_url:'assets/img/pexels-5306215-900x675.jpg',is_active:true,description:'A dependable green broccoli with a firm central head and good side-shoot production. Well-rooted seedlings that establish quickly in a prepared bed.',growing_notes:{spacing:'60 cm between rows · 45 cm between plants',days_to_transplant:'24–30 days from sowing',season:'Cooler months · can be succession-planted',sun:'Full sun · light shade in hot weather',soil:'Moist, fertile loam pH 6.0–6.8',feeding:'Earth up once; water steadily and harvest while heads are tight'}}
];

export const SEED_BATCHES = [
  {id:'bat-1041',batch_code:'B-1041',variety_id:'var-tomato',date_sown:'2026-01-28',expected_ready_date:'2026-02-25',quantity_sown:2400,quantity_available:1240,status:'ready'},
  {id:'bat-1042',batch_code:'B-1042',variety_id:'var-sukuma',date_sown:'2026-02-01',expected_ready_date:'2026-02-27',quantity_sown:2000,quantity_available:880,status:'ready'},
  {id:'bat-1043',batch_code:'B-1043',variety_id:'var-onion',date_sown:'2026-02-05',expected_ready_date:'2026-03-18',quantity_sown:1500,quantity_available:560,status:'ready'},
  {id:'bat-1044',batch_code:'B-1044',variety_id:'var-cabbage',date_sown:'2026-02-03',expected_ready_date:'2026-03-02',quantity_sown:2400,quantity_available:1800,status:'ready'},
  {id:'bat-1045',batch_code:'B-1045',variety_id:'var-capsicum',date_sown:'2026-02-08',expected_ready_date:'2026-03-15',quantity_sown:1200,quantity_available:420,status:'growing'},
  {id:'bat-1046',batch_code:'B-1046',variety_id:'var-spinach',date_sown:'2026-02-12',expected_ready_date:'2026-03-10',quantity_sown:1600,quantity_available:1320,status:'ready'},
  {id:'bat-1047',batch_code:'B-1047',variety_id:'var-tomato',date_sown:'2026-02-20',expected_ready_date:'2026-03-20',quantity_sown:3000,quantity_available:2900,status:'growing'},
  {id:'bat-1048',batch_code:'B-1048',variety_id:'var-tomato',date_sown:'2026-01-30',expected_ready_date:'2026-02-27',quantity_sown:3200,quantity_available:2800,status:'ready'},
  {id:'bat-1049',batch_code:'B-1049',variety_id:'var-sukuma',date_sown:'2026-02-02',expected_ready_date:'2026-03-01',quantity_sown:3000,quantity_available:2400,status:'ready'},
  {id:'bat-1050',batch_code:'B-1050',variety_id:'var-onion',date_sown:'2026-02-04',expected_ready_date:'2026-03-16',quantity_sown:2600,quantity_available:2100,status:'ready'},
  {id:'bat-1051',batch_code:'B-1051',variety_id:'var-cabbage',date_sown:'2026-02-01',expected_ready_date:'2026-02-28',quantity_sown:3600,quantity_available:3200,status:'ready'},
  {id:'bat-1052',batch_code:'B-1052',variety_id:'var-capsicum',date_sown:'2026-01-27',expected_ready_date:'2026-02-24',quantity_sown:2200,quantity_available:1800,status:'ready'},
  {id:'bat-1053',batch_code:'B-1053',variety_id:'var-spinach',date_sown:'2026-02-06',expected_ready_date:'2026-03-03',quantity_sown:3000,quantity_available:2600,status:'ready'},
  {id:'bat-1054',batch_code:'B-1054',variety_id:'var-tomato-anna',date_sown:'2026-01-29',expected_ready_date:'2026-02-26',quantity_sown:2800,quantity_available:2400,status:'ready'},
  {id:'bat-1055',batch_code:'B-1055',variety_id:'var-kale',date_sown:'2026-02-02',expected_ready_date:'2026-03-02',quantity_sown:3000,quantity_available:2600,status:'ready'},
  {id:'bat-1056',batch_code:'B-1056',variety_id:'var-chilli',date_sown:'2026-01-26',expected_ready_date:'2026-02-23',quantity_sown:2000,quantity_available:1700,status:'ready'},
  {id:'bat-1057',batch_code:'B-1057',variety_id:'var-broccoli',date_sown:'2026-02-03',expected_ready_date:'2026-03-04',quantity_sown:2400,quantity_available:1900,status:'ready'},
  {id:'bat-1058',batch_code:'B-1058',variety_id:'var-cabbage',date_sown:'2026-02-18',expected_ready_date:'2026-03-22',quantity_sown:3200,quantity_available:3200,status:'growing'},
  {id:'bat-1059',batch_code:'B-1059',variety_id:'var-tomato-anna',date_sown:'2026-02-20',expected_ready_date:'2026-03-25',quantity_sown:3000,quantity_available:3000,status:'growing'}
];

/* Customer accounts are deliberately separate from staff users (auth.users +
   profiles). A farmer can self-register without ever gaining staff access. */
export const SEED_CUSTOMERS = [
  {id:'cus-grace',name:'Grace Wambui',phone:'0712345678',location:'Juja',notes:'Prefers seedlings delivered before 10am.',created_at:'2025-11-04T09:20:00.000Z',email:'grace@example.com',password:'growtech',sms_updates:true,whatsapp_updates:true,is_demo:true},
  {id:'cus-peter',name:'Peter Kariuki',phone:'0722334455',location:'Ruiru',notes:'Borrows 6 trays each tomato season.',created_at:'2025-12-12T14:05:00.000Z',email:'peter@example.com',password:'growtech',sms_updates:true,whatsapp_updates:false,is_demo:true},
  {id:'cus-mary',name:'Mary Njeri',phone:'0733445566',location:'Githurai',notes:'Pays by M-Pesa on delivery.',created_at:'2026-01-09T08:40:00.000Z',email:'',password:'',sms_updates:true,whatsapp_updates:false},
  {id:'cus-samuel',name:'Samuel Otieno',phone:'0744556677',location:'Kikuyu',notes:'',created_at:'2026-01-24T16:30:00.000Z',email:'',password:'',sms_updates:false,whatsapp_updates:false},
  {id:'cus-esther',name:'Esther Muthoni',phone:'0755667788',location:'Thika',notes:'School kitchen garden contact.',created_at:'2026-02-02T11:10:00.000Z',email:'',password:'',sms_updates:false,whatsapp_updates:false}
];

export const SEED_USERS = [
  {id:'usr-owner',full_name:'Wanjiru Kamau',email:'owner@growtechnurseries.co.ke',role:'admin',password:'growtech',is_demo:true,created_at:'2025-10-01T08:00:00.000Z'},
  {id:'usr-brian',full_name:'Brian Mwangi',email:'staff@growtechnurseries.co.ke',role:'staff',password:'growtech',is_demo:true,created_at:'2025-11-18T08:00:00.000Z'},
  {id:'usr-faith',full_name:'Faith Achieng',email:'faith@growtechnurseries.co.ke',role:'staff',password:'growtech',is_demo:true,created_at:'2026-01-14T08:00:00.000Z'}
];

export const SEED_SETTINGS = {loan_period_days:14,low_stock_threshold:600,tray_deposit_per_tray:100,tray_replacement_fee:450,nursery_name:'Growtech Nurseries',nursery_phone:'+254 700 123 456',nursery_email:'hello@growtechnurseries.co.ke',whatsapp:'254700123456'};

/* Order, loan and audit seeds are built with relative dates so the demo always has
   a useful "today", overdue loan and upcoming deliveries. */
export function seedOrders(){
  const now = new Date();
  const day = n => { const d = new Date(now); d.setDate(d.getDate()+n); return d.toISOString(); };
  const date = n => day(n).slice(0,10);
  return [
    {id:'ord-1042',public_code:'GT-1042',customer_id:'cus-grace',status:'delivered',delivery_location:'Juja',delivery_date:date(-4),total_amount:3600,payment_status:'paid',created_by:'usr-brian',created_at:day(-7),notes:'Call on arrival at the gate.'},
    {id:'ord-1043',public_code:'GT-1043',customer_id:'cus-peter',status:'ready',delivery_location:'Ruiru',delivery_date:date(0),total_amount:4800,payment_status:'deposit',created_by:'usr-brian',created_at:day(-10),notes:'Balance on delivery.'},
    {id:'ord-1044',public_code:'GT-1044',customer_id:'cus-mary',status:'confirmed',delivery_location:'Githurai',delivery_date:date(2),total_amount:1800,payment_status:'unpaid',created_by:'usr-owner',created_at:day(-2),notes:''},
    {id:'ord-1045',public_code:'GT-1045',customer_id:'cus-samuel',status:'new',delivery_location:'Kikuyu',delivery_date:date(3),total_amount:1100,payment_status:'unpaid',created_by:'usr-brian',created_at:day(0),notes:'Asked about onion spacing.'},
    {id:'ord-1046',public_code:'GT-1046',customer_id:'cus-esther',status:'delivered',delivery_location:'Thika',delivery_date:date(-6),total_amount:1700,payment_status:'paid',created_by:'usr-owner',created_at:day(-9),notes:'One damaged tray recorded at return.'},
    {id:'ord-1047',public_code:'GT-1047',customer_id:'cus-grace',status:'cancelled',delivery_location:'Juja',delivery_date:date(-1),total_amount:1200,payment_status:'unpaid',created_by:'usr-brian',created_at:day(-3),notes:'Customer changed planting date.'},
    {id:'ord-1048',public_code:'GT-1048',customer_id:'cus-peter',status:'new',delivery_location:'Ruiru',delivery_date:date(4),total_amount:4800,payment_status:'unpaid',created_by:'usr-owner',created_at:day(0),notes:'New order from the public site.'},
    {id:'ord-1049',public_code:'GT-1049',customer_id:'cus-mary',status:'confirmed',delivery_location:'Githurai',delivery_date:date(1),total_amount:850,payment_status:'deposit',created_by:'usr-faith',created_at:day(0),notes:'Pick-up if rain continues.'},
    {id:'ord-1050',public_code:'GT-1050',customer_id:'cus-grace',status:'confirmed',delivery_location:'Juja',delivery_date:date(3),total_amount:2700,payment_status:'deposit',created_by:'usr-owner',created_at:day(-1),notes:'Demo account order. Delivery before 10am please.'}
  ];
}
export const SEED_ORDER_ITEMS = [
  {id:'itm-1',order_id:'ord-1042',variety_id:'var-tomato',batch_id:'bat-1041',quantity_trays:2,unit_price:1800,quantity:200},
  {id:'itm-2',order_id:'ord-1043',variety_id:'var-cabbage',batch_id:'bat-1044',quantity_trays:3,unit_price:1200,quantity:300},
  {id:'itm-3',order_id:'ord-1043',variety_id:'var-capsicum',batch_id:'bat-1045',quantity_trays:0.75,unit_price:1600,quantity:75},
  {id:'itm-4',order_id:'ord-1044',variety_id:'var-sukuma',batch_id:'bat-1042',quantity_trays:2,unit_price:900,quantity:200},
  {id:'itm-5',order_id:'ord-1045',variety_id:'var-onion',batch_id:'bat-1043',quantity_trays:1,unit_price:1100,quantity:100},
  {id:'itm-6',order_id:'ord-1046',variety_id:'var-spinach',batch_id:'bat-1046',quantity_trays:2,unit_price:850,quantity:200},
  {id:'itm-7',order_id:'ord-1047',variety_id:'var-cabbage',batch_id:'bat-1044',quantity_trays:1,unit_price:1200,quantity:100},
  {id:'itm-8',order_id:'ord-1048',variety_id:'var-tomato',batch_id:'bat-1041',quantity_trays:2,unit_price:1800,quantity:200},
  {id:'itm-9',order_id:'ord-1048',variety_id:'var-capsicum',batch_id:'bat-1045',quantity_trays:0.75,unit_price:1600,quantity:75},
  {id:'itm-10',order_id:'ord-1049',variety_id:'var-spinach',batch_id:'bat-1046',quantity_trays:1,unit_price:850,quantity:100},
  {id:'itm-11',order_id:'ord-1050',variety_id:'var-tomato',batch_id:'bat-1041',quantity_trays:1,unit_price:1800,quantity:100},
  {id:'itm-12',order_id:'ord-1050',variety_id:'var-sukuma',batch_id:'bat-1042',quantity_trays:1,unit_price:900,quantity:100}
];
export function seedLoans(){
  const now = new Date();
  const day = n => { const d = new Date(now); d.setDate(d.getDate()+n); return d.toISOString(); };
  const date = n => day(n).slice(0,10);
  return [
    {id:'loan-201',order_id:'ord-1042',customer_id:'cus-grace',trays_issued:2,date_issued:date(-5),due_date:date(9),date_returned:null,trays_damaged:0,trays_missing:0,deposit_amount:500,notes:'Standard 14-day loan.'},
    {id:'loan-202',order_id:'ord-1046',customer_id:'cus-esther',trays_issued:2,date_issued:date(-20),due_date:date(-6),date_returned:date(-7),trays_damaged:1,trays_missing:0,deposit_amount:300,notes:'One tray cracked at the corner; deposit partly retained.'},
    {id:'loan-203',order_id:'ord-1043',customer_id:'cus-peter',trays_issued:6,date_issued:date(-20),due_date:date(-6),date_returned:null,trays_damaged:0,trays_missing:0,deposit_amount:1000,notes:'Reminder sent by SMS. Call before next delivery.'},
    {id:'loan-204',order_id:'ord-1044',customer_id:'cus-mary',trays_issued:3,date_issued:date(-3),due_date:date(11),date_returned:null,trays_damaged:0,trays_missing:0,deposit_amount:0,notes:''},
    {id:'loan-205',order_id:null,customer_id:'cus-samuel',trays_issued:4,date_issued:date(-18),due_date:date(-4),date_returned:null,trays_damaged:0,trays_missing:0,deposit_amount:400,notes:'Walk-in customer. Follow up by phone.'}
  ];
}
/* Shared operational records added after the first prototype:
   order_events (timeline), customer_requests (two-way follow-up) and
   tray_deposit_events (money and damage accountability). */
export function seedOrderEvents(){
  const out = [];
  const base = seedOrders();
  base.forEach(o=>{
    const code=o.public_code;
    out.push({id:uid('oev'),order_id:o.id,status:'new',note:'Order request received',actor:o.created_by?userName(o.created_by):'Public order form',created_at:o.created_at});
    if(['confirmed','ready','delivered'].includes(o.status)) out.push({id:uid('oev'),order_id:o.id,status:'confirmed',note:'Availability checked and order confirmed',actor:'Brian Mwangi',created_at:addDays(o.created_at.slice(0,10),1)+'T09:15:00.000Z'});
    if(['ready','delivered'].includes(o.status)) out.push({id:uid('oev'),order_id:o.id,status:'ready',note:'Seedlings packed and ready',actor:'Wanjiru Kamau',created_at:addDays(o.delivery_date,-1)+'T15:30:00.000Z'});
    if(o.status==='delivered') out.push({id:uid('oev'),order_id:o.id,status:'delivered',note:'Delivery completed',actor:'Brian Mwangi',created_at:o.delivery_date+'T11:00:00.000Z'});
    if(o.status==='cancelled') out.push({id:uid('oev'),order_id:o.id,status:'cancelled',note:'Cancelled at the customer’s request',actor:'Brian Mwangi',created_at:addDays(o.created_at.slice(0,10),1)+'T10:00:00.000Z'});
  });
  return out;
}
export function userName(id){ return (SEED_USERS.find(u=>u.id===id)||{}).full_name||'Nursery team'; }
export function seedCustomerRequests(){
  const today=todayISO();
  return [
    {id:'req-301',customer_id:'cus-peter',order_id:'ord-1043',type:'Change delivery date',message:'Can the cabbage order come one day later? I will be at the farm on the original day.',status:'open',created_by:'customer',created_at:addDays(today,-1)+'T16:20:00.000Z',staff_note:''},
    {id:'req-302',customer_id:'cus-mary',order_id:'ord-1044',type:'Add more trays',message:'Please add one more tray of sukuma wiki if it is available with the same delivery.',status:'open',created_by:'customer',created_at:addDays(today,-1)+'T08:40:00.000Z',staff_note:''},
    {id:'req-303',customer_id:'cus-grace',order_id:'ord-1042',type:'Tray return',message:'I will bring back the two trays on Saturday morning.',status:'resolved',created_by:'customer',created_at:addDays(today,-5)+'T12:00:00.000Z',staff_note:'Noted. Return expected Saturday.',resolved_by:'Brian Mwangi',resolved_at:addDays(today,-4)+'T09:10:00.000Z'},
    {id:'req-304',customer_id:'cus-grace',order_id:'ord-1050',type:'Add more trays',message:'If the spinach is still ready, please add one more tray to this order. Same delivery day works for me.',status:'open',created_by:'customer',created_at:addDays(today,-1)+'T14:10:00.000Z',staff_note:''}
  ];
}
export function seedDepositEvents(){
  const out=[];
  dbSeedLoansForDeposits().forEach(l=>{
    if(Number(l.deposit_amount)>0) out.push({id:uid('dep'),loan_id:l.id,customer_id:l.customer_id,type:'received',amount:Number(l.deposit_amount),note:'Deposit received when trays were issued',actor:'Brian Mwangi',created_at:new Date(l.date_issued+'T10:00:00.000Z').toISOString()});
    if(l.date_returned && Number(l.trays_damaged)>0) out.push({id:uid('dep'),loan_id:l.id,customer_id:l.customer_id,type:'retained',amount:300,note:'Deposit retained for one damaged tray',actor:'Wanjiru Kamau',created_at:new Date(l.date_returned+'T16:00:00.000Z').toISOString()});
  });
  return out;
}
export function dbSeedLoansForDeposits(){ return seedLoans(); }
export function seedAudit(){
  const now = new Date();
  const day = n => { const d = new Date(now); d.setDate(d.getDate()+n); return d.toISOString(); };
  return [
    {id:'aud-1',user_id:'usr-owner',actor_name:'Wanjiru Kamau',action:'create',table_name:'orders',record_id:'GT-1049',detail:'Created order GT-1049 for Mary Njeri · KES 850',created_at:day(0)},
    {id:'aud-2',user_id:'usr-brian',actor_name:'Brian Mwangi',action:'update',table_name:'orders',record_id:'GT-1043',detail:'Status changed from confirmed to ready',created_at:day(-1)},
    {id:'aud-3',user_id:'usr-owner',actor_name:'Wanjiru Kamau',action:'return',table_name:'tray_loans',record_id:'L-202',detail:'2 trays returned · 1 damaged · 0 missing',created_at:day(-7)},
    {id:'aud-4',user_id:'usr-brian',actor_name:'Brian Mwangi',action:'create',table_name:'tray_loans',record_id:'L-205',detail:'4 trays issued to Samuel Otieno (no linked order)',created_at:day(-18)},
    {id:'aud-5',user_id:'usr-owner',actor_name:'Wanjiru Kamau',action:'create',table_name:'batches',record_id:'B-1047',detail:'Sowed 3,000 tomato seedlings · expected 20 Mar',created_at:day(-12)},
    {id:'aud-6',user_id:'usr-owner',actor_name:'Wanjiru Kamau',action:'role_change',table_name:'profiles',record_id:'usr-faith',detail:'Role confirmed as staff',created_at:day(-30)},
    {id:'aud-7',user_id:'usr-brian',actor_name:'Brian Mwangi',action:'create',table_name:'customers',record_id:'CUS-ESTHER',detail:'Added customer Esther Muthoni',created_at:day(-34)},
    {id:'aud-8',user_id:'usr-owner',actor_name:'Wanjiru Kamau',action:'delete',table_name:'orders',record_id:'GT-1038',detail:'Deleted cancelled duplicate order GT-1038',created_at:day(-40)}
  ];
}

export function buildSeedData(){
  // Demo sowing dates are shifted relative to the day the prototype is opened,
  // so "ready this week", overdue loans and deliveries always tell a coherent story.
  const sowOffsets = [-26,-21,-50,-28,-20,-18,-3,-40,-35,-32,-30,-28,-26,-34,-31,-38,-27,-15,-8];
  const readyOffsets = [-2,-1,-9,-3,12,-5,26,-4,-2,-8,-5,-6,-3,-4,-2,-9,-3,18,24];
  const batches = structuredClone(SEED_BATCHES).map((b,i)=>({
    ...b,
    date_sown:addDays(todayISO(),sowOffsets[i]??-14),
    expected_ready_date:addDays(todayISO(),readyOffsets[i]??14)
  }));
  const items = structuredClone(SEED_ORDER_ITEMS).map(i=>{
    if(Number(i.quantity_trays)<1){
      return {...i,quantity_trays:1,quantity:100};
    }
    return i;
  });
  return {
    version:5,
    varieties:structuredClone(SEED_VARIETIES),
    batches,
    customers:structuredClone(SEED_CUSTOMERS),
    orders:seedOrders(),
    order_items:items,
    tray_loans:seedLoans(),
    users:structuredClone(SEED_USERS),
    settings:structuredClone(SEED_SETTINGS),
    audit_log:seedAudit(),
    order_events:seedOrderEvents(),
    customer_requests:seedCustomerRequests(),
    tray_deposit_events:seedDepositEvents()
  };
}
