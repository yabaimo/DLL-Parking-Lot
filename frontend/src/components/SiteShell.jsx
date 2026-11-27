import { Link, NavLink } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const publicLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/campus-map', label: 'Campus Map' },
  { to: '/about', label: 'About' },
];
const staffLinks = [
  { to: '/personnel', label: 'Dashboard', end: true },
  { to: '/personnel/event-settings', label: 'Event Settings' },
];

export function SiteShell({ children, staff = false }) {
  const { user, loading, signOut } = useAuth();
  const links = staff
    ? staffLinks.filter((item) => {
      if (item.to === '/personnel/event-settings') return user?.role === 'administrator';
      return true;
    })
    : publicLinks;
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLogoutError('');
    setLoggingOut(true);
    try {
      await signOut();
      window.location.assign('/');
    } catch {
      setLogoutError('Could not sign out. Check your connection and try again.');
      setLoggingOut(false);
    }
  }

  return <div className="site-shell">
    <header className="topbar"><Link className="brand" to="/" aria-label="DLL Home"><img className="brand-logo" src="/dll-seal.svg" alt="Dalubhasaan ng Lungsod ng Lucena seal" /><span>DLL</span></Link>
      {!loading && user && <div className="topbar-user">
        {staff ? <span>{user.username}</span> : <Link className="topbar-link" to="/personnel">Personnel Dashboard</Link>}
        {logoutError && <span className="topbar-error" role="alert">{logoutError}</span>}
        <button type="button" onClick={logout} disabled={loggingOut}>{loggingOut ? 'Logging out…' : 'Logout'}</button>
      </div>}
      {!loading && !user && !staff && <Link className="topbar-login" to="/login">Log in</Link>}
    </header>
    <aside className="sidebar" aria-label={staff ? 'Personnel navigation' : 'Public navigation'}>
      <nav>{links.map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>{item.label}</NavLink>)}</nav>
      {staff && <div className="sidebar-role"><span className="role-dot" />{user?.role === 'administrator' ? 'Administrator' : 'Parking Personnel'}</div>}
    </aside>
    <main className="main-content">{children}</main>
  </div>;
}

export function PageHeading({ title, subtitle, action }) {
  return <div className="page-heading"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action && <div className="heading-action">{action}</div>}</div>;
}
