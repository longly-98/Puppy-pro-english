/* Tự sinh bởi scripts/release.py. Giữ app chạy khi không có mạng (bản cài từ trình duyệt). */
const C = 'puppy-24-05ce734c7a', F = ["anh.js", "app.css", "app.js", "art.js", "audio.js", "backup.js", "bank.js", "bless.js", "boot.js", "content.js", "core.js", "data.js", "dich.js", "drill.js", "exam.js", "games.js", "gen.js", "giai.js", "house.js", "index.html", "kho.js", "lesson.js", "more.js", "nghia.js", "path.js", "pet.js", "plan.js", "play.js", "room.js", "saga.js", "settings.js", "sync.js", "truyen.js", "ver.js", "voice.js", "fonts/baloo-latin.woff2", "fonts/baloo-viet.woff2", "manifest.webmanifest", "icon-180.png", "icon-192.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('puppy-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/music/')) return e.respondWith(caches.open('music-1').then(c => c.match(e.request.url).then(r => r || fetch(e.request.url).then(n => { if (n.status === 200) c.put(e.request.url, n.clone()); return n; }))));
  e.respondWith(caches.open(C).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
