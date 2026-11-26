(function(){
  /* Real customer WhatsApp messages (Interakt inbox, 6-10 Nov 2026), text exactly as sent, first names only. No star ratings: customers did not give stars. */
  var M0 = [
    ['Roy', '7 Nov', 'Superb I loved it I literally cried voice lyrics outstanding'],
    ['Yash', '7 Nov', 'That’s the best I ever heard. You have put every details I mentioned got emotional. I thought it won’t be worth it but really what heard right now was something else.... Thanks thankyou very much for such special song'],
    ['Qurat', '8 Nov', 'This issss so do beautiful n it made ME cry in the first place…'],
    ['Mubashra', '9 Nov', 'OMG..it’s BEAUTIFUL · Literally the best someone could have for their birthday.'],
    ['Dhiraj', '7 Nov', 'Thank you so much for creating such a hearttouching song for my beautiful wife'],
    ['Chandini', '10 Nov', 'Hey, I really loved this, where i really didnt expect it would turn out this way. Thank you so much. I am waiting to suprise him with thi. Thank you'],
    ['Ivo', '9 Nov', 'Thanks alot...it was lovely...u just read my heart for all the words I wanted to express...much appreciated 🙏🏽😊☺️'],
    ['Mahesh', '8 Nov', 'I really don’t want who is this but am so happy ☺️, my emotions are embedded in this song I loved it ❤️❤️'],
    ['Sourav', '7 Nov', 'Amazing suna song bhot bhot shukriya'],
    ['Sgaar', '6 Nov', 'Jabardast Composing Superb 👌 👌👌👌👌👌👌'],
    ['Manali', '8 Nov', 'Beautiful song 😍 thank you so much'],
    ['Surender', '6 Nov', 'Song is amazing mja aagy'],
    ['Purval', '6 Nov', 'This is amazing! Thank you so much!']
  ];
  /* Live list comes from shop metafield Aapkageet.wa_reviews ([[name, date, text], ...], newest first); M0 is the fallback. */
  var M = [["Chandini","10 Nov","Hey, I really loved this, where i really didnt expect it would turn out this way. Thank you so much. I am waiting to suprise him with thi. Thank you"],["Ivo","9 Nov","Thanks alot...it was lovely...u just read my heart for all the words I wanted to express...much appreciated 🙏🏽😊☺️"],["Mubashra","9 Nov","OMG..it's BEAUTIFUL · Literally the best someone could have for their birthday."],["Qurat","8 Nov","This issss so do beautiful n it made ME cry in the first place…"],["Mahesh","8 Nov","I really don't want who is this but am so happy ☺️, my emotions are embedded in this song I loved it ❤️❤️"],["Roy","7 Nov","Superb I loved it I literally cried voice lyrics outstanding"],["Yash","7 Nov","That's the best I ever heard. You have put every details I mentioned got emotional. I thought it won't be worth it but really what heard right now was something else.... Thanks thankyou very much for such special song"],["Shraddha","7 Nov","Thank you so much for the song...Today is my husband birthday....I made him to listen the music...He really liked it ....thanks a lot 🙏🏻"],["Dhiraj","7 Nov","Thank you so much for creating such a hearttouching song for my beautiful wife"]];
  if(!(M && M.length)) M = M0;
  var WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#25D366" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/><path fill="#fff" d="M8.6 7.2c.2-.4.4-.4.6-.4h.5c.2 0 .4 0 .5.4l.8 1.9c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.5.8 1.1 1.5 2 2 .2.1.4.1.5 0l.6-.7c.2-.2.4-.2.6-.1l1.8.9c.2.1.3.2.3.4 0 .5-.2 1.2-.8 1.5-.6.4-1.5.5-2.6.1-1.3-.5-2.6-1.4-3.6-2.8-.8-1-1.2-2-1.2-2.8 0-.9.4-1.5.6-1.7z"/></svg>';
  function esc(s){ var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function card(m){ var c = document.createElement('div'); c.className = 'sgv-card sgv-wa'; c.innerHTML = '<div class="sgv-stars"><span class="sgv-wab">' + WA + 'WhatsApp message</span></div><p class="sgv-text">“' + esc(m[2]) + '”</p><p class="sgv-name">' + esc(m[0]) + '<small>· ' + m[1] + '</small></p><p class="sgv-vp"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#16a34a"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Verified purchase</p>'; return c; }
  function run(){
    var t = document.getElementById('sgvTrack'); if(!t) return false; if(t.getAttribute('data-wa')) return true;
    var kids = [].slice.call(t.children); var half = kids.length % 2 === 0 ? kids.slice(0, kids.length / 2) : kids;
    var base = []; half.forEach(function(k){ base.push(k.cloneNode(true)); });
    var seq = []; /* only verified WhatsApp messages (old star cards removed 10 Nov) */
    M.forEach(function(m){ seq.push(card(m)); });
    t.innerHTML = ''; seq.forEach(function(n){ t.appendChild(n); }); seq.forEach(function(n){ t.appendChild(n.cloneNode(true)); });
    var per = 38 / Math.max(1, half.length); t.style.animationDuration = Math.round(per * seq.length) + 's';
    t.setAttribute('data-wa', '1'); return true;
  }
  if(!run()){ var k = 0, iv = setInterval(function(){ if(run() || ++k > 40) clearInterval(iv); }, 250); }
})();
