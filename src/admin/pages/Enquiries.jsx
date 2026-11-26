import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import Icon from '../components/Icon';
import { Badge, Card, Input, PageHeader, Select } from '../components/ui';
import { useResource } from '../lib/useResource';
import { api } from '../lib/api';
import { dateTime } from '../lib/format';

const STATUSES = ['new', 'read', 'replied', 'closed'];

export function EnquiriesList() {
  return (
    <>
      <PageHeader title="Enquiries" description="Messages from the contact form and other site forms." />
      <DataTable
        endpoint="/enquiries"
        itemName="enquiry"
        searchPlaceholder="Name, email, phone, message…"
        filters={[{ key: 'status', label: 'Status', options: STATUSES.map((s) => [s, s[0].toUpperCase() + s.slice(1)]) }]}
        rowHref={(e) => `/admin/enquiries/${e._id}`}
        columns={[
          { key: 'name', label: 'From', sortable: true, render: (e) => <Link className="main-link" to={`/admin/enquiries/${e._id}`}>{e.name || '—'}<div className="faint">{e.email}</div></Link> },
          { key: 'phone', label: 'Phone', render: (e) => e.phone || '—' },
          { key: 'message', label: 'Message', render: (e) => <span style={{ display: 'block', maxWidth: 380, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.message}</span> },
          { key: 'status', label: 'Status', sortable: true, render: (e) => <Badge status={e.status} /> },
          { key: 'createdAt', label: 'Received', sortable: true, render: (e) => dateTime(e.createdAt) },
        ]}
      />
    </>
  );
}

export function EnquiryDetail() {
  const { id } = useParams();
  const { data: e, set, save, saving } = useResource('/enquiries', id, null, { listPath: '/admin/enquiries', name: 'Enquiry' });

  // opening a new enquiry marks it as read
  useEffect(() => {
    if (e?.status === 'new') api(`/enquiries/${id}`, { method: 'PUT', body: { status: 'read' } }).then(() => set({ status: 'read' })).catch(() => {});
  }, [e?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!e) return <div className="ad-skel" style={{ height: 300 }} />;
  const reply = `mailto:${e.email}?subject=${encodeURIComponent('Re: your message to aapkageet.in')}&body=${encodeURIComponent(`Hi ${e.name || ''},\n\n\n\n> ${(e.message || '').replace(/\n/g, '\n> ')}`)}`;
  return (
    <>
      <PageHeader title={e.name || e.email} description={`Received ${dateTime(e.createdAt)} · ${e.source} form`}>
        <Link className="btn btn-ghost" to="/admin/enquiries">Back</Link>
        <a className="btn btn-gold" href={reply} onClick={() => set({ status: 'replied' })}><Icon name="mail" /> Reply by email</a>
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </PageHeader>
      <div className="ad-grid ad-grid-2">
        <Card title="Message"><p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{e.message || <span className="muted">(no message)</span>}</p></Card>
        <div className="ad-stack">
          <Card title="Contact">
            <p style={{ margin: 0 }}><a href={`mailto:${e.email}`}>{e.email}</a>{e.phone && <><br /><a href={`tel:${e.phone}`}>{e.phone}</a></>}</p>
            {e.page && <p className="faint" style={{ marginBottom: 0 }}>Sent from {e.page}</p>}
          </Card>
          <Card title="Status">
            <div className="ad-form">
              <Select label="Status" value={e.status} onChange={(status) => set({ status })} options={STATUSES} />
              <Input label="Internal note" multiline value={e.adminNote} onChange={(adminNote) => set({ adminNote })} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
