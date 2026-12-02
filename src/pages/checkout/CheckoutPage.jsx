import { useCallback, useEffect, useMemo, useState } from 'react';
import PoliciesDialog from './components/PoliciesDialog';
import { TextField, SelectField } from './components/Field';
import { LineItems, DiscountForm, TotalRow } from './components/OrderSummary';
import { HelpIcon, SearchIcon, BagIcon, ChevronDown, TagIcon, Visa, Mastercard } from './components/Icons';
import { readCheckoutItems } from './checkoutItems';
import { formatRupees } from '../../storefront/money';
import { applyDiscountCode, createOrder, verifyPayment } from '../../services/api';
import { runTestPayment } from '../../services/testPayment';
import { clearCart } from '../../storefront/cart';
import countries from './data/countries.json';
import indianStates from './data/indian-states.json';
import { PAYMENT_PROVIDER, LOGO } from './config';
import { track } from '../../lib/metaPixel';

const EMPTY_ADDRESS = { country: 'IN', firstName: '', lastName: '', address: '', city: '', state: 'GJ', pin: '' };

/* Same required fields and messages as the store's checkout. */
function validate(email, a) {
  const errors = {};
  if (!email.trim()) errors.email = 'Enter an email';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email';
  if (!a.lastName.trim()) errors.lastName = 'Enter a last name';
  if (!a.address.trim()) errors.address = 'Enter an address';
  if (!a.city.trim()) errors.city = 'Enter a city';
  if (a.country === 'IN' && !/^\d{6}$/.test(a.pin.trim())) errors.pin = a.pin.trim() ? 'Enter a valid PIN code' : 'Enter a PIN code';
  return errors;
}

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load Razorpay'));
    document.head.appendChild(script);
  });
}

