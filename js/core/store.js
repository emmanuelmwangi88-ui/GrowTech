/* ============================================================
   js/core/store.js
   The data store: reads/writes the prototype database, staff + customer sessions, audit log.
   ============================================================ */
import { render } from '../app/router.js';
import { CUSTOMER_SESSION_KEY, SESSION_KEY, STORAGE_KEY } from './constants.js';
import { dateLong, dateTime, esc, formatPhone, money, safeText, uid } from './format.js';
import { icon } from './icons.js';
import { customer, customerLoans, customerOrders, loanStatus, order, orderTotal, user } from './selectors.js';
import { storageGet, storageRemove, storageSet } from './storage.js';
import { applyTheme } from './theme.js';
import { closeModal, formError, navigate, openModal, toast, view } from './ui.js';
import { buildSeedData } from '../data/seed.js';
import {
  cloud, isCloud, initCloud, hydrate, persist, takeSnapshot,
  staffSignIn as cloudStaffSignIn, customerSignIn as cloudCustomerSignIn,
  signOut as cloudSignOut, resetDemoData as cloudReset,
} from './cloud.js';
import { requireStaff } from '../features/events.js';
import { validateFields } from '../features/forms.js';

/* ---- store + session ============================ */
export let db = loadData();

/* With Supabase configured the browser starts from an empty working set and
   hydrates from Postgres (see refreshData). Without it, the demo seed loads. */
export function buildEmptyData(){
  return {
    version: 5,
    settings: {
      loan_period_days: 14, low_stock_threshold: 600,
      tray_deposit_per_tray: 100, tray_replacement_fee: 450,
      nursery_name: 'Growtech Nurseries', nursery_phone: '+254 700 123 456',
      nursery_whatsapp: '254700123456', nursery_email: '',
    },
    varieties: [], batches: [], customers: [], orders: [], order_items: [],
    tray_loans: [], users: [], audit_log: [], order_events: [],
    customer_requests: [], tray_deposit_events: [], payments: [], stock: [],
  };
}
export let session = loadSession();
export let customerSession = loadCustomerSession();
export function loadData(){
  if (cloud.configured) return buildEmptyData();   // hydrated from Supabase at boot
  try{
    const raw = storageGet(STORAGE_KEY);
    if(!raw) return buildSeedData();
    const parsed = JSON.parse(raw);
    const requiredTables = ['varieties','batches','customers','orders','order_items','tray_loans','users','audit_log','order_events','customer_requests','tray_deposit_events'];
    const complete = parsed && parsed.version===5 && parsed.settings && requiredTables.every(key=>Array.isArray(parsed[key]));
    if(!complete){
      storageRemove(STORAGE_KEY);
      return buildSeedData();
    }
    return parsed;
  }catch(err){
    console.warn('Could not read prototype data; starting from seed.', err);
    return buildSeedData();
  }
}
export function saveDb(){
  if (isCloud()) {
    // Everything already mutated `db` in memory; push the difference to Postgres.
    persist(db).catch(err=>{
      console.warn('Save failed:', err);
      toast('That change could not be saved to the server. Reloading the latest data.','error');
      refreshData();
    });
    return;
  }
  try{
    storageSet(STORAGE_KEY, JSON.stringify(db));
  }catch(err){
    toast('Changes could not be saved. Browser storage may be full.','error');
  }
}

/**
 * Re-read everything the signed-in role is allowed to see and redraw.
 * Used at boot, after signing in or out, and to recover from a failed write.
 */
/**
 * Mirror a restored Supabase session into the store's own session objects, so a
 * page reload keeps a signed-in staff member or customer signed in.
 */
export function syncSessionFromCloud(){
  if (!cloud.configured) return;
  if (cloud.role === 'staff' || cloud.role === 'admin') {
    session = { userId: cloud.profile.id, role: cloud.profile.role };
    customerSession = null;
  } else if (cloud.role === 'customer') {
    customerSession = { customerId: cloud.customerId };
    session = null;
  } else {
    session = null;
    customerSession = null;
  }
}

