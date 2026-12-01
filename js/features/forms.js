/* ============================================================
   js/features/forms.js
   Form submission handlers for every form in the app.
   ============================================================ */
import { render } from '../app/router.js';
import { DELIVERY_LOCATIONS, ORDER_STATUSES } from '../core/constants.js';
import { addDays, dateLong, formatPhone, isEmail, isValidPhone, money, normalisePhone, safeText, todayISO, uid } from '../core/format.js';
import { activeVarieties, customer, order, orderCodeNext, orderCustomer, orderItems, user, variety, varietyAvailability, varietyBatches } from '../core/selectors.js';
import { placeOrder as cloudPlaceOrder, trackOrder as cloudTrackOrder, customerSignUp as cloudCustomerSignUp,
  customerSignIn as cloudCustomerSignIn, isCloud } from '../core/cloud.js';
import { audit, currentCustomer, currentUser, customerSignIn, db, logOrderEvent, refreshData, saveCustomerRequest, saveDb, saveResolvedRequest, session, setCustomerSession, signIn } from '../core/store.js';
import { clearFormErrors, closeModal, fieldError, formError, navigate, toast, view } from '../core/ui.js';
import { saveBatch } from './batch-forms.js';
import { saveCustomer } from './customer-forms.js';
import { refreshOrderCapture, requireStaff } from './events.js';
import { saveDepositRefund, saveLoan, saveLoanPeriod, saveReturn } from './loan-forms.js';
import { saveNewUser, saveResetPassword, saveRole } from './team-forms.js';
import { cartLines, cartSubtotal } from '../pages/order.js';

