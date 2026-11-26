import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import Icon from './components/Icon';
import { useAuth } from './auth';
import { api } from './lib/api';

const NAV = [
  ['Overview', [['/admin', 'dashboard', 'Dashboard', true]]],
  ['Sales', [['/admin/orders', 'orders', 'Orders'], ['/admin/enquiries', 'enquiries', 'Enquiries', false, 'enquiries'], ['/admin/discounts', 'discounts', 'Discount codes']]],
  ['Content', [['/admin/home', 'home', 'Home page'], ['/admin/products', 'products', 'Products'], ['/admin/news', 'news', 'News'], ['/admin/pages', 'pages', 'Pages'], ['/admin/media', 'media', 'Media library']]],
  ['System', [['/admin/settings', 'settings', 'Settings', false, null, true], ['/admin/users', 'users', 'Users', false, null, true], ['/admin/activity', 'activity', 'Activity log', false, null, true]]],
];

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();
  const [mini, setMini] = useState(() => localStorage.getItem('ad-mini') === '1');
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [newEnquiries, setNewEnquiries] = useState(0);

  useEffect(() => { localStorage.setItem('ad-mini', mini ? '1' : '0'); }, [mini]);
  useEffect(() => { setOpen(false); setMenu(false); }, [location.pathname]);
  useEffect(() => {
    api('/enquiries?status=new&limit=1').then((d) => setNewEnquiries(d.total)).catch(() => {});
  }, [location.pathname]);

  const title = NAV.flatMap(([, items]) => items).filter(([to]) => location.pathname === to || (to !== '/admin' && location.pathname.startsWith(to))).pop()?.[2] || 'Dashboard';

  return (
    <div className={`ad-shell${mini ? ' is-mini' : ''}${open ? ' is-open' : ''}`}>
      <aside className="ad-side" aria-label="Main menu">
        <div className="ad-brand">
          <span className="dot">ag</span>
          <b>aapkageet.in</b>
          {/* desktop: collapse / expand the menu · phone: close the menu */}
          <button
            type="button"
            className="ad-collapse"
            onClick={() => (window.matchMedia('(max-width: 860px)').matches ? setOpen(false) : setMini((m) => !m))}
            aria-label={mini ? 'Expand menu' : 'Collapse menu'}
            title={mini ? 'Expand menu' : 'Collapse menu'}
          >
            <Icon name="chevron" className="i-chevron" />
            <Icon name="close" className="i-close" />
          </button>
        </div>
        <nav className="ad-nav">
          {NAV.map(([group, items]) => (
            <div key={group}>
              <div className="ad-nav-group">{group}</div>
              {items.filter(([, , , , , adminOnly]) => !adminOnly || isAdmin).map(([to, icon, label, end, counter]) => (
                <NavLink key={to} to={to} end={end} title={mini ? label : undefined}>
                  <Icon name={icon} />
                  <span className="ad-label">{label}</span>
                  {counter === 'enquiries' && newEnquiries > 0 && <span className="count">{newEnquiries}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="ad-backdrop" onClick={() => setOpen(false)} />

      <div className="ad-main">
        <header className="ad-top">
          <button type="button" className="btn btn-ghost btn-icon ad-burger" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <span className="ad-top-title">{title}</span>
          <div className="ad-top-right">
            <a className="btn btn-ghost btn-sm" href="/" target="_blank" rel="noreferrer"><Icon name="external" /> <span className="ad-label">View site</span></a>
            <div className="ad-user">
              <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
                <span className="ad-avatar">{(user?.name || user?.email || '?').slice(0, 2).toUpperCase()}</span>
                <span className="ad-label">{user?.name}</span>
              </button>
              {menu && (
                <div className="ad-menu" role="menu">
                  <div style={{ padding: '6px 10px 8px' }}><b>{user?.name}</b><div className="faint">{user?.email} · {user?.role}</div></div>
                  <Link to="/admin/profile" role="menuitem">My account & password</Link>
                  <button type="button" role="menuitem" onClick={logout}>Log out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="ad-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
