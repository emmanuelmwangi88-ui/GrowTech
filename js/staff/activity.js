/* ============================================================
   js/staff/activity.js
   Activity log (admin only).
   ============================================================ */
import { dateTime, esc, initials, titleCase, todayISO } from '../core/format.js';
import { icon } from '../core/icons.js';

import { db, isAdmin } from '../core/store.js';
import { view } from '../core/ui.js';
import { emptyTable, permissionDenied, staffShell } from './shell.js';

/* ---- activity log (admin only) ============================ */
export function actionChip(action){
  const safe = action==='create'?'create':action==='delete'?'delete':action==='return'?'return':action==='role_change'?'update':'update';
  const labels = {create:'Created',update:'Updated',delete:'Deleted',return:'Returned',role_change:'Role change',login:'Signed in',logout:'Signed out'};
  return `<span class="activity-action ${safe}">${esc(labels[action]||titleCase(action))}</span>`;
}
export function renderStaffActivity(){
  if(!isAdmin()) return permissionDenied('the Activity log');
  const q = view.activitySearch.toLowerCase().trim();
  const list = db.audit_log.filter(a=>!q || `${a.actor_name} ${a.action} ${a.table_name} ${a.record_id} ${a.detail}`.toLowerCase().includes(q));
  const today = db.audit_log.filter(a=>String(a.created_at).slice(0,10)===todayISO()).length;
  return staffShell(`<div class="permission-note">${icon('shield',15)}<span><strong>Admin only.</strong> This is an append-only record of important changes. Staff actions are recorded with their name and the affected record. Visibility is limited to the owner.</span></div>
  <div class="stat-cards">
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Actions today</span><span class="sc-icon green">${icon('activity',15)}</span></div><b>${today}</b><span class="sc-note">Signed-in and public actions</span></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Total entries</span><span class="sc-icon">${icon('file',15)}</span></div><b>${db.audit_log.length}</b><span class="sc-note">Most recent 150 are kept in this prototype</span></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Tray returns logged</span><span class="sc-icon amber">${icon('tray',15)}</span></div><b>${db.audit_log.filter(a=>a.action==='return').length}</b><span class="sc-note">Return and damage records</span></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Role changes</span><span class="sc-icon">${icon('users',15)}</span></div><b>${db.audit_log.filter(a=>a.action==='role_change').length}</b><span class="sc-note">Access changes by an admin</span></div>
  </div>
  <section class="staff-card">
    <div class="table-toolbar"><div style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600">${icon('activity',15)} Recent activity</div><div class="toolbar-search">${icon('search',14)}<label class="sr-only" for="activitySearch">Search activity</label><input id="activitySearch" type="search" placeholder="Search action, person or record" value="${esc(view.activitySearch)}" data-live-search="activity"></div></div>
    <div class="desktop-table"><div class="table-wrap"><table class="data-table"><caption class="sr-only">Activity log</caption><thead><tr><th>When</th><th>Person</th><th>Action</th><th>Record</th><th>Detail</th></tr></thead><tbody>
      ${list.map(a=>`<tr><td class="activity-time">${dateTime(a.created_at)}</td><td><div class="customer-cell"><span class="avatar">${esc(initials(a.actor_name))}</span><div><span class="cell-main">${esc(a.actor_name)}</span><span class="cell-sub">${a.user_id?'Signed-in user':'Public request'}</span></div></div></td><td>${actionChip(a.action)}</td><td><span class="cell-main">${esc(a.table_name)}</span><span class="cell-sub">${esc(a.record_id)}</span></td><td style="max-width:340px;font-size:11.5px;color:var(--ink-2)">${esc(a.detail)}</td></tr>`).join('')||`<tr><td colspan="5">${emptyTable('Nothing matches that search.','Try another name or action, or clear the search.')}</td></tr>`}
    </tbody></table></div></div>
    <div class="mobile-list">${list.map(a=>`<div class="mob-card"><div class="mob-card-top"><div><b>${esc(a.actor_name)}</b><span>${dateTime(a.created_at)} · ${esc(a.record_id)}</span></div>${actionChip(a.action)}</div><p style="font-size:11.5px;color:var(--ink-2);margin-top:6px;line-height:1.5">${esc(a.detail)}</p><span style="font-size:9.5px;color:var(--muted);display:block;margin-top:4px">${esc(a.table_name)}</span></div>`).join('')||emptyTable('Nothing matches that search.','Try another name or action.')}</div>
    <div class="table-foot"><span>${list.length} of ${db.audit_log.length} entries</span><span>${icon('shield',11)} Append-only in production; clients cannot edit or delete audit rows.</span></div>
  </section>`,'activity','Activity log','Create, update, delete and role-change records. Admin only.');
}

/* __MODULE_STAFF2_END__ */
/* __MODULE_STAFF_END__ */
