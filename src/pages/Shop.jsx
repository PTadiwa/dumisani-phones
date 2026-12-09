import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useSite, useDocumentTitle } from '../context/SiteContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Reveal from '../components/Reveal.jsx';
import { Search, WhatsApp } from '../components/Icons.jsx';
import { pluralise } from '../lib/format.js';

const PAGES = {
  all: {
    eyebrow: 'The showroom',
    title: 'Shop all phones',
    text: 'Every handset currently in the showroom — iPhones, Samsung Galaxy devices and other premium smartphones, each with real photographs and honest specifications.',
  },
  iphone: {
    eyebrow: 'Apple',
    title: 'iPhones',
    text: 'Apple handsets from recent flagships to trusted everyday models. Storage, condition and availability are listed on every phone.',
  },
  samsung: {
    eyebrow: 'Samsung',
    title: 'Samsung Galaxy',
    text: 'Galaxy S, Note, Z Fold and A-series handsets, inspected and listed with the exact storage and condition you are buying.',
  },
  other: {
    eyebrow: 'Beyond the big two',
    title: 'Other smartphones',
    text: 'Google Pixel, Huawei, Xiaomi, OnePlus, Tecno, Infinix and other premium handsets in the showroom.',
  },
  offers: {
    eyebrow: 'Special offers',
    title: 'Reduced handsets',
    text: 'Hand-picked phones with a reduced price. Offers stay listed until the handset is reserved or sold.',
  },
};

const PRICE_BANDS = [
  { id: '', label: 'Any price' },
  { id: '0-300', label: 'Under $300' },
  { id: '300-600', label: '$300 – $600' },
  { id: '600-1000', label: '$600 – $1,000' },
  { id: '1000-', label: '$1,000 and above' },
];

const SORTS = [
  { id: 'featured', label: 'Newest first' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'name', label: 'Name: A to Z' },
];

const AVAILABILITY = [
  { id: '', label: 'All availability' },
  { id: 'available', label: 'Available' },
  { id: 'reserved', label: 'Reserved' },
  { id: 'sold', label: 'Sold' },
];

