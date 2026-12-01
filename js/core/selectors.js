/* ============================================================
   js/core/selectors.js
   Derived data: lookups, stock maths, tray models, status chips.
   ============================================================ */
import { dateLong, daysBetween, esc, num, todayISO } from './format.js';
import { icon } from './icons.js';
import { db } from './store.js';

/* ---- derived data ============================ */
export function variety(id){ return db.varieties.find(v=>v.id===id); }
export function customer(id){ return db.customers.find(c=>c.id===id); }
export function order(id){ return db.orders.find(o=>o.id===id); }
export function loan(id){ return db.tray_loans.find(l=>l.id===id); }
export function user(id){ return db.users.find(u=>u.id===id); }
export function orderItems(orderId){ return db.order_items.filter(i=>i.order_id===orderId); }
export function orderLoans(orderId){ return db.tray_loans.filter(l=>l.order_id===orderId); }
export function orderTotal(o){ if(!o) return 0; const items = orderItems(o.id); const computed = items.reduce((s,i)=>s+(Number(i.quantity_trays??i.quantity/100)*Number(i.unit_price)),0); return computed || Number(o.total_amount||0); }
export function customerOrders(id){ return db.orders.filter(o=>o.customer_id===id).sort((a,b)=>b.created_at.localeCompare(a.created_at)); }
export function customerLoans(id){ return db.tray_loans.filter(l=>l.customer_id===id).sort((a,b)=>b.date_issued.localeCompare(a.date_issued)); }
export function varietyBatches(id){ return db.batches.filter(b=>b.variety_id===id).sort((a,b)=>a.expected_ready_date.localeCompare(b.expected_ready_date)); }
export function varietyAvailable(id){ return db.batches.filter(b=>b.variety_id===id && b.status==='ready').reduce((sum,b)=>sum+Number(b.quantity_available||0),0); }
export function varietyAvailability(v){
  const qty = varietyAvailable(v.id);
  if(qty===0) return {qty,label:'Sold out',status:'soon',trays:0};
  if(qty <= Number(db.settings.low_stock_threshold||600)) return {qty,label:'Low stock',status:'low',trays:Math.floor(qty/v.tray_capacity)};
  return {qty,label:'Available now',status:'available',trays:Math.floor(qty/v.tray_capacity)};
}
export function activeVarieties(){ return db.varieties.filter(v=>v.is_active); }
export function loanStatus(l){
  if(l.date_returned) return 'returned';
  if(!l.due_date) return 'out';
  return daysBetween(todayISO(), l.due_date) < 0 ? 'overdue' : 'out';
}
export function loanDays(l){
  if(loanStatus(l)==='returned') return 0;
  const overdue = -daysBetween(todayISO(), l.due_date);
  return overdue > 0 ? overdue : 0;
}
export function loanGood(l){ return l.date_returned ? Math.max(0, Number(l.trays_issued)-Number(l.trays_damaged||0)-Number(l.trays_missing||0)) : 0; }
export function loanOut(l){ return l.date_returned ? 0 : Number(l.trays_issued||0); }
export function traysOutNow(){ return db.tray_loans.reduce((s,l)=>s+loanOut(l),0); }
export function overdueLoans(){ return db.tray_loans.filter(l=>loanStatus(l)==='overdue').sort((a,b)=>a.due_date.localeCompare(b.due_date)); }
export function loansReturned(){ return db.tray_loans.filter(l=>loanStatus(l)==='returned').sort((a,b)=>(b.date_returned||'').localeCompare(a.date_returned||'')); }
export function lowStockBatches(){ return db.batches.filter(b=>b.status!=='completed' && Number(b.quantity_available) <= Number(db.settings.low_stock_threshold||600)).sort((a,b)=>a.quantity_available-b.quantity_available); }
export function ordersToday(){ return db.orders.filter(o=>String(o.created_at).slice(0,10)===todayISO()); }
export function upcomingDeliveries(){
  return db.orders.filter(o=>!['delivered','cancelled'].includes(o.status) && o.delivery_date>=todayISO()).sort((a,b)=>a.delivery_date.localeCompare(b.delivery_date));
}
export function loanPeriod(){ return Number(db.settings.loan_period_days)||14; }
export function orderCodeNext(){
  const max = db.orders.reduce((m,o)=>{ const n=parseInt(String(o.public_code).replace(/\D/g,''),10); return Number.isFinite(n)&&n>m?n:m; },1049);
  return `GT-${max+1}`;
}
export function loanCodeNext(){
  const max = db.tray_loans.reduce((m,l)=>{
    const ref = String(l.loan_reference||'').replace(/\D/g,'');
    const pid = /^loan-\d+$/.test(String(l.id)) ? String(l.id).replace(/\D/g,'') : '';
    const n = parseInt(ref||pid,10);
    return Number.isFinite(n)&&n>m?n:m;
  },205);
  return `L-${max+1}`;
}

