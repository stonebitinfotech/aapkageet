(function(){ // order form helpers: default language, auto singer
  var userPickedVoice = false;
  function setSelect(el, val){ el.value = val; el.dispatchEvent(new Event('change', { bubbles: true })); el.dispatchEvent(new Event('input', { bubbles: true })); }
  function voice(kind){ var r = [].filter.call(document.querySelectorAll('.es-modal input[type=radio]'), function(x){ return x.value.indexOf(kind) === 0; })[0]; if(r && !r.checked) r.click(); }
  function tick(){
    var lang = document.getElementById('es-select2239');
    if(lang && lang.offsetParent && !lang.value && !lang.dataset.sgAuto && lang.options.length > 1){ lang.dataset.sgAuto = 1; setSelect(lang, lang.options[1].value); }
    var rel = document.getElementById('es-select8099');
    if(rel && !rel.dataset.sgHook){
      rel.dataset.sgHook = 1;
      rel.addEventListener('change', function(){
        if(userPickedVoice) return;
        var v = rel.value;
        if(/girlfriend|wife/i.test(v)) voice('Male');
        else if(/boyfriend|husband/i.test(v)) voice('Female');
      });
      [].forEach.call(document.querySelectorAll('.es-modal input[type=radio]'), function(r){
        r.addEventListener('click', function(e){ if(e.isTrusted) userPickedVoice = true; });
      });
    }
    var fn = document.getElementById('es-first_name');
    if(fn && fn.placeholder !== 'Aapka naam') fn.placeholder = 'Aapka naam';
  }
  setInterval(tick, 500);
})();
