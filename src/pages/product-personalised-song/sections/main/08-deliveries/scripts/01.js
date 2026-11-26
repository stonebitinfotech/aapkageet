/* shared form opener (same one the Order Now button uses) */
window.sgOpenForm = window.sgOpenForm || function(){
  var b = document.getElementById('es-popup-button');
  if(b){ b.click(); return; }
  var m = document.getElementById('easysell-modal'); if(!m) return;
  m.style.display = 'block'; document.body.style.overflow = 'hidden';
  if(!m.__sgClose){
    m.__sgClose = 1;
    var close = function(){ m.style.display = 'none'; document.body.style.overflow = ''; };
    var x = m.querySelector('.close-icon');
    if(x){ x.addEventListener('click', close); x.style.cursor = 'pointer'; }
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape') close(); });
  }
};
(function(){
  /* ===== your real delivery-chat screenshots (add or remove URLs here) ===== */
  var SHOTS = [
    "/assets/images/WhatsApp_Image_2026-06-12_at_12_45_43_AM.jpg",
    "/assets/images/WhatsApp_Image_2026-06-12_at_12_45_43_AM__1.jpg",
    "/assets/images/WhatsApp_Image_2026-06-12_at_12_45_43_AM__2.jpg",
    "/assets/images/WhatsApp_Image_2026-06-12_at_12_45_44_AM.jpg",
    "/assets/images/WhatsApp_Image_2026-06-12_at_12_45_44_AM__1.jpg",
    "/assets/images/WhatsApp_Image_2026-06-12_at_12_45_44_AM__2.jpg",
    "/assets/images/WhatsApp_Image_2026-06-12_at_12_45_44_AM__3.jpg"
  ];
  var EMPTY_SLOTS = 5;
  /* ========================================================================= */

  var cta = document.getElementById('sgdBtn');
  if(cta) cta.addEventListener('click', function(){ var h=document.getElementById('sghGo'); if(h) h.click(); else window.sgOpenForm(); });
  var track = document.getElementById('sgdTrack');
  if(!track) return;
  var CHECK = '<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>';
  var n = SHOTS.length || EMPTY_SLOTS;
  function build(clone){
    for(var i = 0; i < n; i++){
      var it = document.createElement('div'); it.className = 'sgd-item';
      if(clone) it.setAttribute('aria-hidden','true');
      var inner = SHOTS.length
        ? '<img src="'+SHOTS[i]+'" alt="Customer delivery chat on WhatsApp" loading="eager" draggable="false">'
        : '<div class="sgd-empty"><i>&#128172;</i><span>Your real chat screenshot #'+(i+1)+'<br>goes here</span></div>';
      it.innerHTML = '<div class="sgd-phone"><span class="sgd-ok">'+CHECK+'Delivered</span>'+inner+'</div>';
      track.appendChild(it);
    }
  }
  build(false); build(true);   /* second copy makes the loop seamless */

  /* continuous marquee: always moving, never pauses. Speed = pixels per second. */
  var SPEED = 38;
  var belt = document.createElement('div'); belt.className = 'sgd-belt';
  while(track.firstChild) belt.appendChild(track.firstChild);
  track.appendChild(belt);
  function setDur(){
    var first = belt.children[0], second = belt.children[n];
    if(!first || !second) return;
    var lw = second.offsetLeft - first.offsetLeft;
    if(lw > 0) belt.style.setProperty('--sgd-dur', (lw / SPEED).toFixed(1) + 's');
  }
  setDur(); window.addEventListener('load', setDur); window.addEventListener('resize', setDur);
  var secEl = document.getElementById('sgd');

  /* keep the section flush with the screen edges, whatever the theme container does */
  function align(){
    if(!secEl || !secEl.parentElement) return;
    secEl.style.flex = '0 0 auto'; secEl.style.maxWidth = 'none'; secEl.style.minWidth = '0';
    secEl.style.left = '0'; secEl.style.marginLeft = '0'; secEl.style.width = 'auto';
    var vw = document.documentElement.clientWidth;
    var pl = secEl.getBoundingClientRect().left;
    secEl.style.marginLeft = (-pl) + 'px';
    secEl.style.width = vw + 'px';
  }
  align(); window.addEventListener('resize', align); window.addEventListener('load', align); setInterval(align, 1500);
})();
