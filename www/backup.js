/* Giữ tiến độ lâu dài: tệp sao lưu và tự đồng bộ lên Gist bí mật trong tài khoản GitHub của người học.
   Chỉ gửi tiến độ học. Không gửi mật khẩu app. */
'use strict';
const GFILE = 'puppy-pro.json', GAPI = 'https://api.github.com/gists';
const pack = () => JSON.stringify({ app: 'puppy-pro', user: U, at: Date.now(), data: { ...P, miss: [], seen: [] } });
const unpack = t => { t = t.trim(); const o = JSON.parse(t[0] === '{' ? t : decodeURIComponent(escape(atob(t)))); return cleanP(o.app === 'puppy-pro' ? o.data : o); };
const Cloud = {
  get cfg() { return KV.get('gh', null); }, busy: false, timer: 0, msg: '', dirty: false, gap: 600000, idle: 45000,
  async call(tok, url, method = 'GET', body) {
    const r = await fetch(url, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) });
    if (r.status === 401 || r.status === 403) throw 'auth'; if (r.status === 404) throw 'gone'; if (!r.ok) throw 'net'; return r.json();
  },
  /** Tìm Gist sao lưu. Trả về { id, p } hoặc null */
  async find(tok) { const g = (await Cloud.call(tok, GAPI + '?per_page=100')).find(x => x.files && x.files[GFILE]); return g ? { id: g.id, p: await Cloud.read(tok, g.id) } : null; },
  async read(tok, id) { const f = (await Cloud.call(tok, GAPI + '/' + encodeURIComponent(id))).files[GFILE]; if (!f || f.truncated) return null; try { return unpack(f.content); } catch (e) { return null; } },
  async push() {
    const c = Cloud.cfg; if (!c || !P || !P.lv || Cloud.busy || navigator.onLine === false) return; clearTimeout(Cloud.timer); Cloud.busy = true; Cloud.dirty = false;
    try {
      const files = { [GFILE]: { content: pack() } };
      if (c.id) try { await Cloud.call(c.t, GAPI + '/' + encodeURIComponent(c.id), 'PATCH', { files }); } catch (e) { if (e !== 'gone') throw e; c.id = ''; }
      if (!c.id) c.id = (await Cloud.call(c.t, GAPI, 'POST', { description: 'Puppy Pro English: sao lưu tiến độ học', public: false, files })).id;
      KV.set('gh', { ...c, at: Date.now() }); Cloud.msg = '';
    } catch (e) { Cloud.dirty = true; Cloud.msg = e === 'auth' ? 'Mã GitHub đã hết hạn hoặc bị thu hồi' : 'Chưa gửi được, sẽ thử lại khi có mạng'; } finally { Cloud.busy = false; }
  },
  /** Mở app: máy nào học nhiều hơn thì lấy bản đó */
  async pull() { const c = Cloud.cfg; if (!c || !c.id || !P || navigator.onLine === false) return; try { const r = await Cloud.read(c.t, c.id); if (r && P && r.xp > P.xp) { P = { ...r, miss: P.miss, seen: P.seen }; save(); if (!playing) render(); } else if (!r || r.xp < P.xp) Cloud.push(); } catch (e) { Cloud.msg = e === 'auth' ? 'Mã GitHub đã hết hạn hoặc bị thu hồi' : ''; } },
  /** Gom thay đổi: nghỉ tay 45 giây mới gửi, và hai lần gửi cách nhau ít nhất 10 phút */
  soon() { if (typeof Net !== 'undefined') Net.soon(); const c = Cloud.cfg; if (!c) return; Cloud.dirty = true; clearTimeout(Cloud.timer); Cloud.timer = setTimeout(Cloud.push, Math.max(Cloud.idle, (c.at || 0) + Cloud.gap - Date.now())); }
};
document.addEventListener('visibilitychange', () => { const c = Cloud.cfg; if (document.hidden && c && P && Cloud.dirty && Date.now() - (c.at || 0) > Cloud.gap / 5) Cloud.push(); });
/* ---------- Tệp sao lưu ---------- */
async function saveFile() {
  const d = new Date(), name = `puppy-pro-${U}-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.txt`, f = new File([pack()], name, { type: 'text/plain' });
  try { if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); else { const a = el(`<a download="${name}"></a>`); a.href = URL.createObjectURL(f); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } P.bk = day(); save(); return true; }
  catch (e) { if (e && e.name !== 'AbortError') toast('Máy không lưu được tệp. Hãy dùng Chép mã.'); return false; }
}
/** Lấy bản sao p thay cho tiến độ hiện tại */
async function adopt(p, close) { if (P.xp && !await ask(`Thay tiến độ hiện tại (${P.xp} XP) bằng bản sao (${p.xp} XP)?`, 'Thay thế', 'Hủy')) return false; P = p; P.flt = P.flt || P.lv; save(); if (close) close(); tab = 'home'; render(); toast('Đã khôi phục tiến độ.'); return true; }
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'vừa xong' : m < 60 ? `${m} phút trước` : m < 1440 ? `${Math.round(m / 60)} giờ trước` : `${Math.round(m / 1440)} ngày trước`; };
/** mới: đang ở màn chọn trình độ, chỉ hiện phần khôi phục */
function backup(isNew) {
  isNew = isNew === true; const c = Cloud.cfg, web = !Nat.post;
  sheet(`<div class="row sp"><h2>${isNew ? 'Khôi phục tiến độ' : 'Giữ tiến độ lâu dài'}</h2><button class="ib" data-c aria-label="Đóng">${ico('x')}</button></div>
  ${web ? `<section class="stack bkp"><h3>Tự sao lưu lên GitHub</h3>${c && !isNew ? `<p><b>Đang bật.</b> ${Cloud.msg || (c.at ? 'Lần cuối: ' + ago(c.at) : 'Chưa gửi lần nào')}</p><button class="btn" data-now>Sao lưu ngay</button><button class="btn alt" data-off>Tắt trên máy này</button>` : `<p class="mut">${isNew ? 'Dán lại mã GitHub để lấy tiến độ về.' : 'Học xong là app tự gửi tiến độ vào một Gist bí mật của bạn. Máy có bị dọn thì vẫn lấy lại được.'} Mã chỉ cần quyền <b>gist</b>, và chỉ lưu trên máy này.</p><a class="btn alt" href="https://github.com/settings/tokens/new?scopes=gist&description=Puppy%20Pro" target="_blank" rel="noopener">1. Tạo mã trên GitHub</a><form class="stack"><input name="username" autocomplete="username" value="puppy-pro-github" hidden><label>2. Dán mã vào đây<input name="t" type="password" autocomplete="current-password" placeholder="ghp_…" required></label><button class="btn">${isNew ? 'Lấy tiến độ về' : 'Bật tự sao lưu'}</button><p class="err" role="alert"></p></form>`}</section>
  <section class="stack bkp"><h3>Tệp sao lưu</h3>${isNew ? '' : '<p class="mut">Lưu một tệp vào iCloud Drive hoặc gửi cho chính bạn.</p><button class="btn alt" data-f>Lưu tệp</button>'}<button class="btn alt" data-o>Khôi phục từ tệp</button><input type="file" accept=".txt,.json,text/plain,application/json" hidden></section>` : ''}
  <section class="stack bkp"><h3>Mã chép tay</h3>${isNew ? '' : '<button class="btn alt" data-cp>Chép mã</button>'}<textarea style="min-height:70px" placeholder="Dán mã sao lưu vào đây" aria-label="Mã cần khôi phục"></textarea><button class="btn alt" data-in>Khôi phục từ mã</button></section>`, (v, close) => {
    const on = (s, f) => { const b = $(s, v); if (b) b.onclick = f; }, load = async t => { let p; try { p = unpack(t); } catch (e) { return toast('Bản sao không hợp lệ.'); } await adopt(p, close); };
    on('[data-c]', close); on('[data-now]', async e => { e.target.disabled = true; await Cloud.push(); close(); backup(); }); on('[data-off]', () => { KV.del('gh'); close(); toast('Đã tắt. Bản sao trên GitHub vẫn còn.'); });
    on('[data-f]', async () => { if (await saveFile()) toast('Đã tạo tệp sao lưu.'); });
    on('[data-cp]', async () => { const t = btoa(unescape(encodeURIComponent(pack()))); let ok = 0; try { await navigator.clipboard.writeText(t); ok = 1; } catch (e) { const a = $('textarea', v); a.value = t; a.select(); try { ok = document.execCommand('copy'); } catch (x) {} if (ok) a.value = ''; } if (ok) { P.bk = day(); save(); } toast(ok ? 'Đã chép mã.' : 'Hãy giữ vào đoạn mã để chép.'); });
    on('[data-in]', () => load($('textarea', v).value));
    const fi = $('input[type=file]', v); on('[data-o]', () => fi.click()); if (fi) fi.onchange = async () => { if (fi.files[0] && fi.files[0].size < 3e6) load(await fi.files[0].text()); };
    const fm = $('form', v); if (fm) fm.onsubmit = async e => {
      e.preventDefault(); const t = fm.t.value.trim(), er = $('.err', fm), b = $('.btn', fm); er.textContent = ''; if (!/^[A-Za-z0-9_]{20,255}$/.test(t)) { er.textContent = 'Mã chưa đúng dạng. Hãy chép lại toàn bộ mã.'; return; } b.disabled = true;
      try {
        const g = await Cloud.find(t); if (isNew && !g) throw 'none'; if (g && !g.p) throw 'bad'; KV.set('gh', { t, id: g ? g.id : '' });
        if (g && (isNew || g.p.xp > P.xp)) { if (!await adopt(g.p, close)) { KV.del('gh'); b.disabled = false; return; } } else { await Cloud.push(); if (Cloud.msg) { KV.del('gh'); throw Cloud.msg.startsWith('Mã') ? 'auth' : 'net'; } close(); backup(); toast('Đã bật tự sao lưu.'); render(); }
      } catch (x) { b.disabled = false; er.textContent = x === 'auth' ? 'GitHub không nhận mã này. Kiểm tra lại quyền gist.' : x === 'none' ? 'Tài khoản GitHub này chưa có bản sao nào.' : x === 'bad' ? 'Bản sao trên GitHub bị hỏng.' : 'Không kết nối được GitHub. Kiểm tra mạng rồi thử lại.'; }
    };
  });
}
/** Nhắc khi đã học kha khá mà chưa có bản sao nào gần đây */
const needBackup = () => !Net.cfg && !Nat.post && !window.PP_NOSW && !Cloud.cfg && stats().steps >= 5 && day() - (P.bk || 0) >= 14;
