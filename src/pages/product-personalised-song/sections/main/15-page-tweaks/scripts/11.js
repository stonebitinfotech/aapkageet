(function(){
  /* 11 Nov: live name preview in English (base keeps filling #sghImaN with the typed name) */
  function ima(){
    var p = document.getElementById('sghIma'); if(!p || p.getAttribute('data-en')) return;
    var cur = (document.getElementById('sghImaN') || {}).textContent || '';
    p.innerHTML = '<q>\uD83E\uDD79 Imagine <b id="sghImaN"></b><span class="sg-pos">\u2019s</span> reaction\u2026</q><span class="sg-ima2">\uD83C\uDF81 The best gift <b class="sg-n2"></b> will ever get</span>';
    document.getElementById('sghImaN').textContent = cur; p.setAttribute('data-en', '1');
  }
  ima(); var k = 0, iv = setInterval(function(){ ima(); if(++k > 40) clearInterval(iv); }, 300);
})();