export default function Shop({ scope = 'all' }) {
  const { settings, catalog } = useSite();
  const copy = PAGES[scope] || PAGES.all;
  useDocumentTitle(copy.title);

  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const availability = params.get('availability') || '';
  const sort = params.get('sort') || 'featured';
  const band = params.get('price') || '';
  const brandParam = params.get('brand') || '';

  const [term, setTerm] = useState(q);
  const [brand, setBrand] = useState(brandParam);
  const [limit, setLimit] = useState(12);
  const [result, setResult] = useState({ products: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const offersOnly = scope === 'offers';
  const activeBrand = scope === 'all' ? brand : scope === 'offers' ? '' : scope;

  const updateParam = useCallback(
    (key, value) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!value) next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (term !== q) updateParam('q', term);
    }, 280);
    return () => clearTimeout(timer);
  }, [term, q, updateParam]);

  useEffect(() => {
    const controller = new AbortController();
    let live = true;
    setLoading(true);
    const search = new URLSearchParams();
    if (activeBrand) search.set('brand', activeBrand);
    if (q) search.set('q', q);
    if (availability) search.set('availability', availability);
    if (sort) search.set('sort', sort);
    if (offersOnly) search.set('offers', '1');
    if (band) {
      const [min, max] = band.split('-');
      if (min) search.set('minPrice', min);
      if (max) search.set('maxPrice', max);
    }
    search.set('limit', String(limit));

    api(`/products?${search.toString()}`, { signal: controller.signal })
      .then((data) => {
        if (!live) return;
        setResult({ products: data.products || [], total: data.total || 0 });
        setError('');
      })
      .catch((err) => {
        if (!live || err.name === 'AbortError') return;
        setError(err.message || 'We could not load the showroom.');
      })
      .finally(() => {
        if (live) setLoading(false);
      });

    return () => {
      live = false;
      controller.abort();
    };
  }, [activeBrand, q, availability, sort, band, offersOnly, limit]);

  const resetFilters = () => {
    setTerm('');
    setBrand('');
    setLimit(12);
    setParams(new URLSearchParams(), { replace: true });
  };

  const hasFilters = Boolean(q || availability || band || brand || sort !== 'featured');
  const brands = catalog?.brands || [];
  const heading = activeBrand ? brands.find((b) => b.id === activeBrand) : null;

  return (
    <>
      <section className="page-head">
        <div className="container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>{copy.title}</span>
          </nav>
          <span className="eyebrow">{copy.eyebrow}</span>
          <h1>{copy.title}</h1>
          <p className="lead">{copy.text}</p>
          {heading ? <p className="muted small">{heading.blurb}</p> : null}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 8 }}>
        <div className="container">
          <div className="filter-bar">
            <div className="search-field">
              <Search size={17} />
              <input
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Search model, storage or colour"
                aria-label="Search phones"
              />
              {term ? (
                <button
                  type="button"
                  onClick={() => {
                    setTerm('');
                    updateParam('q', '');
                  }}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              ) : null}
            </div>
            <label className="select-wrap">
              <span className="sr-only">Sort phones</span>
              <select
                value={sort}
                onChange={(event) => {
                  setLimit(12);
                  updateParam('sort', event.target.value);
                }}
              >
                {SORTS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="select-wrap">
              <span className="sr-only">Filter by price</span>
              <select
                value={band}
                onChange={(event) => {
                  setLimit(12);
                  updateParam('price', event.target.value);
                }}
              >
                {PRICE_BANDS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="chip-row">
            {AVAILABILITY.map((option) => (
              <button
                key={option.id || 'all'}
                type="button"
                className={`chip ${availability === option.id ? 'active' : ''}`}
                onClick={() => {
                  setLimit(12);
                  updateParam('availability', option.id);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>

          {scope === 'all' && brands.length ? (
            <div className="chip-row">
              <button
                type="button"
                className={`chip ${brand === '' ? 'active' : ''}`}
                onClick={() => {
                  setBrand('');
                  setLimit(12);
                  updateParam('brand', '');
                }}
              >
                All brands
              </button>
              {brands.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip ${brand === item.id ? 'active' : ''}`}
                  onClick={() => {
                    setBrand(item.id);
                    setLimit(12);
                    updateParam('brand', item.id);
                  }}
                >
                  {item.short || item.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="results-head">
            <span className="muted small">
              {loading ? 'Loading handsets…' : `${pluralise(result.total, 'phone')} found`}
            </span>
            {hasFilters ? (
              <button type="button" className="link-btn" onClick={resetFilters}>
                Reset filters
              </button>
            ) : null}
          </div>

          {error ? (
            <div className="alert alert-error">
              <strong>We could not load the showroom.</strong>
              <span>{error}</span>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          ) : loading ? (
            <div className="product-grid">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div className="skeleton skeleton-card" key={i} />
              ))}
            </div>
          ) : result.products.length ? (
            <>
              <div className="product-grid">
                {result.products.map((product, index) => (
                  <Reveal key={product.id} delay={Math.min(index, 5) * 60}>
                    <ProductCard product={product} />
                  </Reveal>
                ))}
              </div>
              {result.products.length < result.total ? (
                <div style={{ textAlign: 'center', marginTop: 34 }}>
                  <button type="button" className="btn btn-outline" onClick={() => setLimit((n) => n + 12)}>
                    Load more phones
                  </button>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              title={hasFilters ? 'No phones match these filters' : 'Nothing listed here yet'}
              text={
                hasFilters
                  ? 'Try a different search term, price range or availability — or ask us directly on WhatsApp.'
                  : 'This section is being restocked. Message us on WhatsApp and we will tell you what is available right now.'
              }
              actionLabel={hasFilters ? 'Reset filters' : undefined}
              onAction={hasFilters ? resetFilters : undefined}
              actionTo={hasFilters ? undefined : '/shop'}
              secondary={
                <a
                  className="btn btn-ghost"
                  href={settings.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsApp size={17} /> Ask on WhatsApp
                </a>
              }
            />
          )}
        </div>
      </section>
    </>
  );
}
