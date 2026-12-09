import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useDocumentTitle, useSite } from '../context/SiteContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import PhoneArt from '../components/PhoneArt.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ArrowRight, BadgeCheck, ChevronLeft, Clock, Info, ShieldCheck, WhatsApp } from '../components/Icons.jsx';
import { usd, stockLabel, availabilityTone } from '../lib/format.js';

function specRows(product) {
  const rows = [];
  const push = (label, value) => {
    if (value) rows.push({ label, value: String(value) });
  };
  push('Brand', product.brandLabel);
  push('Model', product.model);
  push('Storage', product.storage);
  push('Colour', product.colour);
  push('Condition', product.condition);
  for (const spec of product.specs || []) {
    if (!spec) continue;
    if (typeof spec === 'string') {
      const [label, ...rest] = spec.split(':');
      if (label && rest.length) rows.push({ label: label.trim(), value: rest.join(':').trim() });
    } else if (spec.label && spec.value) {
      rows.push({ label: String(spec.label), value: String(spec.value) });
    }
  }
  return rows;
}

export default function ProductDetail() {
  const { slug } = useParams();
  const { settings } = useSite();
  const [state, setState] = useState({ loading: true, error: '', product: null, related: [] });
  const [active, setActive] = useState(0);

  useEffect(() => {
    let live = true;
    setState({ loading: true, error: '', product: null, related: [] });
    setActive(0);
    api(`/products/${encodeURIComponent(slug)}`)
      .then((data) => {
        if (!live) return;
        setState({ loading: false, error: '', product: data.product, related: data.related || [] });
      })
      .catch((err) => {
        if (!live) return;
        setState({ loading: false, error: err.message || 'This phone could not be found.', product: null, related: [] });
      });
    return () => {
      live = false;
    };
  }, [slug]);

  useDocumentTitle(state.product ? state.product.name : 'Phone');

  const product = state.product;
  const rows = useMemo(() => (product ? specRows(product) : []), [product]);
  const images = product?.images?.length ? product.images : [];

  if (state.loading) {
    return (
      <section className="section">
        <div className="container">
          <div className="skeleton skeleton-hero" />
        </div>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState
            title="This handset is no longer listed"
            text={state.error || 'It may have been sold or removed from the showroom.'}
            actionLabel="Back to the showroom"
            actionTo="/shop"
            secondary={
              <a className="btn btn-ghost" href={settings.whatsappUrl} target="_blank" rel="noopener noreferrer">
                <WhatsApp size={17} /> Ask what is available
              </a>
            }
          />
        </div>
      </section>
    );
  }

  const sold = product.availability === 'sold';

  return (
    <>
      <section className="section" style={{ paddingBottom: 20 }}>
        <div className="container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/shop">Shop all</Link>
            <span aria-hidden="true">/</span>
            <span>{product.name}</span>
          </nav>

          <div className="detail-grid">
            <div className="gallery">
              <div className="gallery-main">
                {images.length ? (
                  <img
                    src={images[Math.min(active, images.length - 1)].url}
                    alt={`${product.name} ${product.storage} ${product.colour}`}
                  />
                ) : (
                  <PhoneArt
                    name={product.name}
                    brandLabel={product.brandLabel}
                    storage={product.storage}
                    variant="detail"
                  />
                )}
                {product.isOffer ? <span className="badge badge-offer gallery-flag">Special offer</span> : null}
              </div>
              {images.length > 1 ? (
                <div className="gallery-thumbs">
                  {images.map((image, index) => (
                    <button
                      key={image.id}
                      type="button"
                      className={`gallery-thumb ${index === active ? 'active' : ''}`}
                      onClick={() => setActive(index)}
                      aria-label={`Show photograph ${index + 1}`}
                      aria-current={index === active}
                    >
                      <img src={image.url} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="detail-info">
              <span className="eyebrow">{product.brandLabel}</span>
              <h1>{product.name}</h1>
              <div className="detail-meta">
                {product.storage ? <span className="meta-pill">{product.storage}</span> : null}
                {product.colour ? <span className="meta-pill">{product.colour}</span> : null}
                {product.condition ? <span className="meta-pill">{product.condition}</span> : null}
              </div>

              <div className="detail-price">
                <span className="price">{usd(product.effectivePrice)}</span>
                {product.isOffer && product.offerPrice ? (
                  <>
                    <span className="price-was">{usd(product.price)}</span>
                    <span className="badge badge-offer">
                      Save {usd(Math.max(0, Number(product.price) - Number(product.offerPrice)))}
                    </span>
                  </>
                ) : null}
              </div>

              <div className="detail-availability">
                <span className={`avail avail-${availabilityTone(product.availability)}`}>
                  {product.availabilityLabel}
                </span>
                <span className="muted small">
                  <Clock size={14} /> {stockLabel(product)}
                </span>
              </div>

              <p className="detail-description">{product.description}</p>

              <div className="detail-actions">
                <a
                  className="btn btn-gold btn-lg btn-block"
                  href={product.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsApp size={19} /> Enquire on WhatsApp
                </a>
                <Link className="btn btn-outline btn-block" to="/shop">
                  <ChevronLeft size={16} /> Back to the showroom
                </Link>
              </div>

              <div className="notice">
                <Info size={17} />
                <div>
                  <strong>{sold ? 'This handset has been sold' : 'Viewing and collection by WhatsApp arrangement'}</strong>
                  <p>
                    {sold
                      ? 'Message us and we will source a similar handset for you.'
                      : 'No online payments are taken. Message us to confirm availability and arrange a physical viewing before you collect.'}
                  </p>
                </div>
              </div>

              <div className="detail-trust">
                <span>
                  <ShieldCheck size={16} /> Inspected before listing
                </span>
                <span>
                  <BadgeCheck size={16} /> Honest specifications
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 10 }}>
        <div className="container">
          <div className="detail-columns">
            <div className="panel">
              <h2 className="panel-title">Specifications</h2>
              <dl className="spec-list">
                {rows.map((row) => (
                  <div className="spec-row" key={`${row.label}-${row.value}`}>
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="panel">
              <h2 className="panel-title">Enquire about this phone</h2>
              <p className="muted">
                Your WhatsApp message is prepared for you with the phone name, storage, price and availability
                included. Send it as-is, or add anything you would like to ask.
              </p>
              <pre className="message-preview">{product.whatsappMessage}</pre>
              <a
                className="btn btn-gold btn-block"
                href={product.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsApp size={18} /> Open WhatsApp
              </a>
              <p className="small muted" style={{ marginTop: 12 }}>
                Business number {settings.whatsapp}
              </p>
            </div>
          </div>
        </div>
      </section>

      {state.related.length ? (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">You may also like</span>
                <h2>More from the showroom</h2>
              </div>
              <Link className="link-more" to="/shop">
                View all <ArrowRight size={15} />
              </Link>
            </div>
            <div className="product-grid">
              {state.related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
