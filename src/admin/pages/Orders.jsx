import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import Icon from '../components/Icon';
import { Badge, Card, Input, Modal, PageHeader, Select, useUi } from '../components/ui';
import { useResource } from '../lib/useResource';
import { rupees, dateTime, sourceName, isPaidAd } from '../lib/format';

const STATUSES = ['pending', 'paid', 'processing', 'delivered', 'cancelled', 'refunded', 'failed'];

const customerName = (o) => [o.billingAddress?.firstName, o.billingAddress?.lastName].filter(Boolean).join(' ');

/* Order list cell: "Instagram · Ad name" (from the ad link's URL parameters), or "—" when the customer came directly. */
function AdSource({ a }) {
  if (!a?.source && !a?.campaign) return <span className="faint">—</span>;
  return (
    <span title={[a.campaign, a.term, a.content].filter(Boolean).join(' › ')}>
      {isPaidAd(a) ? <span className="ad-tag">Ad</span> : null} {sourceName(a.source) || '—'}
      {(a.content || a.campaign) && <div className="faint">{a.content || a.campaign}</div>}
    </span>
  );
}

/* Order page card: which ad / website the customer came from, and whether Meta was told about the sale. */
function OrderSource({ o }) {
  const a = o.attribution || {};
  const rows = [
    ['Source', [sourceName(a.source), a.medium].filter(Boolean).join(' · ')],
    ['Campaign', a.campaign], ['Ad set', a.term], ['Ad', a.content],
    ['Ad id', a.adId], ['Ad set id', a.adsetId], ['Campaign id', a.campaignId],
    ['Came from website', a.referrer], ['First page', a.landingPage], ['Clicked', a.clickedAt && dateTime(a.clickedAt)],
    ['Click id', a.fbclid ? 'Facebook click (fbclid)' : a.gclid ? 'Google click (gclid)' : ''],
  ].filter(([, v]) => v);
  const meta = o.metaCapi?.sentAt ? `Sent ${dateTime(o.metaCapi.sentAt)}` : o.metaCapi?.error ? `Failed: ${o.metaCapi.error}` : '';
  return (
    <Card title="Where this order came from">
      {rows.length ? <OrderDetails details={rows.map(([label, value]) => ({ label, value }))} />
        : <p className="muted" style={{ margin: 0 }}>No ad or website recorded: the customer typed the address, came from a link without tags, or ordered before ad tracking was added.</p>}
      {meta && <p className="faint" style={{ marginBottom: 0 }}>Meta Conversions API: {meta}</p>}
    </Card>
  );
}

/* The answers the customer gave in the product page form (who the song is for, name, occasion, story…). */
export function OrderDetails({ details }) {
  return (
    <dl className="ad-details">
      {details.map((d, n) => (
        <div key={n}><dt>{d.label}</dt><dd>{d.value}</dd></div>
      ))}
    </dl>
  );
}

export function OrdersList() {
  const [viewing, setViewing] = useState(null);
  return (
    <>
      <PageHeader title="Orders" description="Every order and its payment status. Orders from the “Create your song” form have an eye icon: click it to see the answers." />
      <DataTable
        endpoint="/orders"
        itemName="order"
        searchPlaceholder="Order number, email, phone, payment id, ad or campaign name…"
        filters={[
          { key: 'status', label: 'Status', options: STATUSES.map((s) => [s, s[0].toUpperCase() + s.slice(1)]) },
          { key: 'source', label: 'Source', options: [['song-form', 'Song form'], ['checkout', 'Checkout']] },
        ]}
        rowHref={(o) => `/admin/orders/${o._id}`}
        rowActions={(o) => (o.details?.length ? (
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setViewing(o)} title="View form answers" aria-label={`View form answers for ${o.number}`}><Icon name="eye" size={16} /></button>
        ) : null)}
        columns={[
          { key: 'number', label: 'Order', sortable: true, render: (o) => <Link className="main-link" to={`/admin/orders/${o._id}`}>{o.number}</Link> },
          { key: 'email', label: 'Customer', render: (o) => <span>{customerName(o) || '—'}<div className="faint">{o.email}{o.phone ? ` · ${o.phone}` : ''}</div></span> },
          { key: 'items', label: 'Items', render: (o) => o.items.map((i) => `${i.title} × ${i.quantity}`).join(', ') },
          { key: 'total', label: 'Total', sortable: true, className: 'num', render: (o) => <b>{rupees(o.total)}</b> },
          { key: 'status', label: 'Status', sortable: true, render: (o) => <Badge status={o.status} /> },
          { key: 'createdAt', label: 'Date', sortable: true, render: (o) => dateTime(o.createdAt) },
          { key: 'source', label: 'Source', render: (o) => (o.source === 'song-form' ? <span className="ad-tag">Song form</span> : <span className="faint">Checkout</span>) },
          { key: 'attribution', label: 'Ad / came from', render: (o) => <AdSource a={o.attribution} /> },
        ]}
      />
      {viewing && (
        <Modal title={`Order ${viewing.number} · form answers`} onClose={() => setViewing(null)} footer={(
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setViewing(null)}>Close</button>
            <Link className="btn btn-primary" to={`/admin/orders/${viewing._id}`}>Open order</Link>
          </>
        )}>
          <p className="faint" style={{ marginTop: 0 }}>{[customerName(viewing), viewing.email, viewing.phone].filter(Boolean).join(' · ')} · <Badge status={viewing.status} /> · {rupees(viewing.total)}</p>
          <OrderDetails details={viewing.details} />
        </Modal>
      )}
    </>
  );
}

