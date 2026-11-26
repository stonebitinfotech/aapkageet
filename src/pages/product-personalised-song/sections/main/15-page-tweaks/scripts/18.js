(function(){
  var PH = '💖 Enter their name…', HH = 'Surprise them <em>now</em> 🎁';
  function run(){
    var x = document.getElementById('sgx'); if(!x) return;
    var h = x.querySelector('.sgx-h'), sub = x.querySelector('.sgx-sub'), nm = document.getElementById('sgxNm'), btn = document.getElementById('sgxBtn'), eta = document.getElementById('sgEta2'), pr = x.querySelector('.sgx-pr'), ul = x.querySelector('.sgx-ul');
    var inp = document.getElementById('sgxIn'); if(inp && inp.placeholder !== PH) inp.placeholder = PH;
    if(h && h.innerHTML !== HH) h.innerHTML = HH;
    var seq = [h, sub, nm, btn, eta, pr, ul].filter(Boolean); if(seq.length < 6 || !h.parentNode) return;
    var par = h.parentNode, ok = true;
    for(var i = 1; i < seq.length; i++){ if(seq[i].parentNode !== par || seq[i - 1].compareDocumentPosition(seq[i]) & Node.DOCUMENT_POSITION_PRECEDING){ ok = false; break; } }
    if(!ok){ var ref = h.nextSibling; for(var j = 1; j < seq.length; j++){ par.insertBefore(seq[j], ref); ref = seq[j].nextSibling; } }
  }
  run(); setInterval(run, 500);
})();
