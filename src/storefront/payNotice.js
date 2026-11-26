/*
 * The order form popup's message under the pay button when a payment does not go through:
 * a clear card instead of the form app's plain red line, with a "Try again" button that submits
 * the form again (all answers are still filled in). Cleared as soon as a new attempt starts.
 *
 * The form app (EasySell) renders the message itself in <ul id="es-errors"><li>…</li></ul>;
 * this styles that list and adds the button next to it.
 */

const STYLE_ID = 'sg-pay-notice-style';
const RETRY_ID = 'sg-pay-retry';

function addStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    #es-errors{list-style:none!important;margin:14px 0 0!important;padding:0!important}
    #es-errors:empty{display:none!important}
    #es-errors.sg-pay-hidden{display:none!important}
    #es-errors li{display:flex!important;gap:12px;align-items:flex-start;margin:0!important;padding:14px 16px!important;
      border:1px solid #f2c4cd!important;border-radius:16px!important;background:#fff5f7!important;
      color:#5a2236!important;font:500 14px/1.5 Poppins,system-ui,sans-serif!important;text-align:left!important}
    #es-errors li::marker{content:''}
    #es-errors li::before{content:'!';flex:none;display:flex;align-items:center;justify-content:center;width:24px;height:24px;
      margin-top:1px;border-radius:50%;background:#d6324f;color:#fff;font:800 14px/1 Poppins,system-ui,sans-serif}
    #${RETRY_ID}{display:flex;flex-direction:column;align-items:center;gap:6px;margin:12px 0 4px}
    #${RETRY_ID} button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:200px;padding:12px 22px;
      border:2px solid #6e2c4a;border-radius:999px;background:#fff;color:#6e2c4a;cursor:pointer;
      font:700 15px/1 Poppins,system-ui,sans-serif;transition:background .15s,color .15s}
    #${RETRY_ID} button:hover,#${RETRY_ID} button:focus-visible{background:#6e2c4a;color:#fff;outline:none}
    #${RETRY_ID} small{color:#8d7480;font:500 12px/1.4 Poppins,system-ui,sans-serif;text-align:center}`;
  document.head.appendChild(style);
}

/*
 * The form app's pay button is a "checkout button" field with its own loading flag: after a failed answer
 * the app resets the form but leaves that flag on, so the button would keep spinning. Turn it off.
 * (Vue 2 keeps each component on its root element as __vue__.)
 */
function stopPayButtonSpinner() {
  document.querySelectorAll('#es-form .es-checkout-btn, #es-form .es-button').forEach((button) => {
    for (let el = button; el && el.id !== 'es-form'; el = el.parentElement) {
      const vm = el.__vue__;
      if (vm?.field && 'loading' in vm.field) {
        if (vm.field.loading) {
          if (vm.$set) vm.$set(vm.field, 'loading', false);
          else vm.field.loading = false;
        }
        break;
      }
    }
  });
}

let closeWatch = 0;
let listWatch = null;

/* A new attempt started, or the popup was closed: hide the old message and the button. */
export function clearPayNotice() {
  clearInterval(closeWatch);
  document.getElementById(RETRY_ID)?.remove();
  const list = document.getElementById('es-errors');
  if (!list) return;
  list.classList.add('sg-pay-hidden');
  // anything the form app writes there later (a new message) is shown again
  listWatch?.disconnect();
  listWatch = new MutationObserver(() => { listWatch.disconnect(); list.classList.remove('sg-pay-hidden'); });
  listWatch.observe(list, { childList: true, subtree: true, characterData: true });
}

/* The popup keeps its last message when it is closed: clear it, so reopening starts fresh (no old "Try again"). */
function clearWhenPopupCloses() {
  clearInterval(closeWatch);
  closeWatch = setInterval(() => {
    const form = document.getElementById('es-form');
    if (!form || !form.getClientRects().length) clearPayNotice();
  }, 300);
}

/* Call when returning a failed answer to the form; `retry` adds the Try again button. */
export function showPayNotice({ retry = true } = {}) {
  addStyle();
  let tries = 0;
  // the form app renders the message after it reads our answer: wait for it
  const place = () => {
    const list = document.getElementById('es-errors');
    if (!list || !list.children.length) {
      if (++tries < 40) setTimeout(place, 50);
      else stopPayButtonSpinner();
      return;
    }
    stopPayButtonSpinner();
    listWatch?.disconnect();
    list.classList.remove('sg-pay-hidden');
    document.getElementById(RETRY_ID)?.remove();
    if (!retry) return; // "paid but not confirmed" stays until the page is left
    clearWhenPopupCloses();
    const box = document.createElement('div');
    box.id = RETRY_ID;
    box.innerHTML = '<button type="button">&#x21bb; Try again</button><small>Your answers are saved. If money was already deducted, don’t pay again — WhatsApp us and we’ll sort it out.</small>';
    box.querySelector('button').addEventListener('click', () => {
      const pay = document.querySelector('#es-form .es-checkout-btn, #es-form button[type="submit"]');
      clearPayNotice();
      pay?.click();
    });
    list.insertAdjacentElement('afterend', box);
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // the message sits under the pay button, often below the fold
  };
  setTimeout(place, 0);
}
