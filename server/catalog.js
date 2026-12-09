export const BRANDS = [
  {
    id: 'iphone',
    label: 'iPhone',
    short: 'iPhones',
    path: '/iphones',
    blurb: 'Apple handsets with verified storage, battery health and true condition.',
  },
  {
    id: 'samsung',
    label: 'Samsung',
    short: 'Samsung Galaxy',
    path: '/samsung',
    blurb: 'Galaxy S, Note, Z Fold and A-series devices, ready for viewing.',
  },
  {
    id: 'other',
    label: 'Other Smartphones',
    short: 'Other',
    path: '/other-phones',
    blurb: 'Selected flagship and mid-range handsets from other trusted brands.',
  },
];

export const BRAND_IDS = BRANDS.map((b) => b.id);

export const AVAILABILITY = [
  { id: 'available', label: 'Available' },
  { id: 'reserved', label: 'Reserved' },
  { id: 'sold', label: 'Sold' },
];
export const AVAILABILITY_IDS = AVAILABILITY.map((a) => a.id);

export const STATUSES = ['draft', 'published'];
export const SORTS = ['newest', 'price-asc', 'price-desc', 'name'];
export const CONDITIONS = ['Brand new', 'Open box', 'Excellent', 'Good', 'Refurbished'];

export function brandLabel(id) {
  return BRANDS.find((b) => b.id === id)?.label || 'Smartphone';
}

export function availabilityLabel(id) {
  return AVAILABILITY.find((a) => a.id === id)?.label || 'Available';
}

