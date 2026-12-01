/* ============================================================
   js/legacy-fallback.js
   Classic-script safety net: runs even if the ES module entry point
   cannot parse or execute. Previews are sometimes sandboxed, so the
   storage calls here are guarded too.
   ============================================================ */
(function(){
  function resetFallback(){
    try{
      window.localStorage.removeItem('growtech.prototype.v5');
      window.localStorage.removeItem('growtech.prototype.v4');
      window.localStorage.removeItem('growtech.prototype.v3');
      window.localStorage.removeItem('growtech.prototype.v2');
      window.localStorage.removeItem('growtech.prototype.v1');
      window.localStorage.removeItem('growtech.prototype.session.v1');
      window.localStorage.removeItem('growtech.prototype.customer.v1');
      window.localStorage.removeItem('growtech.prototype.theme');
    }catch(err){/* storage may be unavailable */}
    try{ window.location.reload(); }catch(err){ window.location.hash = '#/'; }
  }
  function showFallback(title,copy,detail){
    var host = document.querySelector('#app .boot-screen');
    if(!host) return;
    host.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'boot-inner';
    wrap.setAttribute('role','alert');
    var heading = document.createElement('h1');
    heading.style.cssText = 'font-size:23px;letter-spacing:-.03em;margin-bottom:8px';
    heading.textContent = title;
    var message = document.createElement('p');
    message.style.cssText = 'font-size:13px;line-height:1.6;color:var(--muted);margin-bottom:14px';
    message.textContent = copy;
    wrap.appendChild(heading);
    wrap.appendChild(message);
    if(detail){
      var pre = document.createElement('pre');
      pre.className = 'fatal-detail';
      pre.style.textAlign = 'left';
      pre.textContent = detail;
      wrap.appendChild(pre);
    }
    var actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap';
    var reset = document.createElement('button');
    reset.type = 'button'; reset.className = 'btn btn-primary btn-sm'; reset.textContent = 'Reset demo data';
    reset.addEventListener('click', resetFallback);
    var reload = document.createElement('button');
    reload.type = 'button'; reload.className = 'btn btn-outline btn-sm'; reload.textContent = 'Reload page';
    reload.addEventListener('click', function(){ try{ window.location.reload(); }catch(err){} });
    actions.appendChild(reset); actions.appendChild(reload);
    var help = document.createElement('p');
    help.style.cssText = 'font-size:11px;color:var(--muted);margin-top:12px';
    help.textContent = 'If the page still does not open, the preview may be blocking JavaScript. Try the reset, or open the site in a new tab.';
    wrap.appendChild(actions); wrap.appendChild(help);
    host.appendChild(wrap);
  }
  window.addEventListener('error', function(event){
    // Ignore image/font errors; only react to a script-level failure before the app booted.
    if(event && event.target && event.target.tagName && event.target.tagName!=='SCRIPT') return;
    var detail = (event && (event.message || (event.error && event.error.message))) || 'The app script did not run.';
    showFallback('The nursery page could not open.', 'The app shell loaded, but a script stopped before the nursery screens appeared. Reset the demo data first; it only clears this prototype.', detail);
  });
  window.addEventListener('load', function(){
    setTimeout(function(){
      if(document.querySelector('#app .boot-screen')){
        showFallback('Still opening the nursery.', 'This is taking longer than expected. The preview may be blocking browser storage or JavaScript.', 'Try Reset demo data. If this message stays, open the page in a new tab.');
      }
    }, 8000);
  });
  if(typeof window.structuredClone !== 'function'){
    window.structuredClone = function(value){ return JSON.parse(JSON.stringify(value)); };
  }
})();
