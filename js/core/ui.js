/* ============================================================
   js/core/ui.js
   View state, hash router helpers, modal + toast controller and form error helpers.
   ============================================================ */
import { render } from '../app/router.js';
import { esc, uid } from './format.js';
import { icon } from './icons.js';

/* ---- view state + modal + toast ============================ */
export const view = {
  mobileMenu:false,
  staffMenu:false,
  catalogueCategory:'All',
  catalogueSearch:'',
  orderCart:{},
  orderSuccess:null,
  track:null,
  trackError:'',
  loginError:'',
  authBusy:false,
  ordersTab:'all',
  ordersSearch:'',
  loansTab:'all',
  loansSearch:'',
  customersSearch:'',
  batchesSearch:'',
  activitySearch:'',
  deliveryFilter:'upcoming',
  modal:null,
  modalReturnFocus:null,
  modalError:'',
  toasts:[]
};
export const root = document.getElementById('app');
export const modalRoot = document.getElementById('modalRoot');
export const toastRoot = document.getElementById('toastRoot');
export let toastTimer = null;

export function toast(message,type='success'){
  const id=uid('toast');
  view.toasts.push({id,message,type});
  renderToasts();
  setTimeout(()=>{ view.toasts = view.toasts.filter(t=>t.id!==id); renderToasts(); }, 4800);
}
export function renderToasts(){
  toastRoot.innerHTML = view.toasts.map(t=>`<div class="toast ${esc(t.type)}" role="status"><span class="toast-icon">${icon(t.type==='error'?'alertCircle':t.type==='info'?'info':'checkCircle',17)}</span><div><b>${t.type==='error'?'Something went wrong':t.type==='info'?'Heads up':'Done'}</b>${esc(t.message)}</div><button class="toast-close" type="button" aria-label="Dismiss message" data-action="close-toast" data-toast-id="${esc(t.id)}">${icon('close',14)}</button></div>`).join('');
}
export function openModal({title,subtitle='',body='',footer='',size='',returnFocus=true}){
  if(returnFocus && !view.modal) view.modalReturnFocus = document.activeElement;
  view.modal = {title,subtitle,body,footer,size};
  view.modalError = '';
  document.body.classList.add('modal-open');
  renderModal();
}
export function closeModal(){
  view.modal = null;
  modalRoot.innerHTML = '';
  document.body.classList.remove('modal-open');
  if(view.modalReturnFocus && document.contains(view.modalReturnFocus)) view.modalReturnFocus.focus();
  view.modalReturnFocus = null;
}
export function renderModal(){
  if(!view.modal){ modalRoot.innerHTML = ''; return; }
  const m = view.modal;
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="modal-backdrop"><div class="modal ${esc(m.size)}" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <div class="modal-head"><div class="modal-title"><h2 id="modalTitle">${esc(m.title)}</h2>${m.subtitle?`<p>${esc(m.subtitle)}</p>`:''}</div><button class="modal-close" type="button" aria-label="Close dialog" data-action="close-modal">${icon('close',16)}</button></div>
    <div class="modal-body">${m.body}</div>
    ${m.footer?`<div class="modal-foot">${m.footer}</div>`:''}
  </div></div>`;
  modalRoot.querySelector('.modal')?.addEventListener('keydown', trapFocus);
  const focusTarget = modalRoot.querySelector('[data-autofocus], input:not([type="hidden"]), select, textarea, button.btn-primary');
  if(focusTarget) setTimeout(()=>focusTarget.focus(),60);
}
export function trapFocus(e){
  if(e.key!=='Tab') return;
  const focusables = Array.from(modalRoot.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(el=>el.offsetParent!==null);
  if(!focusables.length) return;
  const first = focusables[0], last = focusables[focusables.length-1];
  if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
  else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
}
export function fieldError(input,message){
  const wrap = input.closest('.field');
  if(!wrap) return;
  wrap.classList.add('invalid');
  const err = wrap.querySelector('.field-error');
  if(err) err.textContent = message;
  input.setAttribute('aria-invalid','true');
}
export function formError(container,message){
  const el = container.querySelector('.form-error');
  if(!el) return;
  el.innerHTML = `${icon('alertCircle',15)}<span>${esc(message)}</span>`;
  el.classList.add('show');
}
export function clearFormErrors(form){
  form.querySelectorAll('.field.invalid').forEach(f=>f.classList.remove('invalid'));
  form.querySelectorAll('[aria-invalid]').forEach(f=>f.removeAttribute('aria-invalid'));
  const err = form.querySelector('.form-error');
  if(err){ err.classList.remove('show'); err.innerHTML=''; }
}
export function navigate(hash){ if(location.hash===hash){ render(); } else { location.hash = hash; } }
export function scrollTop(){ window.scrollTo({top:0,behavior:'auto'}); }
export function parseRoute(){
  // Query strings carry prefill values (e.g. ?v=var-tomato) and must not become part of the path.
  const hash = location.hash||'#/';
  const [rawPath, rawQuery=''] = hash.replace(/^#/,'').split('?');
  let query = {};
  try{ query = Object.fromEntries(new URLSearchParams(rawQuery)); }catch(err){ query = {}; }
  const raw = rawPath.replace(/^\/?/,'');
  const parts = raw.split('/').filter(Boolean);
  if(!parts.length) return {page:'home',params:[],query};
  if(parts[0]==='staff') return {page:parts[1]?('staff-'+parts[1]):'staff-login',params:parts.slice(2),query};
  return {page:parts[0],params:parts.slice(1),query};
}

/* __MODULE_STORE_END__ */
