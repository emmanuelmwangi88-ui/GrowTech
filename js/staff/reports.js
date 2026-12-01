/* ============================================================
   js/staff/reports.js
   Printable slips and the admin reports page.
   ============================================================ */
import { dateLong, daysBetween, esc, formatPhone, initials, money, num, todayISO } from '../core/format.js';
import { icon } from '../core/icons.js';
import { customer, loan, loanGood, loanOut, order, orderCustomer, orderItems, orderTotal, trayStrip, variety } from '../core/selectors.js';
import { db, depositsHeldTotal, isAdmin, openCustomerRequests } from '../core/store.js';
import { root, toast } from '../core/ui.js';
import { emptyTable, permissionDenied, staffShell } from './shell.js';

export function printSlip(kind,id){
  const root=document.getElementById('printRoot');
  if(!root) return;
  if(kind==='loan'){
    const l=loan(id); if(!l){ toast('That loan could not be found.','error'); return; }
    const c=customer(l.customer_id), o=l.order_id?order(l.order_id):null;
    root.innerHTML=`<div class="slip"><div class="slip-head"><div><b>growtech nurseries</b><span>Kiambu, Kenya · +254 700 123 456</span></div><div class="slip-kicker">Seedling tray loan slip</div></div>
      <div class="slip-ref"><span>Loan reference</span><b>${esc(l.loan_reference||l.id.replace('loan-','L-'))}</b><span>Issued ${dateLong(l.date_issued)}</span></div>
      <div class="slip-grid"><div><span>Customer</span><b>${esc(c?.name||'—')}</b></div><div><span>Phone</span><b>${esc(c?formatPhone(c.phone):'—')}</b></div><div><span>Trays issued</span><b>${l.trays_issued}</b></div><div><span>Due back</span><b>${dateLong(l.due_date)}</b></div><div><span>Deposit received</span><b>${money(l.deposit_amount||0)}</b></div><div><span>Linked order</span><b>${o?esc(o.public_code):'Walk-in loan'}</b></div></div>
      <h2>Trays must be returned by the due date.</h2><p>Please return clean trays stacked as issued. Damage or missing trays are recorded at the counter and may be deducted from the deposit. This slip is your record of the loan. Keep it or photograph it.</p>
      <div class="slip-sign"><div>Customer signature</div><div>Staff signature</div><div>Date</div></div>
      <div class="slip-foot">Tray lending keeps costs down for everyone. Thank you for bringing them back.</div></div>`;
  } else {
    const o=order(id); if(!o){ toast('That order could not be found.','error'); return; }
    const c=orderCustomer(o), items=orderItems(o.id);
    root.innerHTML=`<div class="slip"><div class="slip-head"><div><b>growtech nurseries</b><span>Kiambu, Kenya · +254 700 123 456</span></div><div class="slip-kicker">Order slip</div></div>
      <div class="slip-ref"><span>Order</span><b>${esc(o.public_code)}</b><span>${dateLong(o.created_at)}</span></div>
      <div class="slip-grid"><div><span>Customer</span><b>${esc(c?.name||'—')}</b></div><div><span>Phone</span><b>${esc(c?formatPhone(c.phone):'—')}</b></div><div><span>Delivery</span><b>${esc(o.delivery_location)}</b></div><div><span>Date</span><b>${dateLong(o.delivery_date)}</b></div></div>
      <table><thead><tr><th>Variety</th><th>Trays</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${items.map(i=>{const v=variety(i.variety_id);const t=Number(i.quantity_trays??i.quantity/100);return `<tr><td>${esc(v?.name||'—')}</td><td>${t}</td><td>${money(i.unit_price)}</td><td>${money(t*Number(i.unit_price))}</td></tr>`;}).join('')}<tr class="slip-total"><td colspan="3">Seedling total</td><td>${money(orderTotal(o))}</td></tr></tbody></table>
      <p>Payment is agreed with the nursery. Seedling trays are logged separately on a tray loan slip. This order is not a tax invoice.</p><div class="slip-sign"><div>Packed by</div><div>Received by</div><div>Date</div></div></div>`;
  }
  root.setAttribute('aria-hidden','false');
  window.print();
  setTimeout(()=>{root.innerHTML='';root.setAttribute('aria-hidden','true');},900);
}
export function reportData(){
  const valid=db.orders.filter(o=>o.status!=='cancelled');
  const byVariety={};
  valid.forEach(o=>orderItems(o.id).forEach(i=>{
    const v=variety(i.variety_id); const key=v?.short_name||'Other'; const trays=Number(i.quantity_trays??i.quantity/100); const revenue=trays*Number(i.unit_price);
    byVariety[key]=byVariety[key]||{name:key,trays:0,revenue:0};
    byVariety[key].trays+=trays; byVariety[key].revenue+=revenue;
  }));
  const varietyRows=Object.values(byVariety).sort((a,b)=>b.revenue-a.revenue);
  const issued=db.tray_loans.reduce((s,l)=>s+Number(l.trays_issued||0),0);
  const lost=db.tray_loans.reduce((s,l)=>s+Number(l.trays_damaged||0)+Number(l.trays_missing||0),0);
  const customers={};
  valid.forEach(o=>{const c=orderCustomer(o);if(!c)return;customers[c.id]=customers[c.id]||{id:c.id,name:c.name,orders:0,value:0,phone:c.phone};customers[c.id].orders++;customers[c.id].value+=orderTotal(o);});
  const topCustomers=Object.values(customers).sort((a,b)=>b.value-a.value).slice(0,6);
  const ageing={out:[],dueSoon:[],overdue:[]};
  db.tray_loans.filter(l=>!l.date_returned).forEach(l=>{const d=daysBetween(todayISO(),l.due_date);if(d<0)ageing.overdue.push(l);else if(d<=3)ageing.dueSoon.push(l);else ageing.out.push(l);});
  return {valid,varietyRows,issued,lost,lossRate:issued?Math.round((lost/issued)*1000)/10:0,topCustomers,ageing,revenue:valid.reduce((s,o)=>s+orderTotal(o),0),deposits:depositsHeldTotal(),requests:openCustomerRequests().length};
}
export function renderStaffReports(){
  if(!isAdmin()) return permissionDenied('Reports');
  const r=reportData();
  const maxRev=Math.max(1,...r.varietyRows.map(v=>v.revenue));
  return staffShell(`<div class="stat-cards">
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Order value</span><span class="sc-icon green">${icon('receipt',15)}</span></div><b>${money(r.revenue)}</b><span class="sc-note">${r.valid.length} valid orders on record</span></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Tray loss rate</span><span class="sc-icon red">${icon('tray',15)}</span></div><b>${r.lossRate}%</b><span class="sc-note">${r.lost} damaged or missing of ${r.issued} issued</span><div class="sc-tray">${trayStrip([...Array(Math.min(r.lost,6)).fill('damaged'),...Array(Math.min(Math.max(r.issued-r.lost,0),8)).fill('good')],'','Tray loss')}</div></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Deposits held</span><span class="sc-icon amber">${icon('shield',15)}</span></div><b>${money(r.deposits)}</b><span class="sc-note">Received less refunded and retained</span></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Customer requests</span><span class="sc-icon ${r.requests?'amber':'green'}">${icon('bell',15)}</span></div><b>${r.requests}</b><span class="sc-note">${r.requests?'Waiting for a staff response':'All requests answered'}</span></div>
  </div>
  <div class="staff-grid even">
    <section class="staff-card"><div class="staff-card-head"><h3>${icon('leaf',15)} Sales by variety</h3><span class="count-pill">${money(r.revenue)}</span></div><div class="staff-card-body flush"><div class="table-wrap"><table class="data-table" style="min-width:420px"><caption class="sr-only">Sales by variety</caption><thead><tr><th>Variety</th><th class="num">Trays</th><th class="num">Revenue</th><th>Share</th></tr></thead><tbody>${r.varietyRows.map(v=>`<tr><td><span class="cell-main">${esc(v.name)}</span></td><td class="num">${num(v.trays)}</td><td class="num">${money(v.revenue)}</td><td><div class="progress" style="width:80px"><i style="width:${Math.max(3,Math.round(v.revenue/maxRev*100))}%"></i></div></td></tr>`).join('')||`<tr><td colspan="4">${emptyTable('No sales yet.','Confirmed and delivered orders will appear here.')}</td></tr>`}</tbody></table></div></div><div class="table-foot"><span>Includes new, confirmed, ready and delivered orders. Cancelled orders excluded.</span></div></section>
    <section class="staff-card"><div class="staff-card-head"><h3>${icon('users',15)} Top customers</h3><a href="#/staff/customers" data-route>All customers ${icon('arrow',11)}</a></div><div class="staff-card-body flush"><div class="table-wrap"><table class="data-table" style="min-width:400px"><thead><tr><th>Customer</th><th class="num">Orders</th><th class="num">Value</th><th></th></tr></thead><tbody>${r.topCustomers.map(c=>`<tr><td><div class="customer-cell"><span class="avatar">${esc(initials(c.name))}</span><div><span class="cell-main">${esc(c.name)}</span><span class="cell-sub">${esc(formatPhone(c.phone))}</span></div></div></td><td class="num">${c.orders}</td><td class="num">${money(c.value)}</td><td class="actions-cell"><button class="table-action" type="button" data-action="open-customer" data-id="${esc(c.id)}">View history</button></td></tr>`).join('')||`<tr><td colspan="4">${emptyTable('No customer sales yet.','Place an order against a customer to build this report.')}</td></tr>`}</tbody></table></div></div></section>
  </div>
  <section class="staff-card"><div class="staff-card-head"><h3>${icon('alertCircle',15)} Ageing tray loans</h3><a href="#/staff/loans" data-route>Loan register ${icon('arrow',11)}</a></div><div class="staff-card-body"><div class="report-ageing">
    <div class="report-age-cell overdue"><b>${r.ageing.overdue.length}</b><span>Overdue</span><p>${r.ageing.overdue.reduce((s,l)=>s+loanOut(l),0)} trays past the agreed date</p></div>
    <div class="report-age-cell warn"><b>${r.ageing.dueSoon.length}</b><span>Due within 3 days</span><p>${r.ageing.dueSoon.reduce((s,l)=>s+loanOut(l),0)} trays to remind today</p></div>
    <div class="report-age-cell good"><b>${r.ageing.out.length}</b><span>Inside the window</span><p>${r.ageing.out.reduce((s,l)=>s+loanOut(l),0)} trays still on loan</p></div>
    <div class="report-age-cell"><b>${db.tray_loans.filter(l=>l.date_returned).length}</b><span>Loans closed</span><p>${db.tray_loans.reduce((s,l)=>s+loanGood(l),0)} trays back in good shape</p></div>
  </div></div></section>`, 'reports','Reports','Sales, tray performance, deposits and customer value. Admin only.');
}
