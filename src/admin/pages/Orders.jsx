import { Link, useParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { Badge, Card, Input, PageHeader, Select } from '../components/ui';
import { useResource } from '../lib/useResource';
import { rupees, dateTime } from '../lib/format';

const STATUSES = ['pending', 'paid', 'processing', 'delivered', 'cancelled', 'refunded', 'failed'];

export function OrdersList() {
  return (
    <>
      <PageHeader title="Orders" description="Every checkout order and its payment status." />
      <DataTable
        endpoint="/orders"
        itemName="order"
        searchPlaceholder="Order number, email, phone, payment id…"
        filters={[{ key: 'status', label: 'Status', options: STATUSES.map((s) => [s, s[0].toUpperCase() + s.slice(1)]) }]}
        rowHref={(o) => `/admin/orders/${o._id}`}
        columns={[
          { key: 'number', label: 'Order', sortable: true, render: (o) => <Link className="main-link" to={`/admin/orders/${o._id}`}>{o.number}</Link> },
          { key: 'email', label: 'Customer', render: (o) => <span>{[o.billingAddress?.firstName, o.billingAddress?.lastName].filter(Boolean).join(' ') || '—'}<div className="faint">{o.email}</div></span> },
          { key: 'items', label: 'Items', render: (o) => o.items.map((i) => `${i.title} × ${i.quantity}`).join(', ') },
          { key: 'total', label: 'Total', sortable: true, className: 'num', render: (o) => <b>{rupees(o.total)}</b> },
          { key: 'status', label: 'Status', sortable: true, render: (o) => <Badge status={o.status} /> },
          { key: 'createdAt', label: 'Date', sortable: true, render: (o) => dateTime(o.createdAt) },
        ]}
      />
    </>
  );
}

export function OrderDetail() {
  const { id } = useParams();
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
