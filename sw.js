// Service worker: хранит приложение на телефоне, чтобы оно работало без интернета.
// VERSION меняется при каждой публикации (см. .github/workflows/pages.yml).
const VERSION = 'dev';
const CACHE = 'money-' + VERSION;
const SHELL = ['./', 'index.html', 'app.js', 'lib/parser.js', 'lib/categories.js', 'lib/xlsx.js', 'manifest.webmanifest', 'lib/pdf.min.js', 'lib/pdf.worker.min.js', 'lib/jspdf.min.js', 'lib/html2canvas.min.js',
  'fonts/nunito-cyrillic-400-normal.woff2', 'fonts/nunito-cyrillic-700-normal.woff2', 'fonts/nunito-cyrillic-800-normal.woff2',
  'fonts/nunito-latin-400-normal.woff2', 'fonts/nunito-latin-700-normal.woff2', 'fonts/nunito-latin-800-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('money-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') e.respondWith(caches.match('index.html').then(r => r || fetch(req)));
  else e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
