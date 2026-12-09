import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { prepareImage, formatBytes } from '../lib/images.js';
import { usd } from '../lib/format.js';

const EMPTY = {
  name: '',
  brand: 'iphone',
  model: '',
  storage: '',
  colour: '',
  condition: 'Brand new',
  description: '',
  price: '',
  offerPrice: '',
  isOffer: false,
  stock: 1,
  availability: 'available',
  status: 'draft',
  featured: false,
  specs: [{ label: '', value: '' }],
};

const BRANDS = [
  { id: 'iphone', label: 'iPhone' },
  { id: 'samsung', label: 'Samsung' },
  { id: 'other', label: 'Other smartphone' },
];

const CONDITIONS = ['Brand new', 'Sealed', 'Open box', 'Excellent', 'Good', 'Refurbished'];
const AVAILABILITY = [
  { id: 'available', label: 'Available' },
  { id: 'reserved', label: 'Reserved' },
  { id: 'sold', label: 'Sold' },
];
const STORAGE_SUGGESTIONS = ['64GB', '128GB', '256GB', '512GB', '1TB'];

export default function ProductForm({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [form, setForm] = useState(EMPTY);
  const [existingImages, setExistingImages] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(mode === 'edit');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadProduct = useCallback(async () => {
    try {
      const res = await api(`/admin/products/${id}`);
      const p = res.product;
      setForm({
        name: p.name || '',
        brand: p.brand || 'iphone',
        model: p.model || '',
        storage: p.storage || '',
        colour: p.colour || '',
        condition: p.condition || '',
        description: p.description || '',
        price: p.price ?? '',
        offerPrice: p.offerPrice ?? '',
        isOffer: Boolean(p.isOffer),
        stock: p.stock ?? 0,
        availability: p.availability || 'available',
        status: p.status || 'draft',
        featured: Boolean(p.featured),
        specs: p.specs?.length ? p.specs : [{ label: '', value: '' }],
      });
      setExistingImages(p.images || []);
      setLoading(false);
    } catch (err) {
      setError(err.message || 'That phone could not be loaded.');
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (mode === 'edit') loadProduct();
  }, [mode, loadProduct]);

  const set = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const setSpec = (index, key, value) => {
    setForm((prev) => {
      const specs = prev.specs.map((spec, i) => (i === index ? { ...spec, [key]: value } : spec));
      return { ...prev, specs };
    });
  };

  const addSpec = () => setForm((prev) => ({ ...prev, specs: [...prev.specs, { label: '', value: '' }] }));
  const removeSpec = (index) =>
    setForm((prev) => ({
      ...prev,
      specs: prev.specs.length > 1 ? prev.specs.filter((_, i) => i !== index) : [{ label: '', value: '' }],
    }));

  const totalImages = existingImages.length + pending.length;

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    setError('');
    setMessage('');
    const room = 12 - totalImages;
    if (room <= 0) {
      setError('You can keep up to 12 photographs per phone. Remove one before adding another.');
      return;
    }
    setUploading(true);
    try {
      const prepared = [];
      for (const file of files.slice(0, room)) {
        try {
          prepared.push(await prepareImage(file));
        } catch (err) {
          setError(err.message || 'One of the photographs could not be processed.');
        }
      }
      if (!prepared.length) return;

      if (mode === 'edit' && id) {
        const res = await api(`/admin/products/${id}/images`, {
          method: 'POST',
          body: { images: prepared.map((p) => p.dataUrl) },
        });
        setExistingImages(res.product.images || []);
        setMessage(`${prepared.length} photograph${prepared.length > 1 ? 's' : ''} uploaded.`);
      } else {
        setPending((prev) => [...prev, ...prepared]);
        setMessage(`${prepared.length} photograph${prepared.length > 1 ? 's' : ''} ready to save with this phone.`);
      }
      if (files.length > room) {
        setError(`Only ${room} more photograph${room > 1 ? 's' : ''} could be added (12 maximum).`);
      }
    } catch (err) {
      setError(err.message || 'The upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const removeExisting = async (imageId) => {
    if (!window.confirm('Remove this photograph from the listing?')) return;
    try {
      const res = await api(`/admin/products/${id}/images/${imageId}`, { method: 'DELETE' });
      setExistingImages(res.product.images || []);
    } catch (err) {
      setError(err.message || 'That photograph could not be removed.');
    }
  };

  const makePrimary = async (imageId) => {
    try {
      const res = await api(`/admin/products/${id}/images/${imageId}/primary`, { method: 'POST' });
      setExistingImages(res.product.images || []);
      setMessage('Cover photograph updated.');
    } catch (err) {
      setError(err.message || 'That photograph could not be reordered.');
    }
  };

  const buildPayload = (statusOverride) => ({
    name: form.name,
    brand: form.brand,
    model: form.model,
    storage: form.storage,
    colour: form.colour,
    condition: form.condition,
    description: form.description,
    price: form.price === '' ? 0 : Number(form.price),
    offerPrice: form.offerPrice === '' ? null : Number(form.offerPrice),
    isOffer: form.isOffer,
    stock: form.stock === '' ? 0 : Number(form.stock),
    availability: form.availability,
    status: statusOverride || form.status,
    featured: form.featured,
    specs: form.specs.filter((spec) => spec.label.trim() && spec.value.trim()),
    ...(mode === 'create' ? { images: pending.map((p) => p.dataUrl) } : {}),
  });

  const save = async (statusOverride) => {
    setErrors({});
    setError('');
    setMessage('');
    if (form.name.trim().length < 2) {
      setErrors({ name: 'Enter the phone name.' });
      return;
    }
    if (statusOverride === 'published' && (form.price === '' || Number(form.price) <= 0)) {
      setErrors({ price: 'Set a price in USD before publishing this phone.' });
      return;
    }
    setSaving(true);
    try {
      const payload = buildPayload(statusOverride);
      if (mode === 'create') {
        await api('/admin/products', { method: 'POST', body: payload });
      } else {
        await api(`/admin/products/${id}`, { method: 'PUT', body: payload });
      }
      navigate('/admin/products', { replace: true });
    } catch (err) {
      setErrors(err.fields || {});
      setError(err.message || 'That phone could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-loading">
        <span className="admin-spinner" aria-hidden="true" /> Loading phone…
      </div>
    );
  }

  const effective = form.isOffer && form.offerPrice !== '' ? Number(form.offerPrice) : Number(form.price || 0);

  return (
    <div className="admin-stack">
      <div className="admin-page-head">
        <div>
          <h1>{mode === 'create' ? 'Add new phone' : `Edit ${form.name || 'phone'}`}</h1>
          <p>
            {mode === 'create'
              ? 'Save as a draft while you finish the details, or publish straight away — published phones appear on the website immediately.'
              : 'Changes are live on the website as soon as you save a published phone.'}
          </p>
        </div>
        <Link className="admin-btn" to="/admin/products">
          Back to products
        </Link>
      </div>

      {error ? <p className="admin-error">{error}</p> : null}
      {message ? <p className="admin-notice">{message}</p> : null}

      <div className="admin-form-grid">
        <section className="admin-panel">
          <h2>Phone details</h2>

          <label className="admin-field">
            <span>
              Phone name <em>*</em>
            </span>
            <input
              value={form.name}
              onChange={set('name')}
              placeholder="e.g. iPhone 15 Pro Max"
              maxLength={120}
              required
            />
            {errors.name ? <em className="admin-field-error">{errors.name}</em> : null}
          </label>

          <div className="admin-field-row">
            <label className="admin-field">
              <span>
                Brand <em>*</em>
              </span>
              <select value={form.brand} onChange={set('brand')}>
                {BRANDS.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.label}
                  </option>
                ))}
              </select>
              {errors.brand ? <em className="admin-field-error">{errors.brand}</em> : null}
            </label>
            <label className="admin-field">
              <span>Model number</span>
              <input value={form.model} onChange={set('model')} placeholder="e.g. A3101" maxLength={80} />
            </label>
          </div>

          <div className="admin-field-row">
            <label className="admin-field">
              <span>Storage</span>
              <input
                value={form.storage}
                onChange={set('storage')}
                placeholder="e.g. 256GB"
                list="storage-options"
                maxLength={40}
              />
              <datalist id="storage-options">
                {STORAGE_SUGGESTIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </label>
            <label className="admin-field">
              <span>Colour</span>
              <input value={form.colour} onChange={set('colour')} placeholder="e.g. Natural Titanium" maxLength={40} />
            </label>
          </div>

          <div className="admin-field-row">
            <label className="admin-field">
              <span>Condition</span>
              <input
                value={form.condition}
                onChange={set('condition')}
                list="condition-options"
                placeholder="e.g. Excellent"
                maxLength={40}
              />
              <datalist id="condition-options">
                {CONDITIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </label>
            <label className="admin-field">
              <span>Availability</span>
              <select value={form.availability} onChange={set('availability')}>
                {AVAILABILITY.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="admin-field">
            <span>Description</span>
            <textarea
              rows={5}
              value={form.description}
              onChange={set('description')}
              placeholder="Describe the handset honestly: what is included, battery health, any marks, warranty."
              maxLength={4000}
            />
          </label>
        </section>

        <section className="admin-panel">
          <h2>Price and stock</h2>

          <div className="admin-field-row">
            <label className="admin-field">
              <span>
                Price in USD <em>*</em>
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={set('price')}
                placeholder="0.00"
              />
              {errors.price ? <em className="admin-field-error">{errors.price}</em> : null}
            </label>
            <label className="admin-field">
              <span>Units in stock</span>
              <input type="number" min="0" step="1" value={form.stock} onChange={set('stock')} />
              {errors.stock ? <em className="admin-field-error">{errors.stock}</em> : null}
            </label>
          </div>

          <label className="admin-check">
            <input type="checkbox" checked={form.isOffer} onChange={set('isOffer')} />
            <span>Show this phone as a special offer</span>
          </label>

          {form.isOffer ? (
            <label className="admin-field">
              <span>Offer price in USD</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.offerPrice}
                onChange={set('offerPrice')}
                placeholder="Lower than the normal price"
              />
              {errors.offerPrice ? <em className="admin-field-error">{errors.offerPrice}</em> : null}
            </label>
          ) : null}

          <label className="admin-check">
            <input type="checkbox" checked={form.featured} onChange={set('featured')} />
            <span>Feature on the home page</span>
          </label>

          <div className="admin-price-preview">
            <span>Website price</span>
            <strong>{usd(effective)}</strong>
          </div>

          <div className="admin-field">
            <span>Publish state</span>
            <div className="admin-row">
              <button
                type="button"
                className={`admin-btn ${form.status === 'draft' ? 'admin-btn-gold' : ''}`}
                onClick={() => setForm((prev) => ({ ...prev, status: 'draft' }))}
              >
                Draft
              </button>
              <button
                type="button"
                className={`admin-btn ${form.status === 'published' ? 'admin-btn-gold' : ''}`}
                onClick={() => setForm((prev) => ({ ...prev, status: 'published' }))}
              >
                Published
              </button>
            </div>
            <p className="admin-hint">
              {form.status === 'published'
                ? 'This phone is visible on the public website.'
                : 'Draft phones are only visible here in the dashboard.'}
            </p>
          </div>
        </section>

        <section className="admin-panel admin-panel-wide">
          <div className="admin-panel-head">
            <h2>Photographs</h2>
            <span className="admin-muted">{totalImages} of 12</span>
          </div>
          <p className="admin-hint">
            Upload several photographs straight from your computer or phone. The first photograph is the cover image
            used on the website.
          </p>

          <div className="admin-uploads">
            {existingImages.map((image, index) => (
              <figure key={image.id} className="admin-upload">
                <img src={image.url} alt="" />
                {index === 0 ? <figcaption>Cover</figcaption> : null}
                <div className="admin-upload-actions">
                  {index !== 0 ? (
                    <button type="button" className="admin-btn admin-btn-xs" onClick={() => makePrimary(image.id)}>
                      Make cover
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="admin-btn admin-btn-xs admin-btn-danger"
                    onClick={() => removeExisting(image.id)}
                  >
                    Remove
                  </button>
                </div>
              </figure>
            ))}

            {pending.map((image, index) => (
              <figure key={`${image.name}-${index}`} className="admin-upload">
                <img src={image.dataUrl} alt="" />
                <figcaption>
                  {formatBytes(image.bytes)}
                  {existingImages.length === 0 && index === 0 ? ' · Cover' : ''}
                </figcaption>
                <div className="admin-upload-actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn-xs admin-btn-danger"
                    onClick={() => setPending((prev) => prev.filter((_, i) => i !== index))}
                  >
                    Remove
                  </button>
                </div>
              </figure>
            ))}

            {totalImages < 12 ? (
              <button
                type="button"
                className="admin-upload-add"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                <span>{uploading ? 'Processing…' : '＋'}</span>
                <em>{uploading ? 'Preparing photographs' : 'Add photographs'}</em>
              </button>
            ) : null}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleFiles}
            aria-label="Upload photographs"
          />
        </section>

        <section className="admin-panel admin-panel-wide">
          <div className="admin-panel-head">
            <h2>Specifications</h2>
            <button type="button" className="admin-btn admin-btn-sm" onClick={addSpec}>
              Add specification
            </button>
          </div>
          <p className="admin-hint">
            Add the details customers ask about most — display, chip, camera, battery health. These appear in the
            specifications table on the phone page.
          </p>
          <div className="admin-spec-rows">
            {form.specs.map((spec, index) => (
              <div className="admin-spec-row" key={index}>
                <input
                  className="admin-input"
                  value={spec.label}
                  onChange={(event) => setSpec(index, 'label', event.target.value)}
                  placeholder="Label, e.g. Battery health"
                  maxLength={40}
                />
                <input
                  className="admin-input"
                  value={spec.value}
                  onChange={(event) => setSpec(index, 'value', event.target.value)}
                  placeholder="Value, e.g. 92%"
                  maxLength={120}
                />
                <button type="button" className="admin-btn admin-btn-sm" onClick={() => removeSpec(index)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="admin-savebar">
        <div>
          <strong>{form.name || 'New phone'}</strong>
          <span>
            {form.status === 'published' ? 'Published on the website' : 'Draft — hidden from the website'}
          </span>
        </div>
        <div className="admin-row">
          <button
            type="button"
            className="admin-btn admin-btn-lg"
            onClick={() => save('draft')}
            disabled={saving || uploading}
          >
            Save as draft
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-gold admin-btn-lg"
            onClick={() => save('published')}
            disabled={saving || uploading}
          >
            {saving ? 'Saving…' : 'Publish product'}
          </button>
        </div>
      </div>
    </div>
  );
}