export function formatUsd(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '0.00';
  return amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function priceLabel(product) {
  if (!product) return 'Price on request';
  const price = Number(product.price) || 0;
  if (price <= 0) return 'Price on request';
  return `$${formatUsd(price)}`;
}

export function effectivePrice(product) {
  const price = Number(product.price) || 0;
  const offer = Number(product.offerPrice);
  if (product.isOffer && Number.isFinite(offer) && offer > 0 && offer < price) return offer;
  return price;
}

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

export function normalizeWhatsAppNumber(raw) {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (digits.startsWith('00')) return digits.slice(2);
  return digits;
}

export function buildWhatsAppUrl(number, message) {
  const digits = normalizeWhatsAppNumber(number);
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/263788579424';
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function productEnquiryMessage(product, settings = {}) {
  const business = settings.businessName || 'Dumisani Mobiles';
  const price = Number(product.price) || 0;
  const offer = effectivePrice(product);
  const lines = [
    `Hello ${business}, I would like to enquire about this phone:`,
    '',
    `Phone: ${product.name}`,
    `Storage: ${product.storage || 'Not specified'}`,
  ];
  if (product.colour) lines.push(`Colour: ${product.colour}`);
  if (product.condition) lines.push(`Condition: ${product.condition}`);
  if (price > 0) {
    const base = `Price: $${formatUsd(offer)} USD`;
    lines.push(
      product.isOffer && offer < price ? `${base} (special offer, usually $${formatUsd(price)} USD)` : base,
    );
  } else {
    lines.push('Price: Please confirm the current price');
  }
  lines.push(`Availability: ${availabilityLabel(product.availability)}`);
  lines.push('');
  lines.push('Please confirm this handset and arrange a viewing and collection with me.');
  return lines.join('\n');
}

export function generalEnquiryMessage(settings = {}) {
  const business = settings.businessName || 'Dumisani Mobiles';
  return `Hello ${business}, I would like to enquire about the phones you have available. Please let me know what you can arrange for viewing and collection.`;
}

export function publicSettings(settings = {}) {
  return {
    businessName: settings.businessName,
    tagline: settings.tagline,
    heroHeadline: settings.heroHeadline,
    heroSubcopy: settings.heroSubcopy,
    whatsapp: settings.whatsapp,
    whatsappDigits: normalizeWhatsAppNumber(settings.whatsapp),
    whatsappUrl: buildWhatsAppUrl(settings.whatsapp, generalEnquiryMessage(settings)),
    email: settings.email || '',
    hours: settings.hours || '',
    instagram: settings.instagram || '',
    facebook: settings.facebook || '',
    aboutTitle: settings.aboutTitle,
    aboutBody: settings.aboutBody,
    collectionNote: settings.collectionNote,
    announcement: settings.announcement,
    currency: 'USD',
  };
}

export function productImages(product) {
  const ids = Array.isArray(product.imageIds) ? product.imageIds : [];
  return ids.map((id) => ({ id, url: `/api/images/${id}` }));
}

export function toPublicProduct(product, settings = {}) {
  if (!product) return null;
  const images = productImages(product);
  const message = productEnquiryMessage(product, settings);
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    brandLabel: brandLabel(product.brand),
    model: product.model || '',
    storage: product.storage || '',
    colour: product.colour || '',
    condition: product.condition || '',
    description: product.description || '',
    price: Number(product.price) || 0,
    priceLabel: priceLabel(product),
    offerPrice: product.isOffer ? product.offerPrice : null,
    isOffer: Boolean(product.isOffer),
    effectivePrice: effectivePrice(product),
    effectivePriceLabel: `$${formatUsd(effectivePrice(product))}`,
    currency: 'USD',
    stock: Number(product.stock) || 0,
    availability: product.availability,
    availabilityLabel: availabilityLabel(product.availability),
    specs: Array.isArray(product.specs) ? product.specs : [],
    images,
    primaryImage: images[0]?.url || null,
    featured: Boolean(product.featured),
    isSample: Boolean(product.isSample),
    createdAt: product.createdAt,
    publishedAt: product.publishedAt || null,
    whatsappMessage: message,
    whatsappUrl: buildWhatsAppUrl(settings.whatsapp, message),
  };
}

export function toAdminProduct(product) {
  if (!product) return null;
  return {
    ...product,
    brandLabel: brandLabel(product.brand),
    availabilityLabel: availabilityLabel(product.availability),
    images: productImages(product),
    effectivePrice: effectivePrice(product),
  };
}

export function sortProducts(products, sort) {
  const list = [...products];
  switch (sort) {
    case 'price-asc':
      return list.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    case 'price-desc':
      return list.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    case 'name':
      return list.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return list.sort((a, b) => {
        const aTime = new Date(a.publishedAt || a.createdAt || 0).getTime();
        const bTime = new Date(b.publishedAt || b.createdAt || 0).getTime();
        return bTime - aTime;
      });
  }
}

export function filterProducts(products, params = {}) {
  const q = String(params.q || params.search || '').trim().toLowerCase();
  const brand = String(params.brand || params.category || '').trim().toLowerCase();
  const availability = String(params.availability || '').trim().toLowerCase();
  const offersOnly = String(params.offers || '') === '1' || params.offers === true;
  const min = params.minPrice !== undefined && params.minPrice !== '' ? Number(params.minPrice) : null;
  const max = params.maxPrice !== undefined && params.maxPrice !== '' ? Number(params.maxPrice) : null;

  return products.filter((product) => {
    if (brand && brand !== 'all' && product.brand !== brand) return false;
    if (availability && availability !== 'all' && product.availability !== availability) return false;
    if (offersOnly && !product.isOffer) return false;
    const price = effectivePrice(product);
    if (min !== null && Number.isFinite(min) && price < min) return false;
    if (max !== null && Number.isFinite(max) && price > max) return false;
    if (q) {
      const haystack = [
        product.name,
        product.model,
        product.storage,
        product.colour,
        product.condition,
        brandLabel(product.brand),
        product.description,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

function asText(value, max) {
  return String(value === undefined || value === null ? '' : value)
    .trim()
    .slice(0, max);
}

export function validateProductInput(body = {}) {
  const errors = {};
  const value = {};

  value.name = asText(body.name, 120);
  if (value.name.length < 2) errors.name = 'Enter the phone name, for example "iPhone 15 Pro Max".';

  value.brand = asText(body.brand, 20).toLowerCase();
  if (!BRAND_IDS.includes(value.brand)) errors.brand = 'Choose iPhone, Samsung or Other Smartphones.';

  value.model = asText(body.model, 80);
  value.storage = asText(body.storage, 40);
  value.colour = asText(body.colour, 40);
  value.condition = asText(body.condition, 40);
  value.description = asText(body.description, 4000);

  const price = Number(body.price);
  if (!Number.isFinite(price) || price < 0) {
    errors.price = 'Enter the price in USD using numbers only.';
    value.price = 0;
  } else if (price > 10000000) {
    errors.price = 'That price looks too high — check the amount.';
    value.price = 0;
  } else {
    value.price = Math.round(price * 100) / 100;
  }

  const rawOffer = body.offerPrice;
  const hasOffer = rawOffer !== undefined && rawOffer !== null && String(rawOffer).trim() !== '';
  if (hasOffer) {
    const offer = Number(rawOffer);
    if (!Number.isFinite(offer) || offer <= 0) {
      errors.offerPrice = 'Enter a valid offer price, or leave it empty.';
      value.offerPrice = null;
    } else if (value.price > 0 && offer >= value.price) {
      errors.offerPrice = 'The offer price must be lower than the normal price.';
      value.offerPrice = null;
    } else {
      value.offerPrice = Math.round(offer * 100) / 100;
    }
  } else {
    value.offerPrice = null;
  }

  value.isOffer = Boolean(body.isOffer) && value.offerPrice !== null;

  const stockRaw = body.stock === undefined || body.stock === null || body.stock === '' ? 0 : Number(body.stock);
  if (!Number.isInteger(stockRaw) || stockRaw < 0 || stockRaw > 100000) {
    errors.stock = 'Stock must be a whole number of 0 or more.';
    value.stock = 0;
  } else {
    value.stock = stockRaw;
  }

  value.availability = asText(body.availability, 20).toLowerCase() || 'available';
  if (!AVAILABILITY_IDS.includes(value.availability)) {
    errors.availability = 'Choose Available, Reserved or Sold.';
    value.availability = 'available';
  }

  value.status = asText(body.status, 20).toLowerCase() || 'draft';
  if (!STATUSES.includes(value.status)) {
    errors.status = 'Choose Draft or Published.';
    value.status = 'draft';
  }

  value.featured = Boolean(body.featured);

  const specs = Array.isArray(body.specs) ? body.specs : [];
  value.specs = specs
    .map((spec) => ({ label: asText(spec?.label, 40), value: asText(spec?.value, 120) }))
    .filter((spec) => spec.label && spec.value)
    .slice(0, 24);

  const images = Array.isArray(body.images) ? body.images : [];
  if (images.length > 12) errors.images = 'You can attach up to 12 photographs per phone.';
  value.images = images.slice(0, 12);

  if (value.status === 'published' && value.price <= 0) {
    errors.price = 'Set a price in USD before publishing this phone.';
  }
  if (value.status === 'published' && value.availability === 'sold' && value.stock > 0) {
    value.stock = 0;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function categoryCounts(products) {
  const counts = { all: products.length, iphone: 0, samsung: 0, other: 0, offers: 0, available: 0 };
  for (const product of products) {
    if (counts[product.brand] !== undefined) counts[product.brand] += 1;
    if (product.isOffer) counts.offers += 1;
    if (product.availability === 'available') counts.available += 1;
  }
  return counts;
}
