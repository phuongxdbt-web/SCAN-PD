/* Lưu sẵn ứng dụng để chạy không cần mạng. 1.2 do build.ps1 điền. */
const CACHE = 'scanpd-1.2';
const FILES = ['index.html', 'ios-bridge.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'pdf.min.js', 'pdf.worker.min.js'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache:'reload' })))).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('scanpd-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  if(e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' && !/\.(?!html)\w+$/.test(new URL(e.request.url).pathname) ? 'index.html' : e.request, { ignoreSearch:true })).then(r => r || fetch(e.request)));
});
