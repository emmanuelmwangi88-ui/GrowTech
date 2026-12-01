/* ============================================================
   js/staff/team.js
   Team page (admin only).
   ============================================================ */
import { dateShort, esc, initials } from '../core/format.js';
import { icon } from '../core/icons.js';
import { rolePill, statusBadge } from '../core/selectors.js';
import { currentUser, db, isAdmin } from '../core/store.js';
import { permissionDenied, staffShell } from './shell.js';

/* ---- team (admin only) ============================ */
export function renderStaffTeam(){
  if(!isAdmin()) return permissionDenied('the Team page');
  const admins = db.users.filter(u=>u.role==='admin').length;
  const html = `<div class="permission-note">${icon('shield',15)}<span><strong>Admin only.</strong> You can invite staff, change roles and generate a password reset. The last admin cannot be demoted, so the nursery always keeps an owner account. Role rules are also enforced in database policies, not only in this page.</span></div>
  <div class="stat-cards">
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Team members</span><span class="sc-icon green">${icon('users',15)}</span></div><b>${db.users.length}</b><span class="sc-note">All active accounts</span></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Admins</span><span class="sc-icon green">${icon('shield',15)}</span></div><b>${admins}</b><span class="sc-note">Owner-level access</span></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Staff</span><span class="sc-icon amber">${icon('user',15)}</span></div><b>${db.users.length-admins}</b><span class="sc-note">Can edit, cannot delete or manage users</span></div>
    <div class="stat-card"><div class="sc-top"><span class="sc-label">Role changes</span><span class="sc-icon">${icon('activity',15)}</span></div><b>${db.audit_log.filter(a=>a.action==='role_change').length}</b><span class="sc-note">Recorded in the activity log</span></div>
  </div>
  <section class="staff-card">
    <div class="table-toolbar"><div style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600">${icon('users',15)} Growtech team</div><span style="margin-left:auto;font-size:10.5px;color:var(--muted)">${icon('lock',11)} Roles are checked on every page</span></div>
    <div class="desktop-table"><div class="table-wrap"><table class="data-table"><caption class="sr-only">Team members</caption><thead><tr><th>Name</th><th>Work email</th><th>Role</th><th>Added</th><th>Status</th><th></th></tr></thead><tbody>
      ${db.users.map(u=>`<tr><td><div class="customer-cell"><span class="avatar">${esc(initials(u.full_name))}</span><div><span class="cell-main">${esc(u.full_name)}${u.id===currentUser()?.id?' <span style="font-size:9px;color:var(--muted)">(you)</span>':''}</span><span class="cell-sub">${u.is_demo?'Prototype account':'Active account'}</span></div></div></td><td>${esc(u.email)}</td><td>${rolePill(u.role)}</td><td>${dateShort(u.created_at)}</td><td>${statusBadge('active')}</td><td class="actions-cell"><button class="table-action" type="button" data-action="change-role" data-id="${esc(u.id)}">Change role</button><button class="table-action" type="button" data-action="reset-password" data-id="${esc(u.id)}">Reset password</button></td></tr>`).join('')}
    </tbody></table></div></div>
    <div class="mobile-list">${db.users.map(u=>`<div class="mob-card"><div class="mob-card-top"><div class="customer-cell"><span class="avatar">${esc(initials(u.full_name))}</span><div><b>${esc(u.full_name)}</b><span>${esc(u.email)}</span></div></div>${rolePill(u.role)}</div><div class="mob-card-foot"><span style="font-size:10.5px;color:var(--muted)">Added ${dateShort(u.created_at)}</span><div><button class="table-action" type="button" data-action="change-role" data-id="${esc(u.id)}">Role</button><button class="table-action" type="button" data-action="reset-password" data-id="${esc(u.id)}">Reset password</button></div></div></div>`).join('')}</div>
    <div class="table-foot"><span>${db.users.length} team members</span><span>${icon('info',11)} Password reset is simulated in this prototype. Production uses Supabase Auth's admin invite/reset endpoint via a serverless function.</span></div>
  </section>`;
  setTimeout(()=>{ const el=document.getElementById('pageActions'); if(el) el.innerHTML=`<button class="btn btn-primary btn-sm" type="button" data-action="new-user">${icon('plus',14)} Add team member</button>`; },0);
  return staffShell(html,'team','Team','Staff access, roles and account help. Admin only.');
}
