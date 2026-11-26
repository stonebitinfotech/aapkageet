(function(){
  function eta(){ var d = new Date(Date.now() + 30 * 60000); try{ return d.toLocaleTimeString('en-IN', {hour:'numeric', minute:'2-digit', hour12:true, timeZone:'Asia/Kolkata'}).toUpperCase(); }catch(e){ return ''; } }
  function set(sel, html){ var e = document.querySelector(sel); if(e && e.getAttribute('data-en') !== html){ e.innerHTML = html; e.setAttribute('data-en', html); } }
  function run(){
    set('#sgx .sgx-rk', '<span>🎧 Sample songs</span> · tap to listen');
    set('#sgx .sgx-h', 'Surprise them <em>now</em> 🎁');
    set('#sgx .sgx-sub', 'Chocolates get forgotten. <b>This song won’t.</b>');
    var li = document.querySelectorAll('#sgx .sgx-ul li span');
    var T = ['Their <b>name</b> in the song', 'Your <b>story</b> in the lyrics', 'On <b>WhatsApp</b> in 30 min'];
    for(var i = 0; i < li.length && i < 3; i++){ if(li[i].getAttribute('data-en') !== T[i]){ li[i].innerHTML = T[i]; li[i].setAttribute('data-en', T[i]); } }
    var b = document.querySelector('#sgxBtn small'); if(b && b.textContent !== 'Just a 1-min form') b.textContent = 'Just a 1-min form';
    var bt = document.getElementById('sgxBtnT'); if(bt && /^create their song$/i.test(bt.textContent.trim()) && bt.textContent !== 'Create their song') bt.textContent = 'Create their song';
    var btn = document.getElementById('sgxBtn');
    if(btn){ var el = document.getElementById('sgEta2'); if(!el){ el = document.createElement('div'); el.id = 'sgEta2'; el.className = 'sg-eta2'; var ref = document.getElementById('sgxEta') || btn; ref.parentNode.insertBefore(el, ref); }
      var h = '⚡ Order now & get it by <b>' + eta() + '</b> on WhatsApp'; if(el.innerHTML !== h) el.innerHTML = h; }
  }
  run(); setInterval(run, 1000);
})();
