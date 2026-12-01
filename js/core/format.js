/* ============================================================
   js/core/format.js
   Small formatting + validation helpers used by every view.
   ============================================================ */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export const money = (n) => 'KES ' + Number(n || 0).toLocaleString('en-KE',{maximumFractionDigits:0});
export const num = (n) => Number(n || 0).toLocaleString('en-KE');
export const dateLong = (iso) => { if(!iso) return '—'; const d = new Date(iso.length<=10?iso+'T12:00:00':iso); return d.toLocaleDateString('en-KE',{weekday:'short',day:'numeric',month:'short',year:'numeric'}); };
export const dateShort = (iso) => { if(!iso) return '—'; const d = new Date(iso.length<=10?iso+'T12:00:00':iso); return d.toLocaleDateString('en-KE',{day:'numeric',month:'short'}); };
export const dateTime = (iso) => { if(!iso) return '—'; const d = new Date(iso); const today = new Date(); const same = d.toDateString()===today.toDateString(); return same ? 'Today, ' + d.toLocaleTimeString('en-KE',{hour:'2-digit',minute:'2-digit'}) : d.toLocaleDateString('en-KE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}); };
export const todayISO = () => new Date().toISOString().slice(0,10);
export const addDays = (iso, days) => { const d = new Date((iso||todayISO())+'T12:00:00'); d.setDate(d.getDate()+Number(days||0)); return d.toISOString().slice(0,10); };
export const daysBetween = (a,b) => Math.round((new Date(b+'T12:00:00') - new Date(a+'T12:00:00'))/86400000);
export const normalisePhone = (phone) => {
  let p = String(phone||'').replace(/[^\d+]/g,'');
  if(p.startsWith('+254')) p = '0' + p.slice(4);
  else if(p.startsWith('254')) p = '0' + p.slice(3);
  return p;
};
export const isValidPhone = (phone) => /^(07|01)\d{8}$/.test(normalisePhone(phone));
export const formatPhone = (phone) => { const p = normalisePhone(phone); return p.length===10 ? p.slice(0,4)+' '+p.slice(4,7)+' '+p.slice(7) : String(phone||''); };
export const initials = (name) => String(name||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase() || '?';
export const titleCase = (s) => String(s||'').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
export const slugify = (s) => String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
export const uid = (prefix) => prefix + '-' + Math.random().toString(36).slice(2,8) + Date.now().toString(36).slice(-3);
export const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e||'').trim());
export const safeText = (s,max=500) => String(s??'').replace(/\s+/g,' ').trim().slice(0,max);
