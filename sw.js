// Offline support. build.mjs fills in the version and the file list on every build,
// so an installed copy picks up new content the next time it is opened online.
const CACHE = 'wsc-mxrv2pg0';
const FILES = ["./","compare.html","css/site.css","data.js","fonts/EBGaramond-Bold.woff2","fonts/EBGaramond-BoldItalic.woff2","fonts/EBGaramond-Italic.woff2","fonts/EBGaramond-Regular.woff2","fonts/OFL.txt","icons/apple-touch-icon.png","icons/favicon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","index.html","js/app.js","js/common.js","js/compare.js","manifest.webmanifest","study-plan.pdf"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