/* ---- form submissions ============================ */
export function handleSubmit(event){
  const form = event.target.closest('form');
  if(!form) return;
  event.preventDefault();
  clearFormErrors(form);
  if(form.id==='orderForm'){ submitPublicOrder(form); return; }
  const kind = form.dataset.form;
  if(!kind) return;
  switch(kind){
    case 'track': submitTracking(form); return;
    case 'login': submitLogin(form); return;
    case 'customer-login': submitCustomerLogin(form); return;
    case 'customer-register': submitCustomerRegistration(form); return;
    case 'customer-profile': saveCustomerProfile(form); return;
    case 'customer-request': saveCustomerRequest(form); return;
    case 'resolve-request': saveResolvedRequest(form); return;
    case 'refund-deposit': saveDepositRefund(form); return;
    case 'new-order': case 'save-order': saveOrder(form); return;
    case 'new-loan': saveLoan(form); return;
    case 'return-loan': saveReturn(form); return;
    case 'loan-period': saveLoanPeriod(form); return;
    case 'batch': saveBatch(form); return;
    case 'customer': saveCustomer(form); return;
    case 'new-user': saveNewUser(form); return;
    case 'change-role': saveRole(form); return;
    case 'reset-password': saveResetPassword(form); return;
    default: return;
  }
}
export function validateFields(form, rules){
  let ok = true, first = null;
  rules.forEach(rule=>{
    const input = form.elements[rule.name];
    if(!input) return;
    const value = rule.type==='checked' ? !!input.checked : String(input.value??'').trim();
    if(!rule.test(value,input)){
      fieldError(input,rule.message);
      ok=false; first = first||input;
    }
  });
  if(!ok){
    formError(form,'Check the highlighted fields and try again.');
    if(first) first.focus();
  }
  return ok;
}
export async function submitCustomerLogin(form){
  const email = String(form.elements.email.value||'').trim();
  const password = String(form.elements.password.value||'');
  const ok = validateFields(form,[
    {name:'email',test:v=>isEmail(v),message:'Enter the email on your customer account.'},
    {name:'password',test:v=>v.length>=4,message:'Enter your password.'}
  ]);
  if(!ok) return;
  const submit = form.querySelector('[type="submit"]');
  if(submit){ submit.disabled = true; submit.dataset.label = submit.textContent; submit.textContent = 'Signing in…'; }
  let result;
  try { result = await customerSignIn(email,password); }
  finally { if(submit){ submit.disabled = false; submit.textContent = submit.dataset.label || 'Sign in'; } }
  if(result.error){
    formError(form,result.error);
    form.elements.password.value=''; form.elements.password.focus();
    return;
  }
  toast(`Welcome back, ${result.customer.name.split(' ')[0]}.`);
  navigate('#/account');
}
export async function submitCustomerRegistration(form){
  const name = safeText(form.elements.name.value,80);
  const phone = normalisePhone(form.elements.phone.value);
  const email = String(form.elements.email.value||'').trim().toLowerCase();
  const password = String(form.elements.password.value||'');
  const location = form.elements.location.value;
  const ok = validateFields(form,[
    {name:'name',test:v=>v.length>=2,message:'Enter your full name.'},
    {name:'phone',test:v=>isValidPhone(v),message:'Use a Kenyan mobile number, e.g. 0712 345 678.'},
    {name:'location',test:v=>!!v,message:'Choose your nearest location.'},
    {name:'email',test:v=>isEmail(v)&&!db.customers.some(c=>c.email && c.email.toLowerCase()===v.toLowerCase()),message:'Enter an email that is not already on a customer account.'},
    {name:'password',test:v=>v.length>=6,message:'Use a password of at least 6 characters.'},
    {name:'terms',type:'checked',test:v=>v,message:'Please agree before creating the account.'}
  ]);
  if(!ok) return;

  if (isCloud()) {
    const submit = form.querySelector('[type="submit"]');
    if(submit){ submit.disabled = true; submit.dataset.label = submit.textContent; submit.textContent = 'Creating account…'; }
    const result = await cloudCustomerSignUp({
      name, phone, email, password, location,
      sms: !!form.elements.sms_updates?.checked,
      whatsapp: !!form.elements.whatsapp_updates?.checked,
    }).catch(err=>({ error: err.message }));
    if(submit){ submit.disabled = false; submit.textContent = submit.dataset.label || 'Create account'; }

    if (result.error) {
      formError(form, result.error);
      if (/phone number is already/i.test(result.error)) fieldError(form.elements.phone, result.error);
      return;
    }
    if (result.needsConfirmation) {
      formError(form, `Check ${result.email} for a confirmation link, then sign in.`);
      return;
    }
    setCustomerSession({ id: result.customerId });
    await refreshData({ redraw:false });
    toast(`Your account is ready, ${name.split(' ')[0]}.`);
    navigate('#/account');
    return;
  }

  const existing = db.customers.find(c=>normalisePhone(c.phone)===phone);
  if(existing && existing.email && existing.email.toLowerCase()!==email){
    fieldError(form.elements.phone,'That phone number already has a customer account. Sign in with the email used on it, or contact the nursery.');
    formError(form,'That phone number is linked to another customer login.');
    return;
  }
  const prefs = {whatsapp_updates:!!form.elements.whatsapp_updates.checked,sms_updates:!!form.elements.sms_updates.checked,email_verified:new Date().toISOString()};
  let cust;
  if(existing){
    // Claim a nursery record created at the counter: keep its orders and loans.
    Object.assign(existing,{name:name||existing.name,email,password,location:location||existing.location,...prefs});
    cust = existing;
    audit('update','customers',cust.id,`Customer created a login and claimed the existing record for ${formatPhone(phone)}`);
  } else {
    cust = {id:uid('cus'),name,phone,email,password,location,notes:'',created_at:new Date().toISOString(),is_demo:false,...prefs};
    db.customers.push(cust);
    audit('create','customers',cust.id,`Customer account created for ${cust.name} · ${formatPhone(phone)}`);
  }
  setCustomerSession(cust);
  saveDb();
  toast(`Your account is ready, ${cust.name.split(' ')[0]}. Past orders on ${formatPhone(phone)} are linked.`);
  navigate('#/account');
}
export function saveCustomerProfile(form){
  const c=currentCustomer();
  if(!c){ formError(form,'Your session has ended. Sign in again to save changes.'); return; }
  const ok=validateFields(form,[
    {name:'name',test:v=>v.length>=2,message:'Enter your full name.'},
    {name:'location',test:v=>!!v,message:'Choose a location.'}
  ]);
  if(!ok) return;
  c.name=safeText(form.elements.name.value,80);
  c.location=form.elements.location.value;
  c.whatsapp_updates=!!form.elements.whatsapp_updates.checked;
  c.sms_updates=!!form.elements.sms_updates.checked;
  audit('update','customers',c.id,`Customer updated contact details and ${c.sms_updates||c.whatsapp_updates?'enabled':'disabled'} order updates`);
  saveDb(); toast('Your details have been saved.'); render();
}
export function addOrderAgain(orderId){
  const o=order(orderId);
  if(!o){ toast('That order could not be found.','error'); return; }
  const items=orderItems(o.id);
  let added=0; view.orderCart={};
  items.forEach(i=>{
    const v=variety(i.variety_id);
    if(!v) return;
    const maxTrays=Math.floor(varietyAvailability(v).qty/(Number(v.tray_capacity)||100));
    const want=Math.max(1,Math.round(Number(i.quantity_trays??i.quantity/100)));
    const qty=Math.min(want,maxTrays);
    if(qty>0){ view.orderCart[v.id]=qty; added++; }
  });
  if(!added){ toast('Those varieties are not available right now. Check the catalogue or ask about the next batch.','error'); navigate('#/catalogue'); return; }
  toast(`${added} variet${added===1?'y':'ies'} added from ${o.public_code}. Check your quantities.`,'info');
  navigate('#/order');
}
export async function submitLogin(form){
  const email = String(form.elements.email.value||'').trim();
  const password = String(form.elements.password.value||'');
  const ok = validateFields(form,[
    {name:'email',test:v=>isEmail(v),message:'Enter your work email, e.g. name@growtechnurseries.co.ke.'},
    {name:'password',test:v=>v.length>=4,message:'Enter your password.'}
  ]);
  if(!ok) return;
  const submit = form.querySelector('[type="submit"]');
  if(submit){ submit.disabled = true; submit.dataset.label = submit.textContent; submit.textContent = 'Signing in…'; }
  let result;
  try { result = await signIn(email,password); }
  finally { if(submit){ submit.disabled = false; submit.textContent = submit.dataset.label || 'Sign in'; } }
  if(result.error){
    view.loginError = result.error;
    const alert = document.querySelector('.auth-alert');
    if(alert){ alert.classList.add('show'); const span=alert.querySelector('span'); if(span) span.textContent=result.error; }
    form.elements.password.value=''; form.elements.password.focus();
    return;
  }
  view.loginError='';
  toast(`Signed in as ${result.user.full_name}.`);
  navigate('#/staff/dashboard');
}
export async function submitTracking(form){
  const code = String(form.elements.code.value||'').trim().toUpperCase();
  const phone = normalisePhone(form.elements.phone.value||'');
  view.trackError='';
  const ok = validateFields(form,[
    {name:'code',test:v=>/^GT-\d{3,6}$/.test(v.trim().toUpperCase()),message:'Enter the order code, for example GT-1042.'},
    {name:'phone',test:v=>isValidPhone(v),message:'Enter the Kenyan mobile number used on the order.'}
  ]);
  if(!ok) return;

  if (isCloud()) {
    const submit = form.querySelector('[type="submit"]');
    if(submit){ submit.disabled = true; submit.dataset.label = submit.textContent; submit.textContent = 'Looking…'; }
    const lookup = await lookUpTrackedOrder(code, phone).catch(err=>({ error: err.message }));
    if(submit){ submit.disabled = false; submit.textContent = submit.dataset.label || 'Track order'; }

    if (lookup.error) { view.trackError = lookup.error; view.track = null; render(); return; }
    if (lookup.notFound) {
      view.trackError='We could not find an order with that code and phone number. Check both details and try again, or message the nursery for help.';
      view.track=null; render();
      return;
    }
    showTrackedOrder(lookup.result);
    view.track = {order: lookup.result.order, items: lookup.result.items, orderPhone: phone};
    view.trackError='';
    render();
    trackingScroll();
    return;
  }

  const found = db.orders.find(o=>o.public_code.toUpperCase()===code && normalisePhone(orderCustomer(o)?.phone)===phone);
  if(!found){
    view.trackError='We could not find an order with that code and phone number. Check both details and try again, or message the nursery for help.';
    view.track=null; render();
    return;
  }
  view.track = {order:found,items:orderItems(found.id),orderPhone:phone};
  view.trackError='';
  render();
  trackingScroll();
}

