import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT_DIR,
  getState,
  persist,
  nextId,
  saveImage,
  getImage,
  deleteImage,
  decodeDataUrl,
  nowIso,
  httpError,
} from './store.js';
import * as auth from './auth.js';
import {
  BRANDS,
  AVAILABILITY,
  CONDITIONS,
  brandLabel,
  availabilityLabel,
  categoryCounts,
  effectivePrice,
  filterProducts,
  publicSettings,
  slugify,
  sortProducts,
  toAdminProduct,
  toPublicProduct,
  validateProductInput,
} from './catalog.js';

const DEMO_PHONES = [
  {
    name: 'iPhone 15 Pro Max',
    brand: 'iphone',
    model: 'A3106',
    storage: '256GB',
    colour: 'Natural Titanium',
    condition: 'Brand new',
    price: 1299,
    stock: 2,
    availability: 'available',
    featured: true,
    description:
      'Sealed iPhone 15 Pro Max in Natural Titanium with the titanium frame, A17 Pro chip and 5x tetraprism telephoto camera. Supplied with its original box and cable.',
    specs: [
      { label: 'Display', value: '6.7" Super Retina XDR, 120Hz ProMotion' },
      { label: 'Chip', value: 'A17 Pro' },
      { label: 'Camera', value: '48MP main · 5x telephoto' },
      { label: 'Battery health', value: '100% (sealed)' },
    ],
  },
  {
    name: 'iPhone 13',
    brand: 'iphone',
    model: 'A2633',
    storage: '128GB',
    colour: 'Midnight',
    condition: 'Excellent',
    price: 549,
    stock: 1,
    availability: 'available',
    description:
      'Pre-owned iPhone 13 in Midnight, fully tested with no face or back damage. Battery health confirmed above 88% at the time of listing.',
    specs: [
      { label: 'Display', value: '6.1" Super Retina XDR' },
      { label: 'Chip', value: 'A15 Bionic' },
      { label: 'Camera', value: 'Dual 12MP' },
      { label: 'Battery health', value: '88%+' },
    ],
  },
  {
    name: 'Samsung Galaxy S24 Ultra',
    brand: 'samsung',
    model: 'SM-S928B',
    storage: '512GB',
    colour: 'Titanium Gray',
    condition: 'Brand new',
    price: 1199,
    stock: 1,
    availability: 'available',
    featured: true,
    description:
      'Sealed Galaxy S24 Ultra with S Pen, titanium body and Galaxy AI features. Dual SIM, 512GB storage, complete with box and cable.',
    specs: [
      { label: 'Display', value: '6.8" QHD+ Dynamic AMOLED 2X, 120Hz' },
      { label: 'Chip', value: 'Snapdragon 8 Gen 3 for Galaxy' },
      { label: 'Camera', value: '200MP main · 5x optical zoom' },
      { label: 'Battery', value: '5000mAh, 45W charging' },
    ],
  },
  {
    name: 'Samsung Galaxy A55',
    brand: 'samsung',
    model: 'SM-A556E',
    storage: '128GB',
    colour: 'Awesome Navy',
    condition: 'Brand new',
    price: 329,
    stock: 3,
    availability: 'available',
    description:
      'Brand new Galaxy A55 5G with a metal frame, Super AMOLED display and 4 years of promised security updates.',
    specs: [
      { label: 'Display', value: '6.6" Super AMOLED, 120Hz' },
      { label: 'Chip', value: 'Exynos 1480' },
      { label: 'Camera', value: '50MP main, OIS' },
      { label: 'Battery', value: '5000mAh' },
    ],
  },
  {
    name: 'Google Pixel 8 Pro',
    brand: 'other',
    model: 'GC3VE',
    storage: '128GB',
    colour: 'Obsidian',
    condition: 'Excellent',
    price: 699,
    stock: 1,
    availability: 'reserved',
    description:
      'Pre-owned Pixel 8 Pro in Obsidian with the Tensor G3 chip and seven years of OS updates. Clean condition, fully tested.',
    specs: [
      { label: 'Display', value: '6.7" Super Actua LTPO, 120Hz' },
      { label: 'Chip', value: 'Google Tensor G3' },
      { label: 'Camera', value: '50MP main · 48MP ultrawide' },
      { label: 'Battery', value: '5050mAh' },
    ],
  },
  {
    name: 'iPhone 14',
    brand: 'iphone',
    model: 'A2882',
    storage: '128GB',
    colour: 'Blue',
    condition: 'Good',
    price: 649,
    offerPrice: 599,
    isOffer: true,
    stock: 1,
    availability: 'available',
    description:
      'Pre-owned iPhone 14 in Blue with light signs of use on the frame and a clean screen. Special showroom price for the week.',
    specs: [
      { label: 'Display', value: '6.1" Super Retina XDR' },
      { label: 'Chip', value: 'A15 Bionic' },
      { label: 'Camera', value: 'Dual 12MP' },
      { label: 'Battery health', value: '90%' },
    ],
  },
];

