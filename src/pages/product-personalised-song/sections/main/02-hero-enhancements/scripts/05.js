(function(){ // live social proof from REAL paid orders; if the feed is missing or fails, nothing is shown
  var FEED = window.SG_FEED || 'https://script.google.com/macros/s/AKfycbyHqmtfSohTBBjnUZ_sz5-UhQMLvJnOJFoy55kEZzOrVhssTA_U8G3RobrqVXtzVQ8kBw/exec'; // 'SO Live Orders' Apps Script (foodiecrown3@gmail.com)
  if(!FEED) return;
  var REL = { 'someone special':'someone special', 'best friend':'best friend', 'fianc':'fianc\u00e9(e)' };
  function rel(r){ r = (r || '').toLowerCase(); for(var k in REL) if(r.indexOf(k) === 0) return REL[k]; return r || 'a loved one'; }
  var OCC = { 'birthday':'\uD83C\uDF82', 'anniversary':'\uD83D\uDC96', 'impress':'\uD83D\uDE0D', 'apology':'\uD83D\uDE4F', 'just because':'\u2728',
              'proposal':'\uD83D\uDC8D', 'karwa':'\uD83E\uDE94', 'wedding':'\uD83D\uDC92', 'valentine':'\u2764\uFE0F' };
  function occ(o){ o = (o || '').toLowerCase(); for(var k in OCC) if(o.indexOf(k) === 0) return ' ' + OCC[k]; return ''; }
  function ago(t){ var m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + ' min ago' : Math.round(m / 60) + ' hr ago'; }
  var feed = null, shown = 0, closed = false, seen = {};
  // Festival guard (flag): during the Diwali/Bhai Dooj phase the toast waits until the visitor has scrolled past the hero
  // form AND 15 s have passed, never shows while an input is focused, and shows at most twice per session.
  var DWL_TOAST_GUARD = true, T0 = Date.now();
  function dwlBlock(){
    if(!DWL_TOAST_GUARD || !document.documentElement.classList.contains('dwl-on')) return false;
    if(Date.now() - T0 < 15000) return true;
    var box = document.querySelector('#sgh .sgh-box'); if(box && box.getBoundingClientRect().bottom > 0) return true;
    var ae = document.activeElement; if(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return true;
    var n = 0; try{ n = +sessionStorage.getItem('dwlToastN') || 0; }catch(e){} return n >= 2;
  }
  function dwlCount(){ if(!document.documentElement.classList.contains('dwl-on')) return; try{ sessionStorage.setItem('dwlToastN', (+sessionStorage.getItem('dwlToastN') || 0) + 1); }catch(e){} }
  var toast = document.createElement('div'); toast.className = 'sg-toast'; toast.setAttribute('role', 'status');
  toast.innerHTML = '<i>&#127925;</i><p></p><button type="button" aria-label="Close">&times;</button>';
  document.body.appendChild(toast);
  toast.querySelector('button').addEventListener('click', function(){ closed = true; toast.classList.remove('on'); });
  function next(){
    if(closed || !feed || !feed.ok || shown >= 8) return;
    var formOpen = document.getElementById('es-text3312') && document.getElementById('es-text3312').getBoundingClientRect().height > 0;
    var pool = feed.recent.filter(function(x){ return Date.now() - x.t < 3 * 3600000; });
    if(formOpen || !pool.length || dwlBlock()) return;
    var o = pool.filter(function(x){ return !seen[x.n]; })[0]; if(!o) return;  // every popup shows a different person
    seen[o.n] = 1;
    toast.querySelector('p').innerHTML = '<b>' + o.n + '</b>' + (o.p ? ' &middot; ' + o.p : '') +
      '<span>ordered a song for <b>' + rel(o.r) + '</b>' + occ(o.o) + '</span><small>&#10003; Verified &middot; ' + ago(o.t) + '</small>';
    toast.classList.add('on'); shown++; dwlCount();
    setTimeout(function(){ toast.classList.remove('on'); }, 2600);
  }
  function ig(n){ // live Instagram follower count from the same feed; keeps the built-in number if missing
    var el = document.getElementById('sghIgN'); if(!el || !(n > 1000)) return;
    el.textContent = (n >= 100000 ? Math.floor(n / 1000) : Math.floor(n / 100) / 10) + 'K+';
  }
  function load(){
    fetch(FEED).then(function(r){ return r.json(); }).then(function(d){ feed = d; ig(d.ig); }).catch(function(){});
  }
  load(); setInterval(load, 120000);
  // first popup ~1 s after landing (or as soon as the feed arrives), then a new one every 3 s
  function start(){ if(!feed){ setTimeout(start, 300); return; } next(); setInterval(next, 3000); }
  setTimeout(start, 1000);
})();
