import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { Clock, Instagram, Facebook, Mail, WhatsApp } from './Icons.jsx';
import { whatsappDisplay } from '../lib/format.js';

export default function SiteFooter() {
  const { settings, counts } = useSite();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col">
            <span className="brand" style={{ marginBottom: 14 }}>
              <span className="brand-mark">DM</span>
              <span className="brand-text">
                <span className="brand-name">{settings.businessName}</span>
                <span className="brand-tag">Smartphone Showroom</span>
              </span>
            </span>
            <p>{settings.tagline}</p>
            <p style={{ marginTop: 12, fontSize: '0.8rem' }}>{settings.collectionNote}</p>
          </div>

          <div className="footer-col">
            <h4>Showroom</h4>
            <ul className="footer-links">
              <li>
                <Link to="/shop">Shop all phones</Link>
              </li>
              <li>
                <Link to="/iphones">iPhones ({counts.iphone || 0})</Link>
              </li>
              <li>
                <Link to="/samsung">Samsung Galaxy ({counts.samsung || 0})</Link>
              </li>
              <li>
                <Link to="/other-phones">Other smartphones ({counts.other || 0})</Link>
              </li>
              <li>
                <Link to="/offers">Special offers</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Information</h4>
            <ul className="footer-links">
              <li>
                <Link to="/about">About us</Link>
              </li>
              <li>
                <Link to="/contact">Contact us</Link>
              </li>
              <li>
                <Link to="/about">How viewing works</Link>
              </li>
              <li>
                <a href="/admin">Administrator</a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Talk to us</h4>
            <ul className="footer-links">
              <li>
                <a href={settings.whatsappUrl} target="_blank" rel="noopener noreferrer">
                  <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                    <WhatsApp size={16} /> {whatsappDisplay(settings.whatsapp)}
                  </span>
                </a>
              </li>
              {settings.email ? (
                <li>
                  <a href={`mailto:${settings.email}`}>
                    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                      <Mail size={16} /> {settings.email}
                    </span>
                  </a>
                </li>
              ) : null}
              {settings.hours ? (
                <li>
                  <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                    <Clock size={16} /> {settings.hours}
                  </span>
                </li>
              ) : null}
              {settings.instagram ? (
                <li>
                  <a href={settings.instagram} target="_blank" rel="noopener noreferrer">
                    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                      <Instagram size={16} /> Instagram
                    </span>
                  </a>
                </li>
              ) : null}
              {settings.facebook ? (
                <li>
                  <a href={settings.facebook} target="_blank" rel="noopener noreferrer">
                    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                      <Facebook size={16} /> Facebook
                    </span>
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {year} {settings.businessName}. All rights reserved.
          </span>
          <span>Prices in USD · No online payments · Viewing and collection by WhatsApp arrangement</span>
        </div>
      </div>
    </footer>
  );
}
