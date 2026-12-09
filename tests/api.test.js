import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

/* The data layer reads DATA_DIR at import time, so the temp store is created first. */
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dumisani-test-'));
process.env.DATA_DIR = tmpDir;

const { createApp } = await import('../server/app.js');

const PNG_1PX =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

const app = createApp();
const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

let cookie = '';

async function call(method, route, body) {
  const res = await fetch(`${base}${route}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) {
    const match = setCookie.match(/dm_session=[^;]*/);
    if (match) cookie = match[0];
  }
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, json, text, headers: res.headers };
}

test.after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('showroom workflow: setup, publish phone, image, enquiry, sale, settings', async (t) => {
  await t.test('starts empty and exposes health', async () => {
    const health = await call('GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.status, 'ok');

    const list = await call('GET', '/api/products');
    assert.equal(list.status, 200);
    assert.equal(list.json.total, 0);

    const settings = await call('GET', '/api/settings');
    assert.equal(settings.status, 200);
    assert.match(settings.json.settings.whatsapp, /263788579424/);
  });

  await t.test('blocks the dashboard before sign-in', async () => {
    const guarded = await call('GET', '/api/admin/products');
    assert.equal(guarded.status, 401);

    const status = await call('GET', '/api/admin/status');
    assert.equal(status.json.needsSetup, true);
    assert.equal(status.json.authenticated, false);
  });

  let productId = '';
  let imageId = '';

  await t.test('creates the administrator account once', async () => {
    const setup = await call('POST', '/api/admin/setup', {
      email: 'owner@dumisanimobiles.co.zw',
      password: 'ShowroomPass123!',
      name: 'Dumisani Owner',
    });
    assert.equal(setup.status, 201);
    assert.equal(setup.json.admin.email, 'owner@dumisanimobiles.co.zw');
    assert.ok(cookie.startsWith('dm_session='));

    const second = await call('POST', '/api/admin/setup', {
      email: 'other@example.com',
      password: 'AnotherPass123!',
    });
    assert.equal(second.status, 409);

    const status = await call('GET', '/api/admin/status');
    assert.equal(status.json.needsSetup, false);
    assert.equal(status.json.authenticated, true);
  });

  await t.test('rejects an incomplete phone and accepts a draft with a photograph', async () => {
    const invalid = await call('POST', '/api/admin/products', { name: 'i', brand: 'nokia', price: -4 });
    assert.equal(invalid.status, 422);
    assert.ok(invalid.json.fields.name);
    assert.ok(invalid.json.fields.brand);
    assert.ok(invalid.json.fields.price);

    const created = await call('POST', '/api/admin/products', {
      name: 'iPhone 15 Pro Max',
      brand: 'iphone',
      model: 'A3108',
      storage: '256GB',
      colour: 'Natural Titanium',
      condition: 'Brand new, sealed',
      description: 'Sealed unit with full accessories and warranty.',
      price: 1180,
      stock: 3,
      availability: 'available',
      status: 'draft',
      featured: true,
      specs: [{ label: 'Display', value: '6.7-inch Super Retina XDR' }],
      images: [PNG_1PX],
    });
    assert.equal(created.status, 201);
    productId = created.json.product.id;
    assert.equal(created.json.product.status, 'draft');
    assert.equal(created.json.product.imageIds.length, 1);
    imageId = created.json.product.imageIds[0];

    const publicList = await call('GET', '/api/products');
    assert.equal(publicList.json.total, 0, 'drafts stay hidden from customers');

    const detail = await call('GET', `/api/products/${productId}`);
    assert.equal(detail.status, 404);
  });

  await t.test('serves the uploaded photograph from storage', async () => {
    const image = await fetch(`${base}/api/images/${imageId}`);
    assert.equal(image.status, 200);
    assert.equal(image.headers.get('content-type'), 'image/png');
    const bytes = Buffer.from(await image.arrayBuffer());
    assert.ok(bytes.length > 50);
  });

  await t.test('publishing makes the phone visible with price and availability', async () => {
    const published = await call('PUT', `/api/admin/products/${productId}`, {
      name: 'iPhone 15 Pro Max',
      brand: 'iphone',
      model: 'A3108',
      storage: '256GB',
      colour: 'Natural Titanium',
      condition: 'Brand new, sealed',
      description: 'Sealed unit with full accessories and warranty.',
      price: 1180,
      offerPrice: 1099,
      isOffer: true,
      stock: 3,
      availability: 'available',
      status: 'published',
      specs: [{ label: 'Display', value: '6.7-inch Super Retina XDR' }],
    });
    assert.equal(published.status, 200);
    assert.equal(published.json.product.status, 'published');

    const list = await call('GET', '/api/products');
    assert.equal(list.json.total, 1);
    const phone = list.json.products[0];
    assert.equal(phone.name, 'iPhone 15 Pro Max');
    assert.equal(phone.price, 1180, 'the normal price stays listed');
    assert.equal(phone.effectivePrice, 1099, 'the offer price is what customers pay');
    assert.equal(phone.offerPrice, 1099);
    assert.equal(phone.isOffer, true);
    assert.equal(phone.availability, 'available');
    assert.equal(phone.brand, 'iphone');

    const detail = await call('GET', `/api/products/${phone.slug}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.json.product.storage, '256GB');

    const filtered = await call('GET', '/api/products?brand=samsung');
    assert.equal(filtered.json.total, 0);
    const searched = await call('GET', '/api/products?q=titanium');
    assert.equal(searched.json.total, 1);
  });

  await t.test('records a customer enquiry for the phone', async () => {
    const enquiry = await call('POST', '/api/enquiries', {
      productId,
      name: 'Tariro Moyo',
      phone: '+263771234567',
      message: 'Is this still available for viewing on Saturday?',
      channel: 'whatsapp',
    });
    assert.equal(enquiry.status, 201);

    const admin = await call('GET', '/api/admin/enquiries');
    assert.equal(admin.status, 200);
    assert.equal(admin.json.counts.new, 1);
    assert.equal(admin.json.enquiries[0].productName, 'iPhone 15 Pro Max');

    const updated = await call('PATCH', `/api/admin/enquiries/${enquiry.json.enquiry.id}`, {
      status: 'contacted',
      note: 'Replied on WhatsApp.',
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.enquiry.status, 'contacted');
  });

  await t.test('records a sale and reduces stock', async () => {
    const sale = await call('POST', '/api/admin/sales', {
      productId,
      buyerName: 'Tariro Moyo',
      buyerPhone: '+263771234567',
      salePrice: 1099,
      quantity: 1,
      paymentMethod: 'EcoCash',
    });
    assert.equal(sale.status, 201);
    assert.equal(sale.json.product.stock, 2);

    const sales = await call('GET', '/api/admin/sales');
    assert.equal(sales.json.totals.count, 1);
    assert.equal(sales.json.totals.revenue, 1099);

    const overview = await call('GET', '/api/admin/overview');
    assert.equal(overview.status, 200);
    assert.equal(overview.json.stats.revenue, 1099);
    assert.equal(overview.json.stats.published, 1);
    assert.equal(overview.json.stats.unitsInStock, 2);
  });

  await t.test('inventory update marks a phone reserved then sold', async () => {
    const reserved = await call('PATCH', `/api/admin/products/${productId}/inventory`, {
      availability: 'reserved',
      stock: 1,
    });
    assert.equal(reserved.status, 200);
    assert.equal(reserved.json.product.availability, 'reserved');

    const publicDetail = await call('GET', '/api/products');
    assert.equal(publicDetail.json.products[0].availability, 'reserved');

    const sold = await call('PATCH', `/api/admin/products/${productId}/inventory`, {
      availability: 'sold',
    });
    assert.equal(sold.json.product.stock, 0);
    assert.equal(sold.json.product.availability, 'sold');
  });

  await t.test('saves website settings and reflects them publicly', async () => {
    const saved = await call('PUT', '/api/admin/settings', {
      businessName: 'Dumisani Mobiles',
      tagline: 'Premium smartphones, personally sourced.',
      whatsapp: '+263 78 857 9424',
      announcement: 'New iPhone stock just landed.',
      lowStockThreshold: 1,
    });
    assert.equal(saved.status, 200);
    assert.equal(saved.json.settings.announcement, 'New iPhone stock just landed.');

    const invalid = await call('PUT', '/api/admin/settings', { whatsapp: '123' });
    assert.equal(invalid.status, 422);

    const publicSettings = await call('GET', '/api/settings');
    assert.equal(publicSettings.json.settings.announcement, 'New iPhone stock just landed.');
    assert.equal(publicSettings.json.settings.whatsapp.replace(/\D/g, ''), '263788579424');
  });

  await t.test('loads and removes the clearly marked example catalogue', async () => {
    const loaded = await call('POST', '/api/admin/demo-data');
    assert.equal(loaded.status, 201);
    assert.ok(loaded.json.created > 0);

    const overview = await call('GET', '/api/admin/overview');
    assert.equal(overview.json.demoLoaded, true);

    const removed = await call('DELETE', '/api/admin/demo-data');
    assert.equal(removed.status, 200);
    assert.ok(removed.json.removed > 0);

    const list = await call('GET', '/api/products');
    assert.equal(list.json.total, 1, 'the real listing survives the sample cleanup');
  });

  await t.test('changes the password and signs out', async () => {
    const wrong = await call('POST', '/api/admin/password', {
      currentPassword: 'not-the-password',
      newPassword: 'AnotherShowroom123!',
    });
    assert.equal(wrong.status, 403);

    const changed = await call('POST', '/api/admin/password', {
      currentPassword: 'ShowroomPass123!',
      newPassword: 'AnotherShowroom123!',
    });
    assert.equal(changed.status, 200);

    const logout = await call('POST', '/api/admin/logout');
    assert.equal(logout.status, 200);
    cookie = '';

    const guarded = await call('GET', '/api/admin/products');
    assert.equal(guarded.status, 401);

    const login = await call('POST', '/api/admin/login', {
      email: 'owner@dumisanimobiles.co.zw',
      password: 'AnotherShowroom123!',
    });
    assert.equal(login.status, 200);

    const oldPassword = await call('POST', '/api/admin/login', {
      email: 'owner@dumisanimobiles.co.zw',
      password: 'ShowroomPass123!',
    });
    assert.equal(oldPassword.status, 401);
  });

  await t.test('deleting a phone removes it from the public showroom', async () => {
    const removed = await call('DELETE', `/api/admin/products/${productId}`);
    assert.equal(removed.status, 200);

    const list = await call('GET', '/api/products');
    assert.equal(list.json.total, 0);

    const image = await fetch(`${base}/api/images/${imageId}`);
    assert.equal(image.status, 404, 'attached photographs are cleaned up');
  });
});
