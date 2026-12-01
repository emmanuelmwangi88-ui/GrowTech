/* ============================================================
   js/pages/info.js
   Tray lending, about and contact pages.
   ============================================================ */
import { pageHero, pageTitle, publicShell } from '../components/public-shell.js';
import { money } from '../core/format.js';
import { icon } from '../core/icons.js';
import { loanOut, loanPeriod, loanStatus, trayLegend, trayStrip } from '../core/selectors.js';
import { db } from '../core/store.js';

/* ---- tray lending + about + contact ============================ */
export function renderTrayLending(){
  pageTitle('Tray lending');
  const active = db.tray_loans.filter(l=>loanStatus(l)!=='returned');
  return publicShell(`
  ${pageHero('Seedling tray lending','Borrow the trays. Return them in good shape.','Our trays are designed to last many seasons. Borrowing keeps them in use and keeps your costs lower. Every loan gets a due date and a record linked to your order.',`<a href="#/" data-route>Home</a>${icon('chevronRight',12)}<span aria-current="page">Tray lending</span>`)}
  <div class="container">
    <div class="promise-grid" style="margin-top:12px">
      <div class="promise-visual"><img src="assets/img/pexels-11372380-920x800.jpg" alt="Close-up of healthy seedlings in a greenhouse tray" width="920" height="800" loading="lazy" decoding="async"><div class="promise-card"><div class="promise-card-top"><span>How to read a loan</span><span>${icon('tray',14)}</span></div>${trayStrip(['out','out','out','out','out','good','good','good','damaged'],'tray-lg','Five trays still out, three returned in good shape and one damaged')}${trayLegend()}<p>Text, not just colour: every tray has a state and a named loan.</p></div></div>
      <div class="promise-copy">
        <span class="section-kicker">Simple, written rules</span>
        <h2>${loanPeriod()} days. One clear record.</h2>
        <p>When you collect seedlings in our trays, the nursery logs how many you took, the date issued, the due date and any deposit. Staff can review the loan at any time.</p>
        <ul class="promise-list">
          <li><span class="tick">${icon('check',13)}</span><span><b>Count before you leave.</b> Trays issued are recorded against the order and your phone number.</span></li>
          <li><span class="tick">${icon('check',13)}</span><span><b>Return within ${loanPeriod()} days.</b> Rinse loose soil and stack them in the tray we give you. A reminder is sent before the date.</span></li>
          <li><span class="tick">${icon('check',13)}</span><span><b>Damage is recorded honestly.</b> A cracked or missing tray is logged at the counter. Deposits may be held to cover replacement.</span></li>
          <li><span class="tick">${icon('check',13)}</span><span><b>Ask for more time.</b> Call before the due date and we will agree a new one. No surprises.</span></li>
        </ul>
        <div class="loan-period">${icon('tray',22)}<div><strong>Current loan period: ${loanPeriod()} days</strong><span>Set by the nursery, not fixed in the page. Staff can update it in settings.</span></div></div>
        <div class="lending-terms"><h3>${icon('file',14)} The lending agreement at a glance</h3><dl>
          <div><dt>Loan period</dt><dd>${loanPeriod()} days from collection</dd></div>
          <div><dt>Deposit</dt><dd>${money(db.settings.tray_deposit_per_tray||100)} per tray, refunded when trays come back in good shape</dd></div>
          <div><dt>Damaged or missing</dt><dd>Recorded at return. Up to ${money(db.settings.tray_replacement_fee||450)} per tray may be retained from the deposit towards replacement</dd></div>
          <div><dt>Condition</dt><dd>Rinse loose soil, stack the trays and return them dry</dd></div>
          <div><dt>More time</dt><dd>Call before the due date to agree a new return day</dd></div>
        </dl><p class="hint">${icon('info',11)} The counters enforce these terms and give you a printed loan slip at collection.</p></div>
        <div class="hero-ctas"><a href="#/order" class="btn btn-primary" data-route>Order with tray lending ${icon('arrow',15)}</a><a href="https://wa.me/254700123456?text=Habari%2C%20I%27d%20like%20to%20ask%20about%20borrowing%20seedling%20trays." class="btn btn-outline" target="_blank" rel="noopener">${icon('whatsapp',15)} Ask about trays</a></div>
      </div>
    </div>
    <section class="section"><div class="section-head"><div><span class="section-kicker">Tray health today</span><h2>Every tray is accounted for.</h2><p>This is a live count from the prototype's tray loan records. The public site does not show any customer names.</p></div></div>
      <div class="stat-band"><div class="band-item"><b>${active.reduce((s,l)=>s+loanOut(l),0)}</b><span>trays out with farmers right now</span></div><div class="band-item"><b>${db.tray_loans.filter(l=>loanStatus(l)==='returned').length}</b><span>loans completed</span></div><div class="band-item"><b>${db.tray_loans.reduce((s,l)=>s+Number(l.trays_damaged||0),0)}</b><span>trays recorded damaged</span></div><div class="band-item"><b>${loanPeriod()} days</b><span>standard loan period</span><div class="band-tray">${trayStrip(Array(10).fill('good'),'','Healthy trays available')}</div></div></div>
    </section>
    <section class="section-tight" style="padding-bottom:24px"><div class="section-head"><div><span class="section-kicker">Questions about trays</span><h2>Good to know.</h2></div></div>
      <div class="faq-list">
        <details class="faq-item"><summary>Do I need a deposit to borrow trays?</summary><p>A deposit is recorded per loan and agreed at the counter. It is not a fee and is handled by the nursery team. Your deposit amount is shown on the loan record.</p></details>
        <details class="faq-item"><summary>What happens if a tray is damaged?</summary><p>Staff record damaged and missing trays at return. The nursery may retain part of the deposit to cover replacement. The reason and count are written on the loan.</p></details>
        <details class="faq-item"><summary>Can I borrow trays without placing an order?</summary><p>Yes. A loan can be logged without an order and linked to your customer record. Ask at the nursery counter.</p></details>
        <details class="faq-item"><summary>Can I return trays early?</summary><p>Yes. Bring them to the nursery with the loan slip or your phone number. Early returns are recorded, and trays in good shape are put back into use.</p></details>
      </div>
    </section>
  </div>`, 'tray-lending');
}
export function renderAbout(){
  pageTitle('About us');
  return publicShell(`
  ${pageHero('About Growtech','A working nursery, close to the farmers it serves.','Growtech Nurseries is a family-run seedling nursery in Kiambu. We raise vegetable seedlings, sell them by the tray, and lend trays so farmers can plant sooner without buying equipment they only need for a few weeks.',`<a href="#/" data-route>Home</a>${icon('chevronRight',12)}<span aria-current="page">About us</span>`)}
  <div class="container">
    <div class="about-hero">
      <div>
        <span class="section-kicker">Less waste, better starts</span>
        <h1 style="font-size:clamp(28px,3.4vw,38px);margin:12px 0 14px;letter-spacing:-.035em">Seedlings raised to travel well.</h1>
        <p>We sow in batches, watch the germination and harden seedlings off before they leave. That work happens in one place, close to the farms we supply, so plants spend less time in transit and more time growing.</p>
        <p>Our tray lending is part of the same idea: trays should go around, not be thrown away. Each loan has a customer, a due date and a return recorded when it comes back.</p>
        <div class="notes-grid" style="margin-top:18px">
          <div class="note-cell"><span>${icon('pin',12)} Nursery</span><b>Kiambu, Kenya</b></div>
          <div class="note-cell"><span>${icon('clock',12)} Opening hours</span><b>Mon–Sat, 7am–5pm<br>Sun, by arrangement</b></div>
        </div>
        <div class="hero-ctas"><a class="btn btn-primary" href="#/catalogue" data-route>See what we grow ${icon('arrow',15)}</a><a class="btn btn-outline" href="#/contact" data-route>Visit the nursery</a></div>
      </div>
      <div class="about-photo"><img src="assets/img/pexels-12901832-860x800.jpg" alt="Many different seedlings growing in trays" width="860" height="800" loading="lazy" decoding="async"></div>
    </div>
    <section class="section"><div class="section-head"><div><span class="section-kicker">What we care about</span><h2>Practical things, done properly.</h2></div></div>
      <div class="value-grid">
        <article class="value-card"><div class="value-n">01</div><h3>Healthy, uniform seedlings</h3><p>Sown in batches, checked as they grow, and hardened off before collection. What you see in the catalogue is what is in the tray.</p></article>
        <article class="value-card"><div class="value-n">02</div><h3>Trays that come back</h3><p>Loans are logged against real people and real orders. Damage is recorded, returns are visible, and reminders go out before the due date.</p></article>
        <article class="value-card"><div class="value-n">03</div><h3>Plain answers</h3><p>Prices in KES, counts in seedlings, growing notes you can use. When something is low, we say so instead of taking an order we cannot fill.</p></article>
      </div>
    </section>
    <section class="section-tight" style="padding-top:4px"><div class="container" style="padding:0"><div class="cta-band"><div><h2>Come and see the nursery.</h2><p>Look at the seedlings before you order, ask about a tray loan, and meet the team. Directions and hours are on the contact page.</p></div><div class="cta-actions"><a class="btn btn-white" href="#/contact" data-route>Contact &amp; directions ${icon('arrow',15)}</a></div></div></div></section>
  </div>`, 'about');
}
export function renderContact(){
  pageTitle('Contact & directions');
  return publicShell(`
  ${pageHero('Contact us','Talk to the nursery.','Call, WhatsApp or visit. The quickest way to confirm availability and delivery is a WhatsApp message with the variety and quantity you need.',`<a href="#/" data-route>Home</a>${icon('chevronRight',12)}<span aria-current="page">Contact</span>`)}
  <div class="container"><div class="contact-grid">
    <div class="contact-card">
      <h2 style="font-size:21px;margin-bottom:14px;letter-spacing:-.03em">Growtech Nurseries</h2>
      <div class="contact-row"><span class="c-icon">${icon('phone',17)}</span><div><span>Call</span><a href="tel:+254700123456">+254 700 123 456</a><p>Mon–Sat, 7am–5pm</p></div></div>
      <div class="contact-row"><span class="c-icon">${icon('whatsapp',17)}</span><div><span>WhatsApp</span><a href="https://wa.me/254700123456" target="_blank" rel="noopener">+254 700 123 456</a><p>Send variety, quantity and delivery location</p></div></div>
      <div class="contact-row"><span class="c-icon">${icon('mail',17)}</span><div><span>Email</span><a href="mailto:hello@growtechnurseries.co.ke">hello@growtechnurseries.co.ke</a><p>Replies within one working day</p></div></div>
      <div class="contact-row"><span class="c-icon">${icon('pin',17)}</span><div><span>Visit</span><b>Growtech Nurseries, Kiambu</b><p>Off the Kiambu–Ruiru road · parking on site</p></div></div>
      <div class="map-strip"><div class="map-pin">${icon('pin',19)}</div><div><b>Nursery collection point</b><p>Call when you are nearby and we will bring your seedlings to the gate.</p></div></div>
    </div>
    <div>
      <div class="contact-card" style="margin-bottom:16px">
        <span class="section-kicker">Before you come</span>
        <h2 style="font-size:21px;margin:10px 0 7px;letter-spacing:-.03em">The fastest way to order</h2>
        <p style="font-size:13.5px;color:var(--muted);line-height:1.65;margin-bottom:14px">Send us the variety, number of trays, delivery location and a suitable date. We will check the batches and confirm. You can also place an order request here and we will come back to you.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-primary" href="#/order" data-route>Order seedlings ${icon('arrow',15)}</a><a class="btn btn-outline" href="https://wa.me/254700123456?text=Habari%20Growtech%2C%20I%27d%20like%20to%20order%20seedlings." target="_blank" rel="noopener">${icon('whatsapp',15)} WhatsApp</a></div>
      </div>
      <div class="faq-list">
        <details class="faq-item" open><summary>How do I know what is available?</summary><p>The catalogue shows seedling counts from our current batches. If you need a large amount, message us and we will confirm before you travel.</p></details>
        <details class="faq-item"><summary>Do you deliver outside Kiambu?</summary><p>We deliver around Nairobi and Kiambu. Message us with your location and we will confirm whether delivery is possible and the cost.</p></details>
        <details class="faq-item"><summary>Can I bring back borrowed trays here?</summary><p>Yes. Bring them to the nursery with the order code or your phone number. Staff will record the return and the condition of each tray.</p></details>
        <details class="faq-item"><summary>Do you take M-Pesa?</summary><p>Payment is agreed when we confirm your order. M-Pesa details are shared by the nursery team; this page never asks for a PIN.</p></details>
      </div>
      <div class="empty-state" style="margin-top:16px;padding:22px 18px;text-align:left;background:var(--amber-soft);border-color:var(--amber-line)"><div style="display:flex;gap:9px;align-items:flex-start"><span style="color:var(--amber)">${icon('info',18)}</span><div><h3 style="font-size:14px;margin-bottom:3px">Prototype notice</h3><p style="margin:0;font-size:11.5px">Phone, email and address are demonstration details. Replace them with the nursery's real contact details before going live. Order records in this preview stay in your browser.</p></div></div></div>
    </div>
  </div></div>`, 'contact');
}
