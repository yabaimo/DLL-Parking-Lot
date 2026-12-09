import { Link, NavLink, useLocation } from 'react-router-dom';
import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { SiteBrand } from './SiteBrand.jsx';

const publicLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/campus-map', label: 'Campus Map' },
  { to: '/about', label: 'About' },
];
const staffLinks = [
  { to: '/personnel', label: 'Dashboard', end: true },
  { to: '/personnel/event-settings', label: 'Event Settings' },
];

function NavigationLinks({ links, onNavigate }) {
  return links.map(({ to, label, end }) => (
    <NavLink key={to} to={to} end={end} onClick={onNavigate} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
      {label}
    </NavLink>
  ));
}

function MobileNavigation({ links, label }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const navigation = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    function closeOnOutsidePress(event) {
      if (!navigation.current?.contains(event.target)) setOpen(false);
    }

    document.addEventListener('pointerdown', closeOnOutsidePress);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress);
  }, [open]);

  return <div className="mobile-nav-shell" ref={navigation} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={(event) => {
    if (open && event.key === 'Escape') {
      setOpen(false);
      button.current?.focus();
    }
  }}>
    <button className="mobile-nav-toggle" ref={button} type="button" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(!open)}>
      <span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" />
    </button>
    <nav id={menuId} aria-label={label} className="mobile-nav-links" hidden={!open}>
      <NavigationLinks links={links} onNavigate={() => setOpen(false)} />
    </nav>
  </div>;
}

export function SiteShell({ children, staff = false }) {
  const { user, loading, signOut } = useAuth();
  const { pathname } = useLocation();
  const links = staff
    ? staffLinks.filter((item) => {
      if (item.to === '/personnel/event-settings') return user?.role === 'administrator';
      return true;
    })
    : publicLinks;
  const navigationLabel = staff ? 'Personnel navigation' : 'Public navigation';
  const hasMobileNavigation = links.some(({ to }) => to !== pathname);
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
    <header className="topbar"><SiteBrand />
      {!loading && user && <div className="topbar-user">
        {staff ? <span className="topbar-username">{user.username}</span> : <Link className="topbar-link" to="/personnel">Personnel Dashboard</Link>}
        {logoutError && <span className="topbar-error" role="alert">{logoutError}</span>}
        <button type="button" onClick={logout} disabled={loggingOut}>{loggingOut ? 'Logging out…' : 'Logout'}</button>
      </div>}
      {!loading && !user && !staff && <Link className="topbar-login" to="/login">Log in</Link>}
      {hasMobileNavigation && <MobileNavigation key={pathname} links={links} label={navigationLabel} />}
    </header>
    <aside className="sidebar">
      <nav aria-label={navigationLabel}><NavigationLinks links={links} /></nav>
      {staff && <div className="sidebar-role"><span className="role-dot" />{user?.role === 'administrator' ? 'Administrator' : 'Parking Personnel'}</div>}
    </aside>
    <main className="main-content">{children}</main>
  </div>;
}

export function PageHeading({ title, subtitle, action }) {
  return <div className="page-heading"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action && <div className="heading-action">{action}</div>}</div>;
}
