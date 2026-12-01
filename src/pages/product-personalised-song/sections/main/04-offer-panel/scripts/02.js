/* Every "Create song" button on this page → the order form page /create-song.
 * What the visitor already picked here (hero name box, Wife/Girlfriend… tiles, occasion cards) goes along in the
 * address: /create-song?rel=wife&name=Priya&occasion=Birthday. Sections pre-fill with window.sgSongForm.set({...})
 * before or right after calling window.sgOpenForm(); the page changes a moment later so both are included. */
(function(){
  var want = {}, timer = 0;
  function go(){
    timer = 0;
    var q = [];
    ['rel', 'name', 'occasion'].forEach(function(k){
      var v = [].concat(want[k] || []).filter(Boolean).join('|');
      if(v) q.push(k + '=' + encodeURIComponent(v));
    });
    window.location.href = '/create-song' + (q.length ? '?' + q.join('&') : '');
  }
  window.sgSongForm = {
    set: function(o){ o = o || {}; for(var k in o){ if(o[k]) want[k] = o[k]; } },
    open: function(o){ this.set(o && !o.target ? o : {}); if(!timer) timer = setTimeout(go, 0); }
  };
  window.sgOpenForm = function(o){ window.sgSongForm.open(o); };
})();
