import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { usd, dateTimeLabel } from '../lib/format.js';

const PAYMENTS = ['Cash', 'EcoCash', 'Bank transfer', 'Card', 'Mobile money'];

export default function Sales() {
  const [state, setState] = useState({ loading: true, sales: [], totals: { count: 0, revenue: 0, units: 0 } });
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    productId: '',
    productName: '',
    salePrice: '',
    quantity: 1,
    buyerName: '',
    buyerPhone: '',
    paymentMethod: 'Cash',
    notes: '',
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    try {
      const [salesRes, productsRes] = await Promise.all([api('/admin/sales'), api('/admin/products')]);
      setState({ loading: false, sales: salesRes.sales, totals: salesRes.totals });
      setProducts(productsRes.products);
    } catch (err) {
      setError(err.message || 'Sales records could not be loaded.');
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sellable = useMemo(
    () => products.filter((p) => p.status === 'published' && Number(p.stock) > 0),
    [products],
  );

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const chooseProduct = (event) => {
    const id = event.target.value;
    const product = products.find((p) => p.id === id);
    setForm((prev) => ({
      ...prev,
      productId: id,
      productName: product?.name || '',
      salePrice: product ? (product.isOffer && product.offerPrice ? product.offerPrice : product.price) : '',
    }));
  };

  const record = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      await api('/admin/sales', {
        method: 'POST',
        body: {
          productId: form.productId || null,
          productName: form.productName,
          salePrice: Number(form.salePrice),
          quantity: Number(form.quantity) || 1,
          buyerName: form.buyerName,
          buyerPhone: form.buyerPhone,
          paymentMethod: form.paymentMethod,
          notes: form.notes,
        },
      });
      setNotice('Sale recorded and stock updated.');
      setForm({
        productId: '',
        productName: '',
        salePrice: '',
        quantity: 1,
        buyerName: '',
        buyerPhone: '',
        paymentMethod: 'Cash',
        notes: '',
      });
      await load();
    } catch (err) {
      setError(err.message || 'That sale could not be recorded.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (sale) => {
    if (!window.confirm(`Delete the sale record for ${sale.productName}?`)) return;
    setBusyId(sale.id);
    try {
      await api(`/admin/sales/${sale.id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message || 'That sale could not be deleted.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="admin-stack">
      <div className="admin-mini-stats">
        <div>
          <span>Sales recorded</span>
          <strong>{state.totals.count}</strong>
        </div>
        <div>
          <span>Units sold</span>
          <strong>{state.totals.units}</strong>
        </div>
        <div>
          <span>Total value</span>
          <strong>{usd(state.totals.revenue)}</strong>
        </div>
      </div>

      {notice ? <p className="admin-notice">{notice}</p> : null}
      {error ? <p className="admin-error">{error}</p> : null}

      <section className="admin-panel">
        <h2>Record a sale</h2>
        <p className="admin-hint">
          Recording a sale reduces the stock of the selected phone and marks it sold when the last unit leaves the
          showroom.
        </p>
        <form className="admin-form" onSubmit={record}>
          <div className="admin-field-row">
            <label className="admin-field">
              <span>Phone sold</span>
              <select value={form.productId} onChange={chooseProduct} required>
                <option value="">Choose from stock…</option>
                {sellable.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} — {product.storage || 'no storage'} ({product.stock} in stock)
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Sale price in USD</span>
              <input type="number" min="0" step="0.01" value={form.salePrice} onChange={set('salePrice')} required />
            </label>
            <label className="admin-field">
              <span>Quantity</span>
              <input type="number" min="1" step="1" value={form.quantity} onChange={set('quantity')} />
            </label>
          </div>
          <div className="admin-field-row">
            <label className="admin-field">
              <span>Buyer name</span>
              <input value={form.buyerName} onChange={set('buyerName')} placeholder="Optional" maxLength={80} />
            </label>
            <label className="admin-field">
              <span>Buyer phone</span>
              <input value={form.buyerPhone} onChange={set('buyerPhone')} placeholder="Optional" maxLength={40} />
            </label>
            <label className="admin-field">
              <span>Payment method</span>
              <select value={form.paymentMethod} onChange={set('paymentMethod')}>
                {PAYMENTS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="admin-field">
            <span>Notes</span>
            <textarea rows={2} value={form.notes} onChange={set('notes')} maxLength={1000} placeholder="Optional" />
          </label>
          <button type="submit" className="admin-btn admin-btn-gold" disabled={saving}>
            {saving ? 'Saving…' : 'Record sale'}
          </button>
        </form>
      </section>

      {state.loading ? (
        <div className="admin-loading">
          <span className="admin-spinner" aria-hidden="true" /> Loading sales…
        </div>
      ) : state.sales.length === 0 ? (
        <div className="admin-panel admin-empty">
          <h2>No sales recorded yet</h2>
          <p>Record each completed sale here to keep your stock and revenue figures accurate.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Phone</th>
                <th>Buyer</th>
                <th>Payment</th>
                <th>Qty</th>
                <th>Value</th>
                <th className="admin-col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.sales.map((sale) => (
                <tr key={sale.id}>
                  <td className="admin-muted">{dateTimeLabel(sale.soldAt)}</td>
                  <td>
                    <strong>{sale.productName}</strong>
                    {sale.storage ? <span className="admin-muted">{sale.storage}</span> : null}
                  </td>
                  <td>
                    {sale.buyerName || '—'}
                    {sale.buyerPhone ? <span className="admin-muted">{sale.buyerPhone}</span> : null}
                  </td>
                  <td>{sale.paymentMethod}</td>
                  <td>{sale.quantity}</td>
                  <td>
                    <strong>{usd(sale.salePrice)}</strong>
                  </td>
                  <td className="admin-col-actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn-sm admin-btn-danger"
                      onClick={() => remove(sale)}
                      disabled={busyId === sale.id}
                    >
                      Delete
                    </button>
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
