import { useEffect, useRef, useState } from 'react';
import { SelectField } from './Field';
import policies from '../data/policies.json';

/*
 * "Terms and policies" dialog of the checkout: pick a policy, read it in place.
 * Texts are the store's checkout policies (src/pages/checkout/data/policies.json).
 */
export default function PoliciesDialog({ onClose }) {
  const [current, setCurrent] = useState(policies[0].value);
  const body = useRef(null);
  const closeButton = useRef(null);
  const policy = policies.find((p) => p.value === current);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [current]);

  return (
    <div className="co-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="co-modal" role="dialog" aria-modal="true" aria-labelledby="co-policies-title">
        <div className="co-modal-scroll" ref={body}>
          <div className="co-modal-head">
            <h2 id="co-policies-title" className="co-h2">Terms and policies</h2>
            <button type="button" className="co-modal-close" aria-label="Close" ref={closeButton} onClick={onClose}>
              <svg viewBox="0 0 14 14" width="16" height="16" aria-hidden="true">
                <path d="m1.5 1.5 11 11m0-11-11 11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <SelectField
            label="Policy"
            value={current}
            onChange={setCurrent}
            options={policies.map((p) => [p.value, p.label])}
          />
          <div className="co-policy" dangerouslySetInnerHTML={{ __html: policy.html }} />
        </div>
      </div>
    </div>
  );
}
