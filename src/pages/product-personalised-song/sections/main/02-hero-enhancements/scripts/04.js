(function(){ // exit popup buttons carry inline !important styles from the app, so restyle them from JS
  var MAIN = { background: 'linear-gradient(135deg,#ffe27a 0%,#ffd23f 45%,#f0b429 100%)', color: '#2a1421', 'border-radius': '16px', 'font-weight': '900', 'font-size': '14.5px', 'line-height': '1.25', 'white-space': 'normal', padding: '14px 16px', 'min-height': '56px', width: '100%', border: '0', 'box-shadow': '0 16px 28px -14px rgba(0,0,0,.6)' };
  var TXT = {
    '.es-downsell-header__title': { color: '#fff', 'font-size': '28px', 'font-weight': '900', 'letter-spacing': '-.8px', 'line-height': '1.1' },
    '.es-downsell-header__subtitle': { color: 'rgba(255,255,255,.85)', 'font-size': '14px', 'font-weight': '600', 'line-height': '1.45' },
    '.es-downsell-header__description': { color: '#ffd23f', 'font-size': '17px', 'font-weight': '800', 'line-height': '1.3' },
    '.es-downsell-content .es-downsell-content': { color: '#fff', 'font-size': '14.5px', 'font-weight': '700' },
    '.es-downsell-badge': { background: 'linear-gradient(135deg,#ffe27a 0%,#ffd23f 45%,#f0b429 100%)', 'clip-path': 'none', '-webkit-mask': 'none', mask: 'none', 'border-radius': '18px', border: '2px dashed rgba(42,20,33,.35)', padding: '14px 26px', width: 'auto', height: 'auto', 'min-width': '0', 'box-shadow': '0 18px 30px -14px rgba(0,0,0,.6)' },
    '.es-downsell-badge__text': { color: '#2a1421', 'font-size': '30px', 'font-weight': '900' }
  };
  var SKIP = { background: 'transparent', color: 'rgba(255,255,255,.7)', 'border-radius': '12px', 'font-weight': '600', 'font-size': '13px', 'text-decoration': 'underline', border: '0', 'box-shadow': 'none', width: '100%' };
  setInterval(function(){
    var bs = document.querySelectorAll('.es-downsell-buttons button'); if(!bs.length || bs[0].dataset.sgStyled) return;
    Object.keys(TXT).forEach(function(sel){ [].forEach.call(document.querySelectorAll('.es-downsell ' + sel), function(el){ Object.keys(TXT[sel]).forEach(function(k){ el.style.setProperty(k, TXT[sel][k], 'important'); }); }); });
    [].forEach.call(bs, function(b, i){
      var st = /no thanks/i.test(b.textContent) ? SKIP : MAIN;
      Object.keys(st).forEach(function(k){ b.style.setProperty(k, st[k], 'important'); });
      b.dataset.sgStyled = 1;
    });
  }, 300);
})();
