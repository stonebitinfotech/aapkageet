(function(){
  function eta(){ var d = new Date(Date.now() + 30 * 60000); try{ return d.toLocaleTimeString('en-IN', {hour:'numeric', minute:'2-digit', hour12:true, timeZone:'Asia/Kolkata'}).toUpperCase(); }catch(e){ return ''; } }
  function run(){
    var b = document.getElementById('sarBtn');
    if(b && !b.getAttribute('data-en')){ b.innerHTML = '<span>Create their song →</span><small>Just a 1-min form</small>'; b.setAttribute('data-en', '1'); }
    var c = document.querySelector('.sar-cta'); if(!c) return;
    var el = c.querySelector('.sg-eta3'); if(!el){ el = document.createElement('div'); el.className = 'sg-eta3'; c.appendChild(el); }
    var h = '⚡ Order now & get it by <b>' + eta() + '</b> on WhatsApp'; if(el.innerHTML !== h) el.innerHTML = h;
  }
  run(); setInterval(run, 1000);
})();
