/* ============================================================
   js/app/router.js
   Hash router + page dispatch and the fatal-error screen.
   ============================================================ */
import { pageTitle, publicShell } from '../components/public-shell.js';
import { esc } from '../core/format.js';
import { icon } from '../core/icons.js';

import { isStaff } from '../core/store.js';
import { parseRoute, root, view } from '../core/ui.js';
import { renderAccount, renderCustomerLogin, renderCustomerRegister } from '../pages/account.js';
import { renderCatalogue, renderVarietyDetail } from '../pages/catalogue.js';
import { renderHome } from '../pages/home.js';
import { renderAbout, renderContact, renderTrayLending } from '../pages/info.js';
import { renderNotes } from '../pages/notes.js';
import { renderOrder, renderOrderSuccess } from '../pages/order.js';
import { renderTrack } from '../pages/track.js';
import { renderStaffActivity } from '../staff/activity.js';
import { renderStaffBatches } from '../staff/batches.js';
import { renderStaffCustomers } from '../staff/customers.js';
import { renderDashboard } from '../staff/dashboard.js';
import { renderStaffDeliveries } from '../staff/deliveries.js';
import { renderStaffLoans } from '../staff/loans.js';
import { renderLogin } from '../staff/login.js';
import { renderStaffOrders } from '../staff/orders.js';
import { renderStaffReports } from '../staff/reports.js';
import { staffShell } from '../staff/shell.js';
import { renderStaffTeam } from '../staff/team.js';

export function showFatalError(error){
  const message = error && error.message ? error.message : String(error||'Unknown error');
  console.error('Growtech could not finish loading:', error);
  root.innerHTML = `<div class="container"><div class="fatal-card" role="alert">
    <span class="eyebrow">${icon('alertCircle',13)} Preview problem</span>
    <h1>Growtech hit a snag while opening.</h1>
    <p>The page loaded, but the app could not finish rendering. This is usually stale demo data in the browser. Resetting the demo data is safe and reloads the sample nursery.</p>
    <pre class="fatal-detail">${esc(message)}</pre>
    <div class="hero-ctas"><button class="btn btn-primary" type="button" data-action="reset-demo">${icon('sprout',15)} Reset demo data</button><button class="btn btn-outline" type="button" data-action="reload-page">Reload page</button></div>
    <p class="hint">If this keeps happening, open the browser console and share the error with the Growtech development team.</p>
  </div></div>`;
}
export function render(){
  const route=parseRoute();
  const page=route.page;
  const staffPage=page.startsWith('staff-');
  document.body.classList.toggle('is-staff',staffPage && page!=='staff-login');
  document.body.classList.toggle('page-variety',page==='variety');
  document.body.classList.toggle('staff-menu-open',Boolean(view.staffMenu)&&staffPage);
  if(!view.modal) document.body.classList.remove('modal-open');
  if(staffPage && page!=='staff-login' && !isStaff()){ root.innerHTML=renderLogin(); document.body.classList.remove('is-staff'); document.title='Staff login · Growtech Nurseries'; return; }
  if(staffPage){
    const titles={ 'staff-login':'Staff login','staff-dashboard':'Overview','staff-orders':'Orders','staff-loans':'Tray loans','staff-batches':'Batches & stock','staff-customers':'Customers','staff-deliveries':'Deliveries','staff-team':'Team','staff-activity':'Activity log','staff-reports':'Reports' };
    document.title=`${titles[page]||'Office'} · Growtech Nurseries`;
    switch(page){
      case 'staff-login': root.innerHTML=renderLogin(); return;
      case 'staff-dashboard': root.innerHTML=renderDashboard(); return;
      case 'staff-orders': root.innerHTML=renderStaffOrders(); return;
      case 'staff-loans': root.innerHTML=renderStaffLoans(); return;
      case 'staff-batches': root.innerHTML=renderStaffBatches(); return;
      case 'staff-customers': root.innerHTML=renderStaffCustomers(); return;
      case 'staff-deliveries': root.innerHTML=renderStaffDeliveries(); return;
      case 'staff-team': root.innerHTML=renderStaffTeam(); return;
      case 'staff-activity': root.innerHTML=renderStaffActivity(); return;
      case 'staff-reports': root.innerHTML=renderStaffReports(); return;
      default: root.innerHTML=staffShell(`<div class="permission-denied"><div class="pd-icon">${icon('search',24)}</div><h2>That office page does not exist.</h2><p>Use the navigation to return to the overview.</p><a class="btn btn-primary" href="#/staff/dashboard" data-route>Back to overview</a></div>`,'dashboard','Not found',''); return;
    }
  }
  if(page==='home'){
    view.catalogueSearch=''; // A fresh catalogue visit should not hide stock unexpectedly.
    root.innerHTML=renderHome(); return;
  }
  if(page==='catalogue'){ root.innerHTML=renderCatalogue(); return; }
  if(page==='variety'){ root.innerHTML=renderVarietyDetail(route.params[0]); return; }
  if(page==='order'){
    if(route.params[0]==='success'){ root.innerHTML=renderOrderSuccess(); pageTitle('Order received'); return; }
    root.innerHTML=renderOrder(); return;
  }
  if(page==='track'){ root.innerHTML=renderTrack(); return; }
  if(page==='login'){ root.innerHTML=renderCustomerLogin(); return; }
  if(page==='register'){ root.innerHTML=renderCustomerRegister(); return; }
  if(page==='account'){ root.innerHTML=renderAccount(); return; }
  if(page==='about'){ root.innerHTML=renderAbout(); return; }
  if(page==='contact'){ root.innerHTML=renderContact(); return; }
  if(page==='tray-lending'){ root.innerHTML=renderTrayLending(); return; }
  if(page==='notes'){ root.innerHTML=renderNotes(); return; }
  pageTitle('Page not found');
  root.innerHTML=publicShell(`<div class="container"><div class="empty-state" style="margin:60px auto;max-width:520px"><div class="empty-icon">${icon('sprout',24)}</div><h3>This page has not been planted.</h3><p>Check the address, or head back to the nursery. The catalogue and order tracking are both one tap away.</p><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><a class="btn btn-primary" href="#/" data-route>Back to home</a><a class="btn btn-outline" href="#/catalogue" data-route>Browse seedlings</a></div></div></div>`,'');
}
