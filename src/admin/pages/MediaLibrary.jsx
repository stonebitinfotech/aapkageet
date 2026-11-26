import { useCallback, useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { MediaThumb, UploadZone } from '../components/Media';
import { Empty, PageHeader, useUi } from '../components/ui';
import { api, query } from '../lib/api';
import { bytes, date } from '../lib/format';

export default function MediaLibrary() {
  const { toast, confirm } = useUi();
  const [data, setData] = useState(null);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(new Set());

  const load = useCallback(() => api(`/media${query({ q, page, limit: 48, sort: 'createdAt', order: 'desc' })}`).then(setData), [q, page]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => setSelected(new Set()), [q, page]);

  const toggle = (id) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  async function removeSelected() {
    if (!(await confirm({ title: `Delete ${selected.size} file(s)?`, message: 'Pages that use these files will show broken images.' }))) return;
    await api('/media/bulk-delete', { method: 'POST', body: { ids: [...selected] } });
    toast('Deleted');
    setSelected(new Set());
    load();
  }
  const copy = (url) => navigator.clipboard?.writeText(url).then(() => toast('Link copied'));

  return (
    <>
      <PageHeader title="Media library" description="Images, videos and files used on the site." />
      <div className="ad-stack">
        <UploadZone onUploaded={load} />
        <section className="ad-card">
          <div className="ad-toolbar">
            <div className="ad-search"><Icon name="search" /><input className="ad-input" type="search" placeholder="Search files…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
            {selected.size > 0 && <button type="button" className="btn btn-danger btn-sm" onClick={removeSelected}><Icon name="trash" /> Delete {selected.size}</button>}
            {data && <span className="faint" style={{ marginLeft: 'auto' }}>{data.total} files</span>}
          </div>
          <div className="ad-card-pad">
            {data && !data.items.length && <Empty title="No files yet">Upload images above.</Empty>}
            <div className="ad-media">
              {data?.items.map((m) => (
                <div key={m._id} className={`ad-media-item${selected.has(m._id) ? ' on' : ''}`}>
                  <input type="checkbox" className="ad-check" checked={selected.has(m._id)} onChange={() => toggle(m._id)} aria-label={`Select ${m.originalName}`} />
                  <button type="button" className="ph" style={{ border: 0, width: '100%', padding: 0, cursor: 'pointer' }} onClick={() => copy(m.url)} title="Copy link"><MediaThumb item={m} /></button>
                  <span title={m.originalName}>{m.originalName}<br />{bytes(m.size)} · {date(m.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
          {data && data.pages > 1 && (
            <div className="ad-foot"><span>Page {data.page} of {data.pages}</span>
              <nav className="ad-pages"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</button><button type="button" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>›</button></nav>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
