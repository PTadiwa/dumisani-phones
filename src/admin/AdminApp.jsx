import { useCallback, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api } from '../lib/api.js';
import AdminLogin from './AdminLogin.jsx';
import Overview from './Overview.jsx';
import Products from './Products.jsx';
import ProductForm from './ProductForm.jsx';
import Inventory from './Inventory.jsx';
import Enquiries from './Enquiries.jsx';
import Sales from './Sales.jsx';
import Offers from './Offers.jsx';
import AdminSettings from './AdminSettings.jsx';
import Team from './Team.jsx';
import './admin.css';

const NAV = [
  { to: '/admin', label: 'Overview', icon: '◈', end: true },
  { to: '/admin/products', label: 'Manage products', icon: '▤' },
  { to: '/admin/products/new', label: 'Add new phone', icon: '＋' },
  { to: '/admin/inventory', label: 'Inventory', icon: '⛁' },
  { to: '/admin/enquiries', label: 'Customer enquiries', icon: '✉' },
  { to: '/admin/sales', label: 'Sales records', icon: '₣' },
  { to: '/admin/offers', label: 'Special offers', icon: '★' },
  { to: '/admin/settings', label: 'Website settings', icon: '⚙' },
  { to: '/admin/team', label: 'Team & access', icon: '⚿' },
];

export default function AdminApp() {
  const [state, setState] = useState({ loading: true, needsSetup: false, admin: null, registration: null });
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const load = useCallback(async () => {
    try {
      const data = await api('/admin/status');
      setState({
        loading: false,
        needsSetup: Boolean(data.needsSetup),
        admin: data.admin || null,
        registration: data.registration || null,
      });
    } catch {
      setState({ loading: false, needsSetup: false, admin: null });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const logout = async () => {
    try {
      await api('/admin/logout', { method: 'POST' });
    } catch {
      /* the session is cleared locally regardless */
    }
    setState({ loading: false, needsSetup: false, admin: null, registration: null });
  };

  if (state.loading) {
    return (
      <div className="admin-splash">
        <span className="admin-spinner" aria-hidden="true" />
        <p>Opening the dashboard…</p>
      </div>
    );
  }

  if (!state.admin) {
    return <AdminLogin needsSetup={state.needsSetup} registration={state.registration} onAuthenticated={load} />;
  }

  return (
    <div className={`admin-shell ${menuOpen ? 'menu-open' : ''}`}>
      <aside className="admin-side">
        <div className="admin-brand">
          <span className="admin-mark">DM</span>
          <div>
            <strong>Dumisani Mobiles</strong>
            <span>Showroom management</span>
          </div>
        </div>

        <nav className="admin-nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="admin-nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="admin-side-foot">
          <a className="admin-nav-link" href="/" target="_blank" rel="noopener noreferrer">
            <span className="admin-nav-icon" aria-hidden="true">
              ↗
            </span>
            View website
          </a>
          <button type="button" className="admin-nav-link" onClick={logout}>
            <span className="admin-nav-icon" aria-hidden="true">
              ⎋
            </span>
            Sign out
          </button>
          <div className="admin-user">
            <strong>{state.admin.name || 'Administrator'}</strong>
            <span>{state.admin.email}</span>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-btn"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle dashboard menu"
            aria-expanded={menuOpen}
          >
            ☰
          </button>
          <div className="admin-topbar-title">
            <span>Administrator dashboard</span>
            <strong>{NAV.find((item) => item.to === location.pathname)?.label || 'Dashboard'}</strong>
          </div>
          <div className="admin-topbar-actions">
            <NavLink to="/admin/products/new" className="admin-btn admin-btn-gold">
              Add new phone
            </NavLink>
          </div>
        </header>

        <main className="admin-content">
          <Routes>
            <Route index element={<Overview />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductForm mode="create" />} />
            <Route path="products/:id/edit" element={<ProductForm mode="edit" />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="enquiries" element={<Enquiries />} />
            <Route path="sales" element={<Sales />} />
            <Route path="offers" element={<Offers />} />
            <Route path="settings" element={<AdminSettings admin={state.admin} />} />
            <Route path="team" element={<Team />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
