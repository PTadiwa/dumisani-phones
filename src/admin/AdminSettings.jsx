import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { whatsappDisplay } from '../lib/format.js';

const TEXT_FIELDS = [
  { key: 'businessName', label: 'Business name', max: 80 },
  { key: 'tagline', label: 'Tagline', max: 120 },
  { key: 'heroHeadline', label: 'Home page headline', max: 160 },
  { key: 'email', label: 'Contact email', max: 120 },
  { key: 'hours', label: 'Opening hours', max: 120 },
  { key: 'instagram', label: 'Instagram handle or link', max: 160 },
  { key: 'facebook', label: 'Facebook page or link', max: 160 },
  { key: 'announcement', label: 'Announcement bar (leave empty to hide)', max: 160 },
];

export default function AdminSettings({ admin }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [passwordState, setPasswordState] = useState({ busy: false, error: '', notice: '' });

  const load = useCallback(async () => {
    try {
      const [res, overview] = await Promise.all([api('/admin/settings'), api('/admin/overview')]);
      setSettings(res.settings);
      setDemoLoaded(Boolean(overview.demoLoaded));
      setLoading(false);
    } catch (err) {
      setError(err.message || 'Settings could not be loaded.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key) => (event) => setSettings((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await api('/admin/settings', {
        method: 'PUT',
        body: {
          businessName: settings.businessName,
          tagline: settings.tagline,
          heroHeadline: settings.heroHeadline,
          heroSubcopy: settings.heroSubcopy,
          whatsapp: settings.whatsapp,
          email: settings.email,
          hours: settings.hours,
          instagram: settings.instagram,
          facebook: settings.facebook,
          aboutTitle: settings.aboutTitle,
          aboutBody: settings.aboutBody,
          collectionNote: settings.collectionNote,
          announcement: settings.announcement,
          lowStockThreshold: Number(settings.lowStockThreshold),
        },
      });
      setSettings(res.settings);
      setNotice('Website settings saved. The public pages now show these details.');
    } catch (err) {
      setError(err.message || 'Those settings could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (password.newPassword !== password.confirm) {
      setPasswordState({ busy: false, error: 'The new passwords do not match.', notice: '' });
      return;
    }
    setPasswordState({ busy: true, error: '', notice: '' });
    try {
      await api('/admin/password', {
        method: 'POST',
        body: { currentPassword: password.currentPassword, newPassword: password.newPassword },
      });
      setPassword({ currentPassword: '', newPassword: '', confirm: '' });
      setPasswordState({ busy: false, error: '', notice: 'Password updated. Other devices stay signed in until they expire.' });
    } catch (err) {
      setPasswordState({ busy: false, error: err.message || 'The password could not be changed.', notice: '' });
    }
  };

  const loadDemo = async () => {
    if (!window.confirm('Load the example showroom catalogue? These sample phones are clearly marked and can be removed again in one click.')) {
      return;
    }
    setError('');
    setNotice('');
    try {
      await api('/admin/demo-data', { method: 'POST' });
      setDemoLoaded(true);
      setNotice('Example catalogue loaded. Edit or delete these listings before going live.');
    } catch (err) {
      setError(err.message || 'The example catalogue could not be loaded.');
    }
  };

  const clearDemo = async () => {
    if (!window.confirm('Remove every example phone from the catalogue? Your own listings are not touched.')) return;
    setError('');
    setNotice('');
    try {
      await api('/admin/demo-data', { method: 'DELETE' });
      setDemoLoaded(false);
      setNotice('Example phones removed.');
    } catch (err) {
      setError(err.message || 'The example phones could not be removed.');
    }
  };

  if (loading || !settings) {
    return (
      <div className="admin-loading">
        <span className="admin-spinner" aria-hidden="true" /> Loading settings…
      </div>
    );
  }

  return (
    <div className="admin-stack">
      {notice ? <p className="admin-notice">{notice}</p> : null}
      {error ? <p className="admin-error">{error}</p> : null}

      <form className="admin-stack" onSubmit={save}>
        <section className="admin-panel">
          <h2>Showroom identity</h2>
          <div className="admin-field-row">
            {TEXT_FIELDS.slice(0, 2).map((field) => (
              <label className="admin-field" key={field.key}>
                <span>{field.label}</span>
                <input value={settings[field.key] || ''} onChange={set(field.key)} maxLength={field.max} />
              </label>
            ))}
          </div>
          <label className="admin-field">
            <span>Home page headline</span>
            <input value={settings.heroHeadline || ''} onChange={set('heroHeadline')} maxLength={160} />
          </label>
          <label className="admin-field">
            <span>Home page introduction</span>
            <textarea rows={3} value={settings.heroSubcopy || ''} onChange={set('heroSubcopy')} maxLength={600} />
          </label>
          <label className="admin-field">
            <span>Announcement bar</span>
            <input value={settings.announcement || ''} onChange={set('announcement')} maxLength={160} />
          </label>
        </section>

        <section className="admin-panel">
          <h2>Contact and collection</h2>
          <div className="admin-field-row">
            <label className="admin-field">
              <span>WhatsApp number</span>
              <input value={settings.whatsapp || ''} onChange={set('whatsapp')} maxLength={30} />
              <p className="admin-hint">
                Currently used for every enquiry button: {whatsappDisplay(settings.whatsapp)}. Include the country code.
              </p>
            </label>
            <label className="admin-field">
              <span>Contact email</span>
              <input value={settings.email || ''} onChange={set('email')} maxLength={120} />
            </label>
          </div>
          <div className="admin-field-row">
            <label className="admin-field">
              <span>Opening hours</span>
              <input value={settings.hours || ''} onChange={set('hours')} maxLength={120} />
            </label>
            <label className="admin-field">
              <span>Low-stock alert threshold</span>
              <input
                type="number"
                min="0"
                max="100"
                value={settings.lowStockThreshold ?? 2}
                onChange={set('lowStockThreshold')}
              />
            </label>
          </div>
          <div className="admin-field-row">
            <label className="admin-field">
              <span>Instagram</span>
              <input value={settings.instagram || ''} onChange={set('instagram')} maxLength={160} />
            </label>
            <label className="admin-field">
              <span>Facebook</span>
              <input value={settings.facebook || ''} onChange={set('facebook')} maxLength={160} />
            </label>
          </div>
          <label className="admin-field">
            <span>Viewing and collection note</span>
            <textarea
              rows={2}
              value={settings.collectionNote || ''}
              onChange={set('collectionNote')}
              maxLength={400}
            />
            <p className="admin-hint">
              Shown on the contact page. Keep it general — the site never displays a permanent shop address.
            </p>
          </label>
        </section>

        <section className="admin-panel">
          <h2>About page</h2>
          <label className="admin-field">
            <span>About heading</span>
            <input value={settings.aboutTitle || ''} onChange={set('aboutTitle')} maxLength={160} />
          </label>
          <label className="admin-field">
            <span>About text</span>
            <textarea rows={7} value={settings.aboutBody || ''} onChange={set('aboutBody')} maxLength={4000} />
          </label>
        </section>

        <div className="admin-savebar">
          <div>
            <strong>Website settings</strong>
            <span>These details appear across every public page.</span>
          </div>
          <button type="submit" className="admin-btn admin-btn-gold admin-btn-lg" disabled={saving}>
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </form>

      <section className="admin-panel">
        <h2>Administrator account</h2>
        <p className="admin-hint">
          Signed in as {admin?.email}. Passwords are stored only as salted scrypt hashes.
        </p>
        <form className="admin-form" onSubmit={changePassword}>
          {passwordState.error ? <p className="admin-error">{passwordState.error}</p> : null}
          {passwordState.notice ? <p className="admin-notice">{passwordState.notice}</p> : null}
          <div className="admin-field-row">
            <label className="admin-field">
              <span>Current password</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password.currentPassword}
                onChange={(event) => setPassword((prev) => ({ ...prev, currentPassword: event.target.value }))}
                required
              />
            </label>
            <label className="admin-field">
              <span>New password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password.newPassword}
                onChange={(event) => setPassword((prev) => ({ ...prev, newPassword: event.target.value }))}
                required
              />
            </label>
            <label className="admin-field">
              <span>Confirm new password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password.confirm}
                onChange={(event) => setPassword((prev) => ({ ...prev, confirm: event.target.value }))}
                required
              />
            </label>
          </div>
          <button type="submit" className="admin-btn" disabled={passwordState.busy}>
            {passwordState.busy ? 'Updating…' : 'Change password'}
          </button>
        </form>
      </section>

      <section className="admin-panel">
        <h2>Example catalogue</h2>
        <p className="admin-hint">
          The showroom starts empty so no prices are invented. You can load a clearly marked example catalogue to
          explore the dashboard, then remove it in one click before going live.
        </p>
        <div className="admin-row">
          {demoLoaded ? (
            <button type="button" className="admin-btn admin-btn-danger" onClick={clearDemo}>
              Remove example phones
            </button>
          ) : (
            <button type="button" className="admin-btn" onClick={loadDemo}>
              Load example catalogue
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
