import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { usd, dateTimeLabel } from '../lib/format.js';

function Stat({ label, value, hint, tone }) {
  return (
    <div className={`admin-stat ${tone ? `admin-stat-${tone}` : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint ? <em>{hint}</em> : null}
    </div>
  );
}

export default function Overview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [demoBusy, setDemoBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api('/admin/overview');
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message || 'The dashboard could not be loaded.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleDemo = async () => {
    if (!data) return;
    setDemoBusy(true);
    try {
      if (data.demoLoaded) {
        await api('/admin/demo-data', { method: 'DELETE' });
      } else {
        await api('/admin/demo-data', { method: 'POST' });
      }
      await load();
    } catch (err) {
      setError(err.message || 'That action could not be completed.');
    } finally {
      setDemoBusy(false);
    }
  };

  if (error) return <p className="admin-error">{error}</p>;
  if (!data) {
    return (
      <div className="admin-loading">
        <span className="admin-spinner" aria-hidden="true" /> Loading statistics…
      </div>
    );
  }

  const s = data.stats;
  const emptyCatalogue = s.totalProducts === 0;

  return (
    <div className="admin-stack">
      {emptyCatalogue ? (
        <section className="admin-panel admin-welcome">
          <h2>Welcome to your showroom dashboard</h2>
          <p>
            The catalogue is empty, so nothing is showing on the public website yet. Add your first phone with real
            photographs, specifications and your own price — it appears on the website the moment you publish it.
          </p>
          <div className="admin-row">
            <Link className="admin-btn admin-btn-gold" to="/admin/products/new">
              Add your first phone
            </Link>
            <a className="admin-btn" href="/" target="_blank" rel="noopener noreferrer">
              Preview the website
            </a>
          </div>
          <p className="admin-hint">
            Want to see how the showroom looks before adding real stock? You can load a sample catalogue of example
            phones, then remove it in one click before going live. Sample phones are clearly marked and are not real
            stock.
          </p>
          <button type="button" className="admin-btn admin-btn-sm" onClick={toggleDemo} disabled={demoBusy}>
            {demoBusy ? 'Working…' : 'Load sample catalogue for preview'}
          </button>
        </section>
      ) : null}

      <section className="admin-stats">
        <Stat label="Phones listed" value={s.totalProducts} hint={`${s.published} published · ${s.drafts} drafts`} />
        <Stat label="Available now" value={s.available} hint={`${s.reserved} reserved · ${s.sold} sold`} />
        <Stat label="Units in stock" value={s.unitsInStock} hint={`Stock value ${usd(s.stockValue)}`} tone="gold" />
        <Stat label="New enquiries" value={s.newEnquiries} hint={`${s.totalEnquiries} total enquiries`} tone={s.newEnquiries ? 'alert' : ''} />
        <Stat label="Sales recorded" value={s.salesCount} hint={`${usd(s.revenue)} revenue`} tone="gold" />
        <Stat label="Revenue last 30 days" value={usd(s.revenue30)} hint={`${s.offers} special offers live`} />
      </section>

      <div className="admin-columns">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Latest enquiries</h2>
            <Link to="/admin/enquiries" className="admin-link">
              View all
            </Link>
          </div>
          {data.recentEnquiries.length ? (
            <ul className="admin-list">
              {data.recentEnquiries.map((enquiry) => (
                <li key={enquiry.id}>
                  <div>
                    <strong>{enquiry.name}</strong>
                    <span>{enquiry.productName || 'General enquiry'}</span>
                    <em>{enquiry.message}</em>
                  </div>
                  <div className="admin-list-meta">
                    <span className={`admin-pill admin-pill-${enquiry.status}`}>{enquiry.status}</span>
                    <time>{dateTimeLabel(enquiry.createdAt)}</time>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-muted">No enquiries yet. Enquiries arrive here as soon as customers send them.</p>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Low stock</h2>
            <Link to="/admin/inventory" className="admin-link">
              Manage inventory
            </Link>
          </div>
          {data.lowStock.length ? (
            <ul className="admin-list">
              {data.lowStock.map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.storage || '—'}</span>
                  </div>
                  <div className="admin-list-meta">
                    <span className={`admin-pill admin-pill-${item.availability}`}>{item.stock} in stock</span>
                    <Link className="admin-link" to={`/admin/products/${item.id}/edit`}>
                      Restock
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-muted">Every listed phone has healthy stock.</p>
          )}
        </section>
      </div>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>Recent sales</h2>
          <Link to="/admin/sales" className="admin-link">
            Record a sale
          </Link>
        </div>
        {data.recentSales.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Phone</th>
                  <th>Buyer</th>
                  <th>Price</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.recentSales.map((sale) => (
                  <tr key={sale.id}>
                    <td>
                      {sale.productName}
                      {sale.storage ? <span className="admin-muted"> · {sale.storage}</span> : null}
                    </td>
                    <td>{sale.buyerName || '—'}</td>
                    <td>{usd(sale.salePrice)}</td>
                    <td>{dateTimeLabel(sale.soldAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="admin-muted">No sales recorded yet. Sales you record will update stock automatically.</p>
        )}
      </section>

      {!emptyCatalogue ? (
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Sample catalogue</h2>
          </div>
          <p className="admin-muted">
            {data.demoLoaded
              ? 'The sample catalogue is currently loaded so you can preview the layout. Remove it before going live so only your real stock is shown.'
              : 'Sample phones are not loaded. Only your own catalogue is on the website.'}
          </p>
          <button type="button" className="admin-btn admin-btn-sm" onClick={toggleDemo} disabled={demoBusy}>
            {demoBusy ? 'Working…' : data.demoLoaded ? 'Remove sample catalogue' : 'Load sample catalogue for preview'}
          </button>
        </section>
      ) : null}
    </div>
  );
}
