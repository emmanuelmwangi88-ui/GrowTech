/* ============================================================
   js/staff/batches.js
   Batches and stock.
   ============================================================ */
import { dateShort, daysBetween, esc, num, todayISO } from '../core/format.js';
import { icon } from '../core/icons.js';
import { activeVarieties, batchStrip, lowStockBatches, statusBadge, trayStockModel, trayStockVisualizer, variety } from '../core/selectors.js';
import { db } from '../core/store.js';
import { view } from '../core/ui.js';
import { emptyTable, staffShell } from './shell.js';

/* ---- batches & stock ============================ */
export function filteredBatches(){
  const q = view.batchesSearch.toLowerCase().trim();
  return db.batches.filter(b=>{
    const v = variety(b.variety_id);
    return !q || `${b.batch_code} ${v?.name||''} ${b.status}`.toLowerCase().includes(q);
  }).sort((a,b)=>a.expected_ready_date.localeCompare(b.expected_ready_date));
}
export function batchProgress(b){
  return Math.min(100,Math.round((Number(b.quantity_available)/Math.max(1,Number(b.quantity_sown)))*100));
}
export function renderStaffBatches(){
  const list = filteredBatches();
  const totalAvailable = db.batches.filter(b=>b.status==='ready').reduce((s,b)=>s+Number(b.quantity_available||0),0);
  const readyBatches = db.batches.filter(b=>b.status==='ready').length;
  const low = lowStockBatches();
  const html = `<div class="batch-summary">
    <div class="batch-summary-card"><span class="bs-icon">${icon('sprout',17)}</span><div><b>${num(totalAvailable)}</b><span>seedlings available in ready batches</span></div></div>
    <div class="batch-summary-card"><span class="bs-icon">${icon('layers',17)}</span><div><b>${readyBatches} <span style="display:inline;font-family:var(--font-body);font-size:10px;color:var(--muted);font-weight:400">of ${db.batches.length}</span></b><span>batches ready for collection</span></div></div>
    <div class="batch-summary-card"><span class="bs-icon" style="background:var(--amber-soft);color:var(--amber)">${icon('alert',17)}</span><div><b>${low.length}</b><span>batches below ${num(db.settings.low_stock_threshold)} seedlings</span></div></div>
  </div>
  <section class="staff-card stock-visual-section">
    <div class="staff-card-head"><h3>${icon('tray',15)} Tray stock visualizer</h3><span class="count-pill">${activeVarieties().length} varieties</span></div>
    <span class="sr-only">Each square represents one tray. Available trays are green with a tick; low-stock trays are amber; unavailable trays are outlined.</span>
    <div class="staff-card-body">
      <p class="hint" style="margin:0 0 11px">Each square is one tray you can sell. Only batches marked <strong>ready</strong> are counted. Green means available; amber means available but running low. The caption always gives the full “X of Y trays” total.</p>
      <div class="tray-stock-grid">${activeVarieties().map(v=>trayStockVisualizer(v.id,{compact:true})).join('')}</div>
    </div>
    <div class="table-foot"><span>${num(activeVarieties().reduce((s,v)=>s+trayStockModel(v.id).availableTrays,0))} trays available across all ready batches</span><span>${icon('info',11)} Counts update when you adjust a batch</span></div>
  </section>
  <section class="staff-card">
    <div class="table-toolbar"><div style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600">${icon('layers',15)} Sowing batches <span style="font-weight:400;color:var(--muted);font-size:10.5px">(${list.length})</span></div><div class="toolbar-search">${icon('search',14)}<label class="sr-only" for="batchSearch">Search batches</label><input id="batchSearch" type="search" placeholder="Search variety or batch" value="${esc(view.batchesSearch)}" data-live-search="batches"></div><button class="btn btn-primary btn-sm hide-mob" type="button" data-action="new-batch">${icon('plus',14)} Add batch</button></div>
    <div class="staff-card-body"><div class="batch-grid">
      ${list.map(b=>{const v=variety(b.variety_id);const pct=batchProgress(b);const capacity=v?.tray_capacity||100;const availTrays=Math.floor(Number(b.quantity_available)/capacity);const totalTrays=Math.ceil(Number(b.quantity_sown)/capacity);const isLow=Number(b.quantity_available)<=Number(db.settings.low_stock_threshold);return `<article class="batch-card">
        <div class="batch-card-media"><img src="${esc(v?.photo_url||'')}" alt="${esc(v?.short_name||'Seedlings')} batch" loading="lazy" width="420" height="200"><div class="batch-photo-overlay"></div><span class="batch-code">${esc(b.batch_code)}</span><span class="batch-status">${statusBadge(b.status)}</span></div>
        <div class="batch-card-body"><h3>${esc(v?.name||'Unknown variety')}</h3>
          <div class="batch-meta"><div>Sown<b>${dateShort(b.date_sown)}</b></div><div>Expected ready<b>${dateShort(b.expected_ready_date)}</b></div><div>Available<b>${num(b.quantity_available)} seedlings</b></div><div>Batch size<b>${num(b.quantity_sown)} sown</b></div></div>
          <div class="batch-trays"><div class="batch-trays-top"><span>${availTrays} of ${totalTrays} trays left ${isLow?`<span class="low-label">${icon('alert',9)} low stock</span>`:''}</span><b>${pct}%</b></div>${batchStrip(b,b.quantity_available<=0?'':'tray-lg')}<div class="progress" style="margin-top:6px"><i class="${isLow?'amber':''}" style="width:${Math.max(2,pct)}%"></i></div></div>
          <div class="batch-actions"><span style="font-size:9.5px;color:var(--muted)">${b.status==='ready'?`Ready ${dateShort(b.expected_ready_date)}`:`Ready in ${Math.max(0,daysBetween(todayISO(),b.expected_ready_date))} days`}</span><button class="btn btn-outline btn-sm" type="button" data-action="edit-batch" data-id="${esc(b.id)}">${icon('edit',11)} Adjust</button></div>
        </div></article>`;}).join('')||emptyTable('No batches match that search.','Clear the search or add a new sowing batch.','<button class="btn btn-primary btn-sm" type="button" data-action="new-batch">Add batch</button>')}
    </div></div>
    <div class="table-foot"><span>${list.length} of ${db.batches.length} batches shown</span><span>${icon('info',11)} Public availability counts ready batches only. Growing batches are excluded.</span></div>
  </section>`;
  setTimeout(()=>{ const el=document.getElementById('pageActions'); if(el) el.innerHTML=`<button class="btn btn-primary btn-sm" type="button" data-action="new-batch">${icon('plus',14)} Add sowing batch</button>`; },0);
  return staffShell(html,'batches','Batches & stock','Sowing dates, expected readiness and the seedlings left in each batch.');
}
