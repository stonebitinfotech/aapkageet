(function(){
  var PH = '\uD83D\uDC96 Enter their name\u2026';
  function ph(){ var i = document.getElementById('sghName'); if(i && i.placeholder !== PH) i.placeholder = PH; }
  ph(); var k = 0, iv = setInterval(function(){ ph(); if(++k > 40) clearInterval(iv); }, 300);
})();
