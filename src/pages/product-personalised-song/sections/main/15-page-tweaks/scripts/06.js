(function(){
  /* 10 Nov (user choice): order toast every 5 s for the whole visit.
     The base theme's toast shows real orders from the last 3 h (unique names, max 8, every 3 s). We detach it (it keeps running unseen),
     record each order it renders, and show them in our own copy of the toast, one every 5 s, cycling. Close (x) stops for the visit. */
  var T0 = Date.now(), GAP = 5000, FIRST = 2500, SHOW = 3800, L = [], byName = {}, qi = 0, closed = false, busy = false, mine = null;
  function hook(){
    var base = document.querySelector('.sg-toast:not(.sg-mine)'); if(!base) return false; if(mine) return true;
    mine = base.cloneNode(true); mine.classList.add('sg-mine'); mine.classList.remove('on');
    base.parentNode.insertBefore(mine, base); base.parentNode.removeChild(base);
    var mp = mine.querySelector('p'), bp = base.querySelector('p'), btn = mine.querySelector('button');
    if(btn) btn.addEventListener('click', function(){ closed = true; mine.classList.remove('on'); });
    function grab(){ if(!bp) return; var k = (bp.querySelector('b') || bp).textContent.trim(); if(k && !byName[k]){ byName[k] = 1; L.push(bp.innerHTML); } }
    new MutationObserver(grab).observe(base, {attributes:true, childList:true, subtree:true, characterData:true});
    grab();
    setInterval(function(){
      if(closed || busy || !L.length || !mp || Date.now() - T0 < FIRST) return;
      if(document.documentElement.classList.contains('sg-form-in-view')) return;
      var fo = document.getElementById('es-text3312'); if(fo && fo.getBoundingClientRect().height > 0) return;
      busy = true; mp.innerHTML = L[qi % L.length]; qi++; mine.classList.add('on');
      setTimeout(function(){ mine.classList.remove('on'); }, SHOW);
      setTimeout(function(){ busy = false; }, GAP);
    }, 300);
    return true;
  }
  if(!hook()){ var k = 0, iv = setInterval(function(){ if(hook() || ++k > 80) clearInterval(iv); }, 150); }
})();
