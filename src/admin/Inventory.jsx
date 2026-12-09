import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { usd } from '../lib/format.js';

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [threshold, setThreshold] = useState(2);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState({});

  const load = useCallback(async () => {
    try {
      const [res, overview] = await Promise.all([api('/admin/products'), api('/admin/overview')]);
      setProducts(res.products);
      setThreshold(overview.settings?.lowStockThreshold ?? 2);
      setLoading(false);
    } catch (err) {
      setError(err.message || 'Inventory could not be loaded.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const change = (id, key, value) => {
    setDraft((prev) => ({ ...prev, [id]: { ...(prev[id] || {}), [key]: value } }));
  };

  const save = async (product) => {
    const patch = draft[product.id] || {};
    setSavingId(product.id);
    setError('');
    setNotice('');
    try {
      await api(`/admin/products/${product.id}/inventory`, {
        method: 'PATCH',
        body: {
          stock: patch.stock !== undefined ? Number(patch.stock) : product.stock,
          availability: patch.availability || product.availability,
        },
      });
      setNotice(`${product.name} inventory updated.`);
      setDraft((prev) => ({ ...prev, [product.id]: {} }));
      await load();
    } catch (err) {
      setError(err.message || 'That inventory change could not be saved.');
    } finally {
      setSavingId('');
    }
  };

  const units = products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
  const value = products
    .filter((p) => p.availability !== 'sold')
    .reduce((sum, p) => sum + (p.isOffer && p.offerPrice ? p.offerPrice : p.price) * (Number(p.stock) || 0), 0);
  const low = products.filter((p) => p.status === 'published' && Number(p.stock) <= threshold);

  return (
    <div className="admin-stack">
      <div className="admin-mini-stats">
        <div>
          <span>Listings</span>
          <strong>{products.length}</strong>
        </div>
        <div>
          <span>Units in stock</span>
          <strong>{units}</strong>
        </div>
        <div>
          <span>Stock value</span>
          <strong>{usd(value)}</strong>
        </div>
        <div className={low.length ? 'warn' : ''}>
          <span>Low stock</span>
          <strong>{low.length}</strong>
        </div>
      </div>

      {notice ? <p className="admin-notice">{notice}</p> : null}
      {error ? <p className="admin-error">{error}</p> : null}

      {loading ? (
        <div className="admin-loading">
          <span className="admin-spinner" aria-hidden="true" /> Loading inventory…
        </div>
      ) : products.length === 0 ? (
        <div className="admin-panel admin-empty">
          <h2>Nothing in stock yet</h2>
          <p>Add a phone and set how many units you hold. Availability updates the website instantly.</p>
          <Link className="admin-btn admin-btn-gold" to="/admin/products/new">
            Add new phone
          </Link>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Phone</th>
                <th>Units</th>
                <th>Availability</th>
                <th>Status</th>
                <th className="admin-col-actions">Update</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const patch = draft[product.id] || {};
                const stockValue = patch.stock !== undefined ? patch.stock : product.stock;
                const availability = patch.availability || product.availability;
                const dirty = Object.keys(patch).length > 0;
                return (
                  <tr key={product.id} className={Number(stockValue) <= threshold ? 'low-stock' : ''}>
                    <td>
                      <strong>{product.name}</strong>
                      <span className="admin-muted">
                        {[product.brandLabel, product.storage].filter(Boolean).join(' · ')}
                      </span>
                    </td>
                    <td>
                      <input
                        className="admin-input admin-input-num"
                        type="number"
                        min="0"
                        step="1"
                        value={stockValue}
                        onChange={(event) => change(product.id, 'stock', event.target.value)}
                        aria-label={`Units in stock for ${product.name}`}
                      />
                    </td>
                    <td>
                      <select
                        className="admin-input"
                        value={availability}
                        onChange={(event) => change(product.id, 'availability', event.target.value)}
                        aria-label={`Availability for ${product.name}`}
                      >
                        <option value="available">Available</option>
                        <option value="reserved">Reserved</option>
                        <option value="sold">Sold</option>
                      </select>
                    </td>
                    <td>
                      <span className={`admin-pill admin-pill-${product.status}`}>
                        {product.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="admin-col-actions">
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm admin-btn-gold"
                        onClick={() => save(product)}
                        disabled={!dirty || savingId === product.id}
                      >
                        {savingId === product.id ? 'Saving…' : 'Save'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
