import { Link } from 'react-router-dom';
import PhoneArt from './PhoneArt.jsx';
import { WhatsApp } from './Icons.jsx';
import { usd, stockLabel, availabilityTone } from '../lib/format.js';

export default function ProductCard({ product }) {
  const alt = [product.name, product.storage, product.colour].filter(Boolean).join(' ');
  return (
    <article className="card">
      <Link to={`/phones/${product.slug}`} className="card-media" aria-label={`View ${product.name}`}>
        {product.primaryImage ? (
          <img src={product.primaryImage} alt={alt} loading="lazy" decoding="async" />
        ) : (
          <PhoneArt name={product.name} brandLabel={product.brandLabel} storage={product.storage} />
        )}
        <div className="card-flags">
          <span className="badge badge-brand">{product.brandLabel}</span>
          {product.isOffer ? (
            <span className="badge badge-offer">Special offer</span>
          ) : product.isSample ? (
            <span className="badge badge-sample">Sample</span>
          ) : null}
        </div>
      </Link>
      <div className="card-body">
        <h3 className="card-title">
          <Link to={`/phones/${product.slug}`}>{product.name}</Link>
        </h3>
        <div className="card-meta">
          {product.storage ? <span>{product.storage}</span> : null}
          {product.colour ? <span>{product.colour}</span> : null}
          {product.condition ? <span>{product.condition}</span> : null}
        </div>
        <span className={`avail avail-${availabilityTone(product.availability)}`}>{stockLabel(product)}</span>
        <div className="price-row">
          <span className="price">{usd(product.effectivePrice)}</span>
          {product.isOffer && product.offerPrice ? (
            <span className="price-was">{usd(product.price)}</span>
          ) : null}
        </div>
        <div className="card-actions">
          <Link className="btn btn-outline btn-sm" to={`/phones/${product.slug}`}>
            View details
          </Link>
          <a
            className="btn btn-gold btn-sm btn-icon"
            href={product.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Enquire about ${product.name} on WhatsApp`}
            title="Enquire on WhatsApp"
          >
            <WhatsApp size={17} />
          </a>
        </div>
      </div>
    </article>
  );
}