function trackingScroll(){
  setTimeout(()=>{ document.querySelector('.track-result')?.scrollIntoView({behavior:'smooth',block:'start'}); },80);
}
export async function submitPublicOrder(form){
  const lines = cartLines();
  if(!lines.length){
    formError(form,'Choose at least one variety and quantity before sending your order.');
    document.getElementById('orderLines')?.scrollIntoView({behavior:'smooth',block:'center'});
    return;
  }
  const rules = [
    {name:'name',test:v=>v.length>=2,message:'Enter your full name.'},
    {name:'phone',test:v=>isValidPhone(v),message:'Use a Kenyan mobile number, e.g. 0712 345 678.'},
    {name:'location',test:v=>DELIVERY_LOCATIONS.includes(v),message:'Choose a delivery location.'},
    {name:'delivery_date',test:v=>v && v>=addDays(todayISO(),2),message:`Choose a date on or after ${dateLong(addDays(todayISO(),2))}.`},
    {name:'confirm',type:'checked',test:v=>v,message:'Please tick the box to confirm this is an order request.'}
  ];
  if(!validateFields(form,rules)) return;
  for(const line of lines){
    const availTrays = Math.floor(varietyAvailability(line.variety).qty / line.variety.tray_capacity);
    if(line.qty > availTrays){
      formError(form,`Only ${availTrays} tray${availTrays===1?'':'s'} of ${line.variety.short_name} are available. Reduce the quantity or message us about the next batch.`);
      refreshOrderCapture();
      return;
    }
  }
  const acct = currentCustomer();
  const name = safeText(form.elements.name.value,80);
  const phone = normalisePhone(form.elements.phone.value);

  /* Live mode: the database prices the order, issues the code, links the
     customer and writes the audit trail. The browser only says what and how many. */
  if (isCloud()) {
    await sendOrderToSupabase(form, {
      name, phone,
      location: form.elements.location.value,
      delivery_date: form.elements.delivery_date.value,
      notes: safeText(form.elements.notes.value,400),
      items: lines.map(line=>({ variety_id: line.variety.id, trays: line.qty })),
      sms_updates: Boolean(form.elements.sms_updates?.checked),
      whatsapp_updates: Boolean(form.elements.whatsapp_updates?.checked),
    }, lines);
    return;
  }
  let cust = acct || db.customers.find(c=>normalisePhone(c.phone)===phone);
  if(!cust){
    cust = {id:uid('cus'),name,phone,location:form.elements.location.value,notes:'',created_at:new Date().toISOString()};
    db.customers.push(cust);
  }
  const code = orderCodeNext();
  const now = new Date().toISOString();
  const newOrder = {id:uid('ord'),public_code:code,customer_id:cust.id,status:'new',delivery_location:form.elements.location.value,delivery_date:form.elements.delivery_date.value,total_amount:cartSubtotal(),payment_status:'unpaid',created_by:null,created_at:now,source:acct?'customer account':'public form',notes:safeText(form.elements.notes.value,400)};
  const items = lines.map(line=>{
    const batch = varietyBatches(line.variety.id).find(b=>b.status==='ready' && Number(b.quantity_available)>=line.qty*line.variety.tray_capacity) || varietyBatches(line.variety.id).find(b=>b.status==='ready') || null;
    return {id:uid('itm'),order_id:newOrder.id,variety_id:line.variety.id,batch_id:batch?.id||null,quantity_trays:line.qty,quantity:line.qty*line.variety.tray_capacity,unit_price:line.variety.price_per_tray};
  });
  db.orders.push(newOrder); db.order_items.push(...items);
  logOrderEvent(newOrder,'new',acct?'Submitted from the customer account':'Submitted from the public order form');
  audit('create','orders',code,`Public order request from ${name} · ${lines.reduce((s,l)=>s+l.qty,0)} trays · ${money(newOrder.total_amount)}`);
  saveDb();
  view.orderSuccess = {code,name,phone,items:lines.map(l=>`${l.qty} tray${l.qty===1?'':'s'} of ${l.variety.short_name}`).join(', ')};
  view.orderCart = {};
  navigate('#/order/success');
}
export function saveOrder(form){
  if(!requireStaff()) return;
  const editingId = form.elements.order_id?.value||'';
  const existing = editingId ? order(editingId) : null;
  const rules = [
    {name:'delivery_location',test:v=>!!v,message:'Choose a delivery location.'},
    {name:'delivery_date',test:v=>!!v,message:'Choose a delivery date.'},
    {name:'notes',test:()=>true}
  ];
  if(existing){
    rules.unshift({name:'status',test:v=>ORDER_STATUSES.includes(v),message:'Choose a valid order status.'});
    rules.push({name:'payment_status',test:v=>['unpaid','deposit','paid'].includes(v),message:'Choose a payment status.'});
  }
  if(!existing) rules.unshift({name:'customer_id',test:v=>!!v,message:'Choose a customer or add a new one.'});
  if(!validateFields(form,rules)) return;

  let cust = existing ? orderCustomer(existing) : customer(form.elements.customer_id.value);
  if(!existing && form.elements.customer_id.value==='__new'){
    const name = safeText(form.elements.new_name.value,80);
    const phone = normalisePhone(form.elements.new_phone.value);
    if(name.length<2){ fieldError(form.elements.new_name,'Enter the customer’s full name.'); formError(form,'Check the highlighted fields.'); return; }
    if(!isValidPhone(phone)){ fieldError(form.elements.new_phone,'Use a Kenyan mobile number, e.g. 0712 345 678.'); formError(form,'Check the highlighted fields.'); return; }
    if(db.customers.some(c=>normalisePhone(c.phone)===phone)){ fieldError(form.elements.new_phone,'That phone number already belongs to a customer. Choose them from the list instead.'); formError(form,'That customer already exists.'); return; }
    cust = {id:uid('cus'),name,phone,location:form.elements.delivery_location.value,notes:'',created_at:new Date().toISOString()};
    db.customers.push(cust);
  }
  if(!cust){ formError(form,'Choose a customer before saving the order.'); return; }

  if(existing){
    const oldStatus = existing.status;
    existing.status = form.elements.status.value;
    existing.payment_status = form.elements.payment_status.value;
    existing.delivery_location = form.elements.delivery_location.value;
    existing.delivery_date = form.elements.delivery_date.value;
    existing.notes = safeText(form.elements.notes.value,400);
    logOrderEvent(existing,existing.status,oldStatus!==existing.status?`Status changed from ${oldStatus} to ${existing.status}`:'Delivery, payment or notes updated by staff');
    saveDb();
    audit('update','orders',existing.public_code,oldStatus!==existing.status?`Status changed from ${oldStatus} to ${existing.status}`:'Order details updated (delivery, payment or notes)');
    closeModal(); toast(`${existing.public_code} saved.`); render(); return;
  }

  const chosen = [];
  activeVarieties().forEach(v=>{
    const cb = form.querySelector(`[name="pick_${v.id}"]`);
    const qtyInput = form.querySelector(`[name="qty_${v.id}"]`);
    if(cb && cb.checked){
      const qty = Math.max(1,parseInt(qtyInput?.value||0,10)||0);
      const availTrays = Math.floor(varietyAvailability(v).qty/v.tray_capacity);
      if(qty>availTrays){ chosen.push({v,qty,over:true,availTrays}); }
      else chosen.push({v,qty});
    }
  });
  if(!chosen.length){ formError(form,'Tick at least one variety and enter how many trays are needed.'); return; }
  const over = chosen.find(c=>c.over);
  if(over){ formError(form,`Only ${over.availTrays} tray${over.availTrays===1?'':'s'} of ${over.v.short_name} are available. Lower that quantity or use a future batch.`); return; }
  const code = orderCodeNext();
  const now = new Date().toISOString();
  const newOrder = {id:uid('ord'),public_code:code,customer_id:cust.id,status:'new',delivery_location:form.elements.delivery_location.value,delivery_date:form.elements.delivery_date.value,total_amount:chosen.reduce((s,c)=>s+c.qty*c.v.price_per_tray,0),payment_status:form.elements.payment_status?.value||'unpaid',created_by:session.userId,created_at:now,notes:safeText(form.elements.notes.value,400)};
  logOrderEvent(newOrder,'new',`Created by ${currentUser()?.full_name||'staff'}`);
  db.orders.push(newOrder);
  chosen.forEach(({v,qty})=>{
    const batch = varietyBatches(v.id).find(b=>b.status==='ready' && Number(b.quantity_available)>=qty*v.tray_capacity) || varietyBatches(v.id).find(b=>b.status==='ready') || null;
    db.order_items.push({id:uid('itm'),order_id:newOrder.id,variety_id:v.id,batch_id:batch?.id||null,quantity_trays:qty,quantity:qty*v.tray_capacity,unit_price:v.price_per_tray});
  });
  audit('create','orders',code,`Created order for ${cust.name} · ${chosen.reduce((s,c)=>s+c.qty,0)} trays · ${money(newOrder.total_amount)}`);
  saveDb(); closeModal(); toast(`${code} created for ${cust.name}.`); render();
}

