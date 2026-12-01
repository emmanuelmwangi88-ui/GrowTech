/* ============================================================
   js/staff/orders.js
   Staff order register.
   ============================================================ */
import { ORDER_STATUSES } from '../core/constants.js';
import { dateLong, dateShort, dateTime, esc, formatPhone, money, titleCase, todayISO } from '../core/format.js';
import { icon } from '../core/icons.js';
import { customer, order, orderCustomer, orderItems, orderLoans, orderStrip, orderTotal, statusBadge, variety } from '../core/selectors.js';
import { db, openCustomerRequests } from '../core/store.js';
import { view } from '../core/ui.js';
import { emptyTable, staffShell } from './shell.js';

/* ---- staff orders ============================ */
export function orderStatusCounts(){
  return ORDER_STATUSES.reduce((acc,s)=>{acc[s]=db.orders.filter(o=>o.status===s).length;return acc;},{});
}
export function filteredOrders(){
  const q = view.ordersSearch.toLowerCase().trim();
  return db.orders.filter(o=>{
    const c = orderCustomer(o);
    const tabOk = view.ordersTab==='all' || o.status===view.ordersTab;
    const searchOk = !q || `${o.public_code} ${c?.name||''} ${c?.phone||''} ${o.delivery_location}`.toLowerCase().includes(q);
    return tabOk && searchOk;
  }).sort((a,b)=>b.created_at.localeCompare(a.created_at));
}
export function ordersTable(list){
  const bodies = list.map(o=>{
    const c = orderCustomer(o);
    const items = orderItems(o.id);
    const first = items[0];
    const v = variety(first?.variety_id);
    const itemLabel = first ? `${esc(v?.short_name||'Seedlings')}${items.length>1?` +${items.length-1}`:''}` : 'No items';
    return `<tr><td><button type="button" class="cell-main" style="border:0;background:none;padding:0;text-align:left;color:var(--green-700);font-weight:700" data-action="open-order" data-id="${esc(o.id)}">${esc(o.public_code)}</button><span class="cell-sub">${dateShort(o.created_at)}</span></td><td><span class="cell-main">${esc(c?.name||'—')}${c?.email?'<span class="customer-account-flag">Account</span>':''}</span><span class="cell-sub">${esc(c?formatPhone(c.phone):'')}</span></td><td><span class="cell-main">${itemLabel}</span><span class="cell-sub">${items.reduce((s,i)=>s+Number(i.quantity_trays??i.quantity/100),0)} trays</span></td><td>${orderStrip(o)}</td><td><span class="cell-main">${esc(o.delivery_location)}</span><span class="cell-sub">${o.delivery_date===todayISO()?'Today':dateShort(o.delivery_date)}</span></td><td class="num">${money(orderTotal(o))}</td><td>${statusBadge(o.status)}</td><td class="actions-cell"><button class="table-action" type="button" data-action="open-order" data-id="${esc(o.id)}">Open</button></td></tr>`;
  }).join('');
  return `<div class="desktop-table"><div class="table-wrap"><table class="data-table"><caption class="sr-only">Orders</caption><thead><tr><th>Order</th><th>Customer</th><th>Seedlings</th><th>Trays</th><th>Delivery</th><th class="num">Total</th><th>Status</th><th></th></tr></thead><tbody>${bodies||`<tr><td colspan="8">${emptyTable('No orders here yet.','Change the filter or create a new order for a customer.','<button class="btn btn-primary btn-sm" type="button" data-action="new-order">New order</button>')}</td></tr>`}</tbody></table></div></div>
  <div class="mobile-list">${list.map(o=>{const c=orderCustomer(o);return `<div class="mob-card"><div class="mob-card-top"><div><b>${esc(o.public_code)} · ${esc(c?.name||'Customer')}${c?.email?'<span class="customer-account-flag">Account</span>':''}</b><span>${esc(itemLabelFor(o))} · ${esc(o.delivery_location)}</span></div>${statusBadge(o.status)}</div><div class="mob-card-grid"><span>Delivery<br><b>${o.delivery_date===todayISO()?'Today':dateLong(o.delivery_date)}</b></span><span>Total<br><b>${money(orderTotal(o))}</b></span><span>Trays on loan<br><b>${orderLoans(o.id).length?`${orderLoans(o.id).length} loan(s)`:'None'}</b></span><span>Placed<br><b>${dateShort(o.created_at)}</b></span></div><div class="mob-card-foot">${orderStrip(o)}<button class="table-action" type="button" data-action="open-order" data-id="${esc(o.id)}">Open order</button></div></div>`;}).join('')||emptyTable('No orders here yet.','Change the filter or create a new order.')}</div>`;
}
export function itemLabelFor(o){
  const items = orderItems(o.id); const first = items[0]; const v=variety(first?.variety_id);
  return first ? `${v?.short_name||'Seedlings'}${items.length>1?` +${items.length-1} more`:''}` : 'No items';
}
export function renderStaffOrders(){
  const counts = orderStatusCounts();
  const list = filteredOrders();
  const reqs=openCustomerRequests();
  const html = `${reqs.length?`<section class="staff-card request-board">
    <div class="staff-card-head"><h3>${icon('bell',15)} Customer change requests <span class="count-pill">${reqs.length} open</span></h3><span style="font-size:10px;color:var(--muted)">Reply before it becomes a phone call</span></div>
    <div class="staff-card-body">${reqs.map(r=>{const c=customer(r.customer_id),o=r.order_id?order(r.order_id):null;return `<div class="staff-request">
      <div class="sr-main"><b>${esc(c?.name||'Customer')}${c?.email?'<span class="customer-account-flag">Account</span>':''}</b><span>${esc(r.type)} · ${o?esc(o.public_code):'No order'} · ${dateTime(r.created_at)}</span><p>${esc(r.message)}</p></div>
      <div class="sr-actions">${o?`<button class="table-action" type="button" data-action="open-order" data-id="${esc(o.id)}">Open order</button>`:''}<button class="btn btn-primary btn-sm" type="button" data-action="resolve-request" data-id="${esc(r.id)}">Respond</button></div>
    </div>`;}).join('')}</div>
  </section>`:''}<section class="staff-card">
    <div class="table-toolbar">
      <div class="tabs" role="group" aria-label="Filter orders by status">
        <button class="tab" type="button" data-action="orders-tab" data-value="all" aria-pressed="${view.ordersTab==='all'}">All <span class="tab-count">${db.orders.length}</span></button>
        ${ORDER_STATUSES.map(s=>`<button class="tab" type="button" data-action="orders-tab" data-value="${esc(s)}" aria-pressed="${view.ordersTab===s}">${titleCase(s)} <span class="tab-count">${counts[s]}</span></button>`).join('')}
      </div>
      <div class="toolbar-search">${icon('search',14)}<label class="sr-only" for="ordersSearch">Search orders</label><input id="ordersSearch" type="search" placeholder="Search code, name or phone" value="${esc(view.ordersSearch)}" data-live-search="orders"></div>
      <button class="btn btn-primary btn-sm hide-mob" type="button" data-action="new-order">${icon('plus',14)} New order</button>
    </div>
    ${ordersTable(list)}
    <div class="table-foot"><span>${list.length} of ${db.orders.length} orders</span><span>${icon('info',11)} Staff can create and edit. Only the owner can delete records.</span></div>
  </section>`;
  setTimeout(()=>{ const el=document.getElementById('pageActions'); if(el) el.innerHTML=`<button class="btn btn-primary btn-sm" type="button" data-action="new-order">${icon('plus',14)} New order</button>`; },0);
  return staffShell(html,'orders','Orders','Create, confirm and move orders from request to delivery.');
}
