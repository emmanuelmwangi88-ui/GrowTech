/* ============================================================
   js/staff/dashboard.js
   Staff overview.
   ============================================================ */
import { dateShort, dateTime, esc, formatPhone, money, num, titleCase, todayISO } from '../core/format.js';
import { icon } from '../core/icons.js';
import { customer, loanDays, loanOut, loanPeriod, loanStatus, loanStrip, lowStockBatches, orderCustomer, orderItems, orderStrip, orderTotal, ordersToday, overdueLoans, statusBadge, trayStrip, traysOutNow, upcomingDeliveries, variety } from '../core/selectors.js';
import { currentUser, db, isAdmin } from '../core/store.js';
import { emptyTable, staffShell } from './shell.js';

/* ---- overview ============================ */
export function staffStatCards(){
  const od = ordersToday();
  const overdue = overdueLoans();
  const low = lowStockBatches();
  const returnedThisMonth = db.tray_loans.filter(l=>l.date_returned && String(l.date_returned).slice(0,7)===todayISO().slice(0,7)).length;
  return `<div class="stat-cards">
    <a class="stat-card" href="#/staff/orders" data-route><div class="sc-top"><span class="sc-label">Orders today</span><span class="sc-icon green">${icon('receipt',15)}</span></div><b>${od.length}</b><span class="sc-note">${icon('arrow',11)} ${od.filter(o=>o.status==='new').length} new · ${od.filter(o=>['confirmed','ready'].includes(o.status)).length} in progress</span><div class="sc-tray">${trayStrip(Array(Math.min(od.length,10)).fill('out'),'','Orders placed today')}</div></a>
    <a class="stat-card" href="#/staff/loans" data-route><div class="sc-top"><span class="sc-label">Trays out now</span><span class="sc-icon amber">${icon('tray',15)}</span></div><b>${traysOutNow()}</b><span class="sc-note">${db.tray_loans.filter(l=>loanStatus(l)!=='returned').length} open loan${db.tray_loans.filter(l=>loanStatus(l)!=='returned').length===1?'':'s'} · ${returnedThisMonth} returned this month</span><div class="sc-tray">${trayStrip(Array(Math.min(traysOutNow(),12)).fill('out'),'','Trays currently out on loan')}</div></a>
    <a class="stat-card" href="#/staff/loans" data-route><div class="sc-top"><span class="sc-label">Overdue loans</span><span class="sc-icon red">${icon('alertCircle',15)}</span></div><b>${overdue.length}</b><span class="sc-note ${overdue.length?'danger':''}">${overdue.length?`${overdue.reduce((s,l)=>s+loanOut(l),0)} trays past due · follow up today`:'All loans within their due date'}</span><div class="sc-tray">${trayStrip(Array(Math.min(overdue.length,6)).fill('damaged'),'','Overdue tray loans')}</div></a>
    <a class="stat-card" href="#/staff/batches" data-route><div class="sc-top"><span class="sc-label">Low-stock batches</span><span class="sc-icon ${low.length?'amber':'green'}">${icon('layers',15)}</span></div><b>${low.length}</b><span class="sc-note ${low.length?'amber':''}">${low.length?'Below 600 seedlings · plan a sowing':'All batches above the low-stock line'}</span><div class="sc-tray">${trayStrip(Array(Math.min(low.length||1,6)).fill(low.length?'out':'good'),'','Low stock batches')}</div></a>
  </div>`;
}
export function miniOrderRow(o){
  const c = orderCustomer(o);
  return `<div class="mini-row"><div class="mr-main"><b>${esc(c?.name||'Customer')}</b><span>${esc(o.public_code)} · ${dateShort(o.created_at)} · ${esc(o.delivery_location)}</span></div><div class="mr-tray">${orderStrip(o)}</div><div class="mr-right"><b>${money(orderTotal(o))}</b>${statusBadge(o.status)}</div></div>`;
}
export function renderDashboard(){
  const u = currentUser();
  const hour = new Date().getHours();
  const greeting = hour<12?'Habari ya asubuhi':hour<17?'Habari ya mchana':'Habari ya jioni';
  const attention = db.orders.filter(o=>['new','confirmed','ready'].includes(o.status)).sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,5);
  const overdue = overdueLoans().slice(0,3);
  const todaysDeliveries = upcomingDeliveries().filter(o=>o.delivery_date===todayISO());
  const low = lowStockBatches().slice(0,3);
  const html = `${staffStatCards()}
  <div class="welcome-strip"><div><h3>${greeting}, ${esc((u?.full_name||'there').split(' ')[0])}.</h3><p>${attention.length?`${attention.length} order${attention.length===1?'':'s'} still need a hand, and ${overdue.length} tray loan${overdue.length===1?' is':'s are'} past due.`:'Everything is up to date. The nursery is calm today.'}</p></div><div class="welcome-actions"><button class="btn btn-soft btn-sm" type="button" data-action="new-loan">${icon('tray',14)} Log a loan</button><button class="btn btn-white btn-sm" type="button" data-action="new-order">${icon('plus',14)} New order</button></div></div>
  <div class="staff-grid">
    <section class="staff-card"><div class="staff-card-head"><h3>${icon('receipt',15)} Orders that need attention <span class="count-pill">${attention.length}</span></h3><a href="#/staff/orders" data-route>All orders ${icon('arrow',12)}</a></div>
      <div class="staff-card-body flush"><div class="table-wrap"><table class="data-table"><caption class="sr-only">Recent open orders</caption><thead><tr><th>Order</th><th>Customer</th><th>Delivery</th><th class="num">Total</th><th>Trays</th><th>Status</th><th></th></tr></thead><tbody>
      ${attention.length?attention.map(o=>{const c=orderCustomer(o);const first=orderItems(o.id)[0];const v=variety(first?.variety_id);return `<tr><td><button class="cell-main" style="border:0;background:none;padding:0;text-align:left;color:var(--green-700);font-weight:700;font-size:12px" data-action="open-order" data-id="${esc(o.id)}">${esc(o.public_code)}</button><span class="cell-sub">${dateShort(o.created_at)}</span></td><td><span class="cell-main">${esc(c?.name||'—')}${c?.email?'<span class="customer-account-flag">Account</span>':''}</span><span class="cell-sub">${esc(c?formatPhone(c.phone):'')}</span></td><td><span class="cell-main">${esc(o.delivery_location)}</span><span class="cell-sub">${o.delivery_date===todayISO()?'Today':dateShort(o.delivery_date)}</span></td><td class="num">${money(orderTotal(o))}</td><td>${orderStrip(o)}</td><td>${statusBadge(o.status)}</td><td class="actions-cell"><button class="table-action" type="button" data-action="open-order" data-id="${esc(o.id)}">Open</button></td></tr>`;}).join(''):`<tr><td colspan="7">${emptyTable('No open orders.','New requests from the public site will appear here for confirmation.','<button class="btn btn-outline btn-sm" type="button" data-action="new-order">Create an order</button>')}</td></tr>`}
      </tbody></table></div></div>
    </section>
    <section class="staff-card"><div class="staff-card-head"><h3>${icon('tray',15)} Tray watch <span class="count-pill">${overdue.length} overdue</span></h3><a href="#/staff/loans" data-route>All loans ${icon('arrow',12)}</a></div>
      <div class="staff-card-body">
        ${overdue.length?overdue.map(l=>{const c=customer(l.customer_id);return `<div class="mini-row" style="align-items:flex-start"><div class="mr-main"><b>${esc(c?.name||'Customer')}</b><span>${esc(l.id.replace('loan-','L-'))} · ${esc(c?formatPhone(c.phone):'')}</span><span class="overdue-days">${loanDays(l)} days overdue · due ${dateShort(l.due_date)}</span></div><div class="mr-tray"><div>${loanStrip(l)}</div><span style="font-size:10px;color:var(--muted);display:block;margin-top:4px">${l.trays_issued} trays out</span></div></div>`;}).join(''):`<div class="table-empty" style="padding:24px 8px"><div class="empty-icon" style="background:var(--green-50)">${icon('check',18)}</div><h4>No overdue trays.</h4><p>All ${db.tray_loans.filter(l=>loanStatus(l)!=='returned').length} open loans are inside their return window.</p></div>`}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:9px;margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><button class="btn btn-outline btn-sm" type="button" data-action="new-loan">${icon('plus',13)} Log a loan</button><span style="font-size:10px;color:var(--muted)">${loanPeriod()}-day standard · <button type="button" data-action="edit-loan-period" style="border:0;background:none;padding:0;font-size:10px;color:var(--green-700);text-decoration:underline">${isAdmin()?'Change':'View'} period</button></span></div>
      </div>
    </section>
  </div>
  <div class="staff-grid thirds">
    <section class="staff-card"><div class="staff-card-head"><h3>${icon('truck',15)} Today's deliveries <span class="count-pill">${todaysDeliveries.length}</span></h3><a href="#/staff/deliveries" data-route>Delivery board ${icon('arrow',12)}</a></div><div class="staff-card-body">
      ${todaysDeliveries.length?Object.entries(todaysDeliveries.reduce((g,o)=>{g[o.delivery_location]=g[o.delivery_location]||[];g[o.delivery_location].push(o);return g;},{})).map(([loc,list])=>`<div class="delivery-loc"><div class="loc-main">${icon('pin',13)} ${esc(loc)}<span class="loc-count">${list.length} stop${list.length===1?'':'s'}</span></div><span style="font-size:10.5px;color:var(--muted)">${money(list.reduce((s,o)=>s+orderTotal(o),0))}</span></div>`).join(''):`<p style="font-size:11.5px;color:var(--muted);line-height:1.6;padding:7px 0">No deliveries scheduled for today. Check the delivery board for what is coming up.</p>`}
      <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)">${upcomingDeliveries().slice(0,2).map(o=>{const c=orderCustomer(o);return `<div class="mini-row"><div class="mr-main"><b>${esc(c?.name||'Customer')} · ${esc(o.delivery_location)}</b><span>${dateShort(o.delivery_date)} · ${esc(o.public_code)}</span></div>${orderStrip(o)}</div>`;}).join('')||''}</div>
    </div></section>
    <section class="staff-card"><div class="staff-card-head"><h3>${icon('layers',15)} Stock to watch <span class="count-pill">${low.length}</span></h3><a href="#/staff/batches" data-route>All batches ${icon('arrow',12)}</a></div><div class="staff-card-body">
      ${low.length?low.map(b=>{const v=variety(b.variety_id);const pct=Math.min(100,Math.round(Number(b.quantity_available)/Math.max(1,Number(b.quantity_sown))*100));return `<div class="low-stock-row"><div class="low-stock-top"><b>${esc(v?.short_name||'Seedlings')}</b><span>${num(b.quantity_available)} / ${num(b.quantity_sown)}</span></div><div class="progress"><i class="${pct<25?'red':'amber'}" style="width:${pct}%"></i></div><div style="display:flex;justify-content:space-between;gap:8px;margin-top:4px"><span style="font-size:9.5px;color:var(--muted)">${esc(b.batch_code)} · ${titleCase(b.status)}</span><button type="button" data-action="edit-batch" data-id="${esc(b.id)}" style="border:0;background:none;padding:0;font-size:9.5px;color:var(--green-700);font-weight:600">Adjust stock</button></div></div>`;}).join(''):`<div class="table-empty" style="padding:24px 8px"><div class="empty-icon">${icon('check',18)}</div><h4>Stock levels look healthy.</h4><p>No batch is below the low-stock threshold.</p></div>`}
    </div></section>
    <section class="staff-card"><div class="staff-card-head"><h3>${icon('plus',15)} Quick actions</h3></div><div class="staff-card-body"><div class="staff-quick-actions">
      <button class="quick-action" type="button" data-action="new-order">${icon('receipt',18)} Create a new order</button>
      <button class="quick-action" type="button" data-action="new-loan">${icon('tray',18)} Log a tray loan</button>
      <button class="quick-action" type="button" data-action="new-batch">${icon('sprout',18)} Add a sowing batch</button>
      <button class="quick-action" type="button" data-action="new-customer">${icon('user',18)} Add a customer</button>
      ${isAdmin()?`<button class="quick-action" type="button" data-action="new-user">${icon('shield',18)} Add a team member</button><button class="quick-action" type="button" data-action="open-activity">${icon('activity',18)} View activity log</button>`:'<a class="quick-action" href="#/staff/deliveries" data-route>'+icon('truck',18)+' Delivery board</a>'}
    </div>
    ${isAdmin()?`<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px"><b style="font-size:11px">Recent activity</b><a class="text-link" href="#/staff/activity" data-route style="font-size:10.5px;min-height:auto">View log</a></div>${db.audit_log.slice(0,2).map(a=>`<div class="mini-row"><div class="mr-main"><b>${esc(a.actor_name)}</b><span>${esc(a.detail)}</span></div><span class="activity-time">${dateTime(a.created_at)}</span></div>`).join('')}</div>`:''}
    </div></section>
  </div>`;
  setTimeout(()=>{
    const actions = document.getElementById('pageActions');
    if(actions) actions.innerHTML = `<a class="btn btn-outline btn-sm" href="#/staff/orders" data-route>${icon('receipt',14)} All orders</a><button class="btn btn-primary btn-sm" type="button" data-action="new-loan">${icon('plus',14)} Log a loan</button>`;
  },0);
  return staffShell(html,'dashboard','Overview',`${new Date().toLocaleDateString('en-KE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · nursery at a glance`);
}