/* Status presentation always pairs colour with a readable label. */
export function statusBadge(status){
  const safe = ['new','confirmed','ready','delivered','cancelled','out','overdue','returned','growing','completed','active','low','paid','unpaid','deposit'].includes(status) ? status : 'new';
  const labels = {new:'New',confirmed:'Confirmed',ready:'Ready',delivered:'Delivered',cancelled:'Cancelled',out:'Out',overdue:'Overdue',returned:'Returned',growing:'Growing',completed:'Completed',active:'Active',low:'Low stock',paid:'Paid',unpaid:'Unpaid',deposit:'Deposit paid'};
  return `<span class="status status-${safe}">${esc(labels[safe])}</span>`;
}
export function rolePill(role){ return `<span class="role-pill ${role==='admin'?'admin':'staff'}">${role==='admin'?icon('shield',11)+'Admin':icon('user',11)+'Staff'}</span>`; }
export function trayStrip(items, size='', label='Tray status'){
  const list = Array.isArray(items) ? items : [];
  const shown = list.slice(0,16);
  const more = list.length - shown.length;
  return `<span class="tray ${size}" role="img" aria-label="${esc(label)}">${shown.map(st=>`<i class="${esc(st)}"></i>`).join('')}${more>0?`<i class="more">+${more}</i>`:''}</span>`;
}
export function loanStrip(l,size=''){
  const out = Number(l.trays_issued||0) - (l.date_returned ? Number(l.trays_damaged||0)+Number(l.trays_missing||0) : 0);
  const states = [];
  const good = l.date_returned ? loanGood(l) : 0;
  for(let i=0;i<Math.min(good,16);i++) states.push('good');
  for(let i=0;i<Math.min(Number(l.trays_damaged||0)+Number(l.trays_missing||0),16-states.length);i++) states.push('damaged');
  if(!l.date_returned){ for(let i=0;i<Math.min(out,16-states.length);i++) states.push('out'); }
  const st = loanStatus(l);
  const label = `${l.trays_issued} trays issued · ${st}. ${l.date_returned?`${loanGood(l)} returned in good shape, ${Number(l.trays_damaged||0)} damaged, ${Number(l.trays_missing||0)} missing.`:`${out} still out.`}`;
  return trayStrip(states,size,label);
}
export function orderStrip(o,size=''){
  const loans = orderLoans(o.id);
  if(!loans.length) return `<span class="tray ${size}" role="img" aria-label="No trays lent on this order"><i class="empty"></i><i class="empty"></i><i class="empty"></i></span>`;
  const states = [];
  loans.forEach(l=>{
    const damaged = Number(l.trays_damaged||0)+Number(l.trays_missing||0);
    for(let i=0;i<Math.min(loanGood(l),16-states.length);i++) states.push('good');
    for(let i=0;i<Math.min(damaged,16-states.length);i++) states.push('damaged');
    for(let i=0;i<Math.min(loanOut(l),16-states.length);i++) states.push('out');
  });
  return trayStrip(states,size,`Tray loans on ${o.public_code}: ${loans.length} loan${loans.length===1?'':'s'}`);
}
export function batchStrip(b,size=''){
  const capacity = variety(b.variety_id)?.tray_capacity || 100;
  const totalTrays = Math.ceil(Number(b.quantity_sown||0)/capacity);
  const availableTrays = Math.floor(Number(b.quantity_available||0)/capacity);
  const total = Math.min(totalTrays,16);
  const good = Math.min(availableTrays,16);
  const empty = Math.max(0,total-good);
  return trayStrip([...Array(good).fill('good'),...Array(empty).fill('empty')],size,`${availableTrays} of ${totalTrays} trays still available in ${b.batch_code}`);
}
export function trayLegend(){
  return `<div class="tray-legend"><span><i class="k-out"></i>Out / lent</span><span><i class="k-good"></i>Returned in good shape</span><span><i class="k-damaged"></i>Damaged or missing</span></div>`;
}
/* Stock visualizer: aggregates only batches that are marked ready, because
   "growing" seedlings are not yet sellable. One visible square is one tray. */
