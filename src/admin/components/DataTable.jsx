import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from './Icon';
import { Empty, useUi } from './ui';
import { api, query } from '../lib/api';

/*
 * Server-side table used by every list page.
 *   endpoint   "/products"
 *   columns    [{ key, label, sortable, render(row), className }]
 *   filters    [{ key, label, options: [[value, label], …] }]
 *   rowHref    row → link of the edit page
 *   itemName   "product" (used in confirm texts)
 * State (page, sort, search, filters) lives in the address bar, so links and Back keep it.
 */
export default function DataTable({ endpoint, columns, filters = [], rowHref, itemName = 'item', searchPlaceholder = 'Search…', defaultSort = 'createdAt', canDelete = true, rowActions, toolbar, reloadKey }) {
  const [params, setParams] = useSearchParams();
  const { toast, confirm } = useUi();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState(params.get('q') || '');

  const filterKeys = filters.map((f) => f.key).join(',');
  const state = useMemo(() => ({
    page: params.get('page') || '1',
    limit: params.get('limit') || '20',
    sort: params.get('sort') || defaultSort,
    order: params.get('order') || 'desc',
    q: params.get('q') || '',
    ...Object.fromEntries(filterKeys.split(',').filter(Boolean).map((k) => [k, params.get(k) || ''])),
  }), [params, defaultSort, filterKeys]);

  const set = useCallback((changes) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) (v === '' || v == null ? next.delete(k) : next.set(k, v));
    if (!('page' in changes)) next.delete('page');
    setParams(next, { replace: true });
  }, [params, setParams]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api(`${endpoint}${query(state)}`));
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [endpoint, state, toast]);

  useEffect(() => { load(); }, [load, reloadKey]);
  useEffect(() => setSelected(new Set()), [endpoint, state.page, state.q, reloadKey]);

  // search after typing stops
  useEffect(() => {
    if (search === state.q) return undefined;
    const t = setTimeout(() => set({ q: search }), 350);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  const items = data?.items || [];
  const allOnPage = items.length > 0 && items.every((i) => selected.has(i._id));
  const toggleAll = () => setSelected(allOnPage ? new Set() : new Set(items.map((i) => i._id)));
  const toggle = (id) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const sortBy = (key) => set({ sort: key, order: state.sort === key && state.order === 'asc' ? 'desc' : 'asc' });

  async function removeOne(row) {
    if (!(await confirm({ title: `Delete this ${itemName}?`, message: 'This cannot be undone.' }))) return;
    try {
      await api(`${endpoint}/${row._id}`, { method: 'DELETE' });
      toast(`${itemName[0].toUpperCase() + itemName.slice(1)} deleted`);
      load();
    } catch (e) { toast(e.message, 'error'); }
  }

  async function removeSelected() {
    const n = selected.size;
    if (!(await confirm({ title: `Delete ${n} ${itemName}${n > 1 ? 's' : ''}?`, message: 'This cannot be undone.' }))) return;
    try {
      const { deleted } = await api(`${endpoint}/bulk-delete`, { method: 'POST', body: { ids: [...selected] } });
      toast(`${deleted} deleted`);
      setSelected(new Set());
      load();
    } catch (e) { toast(e.message, 'error'); }
  }

  const page = data?.page || 1;
  const pages = data?.pages || 1;
  const pageNumbers = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

  return (
    <section className="ad-card">
      <div className="ad-toolbar">
        <div className="ad-search">
          <Icon name="search" />
          <input className="ad-input" type="search" placeholder={searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search" />
        </div>
        {filters.map((f) => (
          <select key={f.key} className="ad-input" value={state[f.key]} onChange={(e) => set({ [f.key]: e.target.value })} aria-label={f.label}>
            <option value="">{f.label}: all</option>
            {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ))}
        {toolbar}
        <button type="button" className="btn btn-ghost btn-icon" onClick={load} title="Refresh" aria-label="Refresh"><Icon name="refresh" size={18} /></button>
      </div>

      {canDelete && selected.size > 0 && (
        <div className="ad-bulk">
          <span>{selected.size} selected</span>
          <button type="button" className="btn btn-danger btn-sm" onClick={removeSelected}><Icon name="trash" /> Delete selected</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}>Clear</button>
        </div>
      )}

      <div className="ad-table-wrap">
        <table className="ad-table">
          <thead>
            <tr>
              {canDelete && <th className="w-check"><input type="checkbox" className="ad-check" checked={allOnPage} onChange={toggleAll} aria-label="Select all on this page" /></th>}
              {columns.map((c) => (
                <th key={c.key} className={state.sort === c.key ? 'sorted' : ''} aria-sort={state.sort === c.key ? (state.order === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {c.sortable ? (
                    <button type="button" onClick={() => sortBy(c.key)}>
                      {c.label}<span className="arrow">{state.sort === c.key ? (state.order === 'asc' ? '▲' : '▼') : '↕'}</span>
                    </button>
                  ) : c.label}
                </th>
              ))}
              <th className="actions"><span className="sr">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {loading && !data && [...Array(5)].map((_, i) => (
              <tr key={i}>{[...Array(columns.length + 2)].map((__, j) => <td key={j}><div className="ad-skel" /></td>)}</tr>
            ))}
            {items.map((row) => (
              <tr key={row._id} className={selected.has(row._id) ? 'selected' : ''}>
                {canDelete && <td className="w-check"><input type="checkbox" className="ad-check" checked={selected.has(row._id)} onChange={() => toggle(row._id)} aria-label="Select row" /></td>}
                {columns.map((c) => <td key={c.key} className={c.className}>{c.render ? c.render(row) : row[c.key]}</td>)}
                <td className="actions">
                  {rowActions?.(row)}
                  {rowHref && <Link className="btn btn-ghost btn-icon btn-sm" to={rowHref(row)} title="Open" aria-label="Open"><Icon name="edit" size={16} /></Link>}
                  {canDelete && <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => removeOne(row)} title="Delete" aria-label="Delete"><Icon name="trash" size={16} /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !items.length && <Empty title={state.q || filters.some((f) => state[f.key]) ? 'No results' : `No ${itemName}s yet`}>{state.q ? 'Try a different search.' : null}</Empty>}
      </div>

      {data && data.total > 0 && (
        <div className="ad-foot">
          <span>
            Showing {(page - 1) * data.limit + 1}–{Math.min(page * data.limit, data.total)} of {data.total}
            {' · '}
            <select className="ad-input" style={{ width: 'auto', minHeight: 30, padding: '2px 8px', display: 'inline-block' }} value={state.limit} onChange={(e) => set({ limit: e.target.value })} aria-label="Rows per page">
              {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} / page</option>)}
            </select>
          </span>
          <nav className="ad-pages" aria-label="Pages">
            <button type="button" disabled={page <= 1} onClick={() => set({ page: page - 1 })} aria-label="Previous page">‹</button>
            {pageNumbers.map((n, i) => (
              <span key={n} style={{ display: 'contents' }}>
                {i > 0 && n - pageNumbers[i - 1] > 1 && <span>…</span>}
                <button type="button" className={n === page ? 'on' : ''} onClick={() => set({ page: n })} aria-current={n === page ? 'page' : undefined}>{n}</button>
              </span>
            ))}
            <button type="button" disabled={page >= pages} onClick={() => set({ page: page + 1 })} aria-label="Next page">›</button>
          </nav>
        </div>
      )}
    </section>
  );
}
