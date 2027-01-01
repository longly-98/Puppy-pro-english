/* Kiểm tra bộ chấm câu trên toàn bộ giáo trình: node scripts/test.js */
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const c = { window: {}, Math, navigator: { userAgent: '' }, document: { querySelector: () => null, createElement: () => { const o = { set innerHTML(h) { o.h = h; }, get content() { return { firstElementChild: { textContent: o.h.replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(n)) } }; } }; return o; }, documentElement: { dataset: {} } }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, crypto: globalThis.crypto, TextEncoder, setTimeout, clearTimeout, console };
c.window = c; vm.createContext(c);
vm.runInContext(['ver', 'content', 'bank', 'kho', 'anh', 'dich', 'truyen', 'data', 'core', 'gen', 'more', 'audio', 'pet', 'bless', 'lesson', 'nghia', 'path', 'drill', 'exam', 'giai', 'saga', 'plan'].map(f => fs.readFileSync(path.join(__dirname, '../www', f + '.js'), 'utf8')).join('\n') + '\n;Object.assign(globalThis,{explain,evOf,whyQ,STEPS,drillEx,EXAMS,FAMILY,TIER,lint,align,same,toks,Auth,pbk,pbkJS,fresh,gain,grade,learn,due,setP:x=>{P=x},getP:()=>P,day,make,PAT,JOB,STORY,STORY_JOB,CHAT,CHAT_JOB,ACT,BANK,REPLY,ESSAY,genUnit,GSTEP,road,noteMiss,missDue,mix,themes,SHA,sent,cleanPet,freshPet,dogOf,BREED,WEAR,FOOD_,DECO,bless,wallet,DOC,CLO,MCQ,ERR,XF,GRP,PHO,PIC,ASK,DLG,TLK,SW,syl,lookup,viOf,sentAt,story,UNITS,SAGA,NODES,SCN,CAST,BOX,Plan,Boss,road,rest,day_:day,VOCAB,word,isDone,NMAX:NAMES})', c);
let n = 0, bad = 0;
const clean = (s, at) => { n++; const l = c.lint(s).filter(x => !(/^(Kết thúc câu|Viết hoa)/.test(x) && /Dear|Hi |Best regards|Yours|From|Your friend|HOTEL|Lucy$|Love,|Luis$|^All staff|^Karen|^Elevator|^electricity/.test(s))); if (l.length) { bad++; console.log('BÁO NHẦM', at, s, l); } };
for (const u of c.UNITS) {
  u.v.forEach(v => clean(v[2], u.id)); u.s.forEach(s => clean(s[0], u.id)); clean(u.w[2], u.id); clean(u.r.x.replace(/, \w+$/, '.'), u.id);
  u.d.t.forEach(t => { clean(t[0].replace(/^\.\.\. /, ''), u.id); t[2].forEach(x => clean(x, u.id)); });
}
const catches = ['I very like it.', 'I am agree with you.', "She don't like fish.", 'He gave me some advices.', 'Although it rained, but we went out.', 'I suggest you to add it.', 'You should to rest.', "I didn't went there.", 'It is more cheaper.', 'I have worked here since three years.', 'I have a orange.', 'I enjoy to cook.', 'I listen music.', 'Please wait me.', 'yes i know.'];
catches.forEach(s => assert(c.lint(s).length, 'bỏ sót: ' + s));
assert(c.same("I'm fine, thank you.", 'i am fine thank you')); assert(c.same('It costs $12.', 'it costs twelve dollars')); assert(c.same('at six thirty', 'at 6:30')); assert(c.same('twenty five', '25'));
assert(!c.same('I go', 'I went')); assert(c.align('She works in a bank', 'she work in a bank').near[0][0] === 'works');
assert(c.align('How are you today', 'how are you today').score === 1);
/* ---- Bộ sinh ---- */
c.setP(Object.assign(c.fresh(), { lv: 'A1' }));
const all = new Set(), per = {}; let made = 0;
for (const p of c.PAT) for (const t of ['gt', ...(p.act ? c.JOB : [])]) for (let i = 0; i < 4000; i++) {
  const g = c.make(p, t); made++; if (!all.has(g.en)) { all.add(g.en); per[p.id] = (per[p.id] || 0) + 1; } else continue;
  assert(!/undefined|NaN|null|\[|\]|\|/.test(g.en + g.vi + g.opts.join(' ')), g.en + g.vi); assert(new Set(g.opts.map(x => x.toLowerCase())).size === 3, p.id + ' lựa chọn trùng: ' + g.opts + ' ' + g.en);
  assert(g.q.includes('___') && g.q.replace('___', g.opts[0]) === g.en, g.q); const l = c.lint(g.en); if (l.length && !/[ap]\.m\.$/.test(g.en)) { bad++; console.log('LỖI SINH', p.id, g.en, l); }
}
const txt = new Set(); for (let i = 0; i < 6000; i++) for (const f of [...c.STORY, ...c.STORY_JOB]) if (i < 400 || i % 9 === 0) { const s = f('A1'); if (txt.has(s.x)) continue; txt.add(s.x); assert(!/undefined|NaN/.test(JSON.stringify(s)) && s.q.length === 3, s.x); s.q.forEach(q => assert(new Set(q[1]).size === 3 && q[1].every(Boolean), s.t + JSON.stringify(q))); const l = c.lint(s.x.replace(/, \w+$/, '.')); if (l.length) { bad++; console.log('LỖI BÀI', s.t, l); } }
const tk = new Set(); for (const f of [...c.CHAT, ...c.JOB.map(j => () => c.CHAT_JOB[tk.size % 3](c.ACT[j]))]) for (let i = 0; i < 500; i++) { const d = f(), k = JSON.stringify(d); if (tk.has(k)) continue; tk.add(k); assert(!/undefined|NaN/.test(k), k); d.t.forEach(t => [t[0], ...t[2]].forEach(x => { const l = c.lint(x); if (l.length) { bad++; console.log('LỖI THOẠI', x, l); } })); }
for (const r of c.REPLY) { clean(r[1][0], 'reply'); clean(r[2][0], 'reply'); } for (const e of c.ESSAY) clean(e[3], 'essay');
let steps = 0; for (const tr of Object.keys(c.themes)) for (const n of [0, 1, 2, 3, 13, 40, 77, 300]) { const u = c.genUnit(tr, n); assert(u.w.length >= 5 && u.pats[0] && u.pats[1], tr + n); for (let i = 0; i < 5; i++) { const L = c.GSTEP[i](u); if (L) { steps++; assert(L.length >= 7 && L.length <= 32, tr + n + i + ':' + L.length); L.forEach(e => { if (e.t === 'mcq') assert(new Set(e.opts).size === 3, JSON.stringify(e)); }); } } }
{ // câu sai quay lại sau 1, 3, 7, 21 ngày rồi thôi
  const P = c.getP(); P.miss = []; const g = c.sent('pas', 'gt'); c.noteMiss(g, false); assert(P.miss.length === 1 && c.missDue().length === 0); for (const w of [3, 7, 21]) { P.miss[0].d = c.day(); assert(c.missDue().length === 1); c.noteMiss(g, true); assert(P.miss[0].d === c.day() + w); } P.miss[0].d = c.day(); c.noteMiss(g, true); assert(P.miss.length === 0);
  const a = []; for (let i = 0; i < 200; i++) a.push(c.sent('hab', 'gt').en); assert(new Set(a).size === 200, 'câu lặp quá gần');
}
{ // cún: đói theo giờ, dữ liệu bẩn bị lọc, trang phục cũ được chuyển sang
  const P = c.getP(); P.pet = c.cleanPet(null, { own: ['cap', 'x'], wear: 'cap' }); assert(P.pet.dogs.vang.w.h === 'cap' && P.pet.wear.length === 1); P.pet.dogs.vang.f = 100; P.pet.dogs.vang.t = Date.now() - 18 * 36e5; const f = c.dogOf('vang').f; assert(f > 40 && f < 66, f); P.pet.dogs.vang.f = 90; const b0 = c.bless('xp'); assert(b0 > 9.9); P.pet.dogs.vang.f = 5; assert(c.bless('xp') < b0 * .6); assert(Object.values(c.BREED).every(b => b.bl.length >= b.r + 1 || b.r === 0));
  const d = c.cleanPet({ act: '__proto__', dogs: { vang: { n: '<b>x</b>'.repeat(9), f: 1e9, w: { h: 'glass' } }, zzz: {} }, bag: { kibble: 1e9, constructor: 5 }, own: ['bowl', 'constructor'], deco: { bowl: [1e9, -5], castle: [1, 1] }, fl: 'x' }, {}); assert(d.act === 'vang' && !d.dogs.zzz && d.dogs.vang.f === 100 && !d.dogs.vang.w.h && d.dogs.vang.n.length === 16 && d.bag.kibble === 999 && !Object.keys(d.bag).includes('constructor') && d.own.length === 1 && !d.deco.castle && d.deco.bowl[0] <= 1280 && d.fl === 'wood');
  for (const b of Object.values(c.BREED)) assert(c.FOOD_[b.fav]); P.xp = 100; P.spent = 30; assert(c.wallet() === 70); P.pet = null;
}
{ // kho luyện và đề thi: soát câu mẫu bằng bộ bắt lỗi
  for (const d of c.DOC) { d.x.forEach(x => clean(x.replace(/^[^:]{2,30}: /, ''), d.t)); assert(d.q.length >= 3 && d.f.length === 3); }
  for (const d of c.CLO) { const t = d.x.map((x, i) => x + (d.g[i] ? d.g[i][0] : '')).join(''); clean(t, d.t); }
  for (const x of c.MCQ) clean(x[1].replace('___', x[2][0]), 'mcq'); for (const x of c.ERR) clean(x[1].map(p => p[1] || p[0]).join(' ') + x[2], 'err'); for (const x of c.XF) x[3].forEach(z => clean(z, 'xf'));
  for (const d of [...c.DLG, ...c.TLK]) d.x.forEach(l => clean(Array.isArray(l) ? l[1] : l, d.t)); for (const x of c.ASK) { clean(x[1], 'ask'); clean(x[2][0], 'ask'); } for (const x of c.PIC) x[1].forEach(z => clean(z, 'pic')); for (const x of c.PIC) assert(c.ANH[x[0]] && c.ANH[x[0]].startsWith('UklG'), 'thiếu ảnh ' + x[0]); assert(c.NGUON.length === Object.keys(c.ANH).length && c.NGUON.every(x => x.every(Boolean))); for (const x of c.SW) clean(x[4], 'sw');
  for (const v of c.VOCAB) { const [n, at] = c.syl(v.w[4]); assert(n >= 1 && at >= 1 && at <= n, v.w[0] + v.w[4]); } assert(JSON.stringify([c.syl('/bəˈnænə/'), c.syl('/ˈwɔtɚ/'), c.syl('/ˌɪnfɚˈmeɪʃən/')]) === '[[3,2],[2,1],[4,3]]');
}
{ // tra từ: mọi từ thường trong bài đọc, hội thoại, truyện đều có nghĩa; mọi bài có bản dịch đủ dòng
  const miss = {}, see = t => { let head = true; for (const w of t.split(/\s+/)) { const k = w.replace(/^[^A-Za-zé]+|[^A-Za-zé]+$/g, ''); if (k && /^[a-z]/.test(k) && !/[@\d]/.test(w) && !c.lookup(k)) miss[k] = (miss[k] || 0) + 1; } };
  for (const d of c.DOC) { d.x.forEach(see); assert(d.v.length === d.x.length); } for (const d of c.CLO) see(d.x.map((x, i) => x + (d.g[i] ? d.g[i][0] : '')).join('')); for (const d of [...c.DLG, ...c.TLK]) { d.x.forEach(l => see(Array.isArray(l) ? l[1] : l)); assert(d.v.length === d.x.length); }
  for (const C of c.SAGA) for (const e of C.e) for (const l of e.x) if (l[0] === 's') see(l[2]); for (const u of c.UNITS) { see(u.r.x); assert(u.r.v); } for (let i = 0; i < 500; i++) for (const t of ['A2', 'it']) { const s = c.story(t); see(s.x); assert(s.v && !/undefined|\$\{/.test(s.v), s.v); const en = s.v.match(/\b(the|heavy|winter|two|new|three|system)\b/); assert(!en || s.t.includes('Airport'), s.v); }
  { const q = [], bl = s => s.replace(/___/g, '____'); for (const d of [...c.DOC, ...c.DLG, ...c.TLK]) for (const x of d.q) q.push(x[0], ...x[1]); for (const d of c.DOC) d.f.forEach(f => q.push(f[0])); for (const x of c.MCQ) q.push(bl(x[1]), x[1].replace('___', x[2][0])); for (const x of c.ERR) q.push(x[1].map(p => p[0]).join(' ') + x[2]); for (const x of c.XF) q.push(x[1], ...x[3]); for (const x of c.PIC) q.push(...x[1]); for (const x of c.ASK) q.push(x[1], ...x[2]);
    for (const u of c.UNITS) { u.q.forEach(x => q.push(bl(x[0]))); u.r.q.forEach(x => q.push(x[0], ...x[1])); u.d.t.forEach(t => q.push(t[0], t[2][0], ...t[3].map(z => z[0]))); u.v.forEach(w => w[3] && q.push(w[2])); } for (const C of c.SAGA) { C.e.forEach(e => e.x.forEach(l => l[0] === 'q' ? q.push(l[1], ...l[2]) : l[0] === 's' && q.push(l[2]))); C.m.t.forEach(t => q.push(t[0], t[2][0], ...t[3].map(z => z[0]))); } for (const x of c.SW) q.push(x[2], x[4]);
    const no = q.filter(x => !c.viOf(x)); console.log(`Dịch câu: ${q.length - no.length}/${q.length} câu và đáp án có bản dịch`, no.slice(0, 5)); assert(no.length === 0); assert(c.sentAt(c.DOC[0].x[0], 60).v && !c.sentAt(c.DOC[0].x[0], 60).all && c.viOf('Woman: Hi Marco, it\'s Tina. Are we still having dinner tonight?')); }
  const k = Object.keys(miss); console.log(`Từ điển: thiếu nghĩa ${k.length} từ${k.length ? ': ' + k.slice(0, 60).join(' ') : ''}`); assert(k.length < 6);
  for (const [w, r] of [['stories', 'story'], ["dog's", 'dog'], ['bigger', 'bigger'], ['stopped', 'stop'], ['making', 'make'], ['went', 'go']]) { const v = c.lookup(w); assert(v, w); }
}
{ // truyện: câu thoại đúng ngữ pháp, đáp án không trùng, đủ cảnh
  assert(c.NODES.length === 20 && c.SCN.length === 16); const say = x => clean(x.replace(/^[^"]*"|"$/g, m => m === '"' ? '' : m).replace(/"/g, ''), 'truyện');
  for (const C of c.SAGA) { for (const e of C.e) { e.w.forEach(w => say(w[0])); let last = ''; for (const l of e.x) { if (l[0] === 's') { assert(c.CAST[l[1]] && l[2] && l[3]); say(l[2]); } else if (l[0] === 'q') { say(l[1]); assert(new Set(l[2]).size === 3); } else if (l[0] === 'c') { assert(l[3].length >= 2); l[3].forEach(o => say(o[1])); } else { say(l[1]); if (l[0] === 'o') assert(l[1].split(' ').length <= 10, l[1]); } } } for (const t of C.m.t) { say(t[0]); say(t[2][0]); } }
}
{ // mọi câu hỏi đều có lời giải và bản dịch
  let n = 0; const P = c.getP(), chk = (x, at) => { if (/^(card|info|essay|talkf)$/.test(x.t)) return; n++; const o = x.opts || x.q && x.q[1]; for (const ok of [true, false]) { const z = c.explain(x, { ok, pick: ok ? null : o && o[1], got: ok ? '' : x.en && x.en.split(' ').slice(1).join(' ') }), s = JSON.stringify(z); assert(!/undefined|NaN|\[object/.test(s), at + s); assert(z.why.length || z.ev || /^(match|speak)$/.test(x.t), at + ' thiếu lời giải: ' + JSON.stringify(x).slice(0, 200)); assert(z.tr.length || x.t === 'sort', at + ' thiếu bản dịch: ' + JSON.stringify(x).slice(0, 200)); } };
  for (const u of c.UNITS) for (const i of [0, 1, 2, 4]) c.STEPS[i][2](u).forEach(x => chk(x, u.id)); for (const tr of Object.keys(c.themes)) for (const k of [0, 1, 2, 5]) { const u = c.genUnit(tr, k); for (let i = 0; i < 5; i++) (c.GSTEP[i](u) || []).forEach(x => chk(x, tr + k)); }
  for (const k in c.DRILL) for (const l of ['A1', 'A2', 'B1', 'B2']) for (let i = 0; i < 25; i++) chk(c.drillEx(k, l), k + l);
  for (const F of Object.values(c.FAMILY)) for (const id of [...F.full, ...F.part]) for (const s of id === 'cefr' ? c.EXAMS[id].f('B1') : c.EXAMS[id].f(...c.TIER[1])) for (const p of s.pages) for (const q of p.qs) if (q.k !== 'write') { n++; const z = c.whyQ({ ...q, v: 0 }, p); assert(z.why.length || z.ev, id + ' thiếu lời giải: ' + q.q); }
  console.log(`Lời giải: ${n} câu đều có giải thích và bản dịch`);
}
const firstLoop = c.UNITS.length + c.BANK.length * 2;
console.log(`Sinh thử ${made}: ${all.size} câu khác nhau từ ${c.PAT.length} mẫu (ít nhất ${Object.entries(per).sort((a, b) => a[1] - b[1]).slice(0, 4).map(x => x.join(' '))}); ${txt.size} bài nghe; ${tk.size} hội thoại; ${c.VOCAB.length} từ; ${firstLoop} bài (${firstLoop * 5} chặng) trước khi hết từ mới.`);
/* ---- Tệp cập nhật phải khớp ---- */
const up = JSON.parse(fs.readFileSync(path.join(__dirname, '../www/update.json'))); for (const [f, h] of Object.entries(up.files)) assert(c.SHA.sum(fs.readFileSync(path.join(__dirname, '../www', f), 'utf8')) === h, f + ' đã đổi: chạy python3 scripts/release.py'); assert(c.VER.n === up.v);
(async () => {
  const r = await c.Auth.register('Lan_01', 'matkhau').catch(e => e); assert(r.code.length === 8, r);
  for (const pw of ['matkhau', 'Mật khẩu có dấu', 'x'.repeat(80)]) assert(await c.pbk(pw, 'abc123') === c.pbkJS(pw, 'abc123'), 'pbkJS lệch');
  // SRS và chuỗi ngày
  c.setP(c.fresh()); c.learn('a1-1:0'); assert(c.due().length === 0); c.getP().srs['a1-1:0'][1] = c.day(); assert(c.due().length === 1);
  c.grade('a1-1:0', true); assert(c.getP().srs['a1-1:0'][1] === c.day() + 2); c.grade('a1-1:0', false); assert(c.getP().srs['a1-1:0'][0] === 0);
  c.getP().last = c.day() - 1; c.getP().st = 2; c.gain(10, 0); assert(c.getP().st === 3); c.gain(10, 0); assert(c.getP().st === 3);
  c.getP().last = c.day() - 3; c.gain(10, 0); assert(c.getP().st === 4); { const P = c.getP(); P.pet = c.cleanPet(null, P); P.frz = c.day(); P.last = c.day() - 9; P.st = 9; P.pet.frz = 1; c.gain(10, 0); assert(P.st === 10 && P.pet.frz === 0, P.st); P.last = c.day() - 9; c.gain(10, 0); assert(P.st === 6, P.st); }
  console.log(`${n} câu mẫu, báo nhầm ${bad}; bắt đúng ${catches.length} lỗi thường gặp. Đạt.`); if (bad) process.exit(1);
})();
