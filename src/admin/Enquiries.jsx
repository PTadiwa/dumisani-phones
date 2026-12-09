import { useCallback, useEffect, useState } from 'react';
import { api, query } from '../lib/api.js';
import { dateTimeLabel } from '../lib/format.js';

const STATUSES = [
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'closed', label: 'Closed' },
];

function waLink(phone) {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  return digits ? `https://wa.me/${digits}` : null;
}

export default function Enquiries() {
  const [state, setState] = useState({ loading: true, enquiries: [], counts: {} });
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api(`/admin/enquiries${query({ status, q: search })}`);
      setState({ loading: false, enquiries: res.enquiries, counts: res.counts || {} });
    } catch (err) {
      setError(err.message || 'Enquiries could not be loaded.');
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, [status, search]);

  useEffect(() => {
    const timer = setTimeout(load, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  const setStatusFor = async (enquiry, next) => {
    setBusyId(enquiry.id);
    setError('');
    try {
      await api(`/admin/enquiries/${enquiry.id}`, { method: 'PATCH', body: { status: next } });
      await load();
    } catch (err) {
      setError(err.message || 'That enquiry could not be updated.');
    } finally {
      setBusyId('');
    }
  };

  const remove = async (enquiry) => {
    if (!window.confirm(`Delete the enquiry from ${enquiry.name}?`)) return;
    setBusyId(enquiry.id);
    try {
      await api(`/admin/enquiries/${enquiry.id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message || 'That enquiry could not be deleted.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <div className="admin-tabs">
          {[{ id: 'all', label: `All (${state.counts.all ?? 0})` }]
            .concat(STATUSES.map((s) => ({ id: s.id, label: `${s.label} (${state.counts[s.id] ?? 0})` })))
            .map((tab) => (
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
        <input
          className="admin-input admin-search"
          placeholder="Search name, phone, phone model…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search enquiries"
        />
      </div>

      {error ? <p className="admin-error">{error}</p> : null}

      {state.loading ? (
        <div className="admin-loading">
          <span className="admin-spinner" aria-hidden="true" /> Loading enquiries…
        </div>
      ) : state.enquiries.length === 0 ? (
        <div className="admin-panel admin-empty">
          <h2>No enquiries yet</h2>
          <p>
            Messages sent through the website contact form appear here. Customers who tap “Enquire on WhatsApp” contact
            you directly on your phone.
          </p>
        </div>
      ) : (
        <div className="admin-stack">
          {state.enquiries.map((enquiry) => {
            const link = waLink(enquiry.phone);
            return (
              <article key={enquiry.id} className={`admin-panel admin-enquiry admin-enquiry-${enquiry.status}`}>
                <header>
                  <div>
                    <strong>{enquiry.name}</strong>
                    <span className={`admin-pill admin-pill-${enquiry.status}`}>{enquiry.status}</span>
                  </div>
                  <span className="admin-muted">{dateTimeLabel(enquiry.createdAt)}</span>
                </header>
                <dl>
                  <div>
                    <dt>Phone</dt>
                    <dd>{enquiry.phone || '—'}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{enquiry.email || '—'}</dd>
                  </div>
                  <div>
                    <dt>Phone of interest</dt>
                    <dd>{enquiry.productName || 'General enquiry'}</dd>
                  </div>
                </dl>
                <p className="admin-enquiry-message">{enquiry.message}</p>
                {enquiry.notes ? <p className="admin-hint">Note: {enquiry.notes}</p> : null}
                <div className="admin-row">
                  {link ? (
                    <a className="admin-btn admin-btn-sm" href={link} target="_blank" rel="noopener noreferrer">
                      Reply on WhatsApp
                    </a>
                  ) : null}
                  {STATUSES.filter((s) => s.id !== enquiry.status).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="admin-btn admin-btn-sm"
                      onClick={() => setStatusFor(enquiry, s.id)}
                      disabled={busyId === enquiry.id}
                    >
                      Mark {s.label.toLowerCase()}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="admin-btn admin-btn-sm admin-btn-danger"
                    onClick={() => remove(enquiry)}
                    disabled={busyId === enquiry.id}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
