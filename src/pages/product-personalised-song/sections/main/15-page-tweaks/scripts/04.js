(function(){
  /* 10 Nov: singer field relabel (customers read "Male" as "song is for a male"). Display text only, radio values unchanged. */
  function singer(){
    var l = document.querySelector('label.es-label[for="es-radio5643"]');
    if(l && !l.getAttribute('data-sg')){ var sp = l.querySelector('span'); l.textContent = ' \uD83C\uDFA4 Singer\u2019s voice '; if(sp) l.appendChild(sp); l.setAttribute('data-sg', '1'); }
    var m = document.querySelector('label[for="Male \uD83D\uDC68"]'); if(m && m.textContent !== '\uD83D\uDC68 Male voice') m.textContent = '\uD83D\uDC68 Male voice';
    var f = document.querySelector('label[for="Female \uD83D\uDC69"]'); if(f && f.textContent !== '\uD83D\uDC69 Female voice') f.textContent = '\uD83D\uDC69 Female voice';
  }
  singer(); setInterval(singer, 600);
})();
