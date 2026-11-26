/* ===== Aapkageet × EasySell form helper (paste in EasySell → Custom JS) ===== */
(function(){
  var WINE='linear-gradient(135deg,#97405f 0%,#6e2c4a 100%)';
  function sec(group,text){
    var g=document.querySelector(group); if(!g) return;
    var p=g.previousElementSibling; if(p&&p.classList.contains('sg-sec')) return;
    var d=document.createElement('div'); d.className='sg-sec'; d.textContent=text; g.parentNode.insertBefore(d,g);
  }

  function story(){
    var inp=document.getElementById('es-text7009'); if(!inp) return;
    var grp=inp.closest('.es-input-column'); if(!grp || grp.querySelector('#sg-story')) return;
    var lbl=document.querySelector('label[for="es-text7009"]');
    if(lbl && !lbl.querySelector('.sg-opt')){var o=document.createElement('span');o.className='sg-opt';o.textContent=' (optional, but this is the magic)';lbl.appendChild(o);}
    var wrap=document.createElement('div'); wrap.className='sg-story-wrap';
    var chips=[['💑 How it started','How we met / how it started: '],['⭐ Their favourites','Their favourite things: '],['😂 Inside jokes','Our inside jokes / nicknames: '],['💌 Unsaid feelings','Things I never said: ']];
    var row=document.createElement('div'); row.className='sg-chips';
    var ta=document.createElement('textarea'); ta.id='sg-story'; ta.rows=4;
    ta.placeholder='e.g. We met in college in 2019. She steals my fries, calls me ‘Bunny’, loves chai and long drives…';
    var sp=document.createElement('textarea'); sp.id='sg-special'; sp.rows=2;
    sp.placeholder='e.g. Her name is pronounced “Shreya” (Shray-ya). Add the line: “Tu meri jaan hai”';
    function sync(){
      var v=ta.value.replace(/\s+$/,'').replace(/\s*\n+\s*/g,' | '); var s=sp.value.replace(/^\s+|\s+$/g,'').replace(/\s*\n+\s*/g,' ');
      if(s) v=(v?v+' | ':'')+'[Name pronunciation / special line]: '+s;
      var set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
      set.call(inp,v); inp.dispatchEvent(new Event('input',{bubbles:true})); inp.dispatchEvent(new Event('change',{bubbles:true}));
    }
    sp.addEventListener('input',sync);
    var rg=document.querySelector('.es-radio5643-group');
    if(rg && !document.getElementById('sg-special-box')){
      var box=document.createElement('div'); box.id='sg-special-box'; box.className='sg-special';
      var tg=document.createElement('button'); tg.type='button'; tg.className='sg-special-toggle';
      tg.innerHTML='<span class="sg-plus">+</span><span><b>Name pronunciation or a special line</b><small>(optional)</small></span>';
      var body=document.createElement('div'); body.className='sg-special-body'; body.appendChild(sp);
      tg.addEventListener('click',function(){ box.classList.toggle('open'); tg.querySelector('.sg-plus').textContent=box.classList.contains('open')?'–':'+'; if(box.classList.contains('open')) sp.focus(); });
      box.appendChild(tg); box.appendChild(body); rg.parentNode.insertBefore(box,rg.nextSibling);
    }
    ta.addEventListener('input',sync);
    chips.forEach(function(c){
      var b=document.createElement('button'); b.type='button'; b.className='sg-chip'; b.textContent=c[0];
      b.addEventListener('click',function(){ ta.value=(ta.value?ta.value.replace(/\s*$/,'')+'\n':'')+c[1]; ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length); sync(); });
      row.appendChild(b);
    });
    var hint=document.createElement('div'); hint.className='sg-hint';
    hint.innerHTML='✍️ Write in <b>Hindi, Hinglish or English</b> — whatever feels natural. Names, places, habits and inside jokes make the best songs.';
    wrap.appendChild(row); wrap.appendChild(ta); wrap.appendChild(hint);
    grp.appendChild(wrap);
  }
  function relabel(){
    [['es-text3312','Their name',' ✨ '],['es-first_name','Your name',' ']].forEach(function(p){
      var l=document.querySelector('label[for="'+p[0]+'"]'); if(!l || l.getAttribute('data-sg')) return;
      for(var i=0;i<l.childNodes.length;i++){var n=l.childNodes[i]; if(n.nodeType===3 && n.nodeValue.trim()){ n.nodeValue=p[1]+p[2]; l.setAttribute('data-sg','1'); break; }}
      if(p[0]==='es-text3312' && !l.querySelector('.sg-opt')){ var h=document.createElement('span'); h.className='sg-opt sg-inl'; h.textContent='(name to sing in the song)'; l.appendChild(h); }
    });
  }
  function coupon(){
    var g=document.querySelector('.es-discount-group'); if(!g || g.getAttribute('data-sg')) return;
    g.setAttribute('data-sg','1');
    var l=g.querySelector('label.es-label'), i=g.querySelector('#es-discount');
    if(i) i.placeholder='Enter code';
    if(l) l.addEventListener('click',function(e){ e.preventDefault(); g.classList.toggle('sg-open'); if(g.classList.contains('sg-open') && i) i.focus(); });
    if(i) i.addEventListener('input',function(){ if(i.value) g.classList.add('sg-open'); });
  }
  function apply(){
    var f=document.getElementById('es-form'); if(!f) return;
    story();
    relabel();
    coupon();
    var h=f.querySelector('.es-form-header .flex-fill');
    if(h && !h.querySelector('.sg-logo')){
      h.innerHTML='<img class="sg-logo" src="/assets/images/aapkageet_logo-w600.png" alt="AapkaGeet - Dil Ki Baat, Geeton Ke Saath">'
        +'<div class="sg-title">Let’s create <span>their song</span><span class="sg-nw"> ❤️</span></div>'
        +'<div class="sg-pills"><span class="sg-pill"><i class="sg-dot"></i>Ready in 30 mins</span><span class="sg-pill">📲 WhatsApp delivery</span></div>'
        +'<div class="sg-proof"><b>★★★★★</b> 30,000+ songs delivered</div>';
    }
    sec('.es-select8099-group','About them');
    sec('.es-text7009-group','Your story');
    sec('.es-select2239-group','The sound');
    sec('.es-first_name-group','Where to deliver');
    f.querySelectorAll('.es-checkout-btn').forEach(function(b){
      b.style.setProperty('background',WINE,'important');
      b.style.setProperty('border-radius','20px','important');
      b.style.setProperty('box-shadow','0 10px 24px rgba(110,44,74,.35)','important');
      var s=b.querySelector('.es-button-subtitle');
      if(s && s.textContent.indexOf('Secure')<0) s.textContent='⚡ Ready in 30 mins · 🔒 Secure';
    });
  }
  var t; new MutationObserver(function(){cancelAnimationFrame(t);t=requestAnimationFrame(apply);}).observe(document.body,{childList:true,subtree:true});
  apply();
})();
