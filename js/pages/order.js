/* ============================================================
   js/pages/order.js
   Order form, cart maths, summary and success page.
   ============================================================ */
import { pageHero, pageTitle, publicShell } from '../components/public-shell.js';
import { DELIVERY_LOCATIONS } from '../core/constants.js';
import { addDays, esc, formatPhone, money, num, todayISO } from '../core/format.js';
import { icon } from '../core/icons.js';
import { activeVarieties, customerOrders, loanPeriod, variety, varietyAvailability } from '../core/selectors.js';
import { currentCustomer } from '../core/store.js';
import { view } from '../core/ui.js';

/* ---- order form ============================ */
export function cartLines(){
  return Object.entries(view.orderCart)
    .filter(([,qty])=>Number(qty)>0)
    .map(([id,qty])=>({variety:variety(id),qty:Number(qty)}))
    .filter(x=>x.variety);
}
export function cartSubtotal(){ return cartLines().reduce((s,l)=>s+l.variety.price_per_tray*l.qty,0); }
export function cartSeedlingCount(){ return cartLines().reduce((s,l)=>s+l.qty*l.variety.tray_capacity,0); }
export function renderOrderLines(){
  return activeVarieties().map(v=>{
    const a = varietyAvailability(v);
    const qty = Number(view.orderCart[v.id]||0);
    return `<div class="order-line ${a.qty===0?'unavailable':''}">
      <img src="${esc(v.photo_url)}" alt="" width="46" height="38" loading="lazy">
      <div class="ol-main"><b>${esc(v.short_name)}</b><span>${money(v.price_per_tray)} / tray · ${num(a.qty)} ready</span></div>
      <div class="qty" role="group" aria-label="Trays of ${esc(v.short_name)}">
        <button type="button" data-action="cart-minus" data-id="${esc(v.id)}" aria-label="Remove one tray of ${esc(v.short_name)}" ${qty<=0?'disabled':''}>−</button>
        <input type="number" inputmode="numeric" min="0" max="99" step="1" value="${qty}" data-cart-input="${esc(v.id)}" aria-label="Trays of ${esc(v.short_name)}">
        <button type="button" data-action="cart-plus" data-id="${esc(v.id)}" aria-label="Add one tray of ${esc(v.short_name)}" ${a.qty===0?'disabled':''}>+</button>
      </div>
    </div>`;
  }).join('');
}
export function renderOrderSummary(){
  const lines = cartLines();
  const total = cartSubtotal();
  return `<div class="summary-head"><b>Your order</b><span>${lines.length ? `${lines.reduce((s,l)=>s+l.qty,0)} trays` : 'Empty'}</span></div>
  <div class="summary-body">
    <div class="summary-lines">
      ${lines.length ? lines.map(l=>`<div class="summary-line"><span>${esc(l.variety.short_name)} <span class="muted">× ${l.qty} tray${l.qty===1?'':'s'}</span></span><span>${money(l.variety.price_per_tray*l.qty)}</span></div>`).join('') : `<div class="summary-line"><span class="muted">No varieties chosen yet. Add a tray above.</span></div>`}
      ${lines.length?`<div class="summary-line"><span class="muted">Seedlings</span><span>${num(cartSeedlingCount())}</span></div>`:''}
    </div>
    <div class="summary-total"><span>Seedling subtotal</span><b id="orderTotal" data-value="${total}">${money(total)}</b></div>
    <p class="hint" style="margin-top:7px">Delivery cost is agreed when we confirm your order. No payment is taken on this page.</p>
    <button class="btn btn-primary btn-block" type="submit" form="orderForm">${icon('leaf',16)} Send order request</button>
    <div class="order-help">${icon('clock',12)} We usually reply within one working day</div>
  </div>
  <div class="summary-foot">${icon('tray',15)} Need seedling trays? Tell us in the notes — we log a loan and give you a due date when you collect.</div>`;
}
export function renderOrder(){
  pageTitle('Order seedlings');
  const acct = currentCustomer();
  const acctLocation = acct ? (DELIVERY_LOCATIONS.includes(acct.location) ? acct.location : acct.location==='Other / pick-up point' ? 'Nursery pick-up' : '') : '';
  const lastOrder = acct ? customerOrders(acct.id).find(o=>o.status!=='cancelled') : null;
  return publicShell(`
  ${pageHero('Order or reserve seedlings','Order directly from the nursery.','Choose your varieties below, then tell us where and when you need them. We confirm every order on WhatsApp — this is a request until we reply.',`<a href="#/" data-route>Home</a>${icon('chevronRight',12)}<span aria-current="page">Order seedlings</span>`)}
  <div class="container">
    <div class="order-layout">
      <form id="orderForm" class="order-form" novalidate>
        <div class="form-error" role="alert"></div>
        ${acct?`<div class="permission-note" style="background:var(--green-50);border-color:color-mix(in srgb,var(--green) 22%,var(--line))">${icon('user',15)}<span><strong>Ordering as ${esc(acct.name)}.</strong> This order will be linked to your customer account, and you can follow it up from <a class="text-link" href="#/account" data-route style="min-height:auto">My account</a>.</span></div>`
        :`<div class="permission-note">${icon('user',15)}<span>Ordering as a guest. <a class="text-link" href="#/login" data-route style="min-height:auto">Sign in</a> or <a class="text-link" href="#/register" data-route style="min-height:auto">create a free customer account</a> so every order and tray loan stays in one place.</span></div>`}
        <section class="form-card" style="margin-bottom:14px">
          <div class="form-card-head"><span class="form-step-num">1</span><div><h2>Choose your seedlings</h2><p>One tray holds 100 seedlings. Availability is updated from the nursery's batches.</p></div></div>
          <div class="form-card-body">
            <div class="order-lines" id="orderLines">${renderOrderLines()}</div>
            <p class="mini-note">${icon('info',13)} Need more than what is shown? Order what is available, then add a note. We will confirm the next batch date.</p>
          </div>
        </section>
        <section class="form-card" style="margin-bottom:14px">
          <div class="form-card-head"><span class="form-step-num">2</span><div><h2>Your details</h2><p>We use these only to confirm and deliver this order.</p></div></div>
          <div class="form-card-body">
            <div class="form-grid">
              <div class="field"><label for="orderName">Full name <span class="req">*</span></label><input class="input" id="orderName" name="name" autocomplete="name" required value="${esc(acct?.name||'')}" placeholder="e.g. Grace Wambui" ${acct?'readonly aria-readonly="true"':''}><span class="field-error">Enter the name we should ask for.</span>${acct?'<div class="hint">From your customer account. <a class="text-link" href="#/account" data-route style="min-height:auto">Change details</a></div>':''}</div>
              <div class="field"><label for="orderPhone">Phone number <span class="req">*</span></label><input class="input" id="orderPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required value="${acct?esc(formatPhone(acct.phone)):''}" placeholder="07XX XXX XXX" ${acct?'readonly aria-readonly="true"':''}><span class="field-error">Use a Kenyan mobile number, e.g. 0712 345 678.</span><div class="hint">${acct?'The phone number on your account. Contact the nursery to change it.':'We use this number to confirm the order and for your status lookup.'}</div></div>
              <div class="field"><label for="orderLocation">Delivery location <span class="req">*</span></label><select class="select" id="orderLocation" name="location" required><option value="">Choose a location</option>${DELIVERY_LOCATIONS.map(l=>`<option value="${esc(l)}" ${acctLocation===l?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="field-error">Choose the nearest delivery point.</span></div>
              <div class="field"><label for="orderDate">Preferred delivery date <span class="req">*</span></label><input class="input" id="orderDate" name="delivery_date" type="date" min="${addDays(todayISO(),2)}" value="${addDays(todayISO(),3)}" required><span class="field-error">Choose a date at least two days from today.</span><div class="hint">We will confirm or suggest the nearest available date.</div></div>
            </div>
            <div class="field"><label for="orderNotes">Notes for the nursery <span style="font-weight:400;color:var(--muted)">(optional)</span></label><textarea class="textarea" id="orderNotes" name="notes" rows="3" maxlength="400" placeholder="Anything we should know? For example: a tray loan, a landmark, or a preferred delivery time."></textarea><div class="hint">If you would like to borrow trays, say how many here. Tray loans are recorded when you collect.</div></div>
            <div class="field" style="margin-bottom:0"><label for="orderConfirm" style="display:flex;gap:9px;align-items:flex-start;font-weight:400;font-size:12px;line-height:1.5"><input id="orderConfirm" name="confirm" type="checkbox" required style="width:17px;height:17px;margin-top:1px;accent-color:var(--green)"><span>I agree that this is an order request. Growtech will confirm availability, the final total and delivery details with me. <span class="req">*</span></span></label><span class="field-error">Please confirm that you understand the order is not final until we reply.</span></div>
          </div>
        </section>
        <div class="form-card">
          <div class="form-card-head"><span class="form-step-num">3</span><div><h2>Send your request</h2><p>We will reply on WhatsApp or by phone to confirm.</p></div></div>
          <div class="form-card-body">
            <div class="loan-period" style="margin-top:0">${icon('tray',22)}<div><strong>Borrowing seedling trays?</strong><span>Tray loans run for ${loanPeriod()} days. Add the number you need to your notes — we will record the loan against this order.</span></div></div>
            <div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:14px"><button class="btn btn-primary" type="submit" style="flex:1;min-height:48px">${icon('leaf',16)} Send order request</button><a class="btn btn-outline" href="#/catalogue" data-route>Back to catalogue</a></div>
            <p class="hint" style="text-align:center;margin-top:9px">${icon('shield',11)} Your details are used only for this order. Read our privacy note in the footer.</p>
          </div>
        </div>
      </form>
      <aside class="summary-card" aria-label="Order summary"><div id="orderSummary">${renderOrderSummary()}</div></aside>
    </div>
  </div>`, 'catalogue');
}
export function renderOrderSuccess(){
  pageTitle('Order received');
  const data = view.orderSuccess;
  if(!data) return renderOrder();
  return publicShell(`<div class="container"><div class="order-success paper">
    <div class="success-mark">${icon('checkCircle',27)}</div>
    <span class="section-kicker" style="justify-content:center">Order request received</span>
    <h1>Thank you, ${esc(data.name.split(' ')[0])}.</h1>
    <p>We have your request for ${esc(data.items)}. The nursery will check availability and message you on ${esc(formatPhone(data.phone))} to confirm the total and delivery.</p>
    <div class="order-code-box"><span>Your order code</span><b>${esc(data.code)}</b><small style="color:var(--muted);font-size:11.5px">Keep this code. Use your phone number and code to check the status.</small></div>
    <div class="btn-row"><a class="btn btn-primary" href="#/track?code=${encodeURIComponent(data.code)}&phone=${encodeURIComponent(data.phone)}" data-route>Track this order ${icon('arrow',15)}</a>${currentCustomer()?`<a class="btn btn-outline" href="#/account" data-route>${icon('user',14)} View in my account</a>`:`<a class="btn btn-outline" href="#/register" data-route>${icon('user',14)} Create an account</a>`}</div>
    <p class="hint" style="margin-top:10px">${currentCustomer()?'This order is linked to your customer account and appears under My account.':'Create a free customer account with this same phone number to keep this order and future tray loans together.'}</p>
    <p class="hint" style="margin-top:18px">Your request is saved on this device for the prototype. In production it is created in Supabase and confirmed by the nursery team.</p>
  </div></div>`, 'catalogue');
}