export function OrderDetail() {
  const { id } = useParams();
  const { toast } = useUi();
  const { data: o, set, save, saving } = useResource('/orders', id, null, { listPath: '/admin/orders', name: 'Order' });
  if (!o) return <div className="ad-skel" style={{ height: 300 }} />;
  const a = o.billingAddress || {};
  return (
    <>
      <PageHeader title={`Order ${o.number}`} description={`Placed ${dateTime(o.createdAt)}`}>
        <Link className="btn btn-ghost" to="/admin/orders">Back</Link>
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </PageHeader>
      <div className="ad-grid ad-grid-2">
        <div className="ad-stack">
          {o.details?.length > 0 && (
            <Card title="Song form answers" actions={<button type="button" className="btn btn-ghost btn-sm" onClick={() => navigator.clipboard?.writeText(o.details.map((d) => `${d.label}: ${d.value}`).join(String.fromCharCode(10))).then(() => toast('Copied'))}>Copy all</button>}>
              <OrderDetails details={o.details} />
            </Card>
          )}
          <Card title="Items" pad={false}>
            <table className="ad-table">
              <thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th></tr></thead>
              <tbody>
                {o.items.map((i, n) => <tr key={n}><td>{i.title}</td><td className="num">{rupees(i.price)}</td><td className="num">{i.quantity}</td><td className="num">{rupees(i.price * i.quantity)}</td></tr>)}
                <tr><td colSpan={3}>Subtotal</td><td className="num">{rupees(o.subtotal)}</td></tr>
                {o.discountAmount > 0 && <tr><td colSpan={3}>Discount ({o.discountCode})</td><td className="num">−{rupees(o.discountAmount)}</td></tr>}
                <tr><td colSpan={3}><b>Total</b></td><td className="num"><b>{rupees(o.total)}</b></td></tr>
              </tbody>
            </table>
          </Card>
          <Card title="Payment">
            <dl className="ad-row" style={{ margin: 0 }}>
              <div><dt className="faint">Provider</dt><dd style={{ margin: 0 }}>{o.payment?.provider || '—'}</dd></div>
              <div><dt className="faint">Razorpay order</dt><dd style={{ margin: 0 }}>{o.payment?.razorpayOrderId || '—'}</dd></div>
              <div><dt className="faint">Payment id</dt><dd style={{ margin: 0 }}>{o.payment?.razorpayPaymentId || '—'}</dd></div>
              <div><dt className="faint">Paid at</dt><dd style={{ margin: 0 }}>{dateTime(o.payment?.paidAt)}</dd></div>
            </dl>
          </Card>
        </div>
        <div className="ad-stack">
          <Card title="Status">
            <div className="ad-form">
              <Select label="Order status" value={o.status} onChange={(status) => set({ status })} options={STATUSES} />
              <Input label="Internal note" multiline value={o.notes} onChange={(notes) => set({ notes })} hint="Only visible to admins." />
            </div>
          </Card>
          <OrderSource o={o} />
          <Card title="Customer">
            <p style={{ margin: 0 }}><b>{[a.firstName, a.lastName].filter(Boolean).join(' ') || '—'}</b><br />
              <a href={`mailto:${o.email}`}>{o.email}</a>{o.phone && <><br />{o.phone}</>}</p>
            <p className="muted" style={{ marginBottom: 0 }}>{[a.address, a.city, a.state, a.pin, a.country].filter(Boolean).join(', ') || 'No address'}</p>
          </Card>
        </div>
      </div>
    </>
  );
}