/* ---------------------------------------------------------------- cloud: order
   Anonymous order placement. postgres re-validates every field (phone format,
   delivery window, serviced location, tray limits) and computes the total from
   the catalogue, so a tampered browser cannot misprice an order. */
async function sendOrderToSupabase(form, payload, lines){
  const submit = form.querySelector('[type="submit"]');
  if(submit){ submit.disabled = true; submit.dataset.label = submit.textContent; submit.textContent = 'Sending order…'; }
  let response;
  try{
    response = await cloudPlaceOrder(payload);
  }catch(err){
    response = { error: { message: err.message } };
  }finally{
    if(submit){ submit.disabled = false; submit.textContent = submit.dataset.label || 'Send order request'; }
  }

  if(response?.error){
    const message = String(response.error.message || 'Your order could not be sent.');
    formError(form, message.replace(/^.*?error:\s*/i,''));
    return;
  }

  const result = response?.data || {};
  view.orderSuccess = {
    code: result.public_code,
    name: payload.name,
    phone: payload.phone,
    items: lines.map(l=>`${l.qty} tray${l.qty===1?'':'s'} of ${l.variety.short_name}`).join(', '),
    total: result.total_amount,
    deliveryDate: result.delivery_date,
  };
  view.orderCart = {};
  // Stock levels changed; refresh so the catalogue stays honest.
  await refreshData({ redraw:false });
  navigate('#/order/success');
}

