import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { Input } from '../components/ui';

export default function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/admin" replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { await login(email, password); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <div className="ad-login">
      <div className="ad-login-art">
        <span className="ad-brand" style={{ padding: 0 }}><span className="dot">ag</span><b>aapkageet.in</b></span>
        <h2>Run your store, songs and <em>stories</em> from one place.</h2>
        <span style={{ opacity: 0.7 }}>Orders · Enquiries · Products · Pages · Settings</span>
      </div>
      <div className="ad-login-form">
        <form onSubmit={submit} className="ad-form">
          <div>
            <h1>Welcome back</h1>
            <p className="muted" style={{ margin: 0 }}>Log in to the admin panel.</p>
          </div>
          <Input label="Email" type="email" autoComplete="username" value={email} onChange={setEmail} required autoFocus />
          <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} required />
          {error && <div className="badge badge-bad" role="alert" style={{ borderRadius: 10, padding: '8px 12px' }}>{error}</div>}
          <button className="btn btn-primary" type="submit" disabled={busy} style={{ height: 44 }}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>
      </div>
    </div>
  );
}
