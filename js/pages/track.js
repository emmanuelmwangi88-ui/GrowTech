/* ============================================================
   js/pages/track.js
   Order tracking.
   ============================================================ */
import { pageTitle, publicShell } from '../components/public-shell.js';
import { dateLong, dateTime, esc, formatPhone, money, normalisePhone, num, titleCase } from '../core/format.js';
import { icon } from '../core/icons.js';
import { customerOrders, loanStrip, order, orderCustomer, orderLoans, orderTotal, statusBadge, variety } from '../core/selectors.js';
import { currentCustomer, orderEvents } from '../core/store.js';
import { view } from '../core/ui.js';

/* ---- tracking ============================ */
export function trackingTimeline(o){
  if(o.status==='cancelled') return `<div class="cancelled-note">${icon('alertCircle',16)}<span>This order was cancelled. Call or WhatsApp the nursery if you would like to restart it.</span></div>`;
  const stages = [{key:'new',label:'Received'},{key:'confirmed',label:'Confirmed'},{key:'ready',label:'Ready'},{key:'delivered',label:'Delivered'}];
  const idx = stages.findIndex(s=>s.key===o.status);
  return `<div class="timeline">${stages.map((s,i)=>`<div class="timeline-step ${i<idx?'done':''} ${i===idx?'current':''}"><div class="timeline-dot">${i<idx?icon('check',13):i===idx?icon('clock',13):icon('circle',10)}</div><span>${s.label}</span></div>`).join('')}</div>`;
}
export function renderTrack(){
  pageTitle('Track your order');
  const result = view.track;
  const acct = currentCustomer();
  const lastOrder = acct ? customerOrders(acct.id).find(o=>o.status!=='cancelled') : null;
  return publicShell(`
  <div class="container"><div class="track-wrap">
    <div style="text-align:center;margin:8px 0 24px"><span class="section-kicker" style="justify-content:center">Order tracking</span><h1 style="font-size:clamp(31px,4.2vw,46px);letter-spacing:-.045em;margin:12px 0 10px">Where are my seedlings?</h1><p style="color:var(--muted);font-size:14.5px;max-width:48ch;margin:0 auto">Enter the phone number you ordered with and your order code. We only show the order that matches both.</p></div>
    <div class="track-form-card">
      <h2>Check an order</h2><p>Your order code starts with GT- and was shown after you ordered.</p>
      <div class="auth-alert ${view.trackError?'show':''}" role="alert">${icon('alertCircle',15)}<span>${esc(view.trackError)}</span></div>
      <form data-form="track" novalidate>
        ${acct?`<div class="permission-note" style="background:var(--green-50);border-color:color-mix(in srgb,var(--green) 22%,var(--line))">${icon('user',14)}<span>Signed in as <strong>${esc(acct.name)}</strong>. ${lastOrder?`Your latest order <strong>${esc(lastOrder.public_code)}</strong> is filled in below.`:'Your account phone number is filled in for you.'} <a class="text-link" href="#/account" data-route style="min-height:auto">My orders</a></span></div>`:''}
        <div class="field"><label for="trackCode">Order code</label><input class="input" id="trackCode" name="code" placeholder="GT-1042" autocomplete="off" autocapitalize="characters" required value="${esc(result?.order?.public_code||requestedTrackCode()||lastOrder?.public_code||'')}"><span class="field-error">Enter the order code we gave you.</span></div>
        <div class="field"><label for="trackPhone">Phone number</label><input class="input" id="trackPhone" name="phone" type="tel" inputmode="tel" placeholder="0712 345 678" autocomplete="tel" required value="${esc(result?normalisePhone(result.orderPhone):requestedTrackPhone()||(acct?formatPhone(acct.phone):''))}"><span class="field-error">Enter the phone number used for the order.</span></div>
        <button class="btn btn-primary btn-block" type="submit">${icon('search',16)} Check order status</button>
      </form>
      <div class="demo-hint"><strong>Demo order:</strong> try code <code>GT-1042</code> with phone <code>0712 345 678</code>. In production this lookup goes through a restricted database function — phone plus code — never a broad table read.</div>
    </div>
    ${result ? trackingResultMarkup(result) : `<div class="demo-hint" style="max-width:500px;margin:22px auto 0;text-align:center;background:transparent;border-style:solid">Need help with an order? <a class="text-link" href="https://wa.me/254700123456?text=Habari%20Growtech%2C%20I%20need%20help%20tracking%20an%20order." target="_blank" rel="noopener" style="min-height:auto">Message the nursery ${icon('arrow',12)}</a></div>`}
  </div></div>`, 'catalogue');
}
export function requestedTrackCode(){ try{ const params = new URLSearchParams((location.hash.split('?')[1]||'')); return params.get('code')||''; }catch(e){ return ''; } }
export function requestedTrackPhone(){ try{ const params = new URLSearchParams((location.hash.split('?')[1]||'')); const p = params.get('phone')||''; return p?formatPhone(p):''; }catch(e){ return ''; } }
export function trackingResultMarkup(result){
  const {order:o,items,phone} = result;
  const c = orderCustomer(o);
  const loans = orderLoans(o.id);
  return `<div class="track-result">
    <div class="track-result-head"><div><h2>${esc(o.public_code)}</h2><p>Order for ${esc(c?.name||'Growtech customer')} · placed ${dateLong(o.created_at)}</p></div><div style="text-align:right">${statusBadge(o.status)}<p style="margin-top:5px">${money(orderTotal(o))}</p></div></div>
    ${trackingTimeline(o)}
    ${orderEvents(o.id).length?`<details class="order-timeline" style="margin:0 22px 14px"><summary>${icon('activity',11)} What has happened so far (${orderEvents(o.id).length})</summary><ol>${orderEvents(o.id).slice(-6).map(e=>`<li><span class="ot-dot"></span><div><b>${esc(titleCase(e.status))}</b><span>${esc(e.note)}</span><small>${dateTime(e.created_at)}</small></div></li>`).join('')}</ol></details>`:''}
    <div class="track-detail-grid">
      <div class="track-detail"><h3>Your seedlings</h3>
        ${items.map(i=>{ const v=variety(i.variety_id); return `<div class="track-item"><span>${esc(v?.short_name||'Seedlings')} · ${num(i.quantity_trays??Math.round(i.quantity/100))} tray(s)</span><b>${money((i.quantity_trays??i.quantity/100)*i.unit_price)}</b></div>`;}).join('')}
        <div class="track-item" style="border-top:1px solid var(--line);border-bottom:0;margin-top:6px;padding-top:10px"><span style="font-weight:600">Total</span><b>${money(orderTotal(o))}</b></div>
        <div class="track-item" style="border-bottom:0"><span>Payment</span><b>${esc(o.payment_status==='paid'?'Paid':o.payment_status==='deposit'?'Deposit paid':'Not yet paid')}</b></div>
      </div>
      <div class="track-detail"><h3>Delivery</h3>
        <div class="track-meta">
          <div><span>Location</span><b>${esc(o.delivery_location)}</b></div>
          <div><span>${o.status==='delivered'?'Delivered on':'Expected'}</span><b>${dateLong(o.delivery_date)}</b></div>
          <div><span>Phone</span><b>${esc(formatPhone(phone))}</b></div>
          ${loans.length?`<div><span>Seedling trays on loan</span><b style="display:flex;justify-content:flex-end;gap:4px;align-items:center;flex-wrap:wrap">${loanStrip(loans[0])}<span style="font-size:11px;color:var(--muted)">${loans.length} loan${loans.length===1?'':'s'}</span></b></div>`:''}
        </div>
        ${loans.length?`<p class="hint" style="margin-top:10px">${icon('tray',12)} ${loans[0].date_returned?'Trays recorded as returned.':'Due back '+dateLong(loans[0].due_date)+'.'}</p>`:''}
      </div>
    </div>
    <div class="track-foot">${icon('info',13)} This lookup needs both the order code and the phone number on the order. If you changed your number, message us and we will help. ${o.status==='ready'?'Your seedlings are ready for collection or delivery.':''}</div>
  </div>`;
}
