(function(){ // pay button says whose song it is; payment methods under it
  setInterval(function(){
    var b = document.querySelector('.es-modal .es-checkout-btn'); if(!b) return;
    var sp = b.querySelector('.es-button-content > div > span');
    var nm = document.getElementById('es-text3312');
    var n = nm ? nm.value.replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim() : '';
    if(sp && sp.firstChild && sp.firstChild.nodeType === 3){
      var tot = sp.querySelector('.es-total-placeholder'), m = tot ? tot.textContent.replace(/,/g, '').match(/\d+(\.\d+)?/) : null, amt = m ? m[0] : '';
      var short = n && n.length <= 12 && amt;
      var want = short ? n + ' ka gaana · ₹' + Math.round(parseFloat(amt)).toLocaleString('en-IN') + ' →' : 'Continue → Pay ';
      if(sp.firstChild.nodeValue !== want) sp.firstChild.nodeValue = want;
      if(tot) tot.style.display = short ? 'none' : '';
    }
    if(!b.parentNode.querySelector('.sg-paym')){
      var p = document.createElement('div'); p.className = 'sg-paym';
      p.innerHTML = '<span>UPI</span><span>GPay</span><span>PhonePe</span><span>Cards</span><span>Netbanking</span>';
      b.parentNode.insertBefore(p, b.nextSibling);
    }
  }, 400);
})();
