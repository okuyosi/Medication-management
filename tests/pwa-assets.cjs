// Run with: node tests/pwa-assets.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.ok(manifest.name && manifest.short_name && manifest.theme_color);
assert.equal(new URL(manifest.start_url, 'https://example.test/project/').href, 'https://example.test/project/');
assert.equal(new URL(manifest.scope, 'https://example.test/project/').href, 'https://example.test/project/');
function checkPNG(file, width, height) {
  const bytes = fs.readFileSync(path.join(root, file));
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16), width);
  assert.equal(bytes.readUInt32BE(20), height);
}
for (const size of [192, 512]) {
  const icon = manifest.icons.find(item => item.sizes === `${size}x${size}` && item.purpose === 'any');
  assert.ok(icon);
  checkPNG(icon.src, size, size);
}
checkPNG('icons/apple-touch-icon.png', 180, 180);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.match(html, /rel="manifest" href="\.\/manifest\.json"/);
assert.match(html, /rel="apple-touch-icon" sizes="180x180"/);
assert.match(html, /viewport-fit=cover/);
console.log('PWA manifest and icon tests passed.');