/* ------------------------------------------------------------- cloud: tracking
   track_order() requires the order code AND the phone on the order, and returns
   only that order's customer-safe fields. The result is mapped into the rows the
   tracking view already knows how to draw. */
async function lookUpTrackedOrder(code, phone){
  const { data, error } = await cloudTrackOrder(code, phone);
  if(error) return { error: error.message };
  if(!data) return { notFound: true };

  const customerId = 'tracked-customer';
  const order = {
    id: 'tracked-order',
    public_code: data.public_code,
    customer_id: customerId,
    status: data.status,
    delivery_location: data.delivery_location,
    delivery_date: data.delivery_date,
    total_amount: data.total_amount,
    payment_status: data.payment_status,
    created_at: data.created_at,
  };
  return {
    result: {
      order,
      items: (data.items||[]).map((i,index)=>({
        id: `tracked-item-${index}`,
        order_id: order.id,
        variety_id: i.variety_id,
        quantity_trays: i.trays,
        unit_price: i.unit_price,
        quantity: i.quantity,
      })),
      phone,
      customer: { id: customerId, name: data.customer_name || 'Growtech customer', phone },
      events: (data.events||[]).map((e,index)=>({
        id: `tracked-event-${index}`, order_id: order.id,
        status: e.status, note: e.note, created_at: e.created_at,
      })),
    },
  };
}

/** Put a tracked order into the in-memory tables the tracking view reads. */
function showTrackedOrder({ order, items, customer, events }){
  db.customers = [customer, ...db.customers.filter(c=>c.id!==customer.id)];
  db.orders = [order, ...db.orders.filter(o=>o.id!==order.id)];
  db.order_items = [...items, ...db.order_items.filter(i=>i.order_id!==order.id)];
  db.order_events = [...events, ...db.order_events.filter(e=>e.order_id!==order.id)];
  db.tray_loans = db.tray_loans.filter(l=>l.order_id!==order.id);
}
