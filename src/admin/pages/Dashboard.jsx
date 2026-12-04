import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, query } from '../lib/api';
import { rupees, timeAgo, titleCase, sourceName, isPaidAd } from '../lib/format';
import { Badge, Card, Empty, PageHeader } from '../components/ui';

/* Chart colours (checked with the dataviz palette validator): this period = brand wine, previous period = muted grey, dashed. */
const NOW = '#b0345f';
const PREV = '#9a8a92';

const RANGES = [['today', 'Today'], ['yesterday', 'Yesterday'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last 12 months'], ['custom', 'Custom dates']];
const METRICS = {
  revenue: { label: 'Total sales', format: rupees, axis: (v) => compactRupees(v), floor: 100000 },
  orders: { label: 'Orders', format: (v) => v.toLocaleString('en-IN'), axis: (v) => v.toLocaleString('en-IN'), floor: 5 },
  sessions: { label: 'Sessions', format: (v) => v.toLocaleString('en-IN'), axis: (v) => compact(v), floor: 10 },
};

const compact = (n) => (n >= 100000 ? `${+(n / 100000).toFixed(2)}L` : n >= 1000 ? `${+(n / 1000).toFixed(2)}K` : String(+n.toFixed(2)));
const compactRupees = (paise) => `₹${compact(Math.round(paise / 100))}`;
const percent = (v) => `${v.toLocaleString('en-IN', { maximumFractionDigits: v < 10 ? 2 : 1 })}%`;
const ymd = (d) => new Date(d.getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
/* Y axis: about 4 round steps (1, 2 or 5 × 10ⁿ, never below 1) up to just above the highest value. */
const axisTicks = (max, floor) => {
  const m = Math.max(floor, max);
  const raw = m / 4;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = Math.max(1, [1, 2, 5, 10].map((f) => f * p).find((s) => s >= raw));
  const top = Math.ceil(m / step) * step;
  return { top, ticks: [...Array(Math.round(top / step) + 1)].map((_, i) => i * step) };
};
const dayLabel = (s) => new Date(`${s}T12:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const periodLabel = (from, to) => (from === to ? dayLabel(from) : `${dayLabel(from)} – ${dayLabel(to)}`);

/* "▲ 12%" vs the previous period; arrow + sign so the direction never depends on colour alone. */
function Delta({ now, before }) {
  if (!before) return <small className="faint">{now ? 'no data before' : '—'}</small>;
  const change = ((now - before) / before) * 100;
  if (Math.abs(change) < 0.5) return <small className="ad-delta">→ 0%</small>;
  const up = change > 0;
  return <small className={`ad-delta ${up ? 'up' : 'down'}`}>{up ? '▲' : '▼'} {Math.abs(change).toFixed(0)}%</small>;
}

function Kpi({ label, value, now, before, hero, children }) {
  return (
    <div className={`ad-card ad-kpi${hero ? ' hero' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {children || <Delta now={now} before={before} />}
    </div>
  );
}

/* Visitors on the site right now: asks the server every 15 s. */
function LiveVisitors() {
  const [live, setLive] = useState(null);
  useEffect(() => {
    let on = true;
    const load = () => api('/dashboard/live').then((x) => on && setLive(x)).catch(() => {});
    load();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 15000);
    return () => { on = false; clearInterval(timer); };
  }, []);
  const top = live?.pages?.[0];
  return (
    <Kpi label={<><i className="ad-live-dot" aria-hidden="true" /> Live visitors</>} value={live ? live.visitors : '…'}>
      <small className="faint" title={live?.pages?.map((p) => `${p.path}: ${p.visitors}`).join('\n')}>
        {top ? `${top.visitors} on ${top.path}` : 'last 3 minutes'}
      </small>
    </Kpi>
  );
}

/* Shopify-style line chart: this period (solid, light wash) vs the previous period (dashed grey), crosshair tooltip, table view. */
function TrendChart({ d }) {
  const [metric, setMetric] = useState('revenue');
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
  const svg = useRef(null);
  const m = METRICS[metric];
  const pts = d.series;
  const n = pts.length;
  const W = 720, H = 250, L = 56, R = 14, T = 12, B = 26;
  const { top, ticks } = axisTicks(Math.max(0, ...pts.flatMap((p) => [p[metric], p.previous[metric]])), m.floor);
  const x = (i) => L + (n === 1 ? 0.5 : i / (n - 1)) * (W - L - R);
  const y = (v) => H - B - ((H - B - T) * v) / top;
  const line = (get) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(get(p)).toFixed(1)}`).join('');
  const now = line((p) => p[metric]);
  const area = `${now}L${x(n - 1).toFixed(1)},${H - B}L${x(0).toFixed(1)},${H - B}Z`;
  const every = Math.max(1, Math.ceil(n / 7));
  const prevFrom = useMemo(() => ymd(new Date(new Date(`${d.from}T00:00:00+05:30`).getTime() - d.days * 86400000)), [d.from, d.days]);
  const prevTo = useMemo(() => ymd(new Date(new Date(`${d.to}T00:00:00+05:30`).getTime() - d.days * 86400000)), [d.to, d.days]);
  const total = (key) => pts.reduce((s, p) => s + p[key], 0);

  function pick(event) {
    const box = svg.current.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * W;
    setHover(Math.max(0, Math.min(n - 1, Math.round(n === 1 ? 0 : ((px - L) / (W - L - R)) * (n - 1)))));
  }
  function keys(event) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setHover((h) => Math.max(0, Math.min(n - 1, (h ?? (event.key === 'ArrowRight' ? -1 : n)) + (event.key === 'ArrowRight' ? 1 : -1))));
    }
  }
  const h = hover != null ? pts[hover] : null;

  return (
    <Card title={null} pad={false}>
      <div className="ad-trend-head">
        <div className="ad-seg" role="tablist" aria-label="Chart measure">
          {Object.entries(METRICS).map(([k, v]) => (
            <button key={k} type="button" role="tab" aria-selected={metric === k} className={metric === k ? 'on' : ''} onClick={() => { setMetric(k); setHover(null); }}>
              <span>{v.label}</span><b>{v.format(total(k))}</b>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTable((t) => !t)}>{table ? 'Show chart' : 'Table view'}</button>
      </div>
      <div className="ad-legend">
        <span><i style={{ borderTop: `2px solid ${NOW}` }} />{periodLabel(d.from, d.to)}</span>
        <span><i style={{ borderTop: `2px dashed ${PREV}` }} />{periodLabel(prevFrom, prevTo)}</span>
      </div>
      {table ? (
        <div className="ad-table-wrap" style={{ maxHeight: 290 }}>
          <table className="ad-table">
            <thead><tr><th>{d.hourly ? 'Hour' : 'Day'}</th><th className="num">{m.label}</th><th className="num">Previous period</th></tr></thead>
            <tbody>{pts.map((p) => <tr key={p.key}><td>{p.label}</td><td className="num">{m.format(p[metric])}</td><td className="num">{m.format(p.previous[metric])}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="ad-chart ad-trend-chart">
          <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} aria-label={`${m.label} per ${d.hourly ? 'hour' : 'day'}, ${periodLabel(d.from, d.to)}, compared with the previous period. Use the arrow keys for each value, or Table view.`}
            onPointerMove={pick} onPointerLeave={() => setHover(null)} onKeyDown={keys} onBlur={() => setHover(null)}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#eee3e8" strokeWidth="1" />
                <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#9a8a92" className="num">{m.axis(t)}</text>
              </g>
            ))}
            {pts.map((p, i) => (i % every === 0 || i === n - 1) && (n - 1 - i >= every / 2 || i === n - 1)
              ? <text key={p.key} x={x(i)} y={H - 6} textAnchor={i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle'} fontSize="11" fill="#9a8a92">{p.label}</text> : null)}
            <path d={line((p) => p.previous[metric])} fill="none" stroke={PREV} strokeWidth="2" strokeDasharray="5 4" strokeLinejoin="round" strokeLinecap="round" />
            <path d={area} fill={NOW} opacity="0.1" />
            <path d={now} fill="none" stroke={NOW} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {h && (
              <g pointerEvents="none">
                <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#cdbcc5" strokeWidth="1" />
                <circle cx={x(hover)} cy={y(h.previous[metric])} r="4" fill={PREV} stroke="#fff" strokeWidth="2" />
                <circle cx={x(hover)} cy={y(h[metric])} r="4.5" fill={NOW} stroke="#fff" strokeWidth="2" />
              </g>
            )}
          </svg>
          {h && (
            <div className="ad-tip ad-tip-rows" style={{ left: `clamp(90px, calc(20px + (100% - 40px) * ${x(hover) / W}), calc(100% - 90px))`, top: 64 }}>
              <div><i style={{ borderTop: `2px solid ${NOW}` }} /><b>{m.format(h[metric])}</b> <span>{h.label}</span></div>
              <div><i style={{ borderTop: `2px dashed ${PREV}` }} /><b>{m.format(h.previous[metric])}</b> <span>{h.previous.label}{d.hourly ? ', day before' : ''}</span></div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

/* Sessions → song form → payment window → paid: where visitors drop off. */
function Funnel({ t }) {
  const steps = [['Sessions', t.sessions], ['Opened the song form', t.reachedForm], ['Reached payment', t.startedPayment], ['Paid order', t.converted]];
  const base = t.sessions || 1;
  return (
    <div className="ad-card-pad ad-funnel">
      {steps.map(([label, value], i) => (
        <div key={label}>
          <div className="row"><span>{label}</span><span><b className="num">{value.toLocaleString('en-IN')}</b> <span className="faint">{i ? percent((value / base) * 100) : ''}</span></span></div>
          <div className="track"><div className="fill" style={{ width: `${Math.max(value ? 1.5 : 0, (value / base) * 100)}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

function Sources({ rows }) {
  if (!rows.length) return <Empty title="No sessions in this period" />;
  return (
    <ul className="ad-list">
      {rows.map((r) => (
        <li key={`${r.source}-${r.medium}`}>
          <span className="who"><b>{r.source === 'direct' ? 'Direct' : sourceName(r.source)}{r.medium === 'paid' ? ' · Ad' : ''}</b><span>{r.converted} paid order{r.converted === 1 ? '' : 's'} · {percent(r.sessions ? (r.converted / r.sessions) * 100 : 0)} converted</span></span>
          <b className="num">{r.sessions.toLocaleString('en-IN')}</b>
        </li>
      ))}
    </ul>
  );
}

/* Date range for the whole page: presets first, custom dates behind the last option. */
function RangePicker({ value, onChange }) {
  const today = ymd(new Date());
  const [from, setFrom] = useState(value.from || today);
  const [to, setTo] = useState(value.to || today);
  return (
    <div className="ad-range">
      <select className="ad-input" value={value.range} aria-label="Date range"
        onChange={(e) => onChange(e.target.value === 'custom' ? { range: 'custom', from, to } : { range: e.target.value })}>
        {RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      {value.range === 'custom' && (
        <>
          <input className="ad-input" type="date" value={from} max={today} aria-label="From" onChange={(e) => setFrom(e.target.value)} />
          <input className="ad-input" type="date" value={to} max={today} min={from} aria-label="To" onChange={(e) => setTo(e.target.value)} />
          <button type="button" className="btn btn-primary" disabled={!from || !to} onClick={() => onChange({ range: 'custom', from, to })}>Apply</button>
        </>
      )}
    </div>
  );
}

/* Paid orders per ad (from the ad links' URL parameters, see Settings → Ads tracking). */
function SalesByAd({ rows }) {
  if (!rows.length) return <Empty title="No sales in this period" />;
  const total = rows.reduce((s, r) => s + r.revenue, 0) || 1;
  return (
    <div className="ad-table-wrap">
      <table className="ad-table">
        <thead><tr><th>Ad</th><th>Campaign › Ad set</th><th className="num">Orders</th><th className="num">Revenue</th></tr></thead>
        <tbody>
          {rows.map((r, n) => {
            const tagged = r.source || r.campaign || r.ad;
            return (
              <tr key={n}>
                <td>
                  {tagged ? <>{isPaidAd({ medium: r.medium, adId: r.adId }) && <span className="ad-tag">Ad</span>} <b>{r.ad || sourceName(r.source)}</b>
                    <div className="faint">{sourceName(r.source)}{r.adId ? ` · id ${r.adId}` : ''}</div></>
                    : <span className="muted">Direct / not tagged</span>}
                </td>
                <td>{[r.campaign, r.adset].filter(Boolean).join(' › ') || <span className="faint">—</span>}</td>
                <td className="num">{r.orders}</td>
                <td className="num"><b>{rupees(r.revenue)}</b><div className="faint">{Math.round((r.revenue / total) * 100)}%</div></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  const [range, setRange] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ad-dash-range')) || { range: 'today' }; } catch { return { range: 'today' }; }
  });
  const [d, setD] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let on = true;
    setLoading(true);
    localStorage.setItem('ad-dash-range', JSON.stringify(range));
    api(`/dashboard${query(range)}`)
      .then((x) => { if (on) { setD(x); setError(''); } })
      .catch((e) => on && setError(e.message))
      .finally(() => on && setLoading(false));
    return () => { on = false; };
  }, [range]);

  const c = d?.current;
  const p = d?.previous;
  const vs = d ? (d.range === 'today' ? 'vs yesterday' : d.range === 'yesterday' ? 'vs day before' : 'vs previous period') : '';
  const lateStart = d?.tracksSince && new Date(d.tracksSince) > new Date(`${d.from}T00:00:00+05:30`);

  return (
    <>
      <PageHeader title="Dashboard" description={d ? `${periodLabel(d.from, d.to)} · changes ${vs}` : 'How the store is doing.'}>
        <RangePicker value={range} onChange={setRange} />
      </PageHeader>
      {error && <p className="ad-error" style={{ marginTop: 0 }}>{error}</p>}

      <div style={{ opacity: loading && d ? 0.55 : 1, transition: 'opacity .15s' }}>
        <div className="ad-kpis ad-kpis-6">
          <LiveVisitors />
          <Kpi label="Total sales" hero value={c ? rupees(c.revenue) : '…'} now={c?.revenue} before={p?.revenue} />
          <Kpi label="Orders" value={c ? c.orders.toLocaleString('en-IN') : '…'} now={c?.orders} before={p?.orders} />
          <Kpi label="Sessions" value={c ? c.sessions.toLocaleString('en-IN') : '…'} now={c?.sessions} before={p?.sessions} />
          <Kpi label="Conversion rate" value={c ? percent(c.conversionRate) : '…'} now={c?.conversionRate} before={p?.conversionRate} />
          <Kpi label="Average order value" value={c ? rupees(c.averageOrder) : '…'} now={c?.averageOrder} before={p?.averageOrder} />
        </div>
        {lateStart && (
          <p className="faint" style={{ margin: '-6px 0 14px' }}>
            Visitor tracking started on {dayLabel(ymd(new Date(d.tracksSince)))}: sessions, conversion rate and the funnel count only from then. Sales and orders are complete.
          </p>
        )}

        <div className="ad-grid ad-grid-2">
          <div className="ad-stack">
            {d ? <TrendChart d={d} /> : <div className="ad-card ad-card-pad"><div className="ad-skel" style={{ height: 280 }} /></div>}
            <Card title="Sales by ad" actions={<Link to="/admin/settings?tab=tracking">Set up →</Link>} pad={false}>
              {d ? <SalesByAd rows={d.byAd || []} /> : <div className="ad-card-pad"><div className="ad-skel" style={{ height: 120 }} /></div>}
            </Card>
            <Card title="Latest orders" actions={<Link to="/admin/orders">All orders →</Link>} pad={false}>
              {d?.recentOrders.length ? (
                <ul className="ad-list">{d.recentOrders.map((o) => (
                  <li key={o._id}><Link className="who" to={`/admin/orders/${o._id}`}><b>{o.number}</b><span>{o.email} · {timeAgo(o.createdAt)}</span></Link>
                    <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><b className="num">{rupees(o.total)}</b><Badge status={o.status} /></span></li>
                ))}</ul>
              ) : <Empty title="No orders yet">Orders appear here once customers pay.</Empty>}
            </Card>
          </div>
          <div className="ad-stack">
            <Card title="Conversion funnel" pad={false}>{c ? <Funnel t={c} /> : <div className="ad-card-pad"><div className="ad-skel" style={{ height: 160 }} /></div>}</Card>
            <Card title="Sessions by source" pad={false}>{d ? <Sources rows={d.sources} /> : <div className="ad-card-pad"><div className="ad-skel" style={{ height: 120 }} /></div>}</Card>
            <Card title="Top products" pad={false}>
              {d?.topProducts.length ? <ul className="ad-list">{d.topProducts.map((x) => <li key={x._id}><span className="who"><b>{x._id}</b><span>{x.quantity} sold</span></span><b className="num">{rupees(x.revenue)}</b></li>)}</ul>
                : <Empty title="No sales in this period" />}
            </Card>
            <Card title="Orders by status (all time)" pad={false}>
              <ul className="ad-list">
                {['paid', 'processing', 'delivered', 'pending', 'failed', 'cancelled', 'refunded'].map((s) => (
                  <li key={s}><Link to={`/admin/orders?status=${s}`}><Badge status={s} /></Link><b className="num">{d?.ordersByStatus[s] || 0}</b></li>
                ))}
              </ul>
            </Card>
            <Card title="Latest enquiries" actions={<Link to="/admin/enquiries">All →</Link>} pad={false}>
              {d?.recentEnquiries.length ? <ul className="ad-list">{d.recentEnquiries.map((e) => (
                <li key={e._id}><Link className="who" to={`/admin/enquiries/${e._id}`}><b>{e.name || e.email}</b><span>{e.message}</span></Link><Badge status={e.status} /></li>
              ))}</ul> : <Empty title="No enquiries yet" />}
            </Card>
            <Card title="Recent activity" pad={false}>
              {d?.recentActivity.length ? <ul className="ad-list">{d.recentActivity.map((a) => (
                <li key={a._id}><span className="who"><b>{titleCase(a.action)} {a.entity}</b><span>{a.label} · {a.user}</span></span><span className="faint">{timeAgo(a.createdAt)}</span></li>
              ))}</ul> : <Empty title="No activity yet" />}
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
