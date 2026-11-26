(function(){
  /* LIVE strip: real last-hour order count (>=5) with a pop on change; otherwise a call to action */
  var ORIG = 'Delivering songs 24\u00D77 on WhatsApp', lastN = null;
  function run(){
    var b = document.querySelector('#sgxCd p b'), lv = document.querySelector('#sgh .sbd-live'); if(!b) return;
    var lt = document.querySelector('#sgxCd .sgx-lt'); if(lt && lt.textContent !== 'LIVE') lt.textContent = 'LIVE';
    var bolt = document.querySelector('#sgxCd p'); if(bolt){ [].slice.call(bolt.childNodes).forEach(function(n){ if(n.nodeType === 3 && /\u26A1/.test(n.textContent)) n.textContent = ' '; }); }
    var t = lv && lv.querySelector('b') ? lv.querySelector('b').textContent : '';
    var m = t.match(/(\d+\+?)/);
    if(m){
      var h = '<span class="sg-num">' + m[1] + '</span> orders in the last hour \uD83D\uDD25';
      if(b.getAttribute('data-h') !== h){ b.innerHTML = h; b.setAttribute('data-h', h); if(lastN !== null && lastN !== m[1]){ var n = b.querySelector('.sg-num'); n.classList.add('pop'); } lastN = m[1]; }
    } else if(b.getAttribute('data-h') !== ORIG){ b.textContent = ORIG; b.setAttribute('data-h', ORIG); }
  }
  run(); setInterval(run, 1000);
})();
