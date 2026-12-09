import { useState } from 'react';
import { api } from '../lib/api.js';

export default function AdminLogin({ needsSetup, onAuthenticated }) {
  const [mode, setMode] = useState(needsSetup ? 'setup' : 'login');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (mode === 'setup') {
      if (form.password.length < 8) {
        setError('Choose a password of at least 8 characters.');
        return;
      }
      if (form.password !== form.confirm) {
        setError('The two passwords do not match.');
        return;
      }
    }
    setBusy(true);
    try {
      if (mode === 'setup') {
        await api('/admin/setup', {
          method: 'POST',
          body: { name: form.name, email: form.email, password: form.password },
        });
      } else {
        await api('/admin/login', {
          method: 'POST',
          body: { email: form.email, password: form.password },
        });
      }
      onAuthenticated();
    } catch (err) {
      setError(err.message || 'Sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-auth">
      <div className="admin-auth-card">
        <div className="admin-brand">
          <span className="admin-mark">DM</span>
          <div>
            <strong>Dumisani Mobiles</strong>
            <span>Showroom management</span>
          </div>
        </div>

        <h1>{mode === 'setup' ? 'Create the administrator account' : 'Sign in to the dashboard'}</h1>
        <p className="admin-auth-lead">
          {mode === 'setup'
            ? 'This is the first visit, so set up the single administrator account that manages the catalogue. Keep these details private.'
            : 'Enter the administrator email and password to manage phones, enquiries and sales.'}
        </p>

        <form className="admin-form" onSubmit={submit}>
          {mode === 'setup' ? (
            <label className="admin-field">
              <span>Your name</span>
              <input value={form.name} onChange={update('name')} autoComplete="name" placeholder="Dumisani Ncube" />
            </label>
          ) : null}
          <label className="admin-field">
            <span>Email address</span>
            <input
              type="email"
              value={form.email}
              onChange={update('email')}
              autoComplete="username"
              placeholder="admin@dumisanimobiles.com"
              required
            />
          </label>
          <label className="admin-field">
            <span>Password</span>
            <input
              type="password"
              value={form.password}
              onChange={update('password')}
              autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
              placeholder={mode === 'setup' ? 'At least 8 characters' : 'Your password'}
              required
            />
          </label>
          {mode === 'setup' ? (
            <label className="admin-field">
              <span>Confirm password</span>
              <input
                type="password"
                value={form.confirm}
                onChange={update('confirm')}
                autoComplete="new-password"
                required
              />
            </label>
          ) : null}

          {error ? <p className="admin-error">{error}</p> : null}

          <button type="submit" className="admin-btn admin-btn-gold admin-btn-lg" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'setup' ? 'Create account and open dashboard' : 'Sign in'}
          </button>
        </form>

        <div className="admin-auth-foot">
          {mode === 'setup' ? (
            <button type="button" className="admin-link" onClick={() => setMode('login')}>
              I already have an account
            </button>
          ) : needsSetup ? (
            <button type="button" className="admin-link" onClick={() => setMode('setup')}>
              Create the administrator account
            </button>
          ) : null}
          <a className="admin-link" href="/">
            Back to the showroom
          </a>
        </div>
      </div>
    </div>
  );
}