export async function refreshData({ redraw = true } = {}){
  if (!isCloud()) return;
  try{
    await hydrate(db);
  }catch(err){
    console.warn('Could not refresh from Supabase:', err);
    toast('Could not reach the nursery server. You are seeing the last loaded data.','error');
    return;
  }
  if (redraw) render();
}
export function loadSession(){
  if (cloud.configured) return null;   // Supabase restores the real session
  try{
    const raw = storageGet(SESSION_KEY);
    if(!raw) return null;
    const saved = JSON.parse(raw);
    const user = db.users.find(u=>u.id===saved.userId);
    return user ? {userId:user.id, role:user.role} : null;
  }catch(err){ return null; }
}
export function saveSession(){
  if(session) storageSet(SESSION_KEY, JSON.stringify(session));
  else storageRemove(SESSION_KEY);
}
/* ---------------- Customer account (separate from staff sessions) ---------------- */
export function loadCustomerSession(){
  if (cloud.configured) return null;  // Supabase restores the real session
  try{
    const raw = storageGet(CUSTOMER_SESSION_KEY);
    if(!raw) return null;
    const saved = JSON.parse(raw);
    const c = db.customers.find(x=>x.id===saved.customerId && x.email && x.password);
    return c ? {customerId:c.id} : null;
  }catch(err){ return null; }
}
export function saveCustomerSession(){
  if(customerSession) storageSet(CUSTOMER_SESSION_KEY, JSON.stringify(customerSession));
  else storageRemove(CUSTOMER_SESSION_KEY);
}
/* Sessions are owned by this module, so other modules change them through these
   setters instead of assigning to the imported binding. */
