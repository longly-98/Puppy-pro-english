#!/usr/bin/env python3
"""Đóng dấu bản mới để app tự cập nhật. Chạy sau khi sửa www/ hoặc content/, rồi commit và push lên main.
  python3 scripts/release.py 1.2.0 "Điểm mới 1" "Điểm mới 2"
Không có tham số: giữ số phiên bản, chỉ tính lại mã kiểm tệp (dùng khi bản chưa đẩy lên)."""
import glob, hashlib, json, os, sys
W = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'www')
SHELL = 2  # tăng cùng SHELL trong MainActivity.java và App.swift khi sửa phần native
up = W + '/update.json'; old = json.load(open(up, encoding='utf8')) if os.path.exists(up) else dict(v=1, name='1.0.0', notes=[])
if len(sys.argv) > 1: old.update(v=old['v'] + 1, name=sys.argv[1], notes=sys.argv[2:])
open(W + '/ver.js', 'w', encoding='utf8').write('var VER=' + json.dumps(dict(n=old['v'], name=old['name'])) + ';\n')
files = sorted(os.path.basename(f) for e in ('js', 'css', 'html') for f in glob.glob(f'{W}/*.{e}') if os.path.basename(f) != 'sw.js')
sha = {f: hashlib.sha256(open(f'{W}/{f}', 'rb').read()).hexdigest() for f in files}
json.dump(dict(v=old['v'], name=old['name'], shell=SHELL, notes=old['notes'], files=sha), open(up, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
extra = ['fonts/baloo-latin.woff2', 'fonts/baloo-viet.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png']
key = hashlib.sha256(''.join(sha.values()).encode()).hexdigest()[:10]
open(W + '/sw.js', 'w', encoding='utf8').write(f"""/* Tự sinh bởi scripts/release.py. Giữ app chạy khi không có mạng (bản cài từ trình duyệt). */
const C = 'puppy-{old['v']}-{key}', F = {json.dumps(files + extra)};
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, {{ cache: 'reload' }}))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('puppy-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => {{ if (e.data === 'go') self.skipWaiting(); }});
self.addEventListener('fetch', e => {{
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/music/')) return e.respondWith(caches.open('music-1').then(c => c.match(e.request.url).then(r => r || fetch(e.request.url).then(n => {{ if (n.status === 200) c.put(e.request.url, n.clone()); return n; }}))));
  e.respondWith(caches.open(C).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, {{ ignoreSearch: true }})).then(r => r || fetch(e.request)));
}});
""")
print('Bản', old['name'], 'số', old['v'], '-', len(files), 'tệp')
