import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import Badge from './Badge';
import Brand from './Brand';
import Button from './Button';

const NAV = {
  REQUESTER: [
    ['Dashboard', '/requester/dashboard'],
    ['Browse Requests', '/requests'],
    ['Aid Request Map', '/map'],
    ['My Requests', '/requests/my'],
    ['Submit Request', '/requests/new'],
    ['Profile', '/requester/profile'],
  ],
  DONOR: [
    ['Dashboard', '/donor/dashboard'],
    ['Browse Requests', '/requests'],
    ['Aid Request Map', '/map'],
    ['My Donations', '/donor/donations'],
    ['Profile', '/donor/profile'],
  ],
  ADMIN: [
    ['Dashboard', '/admin/dashboard'],
    ['Browse Requests', '/requests'],
    ['Aid Request Map', '/map'],
    ['Verify Requests', '/admin/requests'],
    ['Donation Records', '/admin/donations'],
    ['Users', '/admin/users'],
    ['Profile', '/admin/profile'],
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div>
      <header className="navbar">
        <div className="navbar__inner">
          <NavLink to={`/${user.role.toLowerCase()}/dashboard`} className="navbar__brand"><Brand /></NavLink>
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="main-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            Menu
          </button>
          <nav id="main-nav" className={`navbar__links ${menuOpen ? 'navbar__links--open' : ''}`.trim()}>
            {NAV[user.role].map(([label, to]) => (
              <NavLink key={to} to={to} end={to === '/requests'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`.trim()}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="nav-user">
            <Avatar name={user.fullName} size="sm" />
            <span className="nav-user__info">
              <span className="nav-user__name">{user.fullName}</span>
              <Badge tone={user.role}>{user.role}</Badge>
            </span>
            <Button variant="danger" className="btn--sm" onClick={handleLogout}>Logout</Button>
          </div>
        </div>
      </header>
      <main className="container"><Outlet /></main>
    </div>
  );
}
