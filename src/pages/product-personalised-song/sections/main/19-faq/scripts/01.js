(function(){
  var items=document.querySelectorAll('#sgf .sgf-i');
  function setH(it){var a=it.querySelector('.sgf-a');a.style.height=it.classList.contains('open')?a.firstElementChild.scrollHeight+'px':'0px';}
  items.forEach(function(it){
    var q=it.querySelector('.sgf-q');
    q.addEventListener('click',function(){
      var open=it.classList.toggle('open'); q.setAttribute('aria-expanded',open?'true':'false'); setH(it);
    });
  });
  if('ResizeObserver' in window){var ro=new ResizeObserver(function(es){es.forEach(function(e){var it=e.target.closest('.sgf-i');if(it&&it.classList.contains('open'))setH(it);});});items.forEach(function(it){ro.observe(it.querySelector('.sgf-ai'));});}
  window.addEventListener('load',function(){items.forEach(setH);});
  if(false){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.1});
    items.forEach(function(it,i){it.style.transitionDelay=(i%4)*50+'ms';io.observe(it);});
  } else items.forEach(function(it){it.classList.add('in');});
  var sec=document.getElementById('sgf');
  function align(){
    if(!sec||!sec.parentElement) return;
    sec.style.flex='0 0 auto'; sec.style.maxWidth='none'; sec.style.minWidth='0';
    sec.style.left='0'; sec.style.marginLeft='0'; sec.style.width='auto';
    var vw=document.documentElement.clientWidth, pl=sec.getBoundingClientRect().left;
    sec.style.marginLeft=(-pl)+'px'; sec.style.width=vw+'px';
  }
  align(); window.addEventListener('resize',align); window.addEventListener('load',align); setInterval(align,1500);
})();
