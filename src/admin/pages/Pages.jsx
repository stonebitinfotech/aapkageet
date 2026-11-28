import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { ImageField, MediaField } from '../components/Media';
import { SeoFields } from '../components/SeoFields';
import { Badge, Card, Empty, Field, Input, PageHeader, Tabs, useUi } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../auth';
import { date, timeAgo, rupees, toPaise, toRupeeInput } from '../lib/format';

const TYPE_LABEL = { home: 'Home', page: 'Information pages', product: 'Product pages', collection: 'Collections', search: 'Search', cart: 'Cart', system: 'System' };

export function PagesList() {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { api('/pages').then((d) => setItems(d.items)); }, []);
  const groups = useMemo(() => {
    const out = {};
    for (const p of items || []) if (`${p.title} ${p.path}`.toLowerCase().includes(q.toLowerCase())) (out[p.type] ||= []).push(p);
    return out;
  }, [items, q]);

  return (
    <>
      <PageHeader title="Pages" description="Change the text, images and links of every page — section by section." />
      <div className="ad-card" style={{ marginBottom: 18 }}>
        <div className="ad-toolbar"><div className="ad-search"><Icon name="search" /><input className="ad-input" type="search" placeholder="Find a page…" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      </div>
      {!items && <div className="ad-skel" style={{ height: 200 }} />}
      <div className="ad-stack">
        {Object.entries(TYPE_LABEL).filter(([t]) => groups[t]).map(([type, label]) => (
          <Card key={type} title={label} pad={false}>
            <table className="ad-table">
              <tbody>
                {groups[type].map((p) => (
                  <tr key={p.pageId}>
                    <td><Link className="main-link" to={`/admin/pages/${p.pageId}`}>{p.title}</Link><div className="faint">{p.path}</div></td>
                    <td className="faint">{p.sectionCount} sections</td>
                    <td className="faint">Updated {date(p.updatedAt)}</td>
                    <td className="actions">
                      <a className="btn btn-ghost btn-icon btn-sm" href={p.path} target="_blank" rel="noreferrer" title="View page"><Icon name="external" size={16} /></a>
                      <Link className="btn btn-ghost btn-sm" to={`/admin/pages/${p.pageId}`}><Icon name="edit" size={16} /> Edit</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        ))}
        {items && !Object.keys(groups).length && <Empty title="No pages found" />}
      </div>
    </>
  );
}

/* ---------- one section ---------- */
function FieldInput({ field, value, onChange }) {
  const label = <>{field.label} <span className="faint">· {field.context}</span></>;
  if (field.type === 'image') return <ImageField label={label} value={value} onChange={onChange} />;
  if (field.type === 'video' || field.type === 'audio') return <MediaField kind={field.type} label={label} value={value} onChange={onChange} />;
  return (
    <Field label={label}>
      {(id) => (field.type === 'textarea'
        ? <textarea id={id} className="ad-input" rows={4} value={value} onChange={(e) => onChange(e.target.value)} />
        : <input id={id} className="ad-input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={field.type === 'link' ? '/page or https://…' : ''} />)}
    </Field>
  );
}

function CodeEditor({ pageId, sectionKey, onSaved }) {
  const { toast, confirm } = useUi();
  const [code, setCode] = useState(null);
  const [tab, setTab] = useState('markup');
  const [saving, setSaving] = useState(false);
  useEffect(() => { api(`/pages/${pageId}/sections/${encodeURIComponent(sectionKey)}/code`).then(setCode); }, [pageId, sectionKey]);
  if (!code) return <div className="ad-skel" style={{ height: 200 }} />;

  const tabs = [['markup', 'HTML'], ...code.styles.map((s, i) => [`css${i}`, `CSS ${s.file}`]), ...code.scripts.map((s, i) => [`js${i}`, `JS ${s.file}`])];
  const value = tab === 'markup' ? code.markup : tab.startsWith('css') ? code.styles[+tab.slice(3)].css : code.scripts[+tab.slice(2)].js;
  const change = (v) => setCode((c) => {
    if (tab === 'markup') return { ...c, markup: v };
    if (tab.startsWith('css')) return { ...c, styles: c.styles.map((s, i) => (i === +tab.slice(3) ? { ...s, css: v } : s)) };
    return { ...c, scripts: c.scripts.map((s, i) => (i === +tab.slice(2) ? { ...s, js: v } : s)) };
  });
  async function save() {
    if (!(await confirm({ title: 'Save code changes?', message: 'Code changes go live immediately. A mistake can break this section — use "Reset to original" to undo text changes.', confirmText: 'Save code', danger: false }))) return;
    setSaving(true);
    try { onSaved(await api(`/pages/${pageId}/sections/${encodeURIComponent(sectionKey)}/code`, { method: 'PUT', body: code })); toast('Code saved'); }
    catch (e) { toast(e.message, 'error'); } finally { setSaving(false); }
  }
  return (
    <div className="ad-form">
      <p className="faint" style={{ margin: 0 }}>Placeholders like <code>&lt;!-- @style 01.css --&gt;</code> mark where styles and scripts are inserted — keep them.</p>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      <textarea className="ad-input ad-code" value={value} onChange={(e) => change(e.target.value)} spellCheck={false} aria-label="Code" />
      <div><button type="button" className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save code'}</button></div>
    </div>
  );
}

function SectionPanel({ pageId, section: initial, index, isAdmin, title, query = '' }) {
  const { toast, confirm } = useUi();
  const [section, setSection] = useState(initial);
  const [values, setValues] = useState({});
  const [mode, setMode] = useState('fields');
  const [saving, setSaving] = useState(false);
  const base = `/pages/${pageId}/sections/${encodeURIComponent(section.key)}`;
  const changed = Object.keys(values).length;
  const q = query.trim().toLowerCase();
  const shown = q ? section.fields.filter((f) => `${values[f.id] ?? f.value} ${f.label} ${f.context}`.toLowerCase().includes(q)) : section.fields;
  if (q && !shown.length && !`${title || ''} ${section.name}`.toLowerCase().includes(q)) return null;

  async function run(path, body, method = 'PUT', message = 'Section saved') {
    setSaving(true);
    try {
      const next = await api(`${base}${path}`, { method, body });
      setSection((s) => ({ ...s, ...next }));
      setValues({});
      toast(message);
    } catch (e) { toast(e.message, 'error'); } finally { setSaving(false); }
  }
  const reset = async () => {
    if (await confirm({ title: 'Reset this section?', message: 'All text, image and link changes in this section go back to the original.', confirmText: 'Reset' })) run('/reset', undefined, 'POST', 'Section reset');
  };

  return (
    <details className="ad-sec" open={q ? true : undefined}>
      <summary>
        <span className="n">{index + 1}</span>
        <b>{title || section.name}</b>
        {section.shared && <Badge status="info">On every page</Badge>}
        {section.changed && <Badge status="new">Edited</Badge>}
        {!section.visible && <Badge status="false">Hidden</Badge>}
        <span className="faint" style={{ marginLeft: 'auto' }}>{q ? `${shown.length} of ` : ''}{section.fields.length} fields{section.updatedAt ? ` · ${timeAgo(section.updatedAt)}` : ''}</span>
      </summary>
      <div className="ad-sec-body">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          {isAdmin && <Tabs tabs={[['fields', 'Content'], ['code', 'Code (advanced)']]} value={mode} onChange={setMode} />}
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => run('/visible', { visible: !section.visible }, 'PUT', section.visible ? 'Section hidden' : 'Section shown')}>
              <Icon name={section.visible ? 'eyeOff' : 'eye'} /> {section.visible ? 'Hide section' : 'Show section'}
            </button>
            {section.changed && <button type="button" className="btn btn-ghost btn-sm" onClick={reset}><Icon name="undo" /> Reset to original</button>}
          </span>
        </div>
        {mode === 'code' ? (
          <CodeEditor pageId={pageId} sectionKey={section.key} onSaved={(next) => setSection((s) => ({ ...s, ...next }))} />
        ) : section.fields.length ? (
          <>
            <div className="ad-fields">
              {shown.map((f) => <FieldInput key={f.id} field={f} value={values[f.id] ?? f.value} onChange={(v) => setValues((x) => ({ ...x, [f.id]: v }))} />)}
            </div>
            <div className="ad-form-foot">
              {changed > 0 && <button type="button" className="btn btn-ghost" onClick={() => setValues({})}>Discard</button>}
              <button type="button" className="btn btn-primary" disabled={!changed || saving} onClick={() => run('/fields', { fields: values })}>
                {saving ? 'Saving…' : changed ? `Save ${changed} change${changed > 1 ? 's' : ''}` : 'No changes'}
              </button>
            </div>
          </>
        ) : <p className="muted" style={{ margin: 0 }}>This section has no plain text or images (its content is built by its script){isAdmin ? ' — use the Code tab.' : '.'}</p>}
      </div>
    </details>
  );
}

/* ---------- price (product shown on this page) ---------- */
function PriceCard({ pageId }) {
  const { toast } = useUi();
  const [product, setProduct] = useState(undefined);
  const [form, setForm] = useState({ price: '', compareAtPrice: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    api('/products?limit=100').then((d) => {
      const p = d.items.find((x) => x.pageId === pageId) || null;
      setProduct(p);
      if (p) setForm({ price: toRupeeInput(p.price), compareAtPrice: toRupeeInput(p.compareAtPrice) });
    });
  }, [pageId]);
  if (product === undefined) return <div className="ad-skel" style={{ height: 160 }} />;
  if (!product) return null;

  const price = toPaise(form.price);
  const compare = toPaise(form.compareAtPrice);
  const percent = price && compare > price ? Math.round((1 - price / compare) * 100) : null;
  const dirty = price !== product.price || (compare ?? null) !== (product.compareAtPrice ?? null);

  async function save() {
    if (!price || price < 100) return setError('Enter a price of at least ₹1');
    if (compare && compare <= price) return setError('The old price must be higher than the price (or leave it empty)');
    setError('');
    setSaving(true);
    try {
      const next = await api(`/products/${product._id}`, { method: 'PUT', body: { price, compareAtPrice: compare || null } });
      setProduct(next);
      toast('Price saved — the page, order form and payment now use it');
    } catch (e) { toast(e.message, 'error'); } finally { setSaving(false); }
  }

  return (
    <Card title="Price">
      <div className="ad-form">
        <p className="faint" style={{ margin: 0 }}>Every price on the page, the order form and the amount charged use these. The "Save …%" badges are worked out for you.</p>
        <div className="ad-row">
          <Input label="Price (₹)" type="number" min="1" step="1" value={form.price} onChange={(v) => setForm((x) => ({ ...x, price: v }))} required />
          <Input label="Old price (₹)" type="number" min="0" step="1" value={form.compareAtPrice} onChange={(v) => setForm((x) => ({ ...x, compareAtPrice: v }))} hint="Shown crossed out. Leave empty for none." />
        </div>
        <div className="faint">
          Customers see: <b style={{ color: 'inherit' }}>{price ? rupees(price) : '—'}</b>
          {percent != null && <> · <s>{rupees(compare)}</s> · Save {percent}%</>}
        </div>
        {error && <div className="badge badge-bad" role="alert" style={{ borderRadius: 10, padding: '8px 12px' }}>{error}</div>}
        <div><button type="button" className="btn btn-primary" onClick={save} disabled={!dirty || saving}>{saving ? 'Saving…' : 'Save price'}</button></div>
      </div>
    </Card>
  );
}

/*
 * One page's editor. Used for every page (Pages → Edit) and, with `home`, as the Home page tab:
 * friendly section names, the price card, and technical sections moved to the end.
 */
export function PageEditor({ pageId: fixedId, home = null }) {
  const params = useParams();
  const pageId = fixedId || params.pageId;
  const { isAdmin } = useAuth();
  const { toast } = useUi();
  const [page, setPage] = useState(null);
  const [seo, setSeo] = useState({});
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  useEffect(() => { api(`/pages/${pageId}`).then((p) => { setPage(p); setSeo({ metaTitle: p.metaTitle, metaDescription: p.metaDescription, ogImage: p.ogImage }); }); }, [pageId]);
  if (!page) return <div className="ad-skel" style={{ height: 400 }} />;

  async function saveSeo() {
    setSaving(true);
    try { await api(`/pages/${pageId}`, { method: 'PUT', body: seo }); toast('Page SEO saved'); } catch (e) { toast(e.message, 'error'); } finally { setSaving(false); }
  }

  const titleOf = (sct) => home?.names?.[sct.key];
  const technical = (sct) => home && !sct.fields.length;
  const ordered = home ? [...page.sections.filter((x) => !technical(x)), ...page.sections.filter(technical)] : page.sections;
  const firstTechnical = ordered.findIndex(technical);

  return (
    <>
      <PageHeader title={home?.title || page.title} description={home?.description || `${page.path} · ${page.sections.length} sections`}>
        {!home && <Link className="btn btn-ghost" to="/admin/pages">Back</Link>}
        <a className="btn btn-ghost" href={page.path} target="_blank" rel="noreferrer"><Icon name="external" /> View page</a>
      </PageHeader>
      <div className="ad-grid ad-grid-2">
        <div>
          <div className="ad-card" style={{ marginBottom: 14 }}>
            <div className="ad-toolbar">
              <div className="ad-search"><Icon name="search" /><input className="ad-input" type="search" placeholder="Find any text on this page… (e.g. 30 minutes, FAQ, Priya)" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Find text on this page" /></div>
            </div>
          </div>
          <p className="muted" style={{ marginTop: 0 }}>Open a section to change its words, images, videos and songs. Changes go live when you save the section.</p>
          {ordered.map((sct, i) => (
            <div key={sct.key}>
              {i === firstTechnical && !query && <p className="faint" style={{ margin: '22px 0 8px' }}>Technical sections (nothing to edit here, only code)</p>}
              <SectionPanel pageId={pageId} section={sct} index={i} isAdmin={isAdmin} title={titleOf(sct)} query={query} />
            </div>
          ))}
        </div>
        <div className="ad-stack">
          {home && <PriceCard pageId={pageId} />}
          <Card title="Search engine listing (SEO)">
            <div className="ad-form">
              <SeoFields title={seo.metaTitle} description={seo.metaDescription} onChange={(c) => setSeo((x) => ({ ...x, ...c }))} fallbackTitle={page.title} url={page.path} />
              <ImageField label="Share image (og:image)" value={seo.ogImage} onChange={(ogImage) => setSeo((x) => ({ ...x, ogImage }))} hint="Shown when the page is shared on WhatsApp, Facebook…" />
              <button type="button" className="btn btn-primary" onClick={saveSeo} disabled={saving}>{saving ? 'Saving…' : 'Save SEO'}</button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
