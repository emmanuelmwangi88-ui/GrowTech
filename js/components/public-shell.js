/* ============================================================
   js/components/public-shell.js
   Public header, footer, page hero, stock pill and variety card.
   ============================================================ */
import { esc, money, num } from '../core/format.js';
import { icon } from '../core/icons.js';
import { varietyAvailability } from '../core/selectors.js';
import { currentCustomer, customerNotifications, db } from '../core/store.js';
import { view } from '../core/ui.js';

/* ---- shared public components ============================ */
export function brandMark(){ return `<span class="brand-mark" aria-hidden="true">${'<i></i>'.repeat(9)}</span>`; }
export function logo(link='#/'){
  return `<a class="brand" href="${link}" data-route aria-label="Growtech Nurseries home">${brandMark()}<span class="brand-word"><b>growtech</b><small>nurseries</small></span></a>`;
}
export function themeIcon(){ return document.documentElement.dataset.theme==='dark' ? icon('sun',18) : icon('moon',18); }
export function themeButton(){
  return `<button class="theme-toggle" type="button" data-action="toggle-theme" aria-label="Switch to ${document.documentElement.dataset.theme==='dark'?'light':'dark'} mode" title="Switch colour mode">${themeIcon()}</button>`;
}
export function topNote(){
  return `<div class="top-note"><div class="container"><span>${icon('leaf',13)} Grown in Kiambu, Kenya · Delivered across Nairobi &amp; Kiambu</span><span class="top-note-links"><strong>Order today,</strong> we confirm on WhatsApp &nbsp;·&nbsp; <a href="tel:+254700123456">${icon('phone',12)} +254 700 123 456</a></span></div></div>`;
}
export function publicHeader(active){
  const links = [['home','Home','#/'],['catalogue','Seedlings','#/catalogue'],['tray-lending','Tray lending','#/tray-lending'],['about','About us','#/about'],['contact','Contact','#/contact']];
  const c = currentCustomer();
  const notes = c ? customerNotifications(c) : [];
  const firstName = c ? c.name.split(' ')[0] : '';
  return `<header class="site-header"><div class="container">
    ${logo()}
    <nav class="site-nav" aria-label="Main navigation">${links.map(([key,label,href])=>`<a href="${href}" data-route ${active===key?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
    <div class="header-actions">
      <a class="header-staff-link hide-mob" href="#/staff/dashboard" data-route>${icon('lock',13)} Staff</a>
      ${c?`<a class="account-link signed-in hide-mob" href="#/account" data-route>${icon('user',14)} ${c.is_demo?'Demo · ':''}${esc(firstName)}</a>
        <a class="account-bell hide-mob" href="#/account" data-route aria-label="Your account and order notifications${notes.length?`, ${notes.length} unread updates`:''}">${icon('bell',16)}${notes.length?`<span class="bell-count">${notes.length}</span>`:''}</a>`
      :`<a class="account-link hide-mob" href="#/login" data-route>${icon('user',14)} Customer login</a>`}
      <a class="btn btn-primary btn-sm header-desktop-btn" href="#/order" data-route>${icon('leaf',15)} Order seedlings</a>
      ${themeButton()}
      <button class="icon-btn menu-toggle" type="button" data-action="toggle-mobile-menu" aria-expanded="${view.mobileMenu?'true':'false'}" aria-controls="mobileNav" aria-label="Open menu">${view.mobileMenu?icon('close',19):icon('menu',19)}</button>
    </div>
  </div>
  <div class="mobile-nav ${view.mobileMenu?'open':''}" id="mobileNav">
    <div class="container">
      ${links.map(([key,label,href])=>`<a href="${href}" data-route ${active===key?'aria-current="page"':''}>${label}${icon('chevronRight',15)}</a>`).join('')}
      <a class="mobile-cta" href="#/order" data-route>${icon('leaf',16)} Order seedlings</a>
      ${c?`<a href="#/account" data-route>${icon('user',15)} My account${notes.length?` · ${notes.length} update${notes.length===1?'':'s'}`:''}${icon('chevronRight',15)}</a>`
      :`<a href="#/login" data-route>${icon('user',15)} Customer login${icon('chevronRight',15)}</a>`}
      <a href="#/staff/dashboard" data-route class="mobile-staff">${icon('lock',13)} Staff dashboard</a>
    </div>
  </div></header>`;
}
export function publicFooter(){
  return `<footer class="site-footer">
    <div class="container">
      <div class="footer-top">
        <div class="footer-about-col">
          ${logo()}
          <p class="footer-about">Vegetable seedlings raised with care in Kiambu — and seedling trays that come back to the nursery, so every farmer's costs stay low.</p>
          <div class="footer-contact">
            <a href="https://wa.me/254700123456" target="_blank" rel="noopener">${icon('whatsapp',14)} WhatsApp +254 700 123 456</a><br>
            <a href="tel:+254700123456">${icon('phone',14)} +254 700 123 456</a><br>
            <a href="mailto:hello@growtechnurseries.co.ke">${icon('mail',14)} hello@growtechnurseries.co.ke</a>
          </div>
        </div>
        <div class="footer-col"><h4>Visit &amp; order</h4>
          <a href="#/catalogue" data-route>Seedling catalogue</a>
          <a href="#/order" data-route>Place an order</a>
          <a href="#/track" data-route>Track your order</a>
          <a href="#/account" data-route>My account</a>
          <a href="#/tray-lending" data-route>Tray lending</a>
        </div>
        <div class="footer-col"><h4>Nursery</h4>
          <a href="#/about" data-route>About Growtech</a>
          <a href="#/contact" data-route>Contact &amp; directions</a>
          <a href="#/contact" data-route>Opening hours</a>
          <a href="#/notes" data-route>Build &amp; security notes</a>
        </div>
        <div class="footer-col"><h4>Staff</h4>
          <a href="#/staff/login" data-route>Staff login</a>
          <a href="#/staff/dashboard" data-route>Dashboard</a>
          <a href="#/account" data-route data-action="demo-customer-account">${icon('user',12)} Demo customer account</a>
          <a href="tel:+254700123456">Call the nursery</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} Growtech Nurseries · Kiambu, Kenya</span>
        <span class="footer-note">${icon('shield',12)} Prices in Kenyan shillings · Demo data saved in this browser</span>
        <a href="#/notes" data-route>How this prototype is built</a>
      </div>
    </div>
  </footer>`;
}
export function publicShell(content,active=''){
  // The footer is a directory, not a page ending. It appears only where it helps
  // someone decide where to go next. Catalogue, product, checkout, tracking,
  // account and Contact already carry their own useful next steps.
  const showFooter = ['home','about'].includes(active);
  return `${topNote()}${publicHeader(active)}<main id="main" class="public-main">${content}</main>${showFooter?publicFooter():''}
  <a class="whatsapp-fab" href="https://wa.me/254700123456?text=Habari%20Growtech%2C%20I%27d%20like%20to%20ask%20about%20seedlings." target="_blank" rel="noopener" aria-label="Chat with Growtech on WhatsApp">${icon('whatsapp',18)} WhatsApp us</a>`;
}
export function pageTitle(title){ setTimeout(()=>{ document.title = title ? `${title} · Growtech Nurseries` : 'Growtech Nurseries — Strong seedlings, ready for your shamba'; },0); }
export function stockPill(a){
  if(a.qty<=0){
    const growing = db.batches.some(b=>b.variety_id&&b.variety_id===a.varietyId&&b.status==='growing');
    return growing
      ? `<span class="stock-pill soon">Growing · reserve</span>`
      : `<span class="stock-pill sold">Sold out</span>`;
  }
  if(a.status==='low') return `<span class="stock-pill low">Low stock</span>`;
  return `<span class="stock-pill ready">Ready now</span>`;
}
export function varietyCard(v,index=0,compact=false){
  const a = varietyAvailability(v);
  const fullTrays = Math.floor(a.qty / (Number(v.tray_capacity)||100));
  const shown = Math.min(fullTrays,compact?12:24);
  const spare = fullTrays-shown;
  const tallyStates = Array.from({length:shown},()=>a.status==='low'?'low':'good');
  const tally = fullTrays
    ? `${tallyStates.map(s=>`<i class="${s}"></i>`).join('')}${spare>0?`<i class="more">+${spare}</i>`:''}`
    : `<i class="none"></i>`;
  const sold = a.qty<=0;
  const orderHref = sold ? '#/contact' : `#/order?v=${esc(v.id)}`;
  const orderLabel = compact ? (sold ? 'Ask stock' : 'Order') : (sold ? 'Ask about stock' : 'Order trays');
  const notesLabel = compact ? 'Notes' : 'Growing notes';
  return `<article class="variety-card ${compact?'variety-card-compact':''}">
    <a class="variety-photo" href="#/variety/${esc(v.id)}" data-route aria-label="View ${esc(v.name)} details" tabindex="-1">
      <img src="${esc(v.photo_url)}" alt="${esc(v.short_name)} seedlings at Growtech Nurseries" width="900" height="675" loading="${index<2?'eager':'lazy'}" decoding="async">
    </a>
    <div class="variety-body">
      <div class="variety-topline"><span class="tray-unit">${esc(v.tray_capacity)} / tray</span>${stockPill({...a,varietyId:v.id})}</div>
      <h3><a href="#/variety/${esc(v.id)}" data-route>${esc(v.name)}</a></h3>
      <p class="variety-desc">${esc(v.description)}</p>
      <div class="variety-specs">
        <div class="spec-price"><b>${money(v.price_per_tray)}</b><span>/ tray</span><em>${money(v.price_per_seedling)} / seedling</em></div>
        ${compact?'':`<div class="spec-row"><span>Spacing</span><b>${esc(v.growing_notes.spacing)}</b></div>`}
        <div class="spec-row"><span>Transplant</span><b>${esc(v.growing_notes.days_to_transplant)}</b></div>
      </div>
      <div class="variety-stock">
        <div class="stock-tally" role="img" aria-label="${fullTrays?`${fullTrays} full trays of ${esc(v.short_name)} are ready`:sold?'No trays ready right now':'No full trays ready'}">${tally}</div>
        <p>${fullTrays?`<b>${num(fullTrays)} tray${fullTrays===1?'':'s'}</b> (${num(a.qty)} seedlings) ready`:`<b>No trays ready.</b> Ask about the next batch.`}</p>
      </div>
      <div class="variety-actions">
        <a class="btn ${sold?'btn-outline':'btn-primary'}" href="${orderHref}" data-route ${sold?'':`data-preselect="${esc(v.id)}"`} aria-label="${esc(orderLabel)} ${esc(v.short_name)}">${orderLabel}</a>
        <a class="btn btn-outline" href="#/variety/${esc(v.id)}" data-action="open-growing-notes" data-id="${esc(v.id)}" aria-label="Read growing notes for ${esc(v.short_name)}">${notesLabel}</a>
      </div>
    </div>
  </article>`;
}
export function pageHero(kicker,title,lede,breadcrumb=''){
  return `<div class="page-head"><div class="container">
    ${breadcrumb?`<nav class="breadcrumb" aria-label="Breadcrumb">${breadcrumb}</nav>`:''}
    <span class="section-kicker">${esc(kicker)}</span>
    <h1>${title}</h1>
    <p class="lede">${lede}</p>
  </div></div>`;
}
