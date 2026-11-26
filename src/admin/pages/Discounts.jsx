import { Link, useParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import Icon from '../components/Icon';
import { Badge, Card, Input, PageHeader, Select, Toggle } from '../components/ui';
import { useResource } from '../lib/useResource';
import { rupees, toPaise, toRupeeInput, date } from '../lib/format';

export function DiscountsList() {
  return (
    <>
      <PageHeader title="Discount codes" description="Codes customers can enter at checkout.">
        <Link className="btn btn-primary" to="/admin/discounts/new"><Icon name="plus" /> Add code</Link>
      </PageHeader>
      <DataTable
        endpoint="/discounts"
        itemName="discount code"
        searchPlaceholder="Code…"
        filters={[{ key: 'active', label: 'Active', options: [['true', 'Active'], ['false', 'Off']] }]}
        rowHref={(d) => `/admin/discounts/${d._id}`}
        columns={[
          { key: 'code', label: 'Code', sortable: true, render: (d) => <Link className="main-link" to={`/admin/discounts/${d._id}`}>{d.code}</Link> },
          { key: 'value', label: 'Discount', sortable: true, render: (d) => (d.type === 'percent' ? `${d.value}% off` : `${rupees(d.value)} off`) },
          { key: 'used', label: 'Used', sortable: true, className: 'num', render: (d) => `${d.used}${d.maxUses != null ? ` / ${d.maxUses}` : ''}` },
          { key: 'endsAt', label: 'Ends', render: (d) => date(d.endsAt) },
          { key: 'active', label: 'Status', sortable: true, render: (d) => <Badge status={d.active}>{d.active ? 'Active' : 'Off'}</Badge> },
        ]}
      />
    </>
  );
}

const EMPTY = { code: '', type: 'percent', value: '', minOrder: '', maxUses: '', startsAt: '', endsAt: '', active: true };
const toForm = (d) => ({ ...EMPTY, ...d, value: d.type === 'fixed' ? toRupeeInput(d.value) : d.value, minOrder: toRupeeInput(d.minOrder) || '', maxUses: d.maxUses ?? '', startsAt: d.startsAt?.slice(0, 10) || '', endsAt: d.endsAt?.slice(0, 10) || '' });
const toApi = (f) => ({ ...f, value: f.type === 'fixed' ? toPaise(f.value) : Number(f.value), minOrder: toPaise(f.minOrder) || 0, maxUses: f.maxUses === '' ? null : Number(f.maxUses), startsAt: f.startsAt || null, endsAt: f.endsAt || null });

export function DiscountForm() {
  const { id } = useParams();
  const { data: f, set, save, saving, errors, isNew } = useResource('/discounts', id, EMPTY, { listPath: '/admin/discounts', name: 'Discount code', toForm, toApi });
  if (!f) return <div className="ad-skel" style={{ height: 300 }} />;
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      <PageHeader title={isNew ? 'Add discount code' : f.code}>
        <Link className="btn btn-ghost" to="/admin/discounts">Back</Link>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </PageHeader>
      <div style={{ maxWidth: 760 }}>
        <Card>
          <div className="ad-form">
            <div className="ad-row">
              <Input label="Code" value={f.code} onChange={(code) => set({ code: code.toUpperCase().replace(/\s/g, '') })} error={errors.code} required hint="Customers type this at checkout." />
              <Select label="Type" value={f.type} onChange={(type) => set({ type })} options={[['percent', 'Percentage'], ['fixed', 'Fixed amount (₹)']]} />
              <Input label={f.type === 'percent' ? 'Percent off' : 'Amount off (₹)'} type="number" min="0" step={f.type === 'percent' ? '1' : '0.01'} value={f.value} onChange={(value) => set({ value })} required />
            </div>
            <div className="ad-row">
              <Input label="Minimum order (₹)" type="number" min="0" value={f.minOrder} onChange={(minOrder) => set({ minOrder })} />
              <Input label="Usage limit" type="number" min="1" value={f.maxUses} onChange={(maxUses) => set({ maxUses })} hint={`Used ${f.used || 0} times. Empty = no limit.`} />
            </div>
            <div className="ad-row">
              <Input label="Starts" type="date" value={f.startsAt} onChange={(startsAt) => set({ startsAt })} />
              <Input label="Ends" type="date" value={f.endsAt} onChange={(endsAt) => set({ endsAt })} />
            </div>
            <Toggle label="Code is active" checked={f.active} onChange={(active) => set({ active })} />
          </div>
        </Card>
      </div>
    </form>
  );
}
