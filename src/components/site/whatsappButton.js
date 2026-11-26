import { siteData } from '../../lib/siteData';

/*
 * Floating "Chat on WhatsApp" button, bottom-right on every page of the website
 * (not the admin panel or checkout). The number comes from Admin → Settings → General → WhatsApp number.
 * On the song page it moves up while the sticky "Create Their Song" bar is showing.
 */

const DEFAULT_NUMBER = '918829924700';
const MESSAGE = 'Hi AapkaGeet! I want to know more about a personalised song.';
const GAP = 16;

function whatsappNumber() {
  const digits = String(siteData?.settings?.general?.whatsapp || DEFAULT_NUMBER).replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits; // a 10-digit Indian number without the country code
}

const ICON = '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false"><path fill="#fff" d="M16.04 3C8.86 3 3.03 8.82 3.03 16c0 2.29.6 4.53 1.74 6.5L3 29l6.68-1.75A12.95 12.95 0 0 0 16.04 29C23.2 29 29.03 23.18 29.03 16S23.2 3 16.04 3Zm0 23.8c-1.95 0-3.86-.52-5.53-1.51l-.4-.24-3.97 1.04 1.06-3.86-.26-.4A10.76 10.76 0 0 1 5.24 16c0-5.95 4.85-10.8 10.8-10.8 5.95 0 10.79 4.85 10.79 10.8 0 5.95-4.84 10.8-10.8 10.8Zm5.92-8.08c-.32-.16-1.92-.95-2.22-1.06-.3-.1-.51-.16-.73.16-.21.33-.83 1.06-1.02 1.28-.19.21-.38.24-.7.08-.33-.16-1.38-.51-2.62-1.62a9.86 9.86 0 0 1-1.82-2.26c-.19-.33-.02-.5.14-.66.15-.15.33-.38.49-.57.16-.19.21-.33.32-.54.11-.22.06-.41-.02-.57-.08-.16-.73-1.76-1-2.41-.26-.63-.53-.55-.73-.56h-.62c-.22 0-.57.08-.87.41-.3.32-1.14 1.11-1.14 2.71s1.17 3.15 1.33 3.36c.16.22 2.3 3.5 5.56 4.91.78.34 1.39.54 1.86.69.78.25 1.49.21 2.05.13.63-.09 1.92-.78 2.19-1.54.27-.76.27-1.41.19-1.54-.08-.14-.3-.22-.62-.38Z"/></svg>';

export function addWhatsAppButton() {
  if (typeof document === 'undefined' || document.getElementById('ag-whatsapp')) return;

  const link = document.createElement('a');
  link.id = 'ag-whatsapp';
  link.href = `https://wa.me/${whatsappNumber()}?text=${encodeURIComponent(MESSAGE)}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', 'Chat with us on WhatsApp');
  link.title = 'Chat with us on WhatsApp';
  link.innerHTML = ICON;

  const style = document.createElement('style');
  style.textContent = `
    #ag-whatsapp{position:fixed;right:${GAP}px;bottom:${GAP}px;z-index:9989;width:56px;height:56px;border-radius:50%;
      display:flex;align-items:center;justify-content:center;background:#25d366;
      box-shadow:0 8px 20px -6px rgba(0,0,0,.35),0 0 0 4px rgba(37,211,102,.18);
      transition:bottom .3s ease,transform .2s ease;-webkit-tap-highlight-color:transparent}
    #ag-whatsapp:hover{transform:scale(1.07)}
    #ag-whatsapp:focus-visible{outline:3px solid #1c1218;outline-offset:3px}
    @media (max-width:520px){#ag-whatsapp{width:52px;height:52px;right:12px}}
    @media print{#ag-whatsapp{display:none}}`;
  document.head.appendChild(style);
  document.body.appendChild(link);

  // stay above the song page's sticky buy bar while it is on screen
  const place = () => {
    const bar = document.querySelector('.sgb.show');
    link.style.bottom = `${(bar ? bar.offsetHeight : 0) + GAP}px`;
  };
  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; place(); });
  };
  place();
  new MutationObserver(schedule).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', schedule);
}
