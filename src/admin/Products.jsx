import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, query } from '../lib/api.js';
import { usd, dateLabel } from '../lib/format.js';

export function productPayload(product, overrides = {}) {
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
    stock: product.stock ?? 0,
    availability: product.availability,
    status: product.status,
    featured: Boolean(product.featured),
    specs: product.specs || [],
    ...overrides,
  };
}

export default function Products() {
  const [state, setState] = useState({ loading: true, products: [], counts: { all: 0, published: 0, draft: 0 } });
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const res = await api(`/admin/products${query({ status, q: search })}`);
      setState({ loading: false, products: res.products, counts: res.counts });
      setError('');
    } catch (err) {
      setState((prev) => ({ ...prev, loading: false }));
      setError(err.message || 'The catalogue could not be loaded.');
    }
  }, [status, search]);

  useEffect(() => {
    const timer = setTimeout(load, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  const toggleStatus = async (product) => {
    setBusyId(product.id);
    setError('');
    setNotice('');
    try {
      const next = product.status === 'published' ? 'draft' : 'published';
      await api(`/admin/products/${product.id}`, {
        method: 'PUT',
        body: productPayload(product, { status: next }),
      });
      setNotice(
        next === 'published'
          ? `${product.name} is now live on the website.`
          : `${product.name} was moved back to drafts and is hidden from the website.`,
      );
      await load();
    } catch (err) {
      setError(err.message || 'That change could not be saved.');
    } finally {
      setBusyId('');
    }
  };

  const toggleOffer = async (product) => {
    setBusyId(product.id);
    setError('');
    setNotice('');
    try {
      const offerPrice = product.offerPrice || Math.round(Number(product.price) * 0.9 * 100) / 100;
      await api(`/admin/products/${product.id}`, {
        method: 'PUT',
        body: productPayload(product, { isOffer: !product.isOffer, offerPrice }),
      });
      setNotice(
        !product.isOffer
          ? `${product.name} now shows as a special offer${product.offerPrice ? '' : ` at ${usd(offerPrice)} — edit the price to adjust it`}.`
          : `${product.name} is no longer flagged as a special offer.`,
      );
      await load();
    } catch (err) {
      setError(err.message || 'That change could not be saved.');
    } finally {
      setBusyId('');
    }
  };

  const remove = async (product) => {
    const sure = window.confirm(
      `Delete ${product.name} permanently?\n\nIts photographs will be removed too. This cannot be undone.`,
    );
    if (!sure) return;
    setBusyId(product.id);
    setError('');
    try {
      await api(`/admin/products/${product.id}`, { method: 'DELETE' });
      setNotice(`${product.name} was deleted.`);
      await load();
    } catch (err) {
      setError(err.message || 'That phone could not be deleted.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <div className="admin-tabs">
          {[
            { id: 'all', label: `All (${state.counts.all})` },
            { id: 'published', label: `Published (${state.counts.published})` },
            { id: 'draft', label: `Drafts (${state.counts.draft})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`admin-tab ${status === tab.id ? 'active' : ''}`}
              onClick={() => setStatus(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="admin-toolbar-right">
          <input
            className="admin-input admin-search"
            placeholder="Search name, model, storage…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search products"
          />
          <Link className="admin-btn admin-btn-gold" to="/admin/products/new">
            Add new phone
          </Link>
        </div>
      </div>

      {notice ? <p className="admin-notice">{notice}</p> : null}
      {error ? <p className="admin-error">{error}</p> : null}

      {state.loading ? (
        <div className="admin-loading">
          <span className="admin-spinner" aria-hidden="true" /> Loading catalogue…
        </div>
      ) : state.products.length === 0 ? (
        <div className="admin-panel admin-empty">
          <h2>No phones here yet</h2>
          <p>
            {search || status !== 'all'
              ? 'Nothing matches this filter. Try a different search or status.'
              : 'Add your first phone with photographs, specifications and price. It appears on the website as soon as you publish it.'}
          </p>
          <Link className="admin-btn admin-btn-gold" to="/admin/products/new">
            Add new phone
          </Link>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table admin-table-products">
            <thead>
              <tr>
                <th>Phone</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Availability</th>
                <th>Status</th>
                <th>Updated</th>
                <th className="admin-col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.products.map((product) => (
                <tr key={product.id} className={busyId === product.id ? 'busy' : ''}>
                  <td>
                    <div className="admin-product-cell">
                      <div className="admin-thumb">
                        {product.images?.[0] ? (
                          <img src={product.images[0].url} alt="" loading="lazy" />
                        ) : (
                          <span>{(product.brandLabel || 'DM').slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>
                      <div>
                        <strong>{product.name}</strong>
                        <span>
                          {[product.brandLabel, product.storage, product.colour].filter(Boolean).join(' · ')}
                        </span>
                        {product.isSample ? <em className="admin-pill admin-pill-sample">sample</em> : null}
                        {product.isOffer ? <em className="admin-pill admin-pill-offer">offer</em> : null}
                      </div>
                    </div>
                  </td>
                  <td>
                    {product.isOffer && product.offerPrice ? (
                      <>
                        <strong>{usd(product.offerPrice)}</strong>
                        <span className="admin-muted admin-strike">{usd(product.price)}</span>
                      </>
                    ) : (
                      <strong>{usd(product.price)}</strong>
                    )}
                  </td>
                  <td>{product.stock}</td>
                  <td>
                    <span className={`admin-pill admin-pill-${product.availability}`}>
                      {product.availabilityLabel}
                    </span>
                  </td>
                  <td>
                    <span className={`admin-pill admin-pill-${product.status}`}>
                      {product.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="admin-muted">{dateLabel(product.updatedAt)}</td>
                  <td className="admin-col-actions">
                    <div className="admin-row-actions">
                      <Link className="admin-btn admin-btn-sm" to={`/admin/products/${product.id}/edit`}>
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm"
                        onClick={() => toggleStatus(product)}
                        disabled={busyId === product.id}
                      >
                        {product.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm"
                        onClick={() => toggleOffer(product)}
                        disabled={busyId === product.id}
                      >
                        {product.isOffer ? 'Remove offer' : 'Make offer'}
                      </button>
                      {product.status === 'published' ? (
                        <a
                          className="admin-btn admin-btn-sm"
                          href={`/phones/${product.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View
                        </a>
                      ) : null}
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm admin-btn-danger"
                        onClick={() => remove(product)}
                        disabled={busyId === product.id}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
