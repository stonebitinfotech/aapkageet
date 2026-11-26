(function(){
  /* 12 Nov: Bhai Dooj is over, hide its sample-song tiles */
  var END = new Date('2026-11-11T23:59:59+05:30').getTime();
  function hide(){ if(Date.now() < END) return; [].slice.call(document.querySelectorAll('#sgxReel .sgx-t2')).forEach(function(b){ if(/Bhai Dooj/i.test(b.textContent) && b.style.display !== 'none') b.style.display = 'none'; }); }
  hide(); var k = 0, iv = setInterval(function(){ hide(); if(++k > 40) clearInterval(iv); }, 300);
})();
