(function(){
  var h = document.getElementById('sthd'), sp = document.querySelector('.sthd-sp');
  function fit(){ if(h && sp) sp.style.height = h.querySelector('.sthd-in').offsetHeight + 'px'; if(h) h.classList.toggle('sc', window.scrollY > 10); }
  window.addEventListener('scroll', fit, {passive:true}); window.addEventListener('resize', fit); fit();
  var b = document.getElementById('sthdMb'), d = document.getElementById('sthdDd'); if(!b || !d) return;
  b.addEventListener('click', function(){ var o = d.hidden; d.hidden = !o; b.setAttribute('aria-expanded', o ? 'true' : 'false'); });
})();
