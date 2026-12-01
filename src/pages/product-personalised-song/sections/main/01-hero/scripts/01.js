(function(){
  var inp = document.getElementById('sghName'); if(!inp) return;
  var H = document.getElementById('sghNameH'),
      C = document.getElementById('sghNameC'), T = document.getElementById('sghGoT');
  function clean(v){ return String(v || '').replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim(); }
  function render(){
    var n = clean(inp.value);
    H.textContent = n || 'their name.';
    H.classList.toggle('sgh-noq', !n);
    C.textContent = n || 'someone special';
    var IM = document.getElementById('sghIma'); if(IM){ IM.hidden = !n; document.getElementById('sghImaN').textContent = n; }
    T.textContent = n && n.length <= 10 ? 'Create ' + n + (/s$/i.test(n) ? '’' : '’s') + ' song' : 'Create their song';
  }
  if(!window.sgHome && !window.__sghOpen){
    window.__sghOpen = 1;
    document.addEventListener('click', function(e){
      var a = e.target.closest && e.target.closest('#sgh [data-sg-open]');
      if(a && window.sgOpenForm){ e.preventDefault(); window.sgOpenForm(); }
    });
  }
  inp.addEventListener('input', render);
  // Real delivery estimate: songs are delivered 24x7 within 30 minutes.
  var E = document.getElementById('sghEta');
  function eta(){ if(!E) return; var d = new Date(Date.now() + 30*60000);
    var t = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
    E.innerHTML = '&#9889; Abhi order &rarr; <b>' + t + '</b> tak WhatsApp pe'; }
  eta(); setInterval(eta, 30000);
  inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); document.getElementById('sghGo').click(); } });

  // After the order form opens, put the typed name into its "Their name" field and the picked
  // person (Wife / Girlfriend / Husband / Boyfriend tile) into "Who's this special song for?".
  var rel = '';
  function setVal(el, v){
    var proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function prefill(){
    var n = clean(inp.value), r = rel; if(!n && !r) return;
    if(window.sgSongForm){ window.sgSongForm.set({ name: n, rel: r }); return; } // goes along to /create-song
    var tries = 0, iv = setInterval(function(){
      var f = document.getElementById('es-text3312'), s = document.getElementById('es-select8099');
      if(f && f.offsetParent !== null){
        clearInterval(iv);
        if(n && !f.value) setVal(f, n);
        if(r && s){
          var re = new RegExp('\\b' + r + '\\b', 'i');
          for(var i = 0; i < s.options.length; i++){ if(s.options[i].value && re.test(s.options[i].text)){ setVal(s, s.options[i].value); break; } }
        }
      } else if(++tries > 40) clearInterval(iv);
    }, 150);
  }
  document.getElementById('sghGo').addEventListener('click', prefill);

  // "Kiske liye banana hai gaana?" tiles: tap one → the form opens with that person already picked.
  var K = document.getElementById('sgk');
  if(K) K.addEventListener('click', function(e){
    var b = e.target.closest('[data-rel]'); if(!b) return;
    rel = b.getAttribute('data-rel');
    [].forEach.call(K.querySelectorAll('.sgk-t'), function(t){ t.classList.toggle('on', t === b); });
    if(window.sgOpenForm) window.sgOpenForm(); else { document.getElementById('sghGo').click(); return; }
    prefill();
  });

  // Three reaction reels play one after the other; each has its own tag + caption.
  var A = document.getElementById('sghVid'), B = document.getElementById('sghVid2'), C3 = document.getElementById('sghVid3'), snd = document.getElementById('sghSnd');
  var tag = document.getElementById('sghTag'), capS = document.getElementById('sghCapS'), cap = document.getElementById('sghCap'), bar = document.getElementById('sghBar');
  if(A && B){
    var clips = [
      { v: A, tag: '\uD83E\uDE94 Karwa Chauth', s: 'Now playing', c: '\u201C<em>Shivangi, Shivangi</em>, tere naam se hi\u2026\u201D',
        back: '/assets/images/so_reaction_couple-w500.jpg', bp: '10% 40%',
        rq: 'The problem now is she makes me listen to the song every other day \uD83D\uDE02\u2764\uFE0F', ra: '\u2014 Mayank Pal' },
      { v: B, tag: '\u2764\uFE0F Anniversary', s: '', c: '\u201C<em>Kriti</em>, tu saamne aaye toh\u2026\u201D',
        back: '/assets/images/so_reaction_kriti2-w500.jpg', bp: '20% 0%',
        rq: 'I normally don\u2019t write reviews\u2026 but this was genuinely different.', ra: '\u2014 Vikram Singh' }
    ], cur = 0, muted = true;
    if(C3) clips.push({ v: C3, tag: '\uD83D\uDC8C Long Distance', s: '', c: '\u201C<em>Rahul</em>, ye gaana hai tere naam\u2026\u201D',
        back: '/assets/images/so_reaction_rahul_back-w500.jpg', bp: '50% 30%',
        rq: 'The problem now is she makes me listen to the song every other day \uD83D\uDE02\u2764\uFE0F', ra: '\u2014 Mayank Pal' });
    function show(i){
      var c = clips[i]; cur = i;
      clips.forEach(function(x, j){ x.v.classList.toggle('sgh-off', j !== i); if(j !== i){ x.v.pause(); } });
      var bk = document.getElementById('sghBack'), rv = document.getElementById('sghRv');
      if(bk && rv){
        bk.style.opacity = rv.style.opacity = 0;
        setTimeout(function(){
          bk.src = c.back; bk.style.objectPosition = c.bp;
          document.getElementById('sghRvQ').textContent = c.rq; document.getElementById('sghRvA').textContent = c.ra;
          bk.style.opacity = rv.style.opacity = 1;
        }, 300);
      }
      tag.textContent = c.tag; capS.textContent = c.s; capS.parentNode.style.display = c.s ? '' : 'none'; cap.innerHTML = c.c;
      c.v.muted = muted; c.v.currentTime = 0;
      var pl = c.v.play(); if(pl && pl.catch) pl.catch(function(){});
    }
    clips.forEach(function(c, i){
      c.v.addEventListener('ended', function(){ show((i + 1) % clips.length); });
      c.v.addEventListener('timeupdate', function(){ if(i === cur && c.v.duration) bar.style.transform = 'scaleX(' + (c.v.currentTime / c.v.duration) + ')'; });
    });
    if(C3) B.addEventListener('playing', function once3(){ B.removeEventListener('playing', once3); C3.preload = 'auto'; C3.load(); });
    A.addEventListener('timeupdate', function once(){ if(!A.duration || A.currentTime < A.duration * .5) return; A.removeEventListener('timeupdate', once); B.preload = 'auto'; B.load(); }); A.addEventListener('playing', function once0(){ A.removeEventListener('playing', once0); clips.forEach(function(c){ var im = new Image(); im.src = c.back; }); });
    if(snd){
      var ON = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/></svg><span>Sound on</span>', OFF = snd.innerHTML;
      snd.addEventListener('click', function(e){
        e.stopPropagation();
        muted = !muted; var v = clips[cur].v; v.muted = muted;
        if(!muted){ v.currentTime = 0; var pp = v.play(); if(pp && pp.catch) pp.catch(function(){}); }
        snd.innerHTML = muted ? OFF : ON;
      });
    }
    var anim = document.getElementById('sghAnim');
    var ANIM = '/assets/images/so_reaction_shivangi_anim.webp';
    var OFF2 = snd ? snd.innerHTML : '', ON2 = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/></svg><span>Sound on</span>';
    function setSnd(){ if(snd) snd.innerHTML = muted ? OFF2 : ON2; }
    // Phones in power-saving mode and some in-app browsers refuse to autoplay video, but they still
    // animate images: show a moving WebP of the reaction instead, and switch to the real video once it plays.
    function showAnim(){ if(!anim || !anim.hidden) return; anim.src = ANIM; anim.hidden = false; }
    clips.forEach(function(c){ c.v.addEventListener('playing', function(){ if(anim) anim.hidden = true; }); });
    function playCur(withSound){
      var v = clips[cur].v;
      if(withSound){ muted = false; v.muted = false; setSnd(); }
      var p = v.play(); if(p && p.catch) p.catch(function(){ showAnim(); });
    }
    var pl0 = A.play && A.play(); if(pl0 && pl0.catch) pl0.catch(function(){ showAnim(); });
    setTimeout(function(){ if(A.paused && !A.currentTime && cur === 0) showAnim(); }, 2500);
    function firstTouch(){ if(clips[cur].v.paused) playCur(false); }
    ['touchend', 'click'].forEach(function(ev){ document.addEventListener(ev, firstTouch, { once: true, passive: true }); });
    // Tapping the video itself turns sound on/off (and starts it if it was blocked).
    var scr = A.parentNode;
    scr.addEventListener('click', function(e){
      if(e.composedPath().some(function(n){ return n.tagName === 'BUTTON'; })) return;
      var v = clips[cur].v;
      if(v.paused){ playCur(true); return; }
      muted = !muted; v.muted = muted; if(!muted){ v.currentTime = 0; v.play(); } setSnd();
    });
  }
})();
