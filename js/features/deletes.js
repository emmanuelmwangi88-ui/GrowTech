/* ============================================================
   js/features/deletes.js
   Destructive confirmation dialogs.
   ============================================================ */
import { esc, formatPhone, money, num, titleCase } from '../core/format.js';
import { icon } from '../core/icons.js';
import { customerLoans, customerOrders, orderCustomer, orderTotal, variety } from '../core/selectors.js';
import { isAdmin } from '../core/store.js';
import { openModal, toast } from '../core/ui.js';

/* ---- deletion confirmations ============================ */
export function confirmDeleteOrder(o){
  if(!isAdmin()){ toast('Only the owner can delete orders.','error'); return; }
  openModal({title:`Delete order ${o.public_code}?`,subtitle:'This cannot be undone.',body:`<div class="form-error" role="alert"></div><div class="permission-note">${icon('trash',15)}<span>Deleting removes the order and its items. If tray loans are linked, the order cannot be deleted, so the loan history stays intact. The deletion is written to the activity log.</span></div><p style="font-size:12.5px;color:var(--ink-2)">${esc(orderCustomer(o)?.name||'Customer')} · ${money(orderTotal(o))} · ${titleCase(o.status)}</p>`,footer:`<button class="btn btn-outline" type="button" data-action="close-modal">Keep order</button><button class="btn btn-danger" type="button" data-action="confirm-delete-order" data-id="${esc(o.id)}">${icon('trash',13)} Delete order</button>`,size:'narrow'});
}
export function confirmDeleteBatch(b){
  if(!isAdmin()){ toast('Only the owner can delete batches.','error'); return; }
  openModal({title:`Delete batch ${b.batch_code}?`,subtitle:'This cannot be undone.',body:`<div class="form-error" role="alert"></div><div class="permission-note">${icon('trash',15)}<span>Only an unused batch can be deleted. If orders reference it, the batch must stay so their variety history remains correct. Use “completed” or set available stock to zero instead.</span></div><p style="font-size:12.5px;color:var(--ink-2)">${esc(variety(b.variety_id)?.name||'')} · ${num(b.quantity_available)} available</p>`,footer:`<button class="btn btn-outline" type="button" data-action="close-modal">Keep batch</button><button class="btn btn-danger" type="button" data-action="confirm-delete-batch" data-id="${esc(b.id)}">${icon('trash',13)} Delete batch</button>`,size:'narrow'});
}
export function confirmDeleteCustomer(c){
  if(!isAdmin()){ toast('Only the owner can delete customers.','error'); return; }
  openModal({title:`Delete ${c.name}'s record?`,subtitle:'This cannot be undone.',body:`<div class="form-error" role="alert"></div><div class="permission-note">${icon('trash',15)}<span>A customer with orders or tray loans cannot be deleted. The record must stay so the nursery's history is complete. You can edit their details instead.</span></div><p style="font-size:12.5px;color:var(--ink-2)">${esc(formatPhone(c.phone))} · ${esc(c.location)} · ${customerOrders(c.id).length} orders · ${customerLoans(c.id).length} loans</p>`,footer:`<button class="btn btn-outline" type="button" data-action="close-modal">Keep customer</button><button class="btn btn-danger" type="button" data-action="confirm-delete-customer" data-id="${esc(c.id)}">${icon('trash',13)} Delete record</button>`,size:'narrow'});
}
