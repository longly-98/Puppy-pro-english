/* Trùm cuối để vượt bài, kế hoạch mỗi ngày và chế độ nước rút */
'use strict';
/* ---------- Trùm cuối: đúng 12/15 là bỏ qua cả cụm 5 bài ---------- */
const BOSSES = [['😼', 'Chubby Cat'], ['🦝', 'Bone Bandit'], ['🐊', 'Sleepy Croc'], ['🦉', 'Grumpy Owl'], ['🦈', 'Quiz Shark'], ['🐲', 'Grammar Dragon'], ['👻', 'Forgetful Ghost'], ['🤖', 'Timer Bot']];
const Boss = {
  /** Cụm 5 bài có bài đang học */
  set(tr = trOf()) { const R = road(tr, 10), k = Math.floor((R.next[0].no - 1) / 5), us = [...R.old, ...R.next].filter(u => Math.floor((u.no - 1) / 5) === k), b = BOSSES[k % BOSSES.length]; return { tr, k, us, left: us.filter(u => !isDone(u.id)), ic: b[0], n: b[1] }; },
  words: u => u.gen ? u.w.map((w, i) => [w, u.ks[i]]) : u.v.map((w, i) => [w, u.id + ':' + i]),
  build(B) {
    const us = B.left, W = shuf(us.flatMap(u => pick(Boss.words(u), Math.ceil(9 / us.length) + 1).map(x => [...x, u.id]))).slice(0, 9), out = W.map((x, i) => ({ ...wordEx[['gap', 'en', 'hear'][i % 3]](x[0], x[1]), uid: x[2] })), G = [];
    for (let i = 0; G.length < 5 && i < 40; i++) { const u = us[i % us.length]; if (u.gen) { const g = sent(r1(u.pats).id, u.tr); G.push({ ...(i % 2 && len(g.en) < 11 ? sx.order(g) : sx.gap(g)), uid: u.id }); } else { const q = r1(u.q), x = { t: 'mcq', kick: 'Chọn từ đúng', q: q[0], opts: q[1], note: q[2], uid: u.id }; if (!G.some(y => y.q === x.q)) G.push(x); } }
    return shuf([...out, ...G]).concat(drillEx('ears2', lvOfTr(B.tr)));
  },
  intro() {
    const B = Boss.set(); sheet(`<div class="c"><span class="bigb">${B.ic}</span><h2>${B.n}</h2><p class="mut">Trùm của bài ${B.us[0].no} đến ${B.us[B.us.length - 1].no}</p></div><div class="card stack" style="background:var(--soft)"><p>⚔️ 15 câu lấy từ ${B.left.length} bài bạn chưa xong.</p><p>❤️ Được sai tối đa 3 câu.</p><p>⏩ Thắng là xong luôn ${B.left.length} bài. Từ trong đó vào lịch ôn, câu sai được ôn sớm nhất.</p><p>🙂 Thua không mất gì. App chỉ ra bài nên học.</p></div><div>${B.left.map(u => `<div class="row" style="padding:5px 0"><span style="font-size:24px">${u.ic}</span><span>${u.no}. ${esc(u.en)} <span class="mut sm">${esc(u.vi)}</span></span></div>`).join('')}</div><button class="btn" data-y>Đấu luôn</button><button class="btn txt" data-n>Để sau</button>`, (v, c) => { $('[data-n]', v).onclick = c; $('[data-y]', v).onclick = () => { c(); Boss.fight(B); }; });
  },
  fight(B) { sfx('boss'); buzz('big'); play(Boss.build(B), { title: B.n, retry: false, boss: B, lives: 3, onEnd: (acc, log) => Boss.end(B, log) }); },
  end(B, log) {
    const ok = log.length >= 15 && log.filter(x => !x[1]).length <= 3, hit = {}, bad = {}; log.forEach(([ex, y]) => { if (ex.k) hit[ex.k] = y; if (!y && ex.uid) bad[ex.uid] = (bad[ex.uid] || 0) + 1; });
    if (ok) { B.left.forEach(u => { P.done[u.id] = [0, 1, 2, 3, 4].map(i => Math.max((P.done[u.id] || [])[i] || 0, 1)); Boss.words(u).forEach(([, k]) => { const b = hit[k] === false ? 0 : hit[k] ? 3 : 2; if (!P.srs[k] || P.srs[k][0] < b || hit[k] === false) P.srs[k] = [b, day() + BOX[b]]; }); }); P.n.boss = (P.n.boss || 0) + 1; } else for (const k in hit) if (!hit[k]) P.srs[k] = [0, day() + 1];
    const right = log.filter(x => x[1]).length, xp = xpUp(ok ? 60 : right), bone = ok ? 15 : 0, rw = [...(ok ? [['⏩', `Vượt ${B.left.length} bài một lúc`], ['🎁', `Rương của trùm: ${gift(3).join(', ')}`]] : []), ...gain(xp, bone), ...(ok ? blessAfter() : []), ...Plan.tick('boss')], w = Object.keys(bad).sort((a, b) => bad[b] - bad[a])[0], u = B.left.find(x => x.id === w); save();
    endScreen({ h: ok ? `Hạ được ${B.n}!` : `${B.n} thắng ván này`, sub: ok ? `Đúng ${right}/15 câu` : `Đúng ${right} câu.${u ? ` Bài "${u.en}" đang vướng nhất, học bài đó rồi quay lại nhé.` : ''}`, st: ok ? (right >= 15 ? 3 : right >= 13 ? 2 : 1) : 0, xp, bone, rw, good: ok, next: ok ? ['Trùm tiếp theo', Boss.intro] : u ? [`Học bài: ${u.en}`, () => { const d = P.done[u.id] || [], i = [0, 1, 2, 3, 4].findIndex(z => !d[z]); P.unl = { ...P.unl, [u.id]: 1 }; startStep(u, Math.max(0, i)); }] : null, again: ok ? null : Boss.intro, againT: 'Đấu lại' });
  }
};
/* ---------- Nước rút ---------- */
const SPRINT = {
  toeic: { n: 'TOEIC', ic: '💼', tg: [450, 600, 750, 900], u: '', pool: ['ears1', 'ears2', 'duo', 'mcq4', 'cloze', 'read4'] }, ielts: { n: 'IELTS', ic: '🌏', tg: [5, 6, 7], u: '', pool: ['duo', 'hfill', 'tfng', 'read4', 'essay', 'talkf'] }, vstep: { n: 'VSTEP', ic: '🇻🇳', tg: [4, 6, 8.5], u: '', pool: ['duo', 'read4', 'essay', 'talkf', 'ears2'] },
  thpt: { n: 'THPT Graduation', ic: '🎓', tg: [6, 7, 8, 9], u: '', pool: ['cloze', 'seq', 'read4', 'mcq4', 'sort'] }, vao10: { n: 'Grade 10 Entrance', ic: '🏫', tg: [6, 7, 8, 9], u: '', pool: ['odd', 'stress', 'mcq4', 'err', 'xform', 'read4', 'cloze'] }
};
const Sprint = {
  tier: s => Math.min(2, Math.max(0, SPRINT[s.k].tg.indexOf(s.tg))), on: () => P.sp && SPRINT[P.sp.k] && day() - P.sp.d0 < P.sp.n ? P.sp : null, no: s => day() - s.d0 + 1, marks: s => [1, Math.ceil(s.n / 2), s.n], num: x => parseFloat(String(x).replace(',', '.')) || 0, runs: s => P.ex.filter(x => x[0] === s.k && x[1] >= s.d0),
  /** Tới mốc thi thử mà chưa thi thì nhắc */
  exam: s => Sprint.marks(s).filter(m => m <= Sprint.no(s)).length > Sprint.runs(s).length,
  chart(s) { const r = Sprint.runs(s).map(x => Sprint.num(x[2])), hi = Math.max(s.tg, ...r) * 1.08, lo = Math.min(s.tg, ...(r.length ? r : [0])) * .8, y = v => 96 - (v - lo) / (hi - lo || 1) * 84, x = i => 34 + i * (r.length > 1 ? 240 / (r.length - 1) : 0); return `<svg viewBox="0 0 320 116" class="spc" role="img" aria-label="Điểm các lần thi thử: ${r.join(', ') || 'chưa có'}. Mục tiêu ${s.tg}"><line x1="10" x2="310" y1="${y(s.tg)}" y2="${y(s.tg)}" class="tg_"/><text x="310" y="${y(s.tg) - 5}" text-anchor="end" class="tt_">Mục tiêu ${vnum(s.tg)}</text>${r.length > 1 ? `<polyline points="${r.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>` : ''}${r.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="5"/><text x="${x(i)}" y="${y(v) + 18}" text-anchor="middle">${vnum(v)}</text>`).join('')}</svg>`; },
  open() {
    const s = P.sp && SPRINT[P.sp.k] ? P.sp : null; if (!s) return Sprint.make(); const no = Sprint.no(s), over = no > s.n, r = Sprint.runs(s).map(x => Sprint.num(x[2])), K = SPRINT[s.k], M = Sprint.marks(s), up = r.length > 1 ? Math.round((r[r.length - 1] - r[0]) * 100) / 100 : 0;
    sheet(`<div class="row sp"><h2>${K.ic} ${K.n}, ${s.n} ngày</h2><button class="ib" data-c aria-label="Đóng">${ico('x')}</button></div><p class="mut">${over ? `Đã hết ${s.n} ngày. ${r.length ? r[r.length - 1] >= s.tg ? 'Bạn đã đạt mục tiêu!' : 'Chưa tới mục tiêu, làm thêm một đợt nữa nhé.' : 'Bạn chưa thi thử lần nào trong đợt này.'}` : `Ngày ${no}/${s.n}. ${Sprint.exam(s) ? 'Hôm nay có bài thi thử.' : `Thi thử tiếp theo: ngày ${M.find(m => m > no) || s.n}.`}`}${up ? ` Điểm ${up > 0 ? 'tăng' : 'giảm'} ${vnum(Math.abs(up))} so với lần đầu.` : ''}</p><div class="spd">${Array.from({ length: s.n }, (_, i) => `<i class="${P.hist[s.d0 + i] ? 'on' : ''}${i + 1 === no ? ' cu' : ''}">${M.includes(i + 1) ? '📝' : i + 1}</i>`).join('')}</div>${Sprint.chart(s)}<p class="sm mut">Điểm do app ước tính, chỉ nên dùng để so các lần thi với nhau.</p>${over ? '' : `<button class="btn" data-g>${Sprint.exam(s) ? 'Thi thử ngay' : 'Học việc hôm nay'}</button>`}<button class="btn ${over ? '' : 'txt'}" data-m>${over ? 'Lập đợt mới' : 'Đổi hoặc bỏ kế hoạch'}</button>`, (v, c) => { $('[data-c]', v).onclick = c; const g = $('[data-g]', v); if (g) g.onclick = () => { c(); Sprint.exam(s) ? Exam.intro(s.k, Sprint.tier(s)) : Plan.go(); }; $('[data-m]', v).onclick = () => { c(); Sprint.make(); }; });
  },
  make() {
    let k = P.sp && SPRINT[P.sp.k] ? P.sp.k : 'toeic', n = 14, tg = SPRINT[k].tg[1]; const has = !!P.sp; const v = sheet('<div class="stack" data-b></div>'), b = $('[data-b]', v), seg = (a, L_, cur) => `<div class="seg" role="group">${L_.map(x => `<button data-${a}="${x[0]}" aria-pressed="${x[0] === cur}">${x[1]}</button>`).join('')}</div>`;
    const dr = () => { b.innerHTML = `<h2>Nước rút</h2><p class="mut">App xếp việc từng ngày theo kỳ thi, ưu tiên dạng bạn yếu, và cho thi thử ở đầu, giữa, cuối đợt.</p><div class="opts">${Object.entries(SPRINT).map(([x, K]) => `<button class="opt${x === k ? ' sel' : ''}" data-k="${x}">${K.ic} ${K.n}</button>`).join('')}</div><p>Trong bao lâu</p>${seg('d', [[14, '14 ngày'], [30, '30 ngày']], n)}<p>Mục tiêu</p>${seg('t', SPRINT[k].tg.map(x => [x, vnum(x)]), tg)}<button class="btn" data-y>Bắt đầu từ hôm nay</button>${has ? '<button class="btn alt" data-q>Bỏ kế hoạch nước rút</button>' : ''}<button class="btn txt" data-n>Đóng</button>`; $$('[data-k]', b).forEach(x => x.onclick = () => { k = x.dataset.k; tg = SPRINT[k].tg[1]; sfx('pick'); dr(); }); $$('[data-d]', b).forEach(x => x.onclick = () => { n = +x.dataset.d; sfx('pick'); dr(); }); $$('[data-t]', b).forEach(x => x.onclick = () => { tg = +x.dataset.t; sfx('pick'); dr(); }); $('[data-n]', b).onclick = v.close; const q = $('[data-q]', b); if (q) q.onclick = () => { P.sp = null; P.pl = null; save(); v.close(); render(); }; $('[data-y]', b).onclick = () => { P.sp = { k, n, tg, d0: day() }; P.pl = null; save(); v.close(); sfx('power'); render(); Sprint.open(); }; }; dr();
  }
};
/* ---------- Kế hoạch mỗi ngày ---------- */
const DOSE = [[20, 5], [60, 15], [150, 40]], doseOf = g => g <= 20 ? 5 : g < 150 ? 15 : 40;
const Plan = {
  m: () => doseOf(P.goal),
  weak(pool, n, skip = []) { return pool.filter(k => !skip.includes(k)).map(k => [k, ((P.dk || {})[k] ?? .5) + GR() * .35]).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]); },
  make() {
    const m = Plan.m(), s = Sprint.on(), it = [], add = (k, a = '') => it.push([k, a, 0]), rv = due().length >= 5, sg = !!Saga.next(), all = ['err', 'mcq4', 'read4', 'tfng', 'cloze', 'duo', 'ears2', 'xform', 'seq', 'sort', 'stress', 'odd', 'hfill'], ch = Object.keys(P.done).length > 0;
    if (s && Sprint.exam(s)) add('exam', s.k); if (rv) add('rev'); const D = s ? SPRINT[s.k].pool : all, z = [];
    const ds = n => Plan.weak(D, n, z).forEach(k => { z.push(k); add('drill', k); });
    if (m === 5) { if (it.some(x => x[0] === 'exam')) { /* bài thi đã đủ cho hôm nay */ } else if (s) ds(1); else add('step'); } else if (m === 15) { add('step'); if (s) ds(1); else add(day() % 2 ? 'npc' : 'step'); if (sg) add('saga'); else ds(1); } else { add('step'); add('step'); if (sg) add('saga'); ds(s ? 3 : 1); if (!s) add('npc'); if (ch && day() % 2) add('boss'); else add('step'); }
    return { d: day(), m, it, pd: 0 };
  },
  get() { if (!P.pl || P.pl.d !== day() || P.pl.m !== Plan.m()) { const o = P.pl && P.pl.d === day() ? P.pl : null; P.pl = Plan.make(); if (o) { P.pl.pd = o.pd; o.it.filter(x => x[2]).forEach(x => { const y = P.pl.it.find(q => !q[2] && q[0] === x[0] && (x[0] !== 'exam' || q[1] === x[1])); if (y) y[2] = 1; }); } save(); } return P.pl; },
  tick(k, a = '') { const p = Plan.get(), x = p.it.find(y => !y[2] && y[0] === k && (!a || y[1] === a)); if (x) x[2] = 1; if (p.pd || p.it.some(y => !y[2])) return []; p.pd = 1; P.bone += 15; return [['✅', `Xong việc hôm nay: +15 xương và ${gift(2).join(', ')}`]]; },
  /** Chặng thứ z tính từ chặng đang học, để các dòng trong kế hoạch không giống nhau */
  ahead(z) { const L_ = []; for (const u of road(trOf(), 3).next) for (let i = 0; i < 5; i++) if (!(P.done[u.id] || [])[i]) { if (L_.length === z) return [u, i]; L_.push(1); } return nextStep(); },
  row([k, a], z = 0) { const n = k === 'step' ? Plan.ahead(z) : null, s = k === 'saga' ? Saga.next() : null, B = k === 'boss' ? Boss.set() : null; return k === 'rev' ? ['🔁', 'Quick Review', `Ôn từ sắp quên, ${Math.min(15, due().length)} từ, 3 phút`] : k === 'step' ? [n[0].ic, `${n[0].en}: ${STEPS[n[1]][0]}`, `${n[0].vi}, 4 phút`] : k === 'saga' ? ['📖', s ? Saga.label(s) : 'Story Replay', 'Truyện, 5 phút'] : k === 'npc' ? ['💬', 'Quick Talk', 'Đối đáp ngắn, 3 phút'] : k === 'boss' ? [B.ic, `Boss: ${B.n}`, 'Vượt cả cụm bài, 5 phút'] : k === 'exam' ? ['📝', `${EXAMS[a].n}`, 'Thi thử, ' + EXAMS[a].tm] : [DRILL[a].ic, DRILL[a].n, 'Luyện dạng bài, 4 phút']; },
  run([k, a]) { if (k === 'rev') return due().length ? review(due().slice(0, 15)) : (Plan.tick('rev'), save(), render(), toast('Không còn từ nào cần ôn.')); if (k === 'step') return startStep(...nextStep()); if (k === 'saga') return Saga.next() ? Saga.play(Saga.st().e) : Saga.hub(); if (k === 'boss') return Boss.intro(); if (k === 'npc') return meet(); if (k === 'exam') return Exam.intro(a, P.sp && P.sp.k === a ? Sprint.tier(P.sp) : 1); drill(a); },
  go() { const x = Plan.get().it.find(y => !y[2]); if (x) Plan.run(x); else render(); },
  /** Số phút ước tính của một việc */
  mins: ([k, a]) => ({ rev: 3, step: 4, saga: 5, npc: 3, boss: 5, exam: (EXAMS[a] && parseInt(EXAMS[a].tm)) || 30 }[k] || 4),
  html(pup = '') {
    const p = Plan.get(), dn = p.it.filter(x => x[2]).length, n = p.it.length, all = dn === n, s = Sprint.on(), at = p.it.findIndex(x => !x[2]), t = today(), name = (x, i) => Plan.row(x, p.it.slice(0, i).filter(y => !y[2] && y[0] === 'step').length), nx = all ? nextStep() : null, cu = all ? null : name(p.it[at], at);
    return `<section class="tdy pln"><div class="tdh"><button data-pet aria-label="Cún của bạn">${pup}</button><div class="grow"><h1>${all ? 'Goal reached! 🎉' : "Today's Goal"}</h1><p>${esc(Hint.line())}</p></div></div>
    <div class="tdp"><div class="sgs" role="progressbar" aria-label="Việc hôm nay" aria-valuenow="${dn}" aria-valuemax="${n}">${p.it.map((x, i) => `<i class="${x[2] ? 'on' : i === at ? 'cu' : ''}"></i>`).join('')}</div><div class="row sp"><b>${dn}/${n} việc xong</b><span>${Math.min(t, 9999)}/${P.goal} XP</span></div></div>
    <button class="go_" data-next>${ico('go')}<span>${all ? `Học thêm: ${esc(nx[0].en)}` : `${dn ? 'Làm tiếp' : 'Bắt đầu'}: ${esc(cu[1])}`}</span></button>
    <div class="tdl">${p.it.map((x, i) => { const r = name(x, i); return `<button class="pl_${x[2] ? ' dn' : i === at ? ' cu' : ''}" data-pl="${i}"${x[2] ? ' disabled' : ''}><span class="pn_">${x[2] ? ico('ok') : i + 1}</span><span class="pi">${r[0]}</span><span class="grow"><b>${esc(r[1])}</b>${x[2] ? '' : `<small>${esc(r[2])}</small>`}</span>${x[2] ? '' : ico('go')}</button>`; }).join('')}</div>
    <div class="row sp tdf"><div class="seg ds_" role="group" aria-label="Thời gian mỗi ngày">${DOSE.map(x => `<button data-ds="${x[0]}" aria-pressed="${x[1] === p.m}">${x[1]} phút</button>`).join('')}</div><button class="hnb" data-hint>💡 Gợi ý</button></div>${s ? `<p class="sm">🏃 ${SPRINT[s.k].n}: ngày ${Sprint.no(s)}/${s.n}, mục tiêu ${vnum(s.tg)}</p>` : ''}</section>`;
  },
  bind(m) { $$('[data-pl]', m).forEach(b => b.onclick = () => { sfx('pop'); buzz(); Plan.run(Plan.get().it[+b.dataset.pl]); }); $$('[data-ds]', m).forEach(b => b.onclick = () => { P.goal = +b.dataset.ds; sfx('pick'); save(); const y = scrollY; render(); scrollTo(0, y); }); }
};
/* ---------- Khu học thêm ---------- */
function extraView(m) {
  const x = Saga.next(), B = Boss.set(), s = P.sp && SPRINT[P.sp.k] ? P.sp : null, S = SCN[x && !x.m ? x.no - 1 : 6], on = Sprint.on(), dn = Saga.st().e, tl = (k, c, ic, n, d) => `<button class="tile_ ${c}" data-x="${k}"><span>${ic}</span><b>${n}</b><small>${d}</small></button>`;
  m.innerHTML = `<div><h1>Extra Practice</h1><p class="mut">Học thêm theo ý thích, ngoài bài học chính.</p></div><section class="stack"><h2>Story</h2><button class="sgb" data-x="saga" style="--a:${S[0]};--b:${S[1]}">${Saga.fx(S[2])}<span class="se_">${x ? x.m ? x.m.e : x.e.ic : '📚'}</span><span class="grow"><small>The Line 212 Case, ${dn}/${NODES.length}</small><b>${x ? esc(Saga.label(x)) : 'Season 1 complete'}</b></span>${ico('go')}</button></section><section class="stack"><h2>Challenges</h2><div class="two_">${tl('boss', 'bs_', B.ic, 'Boss Battle', `Thắng ${B.n} để vượt ${B.left.length} bài`)}${tl('sprint', 'sp_', '🏃', 'Exam Sprint', on ? `${SPRINT[on.k].n}, ngày ${Sprint.no(on)}/${on.n}` : s ? 'Xem kết quả đợt vừa rồi' : 'Kế hoạch 14 hoặc 30 ngày')}</div></section><section class="stack"><h2>Practice</h2><div class="two_">${tl('drill', 'dr_', '🎯', 'Skill Drills', `${Object.keys(DRILL).length} dạng bài, có giải thích`)}${tl('talk', 'tk_', '💬', 'Quick Talk', 'Đối đáp ngắn, 3 phút')}</div></section>`;
  const A = { saga: Saga.hub, boss: Boss.intro, sprint: Sprint.open, drill: drillHub, talk: meet }; $$('[data-x]', m).forEach(b => b.onclick = () => { sfx('tap'); buzz(); A[b.dataset.x](); });
}
/* ---------- Gợi ý: học gì tiếp theo ---------- */
const Hint = {
  IDLE: 25000, REST: 600000, at: Date.now(), last: 0,
  /** Số ngày kể từ lần học gần nhất trước hôm nay, 0 nếu chưa học ngày nào */
  gap() { const d = day(), k = Object.keys(P.hist).map(Number).filter(x => x < d && P.hist[x] > 0); return k.length ? d - Math.max(...k) : 0; },
  /** Một câu cho biết hôm nay đang ở đâu và nên làm gì */
  line() {
    const p = Plan.get(), L = p.it.filter(x => !x[2]), m = L.reduce((a, x) => a + Plan.mins(x), 0), h = new Date().getHours(), g = Hint.gap();
    if (!L.length) return 'Bạn đã xong việc hôm nay. Nghỉ ngơi, hoặc học thêm tùy thích.'; if (L.length < p.it.length) return `Còn ${L.length} việc, khoảng ${m} phút nữa là xong.`;
    if (g >= 2) return `Bạn nghỉ ${g} ngày rồi. Làm một việc nhỏ trước nhé.`; if (P.st > 0 && !today() && h >= 19) return `Học một việc để giữ chuỗi ${P.st} ngày nhé.`;
    return `${h < 4 || h >= 18 ? 'Chào buổi tối' : h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : 'Chào buổi chiều'}! Hôm nay có ${L.length} việc, khoảng ${m} phút.`;
  },
  /** Ba việc hợp nhất lúc này: [biểu tượng, tên, lý do, hàm chạy] */
  list(why) {
    const o = [], s = Sprint.on(), d = due().length, nx = nextStep(), dk = Object.entries(P.dk || {}).filter(([k, v]) => DRILL[k] && v < .65).sort((a, b) => a[1] - b[1])[0], sg = Saga.next(), G = GAMES.filter(g => !g.off), gm = G[(day() + o.length) % G.length], add = (...x) => o.push(x);
    if (s && Sprint.exam(s)) add('📝', EXAMS[s.k].n, 'Tới ngày thi thử của đợt nước rút', () => Exam.intro(s.k, Sprint.tier(s))); if (d >= 3) add('🔁', 'Quick Review', `${d} từ sắp quên, ôn 3 phút là nhớ lại`, () => review(due().slice(0, 15)));
    if (why === 'back' && sg) add('📖', Saga.label(sg), 'Nghe truyện để lấy lại nhịp, 5 phút', () => Plan.run(['saga', ''])); add(nx[0].ic, `${nx[0].en}: ${STEPS[nx[1]][0]}`, 'Chặng tiếp theo trong lộ trình, 4 phút', () => startStep(...nx));
    if (dk) add(DRILL[dk[0]].ic, DRILL[dk[0]].n, `Dạng bạn hay sai, mới đúng ${Math.round(dk[1] * 100)}%`, () => drill(dk[0])); if (sg && why !== 'back') add('📖', Saga.label(sg), 'Xem tập truyện tiếp theo, 5 phút', () => Plan.run(['saga', ''])); add(gm.ic, gm.n, 'Chơi một ván cho đỡ mỏi, vẫn ôn được từ', () => gm.run());
    return o.slice(0, 3);
  },
  open(why = 'ask') {
    const L = Hint.list(why), g = Hint.gap(); Hint.last = Hint.at = Date.now();
    sheet(`<div class="c"><div class="hpu">${puppy(why === 'back' ? 'yay' : 'hi', undefined, 0, fv())}</div><h2>${why === 'back' ? 'Welcome back!' : 'What next?'}</h2><p class="mut">${why === 'back' ? `Bạn nghỉ ${g} ngày rồi. Chọn một việc nhẹ để bắt đầu lại.` : why === 'idle' ? 'Chưa biết học gì? Thử một trong ba việc này.' : 'Ba việc hợp với bạn nhất lúc này.'}</p></div><div class="stack">${L.map((x, i) => `<button class="hop" data-h="${i}"><span class="pi">${x[0]}</span><span class="grow"><b>${esc(x[1])}</b><small>${esc(x[2])}</small></span>${ico('go')}</button>`).join('')}</div><button class="btn txt" data-c>Để sau</button>`, (v, c) => { v.classList.add('mid'); $('[data-c]', v).onclick = c; $$('[data-h]', v).forEach(b => b.onclick = () => { sfx('power'); c(); L[b.dataset.h][3](); }); });
  },
  /** Bảy ngày gần nhất và điểm danh */
  week(ck) {
    const d = day(), nm = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'], wd = new Date().getDay();
    return `<section class="card wks"><div class="wk7" aria-label="Bảy ngày qua">${[6, 5, 4, 3, 2, 1, 0].map(i => { const v = P.hist[d - i] || 0; return `<span class="${v >= P.goal ? 'ok' : v ? 'hf' : ''}${i ? '' : ' nw'}"><i>${v ? ico('ok') : ''}</i>${i ? nm[(wd - i + 7) % 7] : 'Nay'}</span>`; }).join('')}</div>${ck.can ? `<button class="ckb" data-ck>🎁 Điểm danh, nhận ${CK[ck.n]} XP</button>` : ''}</section>`;
  },
  /** Đứng yên ở trang chọn bài một lúc thì gợi ý, mỗi 10 phút nhiều nhất một lần */
  tick() { const n = Date.now(); if (window.PP_FAST || !P || !P.lv || playing || document.hidden || !['home', 'rev', 'extra'].includes(tab) || $('#layer').firstChild || n - Hint.at < Hint.IDLE || n - Hint.last < Hint.REST) return; Hint.open('idle'); }
};
if (document.addEventListener) { for (const k of ['pointerdown', 'keydown', 'scroll', 'visibilitychange']) document.addEventListener(k, () => { Hint.at = Date.now(); }, { capture: true, passive: true }); setInterval(() => { if (playing) Hint.at = Date.now(); Hint.tick(); }, 2000); }
