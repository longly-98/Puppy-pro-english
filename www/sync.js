/* Tự lưu tiến độ lên Supabase và cập nhật trực tiếp giữa các máy. Máy vẫn là nơi lưu chính nên mất mạng vẫn học được.
   Tiết kiệm lượt gọi: gom thay đổi, cách nhau ít nhất 2 phút, không đổi gì thì không gửi. */
'use strict';
const SBU = 'https://jadwuhruqvwhbhloplwr.supabase.co', SBK = 'sb_publishable_1ZWBiyPmqLQHywuEHCzQSA_BPLpC9Cl'; // khóa công khai, quyền do RLS quyết định
const NETE = { name: 'Tên dài 3–20 ký tự, không dấu, không khoảng trắng.', weak: 'Mật khẩu cần ít nhất 6 ký tự (tài khoản admin cần 10).', taken: 'Tên này đã có người dùng. Hãy chọn tên khác.', pass: 'Tên hoặc mật khẩu chưa đúng.', code: 'Mã khôi phục chưa đúng.', slow: 'Thử nhiều lần quá. Đợi một lát rồi thử lại.', bad: 'Yêu cầu chưa đúng.', server: 'Máy chủ đang bận. Thử lại sau nhé.' };
const Net = {
  dev: Math.random().toString(36).slice(2, 12), idle: 20000, gap: 120000, busy: false, dirty: false, timer: 0, want: false, msg: '', ws: null, seen: 0,
  get cfg() { return U ? KV.get('sb.' + U, null) : null; }, set(o) { if (U && Net.cfg) KV.set('sb.' + U, { ...Net.cfg, ...o }); },
  /** Gọi hàm tài khoản. Lỗi do người dùng ném ra chuỗi, mất mạng ném { net: 1 } */
  async acc(body) {
    if (noNet()) throw { net: 1 }; let r, j; const ac = new AbortController(), t = setTimeout(() => ac.abort(), 15000);
    try { r = await fetch(SBU + '/functions/v1/account', { method: 'POST', signal: ac.signal, headers: { apikey: SBK, 'content-type': 'application/json' }, body: JSON.stringify(body) }); j = await r.json(); } catch (e) { throw { net: 1 }; } finally { clearTimeout(t); }
    if (r.ok) return j; if (r.status >= 500 || !NETE[j.e]) throw { net: 1, srv: r.status }; throw Object.assign(new String(NETE[j.e]), { k: j.e });
  },
  keep(u, s, more) { KV.set('sb.' + u, { a: s.a, r: s.r, x: s.x, id: s.id, role: s.role, rev: 0, at: 0, base: null, sum: 0, ...more }); },
  async token() {
    const c = Net.cfg; if (!c) throw 'off'; if (c.x * 1000 - Date.now() > 60000) return c.a; if (Net.tk) return Net.tk; const u = U;
    Net.tk = (async () => { let r; try { r = await fetch(SBU + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SBK, 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: c.r }) }); } catch (e) { throw 'net'; } if (r.status === 400 || r.status === 401 || r.status === 403) { if (U === u) { KV.set('sb.' + u, { ...c, r: '', a: '', x: 0, out: 1 }); Net.msg = 'Cần đăng nhập lại để tiếp tục đồng bộ'; } throw 'out'; } if (!r.ok) throw 'net'; const j = await r.json(); KV.set('sb.' + u, { ...KV.get('sb.' + u, c), a: j.access_token, r: j.refresh_token, x: j.expires_at || Date.now() / 1000 + j.expires_in }); return j.access_token; })();
    try { return await Net.tk; } finally { Net.tk = null; }
  },
  async rest(path, body, keepalive) { const c = Net.cfg; if (!c || c.out) throw 'off'; const t = await Net.token(); let r; try { r = await fetch(SBU + '/rest/v1/' + path, { method: body ? 'POST' : 'GET', keepalive, cache: 'no-store', headers: { apikey: SBK, Authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); } catch (e) { throw 'net'; } if (!r.ok) throw r.status === 401 ? 'out' : 'net'; return r.json(); },
  data() { return { ...P, miss: [], seen: [] }; },
  /** Mã nhận biết thay đổi thật: bỏ qua chỉ số đói, vui, sạch vì chúng tự trôi theo giờ */
  sum() { const d = Net.data(), g = { ...d.pet, dogs: Object.entries(d.pet.dogs).map(([k, x]) => [k, x.n, Math.round(x.b), x.w, x.tr]) }, s = JSON.stringify({ ...d, pet: g }); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) | 0; return h; },
  soon() { const c = Net.cfg; if (!c || c.out) return; Net.dirty = true; clearTimeout(Net.timer); Net.timer = setTimeout(Net.push, Math.max(Net.idle, (c.at || 0) + Net.gap - Date.now())); },
  async push(quit) {
    const c = Net.cfg, u = U; if (!c || c.out || !P || !P.lv || Net.busy || noNet()) return; const s = Net.sum(); if (s === c.sum) { Net.dirty = false; return; } Net.busy = true; clearTimeout(Net.timer); Net.dirty = false;
    try {
      let rev = c.rev || 0; for (let i = 0; i < 3; i++) { const d = Net.data(), body = { p_data: d, p_base: rev, p_dev: Net.dev }, r = await Net.rest('rpc/push_save', body, quit === true && JSON.stringify(body).length < 60000); if (U !== u) return; if (r.ok) { Net.set({ rev: r.rev, at: Date.now(), base: { xp: d.xp, spent: d.spent, bone: d.bone, n: d.n }, sum: Net.sum() }); Net.msg = ''; return; } Net.take(r.data, false); rev = r.rev; }
    } catch (e) { Net.dirty = true; if (e === 'net') { Net.msg = 'Chưa gửi được, sẽ thử lại khi có mạng'; if (quit !== true) { clearTimeout(Net.timer); Net.timer = setTimeout(Net.push, 300000); } } } finally { Net.busy = false; }
  },
  /** Trộn bản trên mạng vào máy. Trả về true nếu máy còn thay đổi chưa gửi */
  take(remote, clean) { let R; try { R = cleanP(remote); } catch (e) { return true; } const keep = { miss: P.miss, seen: P.seen }; P = clean ? { ...R, theme: P.theme, set: P.set, mic: P.mic, rate: P.rate } : mergeP(P, R, (Net.cfg || {}).base); Object.assign(P, keep); if (isAdmin()) grantAll(); save(); return !clean; },
  /** Hỏi số phiên bản trước (vài chục byte), khác mới tải cả tiến độ */
  async pull(force) {
    const c = Net.cfg, u = U; if (!c || c.out || !P || Net.busy || noNet()) return; if (playing && !force) { Net.want = true; return; } Net.want = false; Net.seen = Date.now(); Net.busy = true; let again = false;
    try { const m = (await Net.rest('marks?select=rev'))[0]; if (U !== u) return; if (!m) again = !!P.lv; else if (m.rev > (c.rev || 0)) { const s = (await Net.rest('saves?select=rev,data'))[0]; if (U !== u || !s) return; const mine = !!P.lv && Net.sum() !== c.sum; if (P.lv) again = Net.take(s.data, !mine); else { P = { ...cleanP(s.data) }; if (isAdmin()) grantAll(); save(); } Net.set({ rev: s.rev, base: { xp: s.data.xp || 0, spent: s.data.spent || 0, bone: s.data.bone || 0, n: s.data.n }, ...(again ? {} : { sum: Net.sum() }) }); if (!playing && P.lv && !$('#layer').firstChild && (tab !== 'pet' || !HS || !HS.foc)) render(); } else again = Net.sum() !== c.sum; Net.msg = ''; } catch (e) { if (e === 'net') Net.msg = 'Chưa kết nối được máy chủ'; } finally { Net.busy = false; }
    if (again) Net.soon();
  },
  /** Kênh trực tiếp: máy khác vừa lưu thì máy này được báo ngay. Chỉ mở khi app đang hiện trên màn hình */
  async live() {
    const c = Net.cfg; if (!c || c.out || Net.ws || document.hidden || !window.WebSocket || noNet()) return; let t; const w = Net.ws = {}; try { t = await Net.token(); } catch (e) { Net.ws = null; return; } if (Net.ws !== w) return;
    const s = new WebSocket(SBU.replace('https', 'wss') + '/realtime/v1/websocket?apikey=' + SBK + '&vsn=1.0.0'); Net.ws = s; let n = 1; const send = (topic, event, payload) => { if (s.readyState === 1) s.send(JSON.stringify({ topic, event, payload, ref: String(n++) })); };
    s.onopen = () => { send('realtime:marks', 'phx_join', { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [{ event: '*', schema: 'public', table: 'marks', filter: 'user_id=eq.' + c.id }] }, access_token: t }); s.hb = setInterval(async () => { send('phoenix', 'heartbeat', {}); try { const k = await Net.token(); if (k !== t) { t = k; send('realtime:marks', 'access_token', { access_token: k }); } } catch (e) { /* lần sau thử lại */ } }, 25000); };
    s.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } const r = m.event === 'postgres_changes' && m.payload && m.payload.data && m.payload.data.record; if (r && r.dev !== Net.dev && r.rev > ((Net.cfg || {}).rev || 0)) Net.pull(); };
    s.onclose = () => { clearInterval(s.hb); if (Net.ws === s) { Net.ws = null; if (!document.hidden) setTimeout(Net.live, 30000 + Math.random() * 30000); } };
  },
  cut() { const s = Net.ws; Net.ws = null; if (s && s.close) { clearInterval(s.hb); s.close(); } },
  start() { Net.cut(); clearTimeout(Net.timer); Net.dirty = Net.want = false; Net.msg = ''; if (isAdmin()) { grantAll(); save(); } if (Net.cfg) { Net.pull(); Net.live(); } },
  /** Nối tài khoản trên máy với máy chủ: đăng nhập, chưa có thì tạo. Trả về mã khôi phục nếu vừa tạo */
  async link(u, p) { let s; try { s = await Net.acc({ do: 'login', u, p }); } catch (e) { if (e.k !== 'pass') throw e; try { s = await Net.acc({ do: 'signup', u, p }); } catch (x) { throw x.k === 'taken' ? 'Tên này đã có người dùng với mật khẩu khác. Hãy đổi tên đăng nhập rồi thử lại.' : x; } } Net.keep(u, s); return s.code || ''; }
};
/** Không tới được máy chủ: phân biệt mất mạng, app cũ, hay mạng chặn máy chủ */
async function whyNet(e) { if (e && e.srv) return `Máy chủ gặp lỗi (mã ${e.srv}). Không phải do mạng của bạn, thử lại sau ít phút nhé.`; let web = false; try { web = (await fetch(UPSRC + 'update.json?t=' + Date.now(), { cache: 'no-store' })).ok; } catch (e) { /* mất mạng hẳn */ } return !web ? 'Không có mạng. Kiểm tra kết nối rồi thử lại.' : Nat.post && (Nat.caps.shell || 1) < 4 ? 'App đang cài là bản cũ nên chưa nối được máy chủ. Hãy tải APK mới nhất và cài đè.' : 'Có mạng nhưng không tới được máy chủ Supabase. Thử đổi giữa Wi-Fi và 4G rồi bấm lại.'; }
const isAdmin = () => !!(Net.cfg && Net.cfg.role === 'admin');
/** Admin có đủ mọi vật phẩm, cún cấp tối đa, mọi bài đều mở */
function grantAll() { const G = P.pet; for (const k in BREED) { G.dogs[k] = G.dogs[k] || newDog(BREED[k].n); G.dogs[k].b = Math.max(G.dogs[k].b, lvNeed(MAXLV - 1)); G.dogs[k].lv = MAXLV; G.dogs[k].tr = TRICK.map(t => t[0]); } G.wear = Object.keys(WEAR); G.own = Object.keys(DECO); G.area = Object.keys(AREA); G.fls = Object.keys(FLOOR); G.wls = Object.keys(WALL); for (const k in FOOD_) G.bag[k] = 999; P.bone = 9999; G.slb = 4; G.mil = 4; G.frz = 5; G.bst = Math.max(G.bst || 0, 50); }
/** Trộn hai bản cùng học khi mất mạng: cộng phần chênh của máy này, giữ thành tích cao hơn */
function mergeP(L, R, B) {
  /* chưa từng đồng bộ trên máy này: bên học nhiều hơn làm gốc */
  if (!B) { if (L.xp < R.xp) [L, R] = [R, L]; B = { xp: 0, spent: 0, bone: 0 }; R = { ...R, xp: 0, spent: 0, bone: 0 }; } const o = { ...R, ...{ lv: L.lv, flt: L.flt, tr: L.tr, goal: L.goal, theme: L.theme, set: L.set, mic: L.mic, rate: L.rate, bk: L.bk, q: L.q, gd: L.gd } }, uni = (a, b) => [...new Set([...(a || []), ...(b || [])])], mx = (a = {}, b = {}) => { const x = { ...a }; for (const k in b) x[k] = Math.max(x[k] || 0, b[k]); return x; };
  for (const k of ['xp', 'spent']) o[k] = Math.max(R[k], R[k] + (L[k] - (B[k] || 0)), 0); o.xp = Math.max(o.xp, L.xp, R.xp); o.bone = Math.max(0, R.bone + L.bone - (B.bone || 0)); o.n = mx(R.n, L.n);
  { o.dk = { ...R.dk, ...L.dk }; o.sp = L.sp || null; const a = L.pl, b = R.pl, dn = x => x ? x.d * 100 + x.pd * 50 + x.it.filter(y => y[2]).length : 0; o.pl = dn(a) >= dn(b) ? a : b; o.sg = L.sg && R.sg ? { e: Math.max(L.sg.e, R.sg.e), s: mx(R.sg.s, L.sg.s), c: { ...R.sg.c, ...L.sg.c } } : L.sg || R.sg || null; } if (L.last > R.last || L.last === R.last && L.st > R.st) { o.last = L.last; o.st = L.st; } o.best = Math.max(L.best, R.best); o.hist = mx(R.hist, L.hist); o.hi = mx(R.hi, L.hi); o.unl = { ...R.unl, ...L.unl }; o.bd = uni(R.bd, L.bd); o.mo = Math.max(R.mo, L.mo); o.ex = [...new Map([...(R.ex || []), ...(L.ex || [])].map(x => [x.join('|'), x])).values()].sort((x, y) => x[1] - y[1]).slice(-40); o.frz = Math.max(R.frz, L.frz); if (!R.ck || L.ck && L.ck.d > R.ck.d) o.ck = L.ck;
  o.done = { ...R.done }; for (const k in L.done) o.done[k] = [0, 1, 2, 3, 4].map(i => Math.max((R.done[k] || [])[i] || 0, L.done[k][i] || 0)); for (const f of ['srs', 'ps']) { o[f] = { ...R[f] }; for (const k in L[f]) if (!o[f][k] || L[f][k][1] > o[f][k][1]) o[f][k] = L[f][k]; }
  const a = L.pet, b = R.pet, p = o.pet = { ...b, act: a.act, fav: a.fav, fl: a.fl, wl: a.wl, deco: a.deco }; for (const k of ['wear', 'own', 'area', 'fls', 'wls']) p[k] = uni(b[k], a[k]); for (const k of ['slb', 'mil', 'frz', 'bst']) p[k] = Math.max(a[k] || 0, b[k] || 0); p.bag = mx(b.bag, a.bag);
  p.dogs = { ...b.dogs }; for (const k in a.dogs) { const x = a.dogs[k], y = b.dogs[k]; p.dogs[k] = !y ? x : { ...(x.t >= y.t ? x : y), n: x.n, w: x.w, b: Math.max(x.b, y.b), lv: Math.max(x.lv || 1, y.lv || 1), tr: uni(x.tr, y.tr) }; } return o;
}
document.addEventListener('visibilitychange', () => { if (!U) return; if (document.hidden) { if (Net.cfg && P && Date.now() - (Net.cfg.at || 0) > 20000) Net.push(true); setTimeout(() => { if (document.hidden) Net.cut(); }, 20000); } else { if (Date.now() - Net.seen > 60000) Net.pull(); Net.live(); } });
window.addEventListener('online', () => { if (U && Net.cfg) { Net.pull(); Net.live(); } }); setInterval(() => { if (Net.want && !playing) Net.pull(); }, 3000);
/* ---------- Nối vào tài khoản của app ---------- */
const codeSheet = (code, then) => sheet(`<h2>Mã khôi phục của bạn</h2><p>Dùng mã này khi quên mật khẩu. Hãy chụp màn hình hoặc ghi lại, app sẽ không hiện lại lần nữa.</p><div class="code">${code}</div><button class="btn">Tôi đã lưu mã</button>`, (v, c) => { v.dataset.lock = 1; $('.btn', v).onclick = () => { c(); then(); }; });
/** Ghi mật khẩu dạng băm trên máy để lần sau đăng nhập được khi không có mạng */
async function putLocal(u, p, code) { const all = Auth.users(), salt = all[u] ? all[u].salt : rnd(16), r = all[u] || { salt, at: Date.now(), rh: '' }; r.hash = await pbk(p, salt); if (code) r.rh = await pbk(code, salt); r.bad = 0; delete r.lock; all[u] = r; KV.set('users', all); }
const Acct = {
  async up(u, p) { u = Auth.norm(u); if (Auth.has(u)) throw 'Tên này đã có trên máy. Hãy đăng nhập hoặc chọn tên khác.'; let s; try { s = await Net.acc({ do: 'signup', u, p }); } catch (e) { if (!e.net) throw String(e); if (u === 'admin') throw await whyNet(e); const r = await Auth.register(u, p); return { u: r.u, code: r.code, local: 1 }; } await putLocal(u, p, s.code); KV.set('me', u); Net.keep(u, s); return { u, code: s.code }; },
  async in(u, p) {
    u = Auth.norm(u); let s = null, er = null; try { s = await Net.acc({ do: 'login', u, p }); } catch (e) { er = e; } if (s) { await putLocal(u, p); const o = KV.get('sb.' + u, null); Net.keep(u, s, o && o.id === s.id ? { rev: o.rev, at: o.at, base: o.base, sum: o.sum } : {}); KV.set('me', u); return u; }
    if (!Auth.has(u)) throw er.net ? await whyNet(er) : String(er); return Auth.login(u, p);
  },
  async re(u, c, p) { u = Auth.norm(u); let s; try { s = await Net.acc({ do: 'reset', u, c, p }); } catch (e) { if (!Auth.has(u) || KV.get('sb.' + u, null)) throw e.net ? 'Cần có mạng để đặt lại mật khẩu.' : String(e); return Auth.reset(u, c, p); } await putLocal(u, p); Net.keep(u, s); KV.set('me', u); return u; },
  async pass(a, b) { if (Net.cfg) { let s; try { s = await Net.acc({ do: 'password', u: U, p: a, n: b }); } catch (e) { throw e.net ? 'Cần có mạng để đổi mật khẩu.' : e.k === 'pass' ? 'Mật khẩu hiện tại chưa đúng.' : String(e); } const o = Net.cfg; await putLocal(U, b); Net.keep(U, s, { rev: o.rev, at: o.at, base: o.base, sum: o.sum }); } else await Auth.change(U, a, b); },
  async name(n, p) { n = Auth.norm(n); const o = Net.cfg, was = U; if (o) { if (Auth.has(n)) throw 'Tên này đã có trên máy.'; let s; try { s = await Net.acc({ do: 'rename', u: U, p, n }); } catch (e) { throw e.net ? 'Cần có mạng để đổi tên.' : String(e); } await putLocal(U, p); await Auth.rename(U, n, p); KV.del('sb.' + was); Net.keep(n, s, { rev: o.rev, at: o.at, base: o.base, sum: o.sum }); } else await Auth.rename(U, n, p); },
  async del(p) { if (Net.cfg) try { await Net.acc({ do: 'delete', u: U, p }); } catch (e) { throw e.net ? 'Cần có mạng để xóa tài khoản.' : String(e); } else await Auth.check(U, p, 'hash'); Net.cut(); KV.del('sb.' + U); Auth.remove(U); },
  out() { Net.push(true); Net.cut(); const c = Net.cfg; if (c) KV.set('sb.' + U, { ...c, a: '', r: '', x: 0, out: 1 }); }
};
/** Bật tự lưu cho tài khoản đang có trên máy */
function linkSheet() {
  sheet(`<h2>Bật tự lưu trực tuyến</h2><p>Tiến độ sẽ tự lưu lên mạng và hiện ngay trên các máy khác của bạn. Nhập mật khẩu của <b>${esc(U)}</b> một lần để bật.</p><form class="stack"><input name="username" autocomplete="username" value="${esc(U)}" hidden><label>Mật khẩu<input name="p" type="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="btn">Bật tự lưu</button><button type="button" class="btn txt" data-n>Để sau</button></form>`, (v, c) => {
    $('[data-n]', v).onclick = c; $('form', v).onsubmit = async e => { e.preventDefault(); const p = e.target.p.value, er = $('.err', v), b = $('.btn', v); er.textContent = ''; b.disabled = true; try { const o = Net.cfg; if (!o) await Auth.check(U, p, 'hash'); const code = await Net.link(U, p); await putLocal(U, p, code); if (o) Net.set({ rev: o.rev, base: o.base, sum: o.sum }); c(); sfx('chest'); const go = () => { Net.start(); if (playing) playing.leave(); else render(); toast('Đã bật tự lưu trực tuyến.'); }; code ? codeSheet(code, go) : go(); } catch (x) { b.disabled = false; er.textContent = x && x.net ? await whyNet(x) : String(x); } };
  });
}
const netState = () => { const c = Net.cfg; return !c ? 'Chưa bật' : c.out ? 'Cần đăng nhập lại' : Net.msg || (c.at ? 'Đã lưu ' + ago(c.at) : 'Đang bật'); };
