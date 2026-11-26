(function(){ // place the "How it arrives" section (snippet so-arrives) right after the "3 simple steps" section
  function place(){
    if(document.getElementById('sar')) return true;
    var tpl = document.getElementById('sarTpl'); if(!tpl) return false;
    var h = [].slice.call(document.querySelectorAll('h2,h3')).filter(function(x){ return /3 simple steps/i.test(x.textContent); })[0]; if(!h) return false;
    var host = h.closest('section');
    if(!host || !host.parentNode) return false;
    host.parentNode.insertBefore(tpl.content.cloneNode(true), host.nextSibling);
    var b = document.getElementById('sarBtn'); if(b) b.addEventListener('click', function(){ var go = document.getElementById('sghGo'); if(go) go.click(); });
    // merge: keep the real-chats section (#sgd) in its own container, move it right under "How it arrives" and drop the duplicate headings/CTA
    var real = document.getElementById('sgd'), sar = document.getElementById('sar');
    if(real && sar && real.parentNode === sar.parentNode){
      var hd = document.createElement('div'); hd.className = 'sar-real'; hd.innerHTML = '<span class="sar-when">Real deliveries</span><b>Actual WhatsApp chats from our customers</b><p>Names hidden for privacy \u2764\uFE0F</p>';
      sar.parentNode.insertBefore(hd, sar.nextSibling); sar.parentNode.insertBefore(real, hd.nextSibling); real.classList.add('sar-merged'); sar.classList.add('sar-has-real');
      var c = sar.querySelector('.sar-cta'); if(c) real.parentNode.insertBefore(c, real.nextSibling);
    }
    return true;
  }
  var n = 0, t = setInterval(function(){ if(place() || ++n > 40) clearInterval(t); }, 250);
})();
