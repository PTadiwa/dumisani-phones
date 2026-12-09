import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useSite, useDocumentTitle } from '../context/SiteContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import PhoneArt from '../components/PhoneArt.jsx';
import Reveal from '../components/Reveal.jsx';
import { ArrowRight, BadgeCheck, Clock, ShieldCheck, Sparkles, WhatsApp } from '../components/Icons.jsx';
import { usd } from '../lib/format.js';

const BRAND_FALLBACK = [
  { id: 'iphone', label: 'iPhone', short: 'iPhones', path: '/iphones', blurb: 'Apple handsets with verified storage, battery health and true condition.', count: 0 },
  { id: 'samsung', label: 'Samsung', short: 'Samsung Galaxy', path: '/samsung', blurb: 'Galaxy S, Note, Z Fold and A-series devices, ready for viewing.', count: 0 },
  { id: 'other', label: 'Other smartphones', short: 'Other phones', path: '/other-phones', blurb: 'Google, Huawei, Xiaomi, OnePlus and other premium handsets.', count: 0 },
];

const STEPS = [
  {
    title: 'Browse the showroom',
    text: 'Every handset is listed with real photographs, full specifications, storage, condition and its price in US dollars.',
  },
  {
    title: 'Enquire on WhatsApp',
    text: 'Tap Enquire on WhatsApp and a message is prepared for you with the phone, storage, price and availability already included.',
  },
  {
    title: 'View, then collect',
    text: 'We arrange a physical viewing and collection through WhatsApp. No online payments are ever taken on this website.',
  },
];

export default function Home() {
  useDocumentTitle(null);
  const { settings, catalog, counts } = useSite();
  const [featured, setFeatured] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [featuredRes, offersRes] = await Promise.all([
          api('/products?limit=4&sort=featured'),
          api('/products?offers=1&limit=3'),
        ]);
        if (!live) return;
        setFeatured(featuredRes.products || []);
        setOffers(offersRes.products || []);
      } catch {
        /* the storefront still renders with empty sections */
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const brands = catalog?.brands?.length ? catalog.brands : BRAND_FALLBACK;
  const spotlight = featured[0] || null;
  const total = counts.total || 0;
  const minPrice = catalog?.priceRange?.min;

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <Sparkles size={14} /> {settings.tagline}
            </span>
            <h1>{settings.heroHeadline}</h1>
            <p className="lead">{settings.heroSubcopy}</p>
            <div className="hero-actions">
              <Link className="btn btn-gold btn-lg" to="/shop">
                Browse the showroom <ArrowRight size={17} />
              </Link>
              <a
                className="btn btn-outline btn-lg"
                href={settings.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsApp size={18} /> Enquire on WhatsApp
              </a>
            </div>
            <div className="hero-stats">
              <div>
                <strong>{total}</strong>
                <span>{total === 1 ? 'handset in the showroom' : 'handsets in the showroom'}</span>
              </div>
              <div>
                <strong>{minPrice ? usd(minPrice) : 'USD'}</strong>
                <span>Prices quoted in US dollars</span>
              </div>
              <div>
                <strong>WhatsApp</strong>
                <span>Personal viewing arrangements</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="glow" aria-hidden="true" />
            <div className="device">
              <div className="device-notch" aria-hidden="true" />
              <div className="device-screen">
                {spotlight?.primaryImage ? (
                  <img src={spotlight.primaryImage} alt={spotlight.name} />
                ) : (
                  <PhoneArt
                    name={spotlight?.name || 'Dumisani Mobiles'}
                    brandLabel={spotlight?.brandLabel || 'DM'}
                    storage={spotlight?.storage || ''}
                    variant="hero"
                  />
                )}
              </div>
            </div>
            {spotlight ? (
              <Link className="hero-ticket" to={`/phones/${spotlight.slug}`}>
                <span className="hero-ticket-label">In the spotlight</span>
                <span className="hero-ticket-name">{spotlight.name}</span>
                <span className="hero-ticket-price">{usd(spotlight.effectivePrice)}</span>
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <div className="container trust-grid">
          <div className="trust-item">
            <ShieldCheck size={20} />
            <div>
              <strong>Inspected before listing</strong>
              <span>Condition and specifications stated honestly on every phone.</span>
            </div>
          </div>
          <div className="trust-item">
            <BadgeCheck size={20} />
            <div>
              <strong>Prices in USD</strong>
              <span>Clear, upfront pricing — no hidden fees or online payments.</span>
            </div>
          </div>
          <div className="trust-item">
            <WhatsApp size={20} />
            <div>
              <strong>WhatsApp-first service</strong>
              <span>Speak to a person, arrange a viewing, collect in person.</span>
            </div>
          </div>
          <div className="trust-item">
            <Clock size={20} />
            <div>
              <strong>Availability you can trust</strong>
              <span>Each listing shows whether it is available, reserved or sold.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Featured handsets</span>
              <h2>Selected from the showroom</h2>
            </div>
            <Link className="link-more" to="/shop">
              View all phones <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="product-grid">
              {[0, 1, 2, 3].map((i) => (
                <div className="skeleton skeleton-card" key={i} />
              ))}
            </div>
          ) : featured.length ? (
            <div className="product-grid">
              {featured.map((product, index) => (
                <Reveal key={product.id} delay={index * 70}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="panel empty">
              <h3>The showroom is being stocked</h3>
              <p>
                New iPhones, Samsung Galaxy handsets and other premium phones are added regularly. Message us on
                WhatsApp for what is available right now.
              </p>
              <a
                className="btn btn-gold"
                href={settings.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsApp size={17} /> Ask about availability
              </a>
            </div>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Browse by brand</span>
              <h2>Find your next handset</h2>
            </div>
          </div>
          <div className="category-grid">
            {brands.map((brand, index) => (
              <Reveal key={brand.id} delay={index * 80}>
                <Link className="category-card" to={brand.path}>
                  <span className="category-count">
                    {brand.count || 0} {brand.count === 1 ? 'phone' : 'phones'}
                  </span>
                  <span className="category-name">{brand.short || brand.label}</span>
                  <span className="category-blurb">{brand.blurb}</span>
                  <span className="category-link">
                    Explore <ArrowRight size={15} />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {offers.length ? (
        <section className="section offers-band">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">Special offers</span>
                <h2>Reduced this week</h2>
              </div>
              <Link className="link-more" to="/offers">
                All offers <ArrowRight size={15} />
              </Link>
            </div>
            <div className="product-grid">
              {offers.map((product, index) => (
                <Reveal key={product.id} delay={index * 70}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">How it works</span>
              <h2>From browsing to collection</h2>
            </div>
          </div>
          <div className="steps-grid">
            {STEPS.map((step, index) => (
              <Reveal key={step.title} delay={index * 90} className="step-card">
                <span className="step-number">{String(index + 1).padStart(2, '0')}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Reveal className="cta-band">
            <div>
              <span className="eyebrow">Talk to Dumisani Mobiles</span>
              <h2>Looking for a specific model?</h2>
              <p>
                Tell us the phone, storage and colour you want. We will confirm availability, price and arrange a
                viewing on WhatsApp.
              </p>
            </div>
            <div className="cta-actions">
              <a
                className="btn btn-gold btn-lg"
                href={settings.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsApp size={18} /> Chat on WhatsApp
              </a>
              <Link className="btn btn-ghost btn-lg" to="/contact">
                Contact details
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
