/* ============================================================
   js/pages/catalogue.js
   Catalogue grid and variety detail page.
   ============================================================ */
import { pageHero, pageTitle, publicShell, varietyCard } from '../components/public-shell.js';
import { CATEGORIES } from '../core/constants.js';
import { esc, money, num } from '../core/format.js';
import { icon } from '../core/icons.js';
import { activeVarieties, trayStockVisualizer, variety, varietyAvailability, varietyAvailable } from '../core/selectors.js';
import { view } from '../core/ui.js';

/* ---- catalogue + variety detail ============================ */
export function filteredVarieties(){
  const q = view.catalogueSearch.toLowerCase().trim();
  return activeVarieties().filter(v=>{
    const catOk = view.catalogueCategory==='All' || v.category===view.catalogueCategory;
    const searchOk = !q || `${v.name} ${v.category} ${v.botanical} ${v.description}`.toLowerCase().includes(q);
    return catOk && searchOk;
  });
}
export function renderCatalogue(){
  pageTitle('Seedling catalogue');
  const list = filteredVarieties();
  return publicShell(`
  ${pageHero('Seedling catalogue','What is growing at Growtech.','Browse the vegetable seedlings available this week. Availability comes from our batches and is shown in seedlings — 100 seedlings make one tray.',`<a href="#/" data-route>Home</a>${icon('chevronRight',12)}<span aria-current="page">Seedlings</span>`)}
  <div class="container">
    <div class="catalog-toolbar">
      <div class="filter-chips" role="group" aria-label="Filter by category">
        ${CATEGORIES.map(c=>`<button type="button" class="chip" data-action="filter-catalogue" data-value="${esc(c)}" aria-pressed="${view.catalogueCategory===c?'true':'false'}">${esc(c)}</button>`).join('')}
      </div>
      <div class="search-field">${icon('search',16)}<label class="sr-only" for="catalogueSearch">Search seedlings</label><input id="catalogueSearch" type="search" placeholder="Search seedlings" value="${esc(view.catalogueSearch)}" data-live-search="catalogue" autocomplete="off"></div>
    </div>
    <p class="result-count" role="status">${list.length} ${list.length===1?'variety':'varieties'}${view.catalogueCategory!=='All'?` in ${esc(view.catalogueCategory)}`:''}${view.catalogueSearch?` matching “${esc(view.catalogueSearch)}”`:''} <span class="catalogue-stock-total">· ${num(list.reduce((s,v)=>s+varietyAvailable(v.id),0))} seedlings ready</span></p>
    <div class="catalogue-grid" id="catalogueGrid">
      ${list.length ? list.map((v,i)=>varietyCard(v,i,true)).join('') : `<div class="empty-state"><div class="empty-icon">${icon('search',22)}</div><h3>No seedlings match that search.</h3><p>Try a different variety or clear the filter. If you need something we don't list, WhatsApp us and we will check the nursery.</p><button class="btn btn-outline btn-sm" type="button" data-action="clear-catalogue">Clear search and filters</button></div>`}
    </div>
    <p class="availability-note">${icon('info',15)} Prices are per tray of 100 seedlings. Need more than the number shown? Message us before ordering so we can confirm the next sowing batch.</p>
    <details class="stock-explorer">
      <summary>
        <span class="se-icon">${icon('tray',17)}</span>
        <span class="se-copy"><b>Tray stock visualizer</b><span>One square per available tray, across all ${activeVarieties().length} varieties.</span></span>
        <span class="se-chevron">${icon('chevronDown',16)}</span>
      </summary>
      <div class="stock-explorer-body">
        <div class="tray-stock-grid">${activeVarieties().map(v=>trayStockVisualizer(v.id,{compact:true})).join('')}</div>
        <p class="availability-note">${icon('tray',15)} A full tray holds 100 seedlings. Part-full trays are included in the seedling count but not counted as a full tray.</p>
      </div>
    </details>
    <div class="cta-band" style="margin-top:36px"><div><h2>Ready to order your seedlings?</h2><p>Choose your quantities and tell us where the seedlings are going. We confirm every order on WhatsApp.</p></div><div class="cta-actions"><a href="#/order" class="btn btn-white" data-route>Place an order ${icon('arrow',15)}</a><a href="#/track" class="btn btn-outline" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)" data-route>Track an existing order</a></div></div>
  </div>`, 'catalogue');
}
export function renderVarietyDetail(id){
  const v = variety(id) || activeVarieties()[0];
  if(!v) return publicShell(`<div class="container"><div class="empty-state"><h3>We could not find that variety.</h3><p>Go back to the catalogue to see what is available.</p><a class="btn btn-primary" href="#/catalogue" data-route>View the catalogue</a></div></div>`,'catalogue');
  pageTitle(v.short_name);
  const a = varietyAvailability(v);
  const related = activeVarieties().filter(x=>x.id!==v.id).slice(0,3);
  return publicShell(`
  <div class="container">
    <nav class="breadcrumb" aria-label="Breadcrumb" style="padding-top:24px"><a href="#/" data-route>Home</a>${icon('chevronRight',12)}<a href="#/catalogue" data-route>Seedlings</a>${icon('chevronRight',12)}<span aria-current="page">${esc(v.short_name)}</span></nav>
    <div class="detail-grid">
      <div>
        <div class="detail-photo"><img src="${esc(v.photo_url)}" alt="${esc(v.short_name)} seedlings at Growtech Nurseries" width="900" height="675" fetchpriority="high" decoding="async"></div>
        <div class="detail-thumbs">
          <img src="assets/img/pexels-7457205-380x240.jpg" alt="Seedlings in a nursery tray" loading="lazy" width="380" height="240">
          <img src="assets/img/pexels-12407449-380x240.jpg" alt="Close-up of healthy seedlings" loading="lazy" width="380" height="240">
          <img src="assets/img/pexels-6508841-380x240.jpg" alt="Young seedlings in prepared soil" loading="lazy" width="380" height="240">
        </div>
      </div>
      <div class="detail-panel">
        <span class="v-cat">${esc(v.category)} · ${esc(v.tray_capacity)} seedlings per tray</span>
        <h1>${esc(v.name)}</h1>
        <p class="botanical">${esc(v.botanical)}</p>
        <p class="detail-desc">${esc(v.description)}</p>
        <div class="price-box">
          <div class="price-big">${money(v.price_per_tray)} <small>per tray</small></div>
          <div class="price-alt">${money(v.price_per_seedling)} per seedling when buying single cells · ${esc(v.tray_capacity)} seedlings per tray</div>
          <div class="availability-line"><span class="status status-${a.status==='low'?'out':a.status==='soon'?'cancelled':'ready'}">${esc(a.label)}</span><span><b>${num(a.qty)}</b> seedlings · about <b>${a.trays}</b> trays</span></div>
        </div>
        <div class="stock-visual-section">${trayStockVisualizer(v.id)}</div>
        <div class="detail-actions">
          <a class="btn btn-primary" href="#/order?v=${esc(v.id)}" data-route data-preselect="${esc(v.id)}">Order ${esc(v.short_name)} ${icon('arrow',15)}</a>
          <a class="btn btn-outline" href="https://wa.me/254700123456?text=${encodeURIComponent('Habari Growtech, I have a question about '+v.short_name+'.')}" target="_blank" rel="noopener">${icon('whatsapp',15)} Ask a question</a>
        </div>
        <div class="detail-trust"><span>${icon('checkCircle',13)} Raised under shade net</span><span>${icon('tray',13)} Trays available to borrow</span><span>${icon('truck',13)} Delivery arranged</span></div>
      </div>
    </div>
    <div class="detail-guide">
      <section class="growing-notes grow-guide" id="growing-notes" aria-labelledby="growGuideTitle">
        <div class="grow-guide-head">
          <div><span class="section-kicker">Growing notes</span><h2 id="growGuideTitle">A clear start in the field.</h2><p>The essentials for ${esc(v.short_name.toLowerCase())}, from the nursery tray to the planting bed.</p></div>
          <div class="grow-guide-badge">${icon('clock',19)}<div><span>Transplant in</span><b>${esc(v.growing_notes.days_to_transplant)}</b></div></div>
        </div>
        <div class="grow-guide-body">
          <div class="grow-vitals">
            <div class="grow-vital"><span>${icon('grid',12)} Spacing</span><b>${esc(v.growing_notes.spacing)}</b></div>
            <div class="grow-vital"><span>${icon('sun',12)} Sun</span><b>${esc(v.growing_notes.sun)}</b></div>
            <div class="grow-vital"><span>${icon('calendar',12)} Season</span><b>${esc(v.growing_notes.season)}</b></div>
          </div>
          <dl class="grow-facts">
            <div class="grow-fact"><span class="gf-icon">${icon('clock',14)}</span><dt>Transplant</dt><dd>${esc(v.growing_notes.days_to_transplant)}. Move seedlings in the cool of the evening and water them in.</dd></div>
            <div class="grow-fact"><span class="gf-icon">${icon('sprout',14)}</span><dt>Soil</dt><dd>${esc(v.growing_notes.soil)}</dd></div>
            <div class="grow-fact"><span class="gf-icon">${icon('leaf',14)}</span><dt>Feeding</dt><dd>${esc(v.growing_notes.feeding)}</dd></div>
          </dl>
        </div>
        <div class="grow-guide-foot">${icon('tray',14)}<span>Seedling trays can be borrowed when you order. Staff will record the loan and the return date with you at collection.</span></div>
      </section>
    </div>
    <section class="section" style="padding-top:26px"><div class="section-head"><div><span class="section-kicker">Also growing</span><h2>Other seedlings in the nursery.</h2></div><a class="text-link" href="#/catalogue" data-route>All seedlings ${icon('arrow',14)}</a></div><div class="card-grid">${related.map((r,i)=>varietyCard(r,i)).join('')}</div></section>
  </div>
  <div class="mobile-order-bar" role="region" aria-label="Order ${esc(v.short_name)}">
    <div class="mob-order-price"><b>${money(v.price_per_tray)}</b><span>per tray · ${a.qty?`${a.trays} available`:'ask about the next batch'}</span></div>
    ${a.qty?`<a class="btn btn-primary" href="#/order?v=${esc(v.id)}" data-route data-preselect="${esc(v.id)}">Order ${esc(v.short_name)} ${icon('arrow',15)}</a>`:`<a class="btn btn-outline" href="https://wa.me/254700123456?text=${encodeURIComponent('Habari Growtech, when will '+v.short_name+' be ready?')}" target="_blank" rel="noopener">Ask about stock</a>`}
  </div>`, 'catalogue');
}