function resolveImages(entries) {
  const ids = [];
  for (const entry of entries) {
    if (!entry) continue;
    if (typeof entry === 'string') {
      if (entry.startsWith('data:')) {
        const buffer = decodeDataUrl(entry);
        if (!buffer) {
          throw httpError(400, 'One of the photos could not be read. Please choose it again.');
        }
        ids.push(saveImage(buffer).id);
        continue;
      }
      ids.push(entry);
      continue;
    }
    if (entry.id) {
      ids.push(entry.id);
      continue;
    }
    const dataUrl = entry.dataUrl || entry.data;
    if (!dataUrl) continue;
    const buffer = decodeDataUrl(dataUrl);
    if (!buffer) {
      throw httpError(400, 'One of the photos could not be read. Please choose it again.');
    }
    ids.push(saveImage(buffer).id);
  }
  return ids;
}

function uniqueSlug(name, storage, id, state, currentSlug) {
  const base = slugify([name, storage].filter(Boolean).join(' ')) || slugify(id);
  const taken = state.products.filter((p) => p.id !== id).map((p) => p.slug);
  if (currentSlug && currentSlug.startsWith(base) && !taken.includes(currentSlug)) return currentSlug;
  if (!taken.includes(base)) return base;
  return `${base}-${String(id).replace(/[^a-z0-9]/gi, '').slice(-4)}`;
}

function applyImagesToProduct(product, entries, state) {
  const resolved = resolveImages(entries);
  const valid = resolved.filter((id) => Boolean(state.images[id]));
  const keep = new Set(valid);
  for (const oldId of product.imageIds || []) {
    if (!keep.has(oldId)) deleteImage(oldId);
  }
  product.imageIds = valid;
}

function publicProductList(params = {}) {
  const state = getState();
  const published = state.products.filter((p) => p.status === 'published');
  const filtered = filterProducts(published, params);
  const sorted = sortProducts(filtered, params.sort);
  const limit = Math.min(Math.max(Number(params.limit) || 48, 1), 200);
  const offset = Math.max(Number(params.offset) || 0, 0);
  return {
    products: sorted.slice(offset, offset + limit).map((p) => toPublicProduct(p, state.settings)),
    total: sorted.length,
    limit,
    offset,
  };
}

