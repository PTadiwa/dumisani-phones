import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';

const STRENGTH = [
  { label: 'Too weak', tone: 'weak' },
  { label: 'Weak', tone: 'weak' },
  { label: 'Fair', tone: 'fair' },
  { label: 'Strong', tone: 'good' },
  { label: 'Excellent', tone: 'good' },
];

function scorePassword(value) {
  const text = String(value || '');
  if (!text) return 0;
  let score = 0;
  if (text.length >= 10) score += 1;
  if (text.length >= 14) score += 1;
  if (/[a-z]/.test(text) && /[A-Z]/.test(text)) score += 1;
  if (/[0-9]/.test(text)) score += 1;
  if (/[^A-Za-z0-9]/.test(text)) score += 1;
  return Math.min(score, 4);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function validateSignup(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Enter your full name.';
  if (!form.email.trim()) errors.email = 'Enter the administrator email address.';
  else if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email, for example name@business.com.';
  const digits = form.phone.replace(/[^0-9]/g, '');
  if (!digits) errors.phone = 'Enter a phone number.';
  else if (digits.length < 7) errors.phone = 'That number looks too short — include the country code.';
  else if (digits.length > 15) errors.phone = 'That number looks too long.';
  if (form.password.length < 10) errors.password = 'Use at least 10 characters.';
  else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
    errors.password = 'Include at least one letter and one number.';
  }
  if (!form.confirm) errors.confirm = 'Repeat the password to confirm it.';
  else if (form.confirm !== form.password) errors.confirm = 'The two passwords do not match.';
  return errors;
}

function PasswordInput({ id, label, value, onChange, autoComplete, placeholder, error, hint }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="admin-field" htmlFor={id}>
      <span>{label}</span>
      <div className={`admin-pw ${error ? 'has-error' : ''}`}>
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        />
        <button
          type="button"
          className="admin-pw-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {error ? (
        <em className="admin-field-error" id={`${id}-error`}>
          {error}
        </em>
      ) : hint ? (
        <em className="admin-field-hint" id={`${id}-hint`}>
          {hint}
        </em>
      ) : null}
    </label>
  );
}

