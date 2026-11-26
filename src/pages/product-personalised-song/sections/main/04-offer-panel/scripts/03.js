(function(){
  var btn = document.getElementById('sgoBtn');
  if(btn) btn.addEventListener('click', function(){ window.sgOpenForm(); });

  /* festival window (edit dates here) */
  var fixed = [
    { m:12, d:25, name:"Christmas"       },
    { m:1,  d:1,  name:"New Year"        },
    { m:2,  d:14, name:"Valentine's Day" },
    { m:3,  d:8,  name:"Women's Day"     }
  ];
  /* festivals whose date changes every year (edit / add next years here) */
  var dated = [
    { y:2026, m:10, d:29, name:"Karwa Chauth" },
    { y:2026, m:11, d:8,  name:"Diwali"       },
    { y:2027, m:10, d:18, name:"Karwa Chauth" },
    { y:2027, m:10, d:29, name:"Diwali"       }
  ];
  var floating = [
    { month:5, weekday:0, nth:2, name:"Mother's Day" },
    { month:6, weekday:0, nth:3, name:"Father's Day" },
    { month:8, weekday:0, nth:1, name:"Friendship Day" }
  ];
  var WINDOW_DAYS = 15;
  function nthWeekday(y, month, weekday, nth){
    var d = new Date(y, month-1, 1);
    var shift = (weekday - d.getDay() + 7) % 7;
    return new Date(y, month-1, 1 + shift + (nth-1)*7);
  }
  function clockOf(dt){
    var hr = dt.getHours();
    return ((hr % 12) || 12) + ":" + (dt.getMinutes() < 10 ? "0" : "") + dt.getMinutes() + (hr < 12 ? " AM" : " PM");
  }
  var live = document.getElementById('sgoLive');
  if(!live) return;
  var today = new Date(); today.setHours(0,0,0,0);
  var list = [];
  fixed.forEach(function(o){ [0,1].forEach(function(a){ list.push({ date:new Date(today.getFullYear()+a, o.m-1, o.d), name:o.name }); }); });
  dated.forEach(function(o){ list.push({ date:new Date(o.y, o.m-1, o.d), name:o.name }); });
  floating.forEach(function(o){ [0,1].forEach(function(a){ list.push({ date:nthWeekday(today.getFullYear()+a, o.month, o.weekday, o.nth), name:o.name }); }); });
  var occ = list.map(function(o){ o.days = Math.round((o.date - today) / 86400000); return o; })
    .filter(function(o){ return o.days >= 0 && o.days <= WINDOW_DAYS; })
    .sort(function(a,b){ return a.days - b.days; })[0];

  var occBox = document.getElementById('sgoOcc');
  function render(){
    var ready = clockOf(new Date(Date.now() + 30*60000));
    live.innerHTML = '&#9889; Order now &rarr; get your song on WhatsApp <b>by ' + ready + '</b>';
    if(occ && occBox){
      var when = occ.days === 0 ? 'today' : occ.days === 1 ? 'tomorrow' : 'in ' + occ.days + ' days';
      occBox.innerHTML = '<span class="dot"></span><span>&#127881; ' + occ.name + ' is <b>' + when + '</b></span>';
      occBox.style.display = 'flex';
    }
  }
  render();
  setInterval(render, 30000);
})();

(function(){
  function openForm(){ var h=document.getElementById('sghGo'); if(h){ h.click(); } else { window.sgOpenForm(); } }
  var sb=document.getElementById('sgbBtn'); if(sb) sb.addEventListener('click',openForm);
  var bar=document.getElementById('sgb'), main=document.getElementById('sgoBtn');
  // a transformed ancestor (Dawn's scroll-reveal animation) breaks position:fixed, so hang the bar off <body>
  if(bar && bar.parentElement !== document.body) document.body.appendChild(bar);
  function modalOpen(){
    var m=document.getElementById('easysell-modal'); if(!m) return false;
    var cs=getComputedStyle(m); return cs.display!=='none' && cs.visibility!=='hidden' && m.offsetHeight>0;
  }
  function mainVisible(){
    // hide the bar only while one of the page's own big CTA buttons is actually on screen
    return ['sghGo','sgxBtn','sgoBtn','sgdBtn','sgsBtn','sgmBtn','sgtBtn'].some(function(id){
      var el=document.getElementById(id); if(!el || !el.offsetParent) return false;
      var r=el.getBoundingClientRect(); return r.bottom>60 && r.top<window.innerHeight-80;
    });
  }
  function tick(){
    if(!bar) return;
    bar.classList.toggle('show', window.scrollY>260 && !mainVisible() && !modalOpen());
  }
  window.addEventListener('scroll',tick,{passive:true}); window.addEventListener('resize',tick);
  setInterval(tick,400); tick();
})();
