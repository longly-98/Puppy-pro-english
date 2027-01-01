/* Lưu trữ, tài khoản, chấm câu, giọng nói. Không phụ thuộc thư viện ngoài. */
'use strict';
/* ---------- Kho lưu (localStorage, có dự phòng trong bộ nhớ) ---------- */
const mem = {};
const KV = {
  get(k, d) { let v; try { v = localStorage.getItem('pp.' + k); } catch (e) { v = mem[k]; } if (v == null) return d; try { return JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { const s = JSON.stringify(v); try { localStorage.setItem('pp.' + k, s); } catch (e) { mem[k] = s; } },
  del(k) { delete mem[k]; try { localStorage.removeItem('pp.' + k); } catch (e) {} }
};
/* ---------- Tài khoản trên máy: mật khẩu chỉ lưu dạng băm PBKDF2 ---------- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function pbk(pw, salt) {
  if (!crypto.subtle) return pbkJS(pw, salt); // WebView không coi địa chỉ nội bộ là an toàn
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(salt), iterations: 150000 }, k, 256));
}
/** SHA-256 thuần JS, dùng cho PBKDF2 dự phòng và kiểm tệp cập nhật */
const SHA = (() => {
  const K = new Uint32Array(64), H0 = new Uint32Array(8), fr = x => (x - Math.floor(x)) * 4294967296 >>> 0;
  for (let n = 2, c = 0; c < 64; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) { if (c < 8) H0[c] = fr(Math.sqrt(n)); K[c++] = fr(Math.cbrt(n)); } }
  const W = new Int32Array(64), comp = (h, m) => {
    for (let i = 0; i < 16; i++) W[i] = m[i];
    for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = W[i - 16] + W[i - 7] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10) | 0; }
    let [a, b, c, d, e, f, g, i7] = h;
    for (let i = 0; i < 64; i++) { const t = i7 + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[i] + W[i] | 0, u = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0; i7 = g; g = f; f = e; e = d + t | 0; d = c; c = b; b = a; a = t + u | 0; }
    return Int32Array.of(h[0] + a, h[1] + b, h[2] + c, h[3] + d, h[4] + e, h[5] + f, h[6] + g, h[7] + i7);
  };
  const enc = new TextEncoder(), hash = (h, bytes, pre) => { const n = bytes.length, L = Math.ceil((n + 9) / 64) * 64, b = new Uint8Array(L), v = new DataView(b.buffer); b.set(bytes); b[n] = 128; v.setUint32(L - 4, (n + pre) * 8); for (let o = 0; o < L; o += 64) h = comp(h, Array.from({ length: 16 }, (_, i) => v.getInt32(o + i * 4))); return h; };
  const by = h => { const b = new Uint8Array(32), v = new DataView(b.buffer); h.forEach((x, i) => v.setInt32(i * 4, x)); return b; };
  const I = Int32Array.from(H0); return { comp, hash, by, I, enc, sum: t => hex(by(hash(I, enc.encode(t), 0)).buffer) };
})();
/** PBKDF2-SHA256, cho kết quả giống hệt crypto.subtle (kiểm trong scripts/test.js). */
function pbkJS(pw, salt, iter = 150000) {
  const { comp, hash, by, I, enc } = SHA;
  let key = enc.encode(pw.normalize('NFC')); if (key.length > 64) key = by(hash(I, key, 0));
  const pad = x => { const b = new Uint8Array(64).fill(x); key.forEach((k, i) => b[i] ^= k); const v = new DataView(b.buffer); return comp(I, Array.from({ length: 16 }, (_, i) => v.getInt32(i * 4))); };
  const hi = pad(0x36), ho = pad(0x5c), s = enc.encode(salt), s1 = new Uint8Array(s.length + 4); s1.set(s); s1[s1.length - 1] = 1;
  const tail = h => [...h, 0x80000000 | 0, 0, 0, 0, 0, 0, 0, 96 * 8]; let u = comp(ho, tail(hash(hi, s1, 64))); const out = Int32Array.from(u);
  for (let i = 1; i < iter; i++) { u = comp(ho, tail(comp(hi, tail(u)))); for (let j = 0; j < 8; j++) out[j] ^= u[j]; }
  return hex(by(out).buffer);
}
const Auth = {
  users: () => KV.get('users', {}),
  has(u) { return Object.prototype.hasOwnProperty.call(Auth.users(), u); },
  norm: u => u.trim().toLowerCase(),
  async register(u, p) {
    u = Auth.norm(u);
    if (!/^[a-z0-9][a-z0-9_.]{2,19}$/.test(u)) throw 'Tên đăng nhập dài 3–20 ký tự, bắt đầu bằng chữ không dấu hoặc số, có thể dùng dấu chấm và gạch dưới.';
    if (p.length < 6) throw 'Mật khẩu cần ít nhất 6 ký tự.';
    if (Auth.has(u)) throw 'Tên này đã có trên máy. Hãy đăng nhập hoặc chọn tên khác.';
    const salt = rnd(16), code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e8).padStart(8, '0');
    const rec = { salt, hash: await pbk(p, salt), rh: await pbk(code, salt), at: Date.now() };
    const all = Auth.users(); all[u] = rec; KV.set('users', all); KV.set('me', u); return { u, code };
  },
  async check(u, secret, field) {
    u = Auth.norm(u); if (!Auth.has(u)) throw 'Chưa có tài khoản này trên máy.';
    const all = Auth.users(), r = all[u];
    if ((r.lock || 0) > Date.now()) throw 'Sai nhiều lần quá. Thử lại sau ' + Math.ceil((r.lock - Date.now()) / 1000) + ' giây.';
    const ok = await pbk(secret, r.salt) === r[field];
    r.bad = ok ? 0 : (r.bad || 0) + 1; if (r.bad >= 5) { r.lock = Date.now() + 30000; r.bad = 0; }
    KV.set('users', all);
    if (!ok) throw field === 'hash' ? 'Mật khẩu chưa đúng.' : 'Mã khôi phục chưa đúng.';
    return u;
  },
  async login(u, p) { u = await Auth.check(u, p, 'hash'); KV.set('me', u); return u; },
  async reset(u, code, p) {
    if (p.length < 6) throw 'Mật khẩu mới cần ít nhất 6 ký tự.';
    u = await Auth.check(u, code.replace(/\D/g, ''), 'rh'); const all = Auth.users(); all[u].hash = await pbk(p, all[u].salt); KV.set('users', all); KV.set('me', u); return u;
  },
  remove(u) { const all = Auth.users(); delete all[u]; KV.set('users', all); KV.del('d.' + u); KV.del('me'); }
};
/* ---------- Tiến độ ---------- */
const day = (t = new Date()) => Math.floor((t.getTime() - t.getTimezoneOffset() * 60000) / 864e5);
const BOX = [1, 2, 4, 8, 16, 35, 70]; // số ngày chờ ở mỗi hộp ôn tập
const fresh = () => ({ v: 1, lv: '', tr: 'gt', goal: 60, xp: 0, bone: 0, st: 0, best: 0, last: 0, hist: {}, q: {}, done: {}, srs: {}, ps: {}, miss: [], seen: [], own: [], wear: '', n: { npc: 0, spoke: 0, games: 0, boss: 0 }, bd: [], rate: 1, mic: 1, bk: 0, theme: 'auto', hi: {}, spent: 0, set: { mus: .35, sfx: .7, voi: 1, vib: 1, lm: 0, ad: 1, sau: 1, svi: 1, track: 'rand', trackH: 'rand', va: '', vf: '', vm: '' }, pet: null, frz: 0, ck: null, mo: 0, unl: {}, ex: [], dk: {}, sg: null, sp: null, pl: null });
let U = null, P = null;
const save = () => { if (U) KV.set('d.' + U, P); };
/** Nghỉ 1–2 ngày thì chuỗi vẫn giữ. Nghỉ lâu hơn: khiên giữ hộ, hết khiên thì chuỗi giảm một nửa chứ không về 0 */
function rest() { const d = day(), gap = P.last ? d - P.last : 0; if (gap <= 1 || !P.st) return; if (gap > 3) { if (blessN('shield') && P.frz <= d - Math.max(2, 8 - blessN('shield'))) P.frz = d; else if (P.pet.frz > 0) P.pet.frz--; else P.st = Math.floor(P.st / 2); } P.last = d - 1; }
function open_(u) { U = u; P = Object.assign(fresh(), KV.get('d.' + u, {})); P.set = { ...fresh().set, ...P.set }; P.pet = cleanPet(P.pet, P); const d = day();
  if (P.goal === 40 || P.goal === 80) P.goal = 60; rest(); for (const k in P.hist) if (k < d - 60) delete P.hist[k]; save(); }
