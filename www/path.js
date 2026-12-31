/* Lộ trình nối dài: sau các bài soạn sẵn là chuỗi bài tự ghép, không có điểm cuối.
   Vòng 1 mỗi chủ đề dạy 10 từ, vòng 2 dạy 10 từ còn lại, từ vòng 3 trở đi ôn lại bằng câu mới. */
'use strict';
const BW = {}; BANK.forEach(b => b.w.forEach(w => { BW[w[0]] = w; }));
const WAIT = [1, 3, 7, 21]; // ngày chờ để gặp lại câu từng sai
const trOf = () => P.tr === 'gt' ? (P.flt || P.lv) : P.tr;
const themes = {}; BANK.forEach(b => (themes[b.tr] = themes[b.tr] || []).push(b));
const patsOf = tr => JOB.includes(tr) ? PAT.filter(p => p.act && LV.indexOf(p.lv) <= Math.max(1, LV.indexOf(P.lv))) : PAT.filter(p => p.lv === tr);
/** Bài thứ n của phần nối dài. Cùng n luôn ra cùng chủ đề, còn câu bên trong mỗi lần một khác. */
function genUnit(tr, n) {
  const T = themes[tr], b = T[n % T.length], round = Math.floor(n / T.length), half = Math.ceil(b.w.length / 2), part = round % 2, L = patsOf(tr);
  const ws = part ? b.w.slice(half) : b.w.slice(0, half);
  return { id: `${tr.toLowerCase()}~${n}`, gen: 1, tr, n, round, lv: LV.includes(tr) ? tr : P.lv, ic: b.ic, vi: b.vi + (part ? ' (tiếp)' : '') + (round > 1 ? `, ôn vòng ${Math.floor(round / 2) + 1}` : ''), en: b.en + (part ? ' 2' : '') + (round > 1 ? `, Round ${Math.floor(round / 2) + 1}` : ''), w: ws, ks: ws.map(w => 'b:' + w[0]), pats: [L[2 * n % L.length], L[(2 * n + 1) % L.length]] };
}
const fixedOf = tr => UNITS.filter(u => JOB.includes(tr) ? u.id.startsWith(tr + '-') : u.lv === tr && /^[ab]\d-/.test(u.id));
const getUnit = id => { const m = /^([a-z]\w)~(\d+)$/.exec(id); return m ? genUnit(LV.includes(m[1].toUpperCase()) ? m[1].toUpperCase() : m[1], +m[2]) : unit(id); };
const isDone = id => (P.done[id] || []).filter(Boolean).length === 5;
/** Danh sách bài: đã xong và đang chờ. Luôn có thêm `more` bài phía trước. */
function road(tr, more = 3) {
  const all = fixedOf(tr), old = [], next = []; let no = 0;
  for (const u of all) { u.no = ++no; (isDone(u.id) ? old : next).push(u); }
  for (let n = 0, k = 0; k < more; n++) { const id = `${tr.toLowerCase()}~${n}`, d = isDone(id); no++; if (!d) k++; const u = genUnit(tr, n); u.no = no; (d ? old : next).push(u); }
  return { old, next };
}
/* ---------- Nhớ mẫu câu và câu từng sai ---------- */
const gradePat = (id, ok) => { const c = P.ps[id]; if (!ok) P.ps[id] = [0, day() + 1]; else if (!c) P.ps[id] = [0, day() + BOX[0]]; else if (c[1] <= day()) { const b = Math.min(c[0] + 1, BOX.length - 1); P.ps[id] = [b, day() + BOX[b]]; } };
const patDue = tr => { const ok = new Set(PAT.filter(p => !JOB.includes(tr) || p.act).map(p => p.id)); return Object.keys(P.ps).filter(k => ok.has(k) && P.ps[k][1] <= day()); };
const missDue = () => P.miss.filter(m => m.d <= day());
function noteMiss(s, ok) {
  const i = P.miss.findIndex(m => m.en === s.en);
  if (ok) { if (i < 0 || P.miss[i].d > day()) return; const m = P.miss[i]; if (++m.b >= WAIT.length) P.miss.splice(i, 1); else m.d = day() + WAIT[m.b]; }
  else if (i >= 0) { P.miss[i].b = 0; P.miss[i].d = day() + 1; } else { P.miss.push({ en: s.en, vi: s.vi, q: s.q, opts: s.opts, p: s.p, b: 0, d: day() + 1 }); if (P.miss.length > 150) P.miss.shift(); }
}
/* ---------- Dạng bài từ câu sinh ra ---------- */
const len = s => s.split(' ').length, tip = g => g.p ? PATID[g.p].tip : '';
const sx = {
  gap: g => ({ t: 'mcq', kick: 'Chọn phần còn thiếu', q: g.q, opts: g.opts, note: `${g.vi}<br>${tip(g)}`, sayAns: g.en, pk: g.p, sn: g }),
  order: g => ({ t: 'order', en: g.en, vi: g.vi, pk: g.p, sn: g }),
  tr: g => ({ t: 'write1', mode: 'tr', en: g.en, vi: g.vi, pk: g.p, sn: g }),
  dic: g => ({ t: 'write1', mode: 'dic', en: g.en, vi: g.vi, sn: g }),
  say: g => ({ t: 'speak', en: g.en, vi: g.vi }),
  /* nghe câu, chọn nghĩa */
  mean: (g, tr) => { const o = []; for (let i = 0; i < 30 && o.length < 2; i++) { const x = make(r1(patsOf(tr)), tr).vi; if (x !== g.vi && !o.includes(x)) o.push(x); } return { t: 'mcq', kick: 'Nghe câu, chọn nghĩa', big: 1, say: g.en, opts: [g.vi, ...o], note: g.en, sn: g }; }
};
/** Câu vừa phải thì xếp chữ, câu dài thì điền chỗ trống */
const auto = g => g.q && (len(g.en) > 9 || GR() < .45) ? sx.gap(g) : len(g.en) > 11 ? sx.dic(g) : sx.order(g);
function replyEx(tr, heard) {
  const lv = LV.includes(tr) ? tr : P.lv, i = LV.indexOf(lv), pool = REPLY.filter(r => Math.abs(LV.indexOf(r[0]) - i) <= (i === 3 ? 1 : 0) || r[0] === lv), r = r1(pool), o = pick(pool.filter(x => x !== r), 2);
  return { t: 'mcq', kick: heard ? 'Nghe rồi chọn câu đáp hợp nhất' : 'Bạn đáp lại thế nào?', big: heard ? 1 : 0, say: r[1][0], q: heard ? '' : r[1][0], opts: [r[2][0], ...o.map(x => x[2][0])], note: `${r[1][0]} ${r[1][1]}<br>${r[2][0]} ${r[2][1]}`, sayAns: r[2][0] };
}
/** Ôn xen kẽ: câu từng sai, từ đến hạn, mẫu câu đến hạn */
function mix(k, tr, skip = []) {
  const out = [];
  for (const m of shuf(missDue()).slice(0, Math.ceil(k / 2))) out.push(m.q && GR() < .6 ? sx.gap(m) : len(m.en) > 11 ? sx.dic(m) : sx.order(m));
  const w = due().filter(x => !skip.includes(x)).slice(0, 12), ps = shuf(patDue(tr));
  for (const x of shuf(w)) { if (out.length >= k - Math.min(1, ps.length)) break; const b = P.srs[x][0]; out.push(wordEx[b >= 2 ? r1(['gap', 'hear', 'en']) : r1(['vi', 'en', 'hear'])](word(x), x)); }
  for (const id of ps) { if (out.length >= k) break; out.push(auto(sent(id, tr))); }
  return out.map(e => ({ ...e, rv: 1 }));
}
const patInfo = (p, tr) => { const a = sent(p.id, tr), b = sent(p.id, tr); return { t: 'info', kick: 'Mẫu câu', h: p.n, li: [p.tip, `<b>${a.en}</b> ${say$(a.en)}<br>${a.vi}`, `<b>${b.en}</b> ${say$(b.en)}<br>${b.vi}`] }; };
const uniq = (n, f) => { const o = [], s = new Set(); for (let i = 0; i < n * 4 && o.length < n; i++) { const g = f(); const k = g.en || g.say; if (!s.has(k)) { s.add(k); o.push(g); } } return o; };
const GSTEP = [
  u => {
    const out = [], ks = u.ks, W = u.w;
    if (u.round < 2) for (let a = 0; a < W.length; a += 5) { const g = W.slice(a, a + 5); g.forEach(w => out.push({ t: 'card', w })); g.forEach((w, j) => out.push(wordEx[['vi', 'hear', 'en', 'vi', 'hear'][j]](w))); out.push({ t: 'match', pairs: g.slice(0, 4) }); }
    else shuf(W).forEach((w, j) => out.push(wordEx[['gap', 'hear', 'en', 'gap'][j % 4]](w, ks[W.indexOf(w)])));
    pick(W, 3).forEach(w => out.push(wordEx.gap(w))); return [...out, ...mix(3, u.tr, ks)];
  },
  u => { const out = []; u.pats.forEach((p, i) => { if (u.round < 2 || !P.ps[p.id]) out.push(patInfo(p, u.tr)); const g = uniq(i ? 4 : 5, () => sent(p.id, u.tr)); out.push(sx.gap(g[0]), sx.gap(g[1] || g[0])); g.slice(2).forEach((x, j) => out.push(j === 1 && len(x.en) <= 10 ? sx.tr(x) : auto(x))); }); return [...out, ...mix(3, u.tr)]; },
  u => { const s = story(u.tr), L = patsOf(u.tr); return [
    ...s.q.slice(0, 2).map(x => ({ t: 'mcq', kick: `Nghe bài “${s.t}”, chưa xem chữ`, big: 1, say: s.x, sv: s.v, st: s.t, q: x[0], opts: x[1] })), { t: 'mcq', kick: `Đọc bài “${s.t}”. Chạm vào từ để nghe và xem nghĩa`, pass: s.x, sv: s.v, q: s.q[2][0], opts: s.q[2][1] },
    ...uniq(2, () => replyEx(u.tr, true)), ...uniq(2, () => sent(r1(L).id, u.tr)).map(g => sx.mean(g, u.tr)), ...uniq(2, () => { let g; for (let i = 0; i < 20; i++) { g = sent(r1(L).id, u.tr); if (len(g.en) <= 9) break; } return g; }).map(sx.dic), ...mix(3, u.tr)]; },
  u => u.n % 2 ? [...uniq(6, () => replyEx(u.tr, GR() < .5)), ...uniq(2, () => sent(r1(patsOf(u.tr)).id, u.tr)).map(sx.say), ...mix(2, u.tr)] : null,
  u => { const L = patsOf(u.tr), es = ESSAY.filter(e => e[0] === u.lv), e = es[u.n % es.length]; return [...uniq(4, () => sent((GR() < .6 ? r1(u.pats) : r1(L)).id, u.tr)).map(sx.say), ...uniq(3, () => sent(r1(u.pats).id, u.tr)).map(sx.tr), ...mix(3, u.tr), { t: 'essay', w: e.slice(1) }]; }
];
