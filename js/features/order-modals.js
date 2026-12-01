/* ============================================================
   js/features/order-modals.js
   Order status / detail modal.
   ============================================================ */
import { DELIVERY_LOCATIONS, ORDER_STATUSES } from '../core/constants.js';
import { addDays, dateLong, dateShort, dateTime, esc, formatPhone, money, num, titleCase, todayISO } from '../core/format.js';
import { icon } from '../core/icons.js';
import { activeVarieties, loanDays, loanStatus, loanStrip, orderCustomer, orderItems, orderLoans, orderTotal, statusBadge, user, variety, varietyAvailability } from '../core/selectors.js';
import { db, isAdmin, isStaff, orderEvents, requestForOrder } from '../core/store.js';
import { openModal } from '../core/ui.js';
import { loanModalFooter } from './loan-forms.js';

/* ---- order modal ============================ */
export function orderModalItems(o){
  const items=orderItems(o.id);
  return `<div class="table-wrap"><table class="data-table" style="min-width:420px"><caption class="sr-only">Items on order ${esc(o.public_code)}</caption><thead><tr><th>Variety</th><th>Batch</th><th class="num">Trays</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead><tbody>${items.map(i=>{const v=variety(i.variety_id);const b=db.batches.find(x=>x.id===i.batch_id);const trays=Number(i.quantity_trays??i.quantity/100);return `<tr><td><span class="cell-main">${esc(v?.short_name||'Unknown')}</span><span class="cell-sub">${num(i.quantity)} seedlings</span></td><td>${esc(b?.batch_code||'—')}</td><td class="num">${trays}</td><td class="num">${money(i.unit_price)}</td><td class="num">${money(trays*i.unit_price)}</td></tr>`;}).join('')}<tr><td colspan="4" style="text-align:right;font-weight:600">Order total</td><td class="num" style="font-weight:700">${money(orderTotal(o))}</td></tr></tbody></table></div>`;
}
export function openOrderModal(o){
  if(!isStaff()) return;
  const isNew = !o;
  const c = isNew?null:orderCustomer(o);
  const loans = isNew?[]:orderLoans(o.id);
  const formId = isNew?'orderNewForm':'orderEditForm';
  const existingCustomerOptions = db.customers.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(cu=>`<option value="${esc(cu.id)}" ${c?.id===cu.id?'selected':''}>${esc(cu.name)} · ${esc(formatPhone(cu.phone))}</option>`).join('');
  const formBody = isNew ? `<div class="modal-section">Customer</div>
    <div class="field"><label for="ordCustomer">Existing customer <span class="req">*</span></label><select class="select" id="ordCustomer" name="customer_id" data-customer-select required><option value="">Choose a customer</option>${existingCustomerOptions}<option value="__new">+ Add a new customer</option></select><span class="field-error">Choose an existing customer or add a new one.</span></div>
    <div class="is-hidden" id="newCustomerFields"><div class="form-grid"><div class="field"><label for="ordNewName">New customer name</label><input class="input" id="ordNewName" name="new_name" placeholder="e.g. Grace Wambui"><span class="field-error">Enter the customer’s full name.</span></div><div class="field"><label for="ordNewPhone">New customer phone</label><input class="input" id="ordNewPhone" name="new_phone" type="tel" inputmode="tel" placeholder="07XX XXX XXX"><span class="field-error">Use a Kenyan mobile number, e.g. 0712 345 678.</span></div></div></div>
    <div class="modal-section">Seedlings</div>
    <div class="order-lines">${activeVarieties().map(v=>{const a=varietyAvailability(v);return `<label class="order-line" for="pick_${esc(v.id)}"><input type="checkbox" id="pick_${esc(v.id)}" name="pick_${esc(v.id)}" style="width:17px;height:17px;accent-color:var(--green);flex:none"><img src="${esc(v.photo_url)}" alt="" width="46" height="38" loading="lazy"><span class="ol-main"><b>${esc(v.short_name)}</b><span>${money(v.price_per_tray)} / tray · ${num(a.qty)} ready</span></span><input class="input" type="number" name="qty_${esc(v.id)}" value="1" min="0" max="99" aria-label="Trays of ${esc(v.short_name)}" style="width:64px;min-height:36px;padding:6px 7px;text-align:center"></label>`;}).join('')}</div>
    <p class="mini-note">${icon('info',13)} Tick a variety and set how many trays. One tray is 100 seedlings.</p>
    <div class="modal-section">Delivery &amp; payment</div>
    <div class="form-grid"><div class="field"><label for="ordLocation">Delivery location <span class="req">*</span></label><select class="select" id="ordLocation" name="delivery_location" required><option value="">Choose location</option>${DELIVERY_LOCATIONS.map(l=>`<option value="${esc(l)}">${esc(l)}</option>`).join('')}</select><span class="field-error">Choose where the seedlings are going.</span></div><div class="field"><label for="ordDate">Delivery date <span class="req">*</span></label><input class="input" type="date" id="ordDate" name="delivery_date" value="${addDays(todayISO(),2)}" required><span class="field-error">Choose a delivery date.</span></div><div class="field"><label for="ordPayment">Payment status</label><select class="select" id="ordPayment" name="payment_status"><option value="unpaid">Unpaid</option><option value="deposit">Deposit paid</option><option value="paid">Paid</option></select></div><div class="field"><label for="ordNotes">Notes</label><input class="input" id="ordNotes" name="notes" maxlength="300" placeholder="Optional delivery note"></div></div>`
  : `<div class="detail-list"><div><span>Customer</span><b>${esc(c?.name||'—')}${c?.email?'<span class="customer-account-flag">Account</span>':''}</b></div><div><span>Phone</span><b>${esc(c?formatPhone(c.phone):'—')}</b></div><div><span>Placed</span><b>${dateLong(o.created_at)}</b></div><div><span>Placed by</span><b>${esc(user(o.created_by)?.full_name||(o.source==='customer account'?'Customer account':'Public order form'))}</b></div><div><span>Customer email</span><b>${esc(c?.email||'No account email')}</b></div><div><span>Follow-up</span><b>${c?.whatsapp_updates||c?.sms_updates?`${c?.whatsapp_updates?'WhatsApp':''}${c?.whatsapp_updates&&c?.sms_updates?' + ':''}${c?.sms_updates?'SMS':''}`:'Not set'}</b></div><div class="detail-full"><span>Notes</span><div class="notes-read">${esc(o.notes||'No notes recorded.')}</div></div></div>
    <div class="modal-section">Activity timeline</div>
    ${orderEvents(o.id).length?`<ol class="staff-timeline">${orderEvents(o.id).map(e=>`<li><span class="ot-dot"></span><div><b>${esc(titleCase(e.status))}</b><span>${esc(e.note)}</span><small>${dateTime(e.created_at)} · ${esc(e.actor)}</small></div></li>`).join('')}</ol>`:'<p class="hint">No activity recorded yet.</p>'}
    ${requestForOrder(o.id).length?`<div class="request-chip ${requestForOrder(o.id)[0].status}">${icon('bell',11)} ${esc(requestForOrder(o.id)[0].type)} · ${requestForOrder(o.id)[0].status==='open'?'Open request':'Resolved'}</div>`:''}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px"><button class="btn btn-outline btn-sm" type="button" data-action="print-order" data-id="${esc(o.id)}">${icon('file',12)} Print order slip</button></div>
    <div class="modal-section">Items &amp; linked record</div>${orderModalItems(o)}
    <div class="modal-section">Trays on this order</div>
    ${loans.length?loans.map(l=>`<div class="mini-row"><div class="mr-main"><b>${esc((l.loan_reference||l.id.replace('loan-','L-')))}</b><span>Due ${dateLong(l.due_date)}${l.date_returned?` · returned ${dateShort(l.date_returned)}`:` · ${loanDays(l)?`${loanDays(l)} days overdue`:'still out'}`}</span></div><div>${loanStrip(l)}</div><div style="margin-left:6px">${statusBadge(loanStatus(l))}</div></div>`).join(''):`<p style="font-size:11.5px;color:var(--muted);line-height:1.55">No seedling trays are linked to this order. If the customer took trays, log a loan and link it to this order.</p>`}
    <button class="btn btn-outline btn-sm" type="button" data-action="new-loan" data-order="${esc(o.id)}" style="margin-top:9px">${icon('tray',13)} Log a tray loan for this order</button>
    <div class="modal-section">Edit the order</div>
    <form id="${formId}" data-form="save-order" novalidate>
      <input type="hidden" name="order_id" value="${esc(o.id)}">
      <div class="form-error" role="alert"></div>
      <div class="form-grid"><div class="field"><label for="editStatus">Status</label><select class="select" id="editStatus" name="status">${ORDER_STATUSES.map(s=>`<option value="${esc(s)}" ${o.status===s?'selected':''}>${titleCase(s)}</option>`).join('')}</select><span class="field-error">Choose a status.</span></div><div class="field"><label for="editPayment">Payment status</label><select class="select" id="editPayment" name="payment_status">${['unpaid','deposit','paid'].map(s=>`<option value="${esc(s)}" ${o.payment_status===s?'selected':''}>${esc(s==='deposit'?'Deposit paid':titleCase(s))}</option>`).join('')}</select><span class="field-error">Choose a payment status.</span></div><div class="field"><label for="editLocation">Delivery location</label><select class="select" id="editLocation" name="delivery_location" required>${DELIVERY_LOCATIONS.map(l=>`<option value="${esc(l)}" ${o.delivery_location===l?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="field-error">Choose a location.</span></div><div class="field"><label for="editDate">Delivery date</label><input class="input" type="date" id="editDate" name="delivery_date" value="${esc(o.delivery_date)}" required><span class="field-error">Choose a delivery date.</span></div></div>
      <div class="field"><label for="editNotes">Notes</label><textarea class="textarea" id="editNotes" name="notes" rows="2" maxlength="400">${esc(o.notes||'')}</textarea></div>
      <div class="hint">${icon('info',12)} Changing status is logged. Marking a delivery as “Delivered” removes it from the delivery board.</div>
    </form>`;
  openModal({
    title:isNew?'Create an order':`Order ${o.public_code}`,
    subtitle:isNew?'Record a phone or walk-in order. The public form creates these automatically.':`${c?.name||'Customer'} · ${dateLong(o.created_at)}`,
    body:isNew?`<form id="${formId}" data-form="new-order" novalidate><div class="form-error" role="alert"></div>${formBody}</form>`:formBody,
    footer:isNew?loanModalFooter(`${icon('receipt',14)} Create order`,formId):`${isAdmin()?`<button class="btn btn-danger foot-left" type="button" data-action="delete-order" data-id="${esc(o.id)}">${icon('trash',13)} Delete</button>`:''}<button class="btn btn-outline" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit" form="${formId}">${icon('check',14)} Save changes</button>`,
    size:'wide'
  });
}
export function confirmMarkDelivered(o){
  if(!isStaff()) return;
  openModal({title:`Mark ${o.public_code} as delivered?`,subtitle:`${orderCustomer(o)?.name||'Customer'} · ${o.delivery_location}`,body:`<p style="font-size:13px;color:var(--ink-2);line-height:1.65">This changes the order status to <strong>delivered</strong> and removes it from today's delivery list. Tray loans linked to the order stay open until the trays are returned.</p>${o.payment_status!=='paid'?`<div class="permission-note">${icon('alert',15)}<span>Payment is recorded as <strong>${esc(o.payment_status==='deposit'?'deposit paid':'unpaid')}</strong>. Confirm payment with the customer before closing the delivery.</span></div>`:`<div class="permission-note">${icon('checkCircle',15)}<span>Payment is recorded as paid.</span></div>`}<div class="detail-list"><div><span>Order total</span><b>${money(orderTotal(o))}</b></div><div><span>Delivery</span><b>${dateLong(o.delivery_date)}</b></div></div>`,footer:`<button class="btn btn-outline" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="button" data-action="confirm-delivered" data-id="${esc(o.id)}">${icon('checkCircle',14)} Yes, mark delivered</button>`,size:''});
}
