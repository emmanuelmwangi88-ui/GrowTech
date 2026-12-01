/* ============================================================
   js/features/loan-forms.js
   Tray loan modals, returns, deposit refunds, loan period settings and CSV export.
   ============================================================ */
import { render } from '../app/router.js';
import { addDays, dateLong, dateShort, esc, formatPhone, money, safeText, titleCase, todayISO, uid } from '../core/format.js';
import { icon } from '../core/icons.js';
import { customer, loan, loanCodeNext, loanGood, loanPeriod, loanStatus, loanStrip, order, orderCustomer, statusBadge, trayLegend } from '../core/selectors.js';
import { audit, currentUser, db, depositEventsFor, isAdmin, isStaff, saveDb } from '../core/store.js';
import { closeModal, fieldError, formError, openModal, toast } from '../core/ui.js';
import { requireStaff, updateReturnPreview } from './events.js';
import { validateFields } from './forms.js';
import { filteredLoans } from '../staff/loans.js';

/* ---- loan forms + modals ============================ */
export function loanModalFooter(submitLabel,formId,extra=''){
  return `${extra}<button class="btn btn-outline" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit" form="${formId}">${submitLabel}</button>`;
}
export function openNewLoan(orderId=null){
  if(!isStaff()) return;
  const orderList = db.orders.filter(o=>o.status!=='cancelled').sort((a,b)=>b.created_at.localeCompare(a.created_at));
  const linked = orderId ? order(orderId) : null;
  const customerId = linked?.customer_id || '';
  const formId = 'loanNewForm';
  openModal({
    title:'Log a tray loan',
    subtitle:`Record the trays leaving the nursery. Standard period: ${loanPeriod()} days.`,
    body:`<form id="${formId}" data-form="new-loan" novalidate>
      <div class="form-error" role="alert"></div>
      <div class="field"><label for="lnCustomer">Customer <span class="req">*</span></label><select class="select" id="lnCustomer" name="customer_id" required><option value="">Choose a customer</option>${db.customers.sort((a,b)=>a.name.localeCompare(b.name)).map(c=>`<option value="${esc(c.id)}" ${customerId===c.id?'selected':''}>${esc(c.name)} · ${esc(formatPhone(c.phone))}</option>`).join('')}</select><span class="field-error">Choose the customer who is taking the trays.</span><button type="button" class="text-link" style="min-height:auto;margin-top:5px;font-size:11px" data-action="new-customer">${icon('plus',11)} Add a new customer first</button></div>
      <div class="field"><label for="lnOrder">Linked order <span style="font-weight:400;color:var(--muted)">(optional)</span></label><select class="select" id="lnOrder" name="order_id"><option value="">No order — walk-in loan</option>${orderList.map(o=>`<option value="${esc(o.id)}" ${orderId===o.id?'selected':''}>${esc(o.public_code)} · ${esc(orderCustomer(o)?.name||'Customer')} · ${esc(o.delivery_location)}</option>`).join('')}</select><div class="hint">A loan can exist without an order, but linking it keeps the tray history with the seedlings.</div></div>
      <div class="form-grid">
        <div class="field"><label for="lnTrays">Trays issued <span class="req">*</span></label><input class="input" id="lnTrays" name="trays_issued" type="number" min="1" max="500" step="1" value="1" required><span class="field-error">Enter at least one tray.</span></div>
        <div class="field"><label for="lnDeposit">Deposit received (KES)</label><input class="input" id="lnDeposit" name="deposit_amount" type="number" min="0" step="50" value="0"><span class="field-error">Deposit cannot be negative.</span></div>
        <div class="field"><label for="lnIssued">Date issued <span class="req">*</span></label><input class="input" id="lnIssued" name="date_issued" type="date" value="${todayISO()}" max="${todayISO()}" data-loan-issued required><span class="field-error">Choose the issue date.</span></div>
        <div class="field"><label for="lnDue">Due back <span class="req">*</span></label><input class="input" id="lnDue" name="due_date" type="date" value="${addDays(todayISO(),loanPeriod())}" required><span class="field-error">The due date must be on or after the issue date.</span></div>
      </div>
      <div class="field"><label for="lnNotes">Notes</label><textarea class="textarea" id="lnNotes" name="notes" rows="2" maxlength="300" placeholder="For example: two cracked trays already noted, or a reminder time.">${esc(linked?`Trays issued with order ${linked.public_code}.`:'')}</textarea></div>
      <div class="loan-period" style="margin-top:4px">${icon('calendar',20)}<div><strong>Due date is set from the ${loanPeriod()}-day loan period</strong><span>Change the due date if the nursery agreed something different.</span></div></div>
    </form>`,
    footer:loanModalFooter(`${icon('tray',14)} Save loan`,formId),
    size:'wide'
  });
}
export function saveLoan(form){
  if(!requireStaff()) return;
  const ok = validateFields(form,[
    {name:'customer_id',test:v=>!!v,message:'Choose the customer taking the trays.'},
    {name:'trays_issued',test:v=>Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=500,message:'Enter a whole number of trays between 1 and 500.'},
    {name:'deposit_amount',test:v=>Number(v)>=0&&Number(v)<=1000000,message:'Enter a deposit of zero or more.'},
    {name:'date_issued',test:v=>!!v,message:'Enter the issue date.'},
    {name:'due_date',test:v=>!!v&&v>=form.elements.date_issued.value,message:'The due date must be on or after the issue date.'}
  ]);
  if(!ok) return;
  const c = customer(form.elements.customer_id.value);
  if(!c){ formError(form,'That customer could not be found. Choose another customer.'); return; }
  const linkedOrderId = form.elements.order_id.value || null;
  if(linkedOrderId && !order(linkedOrderId)){ formError(form,'That order could not be found. Choose another order or leave it blank.'); return; }
  const loanId = loanCodeNext();
  const l = {id:uid('loan'),order_id:linkedOrderId,customer_id:c.id,trays_issued:Number(form.elements.trays_issued.value),date_issued:form.elements.date_issued.value,due_date:form.elements.due_date.value,date_returned:null,trays_damaged:0,trays_missing:0,deposit_amount:Number(form.elements.deposit_amount.value||0),notes:safeText(form.elements.notes.value,300)};
  // Keep a readable loan reference for the demo; production uses a sequence or ULID.
  l.loan_reference = loanId;
  db.tray_loans.unshift(l);
  if(Number(l.deposit_amount)>0){
    db.tray_deposit_events = db.tray_deposit_events||[];
    db.tray_deposit_events.push({id:uid('dep'),loan_id:l.id,customer_id:c.id,type:'received',amount:Number(l.deposit_amount),note:'Deposit received when trays were issued',actor:currentUser()?.full_name||'Staff',created_at:new Date().toISOString()});
  }
  audit('create','tray_loans',loanId,`${l.trays_issued} trays issued to ${c.name}${l.order_id?` · order ${order(l.order_id)?.public_code}`:' · no linked order'} · due ${l.due_date}`);
  saveDb(); closeModal(); toast(`${loanId}: ${l.trays_issued} trays logged for ${c.name}.`); render();
}
export function openReturnLoan(l){
  if(!isStaff()) return;
  const c = customer(l.customer_id);
  const formId = 'loanReturnForm';
  openModal({
    title:`Record trays from ${c?.name||'customer'}`,
    subtitle:`${l.id.replace('loan-','L-')} · ${l.trays_issued} trays issued · due ${dateLong(l.due_date)}`,
    body:`<form id="${formId}" data-form="return-loan" novalidate>
      <input type="hidden" name="loan_id" value="${esc(l.id)}"><input type="hidden" name="issued" value="${esc(l.trays_issued)}">
      <div class="form-error" role="alert"></div>
      <div class="detail-list" style="margin-bottom:14px"><div><span>Customer</span><b>${esc(c?.name||'—')}</b></div><div><span>Phone</span><b>${esc(c?formatPhone(c.phone):'—')}</b></div><div><span>Issued</span><b>${dateLong(l.date_issued)}</b></div><div><span>Deposit</span><b>${l.deposit_amount?money(l.deposit_amount):'No deposit'}</b></div><div class="detail-full"><span>Trays</span><b style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${loanStrip(l,'tray-lg')} ${l.trays_issued} issued</b></div></div>
      <div class="form-grid">
        <div class="field"><label for="retDate">Date returned</label><input class="input" type="date" id="retDate" name="date_returned" value="${todayISO()}" min="${l.date_issued}" max="${todayISO()}" data-return-date><span class="field-error">Choose a date between issue date and today.</span></div>
        <div class="field"><label for="retDamaged">Trays damaged</label><input class="input" type="number" id="retDamaged" name="trays_damaged" min="0" max="${l.trays_issued}" value="0" data-return-damaged><span class="field-error">Damaged trays cannot exceed the number issued.</span></div>
        <div class="field"><label for="retMissing">Trays missing</label><input class="input" type="number" id="retMissing" name="trays_missing" min="0" max="${l.trays_issued}" value="0" data-return-missing><span class="field-error">Missing trays cannot exceed the number issued.</span></div>
        <div class="field"><label for="retDeposit">Deposit retained (KES)</label><input class="input" type="number" id="retDeposit" name="deposit_retained" min="0" max="${l.deposit_amount||0}" value="0"><span class="field-error">You cannot retain more than the deposit recorded.</span><div class="hint">Recorded on the loan note, not a payment record.</div></div>
      </div>
      <div class="field"><label for="retNotes">Return notes</label><textarea class="textarea" id="retNotes" name="notes" rows="2" maxlength="300" placeholder="For example: one tray cracked at the corner; deposit partly retained." data-return-note></textarea></div>
      <div class="return-preview" id="returnPreview">${l.trays_issued} tray${l.trays_issued===1?'':'s'} back in good shape</div>
      <div class="loan-period" style="margin-top:12px">${icon('shield',20)}<div><strong>This closes the loan</strong><span>The damage is recorded honestly. The customer and linked order will show the final tray state.</span></div></div>
    </form>`,
    footer:loanModalFooter(`${icon('checkCircle',14)} Record return`,formId),
    size:'wide'
  });
  updateReturnPreview(document.getElementById(formId));
}
export function saveReturn(form){
  if(!requireStaff()) return;
  const l = loan(form.elements.loan_id.value);
  if(!l){ formError(form,'This loan could not be found. Close the dialog and try again.'); return; }
  if(l.date_returned){ formError(form,'This loan has already been recorded as returned.'); return; }
  const issued = Number(l.trays_issued);
  const damaged = Number(form.elements.trays_damaged.value||0);
  const missing = Number(form.elements.trays_missing.value||0);
  const deposit = Number(form.elements.deposit_retained?.value||0);
  const ok = validateFields(form,[
    {name:'date_returned',test:v=>!!v&&v>=l.date_issued&&v<=todayISO(),message:'Choose a return date between the issue date and today.'},
    {name:'trays_damaged',test:v=>Number.isInteger(Number(v))&&Number(v)>=0,message:'Enter a whole number of damaged trays.'},
    {name:'trays_missing',test:v=>Number.isInteger(Number(v))&&Number(v)>=0,message:'Enter a whole number of missing trays.'}
  ]);
  if(!ok) return;
  if(damaged+missing>issued){ fieldError(form.elements.trays_missing,`Damaged and missing cannot add up to more than ${issued}.`); formError(form,'The counts do not add up. Check damaged and missing trays.'); return; }
  if(deposit>Number(l.deposit_amount||0)){ fieldError(form.elements.deposit_retained,'You cannot retain more than the deposit on record.'); formError(form,'Check the retained deposit.'); return; }
  l.date_returned = form.elements.date_returned.value;
  l.trays_damaged = damaged;
  l.trays_missing = missing;
  const returnNote = safeText(form.elements.notes.value,300);
  if(returnNote) l.notes = safeText(`${l.notes||''} Return: ${returnNote}`,400);
  if(deposit) l.deposit_retained = deposit;
  if(deposit>0){
    db.tray_deposit_events = db.tray_deposit_events||[];
    db.tray_deposit_events.push({id:uid('dep'),loan_id:l.id,customer_id:l.customer_id,type:'retained',amount:Number(deposit),note:`Retained at return · ${damaged} damaged, ${missing} missing`,actor:currentUser()?.full_name||'Staff',created_at:new Date().toISOString()});
  }
  audit('return','tray_loans',l.loan_reference||l.id.replace('loan-','L-'),`${issued} trays returned · ${loanGood(l)} good · ${damaged} damaged · ${missing} missing${deposit?` · ${money(deposit)} deposit retained`:''}`);
  saveDb(); closeModal(); toast(`Return recorded for ${customer(l.customer_id)?.name||'customer'}. ${loanGood(l)} of ${issued} trays back in good shape.`); render();
}
export function openRefundDeposit(l){
  if(!isStaff()) return;
  const held=depositEventsFor(l.id).reduce((s,e)=>s+(e.type==='received'?e.amount:e.type==='retained'||e.type==='refunded'?-e.amount:0),0);
  const c=customer(l.customer_id); const formId='depositRefundForm';
  openModal({title:'Record a deposit refund',subtitle:`${c?.name||'Customer'} · ${money(held)} currently held`,body:`<form id="${formId}" data-form="refund-deposit" novalidate><input type="hidden" name="loan_id" value="${esc(l.id)}"><div class="form-error" role="alert"></div><div class="field"><label for="refAmount">Amount refunded (KES)</label><input class="input" id="refAmount" name="amount" type="number" min="1" max="${held}" step="1" value="${held}" required><span class="field-error">Enter an amount between 1 and the deposit held.</span></div><div class="field"><label for="refNote">Reason or reference</label><input class="input" id="refNote" name="note" maxlength="160" placeholder="e.g. Trays returned in good shape, cash refund" required><span class="field-error">Add a short note for the ledger.</span></div><div class="deposit-balance" style="border:1px solid var(--line);border-radius:7px;margin-top:8px"><span>Refund this amount</span><b>${money(held)} maximum</b></div></form>`,footer:`<button class="btn btn-outline" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit" form="${formId}">${icon('checkCircle',14)} Record refund</button>`});
}
export function saveDepositRefund(form){
  if(!requireStaff()) return;
  const actual=loan(form.elements.loan_id?.value||'');
  if(!actual){ formError(form,'The loan could not be found. Close this dialog and open the loan again.'); return; }
  const held=depositEventsFor(actual.id).reduce((s,e)=>s+(e.type==='received'?e.amount:e.type==='retained'||e.type==='refunded'?-e.amount:0),0);
  const ok=validateFields(form,[{name:'amount',test:v=>Number(v)>0&&Number(v)<=held,message:`Enter an amount between 1 and ${money(held)}.`},{name:'note',test:v=>v.length>=3,message:'Add a short note for the ledger.'}]);
  if(!ok) return;
  db.tray_deposit_events=db.tray_deposit_events||[];
  db.tray_deposit_events.push({id:uid('dep'),loan_id:actual.id,customer_id:actual.customer_id,type:'refunded',amount:Number(form.elements.amount.value),note:safeText(form.elements.note.value,160),actor:currentUser()?.full_name||'Staff',created_at:new Date().toISOString()});
  audit('refund','tray_deposit_events',actual.loan_reference||actual.id.replace('loan-','L-'),`${money(Number(form.elements.amount.value))} deposit refunded · ${form.elements.note.value}`);
  saveDb(); closeModal(); toast('Deposit refund recorded.'); render();
}
export function openLoanDetails(l){
  const c=customer(l.customer_id); const o=l.order_id?order(l.order_id):null; const st=loanStatus(l);
  openModal({
    title:`Loan ${l.loan_reference||l.id.replace('loan-','L-')}`,
    subtitle:`${c?.name||'Customer'} · ${st==='returned'?'Closed loan':st==='overdue'?'Overdue loan':'Open loan'}`,
    body:`<div class="detail-list"><div><span>Customer</span><b>${esc(c?.name||'—')}</b></div><div><span>Phone</span><b>${esc(c?formatPhone(c.phone):'—')}</b></div><div><span>Date issued</span><b>${dateLong(l.date_issued)}</b></div><div><span>Due back</span><b>${dateLong(l.due_date)}</b></div><div><span>Date returned</span><b>${l.date_returned?dateLong(l.date_returned):'Not returned'}</b></div><div><span>Linked order</span><b>${o?esc(o.public_code):'No linked order'}</b></div><div><span>Deposit</span><b>${l.deposit_amount?money(l.deposit_amount):'None recorded'}</b></div><div><span>Status</span><b>${statusBadge(st)}</b></div><div class="detail-full"><span>Trays</span><b style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${loanStrip(l,'tray-lg')} ${l.trays_issued} issued · ${loanGood(l)} good · ${Number(l.trays_damaged||0)} damaged · ${Number(l.trays_missing||0)} missing</b>${trayLegend()}</div><div class="detail-full"><span>Notes</span><div class="notes-read">${esc(l.notes||'No notes recorded.')}</div></div></div>
    <div class="modal-section">Deposit ledger</div>
    ${depositEventsFor(l.id).length?`<div class="deposit-ledger">${depositEventsFor(l.id).map(e=>`<div class="deposit-event"><span class="dep-tag ${e.type}">${titleCase(e.type)}</span><div><b>${money(e.amount)}</b><span>${esc(e.note)} · ${dateShort(e.created_at)} · ${esc(e.actor||'Staff')}</span></div></div>`).join('')}<div class="deposit-balance"><span>Deposit still held</span><b>${money(depositEventsFor(l.id).reduce((s,e)=>s+(e.type==='received'?e.amount:e.type==='retained'||e.type==='refunded'?-e.amount:0),0))}</b></div></div>`:`<p class="hint">No deposit was recorded on this loan. Add a deposit when you next log a loan, or record the agreement in notes.</p>`}
    ${depositEventsFor(l.id).reduce((s,e)=>s+(e.type==='received'?e.amount:e.type==='retained'||e.type==='refunded'?-e.amount:0),0)>0?`<button class="btn btn-outline btn-sm" type="button" data-action="refund-deposit" data-id="${esc(l.id)}">${icon('shield',12)} Record deposit refund</button>`:''}
    ${l.date_returned?'':`<div class="permission-note">${icon('info',15)}<span>This loan is still ${st}. Record the return when the trays reach the nursery. Damage and missing counts are validated against the ${l.trays_issued} trays issued.</span></div>`}`,
    footer:`<button class="btn btn-outline" type="button" data-action="print-loan" data-id="${esc(l.id)}">${icon('file',13)} Print loan slip</button><button class="btn btn-outline" type="button" data-action="close-modal">Close</button>${l.date_returned?'':`<button class="btn btn-primary" type="button" data-action="return-loan" data-id="${esc(l.id)}">${icon('checkCircle',14)} Record return</button>`}`,
    size:'wide'
  });
}
export function openLoanPeriod(){
  if(!isAdmin()){
    openModal({title:'Seedling tray loan period',subtitle:'Nursery setting',body:`<p style="font-size:13px;color:var(--ink-2);line-height:1.65">The standard loan period is <strong>${loanPeriod()} days</strong>. It is stored in nursery settings and used to suggest a due date for every new loan.</p><div class="permission-note" style="margin-top:13px">${icon('lock',15)}<span>Only the owner can change this setting. Ask Wanjiru if the loan period needs to change.</span></div>`,footer:`<button class="btn btn-primary" type="button" data-action="close-modal">Close</button>`});
    return;
  }
  openModal({title:'Change the tray loan period',subtitle:'This affects new loans. Existing due dates stay the same.',body:`<form id="loanPeriodForm" data-form="loan-period" novalidate><div class="form-error" role="alert"></div><div class="field"><label for="loanPeriodDays">Loan period in days</label><input class="input" id="loanPeriodDays" name="loan_period_days" type="number" min="1" max="90" step="1" value="${loanPeriod()}" required><span class="field-error">Enter a whole number between 1 and 90.</span><div class="hint">The default is 14 days. A shorter period means trays come back sooner; a longer period is easier for slow crops.</div></div><div class="loan-period">${icon('tray',20)}<div><strong>Currently ${loanPeriod()} days</strong><span>Due dates are suggested from this number when a loan is logged.</span></div></div></form>`,footer:loanModalFooter('Save loan period','loanPeriodForm'),size:''});
}
export function saveLoanPeriod(form){
  if(!isAdmin()){ formError(form,'Only the owner can change the loan period.'); return; }
  const ok = validateFields(form,[{name:'loan_period_days',test:v=>Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=90,message:'Enter a whole number between 1 and 90 days.'}]);
  if(!ok) return;
  const old=loanPeriod(); const val=Number(form.elements.loan_period_days.value);
  db.settings.loan_period_days=val; audit('update','settings','loan_period_days',`Tray loan period changed from ${old} to ${val} days`); saveDb(); closeModal(); toast(`Tray loan period updated to ${val} days.`); render();
}
export function exportLoansCsv(){
  const list = filteredLoans();
  const header = ['Loan reference','Customer','Phone','Linked order','Trays issued','Date issued','Due date','Date returned','Trays damaged','Trays missing','Deposit (KES)','Status','Notes'];
  const rows = list.map(l=>{
    const c=customer(l.customer_id); const o=l.order_id?order(l.order_id):null;
    return [l.loan_reference||l.id.replace('loan-','L-'),c?.name||'',c?formatPhone(c.phone):'',o?.public_code||'',l.trays_issued,l.date_issued,l.due_date,l.date_returned||'',l.trays_damaged||0,l.trays_missing||0,l.deposit_amount||0,loanStatus(l),l.notes||''];
  });
  const csv = [header,...rows].map(r=>r.map(value=>`"${String(value??'').replace(/"/g,'""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download=`growtech-tray-loans-${todayISO()}.csv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  toast(`${list.length} loan${list.length===1?'':'s'} exported as CSV.`,'info');
}