export default function CheckoutPage() {
  const items = useMemo(() => readCheckoutItems(), []);
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [errors, setErrors] = useState({});
  const [discount, setDiscount] = useState(null);
  const [discountError, setDiscountError] = useState('');
  const [discountBusy, setDiscountBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [paying, setPaying] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [policiesOpen, setPoliciesOpen] = useState(false);
  const closePolicies = useCallback(() => setPoliciesOpen(false), []);

  const subtotal = items.reduce((sum, i) => sum + i.linePrice, 0);
  const total = Math.max(0, subtotal - (discount?.amount || 0));
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const setField = (name) => (value) => setAddress((a) => ({ ...a, [name]: value }));
  // Meta Pixel: the customer reached checkout with these items (once per page load)
  useEffect(() => {
    if (!items.length) return;
    track('InitiateCheckout', {
      value: subtotal / 100,
      currency: 'INR',
      content_type: 'product',
      content_ids: items.map((i) => i.variantId),
      num_items: itemCount,
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const apiItems = items.map(({ variantId, productId, title, quantity, price }) => ({ variantId, productId, title, quantity, price }));

  async function applyDiscount(code) {
    setDiscountBusy(true);
    setDiscountError('');
    try {
      const result = await applyDiscountCode(code, apiItems);
      if (!result.ok) throw new Error(result.message);
      setDiscount({ code: result.code || code, amount: result.amount });
    } catch (error) {
      setDiscountError(error.message && error.status !== 500 ? error.message : 'Enter a valid discount code');
    } finally {
      setDiscountBusy(false);
    }
  }

  async function pay(e) {
    e.preventDefault();
    const found = validate(email, address);
    setErrors(found);
    setNotice('');
    if (Object.keys(found).length) return;

    setPaying(true);
    try {
      const order = await createOrder({ email: email.trim(), billingAddress: address, items: apiItems, discountCode: discount?.code || null });
      if (order.testPayment) {
        // test mode (backend TEST_PAYMENTS=true): fake payment window instead of Razorpay, no money moves
        const result = await runTestPayment(order);
        if (result.status === 'paid') {
          if (!new URLSearchParams(window.location.search).get('items')) clearCart(); // bought the cart
          window.location.href = result.redirectUrl || '/';
          return;
        }
        if (result.status === 'failed') setNotice(result.message);
        setPaying(false);
        return;
      }
      await loadRazorpay();
      const razorpay = new window.Razorpay({
        key: order.razorpayKeyId,
        order_id: order.razorpayOrderId,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'aapkageet.in',
        prefill: { email: email.trim(), name: `${address.firstName} ${address.lastName}`.trim() },
        handler: async (payment) => {
          try {
            const result = await verifyPayment({ orderId: order.orderId, ...payment });
            if (!new URLSearchParams(window.location.search).get('items')) clearCart(); // bought the cart
            window.location.href = result.redirectUrl || '/';
          } catch {
            setNotice(`We received your payment but could not confirm it automatically. Please contact us with order ${order.number}.`);
            setPaying(false);
          }
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      razorpay.open();
    } catch (error) {
      console.error(error);
      setNotice(error.status && error.status < 500 || error.status === 503
        ? error.message
        : 'Something went wrong while starting your payment. Please try again.');
      setPaying(false);
    }
  }

  const summary = (
    <>
      <LineItems items={items} />
      <DiscountForm onApply={applyDiscount} error={discountError} busy={discountBusy} />
      {discount && (
        <div className="co-row"><span>Discount <span className="co-code">{discount.code}</span></span><span>−{formatRupees(discount.amount)}</span></div>
      )}
      <TotalRow total={total} />
    </>
  );

  return (
    <div className="co">
      <a className="co-skip" href="#checkout-main">Skip to content</a>
      <header className="co-header">
        <div className="co-header-in">
          <a href="/" className="co-logo" aria-label="Navigate to Online Store">
            <img src={LOGO.src} alt={LOGO.alt} width="230" height="90" />
          </a>
          <a href="/cart" className="co-bag" aria-label="Cart"><BagIcon /></a>
        </div>
      </header>

      <button type="button" className="co-summary-toggle" aria-expanded={summaryOpen} onClick={() => setSummaryOpen((o) => !o)}>
        <span className="co-summary-label">Order summary <span className={summaryOpen ? 'co-flip' : ''}><ChevronDown /></span></span>
        <strong>{formatRupees(total)}</strong>
      </button>
      {summaryOpen && <div className="co-summary-mobile">{summary}</div>}

      <div className="co-main">
        <main id="checkout-main" className="co-form-col">
          <form className="co-form" onSubmit={pay} noValidate>
            <section className="co-section">
              <h2 className="co-h2">Contact</h2>
              <TextField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} error={errors.email}
                icon={<span className="co-help" title="In case we need to contact you about your order"><HelpIcon /></span>} />
            </section>

            <section className="co-section">
              <h2 className="co-h2">Payment</h2>
              <p className="co-sub">All transactions are secure and encrypted.</p>
              <div className="co-pay">
                <div className="co-pay-head">
                  <strong>{PAYMENT_PROVIDER}</strong>
                  <span className="co-cards"><Visa /><Mastercard /><span className="co-more">+7</span></span>
                </div>
                <div className="co-pay-body">You’ll be redirected to {PAYMENT_PROVIDER} to complete your purchase</div>
              </div>
            </section>

            <section className="co-section">
              <h3 className="co-h3">Billing address</h3>
              <div className="co-grid">
                <SelectField label="Country/Region" autoComplete="billing country" value={address.country} onChange={setField('country')} options={countries} className="co-span-6" />
                <TextField label="First name" autoComplete="billing given-name" value={address.firstName} onChange={setField('firstName')} className="co-span-3" />
                <TextField label="Last name" autoComplete="billing family-name" value={address.lastName} onChange={setField('lastName')} error={errors.lastName} className="co-span-3" />
                <TextField label="Address" autoComplete="billing address-line1" value={address.address} onChange={setField('address')} error={errors.address} icon={<SearchIcon />} className="co-span-6" />
                <TextField label="City" autoComplete="billing address-level2" value={address.city} onChange={setField('city')} error={errors.city} className="co-span-2" />
                {address.country === 'IN' && (
                  <SelectField label="State" autoComplete="billing address-level1" value={address.state} onChange={setField('state')} options={indianStates} className="co-span-2" />
                )}
                <TextField label="PIN code" autoComplete="billing postal-code" inputMode="numeric" value={address.pin} onChange={setField('pin')} error={errors.pin} className="co-span-2" />
              </div>
            </section>

            <div className="co-mobile-only">
              {discountOpen
                ? <DiscountForm onApply={applyDiscount} error={discountError} busy={discountBusy} />
                : <button type="button" className="co-add-discount" onClick={() => setDiscountOpen(true)}><TagIcon /> Add discount</button>}
              <div className="co-mobile-total">
                <span className="co-mobile-thumbs">
                  {items.slice(0, 1).map((i) => (i.image ? <img key={i.variantId} src={i.image} alt="" width="40" height="40" /> : null))}
                </span>
                <span className="co-mobile-total-text"><strong>Total</strong><small>{itemCount} {itemCount === 1 ? 'item' : 'items'}</small></span>
                <span className="co-total-value"><abbr title="Indian Rupees">INR</abbr><strong>{formatRupees(total)}</strong></span>
              </div>
            </div>

            {notice && <div className="co-notice" role="alert">{notice}</div>}
            <button type="submit" className="co-pay-now" disabled={paying}>{paying ? 'Processing…' : 'Pay now'}</button>
          </form>

          <footer className="co-footer">
            <button type="button" className="co-link" onClick={() => setPoliciesOpen(true)}>Terms and policies</button>
          </footer>
          {policiesOpen && <PoliciesDialog onClose={closePolicies} />}
        </main>

        <aside className="co-summary-col" aria-label="Order summary">
          <div className="co-summary-in">{summary}</div>
        </aside>
      </div>
    </div>
  );
}
