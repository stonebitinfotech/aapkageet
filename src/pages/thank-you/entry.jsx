import { createRoot } from 'react-dom/client';
import SiteChrome from '../../components/site/SiteChrome';
import { siteData } from '../../lib/siteData';
import { trackOnce } from '../../lib/metaPixel';

/* Meta Pixel "Purchase": once per order (eventID = order number, so Meta can also de-duplicate it). */
function trackPurchase() {
  const q = new URLSearchParams(window.location.search);
  const order = q.get('order');
  const value = parseFloat(q.get('value'));
  if (!order || !(value > 0)) return; // only after a real payment (the server adds these to the address)
  const lines = (q.get('items') || '').split(',').filter(Boolean).map((l) => l.split(':'));
  trackOnce(`purchase:${order}`, 'Purchase', {
    value,
    currency: q.get('currency') || 'INR',
    content_type: 'product',
    content_ids: lines.map(([id]) => id),
    contents: lines.map(([id, qty]) => ({ id, quantity: Number(qty) || 1 })),
    num_items: lines.reduce((n, [, qty]) => n + (Number(qty) || 1), 0) || 1,
  }, `purchase-${order}`);
}

function ThankYou() {
  const order = new URLSearchParams(window.location.search).get('order');
  const email = siteData?.settings?.general?.supportEmail;
  return (
    <div className="st-thanks">
      <div className="tick" aria-hidden="true">✓</div>
      <h1>Thank you for your order!</h1>
      {order && <div className="order">Order {order}</div>}
      <p>Your payment is confirmed and a confirmation email is on its way. Digital products and songs are delivered to your email / WhatsApp.</p>
      {email && <p>Questions? Write to <a href={`mailto:${email}`}>{email}</a>.</p>}
      <p><a className="st-btn" href="/">Back to the shop</a></p>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<SiteChrome><ThankYou /></SiteChrome>);
trackPurchase();
