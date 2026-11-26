(function(){ function sub(){ var g = document.getElementById('sghGo'); if(g && !g.querySelector('.sg-sub')){ var s = document.createElement('small'); s.className = 'sg-sub'; s.textContent = 'Just a 1-min form'; g.appendChild(s); } }
  sub(); var k = 0, iv = setInterval(function(){ sub(); if(++k > 40) clearInterval(iv); }, 300); })();
