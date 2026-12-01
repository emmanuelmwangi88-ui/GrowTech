/* ============================================================
   js/staff/customers.js
   Customer register.
   ============================================================ */
import { dateShort, esc, formatPhone, initials } from '../core/format.js';
import { icon } from '../core/icons.js';
import { customerLoans, customerOrders, loanOut, trayStrip } from '../core/selectors.js';
import { db } from '../core/store.js';
import { view } from '../core/ui.js';
import { emptyTable, staffShell } from './shell.js';

/* ---- customers ============================ */
export function filteredCustomers(){
  const q = view.customersSearch.toLowerCase().trim();
  return db.customers.filter(c=>!q || `${c.name} ${c.phone} ${c.location}`.toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
}
export function customerOpenTrays(c){ return customerLoans(c.id).reduce((s,l)=>s+loanOut(l),0); }
export function renderStaffCustomers(){
  const list = filteredCustomers();
  const withHistory = db.customers.filter(c=>customerOrders(c.id).length).length;
  const openTrays = db.customers.reduce((s,c)=>s+customerOpenTrays(c),0);
  const html = `<div class="stat-cards">
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Customers</span><span class="sc-icon green">${icon('users',15)}</span></div><b>${db.customers.length}</b><span class="sc-note">${withHistory} have ordered before</span></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Trays with customers</span><span class="sc-icon amber">${icon('tray',15)}</span></div><b>${openTrays}</b><span class="sc-note">Across all open loans</span><div class="sc-tray">${trayStrip(Array(Math.min(openTrays,12)).fill('out'),'','Trays with customers')}</div></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Repeat customers</span><span class="sc-icon green">${icon('checkCircle',15)}</span></div><b>${db.customers.filter(c=>customerOrders(c.id).length>1).length}</b><span class="sc-note">More than one order on record</span></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Customer accounts</span><span class="sc-icon">${icon('user',15)}</span></div><b>${db.customers.filter(c=>c.email).length}</b><span class="sc-note">${db.customers.filter(c=>c.whatsapp_updates||c.sms_updates).length} receiving follow-up</span></div>
  </div>
  <section class="staff-card">
    <div class="table-toolbar"><div style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600">${icon('users',15)} Customer records <span style="font-weight:400;color:var(--muted);font-size:10.5px">(${list.length})</span></div><div class="toolbar-search">${icon('search',14)}<label class="sr-only" for="customersSearch">Search customers</label><input id="customersSearch" type="search" placeholder="Search name, phone or location" value="${esc(view.customersSearch)}" data-live-search="customers"></div></div>
    <div class="desktop-table"><div class="table-wrap"><table class="data-table"><caption class="sr-only">Customers</caption><thead><tr><th>Customer</th><th>Phone</th><th>Location</th><th class="num">Orders</th><th>Trays out</th><th>Last order</th><th></th></tr></thead><tbody>
      ${list.map(c=>{const os=customerOrders(c.id);return `<tr><td><div class="customer-cell"><span class="avatar">${esc(initials(c.name))}</span><div><span class="cell-main">${esc(c.name)}${c.email?'<span class="customer-account-flag">Account</span>':''}</span><span class="cell-sub">${c.email?esc(c.email):`Since ${dateShort(c.created_at)}`}</span></div></div></td><td>${esc(formatPhone(c.phone))}</td><td>${esc(c.location)}</td><td class="num">${os.length}</td><td>${(()=>{const t=customerOpenTrays(c);return t?`${trayStrip(Array(Math.min(t,7)).fill('out'))}<span class="cell-sub">${t} out</span>`:'<span class="cell-sub">None</span>';})()}</td><td><span class="cell-main">${os[0]?dateShort(os[0].created_at):'No orders'}</span><span class="cell-sub">${os[0]?esc(os[0].public_code):''}</span></td><td class="actions-cell"><button class="table-action" type="button" data-action="open-customer" data-id="${esc(c.id)}">View history</button></td></tr>`;}).join('')||`<tr><td colspan="7">${emptyTable('No customers match that search.','Try another name, or add a new customer.','<button class="btn btn-primary btn-sm" type="button" data-action="new-customer">Add customer</button>')}</td></tr>`}
    </tbody></table></div></div>
    <div class="mobile-list">${list.map(c=>{const os=customerOrders(c.id);return `<div class="mob-card"><div class="mob-card-top"><div class="customer-cell"><span class="avatar">${esc(initials(c.name))}</span><div><b>${esc(c.name)}${c.email?'<span class="customer-account-flag">Account</span>':''}</b><span>${esc(formatPhone(c.phone))} · ${esc(c.location)}${c.email?` · ${esc(c.email)}`:''}</span></div></div><button class="table-action" type="button" data-action="open-customer" data-id="${esc(c.id)}">View</button></div><div class="mob-card-grid"><span>Orders<br><b>${os.length}</b></span><span>Trays out<br><b>${customerOpenTrays(c)||'None'}</b></span></div></div>`;}).join('')||emptyTable('No customers match that search.','Try another name, or add a new customer.')}</div>
    <div class="table-foot"><span>${list.length} of ${db.customers.length} customers</span><span>${icon('info',11)} Phone numbers are unique. Staff can edit; only the owner can delete an order-free record.</span></div>
  </section>`;
  setTimeout(()=>{ const el=document.getElementById('pageActions'); if(el) el.innerHTML=`<button class="btn btn-primary btn-sm" type="button" data-action="new-customer">${icon('plus',14)} Add customer</button>`; },0);
  return staffShell(html,'customers','Customers','Orders, contact details and trays currently with each customer.');
}
