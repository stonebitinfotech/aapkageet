import { useState } from 'react';
import { formatRupees } from '../../../storefront/money';

export function LineItems({ items }) {
  return (
    <ul className="co-lines" aria-label="Shopping cart">
      {items.map((item) => (
        <li key={item.variantId} className="co-line">
          <span className="co-thumb">
            {item.image ? <img src={item.image} alt="" width="64" height="64" /> : null}
            <span className="co-qty" aria-label={`Quantity ${item.quantity}`}>{item.quantity}</span>
          </span>
          <span className="co-line-title">{item.title}</span>
          <span className="co-line-price">{formatRupees(item.linePrice)}</span>
        </li>
      ))}
    </ul>
  );
}

export function DiscountForm({ onApply, error, busy }) {
  const [code, setCode] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (code.trim()) onApply(code.trim());
  };
  return (
    <form className="co-discount" onSubmit={submit} noValidate>
      <div className="co-field">
        <div className={`co-control${code ? ' is-filled' : ''}${error ? ' has-error' : ''}`}>
          <input
            id="co-discount"
            className="co-input"
            value={code}
            placeholder="Discount code"
            aria-invalid={Boolean(error)}
            onChange={(e) => setCode(e.target.value)}
          />
          <label htmlFor="co-discount" className="co-label">Discount code</label>
          <button type="submit" className="co-apply" disabled={!code.trim() || busy}>Apply</button>
        </div>
        {error && <p className="co-error">{error}</p>}
      </div>
    </form>
  );
}

export function TotalRow({ total }) {
  return (
    <div className="co-total">
      <strong>Total</strong>
      <span className="co-total-value">
        <abbr title="Indian Rupees">INR</abbr>
        <strong>{formatRupees(total)}</strong>
      </span>
    </div>
  );
}
