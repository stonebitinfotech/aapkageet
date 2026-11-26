import { useId } from 'react';

/* Text input with the checkout's floating label ("Email", "City", …) and inline error. */
export function TextField({ label, value, onChange, error, type = 'text', autoComplete, icon, className = '', ...rest }) {
  const id = useId();
  return (
    <div className={`co-field ${className}`}>
      <div className={`co-control${value ? ' is-filled' : ''}${error ? ' has-error' : ''}`}>
        <input
          id={id}
          className="co-input"
          type={type}
          value={value}
          placeholder={label}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.value)}
          {...rest}
        />
        <label htmlFor={id} className="co-label">{label}</label>
        {icon && <span className="co-icon">{icon}</span>}
      </div>
      {error && <p id={`${id}-error`} className="co-error">{error}</p>}
    </div>
  );
}

/* Select with the label always shown above the value ("Country/Region", "State"). */
export function SelectField({ label, value, onChange, options, autoComplete, className = '' }) {
  const id = useId();
  return (
    <div className={`co-field ${className}`}>
      <div className="co-control is-filled is-select">
        <select id={id} className="co-input" value={value} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)}>
          {options.map(([code, name]) => (
            <option key={code} value={code}>{name}</option>
          ))}
        </select>
        <label htmlFor={id} className="co-label">{label}</label>
        <span className="co-icon co-chevron" aria-hidden="true">
          <svg viewBox="0 0 14 14" width="14" height="14"><path d="M11.9 5.6 7 10.5 2.1 5.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </div>
    </div>
  );
}
