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

export const INVITE_TTL_MS = 1000 * 60 * 60 * 72;
export const RESET_TTL_MS = 1000 * 60 * 60 * 2;

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function emailProblem(email) {
  const value = normalizeEmail(email);
  if (!value) return 'Enter the administrator email address.';
  if (value.length > 160) return 'That email address is too long.';
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value)) {
    return 'Enter a valid email address, for example name@business.com.';
  }
  return null;
}

export function normalizePhone(phone) {
  const raw = String(phone || '').trim();
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return '';
  return `${raw.startsWith('+') ? '+' : ''}${digits}`.slice(0, 20);
}

export function phoneProblem(phone) {
  const value = normalizePhone(phone);
  if (!value) return 'Enter a phone number so the team can be reached.';
  const digits = value.replace(/[^0-9]/g, '');
  if (digits.length < 7) return 'That phone number looks too short. Include the full number.';
  if (digits.length > 15) return 'That phone number looks too long.';
  return null;
}

export function nameProblem(name) {
  const value = String(name || '').trim();
  if (value.length < 2) return 'Enter the administrator full name.';
  if (value.length > 80) return 'That name is too long.';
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

export function createAdmin({ email, password, name, phone, role = 'admin', invitedBy = null }) {
  const state = getState();
  const normalized = normalizeEmail(email);
  const emailIssue = emailProblem(normalized);
  if (emailIssue) throw httpError(422, emailIssue, { fields: { email: emailIssue } });
  const nameIssue = nameProblem(name);
  if (nameIssue) throw httpError(422, nameIssue, { fields: { name: nameIssue } });
  const phoneIssue = normalizePhone(phone) ? phoneProblem(phone) : null;
  if (phoneIssue) throw httpError(422, phoneIssue, { fields: { phone: phoneIssue } });
  const problem = passwordProblem(password);
  if (problem) throw httpError(422, problem, { fields: { password: problem } });
  if (state.admins.some((a) => a.email === normalized)) {
    throw httpError(409, 'An administrator with that email already exists. Please sign in instead.');
  }
  const admin = {
    id: nextId('adm', 'admins'),
    email: normalized,
    name: String(name || 'Administrator').trim().slice(0, 80),
    phone: normalizePhone(phone),
    role: role === 'owner' ? 'owner' : 'admin',
    invitedBy: invitedBy || null,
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
    phone: admin.phone || '',
    role: admin.role || 'admin',
    createdAt: admin.createdAt,
    lastLoginAt: admin.lastLoginAt,
  };
}

/* --- one-time invitation links for additional administrators --- */

function issueToken() {
  const token = crypto.randomBytes(24).toString('hex');
  return { token, tokenHash: hashToken(token) };
}

function invitationStatus(invitation) {
  if (invitation.acceptedAt) return 'accepted';
  if (invitation.revokedAt) return 'revoked';
  if (new Date(invitation.expiresAt || 0).getTime() <= Date.now()) return 'expired';
  return 'pending';
}

export function createInvitation({ email, name, createdBy, role = 'admin' }) {
  const state = getState();
  const normalized = normalizeEmail(email);
  const issue = emailProblem(normalized);
  if (issue) throw httpError(422, issue, { fields: { email: issue } });
  if (state.admins.some((a) => a.email === normalized)) {
    throw httpError(409, 'That email already belongs to an administrator.');
  }
  const existing = state.invitations.find(
    (i) => i.email === normalized && invitationStatus(i) === 'pending',
  );
  if (existing) {
    throw httpError(409, 'There is already a pending invitation for that email. Revoke it first to issue a new one.');
  }
  const { token, tokenHash } = issueToken();
  const invitation = {
    id: nextId('inv', 'invitations'),
    email: normalized,
    name: String(name || '').trim().slice(0, 80),
    role: role === 'owner' ? 'owner' : 'admin',
    tokenHash,
    createdBy: createdBy?.id || null,
    createdByName: createdBy?.name || 'Administrator',
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
    acceptedAt: null,
    acceptedByAdminId: null,
    revokedAt: null,
  };
  state.invitations.unshift(invitation);
  persist();
  return { invitation, token };
}

export function findInvitationByToken(token) {
  if (!token) return null;
  const state = getState();
  const hash = hashToken(token);
  return state.invitations.find((i) => i.tokenHash === hash) || null;
}

export function invitationProblem(invitation) {
  if (!invitation) return 'That invitation link is not valid. Ask an administrator to send a new one.';
  const status = invitationStatus(invitation);
  if (status === 'revoked') return 'That invitation has been cancelled. Ask an administrator for a new one.';
  if (status === 'accepted') return 'That invitation has already been used. Please sign in instead.';
  if (status === 'expired') return 'That invitation has expired. Ask an administrator for a new one.';
  return null;
}

export function publicInvitation(invitation) {
  return {
    id: invitation.id,
    email: invitation.email,
    name: invitation.name,
    role: invitation.role,
    createdByName: invitation.createdByName,
    createdAt: invitation.createdAt,
    expiresAt: invitation.expiresAt,
    acceptedAt: invitation.acceptedAt,
    revokedAt: invitation.revokedAt,
    status: invitationStatus(invitation),
  };
}

/* --- administrator-approved password resets --- */

export function createResetRequest(admin) {
  const state = getState();
  const pending = state.resetRequests.find(
    (r) => r.adminId === admin.id && r.status === 'pending',
  );
  if (pending) return pending;
  const request = {
    id: nextId('rst', 'resetRequests'),
    adminId: admin.id,
    email: admin.email,
    name: admin.name,
    status: 'pending',
    requestedAt: nowIso(),
    approvedAt: null,
    approvedBy: '',
    tokenHash: null,
    expiresAt: null,
    usedAt: null,
  };
  state.resetRequests.unshift(request);
  persist();
  return request;
}

export function approveResetRequest(request, approvedBy) {
  const { token, tokenHash } = issueToken();
  request.status = 'approved';
  request.tokenHash = tokenHash;
  request.approvedAt = nowIso();
  request.approvedBy = approvedBy?.email || 'Administrator';
  request.expiresAt = new Date(Date.now() + RESET_TTL_MS).toISOString();
  persist();
  return token;
}

export function findResetRequestByToken(token) {
  if (!token) return null;
  const state = getState();
  const hash = hashToken(token);
  return state.resetRequests.find((r) => r.tokenHash && r.tokenHash === hash) || null;
}

export function resetRequestProblem(request) {
  if (!request) return 'That password reset link is not valid. Request a new one from the sign-in page.';
  if (request.status === 'used') return 'That reset link has already been used. Request a new one.';
  if (request.status !== 'approved') return 'That reset request has not been approved by an administrator yet.';
  if (new Date(request.expiresAt || 0).getTime() <= Date.now()) return 'That reset link has expired. Request a new one.';
  return null;
}

export function resetRequestStatus(request) {
  if (request.status === 'used') return 'used';
  if (request.status === 'approved') {
    return new Date(request.expiresAt || 0).getTime() <= Date.now() ? 'expired' : 'approved';
  }
  return request.status;
}

export function publicResetRequest(request) {
  return {
    id: request.id,
    adminId: request.adminId,
    email: request.email,
    name: request.name,
    status: resetRequestStatus(request),
    requestedAt: request.requestedAt,
    approvedAt: request.approvedAt,
    approvedBy: request.approvedBy,
    expiresAt: request.expiresAt,
    usedAt: request.usedAt,
  };
}

/** Drops every session for an administrator, optionally keeping one token alive. */
export function invalidateSessions(adminId, { keepToken } = {}) {
  const state = getState();
  const keepHash = keepToken ? hashToken(keepToken) : null;
  const before = state.sessions.length;
  state.sessions = state.sessions.filter(
    (s) => s.adminId !== adminId || (keepHash && s.tokenHash === keepHash),
  );
  if (state.sessions.length !== before) persist();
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
