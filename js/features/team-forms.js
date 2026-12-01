/* ============================================================
   js/features/team-forms.js
   Team member forms: invite, role change, password reset.
   ============================================================ */
import { render } from '../app/router.js';
import { esc, isEmail, safeText, uid } from '../core/format.js';
import { icon } from '../core/icons.js';
import { rolePill, user } from '../core/selectors.js';
import { audit, currentUser, db, isAdmin, saveDb, saveSession, session } from '../core/store.js';
import { closeModal, formError, navigate, openModal, parseRoute, toast } from '../core/ui.js';
import { generatePassword } from './events.js';
import { validateFields } from './forms.js';
import { loanModalFooter } from './loan-forms.js';

/* ---- team forms ============================ */
export function openNewUser(){
  if(!isAdmin()) return;
  const formId='newUserForm'; const temp=generatePassword();
  openModal({title:'Add a team member',subtitle:'Create a staff or admin account. You can change the role later.',body:`<form id="${formId}" data-form="new-user" novalidate><div class="form-error" role="alert"></div><div class="field"><label for="nuName">Full name <span class="req">*</span></label><input class="input" id="nuName" name="full_name" maxlength="80" required placeholder="e.g. Faith Achieng"><span class="field-error">Enter the team member’s name.</span></div><div class="field"><label for="nuEmail">Work email <span class="req">*</span></label><input class="input" type="email" id="nuEmail" name="email" required placeholder="name@growtechnurseries.co.ke" autocomplete="off"><span class="field-error">Enter a valid, unique email address.</span></div><div class="form-grid"><div class="field"><label for="nuRole">Role <span class="req">*</span></label><select class="select" id="nuRole" name="role"><option value="staff">Staff — manage the nursery, no deletes</option><option value="admin">Admin — full owner access</option></select><div class="hint">Admin can delete records, manage users and read the activity log.</div></div><div class="field"><label for="nuPass">Temporary password <span class="req">*</span></label><input class="input" id="nuPass" name="password" value="${esc(temp)}" minlength="6" required><span class="field-error">Use at least 6 characters.</span></div></div><div class="permission-note">${icon('alert',15)}<span>Prototype only: this stores a password in the browser. Production should call a serverless admin function using Supabase Auth — the service role key must never reach the browser.</span></div></form>`,footer:loanModalFooter(`${icon('user',14)} Add team member`,formId),size:''});
}
export function saveNewUser(form){
  if(!isAdmin()){ formError(form,'Only the owner can add team members.'); return; }
  const email=String(form.elements.email.value||'').trim().toLowerCase();
  const rules=[
    {name:'full_name',test:v=>v.length>=2,message:'Enter the team member’s full name.'},
    {name:'email',test:v=>isEmail(v)&&!db.users.some(u=>u.email.toLowerCase()===v.toLowerCase()),message:'Use a valid email that is not already on the team.'},
    {name:'password',test:v=>v.length>=6,message:'Use a temporary password of at least 6 characters.'},
    {name:'role',test:v=>['staff','admin'].includes(v),message:'Choose a role.'}
  ];
  if(!validateFields(form,rules)) return;
  const role=form.elements.role.value; const pass=form.elements.password.value;
  const newUser={id:uid('usr'),full_name:safeText(form.elements.full_name.value,80),email,role,password:pass,is_demo:false,created_at:new Date().toISOString()};
  db.users.push(newUser); audit('create','profiles',newUser.id,`Added ${newUser.full_name} as ${role} · ${email}`); saveDb();
  openModal({title:'Team member added',subtitle:`${newUser.full_name} · ${role==='admin'?'Admin':'Staff'}`,body:`<div class="success-mark" style="margin-bottom:12px">${icon('checkCircle',25)}</div><p style="text-align:center;font-size:12.5px;color:var(--muted);margin-bottom:7px">Share this temporary password with ${esc(newUser.full_name.split(' ')[0])}.</p><div class="temp-password" id="tempPasswordText">${esc(pass)}</div><p class="hint" style="text-align:center">They will appear in the team list straight away. In production, Supabase Auth sends an invite instead.</p>`,footer:`<button class="btn btn-outline" type="button" data-action="close-modal">Close</button><button class="btn btn-primary" type="button" data-action="close-modal">Done</button>`,size:'narrow'});
  render();
}
export function openChangeRole(id){
  if(!isAdmin()) return;
  const u=user(id); if(!u) return;
  const adminCount=db.users.filter(x=>x.role==='admin').length;
  const isLastAdmin=u.role==='admin'&&adminCount<=1;
  const formId='roleForm';
  openModal({title:`Change ${u.full_name}'s role`,subtitle:'Access changes take effect at their next page load.',body:`<form id="${formId}" data-form="change-role" novalidate><input type="hidden" name="user_id" value="${esc(u.id)}"><div class="form-error" role="alert"></div><div class="detail-list"><div><span>Email</span><b>${esc(u.email)}</b></div><div><span>Current role</span><b>${rolePill(u.role)}</b></div></div><div class="field"><label for="roleSelect">New role</label><select class="select" id="roleSelect" name="role"><option value="staff" ${u.role==='staff'?'selected':''}>Staff — manage nursery records</option><option value="admin" ${u.role==='admin'?'selected':''}>Admin — full owner access</option></select><span class="field-error">Choose a role.</span></div><div class="permission-note">${icon('shield',15)}<span>Staff can create and edit orders, customers, batches and loans, but cannot delete records, manage users or view the activity log. The last admin cannot be demoted.</span></div>${isLastAdmin?`<div class="permission-note" style="background:var(--amber-soft);border-color:var(--amber-line)">${icon('alert',15)}<span>${esc(u.full_name)} is the last admin. Add or promote another admin before changing this role.</span></div>`:''}</form>`,footer:`<button class="btn btn-outline" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit" form="${formId}" ${isLastAdmin?'disabled':''}>Save role</button>`});
}
export function saveRole(form){
  if(!isAdmin()){ formError(form,'Only the owner can change roles.'); return; }
  const u=user(form.elements.user_id.value); if(!u){ formError(form,'That team member could not be found.'); return; }
  const role=form.elements.role.value;
  if(!['staff','admin'].includes(role)){ formError(form,'Choose a valid role.'); return; }
  const adminCount=db.users.filter(x=>x.role==='admin').length;
  if(u.role==='admin'&&role!=='admin'&&adminCount<=1){ formError(form,'You cannot remove the last admin. Promote another team member first.'); return; }
  const old=u.role; if(old===role){ closeModal(); toast('No role change was needed.','info'); return; }
  u.role=role;
  if(currentUser()?.id===u.id && session) { session.role=role; saveSession(); }
  audit('role_change','profiles',u.id,`Role changed from ${old} to ${role} for ${u.full_name}`);
  saveDb(); closeModal(); toast(`${u.full_name} is now ${role==='admin'?'an admin':'staff'}.`);
  if(!isAdmin()&&parseRoute().page==='staff-team'){ navigate('#/staff/dashboard'); } else render();
}
export function openResetPassword(id){
  if(!isAdmin()) return;
  const u=user(id); if(!u) return;
  const formId='resetPassForm'; const temp=generatePassword();
  openModal({title:`Reset password for ${u.full_name}`,subtitle:u.email,body:`<form id="${formId}" data-form="reset-password" novalidate><input type="hidden" name="user_id" value="${esc(u.id)}"><div class="form-error" role="alert"></div><div class="permission-note">${icon('key',15)}<span>Generate a temporary password and give it to ${esc(u.full_name)} in person. This action is recorded in the activity log. Production sends a secure Supabase reset link instead.</span></div><div class="field"><label for="resetTemp">Temporary password</label><input class="input" id="resetTemp" name="password" value="${esc(temp)}" minlength="6" required><span class="field-error">Use at least 6 characters.</span></div></form>`,footer:loanModalFooter(`${icon('key',14)} Reset password`,formId),size:'narrow'});
}
export function saveResetPassword(form){
  if(!isAdmin()){ formError(form,'Only the owner can reset passwords.'); return; }
  const u=user(form.elements.user_id.value); if(!u){ formError(form,'That team member could not be found.'); return; }
  if(!validateFields(form,[{name:'password',test:v=>v.length>=6,message:'Use at least 6 characters.'}])) return;
  const temp=form.elements.password.value; u.password=temp;
  audit('update','profiles',u.id,`Temporary password generated for ${u.full_name} by ${currentUser()?.full_name||'admin'}`); saveDb();
  openModal({title:'Password reset',subtitle:`Temporary password for ${u.full_name}`,body:`<div class="success-mark" style="margin-bottom:12px">${icon('checkCircle',25)}</div><p style="text-align:center;font-size:12.5px;color:var(--muted);margin-bottom:7px">Give this to ${esc(u.full_name)} directly. It will not be shown again.</p><div class="temp-password" id="tempPasswordText">${esc(temp)}</div><p class="hint" style="text-align:center">The reset is in the activity log. In production, Supabase Auth handles the secure reset.</p>`,footer:`<button class="btn btn-primary" type="button" data-action="close-modal">Done</button>`,size:'narrow'});
  render();
}