export function trayStockModel(id){
  const v = variety(id);
  const readyBatches = db.batches.filter(b=>b.variety_id===id && b.status==='ready');
  const capacity = Number(v?.tray_capacity)||100;
  const totalSeedlings = readyBatches.reduce((s,b)=>s+Number(b.quantity_sown||0),0);
  const availableSeedlings = readyBatches.reduce((s,b)=>s+Number(b.quantity_available||0),0);
  const totalTrays = readyBatches.reduce((s,b)=>s+Math.ceil(Number(b.quantity_sown||0)/capacity),0);
  const availableTrays = readyBatches.reduce((s,b)=>s+Math.floor(Number(b.quantity_available||0)/capacity),0);
  const ratio = totalTrays ? availableTrays/totalTrays : 0;
  // Use the same low-stock threshold as the rest of the dashboard. Do not
  // introduce a second definition of "low" just for the graphic.
  const state = availableSeedlings<=0 ? 'sold-out' : availableSeedlings<=Number(db.settings.low_stock_threshold||600) ? 'low' : 'available';
  return {variety:v,capacity,totalSeedlings,availableSeedlings,totalTrays,availableTrays,ratio,state,readyBatches};
}
export function trayStockVisualizer(id,{compact=false}={}){
  const m = trayStockModel(id);
  const v = m.variety;
  if(!v) return '';
  // Very large batches would create hundreds of DOM nodes on a cheap phone.
  const limit = compact ? 60 : 96;
  const shownTotal = Math.min(m.totalTrays,limit);
  const shownAvailable = Math.min(m.availableTrays,shownTotal);
  const hidden = Math.max(0,m.totalTrays- shownTotal);
  const low = m.state==='low';
  const sold = m.state==='sold-out';
  const noReadyTrays = m.totalTrays===0;
  const shownTrays = Math.min(m.availableTrays, limit);
  const hiddenTrays = Math.max(0,m.availableTrays-shownTrays);
  // Like the nursery's paper tally: show the trays you can actually take.
  // The "of Y" total is in the caption, so no square is ambiguous.
  const tiles = Array.from({length:shownTrays},()=>`<i class="${low?'low':'good'}"></i>`).join('');
  const label = sold
    ? `No ready trays are available for ${v.short_name} right now.`
    : `${m.availableTrays} of ${m.totalTrays} trays available, ${num(m.availableSeedlings)} seedlings${low?' — low stock':''}. Each square is one available tray.`;
  const status = sold?'<span class="status status-cancelled">Sold out</span>':low?'<span class="status status-out">Low stock</span>':'<span class="status status-ready">Available now</span>';
  const countLine = noReadyTrays
    ? `<b>No trays ready yet</b> <span>(0 seedlings)</span>`
    : `<b>${num(m.availableTrays)} of ${num(m.totalTrays)} trays available</b> <span>(${num(m.availableSeedlings)} seedlings)</span>`;
  const unavailable = Math.max(0,m.totalTrays-m.availableTrays);
  return `<section class="tray-stock-card ${compact?'compact-stock ':''}${low?'low ':''}${sold?'sold-out ':''}" aria-labelledby="stock-${esc(v.id)}-${compact?'c':'p'}">
    <div class="tray-stock-top"><div><span class="tray-stock-kicker">Tray stock visualizer</span><h3 id="stock-${esc(v.id)}-${compact?'c':'p'}">${esc(v.name)}</h3><p>${m.readyBatches.length} ready batch${m.readyBatches.length===1?'':'es'} · one square = one available tray</p></div>${status}</div>
    <div class="tray-map ${shownTrays?'':'is-empty'}" role="img" aria-label="${esc(label)}">${tiles||'<span class="tray-map-empty">No available trays in ready batches</span>'}</div>
    <p class="tray-stock-count">${countLine}</p>
    ${hiddenTrays?`<p class="hint" style="margin-top:3px">Showing ${shownTrays} of ${num(m.availableTrays)} available trays. The count above is exact.</p>`:''}
    <div class="tray-stock-legend">
      ${shownTrays?(low?'<span><i class="k-low"></i>Available · low stock</span>':'<span><i class="k-available"></i>Available tray</span>'):''}
      ${unavailable?`<span>${num(unavailable)} tray${unavailable===1?'':'s'} not available</span>`:''}
    </div>
  </section>`;
}
export function orderCustomer(o){ return customer(o.customer_id); }
export function orderPlacedText(iso){ return dateLong(iso); }
export function orderStatusText(o){ return statusBadge(o.status); }
