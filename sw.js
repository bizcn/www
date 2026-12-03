const VERSION = 'f28d32f2c9fe';
const BASE = new URL(self.registration.scope).pathname;
const SHELL = `${BASE}zh/`;
const ENGLISH_HOME = `${BASE}en/`;
const CACHE_NAMES = { shell: `qianjinsan-shell-${VERSION}`, pages: `qianjinsan-pages-${VERSION}`, assets: `qianjinsan-assets-${VERSION}` };
const shellFiles = [`${BASE}manifest.webmanifest`, `${BASE}favicon.svg`, `${BASE}icons/icon-192.png`, `${BASE}icons/icon-512.png`, `${BASE}sw.js`, SHELL, ENGLISH_HOME];
const assetExtensions = /\.(?:css|js|woff2?|png|jpe?g|webp|avif|svg)$/i;
async function trim(name, max) {
  const cache = await caches.open(name); const keys = await cache.keys();
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map((key) => cache.delete(key)));
}
self.addEventListener('install', (event) => { event.waitUntil((async () => { const cache = await caches.open(CACHE_NAMES.shell); await cache.addAll(shellFiles); await self.skipWaiting(); })()); });
self.addEventListener('activate', (event) => { event.waitUntil((async () => { const names = await caches.keys(); await Promise.all(names.filter((name) => (name.startsWith('qianjinsan-') || name.startsWith('atlas-')) && !Object.values(CACHE_NAMES).includes(name)).map((name) => caches.delete(name))); await trim(CACHE_NAMES.pages, 60); await trim(CACHE_NAMES.assets, 80); await self.clients.claim(); })()); });
self.addEventListener('fetch', (event) => {
  const request = event.request; const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE) || url.pathname.endsWith('/search-index.json')) return;
  const isNavigation = request.mode === 'navigate';
  if (isNavigation) {
    event.respondWith((async () => { const cache = await caches.open(CACHE_NAMES.pages); try { const response = await fetch(request); if (response.ok) { await cache.put(request, response.clone()); await trim(CACHE_NAMES.pages, 60); } return response; } catch { const cached = await cache.match(request, { ignoreSearch: true }); if (cached) return cached;
    const home = url.pathname.startsWith(`${BASE}en/`) ? ENGLISH_HOME : SHELL;
    return (await caches.match(home)) || Response.error(); } })());
    return;
  }
  if (assetExtensions.test(url.pathname)) event.respondWith((async () => { const cache = await caches.open(CACHE_NAMES.assets); const cached = await cache.match(request); const fresh = fetch(request).then(async (response) => { if (response.ok) { await cache.put(request, response.clone()); await trim(CACHE_NAMES.assets, 80); } return response; }).catch(() => cached || Response.error()); return cached || fresh; })());
});
self.addEventListener('message', (event) => { if (event.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
