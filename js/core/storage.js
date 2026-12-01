/* ============================================================
   js/core/storage.js
   Storage helpers that degrade to memory when localStorage is blocked.
   ============================================================ */
/* Some preview iframes and locked-down browsers throw when localStorage is touched.
   Storage helpers keep the demo working in memory instead of failing to boot. */
export const memoryStorage = new Map();
export function storageGet(key){
  try{ const value = window.localStorage.getItem(key); if(value!==null) return value; }catch(err){ /* fall through */ }
  return memoryStorage.has(key) ? memoryStorage.get(key) : null;
}
export function storageSet(key,value){
  memoryStorage.set(key,String(value));
  try{ window.localStorage.setItem(key,String(value)); }catch(err){ /* in-memory only */ }
}
export function storageRemove(key){
  memoryStorage.delete(key);
  try{ window.localStorage.removeItem(key); }catch(err){ /* in-memory only */ }
}