const today = () => P.hist[day()] || 0;
const quest = k => { const d = day(); if (P.q.d !== d) P.q = { d, rev: 0, npc: 0, fed: 0, paid: {} }; return k ? P.q[k] : P.q; };
/** Cộng XP, cập nhật chuỗi ngày. Trả về các phần thưởng mới. */
function gain(xp, bone) {
  const d = day(), out = [], before = today();
  P.xp += xp; P.bone += bone; P.hist[d] = before + xp;
  if (xp && P.last !== d) { rest(); P.st = P.last === d - 1 ? P.st + 1 : 1; P.last = d; P.best = Math.max(P.best, P.st); out.push(['🔥', `Chuỗi ${P.st} ngày`]); if (typeof gift === 'function') out.push(['🎁', `Quà mỗi ngày cho cún: ${gift(1)[0]}`]); if (P.st % 7 === 0) { const x = P.st % 30 === 0 ? 300 : 100; P.xp += x; out.push(['🏆', `Học ${P.st} ngày liền: thưởng ${x} XP`]); } else if (P.st % 30 === 0) { P.xp += 300; out.push(['🏆', `Học ${P.st} ngày liền: thưởng 300 XP`]); } }
  const q = quest();
  for (const [k, ok, t] of QUESTS()) if (ok && !q.paid[k]) { q.paid[k] = 1; const n = 10 + blessN('quest'); P.bone += n; out.push(['🦴', `${t}: +${n} xương`]); }
  const s = stats(); for (const b of BADGES) if (!P.bd.includes(b[0]) && b[4](s)) { P.bd.push(b[0]); out.push([b[1], `Huy hiệu mới: ${b[2]}`]); }
  save(); if (typeof Cloud !== 'undefined') Cloud.soon(); return out;
}
const QUESTS = () => [['xp', today() >= P.goal, `Đạt ${P.goal} XP`, Math.min(today(), P.goal), P.goal], ['rev', quest('rev') >= 10, 'Ôn 10 từ', Math.min(quest('rev'), 10), 10], (p => { const n = p ? p.it.filter(x => x[2]).length : 0, m = p ? Math.min(2, p.it.length) : 2; return ['pl', n >= m, `Xong ${m} việc hôm nay`, Math.min(n, m), m]; })(P.pl && P.pl.d === day() ? P.pl : null), ['fed', !!quest('fed'), 'Cho cún ăn', quest('fed') ? 1 : 0, 1]];
const stats = () => { const d = Object.values(P.done); return { steps: d.reduce((a, x) => a + x.filter(Boolean).length, 0), units: d.filter(x => x.filter(Boolean).length === 5).length, best: P.best, words: Object.keys(P.srs).length, npc: P.n.npc, spoke: P.n.spoke, games: P.n.games, boss: P.n.boss || 0, saga: P.sg ? P.sg.e : 0 }; };
/* Lặp lại ngắt quãng: đúng thì lên hộp, sai thì về hộp 0 */
const unit = id => UNITS.find(u => u.id === id);
const word = k => { if (k.startsWith('b:')) return Object.prototype.hasOwnProperty.call(BW, k.slice(2)) ? BW[k.slice(2)] : undefined; const [id, i] = k.split(':'), u = unit(id); return u && u.v[i]; };
const learn = k => { if (!P.srs[k]) P.srs[k] = [0, day() + BOX[0]]; };
const grade = (k, ok) => { const c = P.srs[k] || [0, 0], b = ok ? Math.min(c[0] + 1, BOX.length - 1) : 0; P.srs[k] = [b, day() + BOX[b]]; };
const due = () => Object.keys(P.srs).filter(k => P.srs[k][1] <= day() && word(k)).sort((a, b) => P.srs[a][1] - P.srs[b][1]);
/* ---------- Chuẩn hóa và chấm câu ---------- */
const NUM = {}; 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ').forEach((w, i) => NUM[w] = i);
'thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((w, i) => NUM[w] = 30 + i * 10);
function toks(s) {
  s = ' ' + s.toLowerCase().replace(/[’‘`]/g, "'").replace(/\$(\d[\d,.]*)/g, '$1 dollars').replace(/%/g, ' percent').replace(/(\d),(\d{3})/g, '$1$2').replace(/(\d):(\d)/g, '$1 $2').replace(/-/g, ' ') + ' ';
  s = s.replace(/\blet's\b/g, 'let us').replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not').replace(/\bi'm\b/g, 'i am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/'d\b/g, ' would').replace(/\b(he|she|it|that|what|where|who|there|here|how|everything|name)'s\b/g, '$1 is');
  s = s.replace(/\bgonna\b/g, 'going to').replace(/\bwanna\b/g, 'want to').replace(/\bokay\b/g, 'ok').replace(/\bwi fi\b/g, 'wifi');
  const a = s.replace(/[^a-z0-9' ]/g, ' ').replace(/(^| )'|'( |$)/g, ' ').split(/\s+/).filter(Boolean), out = [];
  for (const w of a) { const n = w in NUM ? NUM[w] : null, p = out[out.length - 1]; if (n != null && n > 0 && n < 10 && /^[2-9]0$/.test(p || '')) out[out.length - 1] = String(+p + n); else out.push(n != null ? String(n) : w); }
  return out;
}
/** So từng từ (LCS). Trả về điểm 0..1 và mảng từ đích đã khớp hay chưa. */
function align(target, said) {
  const a = toks(target), b = toks(said), n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const hit = new Array(n).fill(false), near = []; let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { hit[i] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) { if (/^(s|es|ed|d|t)$/.test(a[i].startsWith(b[j]) ? a[i].slice(b[j].length) : '')) near.push([a[i], b[j]]); i++; } else j++; }
  return { score: n + m ? 2 * L[0][0] / (n + m) : 0, a, hit, near };
}
const same = (x, y) => toks(x).join(' ') === toks(y).join(' ');
/* Bắt các lỗi người Việt hay mắc. Luật đơn giản, chạy offline. */
const START = "(?:^|[.!?,;]\\s+|\\b(?:and|but|because|so|that|if)\\s+)";
const LINT = [
  [/\bI very (\w+)/i, m => `"I very ${m[1]}" → "I really ${m[1]}". Động từ không đi với very.`],
  [/(?:\b(?:am|is|are)|'m|'re|\b(?!let)\w+'s) agree\b/i, () => 'Agree là động từ: nói "I agree", không cần am/is/are.'],
  [new RegExp(START + "(he|she|it) (don't|have|go|like|want|work|live|need|say|think)\\b", 'i'), m => `Chủ ngữ ${m[1]} thì động từ phải chia: "${m[1]} ${({ "don't": "doesn't", have: 'has', go: 'goes' })[m[2].toLowerCase()] || m[2] + 's'}".`],
  [/\b(information|advice|equipment|homework|furniture|luggage|feedback|knowledge)s\b/i, m => `"${m[1]}" không đếm được nên không thêm s.`],
  [/\balthough\b[^.!?]*,?\s+but\b/i, () => 'Đã dùng although thì bỏ but.'],
  [/\bsuggest(?:ed)? (?:you|him|her|them|me|us) to\b/i, () => 'Suggest + V-ing: "I suggest adding...".'],
  [/\b(should|can|could|must|will|would|may) to\b/i, m => `Sau "${m[1]}" không có to.`],
  [/\bdid(?:n't| not) (went|saw|ate|had|did|took|came|bought|got|made|knew|said|told|(?!need|feed|succeed|proceed|exceed)\w{2,}ed)\b/i, m => `Sau didn't dùng động từ nguyên mẫu, không dùng "${m[1]}".`],
  [/\bmore (better|worse|cheaper|bigger|easier|faster|older|colder|hotter|smaller|taller|harder|happier|nicer)\b/i, m => `"${m[1]}" đã là so sánh hơn, bỏ more.`],
  [/\bsince (?:(?:a|two|three|four|five|six|seven|eight|nine|ten|many|\d+) )+(?:years?|months?|weeks?|days?|hours?)\b(?! ago)/i, () => 'Khoảng thời gian dùng for: "for three years". Since đi với mốc bắt đầu.'],
  [/\ba ((?!uni[tvfo]|us[eua]|euro|one|ukul)[aeiou]\w*)/i, m => `Trước nguyên âm dùng an: "an ${m[1]}".`],
  [/\ban ((?!hour|honest|honor|heir|mba|sms|x|html|hr|f|l|m|n|r|s)[bcdghjkpqtvwyz]\w+)/i, m => `Trước phụ âm dùng a: "a ${m[1]}".`],
  [/\benjoy(?:s|ed)? to \w+/i, () => 'Enjoy + V-ing: "I enjoy cooking".'],
  [/\bdiscuss(?:ed)? about\b/i, () => 'Discuss không cần about: "discuss the plan".'],
  [/\bmarried with\b/i, () => 'Kết hôn với: "married to".'],
  [/\blisten(?:s|ed|ing)? (?!to\b|up\b|carefully\b|and\b|more\b|when\b|for\b)(\w+)/i, m => `Listen to + tân ngữ: "listen to ${m[1]}".`],
  [/\bwait(?:s|ed|ing)? (you|me|him|her|them|us)\b/i, m => `Chờ ai: "wait for ${m[1]}".`],
  [/\bexplain (me|you|him|her|us|them)\b/i, m => `"explain it to ${m[1]}".`],
  [/\bpeople is\b/i, () => 'People là số nhiều: "people are".'],
  [/(?:^|\s)i(?=\s|'|$)/, () => 'Đại từ I luôn viết hoa.']
];
function lint(s) {
  s = s.trim().replace(/[’‘]/g, "'"); const out = [];
  for (const [re, f] of LINT) { const m = re.exec(s); if (m) out.push(f(m)); }
  if (/^[a-z]/.test(s)) out.push('Viết hoa chữ đầu câu.');
  if (s && !/[.!?…)"]$/.test(s)) out.push('Kết thúc câu bằng dấu chấm, hỏi hoặc than.');
  return out;
}
/* ---------- Giọng nói: cầu nối native (Android/iOS), dự phòng Web Speech ---------- */
const Nat = {
  post: window.PuppyNative ? o => PuppyNative.call(JSON.stringify(o)) : window.webkit && webkit.messageHandlers && webkit.messageHandlers.puppy ? o => webkit.messageHandlers.puppy.postMessage(o) : null,
  caps: { tts: true, stt: false }, wait: {}, id: 0, on: {}
};
window.__native = m => {
  if (m.ev === 'caps') { Object.assign(Nat.caps, m); return; }
  if (m.ev === 'tts') { const f = Nat.wait[m.id]; delete Nat.wait[m.id]; if (f) f(); return; }
  const f = Nat.on[m.ev]; if (f) f(m);
};
if (Nat.post) Nat.post({ c: 'caps' });
/** Chắc chắn mất mạng. Trong vỏ native, navigator.onLine có thể báo sai (Android thiếu quyền thì luôn là false) nên không tin, cứ thử gửi */
const noNet = () => !Nat.post && navigator.onLine === false;
/* Web app trên iPhone/iPad (không có vỏ native) */
const IOSW = !Nat.post && (/iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
/** LAG: thời gian từ lúc hiện câu đến lúc đọc. late(fn): mọi lời đọc gọi trong fn đều chờ chừng ấy */
const LAG = 750, late = (fn, ms = LAG) => { Voice.lag = ms; try { return fn(); } finally { Voice.lag = 0; } };
const Voice = {
  pick() { const v = (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(x => /^en[-_]US/i.test(x.lang)); return v.find(x => /samantha|ava|google us|aria|jenny/i.test(x.name)) || v[0]; },
  ok() { return Nat.post ? Nat.caps.tts : !!window.speechSynthesis; },
  stop() { Voice.tok++; if (Nat.post) Nat.post({ c: 'stop' }); else if (window.speechSynthesis) speechSynthesis.cancel(); for (const k in Nat.wait) { Nat.wait[k](); delete Nat.wait[k]; } },
  /** Đọc câu tiếng Anh. slow=true đọc chậm. Trả về Promise khi đọc xong. */
  /** Mỗi khi hiện câu mới, lag > 0: chờ người học nhìn thấy câu rồi mới đọc */
  lag: 0, tok: 0,
  say(text, slow, pitch, who) { const k = ++Voice.tok, ms = T_(Voice.lag); if (ms) { Voice.stop(); Voice.tok = k; return new Promise(r => setTimeout(r, ms)).then(() => k === Voice.tok ? Voice.say1(text, slow, pitch, who) : undefined); } return Voice.say1(text, slow, pitch, who); },
  say1(text, slow, pitch, who) { try { return Voice.say_(text, slow, pitch, who); } catch (e) { console.error(e); delete document.documentElement.dataset.v; return Promise.resolve(); } },
  say_(text, slow, pitch = 1, who) {
    let cv = { id: '', pitch: 1 }; try { if (Voice.cast) cv = Voice.cast(who); } catch (e) { console.error(e); } const vol = P && P.set ? P.set.voi : 1; pitch = Math.max(.5, Math.min(1.9, pitch * cv.pitch));
    Voice.stop(); const rate = (P ? P.rate : 1) * (slow ? 0.6 : 0.95) * (cv.rate || 1);
    text = text.replace(/___/g, ' ');
    document.documentElement.dataset.v = 1; if (typeof Snd !== 'undefined') Snd.vol(); // đang đọc: nút loa nhấp nháy, nhạc im hẳn
    return new Promise(res => {
      const id = ++Nat.id, t = setTimeout(done, 2500 + text.length * 160 / rate); function done() { clearTimeout(t); delete Nat.wait[id]; Voice.ended = Date.now(); if (id === Nat.id) { delete document.documentElement.dataset.v; setTimeout(() => { if (!document.documentElement.dataset.v && typeof Snd !== 'undefined') Snd.vol(); }, 600); } res(); }
      Nat.wait[id] = done;
      if (Nat.post) return Nat.post({ c: 'say', text, rate, pitch, id, voice: cv.id, vol });
      if (!window.speechSynthesis) return done();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; const v = (cv.id && speechSynthesis.getVoices().find(x => x.voiceURI === cv.id)) || Voice.pick(); if (v) u.voice = v; u.volume = vol; u.rate = rate; u.pitch = pitch; u.onend = u.onerror = done; speechSynthesis.speak(u);
    });
  },
  canHear: () => Nat.post ? Nat.caps.stt : !!SR && !window.PP_NOSTT,
  cur: null,
  /** Nghe người học nói. Trả về mảng các phương án nhận dạng.
      Safari trên iOS 27 hay "điếc" sau lượt đầu (WebKit bug 321436). Cách chạy được: đọc một câu ngay trước mỗi lượt,
      mở micro liền sau khi đọc xong, và không bao giờ cắt ngang một lượt đang nghe. */
  live: null, ended: 0, deny: 0,
  /** Tắt nhạc và hiệu ứng trong lúc nghe */
  async hear(onPart, prompt) { if (typeof hush === 'undefined') return Voice.hear_(onPart, prompt); if (IOSW) Snd.quiet = true; hush(true); try { return await Voice.hear_(onPart, prompt); } finally { hush(false); } },
  async hear_(onPart, prompt) {
    if (Nat.post) {
      Voice.stop();
      return new Promise((res, rej) => {
        const t = setTimeout(() => fin(rej, 'timeout'), 30000);
        const fin = (f, x) => { clearTimeout(t); Nat.on = {}; Voice.cur = null; f(x); };
        Nat.on = { part: m => onPart && onPart(m.text), stt: m => fin(res, m.alts), err: m => fin(rej, m.code) };
        Voice.cur = { stop: () => Nat.post({ c: 'unhear' }), drop: () => { Nat.post({ c: 'unhear' }); fin(rej, 'cancel'); } }; Nat.post({ c: 'hear' });
      });
    }
    if (IOSW) {
      if (Voice.live) await Promise.race([Voice.live, new Promise(k => setTimeout(k, 3000))]);
      if (!Voice.deny && Date.now() - Voice.ended > 700) await Voice.say(prompt || 'Your turn.');
    } else Voice.stop();
    return new Promise((res, rej) => {
      const r = new SR(); r.lang = 'en-US'; r.maxAlternatives = 5; r.interimResults = true; r.continuous = false; let got = null, part = '', over = false, free; Voice.live = new Promise(k => { free = k; });
      const w8 = setTimeout(() => { if (!IOSW) try { r.abort(); } catch (e) {} fin(rej, 'hung'); }, 12000);
      const fin = (f, x) => { if (over) return; over = true; clearTimeout(w8); if (Voice.cur === me) Voice.cur = null; f(x); };
      const me = { stop() { if (IOSW) fin(part ? res : rej, part ? [part] : 'cancel'); else r.stop(); }, drop() { if (!IOSW) try { r.abort(); } catch (e) {} fin(rej, 'cancel'); } };
      r.onresult = e => { const x = e.results[e.results.length - 1]; if (x.isFinal) got = [...x].map(a => a.transcript); else { part = x[0].transcript; if (onPart && !over) onPart(part); } if (got && IOSW) fin(res, got); };
      r.onerror = e => { if (/not-allowed/.test(e.error)) Voice.deny++; fin(rej, e.error); };
      r.onend = () => { Voice.live = null; free(); fin(got || part ? res : rej, got || (part ? [part] : 'no-speech')); };
      Voice.cur = me; try { r.start(); } catch (e) { Voice.live = null; free(); fin(rej, String(e)); }
    });
  },
  /** Ghi âm để tự nghe lại khi máy không có nhận dạng giọng nói. */
  async record() {
    Voice.stop(); const s = await navigator.mediaDevices.getUserMedia({ audio: true }), r = new MediaRecorder(s), parts = [];
    r.ondataavailable = e => parts.push(e.data);
    const end = new Promise(k => r.onstop = () => { s.getTracks().forEach(t => t.stop()); k(URL.createObjectURL(new Blob(parts, { type: r.mimeType }))); });
    r.start(); const t = setTimeout(() => r.state !== 'inactive' && r.stop(), 12000);
    return { stop() { clearTimeout(t); if (r.state !== 'inactive') r.stop(); return end; }, end };
  }
};
if (window.speechSynthesis) speechSynthesis.getVoices();
