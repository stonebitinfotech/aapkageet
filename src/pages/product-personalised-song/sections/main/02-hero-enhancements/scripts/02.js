(function(){ // turn the relationship and occasion dropdowns into tap chips (the hidden select stays the source of truth)
  // Top chips in order of real order share (Aug–Oct 2026 samples); Karwa Chauth only during its season.
  var TOP = { 'es-select8099': [/wife/i, /girlfriend/i, /someone special/i, /husband/i, /boyfriend/i, /best friend/i],
              'es-select8696': [/birthday/i, /impress/i, /just because/i, /apology/i, /anniversary/i, /proposal/i] };
  if(new Date() < new Date('2026-10-30')) TOP['es-select8696'].splice(2, 0, /karwa/i);
  function rank(id, t){ for(var i = 0; i < TOP[id].length; i++) if(TOP[id][i].test(t)) return i; return -1; }
  function chipify(id){
    var sel = document.getElementById(id);
    if(!sel || !sel.offsetParent && !sel.classList.contains('sg-hidesel')) return;
    var box = sel.parentNode;
    var wrap = box.parentNode.querySelector('.sg-chips[data-for="' + id + '"]');
    if(!wrap){
      wrap = document.createElement('div'); wrap.className = 'sg-chips'; wrap.setAttribute('data-for', id);
      var opts = [].filter.call(sel.options, function(o, i){ return i > 0 && o.value; });
      opts.sort(function(a, b){ var ra = rank(id, a.text), rb = rank(id, b.text); return (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb); });
      opts.forEach(function(o){
        var b = document.createElement('button'); b.type = 'button'; b.textContent = o.text.trim(); b.setAttribute('data-v', o.value);
        b.addEventListener('click', function(){ wrap.classList.remove('err'); sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); sel.dispatchEvent(new Event('input', { bubbles: true })); sync(); });
        if(rank(id, o.text) < 0) b.classList.add('x');
        wrap.appendChild(b);
      });
      var m = document.createElement('button'); m.type = 'button'; m.className = 'more'; m.textContent = 'More \u25BE';
      m.addEventListener('click', function(){ wrap.classList.add('all'); m.remove(); });
      wrap.appendChild(m);
      box.classList.add('sg-hidesel');
      sel.addEventListener('invalid', function(){ wrap.classList.add('err'); wrap.scrollIntoView({ block: 'center', inline: 'nearest' }); });
      box.parentNode.insertBefore(wrap, box.nextSibling);
    }
    function sync(){ [].forEach.call(wrap.children, function(b){ var on = b.getAttribute('data-v') === sel.value; b.classList.toggle('on', on); if(on && b.classList.contains('x')) wrap.classList.add('all'); }); }
    sync();
  }
  setInterval(function(){ chipify('es-select8099'); chipify('es-select8696'); }, 500);
})();
