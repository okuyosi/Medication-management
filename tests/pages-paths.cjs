// Validate browser URLs against both root and GitHub Pages project paths.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const shell = worker.match(/const SHELL = \[([\s\S]*?)\];/);
assert.ok(shell, 'Service Worker shell list missing');
const shellPaths = [...shell[1].matchAll(/'([^']+)'/g)].map(match => match[1]);
assert.match(app, /serviceWorker\.register\('\.\/sw\.js'/);
const htmlPaths = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
  .map(match => match[1]).filter(value => !value.startsWith('#'));
for (const base of ['https://example.test/', 'https://example.test/Medication-management/']) {
  const scope = new URL(base);
  function check(relative) {
    assert.ok(!relative.startsWith('/') && !/^[a-z]+:/i.test(relative), 'Use relative URL: ' + relative);
    const url = new URL(relative, scope);
    assert.equal(url.origin, scope.origin);
    assert.ok(url.pathname.startsWith(scope.pathname), 'URL outside scope: ' + url.href);
    const file = decodeURIComponent(url.pathname.slice(scope.pathname.length)) || 'index.html';
    assert.ok(fs.statSync(path.join(root, file)).isFile(), 'Missing: ' + file);
  }
  for (const value of [...htmlPaths, ...shellPaths, ...manifest.icons.map(icon => icon.src),
    manifest.start_url, manifest.scope, './sw.js']) check(value);
  assert.equal(new URL(manifest.scope, scope).href, scope.href);
  assert.equal(new URL(manifest.start_url, scope).href, scope.href);
  assert.equal(new URL('./sw.js', scope).pathname, scope.pathname + 'sw.js');
}
console.log('Pages root and subpath checks passed.');
