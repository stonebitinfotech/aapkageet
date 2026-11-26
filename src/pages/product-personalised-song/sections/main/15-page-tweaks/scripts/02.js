(function(){
  function fixLine(btn){ if(!btn || (btn.nextElementSibling && btn.nextElementSibling.classList.contains('sg-fix'))) return; var d = document.createElement('div'); d.className = 'sg-fix'; d.innerHTML = '\u2713 Naam galat ho toh <b>free mein theek</b>'; btn.parentNode.insertBefore(d, btn.nextSibling); }
  function tidy(){
    var sgv = document.getElementById('sgv'), sgm = document.getElementById('sgm'); var ok = !!(sgv && sgm);
    if(ok && sgm.previousElementSibling !== sgv) sgm.parentNode.insertBefore(sgv, sgm); /* 11 Nov: user wants reviews just above 'Be honest' */
    var o = document.querySelector('#sgoBtn .sgo-b1'); if(o && o.textContent.trim() !== 'Create Their Song') o.textContent = 'Create Their Song';
    fixLine(document.getElementById('sghGo')); fixLine(document.getElementById('sgxBtn'));
    var rk = document.querySelector('#sgx .sgx-rk span'); if(rk && rk.textContent !== '\uD83C\uDFA7 Sample songs') rk.textContent = '\uD83C\uDFA7 Sample songs';
    return ok;
  }
  tidy(); var k = 0, iv = setInterval(function(){ tidy(); if(++k > 40) clearInterval(iv); }, 300);
})();
