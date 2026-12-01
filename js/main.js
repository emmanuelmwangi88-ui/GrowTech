/* ============================================================
   js/main.js — application entry point
   Boots the theme, renders the first route and installs the
   last-resort error handlers.

   Import graph (all ES modules, no build step):
     core/constants, core/format, core/icons, core/storage
     core/store, core/selectors, core/ui, core/theme
     data/seed  ← mounted in place of a backend
     components/public-shell → pages/* → staff/*
     app/router ← the hash router that dispatches to every page
     features/* ← event delegation, forms and dialogs
   ============================================================ */
import { THEME_KEY } from './core/constants.js';
import { storageGet } from './core/storage.js';
import { applyTheme } from './core/theme.js';
import { render, showFatalError } from './app/router.js';
import { cloud, initCloud } from './core/cloud.js';
import { refreshData, syncSessionFromCloud } from './core/store.js';

// Side-effect import: attaches the global click/submit/input/hashchange listeners.
import './features/events.js';

const root = document.getElementById('app');

/**
 * Boot order
 *   1. theme (instant, no network)
 *   2. if Supabase is configured: restore the session and pull the rows this
 *      role may read, then mirror the session into the store
 *   3. render — the boot screen stays up until there is real data to show
 * If Supabase is unreachable the app falls back to demo mode instead of dying.
 */
async function boot() {
  const preferred = storageGet(THEME_KEY)
    || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(preferred, false);

  if (cloud.configured) {
    try {
      const live = await initCloud();
      if (live) {
        await refreshData({ redraw: false });
        syncSessionFromCloud();
      }
    } catch (error) {
      console.warn('Live data unavailable at boot; continuing in demo mode.', error);
    }
  }

  render();
}

boot().catch(showFatalError);

window.addEventListener('error', (event) => {
  // Only replace an empty shell; do not wipe a usable page for an unrelated image error.
  if (root && !root.querySelector('.site-header, .auth-page, .staff-shell')) showFatalError(event.error || event.message);
});
window.addEventListener('unhandledrejection', (event) => {
  if (root && !root.querySelector('.site-header, .auth-page, .staff-shell')) showFatalError(event.reason);
});
