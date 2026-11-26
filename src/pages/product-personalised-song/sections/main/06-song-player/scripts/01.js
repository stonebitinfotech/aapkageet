(function(){
  /* ===== EDIT: each sample with the reaction that came with it ===== */
  var songs = [
    {
      label:"A song we made for Shivangi",
      meta:"Hindi romantic \u00b7 Karwa Chauth, for his wife",
      url:"/assets/audio/Shivangi_Karva_Chauth_Final_Version_1.mp3",
      start:0,
      who:"",
      msg:""
    },
    {
      label:"A song we made for Kriti",
      meta:"Hindi romantic \u00b7 anniversary, for his wife",
      url:"/assets/audio/Forgot_Anniversary_Version_2.mp3",
      start:0,
      who:"",
      msg:""
    },
    {
      label:"A song we made for Meera",
      meta:"Hindi romantic \u00b7 1st anniversary",
      url:"/assets/audio/Meera_-_15Oct_11.30PM_ad_version_1.mp3",
      start:0,
      who:"",
      msg:""
    },
    {
      label:"A song we made for Vikram",
      meta:"Hindi romantic \u00b7 for her husband",
      url:"/assets/audio/Vikram_Husband_-_15Oct_Breaking_News_ad_version_1.mp3",
      start:0,
      who:"",
      msg:""
    },
    {
      label:"A song we made for Ishita",
      meta:"Hindi emotional \u00b7 to say sorry",
      url:"/assets/audio/Ishita_-_15Oct_Sorry_ad_version_1.mp3",
      start:0,
      who:"",
      msg:""
    },
    {
      label:"A song we made for Gullu",
      meta:"Hindi romantic \u00b7 long-distance love story",
      url:"/assets/audio/65558_revised1_1.mp3",
      start:10,
      who:"",
      msg:""
    },
    {
      label:"A song we made for Simran",
      meta:"Hindi romantic \u00b7 for his girlfriend",
      url:"/assets/audio/Simran_I_Love_You.mp3",
      who:"Rahul",
      msg:"Bhai maine sirf 4-5 lines bheji thi \u2014 uska naam, hum kaise mile, aur ek purani baat. 25 minute me poora song aa gaya. Usne suna aur ro padi \uD83D\uDE2D Din bhar wahi bajti rahi."
    },
    {
      label:"A song we made for Priya",
      meta:"Hindi romantic \u00b7 to impress her",
      url:"/assets/audio/Priya_Sun_Zara_Edit_1.mp3",
      who:"Aman",
      msg:"Propose karne ka koi idea nahi tha. Ye song bajaya aur usne bola ki aaj tak koi itna effort nahi kiya. Sabse best paisa jo maine kharch kiya \u2764\uFE0F"
    },
    {
      label:"A song we made for Karan",
      meta:"Hindi romantic \u00b7 for her boyfriend",
      url:"/assets/audio/Karan_My_Sweetest_Dream.mp3",
      who:"Sneha",
      msg:"Ladko ke liye gift dhoondhna sabse mushkil hota hai. Isme uska naam aaya, hamari pehli trip aayi, sab aaya. Usne poore dosto ke group me share kar diya \uD83D\uDE02"
    },
    {
      label:"A song we made to say sorry",
      meta:"Hindi emotional \u00b7 for his girlfriend",
      url:"/assets/audio/GF.mp3",
      who:"Arjun",
      msg:"3 din se baat band thi, sorry ka koi tareeka kaam nahi kar raha tha. Raat 1 baje order kiya, 1:30 tak song aa gaya. Subah usne khud call kiya \uD83D\uDE4C"
    },
    {
      label:"A song we made for Dad",
      meta:"Hindi emotional \u00b7 for parents",
      url:"/assets/audio/DAD.mp3",
      who:"Pooja",
      msg:"Papa ko kabhi keh nahi paayi thi. Song me wo saari baatein aa gayi jo main bol nahi saki. Unhone 3 baar suna, kuch bola nahi, bas gale lag gaye \uD83E\uDD79"
    }
  ];
  var HOLD_MS = 9000;
  /* ================================================================ */

  var audio  = document.getElementById('hpAudio');
  var disc   = document.getElementById('hpDisc');
  var icon   = document.getElementById('hpIcon');
  var info   = document.getElementById('hpInfo');
  var label  = document.getElementById('hpLabel');
  var meta   = document.getElementById('hpMeta');
  var rev    = (document.getElementById('hpRev') || document.createElement('div'));
  var revMsg = (document.getElementById('hpRevMsg') || document.createElement('div'));
  var whoEl  = (document.getElementById('hpWho') || document.createElement('div'));
  var avEl   = (document.getElementById('hpAv') || document.createElement('div'));
  var forEl  = (document.getElementById('hpFor') || document.createElement('div'));
  var countEl= document.getElementById('hpCount');
  var dotsEl = document.getElementById('hpDots');
  var prog   = document.getElementById('hpProg');
  var knob   = document.getElementById('hpKnob');
  var seek   = document.getElementById('hpSeek');
  var mainBtn= document.getElementById('hpMain');
  var curEl  = document.getElementById('hpCur');
  var durEl  = document.getElementById('hpDur');
  if(!audio || !disc) return;

  function fmt(sec){
    if(!isFinite(sec) || isNaN(sec)) return '0:00';
    sec = Math.max(0, Math.floor(sec));
    return Math.floor(sec/60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60);
  }
  function setBar(ratio){
    ratio = Math.min(1, Math.max(0, ratio));
    if(prog) prog.style.width = (ratio * 100) + '%';
    if(knob) knob.style.left = (ratio * 100) + '%';
  }

  var PLAY  = '<path d="M8 5v14l11-7z"/>';
  var PAUSE = '<rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/>';
  var avColors = ['#c2185b','#7d2d4d','#1f6f9d','#b3502a','#0f7a5f'];

  var i = 0, rotate;

  function paint(n){
    var s = songs[n];
    label.textContent = s.label;
    meta.textContent  = s.meta;
    revMsg.textContent = s.msg;
    whoEl.textContent  = s.who;
    if(forEl) forEl.textContent = '\uD83C\uDFB5 ' + s.label.replace('A song we made ','Song ');
    avEl.textContent   = (s.who || 'S').charAt(0).toUpperCase();
    avEl.style.background = avColors[n % avColors.length];
    rev.style.setProperty('--rc', avColors[n % avColors.length]);
    if(countEl) countEl.textContent = (n + 1) + '/' + songs.length;
    if(dotsEl){
      if(dotsEl.children.length !== songs.length){
        dotsEl.innerHTML = '';
        songs.forEach(function(_, k){
          var d = document.createElement('i');
          d.addEventListener('click', function(){ stopRotate(); go(k, !audio.paused); });
          dotsEl.appendChild(d);
        });
      }
      for(var k = 0; k < dotsEl.children.length; k++) dotsEl.children[k].className = (k === n) ? 'on' : '';
    }
    setBar(0);
    if(curEl) curEl.textContent = '0:00';
    if(durEl) durEl.textContent = '0:00';
    audio.src = s.url;
    if(s.start){
      audio.addEventListener('loadedmetadata', function once(){ audio.removeEventListener('loadedmetadata', once); try{ audio.currentTime = s.start; }catch(e){} });
    }
  }

  function go(n, autoplay){
    info.classList.add('out'); rev.classList.add('out');
    setTimeout(function(){
      i = (n + songs.length) % songs.length;
      paint(i);
      info.classList.remove('out'); rev.classList.remove('out');
      if(autoplay) audio.play().catch(function(){});
    }, 300);
  }

  function startRotate(){ clearInterval(rotate); rotate = setInterval(function(){ go(i + 1); }, HOLD_MS); }
  function stopRotate(){ clearInterval(rotate); }

  paint(0);
  /* no auto-change: songs switch only when the visitor taps next/prev/dots */

  function toggle(){
    stopRotate();
    if(audio.paused){
      audio.play().catch(function(){
        meta.textContent = 'Could not load this one \u2014 try the next sample';
      });
    } else {
      audio.pause();
    }
  }
  disc.addEventListener('click', toggle);
  disc.addEventListener('keydown', function(e){
    if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggle(); }
  });
  if(mainBtn) mainBtn.addEventListener('click', toggle);

  /* ---- seek: tap or drag anywhere on the line ---- */
  var dragging = false;
  function seekTo(clientX){
    if(!seek) return;
    var r = seek.getBoundingClientRect();
    var ratio = (clientX - r.left) / r.width;
    ratio = Math.min(1, Math.max(0, ratio));
    setBar(ratio);
    if(audio.duration && isFinite(audio.duration)){
      audio.currentTime = ratio * audio.duration;
      if(curEl) curEl.textContent = fmt(audio.currentTime);
    }
  }
  if(seek){
    seek.addEventListener('pointerdown', function(e){
      dragging = true; seek.classList.add('drag');
      seek.setPointerCapture(e.pointerId);
      stopRotate(); seekTo(e.clientX);
    });
    seek.addEventListener('pointermove', function(e){ if(dragging) seekTo(e.clientX); });
    seek.addEventListener('pointerup', function(e){
      dragging = false; seek.classList.remove('drag');
      try{ seek.releasePointerCapture(e.pointerId); }catch(err){}
    });
    seek.addEventListener('pointercancel', function(){ dragging = false; seek.classList.remove('drag'); });
    seek.addEventListener('keydown', function(e){
      if(!audio.duration) return;
      if(e.key === 'ArrowRight'){ e.preventDefault(); audio.currentTime = Math.min(audio.duration, audio.currentTime + 5); }
      if(e.key === 'ArrowLeft'){ e.preventDefault(); audio.currentTime = Math.max(0, audio.currentTime - 5); }
    });
  }
  (function(){
    var x0 = null;
    rev.addEventListener('touchstart', function(e){ x0 = e.touches[0].clientX; }, {passive:true});
    rev.addEventListener('touchend', function(e){
      if(x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if(Math.abs(dx) > 40){ stopRotate(); go(i + (dx < 0 ? 1 : -1), !audio.paused); }
    }, {passive:true});
  })();
  document.getElementById('hpPrev').addEventListener('click', function(){ stopRotate(); go(i - 1, !audio.paused); });
  document.getElementById('hpNext').addEventListener('click', function(){ stopRotate(); go(i + 1, !audio.paused); });

  audio.addEventListener('play', function(){
    icon.innerHTML = PAUSE; disc.classList.add('spin');
    if(mainBtn) mainBtn.classList.add('playing');
  });
  function reset(){
    icon.innerHTML = PLAY; disc.classList.remove('spin');
    if(mainBtn) mainBtn.classList.remove('playing');
  }
  audio.addEventListener('loadedmetadata', function(){
    if(durEl) durEl.textContent = fmt(audio.duration);
  });
  audio.addEventListener('pause', reset);
  audio.addEventListener('ended', function(){ reset(); });
  audio.addEventListener('timeupdate', function(){
    if(dragging || !audio.duration) return;
    setBar(audio.currentTime / audio.duration);
    if(curEl) curEl.textContent = fmt(audio.currentTime);
  });
  document.addEventListener('visibilitychange', function(){ if(document.hidden) stopRotate(); });
  if(rev){
    rev.addEventListener('mouseenter', stopRotate);
    rev.addEventListener('touchstart', stopRotate, {passive:true});
  }

  var t = document.getElementById('hpTime');
  if(t){
    function tick(){
      var d = new Date(Date.now() + 30*60000);
      var h = d.getHours();
      t.innerHTML = ((h % 12) || 12) + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes() + '<small>' + (h < 12 ? 'AM' : 'PM') + '</small>';
    }
    tick(); setInterval(tick, 30000);
  }
})();
