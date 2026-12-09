import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { usd } from '../lib/format.js';

function payload(product, overrides) {
  return {
    name: product.name,
    brand: product.brand,
    model: product.model || '',
    storage: product.storage || '',
    colour: product.colour || '',
    condition: product.condition || '',
    description: product.description || '',
    price: product.price,
    offerPrice: product.offerPrice ?? '',
    isOffer: Boolean(product.isOffer),
    stock: product.stock,
    availability: product.availability,
    status: product.status,
    featured: Boolean(product.featured),
    specs: product.specs || [],
    ...overrides,
  };
}

export default function Offers() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [prices, setPrices] = useState({});

  const load = useCallback(async () => {
    try {
      const res = await api('/admin/products');
      setProducts(res.products);
      setLoading(false);
    } catch (err) {
      setError(err.message || 'Products could not be loaded.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const offers = products.filter((p) => p.isOffer);
  const others = products.filter((p) => !p.isOffer);

  const saveOffer = async (product, isOffer, offerPrice) => {
    setBusyId(product.id);
    setError('');
    setNotice('');
    try {
      await api(`/admin/products/${product.id}`, {
        method: 'PUT',
        body: payload(product, { isOffer, offerPrice: offerPrice === '' ? null : Number(offerPrice) }),
      });
      setNotice(
        isOffer
          ? `${product.name} is on the Special Offers page.`
          : `${product.name} was removed from Special Offers.`,
      );
      setPrices((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      await load();
    } catch (err) {
      setError(err.message || 'That offer could not be saved.');
    } finally {
      setBusyId('');
    }
  };

  const addOffer = (product) => {
    const suggested = Math.round(Number(product.price) * 0.9 * 100) / 100;
    saveOffer(product, true, suggested);
  };

  return (
    <div className="admin-stack">
      <div className="admin-page-head">
        <div>
          <h1>Special offers</h1>
          <p>
            Flag phones here to show them on the Special Offers page with a highlighted price. The original price stays
            visible as a strikethrough.
          </p>
        </div>
        <Link className="admin-btn" to="/admin/products/new">
          Add new phone
        </Link>
      </div>

      {notice ? <p className="admin-notice">{notice}</p> : null}
      {error ? <p className="admin-error">{error}</p> : null}

      {loading ? (
        <div className="admin-loading">
          <span className="admin-spinner" aria-hidden="true" /> Loading offers…
        </div>
      ) : (
        <>
          <section className="admin-panel">
            <h2>Current offers ({offers.length})</h2>
            {offers.length === 0 ? (
              <p className="admin-hint">No phones are on offer right now. Add one from the list below.</p>
            ) : (
              <div className="admin-stack">
                {offers.map((product) => (
                  <div key={product.id} className="admin-offer-row">
                    <div className="admin-thumb">
                      {product.images?.[0] ? <img src={product.images[0].url} alt="" /> : <span>DM</span>}
                    </div>
                    <div className="admin-offer-info">
                      <strong>{product.name}</strong>
                      <span className="admin-muted">
                        {[product.brandLabel, product.storage, product.condition].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                    <div className="admin-offer-price">
                      <span className="admin-strike">{usd(product.price)}</span>
                      <input
                        className="admin-input admin-input-num"
                        type="number"
                        min="0"
                        step="0.01"
                        value={prices[product.id] ?? product.offerPrice ?? ''}
                        onChange={(event) =>
                          setPrices((prev) => ({ ...prev, [product.id]: event.target.value }))
                        }
                        aria-label={`Offer price for ${product.name}`}
                      />
                    </div>
                    <div className="admin-row">
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm admin-btn-gold"
                        onClick={() =>
                          saveOffer(product, true, prices[product.id] ?? product.offerPrice ?? product.price)
                        }
                        disabled={busyId === product.id}
                      >
                        Save price
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm"
                        onClick={() => saveOffer(product, false, '')}
                        disabled={busyId === product.id}
                      >
                        End offer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="admin-panel">
            <h2>Add an offer</h2>
            {others.length === 0 ? (
              <p className="admin-hint">Every phone is already on offer.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Phone</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th className="admin-col-actions">Offer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {others.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <strong>{product.name}</strong>
                          <span className="admin-muted">
                            {[product.brandLabel, product.storage].filter(Boolean).join(' · ')}
                          </span>
                        </td>
                        <td>{usd(product.price)}</td>
                        <td>
                          <span className={`admin-pill admin-pill-${product.status}`}>
                            {product.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td className="admin-col-actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn-sm"
                            onClick={() => addOffer(product)}
                            disabled={busyId === product.id}
                          >
                            Put on offer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
