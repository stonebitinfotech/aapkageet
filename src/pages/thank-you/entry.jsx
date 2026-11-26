import { createRoot } from 'react-dom/client';
import SiteChrome from '../../components/site/SiteChrome';
import { siteData } from '../../lib/siteData';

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
