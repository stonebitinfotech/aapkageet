import { Field } from './ui';
import { slugify } from '../lib/format';

const SITE = 'aapkageet.in';
const Counter = ({ value, max }) => <span className={`ad-counter faint${(value || '').length > max ? ' over' : ''}`}>{(value || '').length}/{max}</span>;

/* URL slug with the page address shown in front */
export function SlugField({ value, onChange, prefix, error }) {
  return (
    <Field label="URL slug" error={error} hint="Changing it keeps the old address working (it redirects).">
      {(id) => (
        <div className="ad-prefix">
          <span title={`${SITE}${prefix}`}>{SITE}{prefix}</span>
          <input id={id} className={`ad-input${error ? ' has-error' : ''}`} value={value || ''} onChange={(e) => onChange(e.target.value)} onBlur={(e) => onChange(slugify(e.target.value))} />
        </div>
      )}
    </Field>
  );
}

/* Meta title + description with a Google-style preview */
export function SeoFields({ title, description, onChange, fallbackTitle, fallbackDescription, url }) {
  return (
    <div className="ad-form">
      <Field label="Meta title" counter={<Counter value={title} max={60} />} hint="Shown in Google and on the browser tab. Leave empty to use the name.">
        {(id) => <input id={id} className="ad-input" value={title || ''} onChange={(e) => onChange({ metaTitle: e.target.value })} placeholder={fallbackTitle} />}
      </Field>
      <Field label="Meta description" counter={<Counter value={description} max={160} />} hint="One or two sentences that make people click.">
        {(id) => <textarea id={id} className="ad-input" rows={3} value={description || ''} onChange={(e) => onChange({ metaDescription: e.target.value })} placeholder={fallbackDescription} />}
      </Field>
      <div className="ad-serp" aria-label="Google preview">
        <div className="ad-serp-url">{SITE}{url}</div>
        <div className="ad-serp-title">{title || fallbackTitle || 'Page title'}</div>
        <div className="ad-serp-desc">{(description || fallbackDescription || 'Add a meta description to control this text.').slice(0, 165)}</div>
      </div>
    </div>
  );
}
