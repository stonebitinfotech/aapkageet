(function(){ // strip stray characters left after the last script in layout/theme.liquid
  function clean(){ [].forEach.call(document.body.childNodes, function(n){ if(n.nodeType === 3 && /[>)}]{4,}/.test(n.nodeValue)) n.nodeValue = ''; });
    [].forEach.call(document.querySelectorAll('.copyright__content a, .copyright__content'), function(el){ [].forEach.call(el.childNodes, function(n){ if(n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/\s*\|\s*Operated by PSP Ventures/i, ''); }); });
    [].forEach.call(document.querySelectorAll('.copyright__content'), function(el){ if(/powered by shopify/i.test(el.textContent)) el.style.display = 'none'; });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', clean); else clean();
})();
