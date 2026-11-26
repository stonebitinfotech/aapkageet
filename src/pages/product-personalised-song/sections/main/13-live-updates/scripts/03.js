(function(){ // keep the live-order toast from covering the hero form, price and CTA on phones
  function go(){
    var box = document.querySelector('#sgh .sgh-box'); if(!box || !('IntersectionObserver' in window)) return false;
    new IntersectionObserver(function(es){ es.forEach(function(e){ document.documentElement.classList.toggle('sg-form-in-view', e.isIntersecting && innerWidth < 900); }); }, {threshold:0.05}).observe(box);
    return true;
  }
  var n = 0, t = setInterval(function(){ if(go() || ++n > 40) clearInterval(t); }, 250);
})();
