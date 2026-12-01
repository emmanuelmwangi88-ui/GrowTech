/* ============================================================
   js/staff/loans.js
   Staff tray loan register.
   ============================================================ */
import { LOAN_STATUSES } from '../core/constants.js';
import { dateLong, dateShort, daysBetween, esc, formatPhone, money, titleCase, todayISO } from '../core/format.js';
import { icon } from '../core/icons.js';
import { customer, loanDays, loanGood, loanOut, loanPeriod, loanStatus, loanStrip, order, statusBadge, trayStrip, traysOutNow } from '../core/selectors.js';
import { db, depositsHeldTotal, isAdmin } from '../core/store.js';
import { view } from '../core/ui.js';
import { emptyTable, staffShell } from './shell.js';

/* ---- staff tray loans ============================ */
export function loanCounts(){
  const all = db.tray_loans;
  return {all:all.length,out:all.filter(l=>loanStatus(l)==='out').length,overdue:all.filter(l=>loanStatus(l)==='overdue').length,returned:all.filter(l=>loanStatus(l)==='returned').length};
}
export function filteredLoans(){
  const q = view.loansSearch.toLowerCase().trim();
  return db.tray_loans.filter(l=>{
    const c = customer(l.customer_id), o = l.order_id?order(l.order_id):null;
    const statusOk = view.loansTab==='all' || loanStatus(l)===view.loansTab;
    const searchOk = !q || `${l.id} ${c?.name||''} ${c?.phone||''} ${o?.public_code||''}`.toLowerCase().includes(q);
    return statusOk && searchOk;
  }).sort((a,b)=>{const order={overdue:0,out:1,returned:2};return (order[loanStatus(a)]-order[loanStatus(b)]) || b.date_issued.localeCompare(a.date_issued);});
}
export function loansTable(list){
  return `<div class="desktop-table"><div class="table-wrap"><table class="data-table"><caption class="sr-only">Tray loans</caption><thead><tr><th>Loan</th><th>Customer</th><th>Trays</th><th>Issued</th><th>Due</th><th>Returned</th><th>Status</th><th>Order</th><th></th></tr></thead><tbody>
  ${list.map(l=>{const c=customer(l.customer_id), o=l.order_id?order(l.order_id):null, st=loanStatus(l);return `<tr><td><span class="cell-main">${esc(l.id.replace('loan-','L-').toUpperCase())}</span><span class="cell-sub">${esc(l.notes?l.notes.slice(0,24):'No notes')}${l.notes&&l.notes.length>24?'…':''}</span></td><td><span class="cell-main">${esc(c?.name||'—')}</span><span class="cell-sub">${esc(c?formatPhone(c.phone):'')}</span></td><td>${loanStrip(l)}<span class="cell-sub">${l.date_returned?`${loanGood(l)} good · ${Number(l.trays_damaged||0)+Number(l.trays_missing||0)} damaged/missing`:`${loanOut(l)} of ${l.trays_issued} out`}</span></td><td><span class="cell-main">${dateShort(l.date_issued)}</span><span class="cell-sub">${esc(l.deposit_amount?`Deposit ${money(l.deposit_amount)}`:'No deposit')}</span></td><td><span class="cell-main">${dateShort(l.due_date)}</span>${st==='overdue'?`<span class="cell-sub" style="color:var(--red);font-weight:600">${loanDays(l)} days late</span>`:st==='out'?`<span class="cell-sub">${Math.max(0,daysBetween(todayISO(),l.due_date))} days left</span>`:''}</td><td><span class="cell-main">${l.date_returned?dateShort(l.date_returned):'—'}</span>${l.date_returned?`<span class="cell-sub">${Number(l.trays_damaged||0)} damaged · ${Number(l.trays_missing||0)} missing</span>`:''}</td><td>${statusBadge(st)}</td><td>${o?`<button type="button" class="cell-main" style="border:0;background:none;padding:0;text-align:left;color:var(--green-700);font-weight:600" data-action="open-order" data-id="${esc(o.id)}">${esc(o.public_code)}</button>`:'<span class="cell-sub">No order</span>'}</td><td class="actions-cell">${st==='returned'?`<button class="table-action" type="button" data-action="open-loan" data-id="${esc(l.id)}">Details</button>`:`<button class="table-action" type="button" data-action="return-loan" data-id="${esc(l.id)}">Record return</button>`}</td></tr>`;}).join('')||`<tr><td colspan="9">${emptyTable('No tray loans here.','Change the filter or log a new loan for a customer.','<button class="btn btn-primary btn-sm" type="button" data-action="new-loan">Log a loan</button>')}</td></tr>`}
  </tbody></table></div></div>
  <div class="mobile-list">${list.map(l=>{const c=customer(l.customer_id);const st=loanStatus(l);return `<div class="mob-card"><div class="mob-card-top"><div><b>${esc(c?.name||'Customer')}</b><span>${esc(l.id.replace('loan-','L-').toUpperCase())} · ${esc(c?formatPhone(c.phone):'')}</span></div>${statusBadge(st)}</div><div class="mob-card-grid"><span>Issued<br><b>${dateShort(l.date_issued)}</b></span><span>Due<br><b>${dateLong(l.due_date)}</b></span><span>Trays issued<br><b>${l.trays_issued}</b></span><span>Deposit<br><b>${l.deposit_amount?money(l.deposit_amount):'None'}</b></span></div><div class="mob-card-foot">${loanStrip(l)}${st==='returned'?`<button class="table-action" type="button" data-action="open-loan" data-id="${esc(l.id)}">Details</button>`:`<button class="table-action" type="button" data-action="return-loan" data-id="${esc(l.id)}">Record return</button>`}</div>${st==='overdue'?`<p style="font-size:10.5px;color:var(--red);font-weight:600;margin-top:5px">${loanDays(l)} days overdue · ${loanOut(l)} trays out</p>`:''}</div>`;}).join('')||emptyTable('No tray loans here.','Change the filter or log a new loan.')}</div>`;
}
export function renderStaffLoans(){
  const c = loanCounts();
  const list = filteredLoans();
  const lost = db.tray_loans.reduce((s,l)=>s+Number(l.trays_damaged||0)+Number(l.trays_missing||0),0);
  const html = `<div class="permission-note">${icon('tray',15)}<span><strong>Loan status is worked out from dates, not stored.</strong> A loan becomes <strong>overdue</strong> after its due date and only becomes <strong>returned</strong> when staff record the return. The standard loan period is ${loanPeriod()} days. ${!isAdmin()?'Ask the owner to change the period in settings.':''}</span></div>
  <div class="stat-cards">
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Trays out now</span><span class="sc-icon amber">${icon('tray',15)}</span></div><b>${traysOutNow()}</b><span class="sc-note">across ${c.out+c.overdue} open loans</span><div class="sc-tray">${trayStrip(Array(Math.min(traysOutNow(),12)).fill('out'),'','Trays currently out')}</div></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Overdue loans</span><span class="sc-icon red">${icon('alertCircle',15)}</span></div><b>${c.overdue}</b><span class="sc-note ${c.overdue?'danger':''}">${c.overdue?'Past due date · follow up':'All inside the loan window'}</span><div class="sc-tray">${trayStrip(Array(Math.min(c.overdue,8)).fill('damaged'),'','Overdue loans')}</div></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Returned</span><span class="sc-icon green">${icon('checkCircle',15)}</span></div><b>${c.returned}</b><span class="sc-note">${db.tray_loans.filter(l=>l.date_returned&&loanGood(l)>0).reduce((s,l)=>s+loanGood(l),0)} trays back in good shape</span><div class="sc-tray">${trayStrip(Array(Math.min(c.returned,10)).fill('good'),'','Returned loans')}</div></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Deposits held</span><span class="sc-icon red">${icon('shield',15)}</span></div><b>${money(depositsHeldTotal())}</b><span class="sc-note">${lost} damaged or missing trays recorded</span><div class="sc-tray">${trayStrip(Array(Math.min(lost||1,8)).fill('damaged'),'','Damaged or missing trays')}</div></div>
  </div>
  <section class="staff-card">
    <div class="table-toolbar">
      <div class="tabs" role="group" aria-label="Filter loans by status">
        ${LOAN_STATUSES.map(s=>`<button class="tab" type="button" data-action="loans-tab" data-value="${s}" aria-pressed="${view.loansTab===s}">${s==='out'?'Out':titleCase(s)} <span class="tab-count">${c[s]}</span></button>`).join('')}
        <button class="tab" type="button" data-action="loans-tab" data-value="all" aria-pressed="${view.loansTab==='all'}">All <span class="tab-count">${c.all}</span></button>
      </div>
      <div class="toolbar-search">${icon('search',14)}<label class="sr-only" for="loansSearch">Search loans</label><input id="loansSearch" type="search" placeholder="Search name, phone or loan" value="${esc(view.loansSearch)}" data-live-search="loans"></div>
    </div>
    ${loansTable(list)}
    <div class="table-foot"><span>${list.length} of ${db.tray_loans.length} loans shown</span><div style="display:flex;gap:12px;align-items:center"><span>${icon('info',11)} Loan period ${loanPeriod()} days</span><button type="button" class="table-action" data-action="edit-loan-period">${isAdmin()?'Change period':'View setting'}</button></div></div>
  </section>`;
  setTimeout(()=>{ const el=document.getElementById('pageActions'); if(el) el.innerHTML=`<button class="btn btn-outline btn-sm" type="button" data-action="export-loans">${icon('download',14)} Export CSV</button><button class="btn btn-primary btn-sm" type="button" data-action="new-loan">${icon('plus',14)} Log a loan</button>`; },0);
  return staffShell(html,'loans','Tray loans',`Register, follow up and close seedling tray loans · ${loanPeriod()}-day period`);
}
