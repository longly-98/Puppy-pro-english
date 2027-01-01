/* Khởi động: nạp sau cùng, khi mọi phần đã sẵn sàng */
'use strict';
/* Lỗi bất ngờ giữa bài: nếu màn hình không còn nút nào để bấm thì báo rõ và cho thoát, không để trống */
window.addEventListener('error', e => { const m = String(e.message || ''); if (!m || /ResizeObserver|Script error/.test(m)) return; setTimeout(() => { const r = $$('.play').pop(); if (!r || $('#layer').firstChild || $('.btn,.opt,.tile,input,textarea,.bub_', r)) return; sheet(`<h2>Bài này gặp lỗi</h2><p>Tiến độ của bạn vẫn còn. Chụp màn hình này gửi lại để mình sửa nhé.</p><p class="sm mut">${esc(VER.name)}: ${esc(m)}</p><button class="btn" data-y>Về trang chính</button>`, (v, c) => { $('[data-y]', v).onclick = () => { c(); Voice.stop(); $$('.play').forEach(x => x.remove()); playing = null; render(); }; }); }, 400); });
if (!Nat.post && 'serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:' && !window.PP_NOSW) navigator.serviceWorker.register('sw.js').then(r => { PWA.reg = r; return autoUpdate(); }).catch(() => {});
{ const me = KV.get('me'); if (me && Auth.has(me)) { open_(me); start(); Cloud.pull(); Net.start(); } else auth(); }
if (Nat.post) { Nat.post({ c: 'booted' }); setTimeout(autoUpdate, 3000); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
