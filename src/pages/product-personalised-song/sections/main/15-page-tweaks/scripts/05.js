(function(){
  /* 10 Nov: phones that block autoplay (iOS Low Power Mode, some in-app browsers) start the hero video on the first touch/scroll, muted. */
  function kick(){
    var v = document.querySelector('#sgh .sbd-cd[data-r="0"] video'); if(!v || !v.paused) return;
    v.muted = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    if(!v.getAttribute('src') && v.getAttribute('data-src')) v.src = v.getAttribute('data-src');
    var p = v.play(); if(p && p.catch) p.catch(function(){});
  }
  ['touchstart', 'touchend', 'scroll', 'click', 'keydown', 'pointerdown'].forEach(function(e){ window.addEventListener(e, kick, {passive:true, capture:true}); });
  document.addEventListener('visibilitychange', kick);
  var k = 0, iv = setInterval(function(){ kick(); if(++k > 30) clearInterval(iv); }, 500);
})();
