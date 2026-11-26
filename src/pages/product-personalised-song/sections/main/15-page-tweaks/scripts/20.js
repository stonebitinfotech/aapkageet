(function(){ /* icons + two-line copy for the 4 cards */
  var C = [['🎤','<b>Their name</b>sung in the song'],['📝','<b>Your story</b>in the lyrics'],['⚡','<b>30 min</b>on WhatsApp'],['🎵','<b>Full song</b>3–5 min long']];
  var KEEP = ['Their <b>name</b> in the song', 'Your <b>story</b> in the lyrics', 'On <b>WhatsApp</b> in 30 min'];
  function run(){
    var li = document.querySelectorAll('#sgx .sgx-ul li'); if(li.length < 4) return false;
    for(var k = 0; k < 4; k++){
      var i = li[k].querySelector('i'), sp = li[k].querySelector('span'); if(!i || !sp) continue;
      if(i.textContent !== C[k][0]) i.textContent = C[k][0];
      if(sp.innerHTML !== C[k][1]){ sp.innerHTML = C[k][1]; } if(k < 3 && sp.getAttribute('data-en') !== KEEP[k]) sp.setAttribute('data-en', KEEP[k]); /* stops the older copy script from rewriting these */
    }
    return true;
  }
  run(); setInterval(run, 700);
})();
