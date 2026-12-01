/* ============================================================
   js/features/events.js
   Global event wiring: click / submit / input / change delegation and the hash router listener.
   ============================================================ */
import { render } from '../app/router.js';
import { addDays, esc } from '../core/format.js';
import { icon } from '../core/icons.js';
import { customer, customerLoans, customerOrders, loan, loanPeriod, order, orderCustomer, orderLoans, trayStrip, user, variety, varietyAvailability } from '../core/selectors.js';
import { isCloud } from '../core/cloud.js';
import { audit, currentCustomer, customerSignIn, customerSignOut, db, isAdmin, isStaff, logOrderEvent, openCustomerRequest, openResolveRequest, resetDemoData, saveDb, signIn, signOut } from '../core/store.js';
import { applyTheme } from '../core/theme.js';
import { closeModal, formError, navigate, openModal, renderToasts, scrollTop, toast, view } from '../core/ui.js';
import { openBatchForm } from './batch-forms.js';
import { openCustomerForm, openCustomerHistory } from './customer-forms.js';
import { confirmDeleteBatch, confirmDeleteCustomer, confirmDeleteOrder } from './deletes.js';
import { addOrderAgain, handleSubmit } from './forms.js';
import { exportLoansCsv, openLoanDetails, openLoanPeriod, openNewLoan, openRefundDeposit, openReturnLoan } from './loan-forms.js';
import { confirmMarkDelivered, openOrderModal } from './order-modals.js';
import { openChangeRole, openNewUser, openResetPassword } from './team-forms.js';
import { renderOrderLines, renderOrderSummary } from '../pages/order.js';
import { printSlip } from '../staff/reports.js';

/* ---- event wiring ============================ */
document.addEventListener('click', handleClick);
document.addEventListener('submit', handleSubmit);
document.addEventListener('input', handleInput);
document.addEventListener('change', handleChange);
document.addEventListener('keydown', (e)=>{ if(e.key==='Escape' && view.modal) closeModal(); });
window.addEventListener('hashchange', ()=>{
  view.mobileMenu = false; view.staffMenu = false; view.loginError=''; view.trackError='';
  if(view.modal) closeModal();
  scrollTop();
  render();
});

