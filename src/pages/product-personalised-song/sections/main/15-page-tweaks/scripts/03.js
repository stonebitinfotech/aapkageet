(function(){
  var BD_END = new Date('2026-11-11T23:59:59+05:30').getTime();
  function trim(){
    if(Date.now() > BD_END){ ['Bhai Dooj','Proposal'].forEach(function(f){ var b = document.querySelector('#sgpGrid .sgp-card[data-fill="' + f + '"]'); if(b) b.classList.add('sg-off'); }); /* keep grid even: 8 cards till Bhai Dooj ends, then 6 */ }
    var sp = [].slice.call(document.querySelectorAll('.sgh-trust > *')).filter(function(e){ return /45,000\+ stories turned into songs/.test(e.textContent); });
    sp.forEach(function(e){ e.classList.add('sg-dup45'); });
  }
  trim(); var k = 0, iv = setInterval(function(){ trim(); if(++k > 40) clearInterval(iv); }, 300);
})();
