/* Dạng bài mới và góc luyện theo dạng. Dữ liệu lấy từ kho.js */
'use strict';
const lvOfTr = tr => LV.includes(tr) ? tr : P.lv, LET = 'ABCDEF';
/** Lấy n mục ít gặp gần đây nhất, để đề và bài luyện không lặp */
const Fresh = { m: null, load() { return Fresh.m || (Fresh.m = KV.get('fr.' + U, {})); }, pick(name, list, n, keep = () => true) { const m = Fresh.load(), a = list.map((x, i) => [x, i]).filter(x => keep(x[0])), s = shuf(a).sort((x, y) => (m[name + x[1]] || 0) - (m[name + y[1]] || 0)).slice(0, n); let t = (m._ || 0) + 1; s.forEach(x => { m[name + x[1]] = t++; }); m._ = t; KV.set('fr.' + U, m); return s.map(x => x[0]); } };
/** Đúng mức thì lấy, thiếu thì mở rộng sang mức kề bên */
const near = (name, list, lv, n, get = x => x.lv || x[0]) => { const i = LV.indexOf(lv), o = []; for (let d = 0; d < 4 && o.length < n; d++) o.push(...Fresh.pick(name, list, n - o.length, x => !o.includes(x) && Math.abs(LV.indexOf(get(x)) - i) === d)); return o; };
const paras = x => x.map(p => `<p>${esc(p)}</p>`).join('');
const docHtml = (d, tr = 1) => `<div class="card doc"><div class="row sp"><p class="kick">${esc(d.k)}: ${esc(d.t)}</p>${tr && d.v ? trBtn : ''}</div>${pv(d.x.map(esc), tr && d.v)}</div>`;
const dlgHtml = d => `<div class="card doc"><div class="row sp"><p class="kick">${esc(d.t)}</p>${d.v ? trBtn : ''}</div>${pv(d.x.map(l => Array.isArray(l) ? `<b>${l[0] === 'W' ? 'Woman' : 'Man'}:</b> ${esc(l[1])}` : esc(l)), d.v)}</div>`;
/** Đọc lần lượt nhiều lời thoại, mỗi vai một giọng. on(i): báo câu đang đọc. Trả về true nếu đọc hết */
let seqId = 0; const stopSeq = () => { seqId++; Voice.stop(); };
async function saySeq(lines, live = () => true, on) { const id = ++seqId; for (let i = 0; i < lines.length; i++) { if (id !== seqId || !live()) return false; if (on) on(i); const [t, who] = lines[i]; await Voice.say(t, false, 1, who); if (i < lines.length - 1) await new Promise(r => setTimeout(r, T_(260))); } if (on && id === seqId) on(-1); return id === seqId && live(); }
const VW = ['warm', 'office', 'teenf', 'news', 'auntie'], VM = ['young', 'deep', 'uncle', 'teenm', 'boss'];
const dlgLines = d => { const w = r1(VW), m = r1(VM), one = GR() < .5 ? w : m; return d.x.map(l => Array.isArray(l) ? [l[1], l[0] === 'W' ? w : m] : [l, one]); };
const playBtn = `<div class="c"><button class="snd xl" data-pl aria-label="Nghe">${ico('snd')}</button><p class="mut sm" style="margin-top:8px" data-ps>Chạm để nghe lại</p></div>`;
/** Khung chọn đáp án dùng chung: opts[0] đúng, fix giữ nguyên thứ tự với đáp án là right */
function choose4(b, opts, c, { fix, right, note, k, full, after } = {}) {
  const o = fix ? opts : shuf(opts), ok0 = fix ? right : opts[0], box = $('[data-op]', b); box.innerHTML = o.map(x => `<button class="opt">${full ? `<b>${LET[o.indexOf(x)]}</b><span class="et_" hidden> ${esc(x)}</span>` : esc(x)}</button>`).join(''); $$('.opt', box).forEach((e, i) => e.onclick = () => { stopSeq(); const ok = o[i] === ok0; $$('.opt', box).forEach((y, j) => { y.disabled = true; y.style.opacity = 1; y.classList.add(o[j] === ok0 ? 'y' : 'dim'); const h = $('[hidden]', y); if (h) h.hidden = false; }); if (!ok) { e.classList.remove('dim'); e.classList.add('n'); } if (after) after(); c.done(ok, { ans: ok ? '' : esc(ok0), note, k }); }); return o;
}
Object.assign(EX, {
  /* Đúng, sai, không có thông tin */
  tfng(b, { d, f }, c) { b.innerHTML = `<p class="kick">Theo bài đọc, câu này đúng hay sai?</p>${docHtml(d)}<p class="big">${esc(f[0])}</p><div class="opts" data-op></div>`; const O = ['Đúng', 'Sai', 'Bài không nói tới']; choose4(b, O, c, { fix: 1, right: O['TFN'.indexOf(f[1])], note: f[1] === 'N' ? 'Bài đọc không có thông tin này. Đừng đoán theo hiểu biết riêng.' : '' }); },
  read4(b, { d, q }, c) { b.innerHTML = `<p class="kick">Đọc và trả lời</p>${docHtml(d)}<p class="big">${esc(q[0])}</p><div class="opts" data-op></div>`; choose4(b, q[1], c); },
  /* Nghe hội thoại hoặc bài nói */
  duo(b, { d, q }, c) { b.innerHTML = `<p class="kick">Nghe ${Array.isArray(d.x[0]) ? 'hội thoại' : 'bài nói'} rồi trả lời</p>${playBtn}<p class="big">${esc(q[0])}</p><div class="opts" data-op></div><div data-tx></div>`; const L_ = dlgLines(d), ps = $('[data-ps]', b), go = () => { ps.textContent = 'Đang phát…'; saySeq(L_, c.live).then(ok => { if (ok) ps.textContent = 'Chạm để nghe lại'; }); }; $('[data-pl]', b).onclick = go; choose4(b, q[1], c, { after: () => { ps.textContent = 'Chạm để nghe lại'; $('[data-pl]', b).onclick = () => saySeq(L_); $('[data-tx]', b).innerHTML = dlgHtml(d); } }); go(); },
  /* Nhìn tranh hoặc nghe câu hỏi, các lựa chọn chỉ được đọc lên */
  ears(b, { pic, say, opts, vi }, c) {
    b.innerHTML = `<p class="kick">${pic ? 'Câu nào tả đúng bức tranh?' : 'Nghe câu hỏi, chọn câu đáp đúng'}</p>${pic ? `<div class="pic_">${pic}</div>` : ''}${playBtn}<div class="opts" data-op></div>`; let o; o = choose4(b, opts, c, { full: 1, note: say ? `${esc(say)}${vi ? `<br>${esc(vi[0])}<br>${esc(opts[0])}<br>${esc(vi[1])}` : ''}` : vi ? `${esc(opts[0])}<br>${esc(vi)}` : '', after: () => { $('[data-pl]', b).onclick = () => Voice.say(`${say || ''} ${opts[0]}`); } });
    const v = r1(['warm', 'office', 'news']), v2 = r1(['young', 'deep', 'uncle']), ls = [...(say ? [[say, v]] : []), ...o.map((x, i) => [`${LET[i]}. ${x}`, say ? v2 : v])], B = $$('.opt', b), go = () => saySeq(ls, c.live, i => { const j = i - (say ? 1 : 0); B.forEach((e, z) => { e.classList.toggle('sel', z === j); if (z === j || i < 0) { const h = $('[hidden]', e); if (h) h.hidden = false; } }); }).then(() => { if (c.live()) $$('[hidden]', b).forEach(h => { h.hidden = false; }); });  $('[data-pl]', b).onclick = go; go(); setTimeout(() => { if (c.live()) $$('[hidden]', b).forEach(h => { h.hidden = false; }); }, 14000);
  },
  /* Điền nhiều chỗ trong một đoạn */
  cloze(b, { d }, c) {
    const G = d.g.map(shuf), pickd = d.g.map(() => null); let at = 0; b.innerHTML = `<p class="kick">Điền vào đoạn văn. Chạm chỗ trống rồi chọn từ</p><div class="card doc"><div class="row sp"><p class="kick">${esc(d.k)}: ${esc(d.t)}</p>${d.v ? trBtn : ''}</div><div class="docb"><p>${d.x.map((t, i) => esc(t) + (i < d.g.length ? `<button class="gapb" data-g="${i}"></button>` : '')).join('')}</p>${d.v ? `<p class="vi_t">${esc(d.v[0])}</p>` : ''}</div></div><div class="grid2" data-ch></div>`;
    const dr = () => { $$('.gapb', b).forEach((e, i) => { e.textContent = pickd[i] || i + 1; e.classList.toggle('on', i === at); e.classList.toggle('f', !!pickd[i]); }); { const k = $$('.gapb', b)[at], w = $('.docb', b); if (k && w.scrollHeight > w.clientHeight) w.scrollTop = k.offsetTop - w.offsetTop - w.clientHeight / 2 + 20; } $('[data-ch]', b).innerHTML = G[at].map(x => `<button class="opt${pickd[at] === x ? ' sel' : ''}">${esc(x)}</button>`).join(''); $$('[data-ch] .opt', b).forEach((e, i) => e.onclick = () => { pickd[at] = G[at][i]; sfx('pick'); buzz(); const n = pickd.findIndex((x, j) => !x && j > at), m = n < 0 ? pickd.findIndex(x => !x) : n; if (m >= 0) at = m; dr(); }); go.disabled = pickd.some(x => !x); };
    const go = c.btn('Kiểm tra', () => { const r = pickd.map((x, i) => x === d.g[i][0]), n = r.filter(Boolean).length; $$('.gapb', b).forEach((e, i) => { e.classList.remove('on'); e.classList.add(r[i] ? 'y' : 'n'); if (!r[i]) e.innerHTML = `<s>${esc(pickd[i])}</s> ${esc(d.g[i][0])}`; e.disabled = true; }); $('[data-ch]', b).innerHTML = ''; c.clear(); c.done(n / r.length >= .7, { hd: `Đúng ${n}/${r.length} chỗ` }); }); $$('.gapb', b).forEach((e, i) => e.onclick = () => { at = i; sfx('tap'); dr(); }); dr();
  },
  /* Tìm chỗ sai trong câu */
  err(b, { x }, c) {
    const [, parts, end, note] = x, en = parts.map(p => p[1] || p[0]).join(' ') + end; b.innerHTML = `<p class="kick">Chạm vào phần sai trong câu</p><p class="big errl">${parts.map(p => `<button class="errb">${esc(p[0])}</button>`).join(' ')}${end}</p>`;
    const B = $$('.errb', b), w = parts.findIndex(p => p[1]); B.forEach((e, i) => e.onclick = () => { B.forEach(y => { y.disabled = true; }); if (i !== w) e.classList.add('n'); B[w].classList.add('y'); B[w].innerHTML = `<s>${esc(parts[w][0])}</s> ${esc(parts[w][1])}`; c.done(i === w, { ans: en, note: esc(note) }); Voice.say(en); });
  },
  /* Viết lại câu */
  xform(b, { x }, c) {
    const [, src, st, ans, note] = x; b.innerHTML = `<p class="kick">Viết lại câu, giữ nguyên ý</p><p class="big">${esc(src)}</p><textarea style="min-height:84px" lang="en" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Câu viết lại">${esc(st)} </textarea>`; const t = $('textarea', b);
    const go = () => { const s = t.value.trim(); if (toks(s).length <= toks(st).length) return t.focus(); const best = ans.map(a => [align(a, s).score, a]).sort((p, q) => q[0] - p[0])[0], ok = ans.some(a => same(a, s)); t.blur(); t.disabled = true; c.clear(); c.done(ok, { ans: ok ? '' : words(best[1], align(best[1], s)), note: esc(note) }); Voice.say(best[1]); }; c.btn('Kiểm tra', go); t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length);
  },
  /* Sắp lại thứ tự lời thoại */
  seq(b, { t, x }, c) {
    const o = shuf(x.map((_, i) => i).slice(1)); if (o.every((v, i) => v === i + 1)) o.reverse(); const sel = []; b.innerHTML = `<p class="kick">Chạm lần lượt để xếp đúng thứ tự: ${esc(t)}</p><div class="stack"><div class="sq y_"><i>1</i>${esc(x[0])}</div>${o.map(i => `<button class="sq" data-i="${i}"><i></i>${esc(x[i])}</button>`).join('')}</div>`;
    const B = $$('button.sq', b), dr = () => { B.forEach(e => { const k = sel.indexOf(+e.dataset.i); $('i', e).textContent = k < 0 ? '' : k + 2; e.classList.toggle('sel', k >= 0); }); go.disabled = sel.length < o.length; }, go = c.btn('Kiểm tra', () => { const ok = sel.every((v, i) => v === i + 1); B.forEach(e => { e.disabled = true; e.classList.remove('sel'); e.classList.add(sel[+e.dataset.i - 1] === +e.dataset.i ? 'y' : 'n'); $('i', e).textContent = +e.dataset.i + 1; }); c.clear(); c.done(ok, { note: ok ? '' : 'Số trên mỗi câu là thứ tự đúng.' }); }); B.forEach(e => e.onclick = () => { const i = +e.dataset.i, k = sel.indexOf(i); if (k >= 0) sel.splice(k, 1); else sel.push(i); sfx('pick'); buzz(); dr(); }); dr();
  },
  /* Xếp từ vào đúng nhóm */
  sort(b, { g }, c) {
    const all = shuf(g.flatMap(([n, w]) => w.map(x => [x, n]))).slice(0, 9); let i = 0, bad = 0; const miss = []; b.innerHTML = `<p class="kick">Từ này thuộc nhóm nào?</p><div class="card wc"><div class="w" data-w></div><p class="mut" data-n></p></div><div class="opts">${g.map(x => `<button class="opt" data-g="${esc(x[0])}">${esc(x[0])}</button>`).join('')}</div>`; const W = $('[data-w]', b), dr = () => { W.textContent = all[i][0]; $('[data-n]', b).textContent = `${i + 1}/${all.length}`; }; let lock = false;
    $$('.opt', b).forEach(e => e.onclick = () => { if (lock || i >= all.length) return; lock = true; const [w, n] = all[i], ok = e.dataset.g === n; e.classList.add(ok ? 'y' : 'n'); if (!ok) { bad++; miss.push(`${w}: ${n}`); $$('.opt', b).find(z => z.dataset.g === n).classList.add('y'); } sfx(ok ? 'ok' : 'no', i - bad + 1); buzz(ok ? 'tap' : 'no'); if (ok) burst(W, 5); setTimeout(() => { if (!c.live()) return; $$('.opt', b).forEach(z => z.classList.remove('y', 'n')); lock = false; if (++i < all.length) return dr(); c.done(bad <= 1, { hd: `Đúng ${all.length - bad}/${all.length}`, note: miss.map(esc).join('<br>') }); }, T_(ok ? 420 : 1100)); }); dr();
  },
  /* Trọng âm rơi vào âm tiết thứ mấy */
  stress(b, { w }, c) { const [n, at] = syl(w[4]), O = Array.from({ length: n }, (_, i) => `Âm tiết ${i + 1}`); b.innerHTML = `<p class="kick">Trọng âm chính rơi vào đâu?</p><div class="card wc"><div class="w">${esc(w[0])}</div><h2>${esc(w[1])}</h2>${sndBtns}</div><div class="opts" data-op></div>`; bindSnd(b, w[0]); Voice.say(w[0]); choose4(b, O, c, { fix: 1, right: O[at - 1], note: `${w[4]}. Dấu ˈ đứng ngay trước âm tiết được nhấn.` }); },
  /* Tìm từ có phần gạch chân đọc khác */
  odd(b, { x }, c) { const o = shuf(x[2]), f = s => s.replace(/_([^_]*)_/, '<u>$1</u>'), pl = s => s.replace(/_/g, ''); b.innerHTML = `<p class="kick">${esc(x[1])}</p><p class="big">Phần gạch chân của từ nào đọc khác?</p><div class="opts">${o.map((s, i) => `<div class="row"><button class="rb" data-h="${i}" aria-label="Nghe ${pl(s)}">${ico('snd')}</button><button class="opt grow">${f(s)}</button></div>`).join('')}</div>`; $$('[data-h]', b).forEach(e => e.onclick = () => Voice.say(pl(o[e.dataset.h]))); $$('.opt', b).forEach((e, i) => e.onclick = () => { const ok = o[i] === x[2][0]; $$('.opt', b).forEach((y, j) => { y.disabled = true; y.classList.add(o[j] === x[2][0] ? 'y' : 'dim'); }); if (!ok) { e.classList.remove('dim'); e.classList.add('n'); } c.done(ok, { ans: ok ? '' : pl(x[2][0]), note: esc(x[3]) }); }); },
  /* Nghe cả cụm, gõ từ còn thiếu */
  hfill(b, { w, k }, c) { b.innerHTML = `<p class="kick">Nghe rồi gõ từ còn thiếu</p>${playBtn}<p class="big c">${esc(w[2]).replace(new RegExp('\\b' + w[5].replace(/[-]/g, '\\-') + '\\b'), '<span style="color:var(--pri)">____</span>')}</p><input autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" lang="en" aria-label="Từ còn thiếu" placeholder="Gõ từ bạn nghe được">`; const t = $('input', b), pl = () => Voice.say(w[2]); $('[data-pl]', b).onclick = pl; pl(); const go = () => { if (!t.value.trim()) return t.focus(); const ok = same(t.value, w[5]); t.blur(); t.disabled = true; c.clear(); c.done(ok, { ans: `${w[2]}`, note: `${w[0]}: ${w[1]}`, k }); }; c.btn('Kiểm tra', go); t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; t.focus({ preventScroll: true }); },
  /* Nói tự do theo đề, có bài mẫu */
  talkf(b, { x }, c) { EX.essay(b, { w: [x[2], x[3], x[4]] }, c); $('.kick', b).textContent = 'Nói tự do khoảng 30 giây. Bấm micro rồi trả lời'; }
});
/** Số âm tiết và vị trí trọng âm chính, đếm theo phiên âm */
function syl(ipa) { const s = ipa.replace(/\//g, ''), V = /aɪ|aʊ|ɔɪ|eɪ|oʊ|[ɑæʌɔɛɝɪiʊuəɚ]/g; let n = 0, at = 1, m; const p = s.indexOf('ˈ'); while ((m = V.exec(s))) { n++; if (p >= 0 && m.index > p && at === 1 && !syl.f) { at = n; syl.f = 1; } } syl.f = 0; return [n, at]; }
const canStress = w => !/[ -]/.test(w[0]) && /ˈ/.test(w[4]) && syl(w[4])[0] >= 2 && syl(w[4])[0] <= 4;
/* ---------- Các dạng luyện: mỗi hàm trả về một câu cho mức lv ---------- */
const bankAt = lv => VOCAB.filter(v => (v.tr || '') === lv).map(v => v.w);
const wordAt = (lv, ok) => { const a = bankAt(lv).filter(ok); return r1(a.length ? a : VOCAB.map(v => v.w).filter(ok)); };
const DRILL = {
  ears1: { ic: '🖼️', n: 'Picture Listening', d: 'Nghe tả tranh, kiểu TOEIC Part 1', f: () => { const x = Fresh.pick('pic', PIC, 1)[0]; return { t: 'ears', pic: x[0], opts: x[1], vi: x[2] }; } },
  ears2: { ic: '👂', n: 'Quick Response', d: 'Nghe hỏi chọn câu đáp, kiểu TOEIC Part 2', f: lv => { const x = near('ask', ASK, lv, 1)[0]; return { t: 'ears', say: x[1], opts: x[2], vi: x[3] }; } },
  duo: { ic: '🎧', n: 'Conversations & Talks', d: 'Nghe hội thoại và bài nói, nhiều giọng', f: lv => { const T = GR() < .6, d = near(T ? 'dlg' : 'tlk', T ? DLG : TLK, lv, 1)[0]; return { t: 'duo', d, q: r1(d.q) }; } },
  read4: { ic: '📖', n: 'Reading', d: 'Đọc email, thông báo, bài báo, quảng cáo', f: lv => { const d = near('doc', DOC, lv, 1)[0]; return { t: 'read4', d, q: r1(d.q) }; } },
  tfng: { ic: '⚖️', n: 'True, False, Not Given', d: 'Đúng, sai, không nói tới, kiểu IELTS', f: lv => { const d = near('doc', DOC, lv, 1)[0]; return { t: 'tfng', d, f: r1(d.f) }; } },
  cloze: { ic: '🧩', n: 'Text Completion', d: 'Điền từ vào đoạn văn, kiểu TOEIC Part 6 và THPT', f: lv => ({ t: 'cloze', d: near('clo', CLO, lv, 1)[0] }) },
  mcq4: { ic: '✅', n: 'Grammar Quiz', d: 'Trắc nghiệm ngữ pháp, có giải thích', f: lv => { const x = near('mcq', MCQ, lv, 1)[0]; return { t: 'mcq', kick: 'Chọn từ đúng', q: esc(x[1]), opts: x[2].map(esc), note: esc(x[3]) }; } },
  err: { ic: '🔍', n: 'Find the Mistake', d: 'Tìm lỗi sai trong câu', f: lv => ({ t: 'err', x: near('err', ERR, lv, 1)[0] }) },
  xform: { ic: '🔄', n: 'Rewrite It', d: 'Viết lại câu, giữ nguyên ý', f: lv => ({ t: 'xform', x: near('xf', XF, lv, 1)[0] }) },
  seq: { ic: '🔢', n: 'Put It in Order', d: 'Xếp lời thoại đúng thứ tự', f: lv => { const d = near('seq', DLG, lv, 1)[0]; return { t: 'seq', title: d.t, x: d.x }; } },
  sort: { ic: '🗂️', n: 'Word Sort', d: 'Phân nhóm từ: make hay do, since hay for…', f: lv => ({ t: 'sort', g: near('grp', GRP, lv, 1)[0][1] }) },
  stress: { ic: '🔊', n: 'Word Stress', d: 'Chọn âm tiết mang trọng âm', f: lv => ({ t: 'stress', w: wordAt(lv, canStress) }) },
  odd: { ic: '👄', n: 'Odd Sound Out', d: 'Tìm từ phát âm khác loại: đuôi -ed, -s, âm câm', f: lv => ({ t: 'odd', x: near('pho', PHO, lv, 1)[0] }) },
  hfill: { ic: '⌨️', n: 'Listen & Fill', d: 'Nghe rồi gõ từ còn thiếu', f: lv => ({ t: 'hfill', w: wordAt(lv, w => w[5]) }) },
  talkf: { ic: '🎤', n: 'Speak on a Topic', d: 'Nói theo đề, kiểu IELTS và VSTEP', f: lv => ({ t: 'talkf', x: near('noi', SW.filter(x => x[0].startsWith('noi')), lv, 1, x => x[1])[0] }), one: 2 },
  essay: { ic: '✍️', n: 'Letters & Essays', d: 'Viết thư, viết luận, có bài mẫu và soát lỗi', f: lv => { const x = near('viet', SW.filter(x => !x[0].startsWith('noi')), lv, 1, x => x[1])[0]; return { t: 'essay', w: [x[2], x[3], x[4]] }; }, one: 1 }
};
/* đề xếp thoại dùng tên trường title để không đè lên loại bài */
{ const old = EX.seq; EX.seq = (b, e, c) => old(b, { t: e.title, x: e.x.map(l => Array.isArray(l) ? l[1] : l) }, c); }
const drillEx = (k, lv) => DRILL[k].f(lv);
/** Thêm vài câu dạng mới vào từng chặng: từ vựng, ngữ pháp, nghe đọc, đối đáp, nói viết */
const EXTRA = [['stress', 'hfill', 'sort', 'odd'], ['err', 'mcq4', 'xform', 'cloze', 'mcq4'], ['read4', 'tfng', 'duo', 'ears1', 'cloze'], ['ears2', 'seq', 'duo', 'ears2'], ['xform', 'talkf', 'err', 'xform']];
const extra_ = (i, lv, n = 2, W) => pick(EXTRA[i], n).map(k => (k === 'stress' || k === 'hfill') && W ? (() => { const a = W.filter(k === 'stress' ? canStress : w => w[5]); return a.length ? { t: k, w: r1(a) } : drillEx(k, lv); })() : drillEx(k, lv));
function drill(k) {
  const D = DRILL[k], lv = lvOfTr(trOf()), n = D.one || (/read4|tfng|cloze|duo/.test(k) ? 5 : 8), L_ = Array.from({ length: n }, () => drillEx(k, lv)); sfx('tap');
  play(L_, { title: D.n, onEnd: acc => { const b = Math.round(n * 1.6 + acc * 8), xp = xpUp(b), was = (P.dk || (P.dk = {}))[k]; P.dk[k] = Math.round((was == null ? acc : was * .6 + acc * .4) * 100) / 100; const rw = [...gain(xp, 2), ...blessAfter(), ...Plan.tick('drill', k)]; save(); endScreen({ h: acc >= .9 ? 'Xuất sắc!' : acc >= .6 ? 'Làm tốt lắm!' : 'Luyện thêm nhé!', sub: `${D.n}: đúng ${Math.round(acc * 100)}%`, st: acc >= .9 ? 3 : acc >= .6 ? 2 : 1, xp, bone: 2, rw, next: ['Luyện tiếp dạng này', () => drill(k)] }); } });
}
function drillHub() { sheet(`<div class="row sp"><h2>Skill Drills</h2><button class="ib" data-c aria-label="Đóng">${ico('x')}</button></div><p class="mut">Câu hỏi lấy theo mức ${lvOfTr(trOf())}, ưu tiên câu bạn chưa gặp.</p><div>${Object.entries(DRILL).map(([k, D]) => `<button class="li" data-k="${k}"><span style="font-size:27px">${D.ic}</span><span class="grow"><b>${D.n}</b><br><span class="mut sm">${D.d}</span></span>${ico('go')}</button>`).join('')}</div>`, (v, c) => { $('[data-c]', v).onclick = c; $$('[data-k]', v).forEach(b => b.onclick = () => { c(); drill(b.dataset.k); }); }); }