export default function AdminLogin({ needsSetup, registration, onAuthenticated }) {
  const [params] = useSearchParams();
  const inviteToken = params.get('invite') || '';
  const resetToken = params.get('reset') || '';

  const [tab, setTab] = useState(needsSetup || inviteToken ? 'signup' : 'signin');
  const [panel, setPanel] = useState(resetToken ? 'reset' : 'form');
  const [preview, setPreview] = useState({ invitation: null, reset: null, checked: !inviteToken && !resetToken });

  const [signin, setSignin] = useState({ email: '', password: '' });
  const [signup, setSignup] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [reset, setReset] = useState({ password: '', confirm: '' });
  const [forgotEmail, setForgotEmail] = useState('');

  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const registrationOpen = registration ? registration.open : needsSetup;
  const inviteProblem = preview.invitation?.problem || '';
  const resetProblem = preview.reset?.problem || '';
  const signupAllowed = Boolean(inviteToken && !inviteProblem) || Boolean(registrationOpen && !inviteToken);

  useEffect(() => {
    if (!inviteToken && !resetToken) return;
    let cancelled = false;
    const search = new URLSearchParams();
    if (inviteToken) search.set('invite', inviteToken);
    if (resetToken) search.set('reset', resetToken);
    api(`/admin/status?${search.toString()}`)
      .then((data) => {
        if (cancelled) return;
        setPreview({ invitation: data.invitation || null, reset: data.resetRequest || null, checked: true });
        if (data.invitation && !data.invitation.problem) {
          setTab('signup');
          setSignup((prev) => ({ ...prev, email: data.invitation.email, name: data.invitation.name || prev.name }));
        }
        if (data.resetRequest) setPanel('reset');
      })
      .catch(() => {
        if (!cancelled) setPreview({ invitation: null, reset: null, checked: true });
      });
    return () => {
      cancelled = true;
    };
  }, [inviteToken, resetToken]);

  const strength = useMemo(() => scorePassword(signup.password), [signup.password]);
  const resetStrength = useMemo(() => scorePassword(reset.password), [reset.password]);

  const switchTab = (next) => {
    setTab(next);
    setPanel('form');
    setError('');
    setNotice('');
    setErrors({});
  };

  const handleError = useCallback((err) => {
    setErrors(err.fields || {});
    setError(err.message || 'Something went wrong. Please try again.');
  }, []);

  const submitSignin = async (event) => {
    event.preventDefault();
    setError('');
    setErrors({});
    if (!signin.email.trim() || !signin.password) {
      setError('Enter your email address and password.');
      return;
    }
    setBusy(true);
    try {
      await api('/admin/login', { method: 'POST', body: { email: signin.email, password: signin.password } });
      onAuthenticated();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const submitSignup = async (event) => {
    event.preventDefault();
    setError('');
    const found = validateSignup(signup);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setError('Please correct the highlighted fields.');
      return;
    }
    if (!signupAllowed) {
      setError('Administrator registration is closed. Ask an existing administrator for an invitation.');
      return;
    }
    setBusy(true);
    try {
      const data = await api('/admin/register', {
        method: 'POST',
        body: {
          name: signup.name,
          email: signup.email,
          phone: signup.phone,
          password: signup.password,
          confirmPassword: signup.confirm,
          token: inviteToken || undefined,
        },
      });
      setNotice(data?.message || 'Administrator account created. Opening the dashboard…');
      setTimeout(() => onAuthenticated(), 1400);
    } catch (err) {
      handleError(err);
      setBusy(false);
    }
  };

  const submitForgot = async (event) => {
    event.preventDefault();
    setError('');
    setErrors({});
    if (!EMAIL_RE.test(forgotEmail.trim())) {
      setErrors({ forgotEmail: 'Enter the administrator email address.' });
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const data = await api('/admin/forgot-password', {
        method: 'POST',
        body: { email: forgotEmail.trim() },
      });
      setNotice(data?.message || 'Request received.');
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const submitReset = async (event) => {
    event.preventDefault();
    setError('');
    const found = {};
    if (reset.password.length < 10) found.password = 'Use at least 10 characters.';
    else if (!/[A-Za-z]/.test(reset.password) || !/[0-9]/.test(reset.password)) {
      found.password = 'Include at least one letter and one number.';
    }
    if (reset.confirm !== reset.password) found.confirm = 'The two passwords do not match.';
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setError('Please correct the highlighted fields.');
      return;
    }
    setBusy(true);
    try {
      const data = await api('/admin/reset-password', {
        method: 'POST',
        body: { token: resetToken, password: reset.password, confirmPassword: reset.confirm },
      });
      setNotice(data?.message || 'Password updated. Sign in with your new password.');
      setPanel('form');
      setTab('signin');
      setSignin((prev) => ({ ...prev, password: '' }));
      setReset({ password: '', confirm: '' });
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const banner = inviteProblem
    ? { tone: 'error', text: inviteProblem }
    : preview.invitation
      ? {
          tone: 'notice',
          text: `You have been invited by ${preview.invitation.invitedBy || 'an administrator'} to manage Dumisani Mobiles. Create your account below.`,
        }
      : resetProblem
        ? { tone: 'error', text: resetProblem }
        : null;

  const showTabs = panel === 'form';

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

        {showTabs ? (
          <div className="admin-auth-tabs" role="tablist" aria-label="Administrator access">
            <button
              type="button"
              role="tab"
              id="tab-signin"
              aria-selected={tab === 'signin'}
              aria-controls="panel-signin"
              className={`admin-auth-tab ${tab === 'signin' ? 'active' : ''}`}
              onClick={() => switchTab('signin')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              id="tab-signup"
              aria-selected={tab === 'signup'}
              aria-controls="panel-signup"
              className={`admin-auth-tab ${tab === 'signup' ? 'active' : ''}`}
              onClick={() => switchTab('signup')}
            >
              Sign Up
            </button>
          </div>
        ) : null}

        {banner ? <p className={`admin-${banner.tone === 'error' ? 'error' : 'notice'}`}>{banner.text}</p> : null}
        {notice ? <p className="admin-notice admin-auth-notice">{notice}</p> : null}

        {panel === 'reset' ? (
          <>
            <h1>Set a new password</h1>
            <p className="admin-auth-lead">
              {preview.reset?.email
                ? `Choose a new password for ${preview.reset.email}.`
                : 'Choose a new password for your administrator account.'}
            </p>
            {resetProblem ? null : (
              <form className="admin-form" onSubmit={submitReset} noValidate>
                <PasswordInput
                  id="reset-password"
                  label="New password"
                  value={reset.password}
                  onChange={(e) => setReset((p) => ({ ...p, password: e.target.value }))}
                  autoComplete="new-password"
                  placeholder="At least 10 characters"
                  error={errors.password}
                />
                <Strength value={reset.password} score={resetStrength} />
                <PasswordInput
                  id="reset-confirm"
                  label="Confirm new password"
                  value={reset.confirm}
                  onChange={(e) => setReset((p) => ({ ...p, confirm: e.target.value }))}
                  autoComplete="new-password"
                  placeholder="Repeat the new password"
                  error={errors.confirm}
                />
                {error ? <p className="admin-error">{error}</p> : null}
                <button type="submit" className="admin-btn admin-btn-gold admin-btn-lg" disabled={busy}>
                  {busy ? 'Saving…' : 'Save new password'}
                </button>
                <button type="button" className="admin-link" onClick={() => { setPanel('form'); setTab('signin'); }}>
                  Back to sign in
                </button>
              </form>
            )}
          </>
        ) : panel === 'forgot' ? (
          <>
            <h1>Reset your password</h1>
            <p className="admin-auth-lead">
              Enter your administrator email. For security, an existing administrator approves the request
              and sends you a one-time reset link — usually within a few minutes.
            </p>
            <form className="admin-form" onSubmit={submitForgot} noValidate>
              <label className="admin-field" htmlFor="forgot-email">
                <span>Email address</span>
                <input
                  id="forgot-email"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  autoComplete="username"
                  placeholder="admin@dumisanimobiles.com"
                  aria-invalid={errors.forgotEmail ? 'true' : undefined}
                />
                {errors.forgotEmail ? <em className="admin-field-error">{errors.forgotEmail}</em> : null}
              </label>
              {error ? <p className="admin-error">{error}</p> : null}
              <button type="submit" className="admin-btn admin-btn-gold admin-btn-lg" disabled={busy}>
                {busy ? 'Sending…' : 'Request reset link'}
              </button>
              <button type="button" className="admin-link" onClick={() => { setPanel('form'); setError(''); }}>
                Back to sign in
              </button>
            </form>
          </>
        ) : tab === 'signin' ? (
          <section role="tabpanel" id="panel-signin" aria-labelledby="tab-signin">
            <h1>Sign in to the dashboard</h1>
            <p className="admin-auth-lead">
              Enter your administrator email and password to manage phones, enquiries and sales.
            </p>
            <form className="admin-form" onSubmit={submitSignin} noValidate>
              <label className="admin-field" htmlFor="signin-email">
                <span>Email address</span>
                <input
                  id="signin-email"
                  type="email"
                  value={signin.email}
                  onChange={(e) => setSignin((p) => ({ ...p, email: e.target.value }))}
                  autoComplete="username"
                  placeholder="admin@dumisanimobiles.com"
                  aria-invalid={errors.email ? 'true' : undefined}
                />
                {errors.email ? <em className="admin-field-error">{errors.email}</em> : null}
              </label>
              <PasswordInput
                id="signin-password"
                label="Password"
                value={signin.password}
                onChange={(e) => setSignin((p) => ({ ...p, password: e.target.value }))}
                autoComplete="current-password"
                placeholder="Your password"
                error={errors.password}
              />
              {error ? <p className="admin-error">{error}</p> : null}
              <button type="submit" className="admin-btn admin-btn-gold admin-btn-lg" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
              <button
                type="button"
                className="admin-link admin-link-inline"
                onClick={() => { setPanel('forgot'); setError(''); setNotice(''); setForgotEmail(signin.email); }}
              >
                Forgot password?
              </button>
            </form>
          </section>
        ) : (
          <section role="tabpanel" id="panel-signup" aria-labelledby="tab-signup">
            <h1>{registrationOpen ? 'Create the administrator account' : 'Join the administration team'}</h1>
            <p className="admin-auth-lead">
              {registrationOpen
                ? 'No administrator exists yet. Create the first account — it becomes the owner of this showroom.'
                : signupAllowed
                  ? 'Finish creating your administrator account using your invitation.'
                  : 'Administrator registration is closed. An existing administrator must invite you before an account can be created here.'}
            </p>

            {!signupAllowed ? (
              <div className="admin-locked">
                <strong>Registration is closed to the public</strong>
                <p>
                  This is a business administration system. Only the first administrator can register
                  directly; after that, accounts are created through a one-time invitation from the
                  existing administrator.
                </p>
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => switchTab('signin')}>
                  Go to sign in
                </button>
              </div>
            ) : (
              <form className="admin-form" onSubmit={submitSignup} noValidate>
                <label className="admin-field" htmlFor="signup-name">
                  <span>Full name</span>
                  <input
                    id="signup-name"
                    value={signup.name}
                    onChange={(e) => setSignup((p) => ({ ...p, name: e.target.value }))}
                    autoComplete="name"
                    placeholder="Dumisani Ncube"
                    aria-invalid={errors.name ? 'true' : undefined}
                  />
                  {errors.name ? <em className="admin-field-error">{errors.name}</em> : null}
                </label>
                <label className="admin-field" htmlFor="signup-email">
                  <span>Email address</span>
                  <input
                    id="signup-email"
                    type="email"
                    value={signup.email}
                    onChange={(e) => setSignup((p) => ({ ...p, email: e.target.value }))}
                    autoComplete="email"
                    placeholder="admin@dumisanimobiles.com"
                    readOnly={Boolean(inviteToken)}
                    aria-invalid={errors.email ? 'true' : undefined}
                  />
                  {errors.email ? (
                    <em className="admin-field-error">{errors.email}</em>
                  ) : inviteToken ? (
                    <em className="admin-field-hint">Set by your invitation.</em>
                  ) : null}
                </label>
                <label className="admin-field" htmlFor="signup-phone">
                  <span>Phone number</span>
                  <input
                    id="signup-phone"
                    type="tel"
                    value={signup.phone}
                    onChange={(e) => setSignup((p) => ({ ...p, phone: e.target.value }))}
                    autoComplete="tel"
                    placeholder="+263 78 857 9424"
                    aria-invalid={errors.phone ? 'true' : undefined}
                  />
                  {errors.phone ? <em className="admin-field-error">{errors.phone}</em> : null}
                </label>
                <PasswordInput
                  id="signup-password"
                  label="Password"
                  value={signup.password}
                  onChange={(e) => setSignup((p) => ({ ...p, password: e.target.value }))}
                  autoComplete="new-password"
                  placeholder="At least 10 characters"
                  error={errors.password}
                />
                <Strength value={signup.password} score={strength} />
                <PasswordInput
                  id="signup-confirm"
                  label="Confirm password"
                  value={signup.confirm}
                  onChange={(e) => setSignup((p) => ({ ...p, confirm: e.target.value }))}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  error={errors.confirm}
                />
                {error ? <p className="admin-error">{error}</p> : null}
                <button type="submit" className="admin-btn admin-btn-gold admin-btn-lg" disabled={busy}>
                  {busy ? 'Creating account…' : registrationOpen ? 'Create account and open dashboard' : 'Create administrator account'}
                </button>
              </form>
            )}
          </section>
        )}

        <div className="admin-auth-foot">
          <a className="admin-link" href="/">
            Back to the showroom
          </a>
        </div>
      </div>
    </div>
  );
}

function Strength({ value, score }) {
  const info = STRENGTH[score];
  return (
    <div className={`admin-strength ${value ? `is-${info.tone}` : ''}`} aria-live="polite">
      <div className="admin-strength-bars" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={value && i < score ? 'on' : ''} />
        ))}
      </div>
      <div className="admin-strength-meta">
        <span>{value ? `Password strength: ${info.label}` : 'Use 10+ characters with letters and numbers.'}</span>
        <span className="admin-strength-checks">
          <em className={value.length >= 10 ? 'ok' : ''}>10+ characters</em>
          <em className={/[A-Za-z]/.test(value) && /[0-9]/.test(value) ? 'ok' : ''}>letter + number</em>
        </span>
      </div>
    </div>
  );
}
