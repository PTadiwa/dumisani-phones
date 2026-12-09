import { Link } from 'react-router-dom';
import { useSite, useDocumentTitle } from '../context/SiteContext.jsx';
import Reveal from '../components/Reveal.jsx';
import { BadgeCheck, Clock, ShieldCheck, Sparkles, WhatsApp } from '../components/Icons.jsx';
import { whatsappDisplay } from '../lib/format.js';

const VALUES = [
  {
    icon: <ShieldCheck size={20} />,
    title: 'Inspected before listing',
    text: 'Every handset is checked before it reaches the showroom. Storage, colour and condition are listed exactly as they are.',
  },
  {
    icon: <BadgeCheck size={20} />,
    title: 'Straight pricing in USD',
    text: 'One clear price per phone, quoted in US dollars. No online payment is taken — you pay only after viewing.',
  },
  {
    icon: <WhatsApp size={20} />,
    title: 'A person, not a checkout',
    text: 'Every conversation happens on WhatsApp so you can ask questions, request more photographs and agree a viewing.',
  },
  {
    icon: <Clock size={20} />,
    title: 'Live availability',
    text: 'Listings show whether a phone is available, reserved or sold, and are updated as the showroom changes.',
  },
];

export default function About() {
  useDocumentTitle('About us');
  const { settings } = useSite();
  const paragraphs = String(settings.aboutBody || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      <section className="page-head">
        <div className="container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>About us</span>
          </nav>
          <span className="eyebrow">
            <Sparkles size={14} /> {settings.tagline}
          </span>
          <h1>{settings.aboutTitle || 'About Dumisani Mobiles'}</h1>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 8 }}>
        <div className="container about-grid">
          <Reveal className="about-copy">
            {paragraphs.length ? (
              paragraphs.map((paragraph) => <p key={paragraph.slice(0, 40)}>{paragraph}</p>)
            ) : (
              <p>{settings.tagline}</p>
            )}
            <div className="notice" style={{ marginTop: 26 }}>
              <WhatsApp size={17} />
              <div>
                <strong>Viewing and collection</strong>
                <p>{settings.collectionNote}</p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={90} className="panel about-card">
            <h2 className="panel-title">Talk to the showroom</h2>
            <p className="muted">
              The quickest way to reach us is WhatsApp. Tell us the phone you have in mind and we will confirm
              availability, price and a time to view it.
            </p>
            <a
              className="btn btn-gold btn-block"
              href={settings.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsApp size={18} /> {whatsappDisplay(settings.whatsapp)}
            </a>
            <ul className="about-facts">
              {settings.hours ? (
                <li>
                  <span>Hours</span>
                  <strong>{settings.hours}</strong>
                </li>
              ) : null}
              {settings.email ? (
                <li>
                  <span>Email</span>
                  <strong>{settings.email}</strong>
                </li>
              ) : null}
              <li>
                <span>Payments</span>
                <strong>In person, after viewing</strong>
              </li>
              <li>
                <span>Prices</span>
                <strong>Quoted in USD</strong>
              </li>
            </ul>
            <Link className="link-more" to="/contact">
              Full contact details
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Why buy from us</span>
              <h2>What you can expect</h2>
            </div>
          </div>
          <div className="steps-grid">
            {VALUES.map((value, index) => (
              <Reveal key={value.title} delay={index * 70} className="step-card">
                <span className="step-icon">{value.icon}</span>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Reveal className="cta-band">
            <div>
              <span className="eyebrow">Ready when you are</span>
              <h2>Browse the showroom</h2>
              <p>Every phone is listed with photographs, specifications, price and availability.</p>
            </div>
            <div className="cta-actions">
              <Link className="btn btn-gold btn-lg" to="/shop">
                Shop all phones
              </Link>
              <Link className="btn btn-ghost btn-lg" to="/offers">
                See special offers
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
