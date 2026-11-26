/* open the EasySell form: use its own button if present, else open the modal directly */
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