export function setCustomerSession(customer){
  customerSession = customer ? {customerId:customer.id} : null;
  saveCustomerSession();
}
export function currentCustomer(){
  if(!customerSession) return null;
  const c = db.customers.find(x=>x.id===customerSession.customerId);
  if(!c) return null;
  // Passwords are never stored on the client in live mode, so the presence of
  // an email address (a real account) is what marks a signed-in customer.
  return isCloud() ? (c.email ? c : null) : (c.email && c.password ? c : null);
}
export async function customerSignIn(email,password){
  if (cloud.configured) {
    const result = await cloudCustomerSignIn(email,password);
    if (result.error) return result;
    customerSession = {customerId: result.customerId};
    await refreshData({ redraw:false });
    const c = db.customers.find(x=>x.id===result.customerId);
    return c ? {customer:c} : {error:'Your customer record could not be loaded. Please call the nursery.'};
  }

  const c = db.customers.find(x=>x.email && x.email.toLowerCase()===String(email||'').trim().toLowerCase());
  if(!c || !c.password || c.password!==password){
    return {error:'That email and password do not match a customer account. Check your details or create an account below.'};
  }
  customerSession = {customerId:c.id};
  saveCustomerSession();
  audit('login','customers',c.id,`Customer signed in: ${c.name}`);
  if(c.email && !c.email_verified) c.email_verified = new Date().toISOString();
  saveDb();
  return {customer:c};
}
export async function customerSignOut(){
  const c=currentCustomer();
  if(c) audit('logout','customers',c.id,`Customer signed out: ${c.name}`);
  customerSession = null;
  saveCustomerSession();
  if (cloud.configured) {
    await cloudSignOut();
    await refreshData({ redraw:false });
  }
  toast('You have signed out of your customer account.','info');
  navigate('#/');
}
export function customerOrdersCurrent(){ const c=currentCustomer(); return c?customerOrders(c.id):[]; }
export function customerLoansCurrent(){ const c=currentCustomer(); return c?customerLoans(c.id):[]; }
export function customerNotifications(c){
  if(!c) return [];
  const os = customerOrders(c.id).filter(o=>!['cancelled'].includes(o.status));
  const ls = customerLoans(c.id);
  const items = [];
  const recent = os.find(o=>['new','confirmed','ready'].includes(o.status));
  if(recent){
    const label = recent.status==='ready' ? 'ready to collect' : recent.status==='confirmed' ? 'confirmed by the nursery' : 'received and waiting for confirmation';
    items.push({tone:recent.status==='ready'?'good':'info',title:`Order ${recent.public_code} is ${label}`,copy:recent.status==='ready'?`Your seedlings are ready. Delivery is planned for ${dateLong(recent.delivery_date)}.`:`We'll message you on ${formatPhone(c.phone)} once availability is confirmed.`,action:`#/account`,actionLabel:'View order'});
  }
  const overdue = ls.find(l=>loanStatus(l)==='overdue');
  if(overdue) items.push({tone:'warn',title:`${overdue.trays_issued} seedling trays are overdue`,copy:`They were due back on ${dateLong(overdue.due_date)}. Call the nursery to agree a return day.`,action:`#/account`,actionLabel:'View trays'});
  else {
    const open = ls.find(l=>loanStatus(l)==='out');
    if(open) items.push({tone:'info',title:`${open.trays_issued} seedling trays borrowed`,copy:`Due back ${dateLong(open.due_date)}. Rinse them and return them to keep your deposit safe.`,action:'#/account',actionLabel:'View trays'});
  }
  const delivered = os.find(o=>o.status==='delivered' && o.payment_status==='unpaid');
  if(delivered) items.push({tone:'warn',title:`Payment outstanding on ${delivered.public_code}`,copy:`${money(orderTotal(delivered))} is still recorded as unpaid. Contact the nursery when you pay.`,action:'#/contact',actionLabel:'Contact nursery'});
  return items;
}
/* ---------------- Shared operational helpers ---------------- */
export function orderEvents(orderId){
  return (db.order_events||[]).filter(e=>e.order_id===orderId).sort((a,b)=>String(a.created_at).localeCompare(String(b.created_at)));
}
export function logOrderEvent(order,status,note){
  if(!order) return;
  db.order_events = db.order_events||[];
  const actor = currentUser()?.full_name || currentCustomer()?.name || (status==='new'?'Public order form':'Nursery team');
  db.order_events.push({id:uid('oev'),order_id:order.id,status,note:safeText(note,180),actor,created_at:new Date().toISOString()});
}
export function requestForOrder(orderId){
  return (db.customer_requests||[]).filter(r=>r.order_id===orderId).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
}
export function openCustomerRequests(){
  return (db.customer_requests||[]).filter(r=>r.status==='open').sort((a,b)=>String(a.created_at).localeCompare(String(b.created_at)));
}
export function depositEventsFor(loanId){ return (db.tray_deposit_events||[]).filter(e=>e.loan_id===loanId).sort((a,b)=>String(a.created_at).localeCompare(String(b.created_at))); }
export function depositHeldForCustomer(customerId){
  const events=(db.tray_deposit_events||[]).filter(e=>e.customer_id===customerId);
  return events.reduce((sum,e)=>sum+(e.type==='received'?Number(e.amount):e.type==='refunded'||e.type==='retained'?-Number(e.amount):0),0);
}
export function depositsHeldTotal(){ return (db.customers||[]).reduce((s,c)=>s+depositHeldForCustomer(c.id),0); }
export function openCustomerRequest(order){
  const c=currentCustomer();
  if(!c){ navigate('#/login'); return; }
  if(!order || ['delivered','cancelled'].includes(order.status)){ toast('This order is already closed. Start a new order or message the nursery.','info'); return; }
  const formId='customerRequestForm';
  openModal({
    title:`Request a change to ${order.public_code}`,
    subtitle:'The nursery will see this request and reply using your contact preference.',
    body:`<form id="${formId}" data-form="customer-request" novalidate><input type="hidden" name="order_id" value="${esc(order.id)}"><div class="form-error" role="alert"></div>
      <div class="field"><label for="reqType">What do you need?</label><select class="select" id="reqType" name="type">${['Change delivery date','Add more trays','Change delivery location','Tray return','Cancel this order','Something else'].map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('')}</select></div>
      <div class="field"><label for="reqMessage">Message to the nursery</label><textarea class="textarea" id="reqMessage" name="message" rows="4" maxlength="400" required placeholder="Tell us the exact change and when it should happen."></textarea><span class="field-error">Add a short message so staff can act on it.</span><div class="hint">This is a request, not an automatic change. The nursery confirms it with you.</div></div>
      <div class="permission-note">${icon('info',15)}<span>Requests go to the Orders board with your name and order code. If it is urgent, call or WhatsApp the nursery.</span></div>
    </form>`,
    footer:`<button class="btn btn-outline" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit" form="${formId}">${icon('bell',14)} Send request</button>`,
    size:''
  });
}
export function saveCustomerRequest(form){
  const c=currentCustomer();
  if(!c){ formError(form,'Your session has ended. Sign in again to send a request.'); return; }
  const o=order(form.elements.order_id.value);
  if(!o){ formError(form,'That order could not be found. Close this dialog and try again.'); return; }
  if(!validateFields(form,[{name:'message',test:v=>v.length>=4,message:'Add a short message so staff can act on it.'}])) return;
  const req={id:uid('req'),customer_id:c.id,order_id:o.id,type:form.elements.type.value,message:safeText(form.elements.message.value,400),status:'open',created_by:'customer',created_at:new Date().toISOString(),staff_note:''};
  db.customer_requests=db.customer_requests||[]; db.customer_requests.unshift(req);
  audit('create','customer_requests',req.id,`${c.name} requested: ${req.type} · ${o.public_code}`);
  saveDb(); closeModal(); toast('Request sent. The nursery will follow up with you.'); render();
}
export function openResolveRequest(req){
  if(!isStaff()) return;
  const c=customer(req.customer_id), o=req.order_id?order(req.order_id):null;
  const formId='resolveRequestForm';
  openModal({
    title:`Respond to ${c?.name||'customer'}`,
    subtitle:`${req.type} · ${o?o.public_code:'No linked order'} · sent ${dateTime(req.created_at)}`,
    body:`<div class="notes-read" style="margin-bottom:12px">${esc(req.message)}</div>
      <form id="${formId}" data-form="resolve-request" novalidate><input type="hidden" name="request_id" value="${esc(req.id)}"><div class="form-error" role="alert"></div>
      <div class="field"><label for="reqStaffNote">What did the nursery agree?</label><textarea class="textarea" id="reqStaffNote" name="staff_note" rows="3" maxlength="300" placeholder="For example: delivery moved to Friday, customer confirmed by phone.">${esc(req.staff_note||'')}</textarea><span class="field-error">Add a short note for the record.</span></div>
      <div class="permission-note">${icon('users',15)}<span>${c?.whatsapp_updates||c?.sms_updates?`Follow up by ${c.whatsapp_updates?'WhatsApp':''}${c.whatsapp_updates&&c.sms_updates?' and ':''}${c.sms_updates?'SMS':''} on ${esc(formatPhone(c.phone))}.`:'This customer has not opted into SMS or WhatsApp updates. Call them.'} ${o?`<a class="text-link" href="#/staff/orders" data-action="open-order" data-id="${esc(o.id)}" style="min-height:auto">Open order ${icon('arrow',10)}</a>`:''}</span></div>
      </form>`,
    footer:`<button class="btn btn-outline" type="button" data-action="close-modal">Keep open</button><button class="btn btn-primary" type="submit" form="${formId}">${icon('checkCircle',14)} Mark resolved</button>`,
    size:'wide'
  });
}
export function saveResolvedRequest(form){
  if(!requireStaff()) return;
  const req=(db.customer_requests||[]).find(r=>r.id===form.elements.request_id.value);
  if(!req){ formError(form,'That request could not be found.'); return; }
  if(!validateFields(form,[{name:'staff_note',test:v=>v.length>=3,message:'Add a short note for the record.'}])) return;
  req.staff_note=safeText(form.elements.staff_note.value,300);
  req.status='resolved'; req.resolved_by=currentUser()?.full_name||'Staff'; req.resolved_at=new Date().toISOString();
  audit('update','customer_requests',req.id,`Resolved ${req.type}: ${req.staff_note}`);
  saveDb(); closeModal(); toast('Request marked resolved.'); render();
}
export async function resetDemoData(){
  // Live mode: only an admin may wipe the sample rows, and the database does it.
  if (cloud.configured) {
    if (!isAdmin()) { toast('Only the owner can reset demo data.','error'); return; }
    const { error } = await cloudRpcReset();
    if (error) { toast(error, 'error'); return; }
    closeModal();
    await refreshData();
    toast('Demo rows cleared. Your catalogue and settings were kept.','info');
    return;
  }

  const keepTheme = document.documentElement.dataset.theme;
  db = buildSeedData();
  session = null;
  customerSession = null;
  storageRemove(CUSTOMER_SESSION_KEY);
  view.orderSuccess = null;
  view.track = null;
  view.trackError = '';
  view.orderCart = {};
  view.ordersTab = 'all'; view.loansTab = 'all'; view.deliveryFilter = 'upcoming';
  view.catalogueCategory = 'All'; view.catalogueSearch = ''; view.ordersSearch=''; view.loansSearch='';
  storageRemove(SESSION_KEY);
  storageSet(STORAGE_KEY, JSON.stringify(db));
  applyTheme(keepTheme,false);
  closeModal();
  navigate('#/');
  render();
  toast('Demo data has been reset. You are logged out.','info');
}

