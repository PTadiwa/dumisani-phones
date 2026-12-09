import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

/* The store reads DATA_DIR at import time, so the temp store must exist first. */
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dumisani-auth-'));
process.env.DATA_DIR = tmpDir;

const { createApp } = await import('../server/app.js');
const { getState } = await import('../server/store.js');
const { createAdmin } = await import('../server/auth.js');

const app = createApp();
const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

test.after(() => server.close());

const OWNER = { name: 'Dumisani Ncube', email: 'owner@dumisanimobiles.com', phone: '+263788579424', password: 'GoldShowroom2026' };
const SECOND = { name: 'Tariro Moyo', email: 'tariro@dumisanimobiles.com', phone: '+263771234567', password: 'NavyPhone2026x' };

/* Each client keeps its own cookie jar so sessions can be compared. */
function makeClient() {
  let cookie = '';
  return {
    get cookie() {
      return cookie;
    },
    clear() {
      cookie = '';
    },
    async call(route, { method = 'GET', body } = {}) {
      const res = await fetch(`${base}${route}`, {
        method,
        headers: {
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(cookie ? { cookie } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      let data = null;
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
      }
      const setCookie = res.headers.getSetCookie?.() || [res.headers.get('set-cookie')].filter(Boolean);
      for (const entry of setCookie) {
        const match = /dm_session=([^;]*)/.exec(entry || '');
        if (match) cookie = match[1] ? `dm_session=${match[1]}` : '';
      }
      return { status: res.status, data };
    },
  };
}

const owner = makeClient();
const guest = makeClient();
const second = makeClient();

test('administrator sign-up, invitation and recovery workflow', async (t) => {
  await t.test('starts with no administrators and public registration open for the first one', async () => {
    const { status, data } = await guest.call('/api/admin/status');
    assert.equal(status, 200);
    assert.equal(data.needsSetup, true);
    assert.equal(data.registration.open, true);
    assert.equal(data.registration.mode, 'first-admin');
  });

  await t.test('rejects a mismatched password confirmation', async () => {
    const { status, data } = await guest.call('/api/admin/register', {
      method: 'POST',
      body: { ...OWNER, confirmPassword: 'DifferentPassword1' },
    });
    assert.equal(status, 422);
    assert.match(data.error, /do not match/i);
    assert.ok(data.fields.confirmPassword);
  });

  await t.test('rejects a weak password and an invalid email', async () => {
    const weak = await guest.call('/api/admin/register', {
      method: 'POST',
      body: { ...OWNER, password: 'short', confirmPassword: 'short' },
    });
    assert.equal(weak.status, 422);
    assert.ok(weak.data.fields.password);

    const badEmail = await guest.call('/api/admin/register', {
      method: 'POST',
      body: { ...OWNER, email: 'not-an-email', confirmPassword: OWNER.password },
    });
    assert.equal(badEmail.status, 422);
    assert.ok(badEmail.data.fields.email);
  });

  await t.test('creates the first administrator as owner and signs them in', async () => {
    const { status, data } = await owner.call('/api/admin/register', {
      method: 'POST',
      body: { ...OWNER, confirmPassword: OWNER.password },
    });
    assert.equal(status, 201);
    assert.equal(data.admin.email, OWNER.email);
    assert.equal(data.admin.role, 'owner');
    assert.equal(data.admin.phone, OWNER.phone);
    assert.match(owner.cookie, /^dm_session=.+/);
  });

  await t.test('stores a scrypt hash, never the plain password', async () => {
    const stored = getState().admins[0];
    assert.match(stored.passwordHash, /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
    assert.ok(!stored.passwordHash.includes(OWNER.password));

    const files = fs.readdirSync(tmpDir).filter((f) => f.endsWith('.json'));
    const persisted = files.map((f) => fs.readFileSync(path.join(tmpDir, f), 'utf8')).join('');
    assert.match(persisted, /scrypt\$/);
    assert.ok(!persisted.includes(OWNER.password));
  });

  await t.test('keeps the session across a page refresh', async () => {
    const { status, data } = await owner.call('/api/admin/session');
    assert.equal(status, 200);
    assert.equal(data.admin.email, OWNER.email);

    const statusRes = await owner.call('/api/admin/status');
    assert.equal(statusRes.data.authenticated, true);
  });

  await t.test('closes unrestricted registration once an administrator exists', async () => {
    const { status, data } = await guest.call('/api/admin/register', {
      method: 'POST',
      body: { ...SECOND, confirmPassword: SECOND.password },
    });
    assert.equal(status, 403);
    assert.equal(data.code, 'invitation_required');
    assert.equal(data.registrationOpen, false);
  });

  await t.test('rejects a duplicate administrator email', async () => {
    const invite = await owner.call('/api/admin/invitations', {
      method: 'POST',
      body: { email: OWNER.email },
    });
    assert.equal(invite.status, 409);
    assert.match(invite.data.error, /already/i);

    assert.throws(
      () => createAdmin({ email: OWNER.email, password: 'AnotherPass123', name: 'Clone', phone: '+263771111111' }),
      (err) => err.status === 409,
    );
  });

  await t.test('protects admin routes and data without a session', async () => {
    const team = await guest.call('/api/admin/team');
    assert.equal(team.status, 401);
    const products = await guest.call('/api/admin/products');
    assert.equal(products.status, 401);
    const session = await guest.call('/api/admin/session');
    assert.equal(session.status, 401);
  });

  await t.test('rejects an incorrect password', async () => {
    const { status, data } = await guest.call('/api/admin/login', {
      method: 'POST',
      body: { email: OWNER.email, password: 'WrongPassword123' },
    });
    assert.equal(status, 401);
    assert.match(data.error, /incorrect|not correct|invalid/i);
  });

  await t.test('signs in with the correct password', async () => {
    const { status, data } = await guest.call('/api/admin/login', {
      method: 'POST',
      body: { email: OWNER.email, password: OWNER.password },
    });
    assert.equal(status, 200);
    assert.equal(data.admin.email, OWNER.email);
    assert.match(guest.cookie, /^dm_session=.+/);
    guest.clear();
  });

  let inviteToken = '';

  await t.test('creates a one-time invitation for a colleague', async () => {
    const { status, data } = await owner.call('/api/admin/invitations', {
      method: 'POST',
      body: { email: SECOND.email, name: SECOND.name },
    });
    assert.equal(status, 201);
    assert.equal(data.invitation.email, SECOND.email);
    assert.match(data.token, /^[a-f0-9]{48}$/);
    inviteToken = data.token;

    const team = await owner.call('/api/admin/team');
    assert.equal(team.status, 200);
    assert.ok(team.data.invitations.some((i) => i.email === SECOND.email && i.status === 'pending'));
  });

  await t.test('registers the invited administrator', async () => {
    const { status, data } = await second.call('/api/admin/register', {
      method: 'POST',
      body: { ...SECOND, confirmPassword: SECOND.password, token: inviteToken },
    });
    assert.equal(status, 201);
    assert.equal(data.admin.role, 'admin');
    assert.match(second.cookie, /^dm_session=.+/);

    const stored = getState().admins.find((a) => a.email === SECOND.email);
    assert.equal(stored.invitedBy, getState().admins[0].id);
    const invitation = getState().invitations.find((i) => i.email === SECOND.email);
    assert.ok(invitation.acceptedAt);
  });

  await t.test('refuses to reuse the invitation token', async () => {
    const other = makeClient();
    const { status, data } = await other.call('/api/admin/register', {
      method: 'POST',
      body: { ...SECOND, email: 'third@dumisanimobiles.com', confirmPassword: SECOND.password, token: inviteToken },
    });
    assert.equal(status, 403);
    assert.match(data.error, /already been used/i);
  });

  await t.test('refuses an invitation used with a different email', async () => {
    const created = await owner.call('/api/admin/invitations', {
      method: 'POST',
      body: { email: 'fourth@dumisanimobiles.com' },
    });
    assert.equal(created.status, 201);
    const other = makeClient();
    const { status, data } = await other.call('/api/admin/register', {
      method: 'POST',
      body: { ...SECOND, email: 'someone@else.com', confirmPassword: SECOND.password, token: created.data.token },
    });
    assert.equal(status, 403);
    assert.match(data.error, /issued to/i);
  });

  await t.test('resets a password only after an administrator approves the request', async () => {
    const asked = await guest.call('/api/admin/forgot-password', { method: 'POST', body: { email: SECOND.email } });
    assert.equal(asked.status, 202);

    const team = await owner.call('/api/admin/team');
    const pending = team.data.resetRequests.find((r) => r.email === SECOND.email && r.status === 'pending');
    assert.ok(pending, 'reset request should be listed for approval');

    const approved = await owner.call(`/api/admin/reset-requests/${pending.id}/approve`, { method: 'POST' });
    assert.equal(approved.status, 200);
    const resetToken = approved.data.token;

    const weak = await guest.call('/api/admin/reset-password', {
      method: 'POST',
      body: { token: resetToken, password: 'short', confirmPassword: 'short' },
    });
    assert.equal(weak.status, 422);

    const applied = await guest.call('/api/admin/reset-password', {
      method: 'POST',
      body: { token: resetToken, password: 'FreshStart2026z', confirmPassword: 'FreshStart2026z' },
    });
    assert.equal(applied.status, 200);

    const reused = await guest.call('/api/admin/reset-password', {
      method: 'POST',
      body: { token: resetToken, password: 'AnotherOne2026z', confirmPassword: 'AnotherOne2026z' },
    });
    assert.equal(reused.status, 403);

    const oldPassword = await guest.call('/api/admin/login', {
      method: 'POST',
      body: { email: SECOND.email, password: SECOND.password },
    });
    assert.equal(oldPassword.status, 401);

    const newPassword = await guest.call('/api/admin/login', {
      method: 'POST',
      body: { email: SECOND.email, password: 'FreshStart2026z' },
    });
    assert.equal(newPassword.status, 200);
    guest.clear();
  });

  await t.test('does not reveal whether an email belongs to an administrator', async () => {
    const unknown = await guest.call('/api/admin/forgot-password', {
      method: 'POST',
      body: { email: 'nobody@example.com' },
    });
    assert.equal(unknown.status, 202);
    assert.match(unknown.data.message, /If that email belongs/i);
    assert.equal(getState().resetRequests.filter((r) => r.email === 'nobody@example.com').length, 0);
  });

  await t.test('signs out and invalidates the session', async () => {
    const out = await owner.call('/api/admin/logout', { method: 'POST' });
    assert.equal(out.status, 200);
    assert.equal(owner.cookie, '');

    const after = await owner.call('/api/admin/session');
    assert.equal(after.status, 401);
    const team = await owner.call('/api/admin/team');
    assert.equal(team.status, 401);
  });

  await t.test('guards administrator endpoints consistently for anonymous callers', async () => {
    const anon = makeClient();

    /* Protected administrator resources answer 401 whatever the HTTP method, so an
       anonymous caller never learns which routes or methods exist. */
    const invitations = await anon.call('/api/admin/invitations');
    assert.equal(invitations.status, 401);
    assert.match(invitations.data.error, /sign in/i);

    const invitePost = await anon.call('/api/admin/invitations', {
      method: 'POST',
      body: { email: 'intruder@example.com' },
    });
    assert.equal(invitePost.status, 401);

    const team = await anon.call('/api/admin/team');
    assert.equal(team.status, 401);

    /* Write-only authentication endpoints refuse any non-POST method. */
    const registerGet = await anon.call('/api/admin/register');
    assert.equal(registerGet.status, 403);
    const loginGet = await anon.call('/api/admin/login');
    assert.equal(loginGet.status, 403);
    const forgotGet = await anon.call('/api/admin/forgot-password');
    assert.equal(forgotGet.status, 403);

    /* The public status endpoint stays reachable and reports an anonymous session. */
    const status = await anon.call('/api/admin/status');
    assert.equal(status.status, 200);
    assert.equal(status.data.authenticated, false);
    assert.equal(status.data.registration.open, false);
  });
});
