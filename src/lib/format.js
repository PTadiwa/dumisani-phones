export function usd(value) {
  const amount = Number(value) || 0;
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  });
}

export function dateLabel(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function dateTimeLabel(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function relativeDay(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return dateLabel(value);
}

export function digitsOnly(value) {
  return String(value || '').replace(/[^\d]/g, '');
}

export function whatsappLink(number, message = '') {
  const digits = digitsOnly(number);
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}

export function whatsappDisplay(number) {
  const digits = digitsOnly(number);
  if (digits.length === 12 && digits.startsWith('263')) {
    return `+263 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return number || '';
}

export function stockLabel(product) {
  if (!product) return '';
  if (product.availability === 'sold') return 'Sold';
  if (product.availability === 'reserved') return 'Reserved';
  if (Number(product.stock) > 0) {
    return Number(product.stock) === 1 ? '1 unit available' : `${product.stock} units available`;
  }
  return 'Available';
}

export function availabilityTone(value) {
  if (value === 'sold') return 'sold';
  if (value === 'reserved') return 'reserved';
  return 'available';
}

export function pluralise(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural || `${singular}s`}`;
}
