import { Link, useParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import Icon from '../components/Icon';
import { Badge, Card, Input, PageHeader, Select, Toggle } from '../components/ui';
import { useResource } from '../lib/useResource';
import { dateTime } from '../lib/format';

export function UsersList() {
  return (
    <>
      <PageHeader title="Users" description="People who can log in to this admin panel.">
        <Link className="btn btn-primary" to="/admin/users/new"><Icon name="plus" /> Add user</Link>
      </PageHeader>
      <DataTable
        endpoint="/users"
        itemName="user"
        searchPlaceholder="Name or email…"
        filters={[{ key: 'role', label: 'Role', options: [['admin', 'Admin'], ['editor', 'Editor']] }]}
        rowHref={(u) => `/admin/users/${u._id}`}
        columns={[
          { key: 'name', label: 'Name', sortable: true, render: (u) => <Link className="main-link" to={`/admin/users/${u._id}`}>{u.name}<div className="faint">{u.email}</div></Link> },
          { key: 'role', label: 'Role', sortable: true, render: (u) => <Badge status={u.role === 'admin' ? 'new' : 'read'}>{u.role}</Badge> },
          { key: 'active', label: 'Status', render: (u) => <Badge status={u.active}>{u.active ? 'Active' : 'Disabled'}</Badge> },
          { key: 'lastLoginAt', label: 'Last login', sortable: true, render: (u) => dateTime(u.lastLoginAt) },
        ]}
      />
    </>
  );
}

const EMPTY = { name: '', email: '', password: '', role: 'editor', active: true };

export function UserForm() {
  const { id } = useParams();
  const { data: f, set, save, saving, errors, isNew } = useResource('/users', id, EMPTY, { listPath: '/admin/users', name: 'User', toForm: (u) => ({ ...u, password: '' }) });
  if (!f) return <div className="ad-skel" style={{ height: 300 }} />;
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      <PageHeader title={isNew ? 'Add user' : f.name}>
        <Link className="btn btn-ghost" to="/admin/users">Back</Link>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </PageHeader>
      <div style={{ maxWidth: 640 }}>
        <Card>
          <div className="ad-form">
            <Input label="Name" value={f.name} onChange={(name) => set({ name })} error={errors.name} required />
            <Input label="Email" type="email" value={f.email} onChange={(email) => set({ email })} error={errors.email} required />
            <Input label={isNew ? 'Password' : 'New password'} type="password" autoComplete="new-password" value={f.password} onChange={(password) => set({ password })} error={errors.password}
              hint={isNew ? 'At least 8 characters.' : 'Leave empty to keep the current password.'} required={isNew} minLength={8} />
            <Select label="Role" value={f.role} onChange={(role) => set({ role })} options={[['editor', 'Editor — content, products, orders'], ['admin', 'Admin — everything, incl. settings & users']]} />
            <Toggle label="Can log in" checked={f.active} onChange={(active) => set({ active })} />
          </div>
        </Card>
      </div>
    </form>
  );
}
