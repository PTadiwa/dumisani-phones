import crypto from 'node:crypto';
import { getState, nextId, persist, nowIso, httpError } from './store.js';

const SESSION_COOKIE = 'dm_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;
const KEYLEN = 64;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, KEYLEN).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  try {
    const [alg, salt, hash] = String(stored || '').split('$');
    if (alg !== 'scrypt' || !salt || !hash) return false;
    const expected = Buffer.from(hash, 'hex');
    const actual = crypto.scryptSync(String(password), salt, expected.length);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function passwordProblem(password) {
  const value = String(password || '');
  if (value.length < 10) return 'Use at least 10 characters for the password.';
  if (value.length > 200) return 'That password is too long.';
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return 'Include at least one letter and one number in the password.';
  }
  return null;
}

export function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of String(header).split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    if (!key) continue;
    out[key] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function pruneSessions() {
  const state = getState();
  const now = Date.now();
  const before = state.sessions.length;
  state.sessions = state.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  if (state.sessions.length !== before) persist();
}

export function createSession(adminId, req) {
  const state = getState();
  pruneSessions();
  const token = crypto.randomBytes(32).toString('hex');
  const session = {
    id: nextId('sess', 'sessions'),
    tokenHash: hashToken(token),
    adminId,
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    ip: String(req?.ip || '').slice(0, 60),
    userAgent: String(req?.headers?.['user-agent'] || '').slice(0, 160),
  };
  state.sessions.push(session);
  persist();
  return { token, session };
}

export function sessionCookie(token, { secure }) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function clearCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function isSecureRequest(req) {
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return proto === 'https';
}

export function currentAdmin(req) {
  const cookies = parseCookies(req.headers?.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const state = getState();
  const tokenHash = hashToken(token);
  const session = state.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    state.sessions = state.sessions.filter((s) => s.id !== session.id);
    persist();
    return null;
  }
  const admin = state.admins.find((a) => a.id === session.adminId);
  if (!admin) return null;
  return { admin, session };
}

export function destroySession(req) {
  const cookies = parseCookies(req.headers?.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token) return;
  const state = getState();
  const tokenHash = hashToken(token);
  const before = state.sessions.length;
  state.sessions = state.sessions.filter((s) => s.tokenHash !== tokenHash);
  if (state.sessions.length !== before) persist();
}

export function findAdminByEmail(email) {
  const state = getState();
  const normalized = String(email || '').trim().toLowerCase();
  return state.admins.find((a) => a.email === normalized) || null;
}

export function createAdmin({ email, password, name }) {
  const state = getState();
  const normalized = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw httpError(400, 'Enter a valid email address.');
  }
  const problem = passwordProblem(password);
  if (problem) throw httpError(400, problem);
  if (state.admins.some((a) => a.email === normalized)) {
    throw httpError(409, 'An administrator with that email already exists.');
  }
  const admin = {
    id: nextId('adm', 'admins'),
    email: normalized,
    name: String(name || 'Administrator').slice(0, 80),
    passwordHash: hashPassword(password),
    createdAt: nowIso(),
    lastLoginAt: null,
  };
  state.admins.push(admin);
  persist();
  return admin;
}

export function publicAdmin(admin) {
  if (!admin) return null;
  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    createdAt: admin.createdAt,
    lastLoginAt: admin.lastLoginAt,
  };
}

/* --- simple in-memory rate limiting for auth and public forms --- */
const buckets = new Map();

export function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }
  entry.count += 1;
  if (entry.count > limit) {
    return { allowed: false, remaining: 0, retryAfterMs: entry.resetAt - now };
  }
  return { allowed: true, remaining: limit - entry.count };
}

export function resetRateLimits() {
  buckets.clear();
}
