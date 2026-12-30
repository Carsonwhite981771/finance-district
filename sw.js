// Keeps a full copy of the app on the phone so it opens with no internet.
// After changing any file, raise this number so phones pick up the new version.
const VERSION = 'finance-district-2';
const FILES = ['./', 'index.html', 'style.css', 'phone.css', 'terms-1.js', 'terms-2.js', 'terms-3.js', 'calc.js', 'formulas.js', 'why-1.js', 'why-2.js', 'why-3.js', 'why-calc.js', 'app.js', 'manifest.webmanifest', 'fonts/overpass.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('finance-district-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    return await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request);
  })());
});
