import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { rupees, timeAgo, titleCase, sourceName, isPaidAd } from '../lib/format';
import { Badge, Card, Empty, PageHeader } from '../components/ui';

/* Daily revenue: one series → thin bars in the brand colour, recessive grid, hover tooltip, table view. */
function RevenueChart({ daily, days }) {
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
  const series = useMemo(() => {
    const map = new Map(daily.map((d) => [d._id, d]));
    return [...Array(days)].map((_, i) => {
      const d = new Date(Date.now() - (days - 1 - i) * 86400000);
      const key = new Date(d.getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
      return { key, label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), revenue: map.get(key)?.revenue || 0, orders: map.get(key)?.orders || 0 };
    });
  }, [daily, days]);
  // no sales yet → a ₹0–₹1,000 scale instead of ₹0.01 steps
  const max = Math.max(100000, ...series.map((s) => s.revenue));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const W = 720, H = 220, L = 52, B = 22, slot = (W - L) / series.length, bar = Math.max(2, Math.min(18, slot - 2));
  const y = (v) => H - B - ((H - B - 8) * v) / top;

  if (table) {
    return (
      <div className="ad-chart">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTable(false)}>Show chart</button>
        <div className="ad-table-wrap" style={{ maxHeight: 240, marginTop: 8 }}>
          <table className="ad-table"><thead><tr><th>Day</th><th>Orders</th><th>Revenue</th></tr></thead>
            <tbody>{series.filter((s) => s.orders).map((s) => <tr key={s.key}><td>{s.label}</td><td className="num">{s.orders}</td><td className="num">{rupees(s.revenue)}</td></tr>)}</tbody></table>
        </div>
      </div>
    );
  }
  return (
    <div className="ad-chart">
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button type="button" className="btn btn-ghost btn-sm" onClick={() => setTable(true)}>Table view</button></div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Revenue per day, last ${days} days`} onMouseLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={L} x2={W} y1={y(top * t)} y2={y(top * t)} stroke="#eee3e8" strokeWidth="1" />
            <text x={L - 8} y={y(top * t) + 4} textAnchor="end" fontSize="11" fill="#9a8a92">{rupees(top * t)}</text>
          </g>
        ))}
        {series.map((s, i) => {
          const x = L + i * slot + (slot - bar) / 2;
          const h = H - B - y(s.revenue);
          return (
            <g key={s.key} onMouseEnter={() => setHover({ ...s, x: x + bar / 2, y: y(s.revenue) })}>
              <rect x={L + i * slot} y={0} width={slot} height={H - B} fill="transparent" />
              {s.revenue > 0 && <path d={`M${x},${H - B} v${-Math.max(0, h - 4)} q0,-4 4,-4 h${bar - 8} q4,0 4,4 v${Math.max(0, h - 4)} z`} fill={hover?.key === s.key ? '#b0345f' : '#6b2438'} />}
            </g>
          );
        })}
        {series.map((s, i) => (i % Math.ceil(series.length / 6) === 0 ? <text key={s.key} x={L + i * slot + slot / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="#9a8a92">{s.label}</text> : null))}
      </svg>
      {hover && (
        <div className="ad-tip" style={{ left: `calc(20px + (100% - 40px) * ${hover.x / W})`, top: `${(hover.y / H) * 240 + 44}px` }}>
          <b>{hover.label}</b> · {rupees(hover.revenue)} · {hover.orders} order{hover.orders === 1 ? '' : 's'}
        </div>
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
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  useEffect(() => { api(`/dashboard?days=${days}`).then(setD).catch(() => {}); }, [days]);

  return (
    <>
      <PageHeader title="Dashboard" description="How the store is doing.">
        <select className="ad-input" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period">
          {[[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days'], [365, 'Last 12 months']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </PageHeader>

      <div className="ad-kpis">
        <div className="ad-card ad-kpi hero"><span>Revenue</span><strong className="num">{d ? rupees(d.revenue) : '…'}</strong><small>last {days} days</small></div>
        <div className="ad-card ad-kpi"><span>Paid orders</span><strong className="num">{d ? d.paidOrders : '…'}</strong><small>avg {d ? rupees(d.averageOrder) : '…'}</small></div>
        <div className="ad-card ad-kpi"><span>New enquiries</span><strong className="num">{d ? d.newEnquiries : '…'}</strong><small><Link to="/admin/enquiries?status=new">View enquiries →</Link></small></div>
        <div className="ad-card ad-kpi"><span>Live products</span><strong className="num">{d ? d.totals.products : '…'}</strong><small>{d ? `${d.totals.news} news articles` : ''}</small></div>
      </div>

      <div className="ad-grid ad-grid-2">
        <div className="ad-stack">
          <Card title="Revenue per day" pad={false}>{d ? <RevenueChart daily={d.daily} days={days} /> : <div className="ad-card-pad"><div className="ad-skel" style={{ height: 200 }} /></div>}</Card>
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
          <Card title="Orders by status" pad={false}>
            <ul className="ad-list">
              {['paid', 'processing', 'delivered', 'pending', 'failed', 'cancelled', 'refunded'].map((s) => (
                <li key={s}><Link to={`/admin/orders?status=${s}`}><Badge status={s} /></Link><b className="num">{d?.ordersByStatus[s] || 0}</b></li>
              ))}
            </ul>
          </Card>
          <Card title="Top products" pad={false}>
            {d?.topProducts.length ? <ul className="ad-list">{d.topProducts.map((p) => <li key={p._id}><span className="who"><b>{p._id}</b><span>{p.quantity} sold</span></span><b className="num">{rupees(p.revenue)}</b></li>)}</ul>
              : <Empty title="No sales in this period" />}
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
    </>
  );
}
