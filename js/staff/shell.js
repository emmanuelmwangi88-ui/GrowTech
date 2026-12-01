/* ============================================================
   js/staff/shell.js
   Staff workspace shell: nav, permission gate and table helpers.
   ============================================================ */
import { brandMark, themeButton } from '../components/public-shell.js';
import { esc, initials } from '../core/format.js';
import { icon } from '../core/icons.js';
import { lowStockBatches, overdueLoans, upcomingDeliveries } from '../core/selectors.js';
import { currentUser, db, isAdmin } from '../core/store.js';
import { view } from '../core/ui.js';

/* ---- staff shell ============================ */
export const STAFF_NAV = [
  {group:'Nursery',links:[
    {key:'dashboard',label:'Overview',href:'#/staff/dashboard',icon:'grid'},
    {key:'orders',label:'Orders',href:'#/staff/orders',icon:'receipt',count:()=>db.orders.filter(o=>['new','confirmed'].includes(o.status)).length},
    {key:'loans',label:'Tray loans',href:'#/staff/loans',icon:'tray',count:()=>overdueLoans().length,countClass:'danger'},
    {key:'batches',label:'Batches & stock',href:'#/staff/batches',icon:'layers',count:()=>lowStockBatches().length,countClass:'alert'},
    {key:'customers',label:'Customers',href:'#/staff/customers',icon:'users'},
    {key:'deliveries',label:'Deliveries',href:'#/staff/deliveries',icon:'truck',count:()=>upcomingDeliveries().length}
  ]},
  {group:'Admin',links:[
    {key:'reports',label:'Reports',href:'#/staff/reports',icon:'activity',adminOnly:true},
    {key:'team',label:'Team',href:'#/staff/team',icon:'shield',adminOnly:true},
    {key:'activity',label:'Activity log',href:'#/staff/activity',icon:'activity',adminOnly:true}
  ]}
];
export function staffLinks(active){
  return STAFF_NAV.map(group=>{
    const links = group.links.filter(l=>!l.adminOnly || isAdmin());
    if(!links.length) return '';
    return `<div class="sidebar-label">${group.group}</div>${links.map(l=>{
      const c = l.count?l.count():null;
      return `<a class="staff-nav-link" href="${l.href}" data-route ${active===l.key?'aria-current="page"':''}>${icon(l.icon,17)}<span>${l.label}</span>${c?`<span class="nav-count ${l.countClass||''}">${c}</span>`:''}</a>`;
    }).join('')}`;
  }).join('');
}
export function staffShell(content,active,title,subtitle=''){
  const u = currentUser();
  return `<div class="staff-shell">
    <div class="sidebar-backdrop ${view.staffMenu?'show':''}" data-action="close-staff-menu"></div>
    <aside class="staff-sidebar ${view.staffMenu?'open':''}" aria-label="Staff navigation">
      <div class="sidebar-brand-row">
        <a class="sidebar-brand" href="#/staff/dashboard" data-route>${brandMark()}<span><b>growtech</b><small>nursery office</small></span></a>
        <button type="button" class="sidebar-close" data-action="close-staff-menu" aria-label="Close staff menu">${icon('close',18)}</button>
      </div>
      <div class="sidebar-tag"><i></i> Prototype · saved in this browser</div>
      <nav class="sidebar-nav">${staffLinks(active)}</nav>
      <div class="sidebar-foot">
        <div class="sidebar-user"><span class="avatar">${esc(initials(u?.full_name))}</span><div class="su-main"><b>${esc(u?.full_name||'Staff')}</b><span>${esc(u?.role==='admin'?'Owner · admin':'Staff')}</span></div><button type="button" class="icon-btn" data-action="sign-out" aria-label="Sign out" title="Sign out">${icon('logout',15)}</button></div>
        <div class="sidebar-links"><a href="#/" data-route>${icon('arrowUpRight',12)} View site</a><a href="#/notes" data-route>${icon('shield',12)} Security notes</a></div>
      </div>
    </aside>
    <div class="staff-main">
      <header class="staff-topbar">
        <button class="icon-btn staff-menu-btn" type="button" data-action="toggle-staff-menu" aria-label="Open staff menu" aria-expanded="${view.staffMenu?'true':'false'}">${icon('menu',18)}</button>
        <div class="topbar-title"><div class="crumb">${icon('grid',11)} Office ${icon('chevronRight',10)} ${esc(title)}</div><h1><span class="hide-mob">${isAdmin()?'Owner workspace':'Nursery workspace'}</span><span class="show-mob topbar-page-name">${esc(title)}</span></h1></div>
        <div class="topbar-actions"><span class="staff-date">${icon('calendar',12)} ${new Date().toLocaleDateString('en-KE',{weekday:'short',day:'numeric',month:'short'})}</span>${themeButton()}<a class="btn btn-outline btn-sm hide-mob" href="#/" data-route>${icon('arrowUpRight',14)} View site</a></div>
      </header>
      <main id="main" class="staff-content"><div class="page-title-row"><div><h2>${esc(title)}</h2><p class="sub">${subtitle}</p></div><div class="page-title-actions" id="pageActions"></div></div>${content}</main>
    </div>
  </div>`;
}
export function permissionDenied(page='this page'){
  return staffShell(`<div class="permission-denied"><div class="pd-icon">${icon('shield',24)}</div><h2>This area is for the owner.</h2><p>You are signed in as staff, so ${esc(page)} is not available. Ask Wanjiru, the owner, if you need access. Staff can still manage orders, tray loans, batches, customers and deliveries.</p><a class="btn btn-primary" href="#/staff/dashboard" data-route>Back to overview</a></div>`,'dashboard','Admin only','Role permissions');
}
export function emptyTable(heading,copy,action=''){
  return `<div class="table-empty"><div class="empty-icon">${icon('leaf',19)}</div><h4>${esc(heading)}</h4><p>${esc(copy)}</p>${action}</div>`;
}
export function pageActions(html){ return html; }
