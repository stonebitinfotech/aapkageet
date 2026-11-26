(function(){
  var btn = document.getElementById('sgxBtn'); if(!btn) return;

  // Sample songs as swipeable "reel" tiles (real photos only for the two couples we have videos of).
  var CDN = '/assets/';
  var SONGS = [
    { n:'Shivangi', c:'❤️ For wife', m:'Hindi romantic · for his wife', u:'audio/Shivangi_Karva_Chauth_Final_Version_1.mp3', img:'images/so_karwa_card-w500.jpg' },
    { n:'Kriti', c:'💞 Anniversary', m:'Hindi romantic · for his wife', u:'audio/Forgot_Anniversary_Version_2.mp3', img:'images/so_card_anniversary-w500.jpg' },
    { n:'Sneha', fr:'Bhai Dooj sample song for', c:'👫 Bhai Dooj', m:'Hindi emotional · bhai se behen ke liye', u:'audio/Sneha_Bhai_Dooj.mp3', img:'images/so_tile_sneha_bd-w500.jpg' },
    { n:'Rohit', fr:'Bhai Dooj sample song for', c:'👫 Bhai Dooj', m:'Hindi emotional · behen se bhai ke liye', u:'audio/Rohit_Bhai_Dooj.mp3', img:'images/so_tile_rohit_bd-w500.jpg' },
    { n:'Meera', c:'💞 1st Anniversary', m:'Hindi romantic', u:'audio/Meera_-_15Oct_11.30PM_ad_version_1.mp3', img:'images/so_tile_meera-w500.jpg' },
    { n:'Vikram', c:'🌹 For husband', m:'Hindi romantic · from his wife', u:'audio/Vikram_Husband_-_15Oct_Breaking_News_ad_version_1.mp3', img:'images/so_tile_vikram-w500.jpg' },
    { n:'Ishita', c:'🥺 Sorry song', m:'Hindi emotional', u:'audio/Ishita_-_15Oct_Sorry_ad_version_1.mp3', img:'images/so_tile_ishita-w500.jpg' },
    { n:'Gullu', c:'📱 Long distance', m:'Hindi romantic', u:'audio/65558_revised1_1.mp3', s:10, img:'images/so_tile_gullu-w500.jpg' },
    { n:'Simran', c:'❤️ For girlfriend', m:'Hindi romantic', u:'audio/Simran_I_Love_You.mp3', img:'images/so_tile_simran-w500.jpg' },
    { n:'Priya', c:'😍 To impress her', m:'Hindi romantic', u:'audio/Priya_Sun_Zara_Edit_1.mp3', img:'images/so_tile_priya-w500.jpg' },
    { n:'Karan', c:'💕 For boyfriend', m:'Hindi romantic', u:'audio/Karan_My_Sweetest_Dream.mp3', img:'images/so_tile_karan-w500.jpg' },
    { n:'Sorry', c:'🥺 For girlfriend', m:'Hindi emotional', u:'audio/GF.mp3', fr:'A song to say', img:'images/so_tile_sorry-w500.jpg' },
    { n:'Papa', c:'🙏 For parents', m:'Hindi emotional', u:'audio/DAD.mp3', img:'images/so_tile_papa-w500.jpg' }
  ];
  var PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>';
  var reel = document.getElementById('sgxReel'), au = new Audio(), curT = null;
  window.__sgxAudio = au;
  if(reel){
    SONGS.forEach(function(g){
      var t = document.createElement('button'); t.type = 'button'; t.className = 'sgx-t2';
      t.style.setProperty('--bg', g.bg || '#6B2438');
      t.setAttribute('aria-label', 'Play the song we made for ' + g.n);
      t.innerHTML = (g.img ? '<img src="' + CDN + g.img + '" alt="" loading="lazy">' : '') +
        '<span class="ch"></span><span class="eq"><i></i><i></i><i></i><i></i></span><span class="pl">' + PLAY + '</span>' +
        '<span class="bt"><span class="fr"></span><span class="nm"></span><span class="mt"></span></span><span class="pg"></span>';
      t.querySelector('.ch').textContent = g.c; t.querySelector('.fr').textContent = g.fr || 'A song we made for';
      t.querySelector('.nm').textContent = g.n; t.querySelector('.mt').textContent = g.m;
      t.addEventListener('click', function(){
        var other = window.__sgpAudio; if(other && !other.paused) other.pause();
        if(curT === t && !au.paused){ au.pause(); return; }
        if(curT !== t){
          if(curT){ curT.classList.remove('on'); curT.querySelector('.pl').innerHTML = PLAY; curT.querySelector('.pg').style.width = '0'; }
          curT = t; au.src = CDN + g.u;
          if(g.s) au.addEventListener('loadedmetadata', function once(){ au.removeEventListener('loadedmetadata', once); try{ au.currentTime = g.s; }catch(e){} });
        }
        au.play().catch(function(){});
      });
      reel.appendChild(t);
    });
    au.addEventListener('play', function(){ if(curT){ curT.classList.add('on'); curT.querySelector('.pl').innerHTML = PAUSE; } });
    au.addEventListener('pause', function(){ if(curT){ curT.classList.remove('on'); curT.querySelector('.pl').innerHTML = PLAY; } });
    au.addEventListener('timeupdate', function(){ if(curT && au.duration) curT.querySelector('.pg').style.width = (au.currentTime / au.duration * 100) + '%'; });
  }
  // the old player block is replaced by the reel
  function hideOld(){
    [].forEach.call(document.querySelectorAll('.hp'), function(h){ if(!h.closest('#sgx')) h.classList.add('sgx-hidden'); });
    var k = document.querySelector('.so-k'); if(k) k.classList.add('sgx-hidden');
    var hpA = document.getElementById('hpAudio'); if(hpA) hpA.pause();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hideOld); else hideOld();
  var hear = document.getElementById('sgxHear');
  if(hear) hear.addEventListener('click', function(){
    var r = document.querySelector('.sgx-r'); if(!r) return;
    window.scrollTo({ top: r.getBoundingClientRect().top + window.pageYOffset - 70, behavior: 'smooth' });
    var a = document.getElementById('hpAudio'), m = document.getElementById('hpMain');
    if(m && a && a.paused) setTimeout(function(){ m.click(); }, 450);
  });
  // While the offer card's own button is on screen, tuck the sticky buy bar away so it doesn't cover the panel.


  btn.addEventListener('click', function(){
    var hero = document.getElementById('sghGo');
    if(hero){ hero.click(); return; }                       // same path as the hero (opens form + pre-fills the name)
    var old = document.getElementById('sgoBtn'); if(old) old.click();
  });

  // Mirror the name typed in the hero.
  var inp = document.getElementById('sghName'), h2 = document.getElementById('sgxH2'), bt = document.getElementById('sgxBtnT'), OCC = '';
  function sync(){
    var n = inp ? String(inp.value || '').replace(/[<>"]/g, '').trim() : '';
    var who = n ? n + ' ko' : 'unhe';
    h2.innerHTML = 'Aaj hi <em></em> rulaao. Khushi se \uD83D\uDE2D'; h2.querySelector('em').textContent = who;
    bt.textContent = n && n.length <= 10 ? 'Create ' + n + (/s$/i.test(n) ? '’' : '’s') + ' song' : 'Create their song';
  }
  var own = document.getElementById('sgxIn');
  if(own){
    own.addEventListener('input', function(){
      if(inp){ inp.value = own.value; inp.dispatchEvent(new Event('input', { bubbles: true })); } else sync();
    });
    if(window.matchMedia('(max-width:899px)').matches) own.placeholder = '\uD83D\uDC9D Kiske liye? Unka naam likho\u2026';
    own.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); btn.click(); } });
  }
  if(inp){ inp.addEventListener('input', function(){ if(own && document.activeElement !== own) own.value = inp.value; sync(); }); }
  sync();

  // Delivery time comes from the existing block's own logic (#sgoLive).
  var tries = 0, iv = setInterval(function(){
    var occ = document.getElementById('sgoOcc'), live = document.getElementById('sgoLive');
    var txt = occ ? occ.textContent.replace(/\s+/g, ' ').trim() : '';
    if(live && /by\s/i.test(live.textContent)){
      var t = live.textContent.match(/by\s+([0-9:]+\s*[AP]M)/i);
      if(t){ document.getElementById('sgxEta').innerHTML = '⚡ <span class="sgx-ab">Abhi order karo → </span><b>' + t[1] + '</b> tak WhatsApp pe' }
    }
    if(live && /by\s/i.test(live.textContent) || ++tries > 30) clearInterval(iv);
  }, 200);
})();
