/* ============================================================
   js/features/batch-forms.js
   Batch create + edit form.
   ============================================================ */
import { render } from '../app/router.js';
import { BATCH_STATUSES } from '../core/constants.js';
import { addDays, dateShort, esc, num, safeText, titleCase, todayISO, uid } from '../core/format.js';
import { icon } from '../core/icons.js';
import { activeVarieties, variety } from '../core/selectors.js';
import { audit, db, isAdmin, isStaff, saveDb } from '../core/store.js';
import { closeModal, openModal, toast } from '../core/ui.js';
import { requireStaff } from './events.js';
import { validateFields } from './forms.js';
import { loanModalFooter } from './loan-forms.js';

/* ---- batch forms ============================ */
export function batchCodeNext(){
  const max=db.batches.reduce((m,b)=>{const n=parseInt(String(b.batch_code).replace(/\D/g,''),10);return Number.isFinite(n)&&n>m?n:m;},1047);
  return `B-${max+1}`;
}
export function openBatchForm(b){
  if(!isStaff()) return;
  const isNew=!b; const formId='batchForm';
  const val={variety_id:b?.variety_id||activeVarieties()[0]?.id||'',batch_code:b?.batch_code||batchCodeNext(),date_sown:b?.date_sown||todayISO(),expected_ready_date:b?.expected_ready_date||addDays(todayISO(),21),quantity_sown:b?.quantity_sown??1000,quantity_available:b?.quantity_available??1000,status:b?.status||'growing'};
  openModal({
    title:isNew?'Add a sowing batch':'Adjust batch '+val.batch_code,
    subtitle:isNew?'Record what was sown and what should be ready.':variety(val.variety_id)?.name,
    body:`<form id="${formId}" data-form="batch" novalidate><input type="hidden" name="batch_id" value="${esc(b?.id||'')}"><div class="form-error" role="alert"></div>
    <div class="form-grid"><div class="field"><label for="bVariety">Variety <span class="req">*</span></label><select class="select" id="bVariety" name="variety_id" required>${activeVarieties().map(v=>`<option value="${esc(v.id)}" ${val.variety_id===v.id?'selected':''}>${esc(v.name)}</option>`).join('')}</select><span class="field-error">Choose a variety.</span></div><div class="field"><label for="bCode">Batch code <span class="req">*</span></label><input class="input" id="bCode" name="batch_code" maxlength="20" value="${esc(val.batch_code)}" required><span class="field-error">Enter a unique batch code.</span></div><div class="field"><label for="bSownDate">Date sown</label><input class="input" type="date" id="bSownDate" name="date_sown" value="${esc(val.date_sown)}" required><span class="field-error">Choose the sowing date.</span></div><div class="field"><label for="bReadyDate">Expected ready date</label><input class="input" type="date" id="bReadyDate" name="expected_ready_date" value="${esc(val.expected_ready_date)}" required><span class="field-error">The ready date must be on or after sowing.</span></div><div class="field"><label for="bSown">Quantity sown</label><input class="input" type="number" id="bSown" name="quantity_sown" min="1" step="1" value="${esc(val.quantity_sown)}" required><span class="field-error">Enter seedlings sown.</span></div><div class="field"><label for="bAvailable">Quantity available</label><input class="input" type="number" id="bAvailable" name="quantity_available" min="0" step="1" value="${esc(val.quantity_available)}" required><span class="field-error">Available cannot exceed what was sown.</span></div><div class="field"><label for="bStatus">Batch status</label><select class="select" id="bStatus" name="status">${BATCH_STATUSES.map(s=>`<option value="${esc(s)}" ${val.status===s?'selected':''}>${titleCase(s)}</option>`).join('')}</select></div></div>
    <div class="loan-period">${icon('sprout',20)}<div><strong>Available stock is public</strong><span>The catalogue adds available seedlings across non-completed batches. Adjust this number as seedlings are sold or lost.</span></div></div>
    ${!isNew&&isAdmin()?`<p style="margin-top:13px"><button type="button" class="btn btn-danger btn-sm" data-action="delete-batch" data-id="${esc(b.id)}">${icon('trash',12)} Delete this batch</button></p>`:''}
    </form>`,
    footer:loanModalFooter(isNew?'Add sowing batch':'Save changes',formId),
    size:'wide'
  });
}
export function saveBatch(form){
  if(!requireStaff()) return;
  const id=form.elements.batch_id.value;
  const existing=id?db.batches.find(b=>b.id===id):null;
  const ok=validateFields(form,[
    {name:'variety_id',test:v=>!!v,message:'Choose a variety.'},
    {name:'batch_code',test:v=>v.length>=2&&!(db.batches.some(b=>b.batch_code.toLowerCase()===v.toLowerCase()&&b.id!==id)),message:'Enter a unique batch code.'},
    {name:'date_sown',test:v=>!!v,message:'Choose the sowing date.'},
    {name:'expected_ready_date',test:v=>!!v&&v>=form.elements.date_sown.value,message:'Ready date must be on or after sowing.'},
    {name:'quantity_sown',test:v=>Number.isInteger(Number(v))&&Number(v)>0,message:'Enter a whole number greater than zero.'},
    {name:'quantity_available',test:v=>Number.isInteger(Number(v))&&Number(v)>=0&&Number(v)<=Number(form.elements.quantity_sown.value),message:'Available cannot exceed sown, and cannot be negative.'},
    {name:'status',test:v=>BATCH_STATUSES.includes(v),message:'Choose a valid status.'}
  ]);
  if(!ok) return;
  const payload={variety_id:form.elements.variety_id.value,batch_code:safeText(form.elements.batch_code.value,20).toUpperCase(),date_sown:form.elements.date_sown.value,expected_ready_date:form.elements.expected_ready_date.value,quantity_sown:Number(form.elements.quantity_sown.value),quantity_available:Number(form.elements.quantity_available.value),status:form.elements.status.value};
  if(existing){
    Object.assign(existing,payload); saveDb(); audit('update','batches',payload.batch_code,`Batch updated · ${num(payload.quantity_available)} available · status ${payload.status}`); toast(`${payload.batch_code} saved.`); render();
  } else {
    const newBatch={id:uid('bat'),...payload}; db.batches.unshift(newBatch); saveDb(); audit('create','batches',payload.batch_code,`${num(payload.quantity_sown)} seedlings sown · ready ${dateShort(payload.expected_ready_date)}`); toast(`${payload.batch_code} added.`); render();
  }
  closeModal();
}
