/* shared form opener (same one the Order Now button uses) */
window.sgOpenForm = window.sgOpenForm || function(){
  var b = document.getElementById('es-popup-button');
  if(b){ b.click(); return; }
  var m = document.getElementById('easysell-modal'); if(!m) return;
  m.style.display = 'block'; document.body.style.overflow = 'hidden';
  if(!m.__sgClose){
    m.__sgClose = 1;
    var close = function(){ m.style.display = 'none'; document.body.style.overflow = ''; };
    var x = m.querySelector('.close-icon');
    if(x){ x.addEventListener('click', close); x.style.cursor = 'pointer'; }
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape') close(); });
  }
};
(function(){
  /* ===== EDIT: photo URL for each moment (leave "" to show the coloured placeholder) ===== */
  var IMG = {
    birthday    : "/assets/images/so_card_birthday-w600.jpg",
    anniversary : "/assets/images/so_card_anniversary-w600.jpg",
    parents     : "/assets/images/so_card_parents-w600.jpg",
    partner     : "/assets/images/so_card_partner-w600.jpg",
    wife        : "/assets/images/so_card_wife-w600.jpg",
    proposal    : "/assets/images/so_card_proposal-w600.jpg",
    babyshower  : "/assets/images/Heartfelt_Baby_Shower_Surprise.png",
    distance    : "/assets/images/so_card_distance-w600.jpg",
    /* added moments */
    wedding     : "/assets/images/Our_Forever_Wedding_Entrance.png",
    sorry       : "/assets/images/so_card_sorry-w600.jpg",
    because     : "/assets/images/Tearful_Joy_in_a_Cosy_Bedroom.png",
    diwali      : "/assets/images/so_card_diwali-w600.jpg",
    karwa       : "/assets/images/so_karwa_card-w600.jpg",
    bhaidooj    : "/assets/images/so_card_bhaidooj-w600.jpg",
    impress     : "/assets/images/so_card_impress-w600.jpg"
  };
  /* ======================================================================================== */
  var MOMENTS = [
    { k:'bhaidooj', go:'Aaj hi bhejo', t:'Bhai Dooj', d:'Lifafe se zyada yaad rahega — behen ya bhai ke naam ka gaana.', e:'\uD83D\uDC6B', c:'#ffe29a,#f08a24', fill:'Bhai Dooj' },
    { k:'karwa', go:'Aaj hi surprise do', t:'Karwa Chauth', d:'Usne vrat rakha. Aap gaana do \u2014 uske naam ka.', e:'\uD83E\uDE94', c:'#ffe29a,#f08a24', fill:'Others', rel:'My Wife' },
    { k:'birthday', go:'Surprise them',    t:'Birthday',                    d:'Skip ‘Happy Birthday’. Play their own song instead.',                           e:'🎂', c:'#ffd9a8,#ff9f7a', fill:'Birthday' },
    { k:'anniversary', go:'Tell your story', t:'Anniversary',                 d:'Your whole love story — in one song.',                                              e:'💞', c:'#ffd0dc,#f0709a', fill:'Anniversary' },
    { k:'parents', go:'Touch their heart',     t:'For Parents',                 d:'Mummy-Papa’s story, sung back to them. Mother’s & Father’s Day too.',                                   e:'🙏', c:'#ffe3b3,#e8a85a', fill:'Parents' },
    { k:'partner', go:'Say it in a song',     t:'For Girlfriend / Boyfriend',  d:'The sweetest ‘I love you’ they’ll ever hear.',                             e:'💕', c:'#ffd3e6,#d95b9b', fill:'Girlfriend / Boyfriend' },
    { k:'wife', go:'Win their heart again',       t:'For Wife / Husband',          d:'Remind them why you’d choose them all over again.',                                   e:'🌹', c:'#ffd0cf,#d8605f', fill:'Wife / Husband' },
    { k:'proposal', go:'Make her say yes',    t:'Proposal',                    d:'Ask the big question with a song about you two.',                                        e:'💍', c:'#e6d6ff,#9a7bd8', fill:'Proposal' },
    { k:'babyshower', go:'Welcome your baby',  t:'Baby Shower',                 d:'Godh bharai or baby shower — a song for the little one.',     e:'👶', c:'#d6f0e4,#6fbf9a', fill:'Baby Shower' },
    { k:'distance', go:'Be there in a song',    t:'Long Distance',               d:'Miles apart? Press play on a video call.',                                               e:'📱', c:'#d6e6ff,#6f9ad8', fill:'Long Distance' },
    { k:'wedding',     go:'Light up the sangeet',t:'Wedding / Sangeet',         d:'Sing their love story at the mehendi or sangeet.',                                       e:'\uD83D\uDC92', c:'#ffe6b8,#e6a23c', fill:'Wedding' },
    { k:'sorry',       go:'Win them back',      t:'Say Sorry',                  d:'Words failed? Let a song do the manana.',                                                 e:'\uD83E\uDD7A', c:'#ffe0d0,#e8896a', fill:'Sorry' },
    { k:'because',     go:'Make their day',      t:'Just Because',              d:'No birthday, no reason \u2014 just a song to make their day.',                          e:'\uD83C\uDF81', c:'#e4d6ff,#a07be0', fill:'Just Because' },
    { k:'impress',     go:'Make them blush',     t:'Impress Your Crush',     d:'Say it without saying it \u2014 a song with their name.',                         e:'\uD83D\uDE0D', c:'#ffd3e6,#d95b9b', fill:'Impress' },
    { k:'diwali',      go:'Wish them in a song', t:'Diwali Wishes',            d:'Skip the forwarded wish \u2014 send one with their name in it.',            e:'\uD83E\uDE94', c:'#ffe29a,#f08a24', fill:'Diwali' }
  ];
  var OCC = { bhaidooj:'Bhai Dooj', impress:'Impress', birthday:'Birthday', anniversary:'Anniversary', proposal:'Proposal', sorry:'Apology', diwali:'Diwali Wishes', distance:'Just Because', karwa:'Others' };
  var SONG = {
    karwa:['audio/Shivangi_Karva_Chauth_Final_Version_1.mp3',0], anniversary:['audio/Meera_-_15Oct_11.30PM_ad_version_1.mp3',0],
    partner:['audio/Simran_I_Love_You.mp3',0], wife:['audio/Vikram_Husband_-_15Oct_Breaking_News_ad_version_1.mp3',0],
    proposal:['audio/Priya_Sun_Zara_Edit_1.mp3',0], parents:['audio/DAD.mp3',0],
    sorry:['audio/Ishita_-_15Oct_Sorry_ad_version_1.mp3',0], distance:['audio/65558_revised1_1.mp3',10]
  };
  var SONG_CDN = '/assets/', player = new Audio(), playingKey = '';
  window.__sgpAudio = player;
  var PAUSE_I = '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>';
  var NOTE = '<svg viewBox="0 0 24 24"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>';
  var grid = document.getElementById('sgpGrid'); if(!grid) return;

  /* shortlist: only these 6 are shown (add a key here to bring any other moment back) */
  var SHOW = ['birthday','impress','wife','partner','bhaidooj','anniversary','proposal','parents','sorry','distance'];
  MOMENTS = SHOW.map(function(k){ return MOMENTS.filter(function(m){ return m.k === k; })[0]; }).filter(Boolean);
  MOMENTS.forEach(function(m){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sgp-card'; b.setAttribute('data-fill', m.fill);
    var url = IMG[m.k];
    var ph = url
      ? '<img src="'+url+'" alt="'+m.t+'" loading="lazy" draggable="false">'
      : '<b>'+m.e+'</b>';
    b.innerHTML =
      '<div class="sgp-ph"'+(url?'':' style="background:linear-gradient(160deg,'+m.c+')"')+'>'+ph+''+'</div>'+
      '<div class="sgp-body"><h3 class="sgp-t">'+m.t+'</h3><p class="sgp-d">'+m.d+'</p><span class="sgp-go">'+m.go+' &rarr;</span></div>';
    b.addEventListener('click', function(e){
      var nt = e.target.closest && e.target.closest('.sgp-note');
      if(nt){ e.stopPropagation(); playFor(m, nt); return; }
      openFor(m);
    });
    grid.appendChild(b);
  });

  function resetNotes(){ [].forEach.call(document.querySelectorAll('.sgp-note.on'), function(n){ n.classList.remove('on'); n.innerHTML = NOTE; }); }
  function playFor(m, nt){
    var hp = document.getElementById('hpAudio'); if(hp && !hp.paused) hp.pause();
    var rx = window.__sgxAudio; if(rx && !rx.paused) rx.pause();
    if(playingKey === m.k && !player.paused){ player.pause(); resetNotes(); playingKey = ''; return; }
    resetNotes(); var sg = SONG[m.k];
    player.src = SONG_CDN + sg[0]; playingKey = m.k;
    if(sg[1]) player.addEventListener('loadedmetadata', function once(){ player.removeEventListener('loadedmetadata', once); try{ player.currentTime = sg[1]; }catch(e){} });
    player.play().catch(function(){});
    nt.classList.add('on'); nt.innerHTML = PAUSE_I;
  }
  player.addEventListener('ended', function(){ resetNotes(); playingKey = ''; });
  function pickOption(sel, text){
    var t = text.toLowerCase();
    for(var j = 0; j < sel.options.length; j++){ if(sel.options[j].text.toLowerCase().replace(/[^a-z' ]/g,'').trim().indexOf(t) === 0){ setNative(sel, sel.options[j].value); return true; } }
    return false;
  }
  function exact(m){
    var root = document.getElementById('easysell-modal'); if(!root) return false;
    var done = false;
    [].forEach.call(root.querySelectorAll('select'), function(sel){
      var lab = (sel.id && root.querySelector('label[for="'+sel.id+'"]') ? root.querySelector('label[for="'+sel.id+'"]').textContent : '').toLowerCase();
      if(/occasion/.test(lab) && OCC[m.k] && !sel.value) done = pickOption(sel, OCC[m.k].toLowerCase()) || done;
      if(/relationship|special song for/.test(lab) && m.rel && !sel.value) pickOption(sel, m.rel.toLowerCase());
    });
    return done;
  }
  /* open the form, then (best effort) pre-select the occasion if the form has an occasion field */
  function setNative(el, v){
    var proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var d = Object.getOwnPropertyDescriptor(proto, 'value'); if(d && d.set) d.set.call(el, v); else el.value = v;
    el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true}));
  }
  function prefill(m){
    try{
      var root = document.getElementById('easysell-modal'); if(!root) return;
      var want = m.fill.toLowerCase(), words = [m.fill.toLowerCase(), m.t.toLowerCase()].concat(m.fill.toLowerCase().split('/').map(function(x){ return x.trim(); }));
      var fields = root.querySelectorAll('select, input[type=text], input:not([type]), textarea');
      for(var i = 0; i < fields.length; i++){
        var f = fields[i];
        var lab = ((f.getAttribute('placeholder')||'') + ' ' + (f.getAttribute('name')||'') + ' ' + (f.getAttribute('aria-label')||'') + ' ' + (f.id && root.querySelector('label[for="'+f.id+'"]') ? root.querySelector('label[for="'+f.id+'"]').textContent : '') + ' ' + (f.closest('label') ? f.closest('label').textContent : '') + ' ' + ((f.parentElement && f.parentElement.previousElementSibling) ? f.parentElement.previousElementSibling.textContent : '')).toLowerCase();
        if(!/occasion|event|moment|celebrat/.test(lab)) continue;
        if(f.tagName === 'SELECT'){
          for(var j = 0; j < f.options.length; j++){
            var ot = f.options[j].text.toLowerCase();
            if(words.some(function(w){ return ot.indexOf(w) > -1 || w.indexOf(ot) > -1 && ot.length > 3; })){ setNative(f, f.options[j].value); return; }
          }
        } else if(!f.value){ setNative(f, m.fill); return; }
      }
    }catch(e){}
  }
  function openFor(m){
    if(!player.paused){ player.pause(); resetNotes(); }
    var hero = document.getElementById('sghGo');
    if(hero) hero.click(); else window.sgOpenForm();          // hero path also pre-fills the typed name
    if(window.sgSongForm){ window.sgSongForm.set({ occasion: [m.t, m.fill], rel: m.rel }); return; }
    [450, 1200, 2200].forEach(function(t){ setTimeout(function(){ if(!exact(m)) prefill(m); }, t); });
  }

  var cards = grid.children;
  if(false){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); },{threshold:.12});
    for(var i = 0; i < cards.length; i++){ cards[i].style.transitionDelay = (i%4)*70+'ms'; io.observe(cards[i]); }
  } else { for(var k = 0; k < cards.length; k++) cards[k].classList.add('in'); }

  /* keep the section flush with the screen edges, whatever the theme container does */
  var sec = document.getElementById('sgp');
  function align(){
    if(!sec || !sec.parentElement) return;
    sec.style.flex = '0 0 auto'; sec.style.maxWidth = 'none'; sec.style.minWidth = '0';
    sec.style.left = '0'; sec.style.marginLeft = '0'; sec.style.width = 'auto';
    var vw = document.documentElement.clientWidth;
    var pl = sec.getBoundingClientRect().left;
    sec.style.marginLeft = (-pl) + 'px'; sec.style.width = vw + 'px';
  }
  align(); window.addEventListener('resize', align); window.addEventListener('load', align); setInterval(align, 1500);
})();
