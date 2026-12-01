/* ============================================================
   js/pages/account.js
   Customer sign-in, registration and account dashboard.
   ============================================================ */
import { pageTitle, publicShell } from '../components/public-shell.js';
import { LOCATIONS } from '../core/constants.js';
import { dateLong, dateTime, esc, formatPhone, initials, money, normalisePhone, titleCase } from '../core/format.js';
import { isCloud } from '../core/cloud.js';
import { icon } from '../core/icons.js';
import { customerLoans, customerOrders, loanGood, loanStatus, loanStrip, orderItems, orderLoans, orderTotal, statusBadge, trayStrip, variety } from '../core/selectors.js';
import { currentCustomer, customerNotifications, depositEventsFor, depositHeldForCustomer, orderEvents, requestForOrder } from '../core/store.js';

/* ---- customer login + account ============================ */
export function customerAuthAside(mode='login'){
  const notes = [
    ['receipt','See every order in one place','Track your order from received to delivered, with the exact trays and total.'],
    ['bell','Follow-up that reaches you','Tell us whether to send updates by SMS or WhatsApp. Your preference is kept on your customer record.'],
    ['tray','Your tray loans, clearly shown','See trays still out, the return date and any damage recorded.'],
    ['users','Nothing tied to a guess','Your account is linked to your phone number, so staff know exactly whose order they are preparing.']
  ];
  return `<aside class="account-auth-aside">
    <span class="eyebrow"><span class="dot"></span>Customer account</span>
    <h2>${mode==='register'?'Your nursery record, in your pocket.':'Know exactly where your seedlings are.'}</h2>
    <p>One place for orders, tray loans and the follow-up details you have agreed with the nursery.</p>
    <ul class="account-benefits">${notes.map(([ic,t,copy])=>`<li><span class="ab-icon">${icon(ic,12)}</span><span><strong style="color:#fff;font-weight:600">${t}</strong><br>${copy}</span></li>`).join('')}</ul>
    <div class="auth-tray-card">
      <div class="small">Tray watch · your account</div>
      ${trayStrip(['out','out','out','good','good','good','damaged'],'tray-lg','Three trays out, three returned in good shape and one damaged')}
      <div class="legend"><span><i></i> out</span><span><i class="g"></i> good</span><span><i class="r"></i> damaged</span></div>
    </div>
    <p class="auth-aside-signin">${mode==='register'?'Already have an account?':'First time here?'} <a href="${mode==='register'?'#/login':'#/register'}" data-route>${mode==='register'?'Sign in':'Create a customer account'}</a></p>
  </aside>`;
}
export function renderCustomerLogin(){
  pageTitle('Customer login');
  const c = currentCustomer();
  return publicShell(`<div class="container"><div class="account-auth-wrap">
    <div class="account-auth-card">
      <span class="section-kicker">Customer account</span>
      <h1>Sign in to your seedlings.</h1>
      <p class="auth-sub">Use the email and password on your Growtech customer account. Ordering as a guest still works — an account simply keeps everything together.</p>
      <button class="demo-launch" type="button" data-action="demo-customer-account">
        <span class="dl-icon">${icon('user',17)}</span>
        <span class="dl-copy"><b>Try a demo customer account</b><span>One click signs you in as Grace Wambui, with a live order, tray loans and a request for staff.</span></span>
        <span class="dl-go">${icon('arrow',15)}</span>
      </button>
      ${c?`<div class="permission-note">${icon('checkCircle',15)}<span>You are already signed in as <strong>${esc(c.name)}</strong>. <a class="text-link" href="#/account" data-route style="min-height:auto">Open my account ${icon('arrow',12)}</a></span></div>`:''}
      <div class="form-error" id="customerLoginError" role="alert"></div>
      <form data-form="customer-login" novalidate>
        <div class="field"><label for="custEmail">Email address</label><input class="input" type="email" id="custEmail" name="email" autocomplete="email" required placeholder="you@example.com"><span class="field-error">Enter the email on your account.</span></div>
        <div class="field"><label for="custPassword">Password</label><input class="input" type="password" id="custPassword" name="password" autocomplete="current-password" required placeholder="Your password"><span class="field-error">Enter your password.</span></div>
        <button class="btn btn-primary btn-block" type="submit">${icon('user',16)} Sign in to my account</button>
      </form>
      <div class="account-auth-links"><a href="#/register" data-route>Create a customer account</a><a href="https://wa.me/254700123456?text=Habari%2C%20I%20need%20help%20with%20my%20Growtech%20customer%20account." target="_blank" rel="noopener">Forgot password?</a></div>
      <div class="auth-demo">
        <div class="demo-head">${icon('key',13)} Demo customer accounts</div>
        <div class="demo-accounts">
          <button class="demo-account" type="button" data-action="customer-demo-login" data-email="grace@example.com"><b>Grace Wambui</b><span>grace@example.com · growtech</span></button>
          <button class="demo-account" type="button" data-action="customer-demo-login" data-email="peter@example.com"><b>Peter Kariuki</b><span>peter@example.com · growtech</span></button>
        </div>
        <p class="hint" style="margin-top:8px">${isCloud()
          ? 'Your account is secured by Supabase Auth and is separate from nursery staff access. No M-Pesa PIN is ever requested.'
          : 'Prototype accounts only. Add your Supabase keys in <code>js/config/supabase.config.js</code> to use real accounts. No M-Pesa PIN is ever requested.'}</p>
      </div>
    </div>
    ${customerAuthAside('login')}
  </div></div>`, 'account');
}
export function renderCustomerRegister(){
  pageTitle('Create a customer account');
  return publicShell(`<div class="container"><div class="account-auth-wrap">
    <div class="account-auth-card">
      <span class="section-kicker">New customer account</span>
      <h1>Keep your orders together.</h1>
      <p class="auth-sub">Use the same phone number you order with. If we already have your record, your past orders will appear in your account.</p>
      <div class="form-error" role="alert"></div>
      <form data-form="customer-register" novalidate>
        <div class="field"><label for="regName">Full name</label><input class="input" id="regName" name="name" autocomplete="name" maxlength="80" required placeholder="e.g. Grace Wambui"><span class="field-error">Enter your full name.</span></div>
        <div class="form-grid">
          <div class="field"><label for="regPhone">Phone number</label><input class="input" id="regPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="07XX XXX XXX"><span class="field-error">Use a Kenyan mobile number.</span></div>
          <div class="field"><label for="regLocation">Location</label><select class="select" id="regLocation" name="location" required><option value="">Choose a location</option>${LOCATIONS.map(l=>`<option value="${esc(l)}">${esc(l)}</option>`).join('')}</select><span class="field-error">Choose your nearest location.</span></div>
        </div>
        <div class="field"><label for="regEmail">Email address</label><input class="input" type="email" id="regEmail" name="email" autocomplete="email" required placeholder="you@example.com"><span class="field-error">Enter an email not already used by another account.</span></div>
        <div class="field"><label for="regPassword">Password</label><input class="input" type="password" id="regPassword" name="password" autocomplete="new-password" minlength="6" required placeholder="At least 6 characters"><span class="field-error">Use at least 6 characters.</span><div class="hint">You will use this password to see your orders and tray loans.</div></div>
        <div class="field"><label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;font-size:11.5px;line-height:1.5"><input type="checkbox" name="whatsapp_updates" checked style="width:17px;height:17px;margin-top:1px;accent-color:var(--green)"><span>Send order and tray reminders by WhatsApp.</span></label></div>
        <div class="field"><label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;font-size:11.5px;line-height:1.5"><input type="checkbox" name="sms_updates" checked style="width:17px;height:17px;margin-top:1px;accent-color:var(--green)"><span>Send me SMS updates as well.</span></label></div>
        <div class="field"><label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;font-size:11.5px;line-height:1.5"><input type="checkbox" name="terms" required style="width:17px;height:17px;margin-top:1px;accent-color:var(--green)"><span>I agree Growtech may use these details to prepare and follow up my orders. <span class="req">*</span></span></label><span class="field-error">Please agree before creating the account.</span></div>
        <button class="btn btn-primary btn-block" type="submit">${icon('user',16)} Create my account</button>
      </form>
      <div class="account-auth-links"><a href="#/login" data-route>I already have an account</a><a href="#/order" data-route>Continue as a guest</a></div>
      <p class="hint" style="margin-top:10px">${icon('shield',11)} Customer accounts are separate from staff access. In production this is Supabase Auth with its own role; a customer can never see the staff dashboard.</p>
    </div>
    ${customerAuthAside('register')}
  </div></div>`, 'account');
}
export function accountOrderMarkup(o){
  const items = orderItems(o.id);
  const loans = orderLoans(o.id);
  const c = currentCustomer();
  const events = orderEvents(o.id).slice(-4);
  const reqs = requestForOrder(o.id);
  return `<article class="account-order">
    <div class="account-order-head"><div><b>${esc(o.public_code)}</b><span>Placed ${dateLong(o.created_at)} · ${esc(o.delivery_location)}</span></div><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${statusBadge(o.status)}<span class="status status-${o.payment_status==='paid'?'paid':o.payment_status==='deposit'?'deposit':'unpaid'}">${o.payment_status==='paid'?'Paid':o.payment_status==='deposit'?'Deposit paid':'Not paid'}</span></div></div>
    <div class="account-order-items">${items.map(i=>{const v=variety(i.variety_id);const trays=Number(i.quantity_trays??i.quantity/100);return `<div><span>${esc(v?.short_name||'Seedlings')} · ${trays} tray${trays===1?'':'s'}</span><b>${money(trays*Number(i.unit_price))}</b></div>`;}).join('')}<div style="border-top:1px dashed var(--line);padding-top:4px;margin-top:2px"><span style="font-weight:600;color:var(--ink)">Order total</span><b style="color:var(--ink);font-weight:700">${money(orderTotal(o))}</b></div></div>
    <div class="account-order-meta"><span>${icon('calendar',11)} ${o.status==='delivered'?'Delivered':'Delivery'} ${dateLong(o.delivery_date)}</span><span>${icon('pin',11)} ${esc(o.delivery_location)}</span>${loans.length?`<span>${icon('tray',11)} ${loans.reduce((s,l)=>s+Number(l.trays_issued),0)} trays on loan</span>`:''}</div>
    ${events.length?`<details class="order-timeline"><summary>${icon('activity',11)} Activity (${events.length})</summary><ol>${events.map(e=>`<li><span class="ot-dot"></span><div><b>${esc(titleCase(e.status))}</b><span>${esc(e.note)}</span><small>${dateTime(e.created_at)} · ${esc(e.actor)}</small></div></li>`).join('')}</ol></details>`:''}
    ${reqs.length?`<div class="request-chip ${reqs[0].status}">${icon(reqs[0].status==='open'?'clock':'checkCircle',11)} ${reqs[0].status==='open'?'Request sent':'Request resolved'} · ${esc(reqs[0].type)}${reqs[0].staff_note?` — ${esc(reqs[0].staff_note)}`:''}</div>`:''}
    <div class="account-order-actions">
      <a class="btn btn-outline" href="#/track?code=${encodeURIComponent(o.public_code)}&phone=${encodeURIComponent(c?normalisePhone(c.phone):'')}" data-route>${icon('search',12)} Track order</a>
      ${!['delivered','cancelled'].includes(o.status)?`<button class="btn btn-outline" type="button" data-action="customer-request-order" data-id="${esc(o.id)}">${icon('bell',12)} Request a change</button>`:''}
      <button class="btn btn-outline" type="button" data-action="print-order" data-id="${esc(o.id)}">${icon('file',12)} Print slip</button>
      <button class="btn btn-primary" type="button" data-action="account-reorder" data-id="${esc(o.id)}">${icon('receipt',12)} Order again</button>
      <a class="btn btn-outline" href="https://wa.me/254700123456?text=${encodeURIComponent(`Habari Growtech, I'd like to follow up order ${o.public_code}.`)}" target="_blank" rel="noopener">${icon('whatsapp',12)} Ask about this</a>
    </div>
  </article>`;
}
export function renderAccount(){
  if(!currentCustomer()) return renderCustomerLogin();
  const c = currentCustomer();
  const orders = customerOrders(c.id);
  const active = orders.filter(o=>!['delivered','cancelled'].includes(o.status));
  const past = orders.filter(o=>['delivered','cancelled'].includes(o.status));
  const loans = customerLoans(c.id);
  const notes = customerNotifications(c);
  pageTitle('My account');
  return publicShell(`
  <div class="container"><div class="account-page">
    ${c.is_demo?`<div class="demo-mode-banner">
      <span class="dmb-icon">${icon('play',17)}</span>
      <div class="dmb-copy"><span class="dmb-kicker">Demo customer account</span><b>You're exploring ${esc(c.name)}'s account.</b><p>This is sample data saved in this browser. Try the actions below — nothing is sent to a real customer.</p></div>
      <div class="dmb-actions">
        <button class="btn btn-primary btn-sm" type="button" data-action="demo-request-change">${icon('bell',12)} Request a change</button>
        <button class="btn btn-outline btn-sm" type="button" data-action="demo-view-trays">${icon('tray',12)} View tray loans</button>
        ${active[0]?`<button class="btn btn-outline btn-sm" type="button" data-action="print-order" data-id="${esc(active[0].id)}">${icon('file',12)} Print order slip</button>`:''}
        <button class="btn btn-outline btn-sm" type="button" data-action="customer-logout">${icon('logout',12)} Exit demo</button>
      </div>
    </div>`:''}
    <div class="account-head">
      <span class="account-avatar">${esc(initials(c.name))}</span>
      <div class="account-id"><span class="section-kicker">Customer account</span><h1>Habari, ${esc(c.name.split(' ')[0])}.</h1><p>${esc(formatPhone(c.phone))} · ${esc(c.location)} · ${esc(c.email)}</p></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><a class="btn btn-primary" href="#/catalogue" data-route>${icon('leaf',14)} Order seedlings</a><button class="btn btn-outline" type="button" data-action="customer-logout">${icon('logout',14)} Sign out</button></div>
    </div>
    <div class="account-grid">
      <div class="account-col">
        <section class="account-card" aria-labelledby="accountUpdates">
          <div class="account-card-head"><h2 id="accountUpdates">${icon('bell',15)} Your updates${notes.length?` <span class="count-pill">${notes.length}</span>`:''}</h2><a href="#/contact" data-route>Contact nursery ${icon('arrow',11)}</a></div>
          <div class="account-card-body">
            ${notes.length?notes.map(n=>`<div class="account-notification ${n.tone==='warn'?'warn':''}"><span class="nt-icon">${icon(n.tone==='warn'?'alertCircle':n.tone==='good'?'checkCircle':'bell',14)}</span><div><strong>${esc(n.title)}</strong><p>${esc(n.copy)}</p><a class="nt-action" href="${n.action}" ${n.action.startsWith('http')?'target="_blank" rel="noopener"':'data-route'}>${esc(n.actionLabel)} ${icon('arrow',10)}</a></div></div>`).join('')
            :`<div class="account-empty"><div class="empty-icon">${icon('checkCircle',18)}</div><h3>No updates needed right now.</h3><p>When your order is confirmed or a tray loan is near its return date, the update appears here. We also use the contact preferences you set below.</p><a class="btn btn-outline btn-sm" href="#/order" data-route>Place an order</a></div>`}
          </div>
        </section>
        <section class="account-card" aria-labelledby="accountOrders">
          <div class="account-card-head"><h2 id="accountOrders">${icon('receipt',15)} Your orders <span class="count-pill">${orders.length}</span></h2><a href="#/catalogue" data-route>Order again ${icon('arrow',11)}</a></div>
          <div class="account-card-body">
            ${active.length?`<p class="hint" style="margin:0 0 9px">${active.length} active order${active.length===1?'':'s'}. Follow up or check the nursery's current status.</p>${active.map(accountOrderMarkup).join('')}`:''}
            ${past.length?`<details ${active.length?'':'open'} style="margin-top:${active.length?'12px':'0'}"><summary style="cursor:pointer;font-size:11.5px;font-weight:600;color:var(--muted);min-height:36px;display:flex;align-items:center">Past orders (${past.length})</summary><div style="margin-top:8px">${past.map(accountOrderMarkup).join('')}</div></details>`:''}
            ${!orders.length?`<div class="account-empty"><div class="empty-icon">${icon('receipt',18)}</div><h3>No orders on this account yet.</h3><p>Ordering while signed in links the order to your customer record, so staff know exactly whose seedlings to prepare.</p><a class="btn btn-primary btn-sm" href="#/order" data-route>Order seedlings</a></div>`:''}
          </div>
        </section>
      </div>
      <div class="account-col">
        <section class="account-card" id="accountTraysCard" aria-labelledby="accountTrays">
          <div class="account-card-head"><h2 id="accountTrays">${icon('tray',15)} Your tray loans</h2><span class="count-pill">${money(depositHeldForCustomer(c.id))} held</span></div>
          <div class="account-card-body">
            ${loans.length?loans.map(l=>{const st=loanStatus(l);const held=depositEventsFor(l.id).reduce((s,e)=>s+(e.type==='received'?e.amount:e.type==='retained'||e.type==='refunded'?-e.amount:0),0);return `<div class="account-tray"><div class="account-tray-top"><b>${l.trays_issued} trays · ${esc(l.loan_reference||l.id.replace('loan-','L-'))}</b>${statusBadge(st)}</div>${loanStrip(l)}<p class="${st==='overdue'?'warn':''}">${st==='returned'?`Returned ${dateLong(l.date_returned)} · ${loanGood(l)} in good shape${Number(l.trays_damaged||0)?` · ${Number(l.trays_damaged)} damaged`:''}`:st==='overdue'?`Was due ${dateLong(l.due_date)}. Call the nursery to agree a return day.`:`Due back ${dateLong(l.due_date)} · keep them dry and stacked.`}</p><div class="account-tray-foot"><span>${held>0?`Deposit held: <b>${money(held)}</b>`:'No deposit held'}</span><button class="table-action" type="button" data-action="print-loan" data-id="${esc(l.id)}">${icon('file',11)} Slip</button></div></div>`;}).join('')
            :`<div class="account-empty"><div class="empty-icon">${icon('tray',18)}</div><h3>No tray loans on your account.</h3><p>Trays you borrow are logged here with a due date, so you always know what is expected back.</p></div>`}
            <p class="hint" style="margin-top:9px">${icon('info',11)} Damaged or missing trays are recorded at the counter. Ask staff if a count looks wrong.</p>
          </div>
        </section>
        <section class="account-card account-profile" aria-labelledby="accountDetails">
          <div class="account-card-head"><h2 id="accountDetails">${icon('settings',15)} Your details</h2></div>
          <div class="account-card-body">
            <div class="form-error" role="alert"></div>
            <form data-form="customer-profile" novalidate>
              <div class="field"><label for="profName">Full name</label><input class="input" id="profName" name="name" maxlength="80" value="${esc(c.name)}" required><span class="field-error">Enter your full name.</span></div>
              <div class="field"><label for="profPhone">Phone number</label><input class="input" id="profPhone" value="${esc(formatPhone(c.phone))}" readonly aria-readonly="true"><div class="hint">Contact the nursery to change this number — it links your past orders.</div></div>
              <div class="field"><label for="profLocation">Location</label><select class="select" id="profLocation" name="location">${LOCATIONS.map(l=>`<option value="${esc(l)}" ${c.location===l?'selected':''}>${esc(l)}</option>`).join('')}</select></div>
              <div class="field"><label for="profEmail">Email</label><input class="input" id="profEmail" value="${esc(c.email)}" readonly aria-readonly="true"></div>
              <label class="check-row"><input type="checkbox" name="whatsapp_updates" ${c.whatsapp_updates?'checked':''}><span>WhatsApp updates about orders and tray returns.</span></label>
              <label class="check-row"><input type="checkbox" name="sms_updates" ${c.sms_updates?'checked':''}><span>SMS updates to ${esc(formatPhone(c.phone))}.</span></label>
              <button class="btn btn-primary btn-block" type="submit">${icon('check',14)} Save my details</button>
            </form>
          </div>
        </section>
        <div class="account-help">${icon('info',14)}<b>Need a hand?</b>Call or WhatsApp the nursery on <a href="tel:+254700123456">+254 700 123 456</a>. Quote your order code and we can check the loading bay, tray count or payment.</div>
      </div>
    </div>
  </div></div>`, 'account');
}
