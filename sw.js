// Increment VERSION whenever the app shell changes.
const VERSION = 'v5';
const CACHE_PREFIX = 'medication-journal-shell-' + encodeURIComponent(self.registration.scope) + '-';
const CACHE_NAME = CACHE_PREFIX + VERSION;
const SHELL = [
  './', './index.html', './style.css', './app.js', './manifest.json',
  './icons/apple-touch-icon.png', './icons/icon-192.png',
  './icons/icon-512.png', './icons/maskable-512.png'
];
const assetURLs = new Set(SHELL.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(SHELL.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

// Serve the installed shell as one version. A new worker installs the next
// complete shell before activation, so offline and online launches agree.
const scopeURL = new URL(self.registration.scope);
const indexURL = new URL('./index.html', scopeURL).href;
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const appNavigation = request.mode === 'navigate' &&
    (url.pathname === scopeURL.pathname || url.pathname === new URL(indexURL).pathname);
  if (appNavigation) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(indexURL)) || fetch(request);
    })());
  } else if (assetURLs.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
