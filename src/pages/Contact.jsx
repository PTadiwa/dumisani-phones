import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useSite, useDocumentTitle } from '../context/SiteContext.jsx';
import Reveal from '../components/Reveal.jsx';
import { CheckCircle, Clock, Mail, WhatsApp } from '../components/Icons.jsx';
import { whatsappDisplay } from '../lib/format.js';

const EMPTY = { name: '', phone: '', email: '', message: '' };

export default function Contact() {
  useDocumentTitle('Contact us');
  const { settings } = useSite();
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Please tell us your name.');
      return;
    }
    if (form.message.trim().length < 4) {
      setError('Please add a short message so we can help you.');
      return;
    }
    setStatus('sending');
    try {
      await api('/enquiries', { method: 'POST', body: { ...form, channel: 'form' } });
      setStatus('sent');
      setForm(EMPTY);
    } catch (err) {
      setStatus('idle');
      setError(err.message || 'Your message could not be sent. Please use WhatsApp instead.');
    }
  };

  return (
    <>
      <section className="page-head">
        <div className="container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Contact us</span>
          </nav>
          <span className="eyebrow">Contact us</span>
          <h1>Speak to Dumisani Mobiles</h1>
          <p className="lead">
            Enquiries, viewings and collections are arranged personally on WhatsApp. Send us a message and we will
            reply with availability and a time to view.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 8 }}>
        <div className="container contact-grid">
          <Reveal className="panel">
            <h2 className="panel-title">Send an enquiry</h2>
            {status === 'sent' ? (
              <div className="alert alert-success">
                <CheckCircle size={18} />
                <div>
                  <strong>Your enquiry has been recorded.</strong>
                  <span>
                    For the fastest reply, continue the conversation on WhatsApp — we will confirm availability and a
                    viewing time there.
                  </span>
                  <a
                    className="btn btn-gold btn-sm"
                    href={settings.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ marginTop: 10, width: 'fit-content' }}
                  >
                    <WhatsApp size={16} /> Open WhatsApp
                  </a>
                </div>
              </div>
            ) : (
              <form className="form" onSubmit={submit}>
                <div className="field-grid">
                  <label className="field">
                    <span>
                      Your name <em>*</em>
                    </span>
                    <input
                      value={form.name}
                      onChange={update('name')}
                      placeholder="e.g. Tariro Moyo"
                      autoComplete="name"
                      required
                    />
                  </label>
                  <label className="field">
                    <span>Phone or WhatsApp number</span>
                    <input
                      value={form.phone}
                      onChange={update('phone')}
                      placeholder="+263 …"
                      autoComplete="tel"
                      inputMode="tel"
                    />
                  </label>
                </div>
                <label className="field">
                  <span>Email (optional)</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={update('email')}
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                </label>
                <label className="field">
                  <span>
                    Message <em>*</em>
                  </span>
                  <textarea
                    rows={5}
                    value={form.message}
                    onChange={update('message')}
                    placeholder="Tell us which phone you are interested in, the storage and colour you prefer, and when you would like to view it."
                    required
                  />
                </label>
                {error ? <p className="form-error">{error}</p> : null}
                <button type="submit" className="btn btn-gold btn-lg" disabled={status === 'sending'}>
                  {status === 'sending' ? 'Sending…' : 'Send enquiry'}
                </button>
                <p className="small muted">
                  We only use these details to answer your enquiry. No payment is taken on this website.
                </p>
              </form>
            )}
          </Reveal>

          <div className="contact-side">
            <Reveal delay={70} className="panel contact-card">
              <h2 className="panel-title">WhatsApp</h2>
              <p className="muted">The fastest way to reach the showroom.</p>
              <a
                className="btn btn-gold btn-block"
                href={settings.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsApp size={18} /> {whatsappDisplay(settings.whatsapp)}
              </a>
              <ul className="about-facts">
                {settings.hours ? (
                  <li>
                    <span>
                      <Clock size={15} /> Hours
                    </span>
                    <strong>{settings.hours}</strong>
                  </li>
                ) : null}
                {settings.email ? (
                  <li>
                    <span>
                      <Mail size={15} /> Email
                    </span>
                    <strong>{settings.email}</strong>
                  </li>
                ) : null}
                <li>
                  <span>Viewing</span>
                  <strong>By WhatsApp arrangement</strong>
                </li>
                <li>
                  <span>Collection</span>
                  <strong>In person, after viewing</strong>
                </li>
              </ul>
            </Reveal>

            <Reveal delay={120} className="panel">
              <h2 className="panel-title">Before you message</h2>
              <ul className="tick-list">
                <li>Tell us the exact model, storage and colour you want.</li>
                <li>Ask for extra photographs or a short video if you need one.</li>
                <li>Confirm the price and availability before travelling.</li>
                <li>Viewing and collection are arranged through WhatsApp — no online payments.</li>
              </ul>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
