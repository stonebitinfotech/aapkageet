(function(){ // real count: 47,876 paid song orders (SKU SONG-BASIC) from 3 Jun to 8 Nov 2026, checked in Shopify -> show 45,000+
  // also runs on late-rendered text (EasySell popup header) and relabels the Karwa Chauth hero tag after its season
  var KC_END = Date.parse('2026-10-31T23:59:59+05:30');
  function fixNode(n){
    var v = n.nodeValue; if(!v) return;
    if(v.indexOf('30,000+') > -1) v = v.replace(/30,000\+/g, '45,000+');
    if(n.parentNode && n.parentNode.tagName === 'B' && n.parentNode.closest && n.parentNode.closest('.sg-toast') && /^others?$/i.test(v.trim())) v = 'a loved one';
    if(v.trim() === '30,000' && n.parentNode && n.parentNode.classList && n.parentNode.classList.contains('big')) v = v.replace('30,000', '45,000');
    if(Date.now() > KC_END && /Karwa Chauth/.test(v) && n.parentNode && n.parentNode.id === 'sghTag') v = v.replace(/🪔\s*Karwa Chauth/, '💖 For Wife').replace(/Karwa Chauth/, 'For Wife');
    if(v !== n.nodeValue) n.nodeValue = v;
  }
  function swap(root){
    var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null), n;
    while((n = w.nextNode())) fixNode(n);
  }
  function start(){
    swap();
    var q = [], t = 0;
    new MutationObserver(function(ms){
      ms.forEach(function(m){ if(m.type === 'characterData') q.push(m.target.parentNode); else m.addedNodes.forEach(function(a){ q.push(a.nodeType === 3 ? a.parentNode : a); }); });
      if(!t) t = requestAnimationFrame(function(){ t = 0; var x = q; q = []; x.forEach(function(r){ if(r && r.nodeType === 1) swap(r); }); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if(document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
(function(){ // festival + business chips: Diwali/Bhai Dooj first in their season, Business/Shop always visible
  if(window.__sgFest) return; window.__sgFest = 1;
  var now = Date.now();
  var DW_END = Date.parse('2026-11-08T23:59:59+05:30'), BD_END = Date.parse('2026-11-11T23:59:59+05:30');
  var phase = now <= DW_END ? 'dw' : 'bd'; /* 12 Nov: the 'bd' look is now the permanent page design (it used to switch off after Bhai Dooj) */
  var OCC = phase === 'dw' ? [/diwali/i, /bhai\s*dooj/i] : [];
  var OCCSHOW = (now <= BD_END) ? [/bhai\s*dooj/i] : [];  // Bhai Dooj stays visible but data says Birthday/Impress lead
  var REL = [];  // keep the data-ranked order (Wife, Girlfriend, Husband ...)
  var SHOW = [/business|shop/i];
  function find(bs, re){ for(var i = 0; i < bs.length; i++) if(re.test(bs[i].textContent)) return bs[i]; return null; }
  function fix(id, front, show){
    var w = document.querySelector('.sg-chips[data-for="' + id + '"]'); if(!w || w.getAttribute('data-sg-fest')) return;
    w.setAttribute('data-sg-fest', '1');
    var bs = [].slice.call(w.querySelectorAll('button:not(.more)'));
    for(var i = front.length - 1; i >= 0; i--){ var b = find(bs, front[i]); if(b){ b.classList.remove('x'); w.insertBefore(b, w.firstChild); } }
    show.forEach(function(re){ var b = find(bs, re); if(!b) return; b.classList.remove('x'); var at = w.querySelector('button.x') || w.querySelector('button.more'); if(at) w.insertBefore(b, at); else w.appendChild(b); });
  }
  // Business/Shop picked: the name field asks for the shop's name
  // placeholders follow the relationship: shop name for Business/Shop, sibling examples for Sister/Brother
  function ph(el, want){ if(!el) return; if(!el.hasAttribute('data-sg-ph')) el.setAttribute('data-sg-ph', el.placeholder || ''); var v = want || el.getAttribute('data-sg-ph'); if(el.placeholder !== v) el.placeholder = v; }
  function biz(){
    var rel = document.getElementById('es-select8099'), nm = document.getElementById('es-text3312'); if(!rel || !nm) return;
    var r = rel.value || '', isBiz = /business|shop/i.test(r), isSib = /sister|brother/i.test(r);
    ph(nm, isBiz ? 'Dukaan / Business ka naam' : isSib ? 'e.g. Priya, Didi, Bhaiya, Golu...' : '');
    ph(document.getElementById('sg-story'), isSib ? 'e.g. Bachpan mein remote ke liye ladte the. Meri har galti mummy se chhupa leti thi. Shaadi ke baad ab door hai, par sabse kareeb wahi hai...' : '');
  }
  // Bhai Dooj phase only: hero headline, hero name placeholder and the price-block subline speak to the lifafa angle
  function bdCopy(){ /* headline + name placeholder stay universal (data: most orders are Wife/GF/Husband, Birthday/Impress) */ }

  function etaTxt(){ var d = new Date(Date.now() + 30*60000); try{ return d.toLocaleTimeString('en-IN', {hour:'numeric', minute:'2-digit', hour12:true, timeZone:'Asia/Kolkata'}).toUpperCase(); }catch(e){ return ''; } }
  function bdTop(){
    if(phase !== 'bd') return;
    var c1 = document.querySelector('#sgh .dwl-c1'); if(c1 && c1.textContent !== 'GET READY FOR') c1.textContent = 'GET READY FOR';
    var sec = document.getElementById('sgh'); if(!sec || !document.body) return;
    var box = document.getElementById('sgdBox');
    if(!box){
      box = document.createElement('div'); box.className = 'sbd-bar'; box.id = 'sgdBox';
      box.innerHTML = '<div class="sgd-in"><div class="sgd-l"><span class="sgd-k">Your song arrives in</span><span class="sgd-m">30 minutes</span><span class="sgd-n"><svg viewBox="0 0 24 24"><path fill="#25D366" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/><path fill="#fff" d="M8.6 7.2c.2-.4.4-.4.6-.4h.5c.2 0 .4 0 .5.4l.8 1.9c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.5.8 1.1 1.5 2 2 .2.1.4.1.5 0l.6-.7c.2-.2.4-.2.6-.1l1.8.9c.2.1.3.2.3.4 0 .5-.2 1.200-.8 1.5-.6.4-1.5.5-2.6.1-1.3-.5-2.6-1.4-3.6-2.8-.8-1-1.2-2-1.2-2.8 0-.9.4-1.5.6-1.7z"/></svg><b>WhatsApp</b> &amp; <svg viewBox="0 0 24 24"><rect x="2" y="4.5" width="20" height="15" rx="3" fill="#EA4335"/><path d="M3.5 6.5 12 13l8.5-6.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Email</b></span></div><span class="sgd-x"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><b>24×7</b><small>open</small></span></div>';
      sec.insertBefore(box, sec.firstChild);
    }
    var t = document.getElementById('sgdT'), v = etaTxt(); if(t && t.textContent !== v) t.textContent = v;
  }
  function bdCF(){
    if(phase !== 'bd') return;
    var sec = document.getElementById('sgh'); if(!sec) return;
    var art = sec.querySelector('.sgh-art'); if(!art) return;
    var cf = sec.querySelector('.sbd-cf');
    if(cf){ var ov = art.querySelectorAll('video'); for(var q = 0; q < ov.length; q++){ if(!ov[q].paused) ov[q].pause(); } return; }
    if(!(window.matchMedia && matchMedia('(max-width:899px)').matches)) return;
    var F = '/assets/';
    var C = [
      { v: F + 'videos/so_reaction_shivangi.mp4', p: F + 'images/so_reaction_shivangi-w600.jpg', t: '💍 For wife', c: '“<em>Shivangi, Shivangi</em>, tere naam se hi…”' },
      { v: F + 'videos/so_rx_ojasvi.mp4', p: F + 'images/so_rx_ojasvi.jpg', t: '🎂 Birthday', c: '“Happy Birthday <em>Ojasvi</em>, tu hai sabse pyaari…”' },
      { v: F + 'videos/so_reaction_naam.mp4', p: F + 'images/so_reaction_naam-w600.jpg', t: '❤️ Anniversary', c: '“<em>Kriti</em>, tu saamne aaye toh…”' },
      { v: F + 'videos/so_rx_carsong.mp4', p: F + 'images/so_rx_carsong.jpg', t: '🚗 Surprise', c: '“Car mein gaana chala… aur usme <em>mera naam</em> tha 🥹”' },
      { v: F + 'videos/so_rx_bestie.mp4', p: F + 'images/so_rx_bestie.jpg', t: '🤝 Best friend', c: '“Hamari <em>friendship</em> ka gaana 🥹”' },
      { v: F + 'videos/so_rx_anniv2.mp4', p: F + 'images/so_rx_anniv2.jpg', t: '💍 Anniversary', c: '“Made just for <em>you</em>…”' },
      { v: F + 'videos/so_reaction_rahul.mp4', p: F + 'images/so_reaction_rahul-w600.jpg', t: '💌 Far away', c: '“<em>Rahul</em>, ye gaana hai tere naam…”' }
    ];
    var OFF = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/></svg>';
    var ON = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1A9 9 0 0 0 14 3.2z"/></svg>';
    cf = document.createElement('div'); cf.className = 'sbd-cf';
    var h = '';
    C.forEach(function(c, i){ h += '<div class="sbd-cd" data-i="' + i + '"><img src="' + c.p + '" alt="" loading="' + (i ? 'lazy' : 'eager') + '"><video muted playsinline webkit-playsinline preload="' + (i ? 'none' : 'auto') + '" poster="' + c.p + '" data-src="' + c.v + '"></video><span class="sbd-ct">' + c.t + '</span><button type="button" class="sbd-cs" aria-label="Sound">' + OFF + '</button><div class="sbd-cn">' + c.c + '</div></div>'; });
    h += '<button type="button" class="sbd-ca p" aria-label="Previous">‹</button><button type="button" class="sbd-ca n" aria-label="Next">›</button><div class="sbd-cdots">' + C.map(function(){ return '<i></i>'; }).join('') + '</div>';
    cf.innerHTML = h; art.parentNode.insertBefore(cf, art);
    var cards = cf.querySelectorAll('.sbd-cd'), dots = cf.querySelectorAll('.sbd-cdots i'), n = cards.length, cur = 0, muted = true;
    function vid(k){ return cards[k].querySelector('video'); }
    function go(k){
      cur = (k + n) % n;
      for(var j = 0; j < n; j++){
        var hn = Math.floor(n / 2), r = ((j - cur + n + hn) % n) - hn; if(r > 1 || r < -1) r = 9; cards[j].setAttribute('data-r', r); dots[j].classList.toggle('on', j === cur);
        var v = vid(j);
        if(j === cur){ if(!v.getAttribute('src')){ v.src = v.getAttribute('data-src'); } v.muted = muted; try{ v.currentTime = 0; }catch(e){} var pl = v.play(); if(pl && pl.catch) pl.catch(function(){}); }
        else if(!v.paused) v.pause();
        cards[j].querySelector('.sbd-cs').innerHTML = (j === cur && !muted) ? ON : OFF;
      }
      var nx = vid((cur + 1) % n); if(!nx.getAttribute('src')){ nx.preload = 'auto'; nx.src = nx.getAttribute('data-src'); }
    }
    for(var j = 0; j < n; j++){ (function(j){
      var v = vid(j);
      v.addEventListener('ended', function(){ if(j === cur) go(cur + 1); });
      v.addEventListener('playing', function(){ cards[j].querySelector('img').style.opacity = 0; });
      v.addEventListener('timeupdate', function(){ if(v.duration) cards[j].style.setProperty('--p', (v.currentTime / v.duration * 100).toFixed(1) + '%'); });
      cards[j].addEventListener('click', function(e){
        if(j !== cur){ go(j); return; }
        if(e.target.closest('.sbd-cs') || true){ muted = !muted; v.muted = muted; if(!muted && v.paused){ var pl = v.play(); if(pl && pl.catch) pl.catch(function(){}); } cards[j].querySelector('.sbd-cs').innerHTML = muted ? OFF : ON; }
      });
    })(j); }
    cf.querySelector('.sbd-ca.p').addEventListener('click', function(e){ e.stopPropagation(); go(cur - 1); });
    cf.querySelector('.sbd-ca.n').addEventListener('click', function(e){ e.stopPropagation(); go(cur + 1); });
    var sx = null, sy = 0;
    cf.addEventListener('touchstart', function(e){ sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
    cf.addEventListener('touchend', function(e){ if(sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null; if(Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1)); }, {passive:true});
    var ov2 = art.querySelectorAll('video'); for(var q2 = 0; q2 < ov2.length; q2++){ ov2[q2].pause(); ov2[q2].removeAttribute('autoplay'); ov2[q2].preload = 'none'; }
    go(0);
  }
  function bdLook(){
    if(phase !== 'bd') return;
    var de = document.documentElement; if(!de.classList.contains('sg-light')) de.classList.add('sg-bd', 'sg-light'); var tc=document.querySelector('meta[name="theme-color"]'); if(!tc){ tc=document.createElement('meta'); tc.name='theme-color'; document.head.appendChild(tc); } if(tc.content!=='#fff1f6') tc.content='#fff1f6'; if(de.classList.contains('dwl-on') || de.classList.contains('dwl-bhai')) de.classList.remove('dwl-on', 'dwl-bhai');
    var sec = document.getElementById('sgh'); if(!sec) return;
    var tst = document.querySelector('.sg-toast'); if(tst && !tst.getAttribute('data-bd')){ var tp = parseFloat(getComputedStyle(tst).top); if(tp >= 0 && tp < 70){ tst.style.setProperty('top', '74px', 'important'); tst.setAttribute('data-bd', '1'); } }
    var pr = sec.querySelector('.sgh-price'), go = document.getElementById('sghGo'); var eta = document.getElementById('sgEtaG'); var anc = (eta && sec.contains(eta)) ? eta : go; if(pr && anc && anc.parentNode && anc.nextElementSibling !== pr){ anc.parentNode.insertBefore(pr, anc.nextSibling); pr.classList.add('sbd-pr'); }
    if(pr){ var off = pr.querySelector('i'); if(off && off.getAttribute('data-dwl') && off.textContent !== off.getAttribute('data-dwl')) off.textContent = off.getAttribute('data-dwl'); }
    var h1 = sec.querySelector('h1.sgh-h'); if(h1 && !sec.querySelector('.sbd-tl')){ var tl = document.createElement('div'); tl.className = 'sbd-tl'; tl.innerHTML = '<span><b>\u2605\u2605\u2605\u2605\u2605</b> 45,000+ songs delivered</span>'; h1.parentNode.insertBefore(tl, h1.nextSibling); }
    var inn = sec.querySelector('.sgh-in');
    if(false && inn && !sec.querySelector('.sbd-strip')){ /* Bhai Dooj strip removed 10 Nov (user) */
      var st = document.createElement('button'); st.type = 'button'; st.className = 'sbd-strip';
      st.innerHTML = '<img src="/assets/images/so_bd_banner_art-w160.jpg" alt="" width="40" height="40"><span><b>Bhai Dooj special</b><small>Behen ya bhai ke naam ka gaana</small></span><em>Banao \u203A</em>';
      st.addEventListener('click', function(){
        var card = document.querySelector('#sgpGrid .sgp-card[data-fill="Bhai Dooj"]');
        if(card){ card.click(); return; }
        var go = document.getElementById('sghGo'); if(go) go.click();
      });
      inn.parentNode.insertBefore(st, inn);
    }
    var bar = document.getElementById('sgdBox'); if(bar && !bar.getAttribute('data-sc')){ bar.setAttribute('data-sc', '1'); var onS = function(){ bar.classList.toggle('sc', (window.scrollY || 0) > 8); }; window.addEventListener('scroll', onS, {passive:true}); onS(); }
  }

  function bdCd(){
    var el = document.getElementById('sbdCd'); if(!el) return;
    var s = Math.max(0, Math.floor((BD_END - Date.now()) / 1000)), d = Math.floor(s/86400), h = Math.floor(s%86400/3600), m = Math.floor(s%3600/60), x = s%60;
    var v = (d ? d + 'd ' : '') + h + 'h ' + (m < 10 ? '0' : '') + m + 'm ' + (x < 10 ? '0' : '') + x + 's'; if(el.textContent !== v) el.textContent = v;
  }
  // live proof under the CTA: paid orders in the last 60 min from the same real-orders feed the toast uses; hidden if feed fails or count < 5
  var LIVE_N = 0;
  function liveFetch(){
    if(phase !== 'bd') return;
    var url = window.SG_FEED || 'https://script.google.com/macros/s/AKfycbyHqmtfSohTBBjnUZ_sz5-UhQMLvJnOJFoy55kEZzOrVhssTA_U8G3RobrqVXtzVQ8kBw/exec';
    fetch(url).then(function(r){ return r.json(); }).then(function(d){
      if(!d || !d.ok || !d.recent) return; var now = Date.now();
      LIVE_N = d.recent.filter(function(x){ return now - x.t < 3600000 && now - x.t >= 0; }).length; liveShow();
    }).catch(function(){});
  }
  function liveShow(){
    var box = document.querySelector('#sgh .sgh-box'); if(!box) return;
    var el = box.querySelector('.sbd-live');
    if(LIVE_N < 5){ if(el) el.remove(); return; }
    if(!el){ el = document.createElement('p'); el.className = 'sbd-live'; box.appendChild(el); }
    var txt = '<i></i><span><b>' + (LIVE_N >= 20 ? '20+' : LIVE_N) + ' orders</b> in the last hour</span>';
    if(el.innerHTML !== txt) el.innerHTML = txt;
  }
  function btnTxt(){
    if(phase !== 'bd') return;
    var t = document.getElementById('sghGoT'); if(t && t.textContent === 'Get their song in 30 min') t.textContent = 'Create their song'; /* unified CTA text 10 Nov */
  }
  liveFetch(); setInterval(liveFetch, 120000);
  bdCopy(); bdTop(); bdLook(); bdCF(); bdCd(); btnTxt();
  setInterval(function(){ fix('es-select8696', OCC, OCCSHOW); fix('es-select8099', REL, SHOW); biz(); bdCopy(); bdTop(); bdLook(); bdCF(); bdCd(); btnTxt(); liveShow(); }, 250);
})();
