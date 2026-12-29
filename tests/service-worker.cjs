// Run with: node tests/service-worker.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const scope = 'https://example.test/journal/';
const handlers = {};
const stores = new Map();
let offline = false;
let claimed = false;
const resolve = value => new URL(typeof value === 'string' ? value : value.url, scope).href;
const caches = {
  async open(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      async addAll(requests) {
        for (const request of requests) store.set(resolve(request), 'cached:' + resolve(request));
      },
      async match(request) { return store.get(resolve(request)); }
    };
  },
  async keys() { return [...stores.keys()]; },
  async delete(name) { return stores.delete(name); }
};
const self = {
  registration: { scope },
  location: { origin: new URL(scope).origin },
  addEventListener(type, handler) { handlers[type] = handler; },
  async skipWaiting() {},
  clients: { async claim() { claimed = true; } }
};
const context = {
  self, caches, URL, Request, Response,
  async fetch(request) {
    if (offline) throw new Error('offline');
    return { ok: true, url: resolve(request) };
  }
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8'), context);
async function lifecycle(type) {
  let pending;
  handlers[type]({ waitUntil(promise) { pending = promise; } });
  await pending;
}
async function request(url, mode) {
  let pending;
  handlers.fetch({
    request: { url, method: 'GET', mode },
    respondWith(promise) { pending = promise; }
  });
  return pending && await pending;
}
(async () => {
  stores.set('unrelated-cache', new Map());
  const oldCache = 'medication-journal-shell-' + encodeURIComponent(scope) + '-old';
  stores.set(oldCache, new Map());
  await lifecycle('install');
  await lifecycle('activate');
  assert.equal(claimed, true);
  assert.equal(stores.has('unrelated-cache'), true);
  assert.equal(stores.has(oldCache), false);
  assert.equal(await request(scope + '?launch=1', 'navigate'), 'cached:' + scope + 'index.html');
  assert.equal(await request('https://example.test/other/', 'navigate'), undefined);
  offline = true;
  assert.equal(await request(scope, 'navigate'), 'cached:' + scope + 'index.html');
  for (const asset of ['style.css', 'app.js', 'manifest.json', 'icons/apple-touch-icon.png']) {
    assert.equal(await request(scope + asset, 'cors'), 'cached:' + scope + asset);
    assert.equal(fs.existsSync(path.join(__dirname, '..', asset)), true);
  }
  assert.equal(await request('https://other.test/file', 'cors'), undefined);
  console.log('Service Worker offline shell tests passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
