import { handleRequest } from './server';
import { enhanceForms } from './forms';
import { isFormAppUrl, handleFormAppRequest, payForSong } from './songForm';
import { applyDiscountCode } from '../services/api';

/*
 * The storefront replaces the Shopify server for this site: the theme scripts keep calling
 * the same URLs (/cart/add, /search/suggest, …) and get the same answers, computed here.
 */

let installed = false;

export function installStorefront() {
  if (installed) return;
  installed = true;
  installFetch();
  installXhr();
  // the chat-style song form on the home page (section main/03-song-form) is a plain page script: it pays through these
  window.sgCheckout = { pay: payForSong, checkDiscount: applyDiscountCode };
}

function sameOrigin(input) {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href);
  return url.origin === location.origin ? url : null;
}

function installFetch() {
  const networkFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const target = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href);
    if (isFormAppUrl(target)) return handleFormAppRequest(target, init); // product page song form → our order + Razorpay
    const url = sameOrigin(input);
    if (!url) return networkFetch(input, init);
    const request = input instanceof Request ? input : null;
    const method = (init.method || request?.method || 'GET').toUpperCase();
    let body = init.body;
    if (body === undefined && request && method !== 'GET') body = await request.clone().text();

    const answer = await handleRequest(method, url, body);
    if (!answer) return networkFetch(input, init);
    return new Response(answer.body, { status: answer.status, headers: { 'Content-Type': answer.type } });
  };
}

/* Some scripts (the order form) use XMLHttpRequest instead of fetch. */
function installXhr() {
  const { open, send } = XMLHttpRequest.prototype;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this._sf = { method: String(method).toUpperCase(), url: sameOrigin(String(url)) };
    return open.call(this, method, url, ...rest);
  };
  XMLHttpRequest.prototype.send = function (body) {
    const info = this._sf;
    if (!info?.url) return send.call(this, body);
    handleRequest(info.method, info.url, body).then((answer) => {
      if (!answer) return send.call(this, body);
      const define = (name, value) => Object.defineProperty(this, name, { configurable: true, value });
      define('readyState', 4);
      define('status', answer.status);
      define('statusText', 'OK');
      define('responseText', answer.body);
      define('response', this.responseType === 'json' ? JSON.parse(answer.body) : answer.body);
      define('responseURL', info.url.href);
      this.getResponseHeader = (name) => (name.toLowerCase() === 'content-type' ? answer.type : null);
      this.getAllResponseHeaders = () => `content-type: ${answer.type}\r\n`;
      // dispatchEvent also calls onreadystatechange / onload handlers
      for (const type of ['readystatechange', 'load', 'loadend']) this.dispatchEvent(new Event(type));
    });
  };
}

export function enhancePage() {
  enhanceForms();
  addCartIconTarget();
}

/*
 * The theme's cart script updates the header cart icon (#cart-icon-bubble) after every change.
 * This store's custom header has no such icon, so on the original site +/− showed
 * "There was an error while updating your cart" and the total only changed after a reload.
 * An invisible stand-in lets the update finish: the total and lines refresh straight away.
 */
function addCartIconTarget() {
  if (!document.querySelector('cart-items') || document.getElementById('cart-icon-bubble')) return;
  const target = document.createElement('div');
  target.id = 'cart-icon-bubble';
  target.hidden = true;
  document.body.appendChild(target);
}
