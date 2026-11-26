(function(){
  var SG = '/assets/images/songaro_logo_heart-w300.png';
  var SO = '/assets/images/logo_HEADER_light_for_dark_2-w260.png';
  var v = 1; try{ var q = (location.search.match(/[?&]hdr=(\d)/) || [])[1]; if(q){ sessionStorage.setItem('sgHdr', q); } v = +(q || sessionStorage.getItem('sgHdr') || 2); }catch(e){}
  if(!(v >= 1 && v <= 4)) v = 2;
  var img = '<img class="sgb-sg" src="' + SG + '" alt="Songaro" width="100" height="28">';
  var so = '<span class="sgb-so" role="img" aria-label="aapkageet.in"></span>';
  var H = {
    1: img + '<span class="sgb-mk"><span class="sgb-by">by</span>' + so + '</span>',
    2: '<div class="sgb-top"><span class="sgb-dot"></span><span class="sgb-a">A product by</span>' + so + '<span class="sgb-dot"></span></div><div class="sgb-main">' + img + '</div>',
    3: img + '<span class="sgb-mk"><span class="sgb-by">by</span>' + so + '</span>',
    4: img + '<span class="sgb-mk"><span class="sgb-by">by</span>' + so + '</span>'
  };
  function put(){
    if(!document.getElementById('sgh') || !document.body) return false;
    if(document.querySelector('.sg-hdr')) return true;
    var b = document.createElement('header'); b.className = 'sg-hdr v' + v; b.setAttribute('aria-label', 'Songaro by aapkageet.in');
    b.innerHTML = H[v]; b.style.setProperty('--sgb-m', 'url("' + SO + '")');
    document.body.insertBefore(b, document.body.firstChild); return true;
  }
  if(!put()){ var k = 0, iv = setInterval(function(){ if(put() || ++k > 60) clearInterval(iv); }, 200); }
})();
