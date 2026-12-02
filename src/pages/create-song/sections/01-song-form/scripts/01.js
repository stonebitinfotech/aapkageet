/* Song order form page (/create-song): 7 chat-style steps → order saved with every answer → Razorpay (window.sgCheckout.pay).
 * The home page's "Create song" buttons link here with what was already picked: ?rel=wife&name=Priya&occasion=Birthday
 * (several occasion guesses can be joined with |). The phone's Back button goes one step back inside the form. */
(function(){
  var F = document.getElementById('sgz'); if(!F || F.__sgz) return; F.__sgz = 1;
  function $(id){ return document.getElementById(id); }

  var ORDER = ['rel', 'name', 'occ', 'story', 'sound', 'contact', 'pay'];
  // Same questions as the old order form: the admin's order view and the live "X ordered a song" popups read these.
  var LABEL = { rel: "Who's this special song for?❤️", name: 'What should we call them?✨', say: 'How should we pronounce it? 🗣️',
    occ: "What's the occasion?🎉", story: 'Tell us your story...❤️', lang: 'What language should your song be in?🌍',
    mood: 'How should your song feel?🎶', voice: '🎤 Who should sing your song?', line: 'A special line to add' };
  var A = { rel: '', name: '', occ: 'Birthday 🎂', occPicked: false, story: '', lang: 'Hinglish 💛', mood: '', voice: 'Female 👩',
    voicePicked: false, say: '', line: '', your: '', phone: '', email: '', pin: '', state: '', statePicked: false, code: '', off: 0 };
  var pre = {}; // answers given before the form opened (hero name box, occasion cards): those steps are skipped once
  var cur = 'rel', hot = 0, busy = false, tracked = false, moving = false;

  /* ---------- helpers ---------- */
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clean(v){ return String(v || '').replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim(); }
  function bare(v){ return String(v || '').replace(/^my\s+/i, '').replace(/[\u2190-\u2BFF\uD800-\uDFFF\uFE0F\u200D\u20E3]/g, '').replace(/\s+/g, ' ').trim(); }
  function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
  function word(v){ return bare(v).split(' ')[0]; }
  // Meta Pixel event for the song (the base code comes from Admin → Settings → Custom code)
  function pixel(ev, extra){
    try{
      if(typeof window.fbq !== 'function') return;
      var d = { currency: 'INR', content_type: 'product', content_ids: [String(ITEM.variantId)], content_name: ITEM.title, num_items: 1 };
      for(var k in extra) d[k] = extra[k];
      window.fbq('track', ev, d);
    }catch(e){}
  }
  function rupees(p){ return '₹' + (Math.max(0, p) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
  function eta(){ return new Date(Date.now() + 30 * 60000).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase(); }

  // the song product with its price from Admin → Products (the server checks the price again when the order is made)
  var CAT = (window.__SITE_DATA__ || {}).catalog || [];
  var P = CAT.filter(function(c){ return c.handle === 'personalised-song-aapki-kahani-aapka-geet'; })[0]
    || CAT.filter(function(c){ return /song/i.test(c.title); })[0] || { variant: {} };
  var PRICE = P.variant.price || 29900;
  var ITEM = { variantId: P.variant.id || '48497569005668', productId: P.id || '8567424680036',
    title: P.title || 'Personalised Song Gift', quantity: 1, price: PRICE };

  /* who the song is for → the words used in the questions */
  function kind(){
    var r = A.rel.toLowerCase();
    if(/business|shop/.test(r)) return 'it';
    if(/husband|boyfriend|dad|\bson\b|brother/.test(r)) return 'he';
    if(/wife|girlfriend|mom|daughter|sister/.test(r)) return 'she';
    return 'they';
  }
  function relWord(){
    var r = bare(A.rel).toLowerCase();
    return !r || r === 'other' ? 'loved one' : r;
  }
  function autoVoice(){ var r = A.rel.toLowerCase(); return /girlfriend|wife/.test(r) ? 'Male 👨' : 'Female 👩'; }

  /* ---------- text with {placeholders} (kept as written in the section, so the admin can change it) ---------- */
  var T = [].map.call(F.querySelectorAll('[data-t]'), function(el){ return { el: el, t: el.innerHTML }; });
  function values(){
    var k = kind(), i = ORDER.indexOf(cur), occ = bare(A.occ) === 'Others' ? 'special' : bare(A.occ);
    var name = esc(A.name);
    return {
      rel: esc(relWord()), name: name, Name: A.name ? esc(cap(A.name)) : 'your ' + esc(relWord()),
      her: { she: 'her', he: 'his', they: 'their', it: 'its' }[k],
      She: { she: 'She', he: 'He', they: 'They', it: 'Everyone' }[k],
      is: k === 'they' ? 'are' : 'is',
      occasion: esc(occ), A: /^[aeiou]/i.test(occ) ? 'An' : 'A',
      eta: eta(), n: hot >= 30 ? '30+' : String(hot), price: rupees(PRICE - A.off),
      step: String(i + 1), pct: String(Math.round(i / 7 * 100))
    };
  }

  /* ---------- drawing the current step ---------- */
  function render(){
    var i = ORDER.indexOf(cur), v = values();
    T.forEach(function(x){
      var h = x.t.replace(/\{(\w+)\}/g, function(m, key){ return key in v ? v[key] : m; });
      if(x.el.innerHTML !== h) x.el.innerHTML = h;
    });
    [].forEach.call(F.querySelectorAll('.sgz-s'), function(s){ s.classList.toggle('on', s.getAttribute('data-step') === cur); });
    $('sgzBack').hidden = i === 0;
    $('sgzStepN').hidden = i > 1;
    $('sgzPct').hidden = i < 2;
    $('sgzBar').style.width = ((i + 1) / 7 * 100) + '%';
    $('sgzSum').hidden = $('sgzEta').hidden = !(i >= 1 && i <= 5);
    $('sgzHot').hidden = !(i === 0 && hot >= 3);
    $('sgzHot2').hidden = hot < 3;
    $('sgzSumS').textContent = $('sgzCardS').textContent = A.occ + ' \u00B7 ' + A.lang + ' \u00B7 ' + word(A.voice) + ' voice';

    var you = { name: A.rel, occ: A.name, story: A.occ, sound: A.story ? '✍️ ' + (A.story.length > 90 ? A.story.slice(0, 88) + '…' : A.story) : 'Skip',
      contact: A.lang + ' · ' + A.voice, pay: 'Done ✅' }[cur] || '';
    var Y = $('sgzYou');
    if(Y.textContent !== you){ Y.textContent = you; Y.classList.remove('pop'); void Y.offsetWidth; Y.classList.add('pop'); }
    Y.hidden = !you;

    // picked answers stay highlighted; a picked answer from "More" keeps that list open
    [].forEach.call(F.querySelectorAll('[data-v]'), function(b){
      var step = b.closest('.sgz-s').getAttribute('data-step');
      var on = b.getAttribute('data-v') === (step === 'rel' ? A.rel : A.occ);
      b.classList.toggle('on', on);
      if(on && b.parentNode.classList.contains('sgz-extra')){ b.parentNode.hidden = false; b.parentNode.previousElementSibling.hidden = true; }
    });
    [].forEach.call(F.querySelectorAll('[data-voice]'), function(b){ b.classList.toggle('on', b.getAttribute('data-voice') === A.voice); });
    F.classList.toggle('sgz-hasstory', !!A.story);
    storyBtn();
  }

  // each step is a history entry, so the phone's Back button steps back instead of leaving the page
  var depth = 0;
  // "typing…": three bouncing dots in the bot bubble, then its message, then the answers below it
  var typeT = 0, CALM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].forEach.call(F.querySelectorAll('.sgz-bot>div'), function(d){
    var dots = document.createElement('span'); dots.className = 'sgz-dots'; dots.setAttribute('aria-label', 'typing');
    dots.innerHTML = '<i></i><i></i><i></i>'; d.appendChild(dots);
  });
  function type(sec, done, still){
    clearTimeout(typeT);
    [].forEach.call(F.querySelectorAll('.sgz-s.typing,.sgz-s.typed'), function(s){ s.classList.remove('typing', 'typed'); });
    if(CALM || still){ done(); return; }
    sec.classList.add('typing');
    typeT = setTimeout(function(){ sec.classList.remove('typing'); sec.classList.add('typed'); done(); }, 750);
  }
  function show(step, fromHistory, still){
    var moved = step !== cur;
    cur = step; render(); window.scrollTo(0, 0);
    if(moved && !fromHistory){ try{ history.pushState({ sgz: step }, ''); depth++; }catch(e){} }
    var sec = F.querySelector('.sgz-s.on');
    var ready = function(){ if(step === 'name' && cur === 'name') $('sgzName').focus(); };
    type(sec, ready, still); // going back through steps: shown straight away
    if(step === 'name'){ var n = $('sgzName'); if(!n.value) n.value = A.name; }
    if(step === 'story') $('sgzStory').value = A.story;
    if(step === 'pay' && !tracked){
      tracked = true;
      pixel('InitiateCheckout', { value: PRICE / 100 });
      try{ if(window.gtag) window.gtag('event', 'begin_checkout', { value: PRICE / 100, currency: 'INR' }); }catch(e){}
    }
  }
  function next(){
    var i = ORDER.indexOf(cur) + 1;
    while(pre[ORDER[i]]){ delete pre[ORDER[i]]; i++; } // answered before the form opened
    show(ORDER[Math.min(i, ORDER.length - 1)]);
  }
  function back(){
    var i = ORDER.indexOf(cur); if(i < 1) return;
    if(depth > 0 && history.state && history.state.sgz === cur) history.back(); // popstate shows the step before
    else show(ORDER[i - 1]);
  }
  window.addEventListener('popstate', function(e){
    var step = e.state && e.state.sgz;
    if(!step || ORDER.indexOf(step) < 0) return;
    depth = Math.max(0, depth - 1); $('sgzExit').hidden = true;
    show(step, true, true);
  });
  function firstOpen(){ return !A.rel ? 'rel' : !A.name ? 'name' : !A.occPicked ? 'occ' : 'story'; }

  /* ---------- errors ---------- */
  function err(key, input, on){
    var p = F.querySelector('[data-err="' + key + '"]'); if(p) p.classList.toggle('on', on);
    if(input){ input.classList.toggle('bad', on); if(on){ input.focus(); input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); } }
    return !on;
  }
  F.addEventListener('input', function(e){
    var t = e.target; if(!t.classList.contains('bad')) return;
    t.classList.remove('bad');
    var p = t.closest('.sgz-ic') ? t.closest('.sgz-ic').nextElementSibling : t.nextElementSibling;
    if(p && p.classList.contains('sgz-err')) p.classList.remove('on');
  });

  /* ---------- each step's button ---------- */
  function phoneDigits(v){ var d = String(v).replace(/\D/g, ''); if(d.length === 12 && d.indexOf('91') === 0) d = d.slice(2); if(d.length === 11 && d.charAt(0) === '0') d = d.slice(1); return d; }
  function storyText(){
    var chips = [].map.call(F.querySelectorAll('[data-chip]'), function(c){ return c.getAttribute('data-chip').trim(); });
    return $('sgzStory').value.replace(/[<>]/g, '').split('\n').map(function(l){ return l.trim(); })
      .filter(function(l){ return l && chips.indexOf(l) < 0; }).join('\n');
  }
  function storyBtn(){ var b = F.querySelector('[data-next="story"]'); if(b) b.classList.toggle('has', !!storyText()); }

  var steps = {
    name: function(){
      var el = $('sgzName'), v = clean(el.value);
      if(!err('name', el, !v)) return;
      A.name = v; next();
    },
    story: function(){ A.story = storyText(); next(); },
    sound: function(){
      A.lang = $('sgzLang').value; A.mood = $('sgzMood').value;
      A.say = clean($('sgzSay').value); A.line = clean($('sgzLine').value);
      next();
    },
    contact: function(){
      var y = $('sgzYour'), p = $('sgzPhone'), m = $('sgzEmail');
      var ok = err('your', y, clean(y.value).length < 2);
      ok = err('phone', p, !/^[6-9]\d{9}$/.test(phoneDigits(p.value))) && ok;
      ok = err('email', m, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.value.trim())) && ok;
      var bad = F.querySelector('[data-step="contact"] .bad'); if(bad) bad.focus();
      if(!ok) return;
      A.your = clean(y.value); A.phone = phoneDigits(p.value); A.email = m.value.trim().toLowerCase();
      next();
    }
  };

  F.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('button') : null;
    if(!t || !F.contains(t)) return;
    var s = t.closest('.sgz-s'), step = s && s.getAttribute('data-step');
    if(t.hasAttribute('data-more')){ t.hidden = true; t.nextElementSibling.hidden = false; return; }
    if(t.hasAttribute('data-v')){
      if(step === 'rel'){ A.rel = t.getAttribute('data-v'); if(!A.voicePicked) A.voice = autoVoice(); }
      else { A.occ = t.getAttribute('data-v'); A.occPicked = true; }
      if(moving) return; moving = true; render();
      setTimeout(function(){ moving = false; next(); }, 180); return; // a short pause shows the pick
    }
    if(t.hasAttribute('data-chip')){
      var ta = $('sgzStory'), c = t.getAttribute('data-chip');
      if(ta.value.indexOf(c.trim()) < 0) ta.value = (ta.value.trim() ? ta.value.replace(/\s*$/, '\n') : '') + c;
      ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); storyBtn(); return;
    }
    if(t.hasAttribute('data-voice')){ A.voice = t.getAttribute('data-voice'); A.voicePicked = true; render(); return; }
    if(t.hasAttribute('data-next')){ steps[t.getAttribute('data-next')](); return; }
  });
  $('sgzStory').addEventListener('input', storyBtn);
  $('sgzBack').addEventListener('click', back);
  $('sgzName').addEventListener('input', function(){ A.name = clean(this.value); render(); });
  $('sgzMoreBtn').addEventListener('click', function(){ this.hidden = true; $('sgzOpt').hidden = false; $('sgzSay').focus(); });
  $('sgzLang').addEventListener('change', function(){ A.lang = this.value; render(); });

  // Enter moves on: name → Next, contact fields → next field, PIN → state
  F.addEventListener('keydown', function(e){
    if(e.key !== 'Enter' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON') return;
    var id = e.target.id; e.preventDefault();
    if(id === 'sgzName') steps.name();
    else if(id === 'sgzYour') $('sgzPhone').focus();
    else if(id === 'sgzPhone') $('sgzEmail').focus();
    else if(id === 'sgzEmail') steps.contact();
    else if(id === 'sgzPin') $('sgzState').focus();
    else if(id === 'sgzCode') $('sgzApply').click();
  });

  /* ---------- PIN code → state (first digits of the PIN; the customer can still change it) ---------- */
  var PINS = [[110,110,'Delhi'],[121,136,'Haryana'],[140,159,'Punjab'],[160,160,'Chandigarh'],[171,177,'Himachal Pradesh'],[180,193,'Jammu and Kashmir'],
    [194,194,'Ladakh'],[246,249,'Uttarakhand'],[262,263,'Uttarakhand'],[200,285,'Uttar Pradesh'],[301,345,'Rajasthan'],[360,396,'Gujarat'],[403,403,'Goa'],
    [400,445,'Maharashtra'],[450,488,'Madhya Pradesh'],[490,497,'Chhattisgarh'],[500,509,'Telangana'],[510,535,'Andhra Pradesh'],[560,591,'Karnataka'],
    [600,643,'Tamil Nadu'],[670,695,'Kerala'],[737,737,'Sikkim'],[744,744,'Andaman and Nicobar Islands'],[700,743,'West Bengal'],[751,770,'Odisha'],
    [781,788,'Assam'],[790,792,'Arunachal Pradesh'],[793,794,'Meghalaya'],[795,795,'Manipur'],[796,796,'Mizoram'],[797,798,'Nagaland'],[799,799,'Tripura'],
    [813,816,'Jharkhand'],[822,822,'Jharkhand'],[825,835,'Jharkhand'],[800,855,'Bihar']];
  $('sgzPin').addEventListener('input', function(){
    this.value = this.value.replace(/\D/g, '').slice(0, 6);
    if(this.value.length < 3 || A.statePicked) return;
    var n = +this.value.slice(0, 3);
    for(var i = 0; i < PINS.length; i++){ if(n >= PINS[i][0] && n <= PINS[i][1]){ $('sgzState').value = PINS[i][2]; err('state', $('sgzState'), false); break; } }
  });
  $('sgzState').addEventListener('change', function(){ A.statePicked = true; err('state', this, false); });

  /* ---------- coupon ---------- */
  $('sgzCouponBtn').addEventListener('click', function(){ this.hidden = true; $('sgzCoupon').hidden = false; $('sgzCode').focus(); });
  $('sgzCode').addEventListener('input', function(){ if(A.code){ A.code = ''; A.off = 0; $('sgzCouponMsg').textContent = ''; render(); } });
  $('sgzApply').addEventListener('click', function(){
    var code = clean($('sgzCode').value).toUpperCase(), msg = $('sgzCouponMsg'), btn = this;
    if(!code || !window.sgCheckout) return;
    btn.disabled = true; msg.className = 'sgz-msg'; msg.textContent = 'Checking…';
    window.sgCheckout.checkDiscount(code, [ITEM]).then(function(r){
      if(r && r.ok){ A.code = r.code || code; A.off = r.amount || 0; msg.className = 'sgz-msg ok'; msg.textContent = '✅ Code applied — you save ' + rupees(A.off); }
      else { A.code = ''; A.off = 0; msg.className = 'sgz-msg bad'; msg.textContent = (r && r.message) || 'Enter a valid discount code'; }
    }).catch(function(e){ A.code = ''; A.off = 0; msg.className = 'sgz-msg bad'; msg.textContent = (e && e.message) || 'Could not check the code. Please try again.'; })
      .then(function(){ btn.disabled = false; render(); });
  });

  /* ---------- pay ---------- */
  $('sgzPay').addEventListener('click', function(){
    if(busy) return;
    // every earlier answer must be there before money is taken
    if(!A.rel){ show('rel'); return; }
    if(!A.name){ show('name'); return; }
    if(!A.your || !/^[6-9]\d{9}$/.test(A.phone) || !A.email){ show('contact'); steps.contact(); return; }
    var pin = $('sgzPin'), st = $('sgzState'), perr = $('sgzPayErr');
    var ok = err('pin', pin, !/^[1-9]\d{5}$/.test(pin.value));
    ok = err('state', st, !st.value) && ok;
    if(!ok){ (F.querySelector('[data-step="pay"] .bad') || pin).focus(); return; }
    A.pin = pin.value; A.state = st.value;
    if(!window.sgCheckout){ perr.textContent = 'Payment is not available right now. Please refresh the page and try again.'; perr.classList.add('on'); return; }
    busy = true; this.classList.add('busy'); perr.classList.remove('on');
    pixel('AddPaymentInfo', { value: (PRICE - A.off) / 100 });
    var parts = A.your.split(' ');
    var details = [[LABEL.rel, A.rel], [LABEL.name, A.name], [LABEL.say, A.say], [LABEL.occ, A.occ], [LABEL.story, A.story], [LABEL.lang, A.lang],
      [LABEL.mood, A.mood], [LABEL.voice, A.voice], [LABEL.line, A.line]]
      .filter(function(d){ return d[1]; }).map(function(d){ return { label: d[0], value: d[1] }; });
    var btn = this;
    window.sgCheckout.pay({
      email: A.email, name: A.your, phone: '+91' + A.phone,
      billingAddress: { country: 'IN', firstName: parts[0], lastName: parts.slice(1).join(' '), address: '', city: '', state: A.state, pin: A.pin },
      items: [ITEM], discountCode: A.code || null, details: details
    }).then(function(r){
      busy = false; btn.classList.remove('busy');
      if(r && r.ok === false){ perr.textContent = r.message; perr.classList.add('on'); }
    }, function(){
      busy = false; btn.classList.remove('busy');
      perr.textContent = 'Something went wrong while starting your payment. Please try again.'; perr.classList.add('on');
    });
  });

  /* ---------- real recent orders: "X from Y ordered a song" + songs in the last hour ---------- */
  var feed = [], fi = 0, feedAt = 0;
  function forWhom(r){
    r = (r || '').toLowerCase();
    if(!r) return 'a loved one';
    if(/business|shop/.test(r)) return 'their business';
    if(/someone special|other/.test(r)) return 'someone special';
    return 'their ' + r;
  }
  function ago(t){ var m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + ' min ago' : Math.round(m / 60) + ' hr ago'; }
  function loadFeed(){
    if(Date.now() - feedAt < 120000) return; feedAt = Date.now();
    fetch(window.SG_FEED || '/api/site/live-orders').then(function(r){ return r.json(); }).then(function(d){
      feed = (d && d.ok && d.recent) || [];
      hot = feed.filter(function(o){ return Date.now() - o.t < 3600000; }).length;
      render(); live();
    }).catch(function(){});
  }
  function live(){
    var L = $('sgzLive');
    if(!feed.length){ L.hidden = true; return; }
    var o = feed[fi++ % feed.length];
    L.innerHTML = '✅ <b>' + esc(o.n) + '</b>' + (o.p ? ' from ' + esc(o.p) : '') + ' ordered a song for <b>' + esc(forWhom(o.r)) + '</b> · ' + ago(o.t);
    L.hidden = false; L.classList.remove('pop'); void L.offsetWidth; L.classList.add('pop');
  }
  setInterval(live, 5000);
  setInterval(render, 30000); // delivery time stays current

  /* ---------- pre-filled answers, leaving ---------- */
  function set(o){
    o = o || {};
    if(o.rel){
      var re = new RegExp('\\b' + String(o.rel).replace(/^my\s+/i, '').replace(/[^a-z ]/gi, '').trim() + '\\b', 'i');
      var b = [].filter.call(F.querySelectorAll('[data-step="rel"] [data-v]'), function(x){ return re.test(x.getAttribute('data-v')); })[0];
      if(b){ A.rel = b.getAttribute('data-v'); if(!A.voicePicked) A.voice = autoVoice(); }
    }
    if(o.name){ A.name = clean(o.name).slice(0, 30); $('sgzName').value = A.name; pre.name = 1; }
    if(o.occasion){
      var want = [].concat(o.occasion).map(function(x){ return bare(x).toLowerCase(); }).filter(Boolean);
      var hit = [].filter.call(F.querySelectorAll('[data-step="occ"] [data-v]'), function(x){
        var v = bare(x.getAttribute('data-v')).toLowerCase();
        return want.some(function(w){ return v === w || v.indexOf(w) === 0 && w.length > 3 || w.indexOf(v) === 0 && v.length > 3; });
      })[0];
      if(hit){ A.occ = hit.getAttribute('data-v'); A.occPicked = true; pre.occ = 1; }
    }
  }
  function askClose(){ if(busy) return; $('sgzExit').hidden = false; render(); }
  $('sgzX').addEventListener('click', askClose);
  $('sgzStay').addEventListener('click', function(){ $('sgzExit').hidden = true; });
  $('sgzLeave').addEventListener('click', function(){ window.location.href = '/'; });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ if($('sgzExit').hidden) askClose(); else $('sgzExit').hidden = true; } });

  /* ---------- start: answers from the address, then the first unanswered step ---------- */
  var q = new URLSearchParams(window.location.search);
  set({ rel: q.get('rel'), name: q.get('name'), occasion: (q.get('occasion') || '').split('|') });
  cur = firstOpen();
  for(var k = 0; k <= ORDER.indexOf(cur); k++) delete pre[ORDER[k]];
  try{ history.replaceState({ sgz: cur }, ''); }catch(e){}
  show(cur, true); loadFeed();
})();
