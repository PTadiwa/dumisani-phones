import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(SERVER_DIR, '..');
export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(ROOT_DIR, 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const DB_FILE = path.join(DATA_DIR, 'db.json');

export const DEFAULT_SETTINGS = {
  businessName: 'Dumisani Mobiles',
  tagline: 'Premium smartphones, honestly presented.',
  heroHeadline: 'Flagship phones, hand-checked and fairly priced.',
  heroSubcopy:
    'A curated showroom of iPhones, Samsung Galaxy devices and other premium smartphones. Every handset is inspected, listed in USD, and reserved for you through a personal WhatsApp conversation.',
  whatsapp: '+263788579424',
  email: '',
  hours: 'Monday to Saturday, 9:00 – 18:00',
  instagram: '',
  facebook: '',
  aboutTitle: 'A showroom built on trust, not guesswork.',
  aboutBody:
    'Dumisani Mobiles is a smartphone showroom specialising in iPhones, Samsung Galaxy handsets and other premium smartphones.\n\nEvery phone in the showroom is described exactly as it is: the real storage, the real colour, the real condition and the real availability. Nothing is listed as in stock unless it is physically with us.\n\nWe do not take online payments. You browse the catalogue, enquire on WhatsApp, and we arrange a personal viewing before you decide. Collection is arranged directly with you once you are completely satisfied.',
  collectionNote:
    'We do not publish a walk-in address. Viewing and collection are arranged personally on WhatsApp once we have confirmed the phone you want.',
  announcement: 'Viewing and collection arranged personally on WhatsApp · +263 78 857 9424',
  currency: 'USD',
  lowStockThreshold: 2,
  enquiryNote: 'Tell us which phone you are interested in and we will confirm availability.',
};

function defaultState() {
  return {
    version: 1,
    seq: {},
    admins: [],
    sessions: [],
    invitations: [],
    resetRequests: [],
    products: [],
    enquiries: [],
    sales: [],
    images: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

let state = null;

function ensureDirs() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export function persist() {
  const current = getState();
  ensureDirs();
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(current), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

export function getState() {
  if (state) return state;
  ensureDirs();
  let parsed = null;
  try {
    parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn('[store] database unreadable, starting a fresh catalogue:', err.message);
    }
  }
  const base = defaultState();
  if (parsed && typeof parsed === 'object') {
    state = {
      ...base,
      ...parsed,
      seq: { ...base.seq, ...(parsed.seq || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
    };
  } else {
    state = base;
  }
  for (const key of ['admins', 'sessions', 'invitations', 'resetRequests', 'products', 'enquiries', 'sales']) {
    if (!Array.isArray(state[key])) state[key] = [];
  }
  if (!state.images || typeof state.images !== 'object') state.images = {};
  if (!parsed) persist();
  return state;
}

/** Resets the in-memory cache (used by tests). */
export function reloadState() {
  state = null;
  return getState();
}

export function nextId(prefix, key = prefix) {
  const current = getState();
  const n = Number(current.seq[key] || 0) + 1;
  current.seq[key] = n;
  return `${prefix}_${n}`;
}

const JPEG = Buffer.from([0xff, 0xd8, 0xff]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer.subarray(0, 3).equals(JPEG)) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(PNG)) return 'image/png';
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function decodeDataUrl(input) {
  if (typeof input !== 'string') return null;
  const match = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(input.trim());
  if (!match) return null;
  return Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
}

export const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

export function saveImage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw httpError(400, 'That image could not be read. Please choose the photo again.');
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw httpError(413, 'Each photo must be smaller than 6 MB.');
  }
  const mime = detectImageType(buffer);
  if (!mime) {
    throw httpError(400, 'Photos must be JPG, PNG or WebP images.');
  }
  const current = getState();
  const id = nextId('img', 'images');
  fs.writeFileSync(path.join(UPLOAD_DIR, id), buffer);
  current.images[id] = { id, mime, size: buffer.length, createdAt: new Date().toISOString() };
  return current.images[id];
}

export function getImage(id) {
  const current = getState();
  const meta = current.images[id];
  if (!meta) return null;
  const filePath = path.join(UPLOAD_DIR, id);
  if (!fs.existsSync(filePath)) return null;
  return { meta, filePath };
}

export function deleteImage(id) {
  const current = getState();
  if (!current.images[id]) return false;
  delete current.images[id];
  try {
    fs.unlinkSync(path.join(UPLOAD_DIR, id));
  } catch {
    /* file already gone */
  }
  return true;
}

export function httpError(status, message, details) {
  const err = new Error(message);
  err.status = status;
  if (details) err.details = details;
  return err;
}

export function nowIso() {
  return new Date().toISOString();
}
