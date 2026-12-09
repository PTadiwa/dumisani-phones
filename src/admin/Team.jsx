import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { dateTimeLabel } from '../lib/format.js';

function statusOf(invitation) {
  if (invitation.acceptedAt) return { label: 'Accepted', tone: 'ok' };
  if (invitation.revokedAt) return { label: 'Cancelled', tone: 'muted' };
  if (new Date(invitation.expiresAt).getTime() <= Date.now()) return { label: 'Expired', tone: 'muted' };
  return { label: 'Awaiting sign-up', tone: 'pending' };
}

function resetStatus(request) {
  if (request.status === 'used') return { label: 'Closed', tone: 'muted' };
  if (request.status === 'approved') {
    if (request.expiresAt && new Date(request.expiresAt).getTime() <= Date.now()) {
      return { label: 'Link expired', tone: 'muted' };
    }
    return { label: 'Link issued', tone: 'ok' };
  }
  return { label: 'Awaiting approval', tone: 'pending' };
}

export default function Team() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', email: '' });
  const [errors, setErrors] = useState({});
  const [issued, setIssued] = useState(null);

  const load = useCallback(async () => {
    try {
      const next = await api('/admin/team');
      setData(next);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load the administration team.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const invite = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setErrors({});
    const found = {};
    if (!form.email.trim()) found.email = 'Enter the email address to invite.';
    else if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(form.email.trim())) found.email = 'Enter a valid email address.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      const result = await api('/admin/invitations', { method: 'POST', body: form });
      const link = `${window.location.origin}${result.link}`;
      setIssued({ link, email: result.invitation.email });
      setNotice(result.message);
      setForm({ name: '', email: '' });
      await load();
    } catch (err) {
      setErrors(err.fields || {});
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const act = async (path, successFallback) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await api(path, { method: 'POST' });
      if (result?.link) setIssued({ link: `${window.location.origin}${result.link}`, email: result.request?.email });
      setNotice(result?.message || successFallback);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!issued?.link) return;
    try {
      await navigator.clipboard.writeText(issued.link);
      setNotice('Invitation link copied to your clipboard.');
    } catch {
      setNotice('Select the link above and copy it manually.');
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <span className="admin-spinner" aria-hidden="true" />
      </div>
    );
  }

  const administrators = data?.administrators || [];
  const invitations = data?.invitations || [];
  const resetRequests = data?.resetRequests || [];
  const registrationOpen = administrators.length === 0;

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <h1>Team &amp; access</h1>
          <p>
            Administrator accounts are never created by the public. Invite a colleague below and share
            the one-time link privately — it expires in 72 hours and only works for the invited address.
          </p>
        </div>
        <span className={`admin-pill ${registrationOpen ? 'tone-pending' : 'tone-ok'}`}>
          {registrationOpen ? 'Public sign-up open (first admin)' : 'Public sign-up closed'}
        </span>
      </header>

      {notice ? <p className="admin-notice">{notice}</p> : null}
      {error ? <p className="admin-error">{error}</p> : null}

      {issued ? (
        <div className="admin-card admin-issued">
          <div>
            <strong>One-time link for {issued.email}</strong>
            <p>Send this privately. Anyone holding it can create that administrator account until it expires.</p>
          </div>
          <code>{issued.link}</code>
          <div className="admin-row-actions">
            <button type="button" className="admin-btn admin-btn-gold" onClick={copy}>
              Copy link
            </button>
            <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setIssued(null)}>
              Done
            </button>
          </div>
        </div>
      ) : null}

      <div className="admin-card">
        <h2>Invite an administrator</h2>
        <form className="admin-form admin-form-inline" onSubmit={invite} noValidate>
          <label className="admin-field" htmlFor="invite-name">
            <span>Full name</span>
            <input
              id="invite-name"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Optional — helps you recognise the invite"
              autoComplete="off"
            />
          </label>
          <label className="admin-field" htmlFor="invite-email">
            <span>Email address</span>
            <input
              id="invite-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="colleague@dumisanimobiles.com"
              autoComplete="off"
              aria-invalid={errors.email ? 'true' : undefined}
            />
            {errors.email ? <em className="admin-field-error">{errors.email}</em> : null}
          </label>
          <button type="submit" className="admin-btn admin-btn-gold" disabled={busy}>
            {busy ? 'Creating…' : 'Create invitation'}
          </button>
        </form>
      </div>

      <div className="admin-card">
        <h2>Administrators</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Added</th>
              </tr>
            </thead>
            <tbody>
              {administrators.map((admin) => (
                <tr key={admin.id}>
                  <td>
                    <strong>{admin.name}</strong>
                    {data?.me?.id === admin.id ? <span className="admin-muted"> (you)</span> : null}
                  </td>
                  <td>{admin.email}</td>
                  <td>{admin.phone || '—'}</td>
                  <td className="admin-capitalise">{admin.role}</td>
                  <td>{admin.createdAt ? dateTimeLabel(admin.createdAt) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="admin-card">
        <h2>Invitations</h2>
        {invitations.length === 0 ? (
          <p className="admin-muted">No invitations yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Invited by</th>
                  <th>Expires</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {invitations.map((invitation) => {
                  const status = statusOf(invitation);
                  return (
                    <tr key={invitation.id}>
                      <td>{invitation.email}</td>
                      <td>{invitation.createdByName || '—'}</td>
                      <td>{dateTimeLabel(invitation.expiresAt)}</td>
                      <td>
                        <span className={`admin-pill tone-${status.tone}`}>{status.label}</span>
                      </td>
                      <td>
                        {status.label === 'Awaiting sign-up' ? (
                          <button
                            type="button"
                            className="admin-btn admin-btn-ghost admin-btn-sm"
                            disabled={busy}
                            onClick={() => act(`/admin/invitations/${invitation.id}/revoke`, 'Invitation cancelled.')}
                          >
                            Cancel
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="admin-card">
        <h2>Password reset requests</h2>
        {resetRequests.length === 0 ? (
          <p className="admin-muted">
            No requests. When an administrator uses “Forgot password”, the request appears here for approval.
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Requested</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {resetRequests.map((request) => {
                  const status = resetStatus(request);
                  return (
                    <tr key={request.id}>
                      <td>
                        <strong>{request.name}</strong>
                        <span className="admin-muted"> {request.email}</span>
                      </td>
                      <td>{dateTimeLabel(request.requestedAt)}</td>
                      <td>
                        <span className={`admin-pill tone-${status.tone}`}>{status.label}</span>
                      </td>
                      <td>
                        {request.status === 'pending' ? (
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-btn admin-btn-gold admin-btn-sm"
                              disabled={busy}
                              onClick={() => act(`/admin/reset-requests/${request.id}/approve`, 'Reset link created.')}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="admin-btn admin-btn-ghost admin-btn-sm"
                              disabled={busy}
                              onClick={() => act(`/admin/reset-requests/${request.id}/dismiss`, 'Reset request closed.')}
                            >
                              Dismiss
                            </button>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
