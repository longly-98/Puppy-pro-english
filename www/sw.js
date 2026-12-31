/* Tự sinh bởi scripts/release.py. Giữ app chạy khi không có mạng (bản cài từ trình duyệt). */
const C = 'puppy-5-a878bce86f', F = ["app.css", "app.js", "backup.js", "bank.js", "content.js", "core.js", "data.js", "gen.js", "index.html", "lesson.js", "path.js", "ver.js", "fonts/baloo-latin.woff2", "fonts/baloo-viet.woff2", "manifest.webmanifest", "icon-180.png", "icon-192.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('puppy-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(C).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
