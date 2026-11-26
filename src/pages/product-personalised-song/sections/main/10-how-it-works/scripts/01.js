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
  var b = document.getElementById('sgsBtn');
  if(b) b.addEventListener('click', function(){ (function(){var h=document.getElementById('sghGo'); if(h) h.click(); else window.sgOpenForm();})(); });
  var cards = document.querySelectorAll('.sgs-card');
  if(false){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); },{threshold:.15});
    cards.forEach(function(c,i){ c.style.transitionDelay = (i%3)*90+'ms'; io.observe(c); });
  } else { cards.forEach(function(c){ c.classList.add('in'); }); }
  /* keep the section flush with the screen edges, whatever the theme container does */
  function fitText(){
    var small = window.matchMedia('(max-width:759px)').matches;
    document.querySelectorAll('#sgs .sgs-d').forEach(function(p){
      if(small){ p.style.setProperty('font-size','10px','important'); p.style.setProperty('line-height','1.4','important'); }
      else { p.style.removeProperty('font-size'); p.style.removeProperty('line-height'); }
    });
  }
  fitText(); window.addEventListener('resize', fitText); window.addEventListener('load', fitText);
  var sec = document.getElementById('sgs');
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
