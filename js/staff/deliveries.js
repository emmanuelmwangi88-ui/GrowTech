/* ============================================================
   js/staff/deliveries.js
   Delivery run sheet.
   ============================================================ */
import { esc, formatPhone, money, todayISO } from '../core/format.js';
import { icon } from '../core/icons.js';
import { orderCustomer, orderLoans, orderTotal, statusBadge } from '../core/selectors.js';
import { db } from '../core/store.js';
import { view } from '../core/ui.js';
import { itemLabelFor } from './orders.js';
import { emptyTable, staffShell } from './shell.js';

/* ---- deliveries ============================ */
export function deliveryOrders(){
  const open = db.orders.filter(o=>!['delivered','cancelled'].includes(o.status));
  if(view.deliveryFilter==='today') return open.filter(o=>o.delivery_date===todayISO());
  if(view.deliveryFilter==='all') return open.sort((a,b)=>a.delivery_date.localeCompare(b.delivery_date));
  return open.filter(o=>o.delivery_date>=todayISO()).sort((a,b)=>a.delivery_date.localeCompare(b.delivery_date));
}
export function renderStaffDeliveries(){
  const list = deliveryOrders();
  const today = db.orders.filter(o=>o.delivery_date===todayISO()&&!['delivered','cancelled'].includes(o.status));
  const groups = list.reduce((g,o)=>{(g[o.delivery_location]=g[o.delivery_location]||[]).push(o);return g;},{});
  const html = `<div class="deliveries-summary">
    <span class="ds-chip">${icon('truck',13)} <b>${list.length}</b> open deliveries</span>
    <span class="ds-chip">${icon('calendar',13)} <b>${today.length}</b> out today</span>
    <span class="ds-chip">${icon('pin',13)} <b>${Object.keys(groups).length}</b> destination${Object.keys(groups).length===1?'':'s'}</span>
    <span class="ds-chip">${icon('receipt',13)} <b>${money(list.reduce((s,o)=>s+orderTotal(o),0))}</b> open value</span>
  </div>
  <section class="staff-card">
    <div class="table-toolbar"><div class="tabs" role="group" aria-label="Filter deliveries"><button class="tab" type="button" data-action="delivery-tab" data-value="upcoming" aria-pressed="${view.deliveryFilter==='upcoming'}">Upcoming</button><button class="tab" type="button" data-action="delivery-tab" data-value="today" aria-pressed="${view.deliveryFilter==='today'}">Today</button><button class="tab" type="button" data-action="delivery-tab" data-value="all" aria-pressed="${view.deliveryFilter==='all'}">All open</button></div><span style="margin-left:auto;font-size:10.5px;color:var(--muted)">${icon('info',11)} Grouped by delivery location</span></div>
    <div class="staff-card-body"><div class="delivery-board">
      ${Object.keys(groups).length?Object.entries(groups).map(([loc,orders])=>`<div class="delivery-group"><div class="delivery-group-head"><span class="dg-icon">${icon('pin',14)}</span><h3>${esc(loc)}</h3><span class="dg-count">${orders.length} order${orders.length===1?'':'s'} · ${money(orders.reduce((s,o)=>s+orderTotal(o),0))}</span></div>
        ${orders.map(o=>{const c=orderCustomer(o);const isToday=o.delivery_date===todayISO();return `<div class="delivery-item">
          <div class="delivery-when ${isToday?'today':''}"><span>${isToday?'Today':new Date(o.delivery_date+'T12:00:00').toLocaleDateString('en-KE',{weekday:'short'}).slice(0,3).toUpperCase()}</span><b>${new Date(o.delivery_date+'T12:00:00').getDate()}</b><span>${new Date(o.delivery_date+'T12:00:00').toLocaleDateString('en-KE',{month:'short'})}</span></div>
          <div class="delivery-main"><b>${esc(c?.name||'Customer')} · ${esc(c?formatPhone(c.phone):'')}</b><div class="dm-sub"><span>${icon('receipt',10)} ${esc(o.public_code)}</span><span>${icon('leaf',10)} ${esc(itemLabelFor(o))}</span>${orderLoans(o.id).length?`<span>${icon('tray',10)} ${orderLoans(o.id).reduce((s,l)=>s+Number(l.trays_issued),0)} trays on loan</span>`:''}</div><div class="delivery-items">${esc(o.notes||'No delivery notes.')}</div></div>
          <div class="delivery-side"><div>${statusBadge(o.status)}</div><span class="amount">${money(orderTotal(o))}</span><button class="btn btn-outline btn-sm" type="button" data-action="open-order" data-id="${esc(o.id)}">Open</button><button class="btn btn-primary btn-sm" type="button" data-action="mark-delivered" data-id="${esc(o.id)}">Mark delivered</button></div>
        </div>`;}).join('')}
      </div>`).join(''):emptyTable('No deliveries in this view.','Try “All open”, or check that confirmed orders have a delivery date.','<button class="btn btn-outline btn-sm" type="button" data-action="new-order">Create an order</button>')}
    </div></div>
    <div class="table-foot"><span>${list.length} deliveries · ${Object.keys(groups).length} destinations</span><span>${icon('info',11)} Marking an order delivered also stops it appearing here. Tray returns are handled separately.</span></div>
  </section>`;
  return staffShell(html,'deliveries','Deliveries','Today and upcoming orders, grouped by where they are going.');
}
