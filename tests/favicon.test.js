import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');

const pngInfo = (buffer) => {
  assert.equal(
    buffer.subarray(0, 8).toString('hex'),
    '89504e470d0a1a0a',
    'file must start with the PNG signature'
  );
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    colorType: buffer.readUInt8(25)
  };
};

const icoSizes = (buffer) => {
  assert.equal(buffer.readUInt16LE(0), 0, 'ICO reserved field');
  assert.equal(buffer.readUInt16LE(2), 1, 'ICO type field must be 1 (icon)');
  const count = buffer.readUInt16LE(4);
  assert.ok(count > 0, 'ICO must contain at least one image');
  const sizes = [];
  for (let i = 0; i < count; i += 1) {
    const entry = 6 + i * 16;
    sizes.push({ width: buffer.readUInt8(entry) || 256, height: buffer.readUInt8(entry + 1) || 256 });
  }
  return sizes;
};

test('public favicon files exist', () => {
  for (const file of ['favicon.svg', 'favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png']) {
    assert.ok(existsSync(path.join(PUBLIC, file)), `${file} must exist in public/`);
  }
});

test('PNG favicons have the expected pixel dimensions', () => {
  const sixteen = pngInfo(readFileSync(path.join(PUBLIC, 'favicon-16x16.png')));
  assert.deepEqual([sixteen.width, sixteen.height], [16, 16]);

  const thirtyTwo = pngInfo(readFileSync(path.join(PUBLIC, 'favicon-32x32.png')));
  assert.deepEqual([thirtyTwo.width, thirtyTwo.height], [32, 32]);

  const apple = pngInfo(readFileSync(path.join(PUBLIC, 'apple-touch-icon.png')));
  assert.deepEqual([apple.width, apple.height], [180, 180]);
  assert.equal(apple.colorType, 2, 'apple-touch-icon must be opaque (no alpha channel) for iOS');
});

test('favicon.ico carries the small sizes browsers pick from', () => {
  const sizes = icoSizes(readFileSync(path.join(PUBLIC, 'favicon.ico')));
  const widths = sizes.map((entry) => entry.width).sort((a, b) => a - b);
  assert.ok(widths.includes(16), 'ICO must include a 16x16 frame');
  assert.ok(widths.includes(32), 'ICO must include a 32x32 frame');
  assert.ok(widths.includes(48), 'ICO must include a 48x48 frame');
});

test('DM monogram artwork uses the brand gold on a dark tile', () => {
  const svg = readFileSync(path.join(PUBLIC, 'favicon.svg'), 'utf8');
  assert.match(svg, /viewBox="0 0 512 512"/);
  assert.match(svg, /#d4af37/, 'brand gold must be used');
  assert.match(svg, /#06090f/, 'dark tile background must be used');
  assert.match(svg, /aria-label="Dumisani Mobiles DM monogram"/);
  assert.ok(!/<text/i.test(svg), 'monogram is drawn as geometry so it cannot fall back to a system font');
});

test('document head links every favicon format and no starter-template icon', () => {
  const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  const expected = [
    ['href="/favicon.ico"', 'sizes="any"'],
    ['href="/favicon-32x32.png"', 'sizes="32x32"'],
    ['href="/favicon-16x16.png"', 'sizes="16x16"'],
    ['href="/favicon.svg"', 'type="image/svg+xml"'],
    ['href="/apple-touch-icon.png"', 'sizes="180x180"']
  ];

  for (const [href, extra] of expected) {
    assert.ok(html.includes(href), `index.html must reference ${href}`);
    assert.ok(html.includes(extra), `index.html must declare ${extra}`);
  }

  assert.match(html, /rel="apple-touch-icon"/, 'Apple touch icon link is required');
  assert.ok(!/vite\.svg|react\.svg/i.test(html), 'no Vite/React starter favicon may remain');

  for (const file of ['favicon.ico', 'favicon-32x32.png', 'favicon-16x16.png', 'favicon.svg', 'apple-touch-icon.png']) {
    assert.ok(existsSync(path.join(PUBLIC, file)), `referenced asset /${file} must be published from public/`);
  }
});
