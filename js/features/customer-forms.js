/* ============================================================
   js/features/customer-forms.js
   Customer create form and history modal.
   ============================================================ */
import { render } from '../app/router.js';
import { LOCATIONS } from '../core/constants.js';
import { dateLong, dateShort, esc, formatPhone, isValidPhone, money, normalisePhone, safeText, uid } from '../core/format.js';
import { icon } from '../core/icons.js';
import { customer, customerLoans, customerOrders, loanStatus, statusBadge, trayLegend, trayStrip } from '../core/selectors.js';
import { audit, db, depositHeldForCustomer, isAdmin, isStaff, openCustomerRequests, saveDb } from '../core/store.js';
import { closeModal, openModal, toast } from '../core/ui.js';
import { requireStaff } from './events.js';
import { validateFields } from './forms.js';
import { loanModalFooter } from './loan-forms.js';
import { customerOpenTrays } from '../staff/customers.js';

/* ---- customer forms ============================ */
export function openCustomerForm(c){
  if(!isStaff()) return;
  const isNew=!c; const formId='customerForm';
  openModal({
    title:isNew?'Add a customer':'Edit customer',
    subtitle:isNew?'A customer can be added before their first order.':c.name,
    body:`<form id="${formId}" data-form="customer" novalidate><input type="hidden" name="customer_id" value="${esc(c?.id||'')}"><div class="form-error" role="alert"></div><div class="form-grid"><div class="field"><label for="cName">Full name <span class="req">*</span></label><input class="input" id="cName" name="name" maxlength="80" value="${esc(c?.name||'')}" autocomplete="name" required><span class="field-error">Enter at least two characters.</span></div><div class="field"><label for="cPhone">Phone number <span class="req">*</span></label><input class="input" id="cPhone" name="phone" type="tel" inputmode="tel" maxlength="16" value="${esc(c?.phone||'')}" required><span class="field-error">Enter a Kenyan mobile number.</span><div class="hint">Must be unique — this is how orders are matched.</div></div><div class="field"><label for="cLocation">Location <span class="req">*</span></label><select class="select" id="cLocation" name="location" required><option value="">Choose a location</option>${LOCATIONS.map(l=>`<option value="${esc(l)}" ${c?.location===l?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="field-error">Choose a location.</span></div></div><div class="field"><label for="cNotes">Notes</label><textarea class="textarea" id="cNotes" name="notes" rows="3" maxlength="500" placeholder="Delivery preferences, directions, or anything the team should know.">${esc(c?.notes||'')}</textarea></div>${!isNew&&isAdmin()?`<p><button type="button" class="btn btn-danger btn-sm" data-action="delete-customer" data-id="${esc(c.id)}">${icon('trash',12)} Delete customer record</button></p><p class="hint">A record with orders or loans cannot be deleted, so the history stays complete.</p>`:''}</form>`,
    footer:loanModalFooter(isNew?'Add customer':'Save changes',formId)
  });
}
export function saveCustomer(form){
  if(!requireStaff()) return;
  const id=form.elements.customer_id.value; const editing=id?customer(id):null;
  const rules=[
    {name:'name',test:v=>v.length>=2,message:'Enter the customer’s full name.'},
    {name:'phone',test:v=>isValidPhone(v),message:'Use a Kenyan mobile number, e.g. 0712 345 678.'},
    {name:'location',test:v=>!!v,message:'Choose a location.'}
  ];
  const phone=normalisePhone(form.elements.phone.value);
  if(db.customers.some(c=>normalisePhone(c.phone)===phone&&c.id!==id)) rules.push({name:'phone',test:()=>false,message:'That phone number belongs to another customer. Open their record instead.'});
  if(!validateFields(form,rules)) return;
  const payload={name:safeText(form.elements.name.value,80),phone,location:form.elements.location.value,notes:safeText(form.elements.notes.value,500)};
  if(editing){ Object.assign(editing,payload); audit('update','customers',editing.name,`Customer details updated · ${formatPhone(phone)}`); toast(`${editing.name} saved.`); }
  else { const newC={id:uid('cus'),...payload,created_at:new Date().toISOString()}; db.customers.push(newC); audit('create','customers',newC.name,`Added customer ${newC.name} · ${newC.location}`); toast(`${newC.name} added.`); }
  saveDb(); closeModal(); render();
}
export function openCustomerHistory(c){
  const orders=customerOrders(c.id); const loans=customerLoans(c.id); const trays=customerOpenTrays(c);
  openModal({
    title:c.name,
    subtitle:`${formatPhone(c.phone)} · ${c.location}`,
    body:`<div class="detail-list"><div><span>Customer since</span><b>${dateLong(c.created_at)}</b></div><div><span>Trays currently out</span><b>${trays?`${trays} trays`:'None'}</b></div><div><span>Customer account</span><b>${c.email?`${esc(c.email)} <span class="customer-account-flag">Account</span>`:'No account yet'}</b></div><div><span>Follow-up</span><b>${c.whatsapp_updates||c.sms_updates?`${c.whatsapp_updates?'WhatsApp':''}${c.whatsapp_updates&&c.sms_updates?' + ':''}${c.sms_updates?'SMS':''}`:'Not set'}</b></div><div><span>Deposit held</span><b>${money(depositHeldForCustomer(c.id))}</b></div><div><span>Open requests</span><b>${openCustomerRequests().filter(r=>r.customer_id===c.id).length}</b></div><div class="detail-full"><span>Notes</span><div class="notes-read">${esc(c.notes||'No notes recorded.')}</div></div></div>
    <div class="modal-section">Tray position</div>${trays?`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${trayStrip(Array(Math.min(trays,12)).fill('out'),'tray-lg','Trays currently with this customer')}<span style="font-size:11.5px;color:var(--muted)">${trays} out with ${esc(c.name.split(' ')[0])}</span></div>${trayLegend()}`:'<p style="font-size:11.5px;color:var(--muted)">No trays are currently with this customer.</p>'}
    <div class="history-grid"><div class="history-card"><h4>Orders (${orders.length})</h4>${orders.length?orders.slice(0,5).map(o=>`<div class="history-item"><span><a href="#" data-action="open-order" data-id="${esc(o.id)}">${esc(o.public_code)}</a> · ${dateShort(o.created_at)}</span><span>${statusBadge(o.status)}</span></div>`).join(''):`<p class="history-empty">No orders yet. Create one from the Orders page.</p>`}</div>
    <div class="history-card"><h4>Tray loans (${loans.length})</h4>${loans.length?loans.slice(0,5).map(l=>`<div class="history-item"><span>${esc(l.loan_reference||l.id.replace('loan-','L-'))} · ${dateShort(l.date_issued)}</span><span>${statusBadge(loanStatus(l))}</span></div>`).join(''):`<p class="history-empty">No tray loans recorded. Log one if trays leave the nursery with this customer.</p>`}</div></div>`,
    footer:`<button class="btn btn-outline" type="button" data-action="edit-customer" data-id="${esc(c.id)}">${icon('edit',13)} Edit details</button><button class="btn btn-primary" type="button" data-action="close-modal">Close</button>`,
    size:'wide'
  });
}
