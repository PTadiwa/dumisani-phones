import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { WhatsApp } from './Icons.jsx';
import { whatsappDisplay } from '../lib/format.js';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop All' },
  { to: '/iphones', label: 'iPhones' },
  { to: '/samsung', label: 'Samsung' },
  { to: '/other-phones', label: 'Other Phones' },
  { to: '/offers', label: 'Offers' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function SiteHeader() {
  const { settings } = useSite();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      {settings.announcement ? <div className="announce">{settings.announcement}</div> : null}
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label={`${settings.businessName} home`}>
            <span className="brand-mark">DM</span>
            <span className="brand-text">
              <span className="brand-name">{settings.businessName}</span>
              <span className="brand-tag">Smartphone Showroom</span>
            </span>
          </Link>

          <nav className="nav" aria-label="Main navigation">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <a
              className="btn btn-gold btn-sm"
              href={settings.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsApp size={17} />
              <span>WhatsApp us</span>
            </a>
            <button
              type="button"
              className="menu-toggle"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
            >
              <span />
            </button>
          </div>
        </div>
      </header>

      {open ? (
        <div className="mobile-drawer" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="mobile-drawer-head">
            <span className="brand">
              <span className="brand-mark">DM</span>
              <span className="brand-text">
                <span className="brand-name">{settings.businessName}</span>
                <span className="brand-tag">Smartphone Showroom</span>
              </span>
            </span>
            <button type="button" className="drawer-close" onClick={() => setOpen(false)} aria-label="Close menu">
              ✕
            </button>
          </div>
          <div className="drawer-links">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="drawer-footer">
            <a
              className="btn btn-gold btn-block"
              href={settings.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsApp size={18} />
              Enquire on WhatsApp
            </a>
            <p className="small muted" style={{ textAlign: 'center' }}>
              {whatsappDisplay(settings.whatsapp)}
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
