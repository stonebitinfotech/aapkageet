(function(){ /* 15 Nov: 4th checklist point in the second block (user: songs are 3-5 min) */
  var T = 'A full song, <b>3–5 min</b> long';
  function run(){
    var ul = document.querySelector('#sgx .sgx-ul'); if(!ul) return false;
    if(ul.querySelector('li[data-len]')) return true;
    var last = ul.querySelector('li:last-child'); if(!last) return false;
    var li = last.cloneNode(true); li.setAttribute('data-len', '1');
    var sp = li.querySelector('span'); if(sp){ sp.innerHTML = T; sp.removeAttribute('data-en'); } else li.innerHTML = T;
    ul.appendChild(li); return true;
  }
  if(!run()){ var k = 0, iv = setInterval(function(){ if(run() || ++k > 40) clearInterval(iv); }, 300); }
})();
