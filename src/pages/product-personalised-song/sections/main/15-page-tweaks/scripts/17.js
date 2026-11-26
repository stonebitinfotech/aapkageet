(function(){
  // Site header: the AapkaGeet logo, centred on the light bar.
  var LOGO = '/assets/images/aapkageet_logo-w600.png';
  var img = '<a href="/" aria-label="AapkaGeet home"><img class="sgb-sg" src="' + LOGO + '" alt="AapkaGeet - Dil Ki Baat, Geeton Ke Saath" width="128" height="50"></a>';
  function put(){
    if(!document.getElementById('sgh') || !document.body) return false;
    if(document.querySelector('.sg-hdr')) return true;
    var b = document.createElement('header'); b.className = 'sg-hdr v2'; b.setAttribute('aria-label', 'AapkaGeet');
    b.innerHTML = '<div class="sgb-main">' + img + '</div>';
    document.body.insertBefore(b, document.body.firstChild); return true;
  }
  if(!put()){ var k = 0, iv = setInterval(function(){ if(put() || ++k > 60) clearInterval(iv); }, 200); }
})();
