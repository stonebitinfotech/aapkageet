(function(){
  /* 11 Nov: hero name label copy (user picked) */
  function lbl(){ var l = document.querySelector('#sgh label[for="sghName"]'); if(l && !l.getAttribute('data-lb')){ l.innerHTML = '💝 Gaana kiske liye hai? <span>Unka naam likho 👇</span>'; l.setAttribute('data-lb', '1'); } }
  function sgxH(){ var h = document.querySelector('#sgx .sgx-h'); if(h && !h.getAttribute('data-lb')){ h.innerHTML = 'Aaj hi <em>unhe</em> surprise karo 🎁'; h.setAttribute('data-lb', '1'); } }
  lbl(); sgxH(); var k = 0, iv = setInterval(function(){ lbl(); sgxH(); if(++k > 30) clearInterval(iv); }, 300);
})();
