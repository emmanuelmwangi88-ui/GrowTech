/* ============================================================
   js/pages/home.js
   Home page.
   ============================================================ */
import { pageTitle, publicShell, varietyCard } from '../components/public-shell.js';
import { dateShort, esc, num, todayISO } from '../core/format.js';
import { icon } from '../core/icons.js';
import { activeVarieties, loanPeriod, trayStrip, varietyAvailability, varietyAvailable } from '../core/selectors.js';
import { currentCustomer } from '../core/store.js';

/* ---- home ============================ */
export function renderHome(){
  pageTitle('');
  const available = activeVarieties().slice(0,4);
  const totalSeedlings = activeVarieties().reduce((s,v)=>s+varietyAvailable(v.id),0);
  const ready = activeVarieties().filter(v=>varietyAvailability(v).status==='available');
  const heroThumbs = ready.slice(0,3);
  return publicShell(`
  <section class="hero"><div class="container"><div class="hero-grid">
    <div class="hero-copy">
      <span class="eyebrow"><span class="dot"></span>Grown in Kiambu · Ready for your shamba</span>
      <h1>Strong seedlings. <em>A fair start.<svg viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 7c40-4 96-6 196-3" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/></svg></em></h1>
      <p class="hero-lede">Healthy, hardened-off vegetable seedlings for Kenyan farmers. Order by the tray — and borrow seedling trays when you need them. We track every tray until it comes home.</p>
      <div class="hero-ctas">
        <a href="#/order" class="btn btn-primary" data-route>Order seedlings ${icon('arrow',16)}</a>
        <a href="#/catalogue" class="btn btn-outline" data-route>See what's ready</a>
      </div>
      <div class="hero-proof">
        <span>${icon('checkCircle',15)} 100 seedlings per tray</span>
        <span>${icon('truck',15)} Nairobi &amp; Kiambu delivery</span>
        <span>${icon('tray',15)} ${loanPeriod()}-day tray loans</span>
      </div>
      ${currentCustomer()?`<div class="demo-entry already-in"><span class="de-icon">${icon('user',16)}</span><div><b>You're signed in as ${esc(currentCustomer().name)}.</b><span>Open your orders, tray loans and change requests.</span></div><a class="btn btn-outline btn-sm" href="#/account" data-route>My account ${icon('arrow',12)}</a></div>`
      :`<div class="demo-entry"><span class="de-icon">${icon('user',16)}</span><div><b>Want to see the customer side?</b><span>Open a readymade demo account with orders, tray loans and a change request.</span></div><button class="btn btn-outline btn-sm" type="button" data-action="demo-customer-account">${icon('play',11)} Open demo account</button></div>`}
    </div>
    <div class="hero-visual">
      <div class="hero-photo">
        <img src="assets/img/pexels-7156429-900x900.jpg" alt="A nursery worker checking healthy seedlings in a propagation tray" width="900" height="900" fetchpriority="high" decoding="async">
        <span class="hero-photo-tag"><i></i>Open today · 7am–5pm</span>
      </div>
      <div class="hero-float hero-trays">
        <span class="tiny-label">Trays, tracked</span>
        ${trayStrip(['out','out','out','good','good','damaged','out','out'],'tray-lg','A row of seedling trays: three out, two returned in good shape, one damaged and two out')}
        <p><b>Every tray</b> has a way home. Linked to the order and the farmer.</p>
      </div>
      <div class="hero-float hero-ready">
        <div class="hero-ready-head"><b>Ready this week</b><span>${ready.length} in stock</span></div>
        ${heroThumbs.map(v=>`<div class="hero-ready-row"><span>${esc(v.short_name)}</span><b>${num(varietyAvailable(v.id))} <small style="font-weight:400;color:var(--muted)">seedlings</small></b></div>`).join('')}
        <div class="hero-ready-foot">${icon('calendar',12)} Updated ${dateShort(todayISO())} · ask us for today's count</div>
      </div>
    </div>
  </div></div></section>

  <section class="section-tight"><div class="container">
    <div class="stat-band">
      <div class="band-item"><b>${activeVarieties().length}</b><span>vegetable varieties in the nursery</span><div class="band-tray">${trayStrip(['good','good','good','good','good','good'],'','Six healthy trays in stock')}</div></div>
      <div class="band-item"><b>${num(totalSeedlings)}</b><span>seedlings available this week</span></div>
      <div class="band-item"><b>${loanPeriod()} days</b><span>standard seedling tray loan</span></div>
      <div class="band-item"><b>100</b><span>seedlings in every tray</span></div>
    </div>
  </div></section>

  <section class="section" id="available"><div class="container">
    <div class="section-head">
      <div><span class="section-kicker">In the nursery now</span><h2>Seedlings that are ready to plant.</h2><p>Counts come from our sowing batches. If you need a larger quantity, message us before you order — we will tell you exactly what is ready.</p></div>
      <a class="text-link" href="#/catalogue" data-route>View all seedlings ${icon('arrow',15)}</a>
    </div>
    <div class="card-grid">${available.map((v,i)=>varietyCard(v,i)).join('')}</div>
    <p class="availability-note">${icon('info',15)} Availability is in seedlings. One tray holds 100 seedlings. Prices are per tray in Kenyan shillings. <a class="text-link" href="#/catalogue" data-route style="min-height:auto;margin-left:4px">See the tray stock visualizer ${icon('arrow',12)}</a></p>
  </div></section>

  <section class="promise-band section" id="tray-lending"><div class="container"><div class="promise-grid">
    <div class="promise-visual">
      <img src="assets/img/pexels-11573787-920x800.jpg" alt="Rows of young seedlings growing in a nursery tray" width="920" height="800" loading="lazy" decoding="async">
      <div class="promise-card">
        <div class="promise-card-top"><span>Easy to carry home · easy to return</span><span>${icon('tray',14)}</span></div>
        ${trayStrip(['out','out','out','out','good','good','good','damaged','out','out'],'tray-lg','Five trays out, three returned in good shape and one damaged')}
        <p>Each square is one tray. Amber is out, green came back in good shape, red is damaged or missing.</p>
      </div>
    </div>
    <div class="promise-copy">
      <span class="section-kicker">Seedling trays, borrowed with care</span>
      <h2>Bring back the tray. Keep the cost down.</h2>
      <p>Our trays are reused, so we lend them rather than build their cost into your seedlings. A standard loan is <strong>${loanPeriod()} days</strong>. We log it against your order and your name, then send a reminder before the due date.</p>
      <ul class="promise-list">
        <li><span class="tick">${icon('check',13)}</span><span><b>Linked to your order.</b> The loan is recorded with the seedlings you collected, so nothing gets lost between the field and the office.</span></li>
        <li><span class="tick">${icon('check',13)}</span><span><b>A clear due date.</b> You leave knowing when the trays are expected back. We keep the same record you do.</span></li>
        <li><span class="tick">${icon('check',13)}</span><span><b>Honest returns.</b> Damaged or missing trays are recorded at return — a deposit may be held, and the reason is written down.</span></li>
      </ul>
      <div class="loan-period">${icon('tray',22)}<div><strong>${loanPeriod()}-day tray loan</strong><span>Set by the nursery. Ask us when you collect if you need a different date.</span></div></div>
      <div class="hero-ctas"><a href="#/tray-lending" class="btn btn-primary" data-route>How tray lending works ${icon('arrow',15)}</a><a href="https://wa.me/254700123456?text=Habari%2C%20I%27d%20like%20to%20ask%20about%20borrowing%20seedling%20trays." class="btn btn-outline" target="_blank" rel="noopener">Ask about trays</a></div>
    </div>
  </div></div></section>

  <section class="section" id="how-it-works"><div class="container">
    <div class="section-head"><div><span class="section-kicker">How ordering works</span><h2>From browsing to transplanting.</h2><p>No account needed. We confirm every order with a person, not an automated message.</p></div></div>
    <div class="steps">
      <div class="step"><div class="step-num">1</div><h3>Choose your seedlings</h3><p>Browse the varieties that are in stock and check the count in seedlings. Each tray holds 100.</p><a href="#/catalogue" data-route>See the catalogue ${icon('arrow',12)}</a></div>
      <div class="step"><div class="step-num">2</div><h3>Place your order</h3><p>Tell us the quantities, your location and a delivery date. It takes less than two minutes.</p><a href="#/order" data-route>Start an order ${icon('arrow',12)}</a></div>
      <div class="step"><div class="step-num">3</div><h3>We confirm the details</h3><p>We check availability and message you on WhatsApp to agree the total, delivery and payment.</p></div>
      <div class="step"><div class="step-num">4</div><h3>Collect or receive</h3><p>Your seedlings are packed and ready. Tray loans are logged with a due date before you leave.</p></div>
    </div>
  </div></section>

  <section class="section-tight"><div class="container">
    <div class="section-head"><div><span class="section-kicker">Who we grow for</span><h2>Useful seedlings, for real farms.</h2></div></div>
    <div class="audience-grid">
      <article class="audience-card"><div class="audience-icon">${icon('sprout',19)}</div><h3>Smallholder farms</h3><p>Order a few trays at a time and transplant strong, uniform seedlings without raising your own nursery bed.</p></article>
      <article class="audience-card"><div class="audience-icon">${icon('truck',19)}</div><h3>Market gardens</h3><p>Plan around harvest dates with known sowing batches, staged quantities and a delivery day that suits you.</p></article>
      <article class="audience-card"><div class="audience-icon">${icon('users',19)}</div><h3>Schools &amp; groups</h3><p>Seedlings for kitchen gardens and learning plots, with growing notes you can keep. Ask us for a quote.</p></article>
    </div>
  </div></section>

  <section class="section-tight" style="padding-bottom:0"><div class="container">
    <div class="cta-band"><div><h2>Planting this week? Let's get your seedlings ready.</h2><p>Tell us what you are growing and when you need it. We will confirm what is ready and arrange collection or delivery.</p></div>
      <div class="cta-actions"><a href="#/order" class="btn btn-white" data-route>Order seedlings ${icon('arrow',15)}</a><a href="https://wa.me/254700123456" class="btn btn-outline" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)" target="_blank" rel="noopener">${icon('whatsapp',16)} WhatsApp us</a></div></div>
  </div></section>`, 'home');
}
