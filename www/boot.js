/* Khởi động: nạp sau cùng, khi mọi phần đã sẵn sàng */
'use strict';
if (!Nat.post && 'serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:' && !window.PP_NOSW) navigator.serviceWorker.register('sw.js').then(r => { PWA.reg = r; return autoUpdate(); }).catch(() => {});
{ const me = KV.get('me'); if (me && Auth.has(me)) { open_(me); start(); Cloud.pull(); Net.start(); } else auth(); }
if (Nat.post) { Nat.post({ c: 'booted' }); setTimeout(autoUpdate, 3000); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