export function handleClick(event){
  // Tapping the page you're already on should still close the mobile menu and
  // return to the top instead of silently doing nothing.
  const routeLink = event.target.closest('a[data-route]');
  if(routeLink && !event.target.closest('[data-action]')){
    const href = routeLink.getAttribute('href')||'';
    if(href===location.hash || (!location.hash && href==='#/')){
      view.mobileMenu=false;
      view.staffMenu=false;
      if(document.getElementById('staffMenuBackdrop')) document.getElementById('staffMenuBackdrop').classList.remove('show');
      scrollTop();
      render();
      return;
    }
    view.mobileMenu=false;
  }
  const preselect = event.target.closest('[data-preselect]');
  if(preselect){
    const id = preselect.dataset.preselect;
    const v = variety(id);
    if(v && varietyAvailability(v).qty>0){ view.orderCart[id] = Math.max(1, Number(view.orderCart[id]||0)); }
  }
  const trigger = event.target.closest('[data-action]');
  if(!trigger) return;
  // Action links are controls, not navigation. Stop "#" from resetting the hash route.
  if(trigger.tagName==='A') event.preventDefault();
  const action = trigger.dataset.action;
  const id = trigger.dataset.id;
  const val = trigger.dataset.value;
  const routeAfter = (hash)=>{ render(); if(hash) navigate(hash); };

  switch(action){
    case 'skip-main': {
      const main = document.getElementById('main');
      if(main){ main.tabIndex=-1; main.focus(); main.scrollIntoView(); }
      return;
    }
    case 'toggle-theme': {
      const next = document.documentElement.dataset.theme==='dark'?'light':'dark';
      applyTheme(next); render(); return;
    }
    case 'toggle-mobile-menu': view.mobileMenu = !view.mobileMenu; render(); return;
    case 'toggle-staff-menu': view.staffMenu = !view.staffMenu; render(); return;
    case 'close-staff-menu': view.staffMenu = false; render(); return;
    case 'close-modal': closeModal(); return;
    case 'modal-backdrop': if(event.target===trigger) closeModal(); return;
    case 'close-toast': view.toasts = view.toasts.filter(t=>t.id!==trigger.dataset.toastId); renderToasts(); return;
    case 'open-growing-notes': {
      navigate(`#/variety/${id}`);
      setTimeout(()=>{
        const target=document.querySelector('.growing-notes');
        if(target){ target.scrollIntoView({behavior:'smooth',block:'start'}); target.setAttribute('tabindex','-1'); target.focus({preventScroll:true}); }
      },90);
      return;
    }
    case 'filter-catalogue': view.catalogueCategory = val; render(); return;
    case 'clear-catalogue': view.catalogueCategory='All'; view.catalogueSearch=''; render(); return;
    case 'cart-plus': case 'cart-minus': {
      const v = variety(id); if(!v) return;
      const current = Number(view.orderCart[id]||0);
      const maxTrays = Math.floor(varietyAvailability(v).qty / v.tray_capacity);
      view.orderCart[id] = action==='cart-plus' ? Math.min(current+1, Math.max(0,maxTrays)) : Math.max(0,current-1);
      refreshOrderCapture(); return;
    }
    case 'orders-tab': view.ordersTab = val; render(); return;
    case 'loans-tab': view.loansTab = val; render(); return;
    case 'delivery-tab': view.deliveryFilter = val; render(); return;
    case 'new-order': if(!requireStaff()) return; openOrderModal(null); return;
    case 'open-order': { const o = order(id); if(o) openOrderModal(o); return; }
    case 'new-loan': if(!requireStaff()) return; openNewLoan(trigger.dataset.order||null); return;
    case 'return-loan': { const l = loan(id); if(l) openReturnLoan(l); return; }
    case 'open-loan': { const l = loan(id); if(l) openLoanDetails(l); return; }
    case 'new-batch': if(!requireStaff()) return; openBatchForm(null); return;
    case 'edit-batch': { const b = db.batches.find(x=>x.id===id); if(b) openBatchForm(b); return; }
    case 'new-customer': if(!requireStaff()) return; openCustomerForm(null); return;
    case 'edit-customer': { const c = customer(id); if(c) openCustomerForm(c); return; }
    case 'open-customer': { const c = customer(id); if(c) openCustomerHistory(c); return; }
    case 'edit-loan-period': openLoanPeriod(); return;
    case 'export-loans': exportLoansCsv(); return;
    case 'new-user': if(!isAdmin()){ toast('Only the owner can add team members.','error'); return; } openNewUser(); return;
    case 'change-role': if(!isAdmin()){ toast('Only the owner can change roles.','error'); return; } openChangeRole(id); return;
    case 'reset-password': if(!isAdmin()){ toast('Only the owner can reset passwords.','error'); return; } openResetPassword(id); return;
    case 'open-activity': navigate('#/staff/activity'); return;
    case 'mark-delivered': { const o = order(id); if(o) confirmMarkDelivered(o); return; }
    case 'sign-out': void signOut(); return;
    case 'customer-logout': void customerSignOut(); return;
    case 'demo-customer-account': void demoCustomerLogin('grace@example.com', 'Demo customer account loaded. Use the guided actions at the top.'); return;
    case 'customer-demo-login': void demoCustomerLogin(trigger.dataset.email); return;
    case 'demo-request-change': {
      const c=currentCustomer();
      if(!c){ navigate('#/login'); return; }
      const activeOrder=customerOrders(c.id).find(o=>!['delivered','cancelled'].includes(o.status));
      if(activeOrder) openCustomerRequest(activeOrder);
      else toast('This demo account has no active order to change.','info');
      return;
    }
    case 'demo-view-trays': {
      navigate('#/account');
      setTimeout(()=>{ const el=document.getElementById('accountTraysCard'); if(el){ el.scrollIntoView({behavior:'smooth',block:'start'}); el.setAttribute('tabindex','-1'); el.focus({preventScroll:true}); } },120);
      return;
    }
    case 'account-reorder': { addOrderAgain(id); return; }
    case 'reset-demo': resetDemoData(); return;
    case 'reload-page': window.location.reload(); return;
    case 'demo-login': void demoStaffLogin(trigger.dataset.email); return;
    case 'confirm-delivered': { if(!requireStaff()) return; const o = order(id); if(o){ const old=o.status; o.status='delivered'; logOrderEvent(o,'delivered','Delivery completed and recorded by staff'); saveDb(); audit('update','orders',o.public_code,`Status changed from ${old} to delivered · delivery marked complete`); closeModal(); toast(`${o.public_code} marked as delivered.`); render(); } return; }
    case 'customer-request-order': { openCustomerRequest(order(id)); return; }
    case 'resolve-request': { const req=(db.customer_requests||[]).find(r=>r.id===id); if(req) openResolveRequest(req); return; }
    case 'request-new-loan': { const l=loan(id); if(l) openNewLoan(l.order_id||null); return; }
    case 'print-loan': printSlip('loan',id); return;
    case 'refund-deposit': { const l=loan(id); if(l) openRefundDeposit(l); return; }
    case 'print-order': printSlip('order',id); return;
    case 'mark-customer-top': { const name=trigger.dataset.name||'customer'; toast(`Suggested follow-up: ask ${name} about their next planting date.`,'info'); return; }
    case 'delete-order': { const o = order(id); if(o) confirmDeleteOrder(o); return; }
    case 'confirm-delete-order': { if(!isAdmin()){ toast('Only the owner can delete orders.','error'); return; } const o = order(id); if(!o) return; if(orderLoans(o.id).length){ formError(trigger.closest('.modal-body')||document.querySelector('.modal-body'),'This order has tray loans linked to it. Record the returns first, or keep the order so the loan history stays intact.'); return; } db.orders = db.orders.filter(x=>x.id!==o.id); db.order_items = db.order_items.filter(i=>i.order_id!==o.id); audit('delete','orders',o.public_code,`Deleted order ${o.public_code} for ${orderCustomer(o)?.name||'customer'}`); saveDb(); closeModal(); toast(`${o.public_code} was deleted.`,'info'); render(); return; }
    case 'delete-batch': { const b=db.batches.find(x=>x.id===id); if(b) confirmDeleteBatch(b); return; }
    case 'confirm-delete-batch': { if(!isAdmin()){ toast('Only the owner can delete batches.','error'); return; } const b=db.batches.find(x=>x.id===id); if(!b) return; if(db.order_items.some(i=>i.batch_id===b.id)){ formError(trigger.closest('.modal-body')||document.querySelector('.modal-body'),'This batch is used by existing orders. Keep it for the order history, or set its available stock to zero.'); return; } db.batches=db.batches.filter(x=>x.id!==b.id); audit('delete','batches',b.batch_code,`Deleted batch ${b.batch_code}`); saveDb(); closeModal(); toast(`Batch ${b.batch_code} was deleted.`,'info'); render(); return; }
    case 'delete-customer': { const c=customer(id); if(c) confirmDeleteCustomer(c); return; }
    case 'confirm-delete-customer': { if(!isAdmin()){ toast('Only the owner can delete customers.','error'); return; } const c=customer(id); if(!c) return; if(customerOrders(c.id).length||customerLoans(c.id).length){ formError(trigger.closest('.modal-body')||document.querySelector('.modal-body'),'This customer has orders or tray loans, so their record must stay for history. You can edit their details instead.'); return; } db.customers=db.customers.filter(x=>x.id!==c.id); audit('delete','customers',c.name,`Deleted customer record for ${c.name}`); saveDb(); closeModal(); toast(`${c.name}'s record was deleted.`,'info'); render(); return; }
    case 'confirm-reset-password': { const u=user(id); if(u){ const temp=generatePassword(); u.password=temp; audit('update','profiles',u.id,`Temporary password generated for ${u.full_name}`); saveDb(); openModal({title:'Temporary password ready',subtitle:`Give this to ${u.full_name} directly.`,body:`<div class="permission-note">${icon('alert',15)}<span>This is a prototype reset. In production, Supabase Auth would send a reset link or invite email — never a password in the page.</span></div><p style="font-size:12px;color:var(--muted);margin-bottom:4px">Temporary password</p><div class="temp-password">${esc(temp)}</div><p class="hint">Ask ${esc(u.full_name)} to sign in and change it. The reset has been written to the activity log.</p>`,footer:`<button class="btn btn-primary" type="button" data-action="close-modal">Done</button>`}); render(); } return; }
    case 'copy-password': {
      const text = document.getElementById('tempPasswordText')?.textContent || '';
      if(navigator.clipboard && text){ navigator.clipboard.writeText(text).then(()=>toast('Temporary password copied.','info')).catch(()=>toast('Could not copy automatically. Select the password and copy it.','error')); }
      return;
    }
    default: return;
  }
}
export function requireStaff(){ if(!isStaff()){ toast('Sign in as staff to make that change.','error'); navigate('#/staff/login'); return false; } return true; }
export function focusById(id){ const el=document.getElementById(id); if(el){ el.focus(); if(el.select) el.select(); } }
export function refreshOrderCapture(){
  const lines = document.getElementById('orderLines');
  const summary = document.getElementById('orderSummary');
  if(lines) lines.innerHTML = renderOrderLines();
  if(summary) summary.innerHTML = renderOrderSummary();
}
export function handleInput(event){
  const t = event.target;
  if(t.matches('[data-cart-input]')){
    const id = t.dataset.cartInput; const v = variety(id);
    let qty = parseInt(t.value,10); if(!Number.isFinite(qty)||qty<0) qty=0;
    const maxTrays = v ? Math.floor(varietyAvailability(v).qty/v.tray_capacity) : 0;
    qty = Math.min(qty,maxTrays);
    view.orderCart[id]=qty;
    if(String(t.value)!==String(qty)) t.value=qty;
    const summary = document.getElementById('orderSummary');
    if(summary) summary.innerHTML = renderOrderSummary();
    return;
  }
  if(t.matches('[data-live-search]')){
    const key = t.dataset.liveSearch;
    const map = {orders:'ordersSearch',loans:'loansSearch',customers:'customersSearch',batches:'batchesSearch',catalogue:'catalogueSearch',activity:'activitySearch'};
    if(map[key]) view[map[key]] = t.value;
    const value = t.value;
    const scrollY = window.scrollY;
    render();
    const el = document.getElementById(t.id);
    if(el){
      // preventScroll stops the phone keyboard from jumping the page while filtering.
      try{ el.focus({preventScroll:true}); }catch(e){ el.focus(); }
      try{ el.setSelectionRange(value.length,value.length); }catch(e){}
      window.scrollTo(0,scrollY);
    }
    return;
  }
  if(t.matches('[data-loan-issued]')){
    const form = t.closest('form'); const due = form?.querySelector('[name="due_date"]');
    if(due && t.value) due.value = addDays(t.value, loanPeriod());
    return;
  }
  if(t.matches('[data-return-damaged]')||t.matches('[data-return-missing]')){
    updateReturnPreview(t.closest('form'));
    return;
  }
  if(t.matches('[data-return-date]')||t.matches('[data-return-note]')){
    updateReturnPreview(t.closest('form'));
  }
}
export function handleChange(event){
  const t=event.target;
  if(t.matches('[data-customer-select]')){
    const fields=document.getElementById('newCustomerFields');
    if(fields) fields.classList.toggle('is-hidden',t.value!=='__new');
  }
  if(t.matches('[data-variety-select]')) return;
}
export function updateReturnPreview(form){
  if(!form) return;
  const preview = form.querySelector('#returnPreview');
  if(!preview) return;
  const issued = Number(form.querySelector('[name="issued"]')?.value||0);
  const damaged = Math.max(0,parseInt(form.querySelector('[name="trays_damaged"]')?.value||0,10)||0);
  const missing = Math.max(0,parseInt(form.querySelector('[name="trays_missing"]')?.value||0,10)||0);
  const good = Math.max(0,issued-damaged-missing);
  const over = damaged+missing>issued;
  preview.innerHTML = `<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><strong>${good} tray${good===1?'':'s'} back in good shape</strong>${trayStrip([...Array(Math.min(good,8)).fill('good'),...Array(Math.min(damaged+missing,8)).fill('damaged')])}</div><div style="margin-top:4px;color:${over?'var(--red)':'var(--muted)'};font-size:11px">${over?`Damaged and missing cannot add up to more than the ${issued} trays issued.`:`${damaged} damaged · ${missing} missing · of ${issued} issued`}</div>`;
}
export function generatePassword(){
  const words=['harvest','seedling','shamba','tray','green','maize','grow','soil'];
  const word=words[Math.floor(Math.random()*words.length)];
  return `${word}-${Math.floor(1000+Math.random()*9000)}`;
}

/* ---------------------------------------------------------------- demo logins
   The sample accounts only exist in demo mode. Once Supabase is configured the
   seed users are gone on purpose, so these buttons explain themselves instead of
   failing silently. */
function demoAccountsUnavailable(){
  if(!isCloud()) return false;
  toast('Demo accounts are off in live mode. Sign in with your own nursery account.','info');
  return true;
}
async function demoStaffLogin(email){
  if(demoAccountsUnavailable()) return;
  const result = await signIn(email,'growtech');
  if(result.error){ view.loginError = result.error; render(); focusById('loginEmail'); }
  else { view.loginError=''; navigate('#/staff/dashboard'); }
}
async function demoCustomerLogin(email, message){
  if(demoAccountsUnavailable()) return;
  const result = await customerSignIn(email,'growtech');
  if(result.error){ toast(result.error,'error'); navigate('#/login'); return; }
  view.mobileMenu=false; view.loginError='';
  navigate('#/account');
  if(message) toast(message,'info');
  else toast(`Welcome back, ${result.customer.name.split(' ')[0]}.`);
}
