(function(){
  function eta(){ var d = new Date(Date.now() + 30 * 60000); try{ return d.toLocaleTimeString('en-IN', {hour:'numeric', minute:'2-digit', hour12:true, timeZone:'Asia/Kolkata'}).toUpperCase(); }catch(e){ return ''; } }
  function run(){
    var tl = document.querySelector('#sgh .sbd-tl');
    var ig = [].slice.call(document.querySelectorAll('#sgh .sgh-trust > *')).filter(function(e){ return /followers/i.test(e.textContent); })[0];
    /* followers chip stays in its original place under the form (user, 11 Nov) */
    var go = document.getElementById('sghGo');
    if(go){
      var el = document.getElementById('sgEtaG');
      if(!el){ el = document.createElement('div'); el.id = 'sgEtaG'; el.className = 'sg-eta'; go.parentNode.insertBefore(el, go.nextSibling); }
      var h = '⚡ Order now & get it by <b>' + eta() + '</b> on WhatsApp';
      if(el.innerHTML !== h) el.innerHTML = h;
    }
  }
  run(); setInterval(run, 1000);
})();
