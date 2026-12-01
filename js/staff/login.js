/* ============================================================
   js/staff/login.js
   Staff sign-in screen.
   ============================================================ */
import { logo, pageTitle, themeButton } from '../components/public-shell.js';
import { esc } from '../core/format.js';
import { cloud, isCloud } from '../core/cloud.js';
import { icon } from '../core/icons.js';
import { trayStrip } from '../core/selectors.js';
import { currentUser } from '../core/store.js';
import { view } from '../core/ui.js';

/* ---- staff login ============================ */
export function renderLogin(){
  pageTitle('Staff login');
  const active = currentUser();
  return `<div class="auth-page">
    <aside class="auth-visual">
      <img src="assets/img/pexels-7156429-1000x1200.jpg" alt="Seedlings in a nursery tray" width="1000" height="1200">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">${logo('#/')}<span style="font-size:10px;border:1px solid rgba(255,255,255,.25);border-radius:99px;padding:5px 9px;color:#dbe8d5">${icon('lock',11)} Staff only</span></div>
      <div class="auth-quote">
        <span class="eyebrow"><span class="dot"></span>The nursery office</span>
        <h2>Every tray has a way home.</h2>
        <p>Orders, stock and tray loans in one calm place. Log a loan, record a return and see what needs attention today.</p>
        <div class="auth-tray-card">
          <div class="small">Tray watch · live</div>
          ${trayStrip(['out','out','out','out','out','out','good','good','good','damaged'],'tray-lg','Six trays out, three returned in good shape and one damaged')}
          <div class="legend"><span><i></i> out</span><span><i class="g"></i> good</span><span><i class="r"></i> damaged</span></div>
        </div>
      </div>
      <div class="auth-foot">${icon('shield',12)} Growtech Nurseries · Kiambu, Kenya <span>·</span> Staff dashboard v1 (prototype)</div>
    </aside>
    <main class="auth-form-side" id="main">
      <a class="auth-back" href="#/" data-route>${icon('arrowLeft',14)} Back to the nursery site</a>
      <div style="position:absolute;top:18px;right:20px">${themeButton()}</div>
      <div class="auth-form-wrap">
        <span class="auth-eyebrow">Growtech staff</span>
        <h1>Sign in to the office.</h1>
        <p class="auth-sub">Use your work email and password. Access depends on your role: staff or admin.</p>
        ${active?`<div class="permission-note">${icon('checkCircle',15)}<span>You are already signed in as <strong>${esc(active.full_name)}</strong>. <a class="text-link" href="#/staff/dashboard" data-route style="min-height:auto">Open the dashboard ${icon('arrow',12)}</a></span></div>`:''}
        <div class="auth-alert ${view.loginError?'show':''}" role="alert">${icon('alertCircle',15)}<span>${esc(view.loginError)}</span></div>
        <form data-form="login" novalidate>
          <div class="field"><label for="loginEmail">Work email</label><input class="input" type="email" id="loginEmail" name="email" autocomplete="username" required placeholder="you@growtechnurseries.co.ke"><span class="field-error">Enter your work email.</span></div>
          <div class="field"><label for="loginPassword">Password</label><input class="input" type="password" id="loginPassword" name="password" autocomplete="current-password" required placeholder="Your password"><span class="field-error">Enter your password.</span></div>
          <div class="auth-options"><label><input type="checkbox" name="remember" checked style="accent-color:var(--green)"> Keep me signed in</label><a href="https://wa.me/254700123456?text=Habari%2C%20I%20need%20help%20with%20my%20Growtech%20staff%20login." target="_blank" rel="noopener">Forgot password?</a></div>
          <button class="btn btn-primary btn-block" type="submit" style="min-height:49px">${icon('lock',16)} Sign in to dashboard</button>
        </form>
        <div class="auth-demo">
          <div class="demo-head">${icon('key',13)} Prototype demo accounts</div>
          <div class="demo-accounts">
            <button class="demo-account" type="button" data-action="demo-login" data-email="owner@growtechnurseries.co.ke"><b>Owner · admin</b><span>owner@growtech… · growtech</span></button>
            <button class="demo-account" type="button" data-action="demo-login" data-email="staff@growtechnurseries.co.ke"><b>Staff member</b><span>staff@growtech… · growtech</span></button>
          </div>
          <p style="font-size:10px;color:var(--muted);margin-top:8px;line-height:1.5">${authModeNote()}</p>
        </div>
        <p class="auth-help">${icon('shield',12)} Need access? Ask the owner to add you under <strong>Team</strong>.<br>This page never needs your M-Pesa PIN.</p>
        <p class="auth-help" style="margin-top:9px"><button type="button" class="text-link" data-action="reset-demo" style="min-height:36px;background:none;border:0;font-size:11px;font-family:inherit;cursor:pointer">${icon('sprout',12)} Reset the demo data</button></p>
      </div>
    </main>
  </div>`;
}

/* __MODULE_PUBLIC_END__ */

/** Tell the person signing in whether they are on the live database or the demo. */
function authModeNote(){
  if (isCloud()) {
    return `Signed in with Supabase Auth. Roles come from <code>profiles</code> and are re-checked by Row Level Security on every request.`;
  }
  if (cloud.configured && cloud.status === 'offline') {
    return `The nursery server could not be reached, so this is the offline demo. Check your connection before entering real orders.`;
  }
  return `Prototype credentials only. Add your Supabase URL and anon key in <code>js/config/supabase.config.js</code> to switch to live sign-in.`;
}
