import { useState } from 'react';
import { Card, Input, PageHeader, useUi } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../auth';

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useUi();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (f.newPassword !== f.confirm) return setErrors({ confirm: 'Passwords do not match' });
    setBusy(true);
    try {
      await api('/auth/password', { method: 'PUT', body: f });
      toast('Password changed');
      setF({ currentPassword: '', newPassword: '', confirm: '' });
      setErrors({});
    } catch (err) { setErrors(err.details); toast(err.message, 'error'); } finally { setBusy(false); }
  }
  return (
    <>
      <PageHeader title="My account" description={`${user.name} · ${user.email} · ${user.role}`} />
      <form onSubmit={submit} style={{ maxWidth: 520 }}>
        <Card title="Change password">
          <div className="ad-form">
            <Input label="Current password" type="password" autoComplete="current-password" value={f.currentPassword} onChange={(currentPassword) => setF({ ...f, currentPassword })} error={errors.currentPassword} required />
            <Input label="New password" type="password" autoComplete="new-password" value={f.newPassword} onChange={(newPassword) => setF({ ...f, newPassword })} error={errors.newPassword} hint="At least 8 characters." required minLength={8} />
            <Input label="Repeat new password" type="password" autoComplete="new-password" value={f.confirm} onChange={(confirm) => setF({ ...f, confirm })} error={errors.confirm} required />
            <div><button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button></div>
          </div>
        </Card>
      </form>
    </>
  );
}