export function createApp() {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "img-src 'self' data: blob:",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "script-src 'self'",
        "connect-src 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
        "base-uri 'self'",
      ].join('; '),
    );
    if (auth.isSecureRequest(req)) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(express.json({ limit: '14mb' }));

  const api = express.Router();

  const requireAdmin = (req, res, next) => {
    const ctx = auth.currentAdmin(req);
    if (!ctx) {
      res.status(401).json({ error: 'Please sign in to the administrator dashboard.' });
      return;
    }
    req.admin = ctx.admin;
    next();
  };

  const csrfGuard = (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
    const origin = req.headers.origin;
    if (!origin) return next();
    try {
      const originHost = new URL(origin).host;
      if (originHost === req.headers.host) return next();
    } catch {
      /* malformed origin falls through to rejection */
    }
    res.status(403).json({ error: 'This request was blocked for security reasons.' });
    return undefined;
  };

  /*
   * Administrator API gate.
   *
   * The dashboard's public authentication endpoints stay reachable without a session.
   * Every other /admin path answers 401 for an unauthenticated caller whatever the HTTP
   * method, so a probe cannot map which administrator routes or methods exist.
   * Endpoints that only accept POST answer 403 to any other method instead of looking
   * like a readable resource.
   */
  const ADMIN_PUBLIC_PATHS = new Set([
    '/status',
    '/setup',
    '/register',
    '/login',
    '/logout',
    '/forgot-password',
    '/reset-password',
  ]);
  const ADMIN_POST_ONLY_PATHS = new Set([
    '/setup',
    '/register',
    '/login',
    '/logout',
    '/forgot-password',
    '/reset-password',
  ]);

  api.use('/admin', (req, res, next) => {
    const path = req.path.replace(/\/+$/, '') || '/';
    if (req.method !== 'POST' && ADMIN_POST_ONLY_PATHS.has(path)) {
      res.status(403).json({ error: 'This administrator endpoint only accepts POST requests.' });
      return;
    }
    if (ADMIN_PUBLIC_PATHS.has(path)) {
      next();
      return;
    }
    if (!auth.currentAdmin(req)) {
      res.status(401).json({ error: 'Please sign in to the administrator dashboard.' });
      return;
    }
    next();
  });

  /* ---------------- public ---------------- */

  api.get('/health', (req, res) => {
    const state = getState();
    res.json({
      status: 'ok',
      products: state.products.length,
      published: state.products.filter((p) => p.status === 'published').length,
      time: nowIso(),
    });
  });

  api.get('/settings', (req, res) => {
    const state = getState();
    res.json({ settings: publicSettings(state.settings) });
  });

  api.get('/catalog', (req, res) => {
    const state = getState();
    const published = state.products.filter((p) => p.status === 'published');
    const prices = published.map((p) => effectivePrice(p)).filter((n) => n > 0);
    res.json({
      counts: categoryCounts(published),
      brands: BRANDS.map((b) => ({
        ...b,
        count: published.filter((p) => p.brand === b.id).length,
      })),
      availability: AVAILABILITY,
      conditions: CONDITIONS,
      priceRange: prices.length
        ? { min: Math.min(...prices), max: Math.max(...prices) }
        : { min: 0, max: 0 },
      currency: 'USD',
    });
  });

  api.get('/products', (req, res) => {
    res.json(publicProductList(req.query));
  });

  api.get('/products/:idOrSlug', (req, res) => {
    const state = getState();
    const key = String(req.params.idOrSlug);
    const product = state.products.find(
      (p) => p.status === 'published' && (p.id === key || p.slug === key),
    );
    if (!product) {
      res.status(404).json({ error: 'That phone is no longer available in the showroom.' });
      return;
    }
    const related = state.products
      .filter(
        (p) =>
          p.status === 'published' &&
          p.id !== product.id &&
          (p.brand === product.brand || p.availability === 'available'),
      )
      .slice(0, 4)
      .map((p) => toPublicProduct(p, state.settings));
    res.json({ product: toPublicProduct(product, state.settings), related });
  });

  api.get('/images/:id', (req, res) => {
    const found = getImage(String(req.params.id));
    if (!found) {
      res.status(404).json({ error: 'Image not found' });
      return;
    }
    res.setHeader('Content-Type', found.meta.mime);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('ETag', `"${found.meta.id}-${found.meta.size}"`);
    res.sendFile(found.filePath);
  });

  api.post('/enquiries', (req, res) => {
    const limit = auth.rateLimit(`enquiry:${req.ip}`, 12, 10 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({ error: 'Too many messages in a short time. Please try again shortly.' });
      return;
    }
    const body = req.body || {};
    const state = getState();
    const product = body.productId
      ? state.products.find((p) => p.id === String(body.productId))
      : null;
    const name = String(body.name || '').trim().slice(0, 80);
    const phone = String(body.phone || '').trim().slice(0, 40);
    const email = String(body.email || '').trim().slice(0, 120);
    const message = String(body.message || '').trim().slice(0, 2000);
    const channel = ['whatsapp', 'form', 'phone'].includes(body.channel) ? body.channel : 'form';

    if (!product && (name.length < 2 || !message)) {
      res.status(422).json({
        error: 'Please add your name and a short message so we can help you.',
      });
      return;
    }

    const enquiry = {
      id: nextId('enq', 'enquiries'),
      productId: product?.id || null,
      productName: product?.name || '',
      productStorage: product?.storage || '',
      name: name || 'WhatsApp visitor',
      phone,
      email,
      message,
      channel,
      status: 'new',
      note: '',
      createdAt: nowIso(),
    };
    state.enquiries.unshift(enquiry);
    persist();
    res.status(201).json({ enquiry: { id: enquiry.id }, message: 'Thank you — your enquiry has been recorded.' });
  });

  /* ---------------- admin auth ---------------- */

  api.get('/admin/status', (req, res) => {
    const state = getState();
    const ctx = auth.currentAdmin(req);
    const inviteToken = String(req.query?.invite || '');
    const resetToken = String(req.query?.reset || '');
    const invitation = inviteToken ? auth.findInvitationByToken(inviteToken) : null;
    const resetRequest = resetToken ? auth.findResetRequestByToken(resetToken) : null;
    res.json({
      needsSetup: state.admins.length === 0,
      authenticated: Boolean(ctx),
      admin: auth.publicAdmin(ctx?.admin),
      registration: {
        open: state.admins.length === 0,
        mode: state.admins.length === 0 ? 'first-admin' : 'invitation',
        activeInvitations: state.invitations.filter(
          (i) => !i.acceptedAt && !i.revokedAt && new Date(i.expiresAt).getTime() > Date.now(),
        ).length,
      },
      invitation: invitation
        ? {
            email: invitation.email,
            name: invitation.name,
            invitedBy: invitation.createdByName,
            expiresAt: invitation.expiresAt,
            problem: auth.invitationProblem(invitation),
          }
        : null,
      resetRequest: resetRequest
        ? {
            email: resetRequest.email,
            name: resetRequest.name,
            problem: auth.resetRequestProblem(resetRequest),
          }
        : null,
    });
  });

  api.post('/admin/setup', (req, res) => {
    const state = getState();
    if (state.admins.length > 0) {
      res.status(409).json({ error: 'This showroom already has an administrator. Please sign in.' });
      return;
    }
    const limit = auth.rateLimit(`setup:${req.ip}`, 6, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }
    const admin = auth.createAdmin({
      email: req.body?.email,
      password: req.body?.password,
      name: req.body?.name,
    });
    const { token } = auth.createSession(admin.id, req);
    res.setHeader('Set-Cookie', auth.sessionCookie(token, { secure: auth.isSecureRequest(req) }));
    res.status(201).json({ admin: auth.publicAdmin(admin) });
  });

  /*
   * Administrator registration.
   * The first account bootstraps the showroom as its owner. After that, sign-up is
   * closed to the public and only a valid one-time invitation link can add an
   * administrator. Customers never reach this path.
   */
  api.post('/admin/register', (req, res) => {
    const state = getState();
    const limit = auth.rateLimit(`register:${req.ip}`, 12, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({ error: 'Too many registration attempts. Please wait a few minutes.' });
      return;
    }

    const body = req.body || {};
    const firstAdmin = state.admins.length === 0;
    let invitation = null;

    if (!firstAdmin) {
      invitation = auth.findInvitationByToken(body.token);
      const inviteIssue = auth.invitationProblem(invitation);
      if (inviteIssue) {
        res.status(403).json({
          error: inviteIssue,
          code: 'invitation_required',
          registrationOpen: false,
        });
        return;
      }
      if (auth.normalizeEmail(body.email) !== invitation.email) {
        res.status(403).json({
          error: `This invitation was issued to ${invitation.email}. Use that email address, or ask an administrator for a new invitation.`,
          fields: { email: `Use the invited address ${invitation.email}.` },
        });
        return;
      }
    }

    const nameIssue = auth.nameProblem(body.name);
    if (nameIssue) {
      res.status(422).json({ error: nameIssue, fields: { name: nameIssue } });
      return;
    }
    const emailIssue = auth.emailProblem(body.email);
    if (emailIssue) {
      res.status(422).json({ error: emailIssue, fields: { email: emailIssue } });
      return;
    }
    const phoneIssue = auth.phoneProblem(body.phone);
    if (phoneIssue) {
      res.status(422).json({ error: phoneIssue, fields: { phone: phoneIssue } });
      return;
    }
    const passwordIssue = auth.passwordProblem(body.password);
    if (passwordIssue) {
      res.status(422).json({ error: passwordIssue, fields: { password: passwordIssue } });
      return;
    }
    if (body.confirmPassword !== undefined && body.confirmPassword !== body.password) {
      res.status(422).json({
        error: 'The two passwords do not match.',
        fields: { confirmPassword: 'The two passwords do not match.' },
      });
      return;
    }

    let admin;
    try {
      admin = auth.createAdmin({
        email: body.email,
        password: body.password,
        name: body.name,
        phone: body.phone,
        role: firstAdmin ? 'owner' : invitation.role || 'admin',
        invitedBy: firstAdmin ? null : invitation.createdBy,
      });
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message, fields: err.details?.fields || null });
      return;
    }

    if (invitation) {
      invitation.acceptedAt = nowIso();
      invitation.acceptedByAdminId = admin.id;
      persist();
    }

    const { token } = auth.createSession(admin.id, req);
    res.setHeader('Set-Cookie', auth.sessionCookie(token, { secure: auth.isSecureRequest(req) }));
    res.status(201).json({
      admin: auth.publicAdmin(admin),
      message: firstAdmin
        ? 'Administrator account created. Welcome to your dashboard.'
        : 'Administrator account created from your invitation. Welcome to the team.',
    });
  });

  api.post('/admin/login', (req, res) => {
    const limit = auth.rateLimit(`login:${req.ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait 15 minutes.' });
      return;
    }
    const admin = auth.findAdminByEmail(req.body?.email);
    if (!admin || !auth.verifyPassword(req.body?.password, admin.passwordHash)) {
      res.status(401).json({ error: 'Those sign-in details are not correct.' });
      return;
    }
    admin.lastLoginAt = nowIso();
    persist();
    const { token } = auth.createSession(admin.id, req);
    res.setHeader('Set-Cookie', auth.sessionCookie(token, { secure: auth.isSecureRequest(req) }));
    res.json({ admin: auth.publicAdmin(admin) });
  });

  api.post('/admin/logout', (req, res) => {
    auth.destroySession(req);
    res.setHeader('Set-Cookie', auth.clearCookie());
    res.json({ ok: true });
  });

  api.get('/admin/session', requireAdmin, (req, res) => {
    res.json({ admin: auth.publicAdmin(req.admin) });
  });

  api.post('/admin/password', requireAdmin, csrfGuard, (req, res) => {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    if (!auth.verifyPassword(currentPassword, req.admin.passwordHash)) {
      res.status(403).json({ error: 'Your current password is not correct.' });
      return;
    }
    const problem = auth.passwordProblem(newPassword);
    if (problem) {
      res.status(422).json({ error: problem, fields: { newPassword: problem } });
      return;
    }
    if (confirmPassword !== undefined && confirmPassword !== newPassword) {
      res.status(422).json({ error: 'The two passwords do not match.', fields: { confirmPassword: 'The two passwords do not match.' } });
      return;
    }
    req.admin.passwordHash = auth.hashPassword(newPassword);
    /* every other session for this account is signed out */
    auth.invalidateSessions(req.admin.id);
    const { token } = auth.createSession(req.admin.id, req);
    res.setHeader('Set-Cookie', auth.sessionCookie(token, { secure: auth.isSecureRequest(req) }));
    res.json({ ok: true, message: 'Your password has been updated.' });
  });

  /* ---- administrator access: invitations and password reset approvals ---- */

  api.get('/admin/team', requireAdmin, (req, res) => {
    const state = getState();
    res.json({
      administrators: state.admins.map(auth.publicAdmin),
      invitations: state.invitations.slice(0, 40).map(auth.publicInvitation),
      resetRequests: state.resetRequests.slice(0, 40).map(auth.publicResetRequest),
      me: auth.publicAdmin(req.admin),
    });
  });

  api.post('/admin/invitations', requireAdmin, csrfGuard, (req, res) => {
    const limit = auth.rateLimit(`invite:${req.admin.id}`, 30, 60 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({ error: 'Too many invitations created. Please try again later.' });
      return;
    }
    try {
      const { invitation, token } = auth.createInvitation({
        email: req.body?.email,
        name: req.body?.name,
        createdBy: req.admin,
      });
      res.status(201).json({
        invitation: auth.publicInvitation(invitation),
        token,
        link: `/admin?invite=${token}`,
        message: `Invitation created for ${invitation.email}. Share the link privately — it expires in 72 hours.`,
      });
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message, fields: err.details?.fields || null });
    }
  });

  api.post('/admin/invitations/:id/revoke', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const invitation = state.invitations.find((i) => i.id === req.params.id);
    if (!invitation) {
      res.status(404).json({ error: 'That invitation no longer exists.' });
      return;
    }
    if (invitation.acceptedAt) {
      res.status(409).json({ error: 'That invitation has already been accepted.' });
      return;
    }
    invitation.revokedAt = nowIso();
    persist();
    res.json({ invitation: auth.publicInvitation(invitation), message: 'Invitation cancelled.' });
  });

  api.post('/admin/reset-requests/:id/approve', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const request = state.resetRequests.find((r) => r.id === req.params.id);
    if (!request) {
      res.status(404).json({ error: 'That reset request no longer exists.' });
      return;
    }
    if (request.status === 'used') {
      res.status(409).json({ error: 'That reset link has already been used.' });
      return;
    }
    const token = auth.approveResetRequest(request, req.admin);
    res.json({
      request: auth.publicResetRequest(request),
      token,
      link: `/admin?reset=${token}`,
      message: 'Reset link created. Send it privately to the administrator — it expires in 2 hours.',
    });
  });

  api.post('/admin/reset-requests/:id/dismiss', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const request = state.resetRequests.find((r) => r.id === req.params.id);
    if (!request) {
      res.status(404).json({ error: 'That reset request no longer exists.' });
      return;
    }
    request.status = 'used';
    request.usedAt = nowIso();
    request.tokenHash = null;
    persist();
    res.json({ request: auth.publicResetRequest(request), message: 'Reset request closed.' });
  });

  /* ---- public password recovery ---- */

  api.post('/admin/forgot-password', (req, res) => {
    const limit = auth.rateLimit(`forgot:${req.ip}`, 8, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({ error: 'Too many reset requests. Please wait a few minutes.' });
      return;
    }
    const admin = auth.findAdminByEmail(req.body?.email);
    if (admin) auth.createResetRequest(admin);
    /* the same answer either way, so the form cannot be used to discover accounts */
    res.status(202).json({
      message:
        'If that email belongs to an administrator, the request is now waiting for approval in the dashboard. An existing administrator must approve it and send you the reset link.',
    });
  });

  api.post('/admin/reset-password', (req, res) => {
    const limit = auth.rateLimit(`reset:${req.ip}`, 12, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }
    const state = getState();
    const request = auth.findResetRequestByToken(req.body?.token);
    const issue = auth.resetRequestProblem(request);
    if (issue) {
      res.status(403).json({ error: issue });
      return;
    }
    const passwordIssue = auth.passwordProblem(req.body?.password);
    if (passwordIssue) {
      res.status(422).json({ error: passwordIssue, fields: { password: passwordIssue } });
      return;
    }
    if (req.body?.confirmPassword !== undefined && req.body.confirmPassword !== req.body.password) {
      res.status(422).json({
        error: 'The two passwords do not match.',
        fields: { confirmPassword: 'The two passwords do not match.' },
      });
      return;
    }
    const admin = state.admins.find((a) => a.id === request.adminId);
    if (!admin) {
      res.status(404).json({ error: 'That administrator account no longer exists.' });
      return;
    }
    admin.passwordHash = auth.hashPassword(req.body.password);
    request.status = 'used';
    request.usedAt = nowIso();
    request.tokenHash = null;
    auth.invalidateSessions(admin.id);
    persist();
    res.json({ ok: true, message: 'Your password has been reset. Sign in with your new password.' });
  });

  /* ---------------- admin catalogue ---------------- */

  api.get('/admin/overview', requireAdmin, (req, res) => {
    const state = getState();
    const products = state.products;
    const published = products.filter((p) => p.status === 'published');
    const sales = state.sales;
    const now = Date.now();
    const within = (sale, days) =>
      now - new Date(sale.soldAt || sale.createdAt || 0).getTime() <= days * 86400000;

    const revenue = sales.reduce((sum, s) => sum + Number(s.salePrice || 0), 0);
    const revenue30 = sales.filter((s) => within(s, 30)).reduce((sum, s) => sum + Number(s.salePrice || 0), 0);
    const stockValue = products
      .filter((p) => p.availability !== 'sold')
      .reduce((sum, p) => sum + effectivePrice(p) * Math.max(Number(p.stock) || 0, 0), 0);
    const threshold = Number(state.settings.lowStockThreshold) || 2;

    res.json({
      stats: {
        totalProducts: products.length,
        published: published.length,
        drafts: products.filter((p) => p.status === 'draft').length,
        available: products.filter((p) => p.availability === 'available').length,
        reserved: products.filter((p) => p.availability === 'reserved').length,
        sold: products.filter((p) => p.availability === 'sold').length,
        offers: products.filter((p) => p.isOffer).length,
        unitsInStock: products
          .filter((p) => p.availability !== 'sold')
          .reduce((sum, p) => sum + (Number(p.stock) || 0), 0),
        stockValue: Math.round(stockValue * 100) / 100,
        salesCount: sales.length,
        revenue: Math.round(revenue * 100) / 100,
        revenue30: Math.round(revenue30 * 100) / 100,
        newEnquiries: state.enquiries.filter((e) => e.status === 'new').length,
        totalEnquiries: state.enquiries.length,
        counts: categoryCounts(published),
      },
      recentEnquiries: state.enquiries.slice(0, 6),
      recentSales: sales.slice(0, 5),
      lowStock: products
        .filter((p) => p.availability !== 'sold' && (Number(p.stock) || 0) <= threshold)
        .slice(0, 6)
        .map((p) => ({
          id: p.id,
          name: p.name,
          storage: p.storage,
          stock: p.stock,
          availability: p.availability,
          availabilityLabel: availabilityLabel(p.availability),
        })),
      demoLoaded: products.some((p) => p.isSample),
      settings: state.settings,
    });
  });

  api.get('/admin/products', requireAdmin, (req, res) => {
    const state = getState();
    const status = String(req.query.status || '').toLowerCase();
    const list = state.products.filter((p) => !status || status === 'all' || p.status === status);
    const filtered = filterProducts(list, req.query);
    const sorted = sortProducts(filtered, req.query.sort || 'newest');
    res.json({
      products: sorted.map(toAdminProduct),
      total: sorted.length,
      counts: {
        all: state.products.length,
        published: state.products.filter((p) => p.status === 'published').length,
        draft: state.products.filter((p) => p.status === 'draft').length,
      },
    });
  });

  api.get('/admin/products/:id', requireAdmin, (req, res) => {
    const state = getState();
    const product = state.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'That phone is no longer in the catalogue.' });
      return;
    }
    res.json({ product: toAdminProduct(product) });
  });

  api.post('/admin/products', requireAdmin, csrfGuard, (req, res) => {
    const { valid, errors, value } = validateProductInput(req.body);
    if (!valid) {
      res.status(422).json({ error: 'Please correct the highlighted fields.', fields: errors });
      return;
    }
    const state = getState();
    const { images, ...rest } = value;
    const product = {
      id: nextId('p', 'products'),
      ...rest,
      slug: '',
      imageIds: [],
      isSample: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      publishedAt: value.status === 'published' ? nowIso() : null,
    };
    if (Array.isArray(req.body?.images)) {
      applyImagesToProduct(product, req.body.images, state);
    }
    product.slug = uniqueSlug(value.name, value.storage, product.id, state);
    state.products.push(product);
    persist();
    res.status(201).json({ product: toAdminProduct(product) });
  });

  api.put('/admin/products/:id', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const product = state.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'That phone is no longer in the catalogue.' });
      return;
    }
    const { valid, errors, value } = validateProductInput(req.body);
    if (!valid) {
      res.status(422).json({ error: 'Please correct the highlighted fields.', fields: errors });
      return;
    }
    const { images, ...rest } = value;
    if (Array.isArray(req.body?.images)) {
      applyImagesToProduct(product, req.body.images, state);
    }
    Object.assign(product, rest);
    product.updatedAt = nowIso();
    if (product.status === 'published' && !product.publishedAt) product.publishedAt = nowIso();
    product.slug = uniqueSlug(product.name, product.storage, product.id, state, product.slug);
    persist();
    res.json({ product: toAdminProduct(product) });
  });

  api.patch('/admin/products/:id/inventory', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const product = state.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'That phone is no longer in the catalogue.' });
      return;
    }
    const body = req.body || {};
    if (body.stock !== undefined) {
      const stock = Number(body.stock);
      if (!Number.isInteger(stock) || stock < 0 || stock > 100000) {
        res.status(422).json({ error: 'Stock must be a whole number of 0 or more.' });
        return;
      }
      product.stock = stock;
    }
    if (body.availability !== undefined) {
      if (!AVAILABILITY.some((a) => a.id === body.availability)) {
        res.status(422).json({ error: 'Choose Available, Reserved or Sold.' });
        return;
      }
      product.availability = body.availability;
      if (body.availability === 'sold') product.stock = 0;
    }
    product.updatedAt = nowIso();
    persist();
    res.json({ product: toAdminProduct(product) });
  });

  api.delete('/admin/products/:id', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const index = state.products.findIndex((p) => p.id === req.params.id);
    if (index < 0) {
      res.status(404).json({ error: 'That phone is no longer in the catalogue.' });
      return;
    }
    const [removed] = state.products.splice(index, 1);
    for (const imageId of removed.imageIds || []) deleteImage(imageId);
    persist();
    res.json({ ok: true, removed: removed.id });
  });

  api.post('/admin/products/:id/images', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const product = state.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'That phone is no longer in the catalogue.' });
      return;
    }
    const entries = Array.isArray(req.body?.images) ? req.body.images : [];
    if (!entries.length) {
      res.status(422).json({ error: 'Choose at least one photograph to upload.' });
      return;
    }
    if ((product.imageIds?.length || 0) + entries.length > 12) {
      res.status(422).json({ error: 'You can keep up to 12 photographs per phone.' });
      return;
    }
    const added = resolveImages(entries).filter((id) => Boolean(state.images[id]));
    product.imageIds = [...(product.imageIds || []), ...added];
    product.updatedAt = nowIso();
    persist();
    res.status(201).json({ product: toAdminProduct(product) });
  });

  api.delete('/admin/products/:id/images/:imageId', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const product = state.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'That phone is no longer in the catalogue.' });
      return;
    }
    product.imageIds = (product.imageIds || []).filter((id) => id !== req.params.imageId);
    deleteImage(req.params.imageId);
    product.updatedAt = nowIso();
    persist();
    res.json({ product: toAdminProduct(product) });
  });

  api.post('/admin/products/:id/images/:imageId/primary', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const product = state.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'That phone is no longer in the catalogue.' });
      return;
    }
    const ids = product.imageIds || [];
    if (!ids.includes(req.params.imageId)) {
      res.status(404).json({ error: 'That photograph is not attached to this phone.' });
      return;
    }
    product.imageIds = [req.params.imageId, ...ids.filter((id) => id !== req.params.imageId)];
    product.updatedAt = nowIso();
    persist();
    res.json({ product: toAdminProduct(product) });
  });

  /* ---------------- enquiries ---------------- */

  api.get('/admin/enquiries', requireAdmin, (req, res) => {
    const state = getState();
    const status = String(req.query.status || '').toLowerCase();
    const q = String(req.query.q || '').trim().toLowerCase();
    const list = state.enquiries.filter((enquiry) => {
      if (status && status !== 'all' && enquiry.status !== status) return false;
      if (!q) return true;
      return [enquiry.name, enquiry.phone, enquiry.email, enquiry.productName, enquiry.message]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
    res.json({
      enquiries: list,
      counts: {
        all: state.enquiries.length,
        new: state.enquiries.filter((e) => e.status === 'new').length,
        contacted: state.enquiries.filter((e) => e.status === 'contacted').length,
        closed: state.enquiries.filter((e) => e.status === 'closed').length,
      },
    });
  });

  api.patch('/admin/enquiries/:id', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const enquiry = state.enquiries.find((e) => e.id === req.params.id);
    if (!enquiry) {
      res.status(404).json({ error: 'That enquiry no longer exists.' });
      return;
    }
    const { status, note } = req.body || {};
    if (status !== undefined) {
      if (!['new', 'contacted', 'closed'].includes(status)) {
        res.status(422).json({ error: 'Choose New, Contacted or Closed.' });
        return;
      }
      enquiry.status = status;
    }
    if (note !== undefined) enquiry.note = String(note).slice(0, 1000);
    enquiry.updatedAt = nowIso();
    persist();
    res.json({ enquiry });
  });

  api.delete('/admin/enquiries/:id', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const before = state.enquiries.length;
    state.enquiries = state.enquiries.filter((e) => e.id !== req.params.id);
    if (state.enquiries.length === before) {
      res.status(404).json({ error: 'That enquiry no longer exists.' });
      return;
    }
    persist();
    res.json({ ok: true });
  });

  /* ---------------- sales ---------------- */

  api.get('/admin/sales', requireAdmin, (req, res) => {
    const state = getState();
    const sales = state.sales;
    const total = sales.reduce((sum, s) => sum + Number(s.salePrice || 0), 0);
    res.json({
      sales,
      totals: {
        count: sales.length,
        revenue: Math.round(total * 100) / 100,
        units: sales.reduce((sum, s) => sum + (Number(s.quantity) || 1), 0),
      },
    });
  });

  api.post('/admin/sales', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const body = req.body || {};
    const product = body.productId ? state.products.find((p) => p.id === body.productId) : null;
    const productName = String(body.productName || product?.name || '').trim().slice(0, 120);
    if (!productName) {
      res.status(422).json({ error: 'Choose the phone that was sold.' });
      return;
    }
    const salePrice = Number(body.salePrice);
    if (!Number.isFinite(salePrice) || salePrice < 0) {
      res.status(422).json({ error: 'Enter the final sale price in USD.' });
      return;
    }
    const quantity = Number(body.quantity || 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      res.status(422).json({ error: 'Quantity must be a whole number of 1 or more.' });
      return;
    }
    const sale = {
      id: nextId('sale', 'sales'),
      productId: product?.id || null,
      productName,
      storage: product?.storage || String(body.storage || '').slice(0, 40),
      buyerName: String(body.buyerName || '').trim().slice(0, 80),
      buyerPhone: String(body.buyerPhone || '').trim().slice(0, 40),
      salePrice: Math.round(salePrice * 100) / 100,
      quantity,
      paymentMethod: String(body.paymentMethod || 'Cash').slice(0, 40),
      notes: String(body.notes || '').slice(0, 1000),
      soldAt: body.soldAt ? new Date(body.soldAt).toISOString() : nowIso(),
      createdAt: nowIso(),
    };

    if (product) {
      const remaining = Math.max((Number(product.stock) || 0) - quantity, 0);
      product.stock = remaining;
      if (remaining === 0) product.availability = 'sold';
      product.updatedAt = nowIso();
    }

    state.sales.unshift(sale);
    persist();
    res.status(201).json({ sale, product: product ? toAdminProduct(product) : null });
  });

  api.delete('/admin/sales/:id', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const before = state.sales.length;
    state.sales = state.sales.filter((s) => s.id !== req.params.id);
    if (state.sales.length === before) {
      res.status(404).json({ error: 'That sale record no longer exists.' });
      return;
    }
    persist();
    res.json({ ok: true });
  });

  /* ---------------- settings ---------------- */

  api.get('/admin/settings', requireAdmin, (req, res) => {
    const state = getState();
    res.json({ settings: state.settings, brands: BRANDS, conditions: CONDITIONS });
  });

  api.put('/admin/settings', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const body = req.body || {};
    const next = { ...state.settings };
    const textFields = [
      'businessName',
      'tagline',
      'heroHeadline',
      'heroSubcopy',
      'email',
      'hours',
      'instagram',
      'facebook',
      'aboutTitle',
      'aboutBody',
      'collectionNote',
      'announcement',
    ];
    for (const field of textFields) {
      if (body[field] === undefined) continue;
      const value = String(body[field]).trim();
      if (field === 'businessName' && value.length < 2) {
        res.status(422).json({ error: 'Enter the business name.' });
        return;
      }
      next[field] = value.slice(0, field === 'aboutBody' ? 4000 : 400);
    }
    if (body.whatsapp !== undefined) {
      const digits = String(body.whatsapp).replace(/[^\d]/g, '');
      if (digits.length < 8 || digits.length > 15) {
        res.status(422).json({ error: 'Enter a valid WhatsApp number including the country code.' });
        return;
      }
      next.whatsapp = body.whatsapp.trim().slice(0, 30);
    }
    if (body.lowStockThreshold !== undefined) {
      const value = Number(body.lowStockThreshold);
      if (!Number.isInteger(value) || value < 0 || value > 100) {
        res.status(422).json({ error: 'Low-stock alert must be a whole number between 0 and 100.' });
        return;
      }
      next.lowStockThreshold = value;
    }
    state.settings = next;
    persist();
    res.json({ settings: state.settings });
  });

  /* ---------------- demo catalogue ---------------- */

  api.post('/admin/demo-data', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    if (state.products.some((p) => p.isSample)) {
      res.status(409).json({ error: 'The sample catalogue is already loaded.' });
      return;
    }
    const created = DEMO_PHONES.map((phone) => {
      const product = {
        id: nextId('p', 'products'),
        ...phone,
        description: phone.description,
        specs: phone.specs,
        offerPrice: phone.offerPrice ?? null,
        isOffer: Boolean(phone.isOffer),
        featured: Boolean(phone.featured),
        status: 'published',
        imageIds: [],
        isSample: true,
        slug: '',
        createdAt: nowIso(),
        updatedAt: nowIso(),
        publishedAt: nowIso(),
      };
      product.slug = uniqueSlug(product.name, product.storage, product.id, state);
      state.products.push(product);
      return product;
    });
    persist();
    res.status(201).json({ created: created.length });
  });

  api.delete('/admin/demo-data', requireAdmin, csrfGuard, (req, res) => {
    const state = getState();
    const samples = state.products.filter((p) => p.isSample);
    for (const product of samples) {
      for (const imageId of product.imageIds || []) deleteImage(imageId);
    }
    state.products = state.products.filter((p) => !p.isSample);
    persist();
    res.json({ removed: samples.length });
  });

  app.use('/api', api);

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  const distDir = path.join(ROOT_DIR, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
        },
      }),
    );
  }

  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    const indexFile = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexFile)) {
      res
        .status(503)
        .type('html')
        .send('<h1>Dumisani Mobiles</h1><p>The storefront build is missing. Run <code>npm run build</code>.</p>');
      return;
    }
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(indexFile);
  });

  app.use((err, req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error('[api]', err);
    const message =
      status >= 500 ? 'Something went wrong on our side. Please try again.' : err.message || 'Request failed.';
    res.status(status).json({ error: message, ...(err.details ? { fields: err.details } : {}) });
  });

  return app;
}

export function createServer() {
  const app = createApp();
  return app;
}

export const brandLabels = { brandLabel, availabilityLabel };