/* The RPC itself re-checks the admin role server-side. */
async function cloudRpcReset(){
  try{
    const { error } = await cloudReset();
    return { error: error ? error.message : null };
  }catch(err){ return { error: err.message }; }
}
export function currentUser(){
  if(!session) return null;
  return db.users.find(u=>u.id===session.userId) || null;
}
export function isAdmin(){ return currentUser()?.role === 'admin'; }
export function isStaff(){ return ['staff','admin'].includes(currentUser()?.role); }
export async function signIn(email,password){
  // Live mode: Supabase Auth authenticates, then the profiles table decides
  // whether this person is nursery staff at all.
  if (cloud.configured) {
    const result = await cloudStaffSignIn(email,password);
    if (result.error) return result;
    const profile = result.user;
    if (!db.users.some(u=>u.id===profile.id)) db.users.push(profile);
    session = {userId:profile.id, role:profile.role};
    await refreshData({ redraw:false });
    // RLS scopes the hydrate to what staff may read; make sure the session user
    // is present even if the profiles read was filtered for a brand-new admin.
    if (!db.users.some(u=>u.id===profile.id)) db.users.push(profile);
    return {user: db.users.find(u=>u.id===profile.id) || profile};
  }

  const user = db.users.find(u=>u.email.toLowerCase()===String(email||'').trim().toLowerCase());
  if(!user || user.password!==password){
    // Production: Supabase Auth returns one generic error so accounts cannot be enumerated.
    return {error:'That email and password do not match. Check your details and try again.'};
  }
  session = {userId:user.id, role:user.role};
  saveSession();
  audit('login','profiles',user.id,`Signed in to the dashboard`);
  return {user};
}
export async function signOut(){
  const user = currentUser();
  if(user) audit('logout','profiles',user.id,'Signed out');
  session = null;
  saveSession();
  view.mobileMenu = false;
  if (cloud.configured) {
    await cloudSignOut();
    await refreshData({ redraw:false });
  }
  navigate('#/staff/login');
  toast('You have signed out.','info');
}
export function audit(action, table, recordId, detail){
  // In live mode audit_log is append-only and written by PostgreSQL triggers
  // (migration 0003), so the client must not push to it.
  if (isCloud()) return;
  const actorName = currentUser()?.full_name || currentCustomer()?.name || 'Public order form';
  db.audit_log.unshift({id:uid('aud'),user_id:session?.userId||null,actor_name:actorName,action,table_name:table,record_id:recordId,detail:safeText(detail,240),created_at:new Date().toISOString()});
  db.audit_log = db.audit_log.slice(0,150);
  saveDb();
}
