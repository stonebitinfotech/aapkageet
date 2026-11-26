import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { ImageField } from '../components/Media';
import { SeoFields } from '../components/SeoFields';
import { Badge, Card, Empty, Field, PageHeader, Tabs, useUi } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../auth';
import { date, timeAgo } from '../lib/format';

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

function SectionPanel({ pageId, section: initial, index, isAdmin }) {
  const { toast, confirm } = useUi();
  const [section, setSection] = useState(initial);
  const [values, setValues] = useState({});
  const [mode, setMode] = useState('fields');
  const [saving, setSaving] = useState(false);
  const base = `/pages/${pageId}/sections/${encodeURIComponent(section.key)}`;
  const changed = Object.keys(values).length;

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
    <details className="ad-sec">
      <summary>
        <span className="n">{index + 1}</span>
        <b>{section.name}</b>
        {section.shared && <Badge status="info">On every page</Badge>}
        {section.changed && <Badge status="new">Edited</Badge>}
        {!section.visible && <Badge status="false">Hidden</Badge>}
        <span className="faint" style={{ marginLeft: 'auto' }}>{section.fields.length} fields{section.updatedAt ? ` · ${timeAgo(section.updatedAt)}` : ''}</span>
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
              {section.fields.map((f) => <FieldInput key={f.id} field={f} value={values[f.id] ?? f.value} onChange={(v) => setValues((x) => ({ ...x, [f.id]: v }))} />)}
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

export function PageEditor() {
  const { pageId } = useParams();
  const { isAdmin } = useAuth();
  const { toast } = useUi();
  const [page, setPage] = useState(null);
  const [seo, setSeo] = useState({});
  const [saving, setSaving] = useState(false);
  useEffect(() => { api(`/pages/${pageId}`).then((p) => { setPage(p); setSeo({ metaTitle: p.metaTitle, metaDescription: p.metaDescription, ogImage: p.ogImage }); }); }, [pageId]);
  if (!page) return <div className="ad-skel" style={{ height: 400 }} />;

  async function saveSeo() {
    setSaving(true);
    try { await api(`/pages/${pageId}`, { method: 'PUT', body: seo }); toast('Page SEO saved'); } catch (e) { toast(e.message, 'error'); } finally { setSaving(false); }
  }

  return (
    <>
      <PageHeader title={page.title} description={`${page.path} · ${page.sections.length} sections`}>
        <Link className="btn btn-ghost" to="/admin/pages">Back</Link>
        <a className="btn btn-ghost" href={page.path} target="_blank" rel="noreferrer"><Icon name="external" /> View page</a>
      </PageHeader>
      <div className="ad-grid ad-grid-2">
        <div>
          <p className="muted" style={{ marginTop: 0 }}>Open a section to change its words, images and links. Changes go live when you save the section.</p>
          {page.sections.map((s, i) => <SectionPanel key={s.key} pageId={pageId} section={s} index={i} isAdmin={isAdmin} />)}
        </div>
        <div className="ad-stack">
          <Card title="Search engine listing (SEO)">
            <div className="ad-form">
              <SeoFields title={seo.metaTitle} description={seo.metaDescription} onChange={(c) => setSeo((s) => ({ ...s, ...c }))} fallbackTitle={page.title} url={page.path} />
              <ImageField label="Share image (og:image)" value={seo.ogImage} onChange={(ogImage) => setSeo((s) => ({ ...s, ogImage }))} hint="Shown when the page is shared on WhatsApp, Facebook…" />
              <button type="button" className="btn btn-primary" onClick={saveSeo} disabled={saving}>{saving ? 'Saving…' : 'Save SEO'}</button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
