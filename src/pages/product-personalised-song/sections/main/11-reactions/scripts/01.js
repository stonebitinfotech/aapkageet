(function(){
  var t=document.getElementById('sgvTrack'); if(t){ t.innerHTML += t.innerHTML; }
  var sec=document.getElementById('sgv');
  function align(){
    if(!sec||!sec.parentElement) return;
    sec.style.flex='0 0 auto'; sec.style.maxWidth='none'; sec.style.minWidth='0';
    sec.style.left='0'; sec.style.marginLeft='0'; sec.style.width='auto';
    var vw=document.documentElement.clientWidth, pl=sec.getBoundingClientRect().left;
    sec.style.marginLeft=(-pl)+'px'; sec.style.width=vw+'px';
  }
  align(); window.addEventListener('resize',align); window.addEventListener('load',align); setInterval(align,1500);
})();
