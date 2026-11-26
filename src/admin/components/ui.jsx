import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon';
import { tone, titleCase } from '../lib/format';

export function PageHeader({ title, description, children }) {
  return (
    <div className="ad-head">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="ad-head-actions">{children}</div>}
    </div>
  );
}

export function Card({ title, actions, children, pad = true, className = '' }) {
  return (
    <section className={`ad-card ${className}`}>
      {title && <div className="ad-card-head"><h2>{title}</h2>{actions}</div>}
      {pad ? <div className="ad-card-pad">{children}</div> : children}
    </section>
  );
}

export function Badge({ status, children }) {
  return <span className={`badge ${tone(status) ? `badge-${tone(status)}` : ''}`}>{children ?? titleCase(status)}</span>;
}

/* Label + control + hint/error. `children` is a function receiving the input id, or an element. */
export function Field({ label, hint, error, counter, children }) {
  const id = useId();
  return (
    <div className="ad-field">
      {label && (
        <div className="ad-label-row">
          <label htmlFor={id}>{label}</label>
          {counter}
        </div>
      )}
      {typeof children === 'function' ? children(id) : children}
      {error ? <span className="ad-error">{error}</span> : hint ? <span className="ad-hint">{hint}</span> : null}
    </div>
  );
}

export function Input({ label, hint, error, value, onChange, multiline, ...rest }) {
  const Tag = multiline ? 'textarea' : 'input';
  return (
    <Field label={label} hint={hint} error={error}>
      {(id) => (
        <Tag id={id} className={`ad-input${error ? ' has-error' : ''}`} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
      )}
    </Field>
  );
}

export function Select({ label, hint, error, value, onChange, options, ...rest }) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(id) => (
        <select id={id} className="ad-input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest}>
          {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{titleCase(o)}</option>))}
        </select>
      )}
    </Field>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  return (
    <div className="ad-field">
      <label className="ad-switch">
        <input type="checkbox" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} />
        <span>{label}</span>
      </label>
      {hint && <span className="ad-hint">{hint}</span>}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="ad-tabs" role="tablist">
      {tabs.map(([key, label]) => (
        <button key={key} type="button" role="tab" aria-selected={value === key} className={value === key ? 'on' : ''} onClick={() => onChange(key)}>{label}</button>
      ))}
    </div>
  );
}

export function Modal({ title, onClose, children, footer, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', key);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div className="ad-modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`ad-modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="ad-modal-head">
          <h2>{title}</h2>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close"><Icon name="close" size={18} /></button>
        </div>
        <div className="ad-modal-body">{children}</div>
        {footer && <div className="ad-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- confirm dialog + toasts (one provider) ---------- */
const UiContext = createContext(null);

export function UiProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);

  const toast = useCallback((message, type = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const confirm = useCallback((options) => new Promise((resolve) => setConfirmState({ ...options, resolve })), []);
  const close = (answer) => { confirmState?.resolve(answer); setConfirmState(null); };

  return (
    <UiContext.Provider value={{ toast, confirm }}>
      {children}
      {confirmState && (
        <Modal title={confirmState.title || 'Are you sure?'} onClose={() => close(false)} footer={(
          <>
            <button type="button" className="btn btn-ghost" onClick={() => close(false)}>Cancel</button>
            <button type="button" className={`btn ${confirmState.danger === false ? 'btn-primary' : 'btn-danger'}`} onClick={() => close(true)}>{confirmState.confirmText || 'Delete'}</button>
          </>
        )}>
          <p style={{ margin: 0 }}>{confirmState.message}</p>
        </Modal>
      )}
      <div className="ad-toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`ad-toast${t.type === 'error' ? ' err' : ''}`}>{t.message}</div>)}
      </div>
    </UiContext.Provider>
  );
}

export const useUi = () => useContext(UiContext);

export function Empty({ title = 'Nothing here yet', children }) {
  return <div className="ad-empty"><b>{title}</b>{children}</div>;
}
