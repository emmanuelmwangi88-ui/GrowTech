/* ============================================================
   js/core/theme.js
   Theme application (light / night greenhouse).
   ============================================================ */
import { THEME_KEY } from './constants.js';
import { storageSet } from './storage.js';

export function applyTheme(theme,persist=true){
  const safeTheme = theme==='dark'?'dark':'light';
  document.documentElement.dataset.theme = safeTheme;
  if(persist) storageSet(THEME_KEY,safeTheme);
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta) meta.content=safeTheme==='dark'?'#071a1c':'#eef2ec';
}
