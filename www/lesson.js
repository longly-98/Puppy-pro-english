/* Giao diện dùng chung, màn làm bài và các dạng bài tập */
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuf(a).slice(0, n);
const ICON = {
  star: '<path d="M12 3.500l2.700 5.500 6 .9-4.400 4.200 1 6-5.300-2.800-5.300 2.800 1-6L3.300 9.900l6-.9z"/>',
  home: '<path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10"/>', rep: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>', game: '<circle cx="12" cy="12" r="9"/><path d="M5.5 5.8c4 3.500 4 9 0 12.400M18.500 5.800c-4 3.500-4 9 0 12.400"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  paw: '<ellipse cx="12" cy="16" rx="5" ry="4"/><circle cx="5.500" cy="10.500" r="1.800"/><circle cx="9.500" cy="6.500" r="1.900"/><circle cx="14.500" cy="6.500" r="1.900"/><circle cx="18.500" cy="10.500" r="1.800"/>',
  chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.500-7 8-7s8 2 8 7"/>', snd: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', ok: '<path d="M5 12.500 10 17.500 19.500 7"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  word: '<path d="M4 5h16v14H4zM8 9h8M8 13h5"/>', gram: '<path d="M4 6h10M4 12h16M4 18h7M17 4v4M15 6h4"/>', read: '<path d="M4 13v-1a8 8 0 0 1 16 0v1M4 13h3v6H4zM17 13h3v6h-3z"/>', pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', go: '<path d="M9 5l7 7-7 7"/>'
};
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
let toastT; /** Thông báo ngắn: một thẻ nhỏ hiện ra giữa màn hình, chạm vào đâu cũng tắt */
const toast = m => { const t = $('#toast'), off = () => { t.classList.remove('on'); document.removeEventListener('pointerdown', off, true); }; t.textContent = m; /* đang làm bài thì hiện thấp xuống để không che câu hỏi */ t.style.top = playing && !$('#layer').firstChild ? '80%' : ''; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(off, 1500 + Math.min(2500, m.length * 35)); setTimeout(() => t.classList.contains('on') && document.addEventListener('pointerdown', off, true), 250); };
/* ---------- Lớp phủ ---------- */
function sheet(html, bind) {
  const v = el(`<div class="veil"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`), close = () => v.remove();
  v.onclick = e => { if (e.target === v && !v.dataset.lock) close(); }; $('#layer').append(v); v.close = close; if (bind) bind(v, close);
  const f = $('button,input', v); if (f) f.focus({ preventScroll: true }); return v;
}
const ask = (t, yes, no = 'Ở lại') => new Promise(r => sheet(`<h2>${t}</h2><button class="btn bad" data-y>${yes}</button><button class="btn alt" data-n>${no}</button>`, (v, c) => { $('[data-y]', v).onclick = () => { c(); r(true); }; $('[data-n]', v).onclick = () => { c(); r(false); }; }));
const sndBtns = `<div class="row" style="justify-content:center"><button class="snd" data-s>${ico('snd')}Nghe</button><button class="snd" data-sl>Nghe chậm</button></div>`;
const bindSnd = (b, t, pitch) => { const f = s => () => Voice.say(t, s, pitch); const a = $('[data-s]', b), c = $('[data-sl]', b), d = $('[data-s2]', b); if (a) a.onclick = f(false); if (d) d.onclick = f(false); if (c) c.onclick = f(true); };
/* ---------- Nút nghe lại đặt ở bất cứ câu nào: say$(câu) ---------- */
const SAY = []; const say$ = (text, label = '', slow = 0) => `<button class="rb${label ? ' lb' : ''}" type="button" data-say="${SAY.push(text) - 1}"${slow ? ' data-slow' : ''} aria-label="${slow ? 'Nghe chậm' : 'Nghe lại'}">${slow ? '' : ico('snd')}${label}</button>`;
document.addEventListener && document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-say]'); if (!b) return; e.stopPropagation(); if (Voice.cur) Voice.cur.drop(); Voice.say(SAY[b.dataset.say], 'slow' in b.dataset); }, true);
/* ---------- Hiệu ứng: bóng và xương bung ra từ chỗ vừa chạm ---------- */
function burst(at, n = 12) {
  if (!at || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const r = at.getBoundingClientRect(), box = el('<div class="burst" aria-hidden="true"></div>'); box.style.left = r.left + r.width / 2 + 'px'; box.style.top = r.top + r.height / 2 + 'px';
  for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n + Math.random() * .5, d = 60 + Math.random() * 70, x = el(`<i class="${i % 3 ? '' : 'b'}"></i>`); x.style.setProperty('--x', Math.cos(a) * d * 1.3 + 'px'); x.style.setProperty('--y', Math.sin(a) * d - 30 + 'px'); x.style.setProperty('--r', Math.random() * 540 - 270 + 'deg'); x.style.animationDelay = Math.random() * 60 + 'ms'; box.append(x); }
  document.body.append(box); setTimeout(() => box.remove(), 900);
}
/* ---------- Màn làm bài ---------- */
let playing = null;
let KNOWN = new Set();
function play(list, { title, onEnd, retry = true, adapt = false, boss = null, lives = 0 }) {
  if (adapt) KNOWN = new Set(); const total = list.length, log = [], ad = adapt && P.set.ad !== 0; let hot = 0, cut = 0, t0 = 0, badP = {}, hp = lives; let i = 0, right = 0, scored = 0, dead = false, combo = 0, hints = blessN('hint'), c5 = 0, who = ''; if (typeof Snd !== 'undefined') Snd.quiet = false; const q = [...list];
  const root = el(`<div class="play"><header><button class="ib" aria-label="Thoát">${ico('x')}</button><div class="meter grow" role="progressbar" aria-label="${esc(title)}"><i style="width:0"></i></div><button class="ib hnt" data-h hidden aria-label="Bỏ bớt một đáp án sai"></button></header><div class="stage"></div><div class="foot"><div></div></div></div>`);
  $('#app').append(root); const stage = $('.stage', root), foot = $('.foot', root);
  /* đấu trùm: thanh máu của trùm và tim của mình */
  const bar = boss ? el(`<div class="bossb"><span class="bi_">${boss.ic}</span><div class="grow"><b>${boss.n}</b><div class="meter hpb"><i style="width:100%"></i></div></div><span class="hrt"></span></div>`) : null, hud = () => { $('.hpb i', bar).style.width = Math.max(0, 100 - right / total * 100) + '%'; $('.hrt', bar).textContent = '❤️'.repeat(Math.max(0, hp)) + '🤍'.repeat(lives - Math.max(0, hp)); }; if (bar) { root.classList.add('fight'); $('header', root).after(bar); hud(); }
  const hit = ok => { log.push([cur, ok]); if (!bar) return; if (!ok && --hp < 0) q.length = i; hud(); const b = $('.bi_', bar); b.classList.remove('ouch', 'atk_'); void b.offsetWidth; b.classList.add(ok ? 'ouch' : 'atk_'); };
  /* tự chỉnh tốc độ: đúng nhanh 3 câu liền thì bỏ bớt câu dễ, thay bằng câu khó hơn; vấp hai lần cùng một mẫu thì chèn bài nhắc */
  const lim_ = e => 4500 + 330 * toks(`${e.q || ''} ${e.vi || ''} ${(e.opts || []).join(' ')}`).length + (e.say || (e.mode === 'dic' ? e.en : '') || '').length * 90 + (e.t === 'order' || e.t === 'write1' ? 6000 : e.t === 'type' ? 3500 : e.t === 'match' ? 6000 : 0);
  const easy = e => !e.again && !e.rv && !e.hard && /^(mcq|match|order|type)$/.test(e.t) && !e.pass;
  let tip_ = '';
  function tune(ex, ok) {
    tip_ = '';
    if (!ad || ex.again) return; if (!ok) { hot = 0; if (ex.wd) KNOWN.delete(ex.wd); const n = ex.pk && (badP[ex.pk] = (badP[ex.pk] || 0) + 1); if (n === 2 && PATID[ex.pk]) { const g = sent(ex.pk, trOf()); q.splice(i, 0, { ...patInfo(PATID[ex.pk], trOf()), kick: 'Cùng xem lại mẫu này' }, { ...sx.gap(g), hard: 1 }); } return; }
    if (Date.now() - t0 > lim_(ex)) { hot = 0; return; } if (++hot < 3) return; hot = 0; const L_ = q.map((e, j) => [e, j]).filter(([e, j]) => j >= i && easy(e)).slice(0, 2); if (L_.length < 2 || cut + 2 > total * .4) return;
    const src = L_.map(x => x[0]).find(e => e.sn && toks(e.sn.en).length <= 11 || e.wd && e.t !== 'type' && e.wd[5]), up = src && (src.sn ? { ...sx.tr(src.sn), pk: src.pk } : wordEx.gap(src.wd, src.k)); L_.reverse().forEach(([, j]) => q.splice(j, 1)); if (up) q.splice(L_[1][1], 0, { ...up, hard: 1 }); cut += 2; tip_ = up ? '⚡ Nhanh quá! Bỏ 2 câu dễ, thử một câu khó hơn.' : '⚡ Nhanh quá! Bỏ qua 2 câu dễ.'; sfx('item', 3);
  }
  const quit = () => { dead = true; if (Voice.cur) Voice.cur.drop(); Voice.stop(); root.remove(); playing = null; };
  const leave = async () => { if (await ask('Thoát bài này? Phần đang làm sẽ không được lưu.', 'Thoát')) { quit(); render(); } };
  $('.ib', root).onclick = leave; playing = { leave }; if (typeof mood === 'function') mood(); let cur = null;
  const hb = $('[data-h]', root); hb.onclick = () => { const w = $$('.opt', stage).filter(o => !o.disabled && o.textContent !== el(`<i>${cur.opts[0]}</i>`).textContent && !o.classList.contains('cut')); if (!w.length) return; hints--; r1(w).classList.add('cut'); sfx('flip'); buzz(); hb.hidden = true; };
  let first = true, fun = 0;
  /* chuyển câu: câu cũ trượt ra, câu mới trượt vào, thỉnh thoảng cún chạy qua cổ vũ */
  function next() {
    if (dead) return; if (first || !T_(1)) { first = false; return show_(); } if (stage.classList.contains('out')) return; if (Voice.cur) Voice.cur.drop(); Voice.stop(); stage.classList.add('out'); foot.className = 'foot'; foot.firstElementChild.innerHTML = ''; const big = i < q.length && i % 5 === 0 && i !== fun, go = () => { stage.classList.remove('out'); show_(); }; if (big) { fun = i; breakTime(i, q.length, combo, go); } else { sfx('whoosh'); setTimeout(go, 620); }
  }
  function show_() {
    if (dead) return; if (Voice.cur) Voice.cur.drop(); Voice.stop(); $('.meter i', root).style.width = Math.min(100, i / q.length * 100) + '%';
    if (i >= q.length) { quit(); P5 = c5; return onEnd(scored ? right / scored : 1, log); }
    const ex = cur = q[i++]; t0 = Date.now(); hb.hidden = !(hints > 0 && ex.t === 'mcq'); hb.textContent = '✂️' + hints; foot.className = 'foot'; const fb = foot.firstElementChild; fb.innerHTML = ''; stage.innerHTML = '<div></div>'; stage.scrollTop = 0; let closed = false;
    const ctl = {
      btn(label, fn, cls = '') { const b = el(`<button class="btn ${cls}">${label}</button>`); b.onclick = fn; fb.append(b); return b; },
      clear() { fb.innerHTML = ''; }, next() { closed = true; next(); },
      /** Đã biết từ này: bỏ các câu dễ về nó, cứ ba từ thì giữ một câu kiểm tra */
      known(w) { KNOWN.add(w); let kept = KNOWN.size % 3 !== 1; for (let j = q.length - 1; j >= i; j--) if (q[j].t === 'match' && q[j].pairs.every(x => KNOWN.has(x))) q.splice(j, 1); else if (q[j].wd === w) { if (!kept) { kept = true; q[j] = { ...wordEx.gap(w, q[j].k), hard: 1 }; } else q.splice(j, 1); } closed = true; next(); }, ad, live: () => !dead && !closed,
      /** Báo kết quả. ok: đúng/sai; ans: đáp án; note: giải thích; free: không tính điểm */
      done(ok, { ans, note, free, k, hd, pick, got, miss, hit: hit_ } = {}) {
        if (closed || dead) return; closed = true; delete root.dataset.lk; const z = explain(ex, { ok, pick, got, miss, hit: hit_ }); if (note && !z.why.includes(note)) z.why.unshift(note);
        if (!free && ex.pk && !ex.again) gradePat(ex.pk, ok); if (!free && !ex.again) { const s = ex.sn || (ex.en && ex.vi && !ex.w ? ex : null); if (s) noteMiss(s, ok); }
        if (!free) { if (!ex.again) { scored++; if (ok) right++; } if (k) grade(k, ok); hit(ok); if (!ok && retry && !ex.again) q.push({ ...ex, again: true }); tune(ex, ok); }
        if (!free) combo = ok ? combo + 1 : 0; const sy = ex.sayAns || ex.en || ex.full || (ex.t === 'mcq' && ex.say) || '';
        if (ok) { burst($('.opt.y,.mic,.slot', stage) || fb); $('.meter i', root).style.width = Math.min(100, i / q.length * 100) + '%'; }
        hb.hidden = true; sfx(ok ? 'ok' : 'no', combo); buzz(ok ? 'ok' : 'no'); who = favs()[(i + right) % favs().length]; if (ok && combo && combo % 5 === 0) c5++; react(ok, combo, who);
        foot.className = 'foot ' + (ok ? 'ok' : 'no');
        const X = el(`<section class="xpl ${ok ? 'ok' : 'no'}" aria-live="polite"><div class="row fbk"><div class="mini">${puppy(ok ? 'yay' : 'sad', undefined, 0, who)}</div><div class="grow"><div class="hd">${hd || (ok ? (free ? 'Tốt lắm!' : shuf(['Chính xác!', 'Đúng rồi!', 'Giỏi quá!', 'Chuẩn luôn!'])[0]) : 'Chưa đúng')}${ok && combo >= 3 ? ` <span class="cmb">${combo} câu liền</span>` : ''}</div>${ans ? `<div>${ok ? '' : 'Đáp án: '}<b>${ans}</b></div>` : ''}${tip_ && !free && !ex.again ? `<div class="sm"><b>${tip_}</b></div>` : ''}</div></div>${whyHtml(z)}${sy ? `<div class="row">${say$(sy, 'Nghe lại')}${say$(sy, 'Nghe chậm', 1)}</div>` : ''}</section>`); stage.firstElementChild.append(X); fb.innerHTML = '';
        ctl.btn('Tiếp tục', next).focus({ preventScroll: true });
        /* đưa lời giải vào tầm nhìn, giữ lại đáp án phía trên nếu còn chỗ */
        requestAnimationFrame(() => { const s = stage.getBoundingClientRect(), x = X.getBoundingClientRect(), d = Math.min(x.bottom - s.bottom + 12, x.top - s.top - 10); if (d > 0) stage.scrollTo({ top: stage.scrollTop + d, behavior: T_(1) ? 'smooth' : 'auto' }); });
      }
    };
    if (ex.en && ex.vi) reg(ex.en, ex.vi); if (ex.sn) { reg(ex.sn.en, ex.sn.vi); if (ex.sn.q) reg(ex.sn.q, ex.sn.vi); } if (ex.pass && ex.sv) reg(ex.pass, ex.sv); if (ex.wd && ex.t === 'mcq') root.dataset.lk = 1; else delete root.dataset.lk; Voice.lag = LAG; try { EX[ex.t](stage.firstElementChild, ex, ctl); } finally { Voice.lag = 0; }
    if (!/^(match|speak|card|order|info|essay)$/.test(ex.t) && !(ex.t === 'write1')) { const k = $('.kick', stage), r = el(`<div class="row sp trk"></div>`); if (k) { k.before(r); r.append(k); r.insertAdjacentHTML('beforeend', trAllBtn); } } if (ex.rv) stage.firstElementChild.prepend(el('<p class="rv">Ôn lại</p>'));
  }
  next();
}
/* ---------- Dạng bài ---------- */
let P5 = 0;
const EX = {
  card(b, { w }, c) {
    b.innerHTML = `<p class="kick">Từ mới</p><div class="card wc"><div class="w">${w[0]}</div><div class="ipa">${w[4]}</div><h2>${w[1]}</h2>${sndBtns}</div><button class="card" style="text-align:left;font-weight:400;font-family:inherit"><p style="font-size:18px">${w[2].replace(w[5] || '\0', m => `<b>${m}</b>`)} <span class="rb">${ico('snd')}</span></p>${w[3] ? `<p class="mut">${w[3]}</p>` : ''}</button>`;
    bindSnd(b, w[0]); b.lastElementChild.onclick = () => Voice.say(w[2]); Voice.say(w[0]); c.btn('Đã nhớ', c.next); if (c.ad && c.known) c.btn('Tôi biết từ này rồi', () => c.known(w), 'txt');
  },
  info(b, { h, li, kick }, c) { b.innerHTML = `<p class="kick">${kick || 'Ngữ pháp'}</p><div class="card stack"><h2>${h}</h2><ul class="note">${li.map(x => `<li>${x}</li>`).join('')}</ul></div>`; c.btn('Vào luyện tập', c.next); },
  /* Trắc nghiệm: opts[0] là đáp án đúng */
  mcq(b, { kick, q, opts, say, big, note, k, sayAns, pass, sv, st }, c) {
    const o = shuf(opts);
    b.innerHTML = `<p class="kick">${kick}</p>${pass ? `<div class="card stack"><div class="row">${say$(pass, 'Nghe cả bài')}${say$(pass, 'Nghe chậm', 1)}${sv ? trBtn : ''}</div><div class="docb"><div class="txt-en">${esc(pass)}</div>${sv ? `<p class="vi_t">${esc(sv)}</p>` : ''}</div></div>` : ''}${big ? `<div class="c"><button class="snd xl" data-s aria-label="Nghe">${ico('snd')}</button><div class="row" style="justify-content:center;margin-top:12px"><button class="snd" data-s2>${ico('snd')}Nghe lại</button><button class="snd" data-sl>Nghe chậm</button></div></div>` : ''}${q ? `<p class="big">${q.replace(/___/g, '<span style="color:var(--pri)">____</span>')}${say && !big && !/Nghe/.test(kick) ? ' ' + say$(say) : ''}</p>` : ''}<div class="opts">${o.map(x => `<button class="opt">${x}</button>`).join('')}</div>`;
     if (say) { bindSnd(b, say); Voice.say(say); }
    $$('.opt', b).forEach((x, i) => x.onclick = () => {
      const ok = o[i] === opts[0]; $$('.opt', b).forEach((y, j) => { y.disabled = true; y.style.opacity = 1; y.classList.add(o[j] === opts[0] ? 'y' : 'dim'); }); if (!ok) { x.classList.remove('dim'); x.classList.add('n'); }
      if (say && sv) { b.append(trCard(st || 'Lời bài nghe', [say], [sv])); } c.done(ok, { ans: ok ? '' : opts[0], k, pick: ok ? null : o[i] }); if (sayAns) Voice.say(sayAns);
    });
  },
  /* Điền từ bằng bàn phím */
  type(b, { kick, q, vi, ans, k, full }, c) {
    b.innerHTML = `<p class="kick">${kick}</p><p class="big">${q.replace(/___/, '<span style="color:var(--pri)">____</span>')}</p><p class="mut">${vi}</p><input autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" lang="en" aria-label="Từ còn thiếu" placeholder="Gõ từ còn thiếu (${ans.length} ký tự, bắt đầu bằng ${ans[0]})">`;
    const inp = $('input', b), go = () => { if (!inp.value.trim()) return inp.focus(); const ok = same(inp.value, ans); inp.blur(); inp.disabled = true; c.clear(); c.done(ok, { ans: full || ans, k }); Voice.say(full || ans); };
    c.btn('Kiểm tra', go); inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; inp.focus({ preventScroll: true });
  },
  /* Sắp xếp câu */
  order(b, { en, vi }, c) {
    const w = en.replace(/[.,!?]/g, '').split(' '), t = shuf(w.map((x, i) => i)); const sel = [];
    b.innerHTML = `<p class="kick">Xếp thành câu tiếng Anh</p><p class="big">${vi}</p><div class="slot"></div><div class="pool">${t.map(i => `<button class="tile" data-i="${i}">${w[i]}</button>`).join('')}</div>`;
    const slot = $('.slot', b), draw = () => { slot.innerHTML = sel.map(i => `<button class="tile" data-i="${i}">${w[i]}</button>`).join(''); $$('.pool .tile', b).forEach(x => x.classList.toggle('gone', sel.includes(+x.dataset.i))); chk.disabled = sel.length !== w.length; };
    b.onclick = e => { const x = e.target.closest('.tile'); if (!x || !c.live()) return; const i = +x.dataset.i; if (x.parentElement === slot) sel.splice(sel.indexOf(i), 1); else sel.push(i); sfx(x.parentElement === slot ? 'flip' : 'pick'); buzz(); draw(); };
    const chk = c.btn('Kiểm tra', () => { const ok = same(sel.map(i => w[i]).join(' '), en); c.clear(); c.done(ok, { ans: en, got: sel.map(i => w[i]).join(' ') }); Voice.say(en); }); draw();
  },
  /* Nghe chép chính tả hoặc dịch viết */
  write1(b, { mode, en, vi }, c) {
    const dic = mode === 'dic';
    b.innerHTML = `<p class="kick">${dic ? 'Nghe và chép lại' : 'Viết câu này bằng tiếng Anh'}</p>${dic ? `<div class="c"><button class="snd xl" data-s aria-label="Nghe">${ico('snd')}</button><div class="row" style="justify-content:center;margin-top:12px"><button class="snd" data-s2>${ico('snd')}Nghe lại</button><button class="snd" data-sl>Nghe chậm</button></div></div>` : `<p class="big">${vi}</p>`}<textarea style="min-height:84px" lang="en" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Câu tiếng Anh" placeholder="${dic ? 'Gõ câu bạn nghe được' : 'Viết theo cách của bạn'}"></textarea>`;
    const t = $('textarea', b); if (dic) { bindSnd(b, en); Voice.say(en); }
    const go = () => {
      if (!t.value.trim()) return t.focus(); const r = align(en, t.value), ok = same(en, t.value) || r.score >= .9; t.blur(); t.disabled = true; c.clear();
      const tip = lint(t.value.replace(/[^.!?]$/, '$&.')).filter(x => !/Viết hoa/.test(x))[0];
      if (!ok && !dic && r.score >= .45 && !tip) { // có thể là cách nói khác: cho người học tự đối chiếu
        b.append(el(`<div class="card stack"><p class="mut">Câu mẫu</p><p class="big">${en} ${say$(en)}</p><p class="sm mut">Một ý có nhiều cách nói. So với câu của bạn, nghĩa có giống không?</p></div>`)); Voice.say(en);
        c.btn('Nghĩa giống, tính đúng', () => c.done(true, { free: true })); c.btn('Khác, để làm lại', () => c.done(false, { ans: en, got: t.value }), 'alt'); return;
      }
      c.done(ok, { ans: ok && r.score === 1 ? '' : words(en, r), note: tip ? esc(tip) : '', got: t.value }); if (!dic) Voice.say(en);
    };
    c.btn('Kiểm tra', go); t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; if (!dic) dictate(t, c.live);
  },
  /* Nói theo mẫu */
  speak(b, { en, vi }, c) {
    b.innerHTML = `<p class="kick">Đọc to câu này</p><div class="card stack c"><p class="big" data-w>${en}</p><p class="mut">${vi}</p>${sndBtns}</div><div data-m></div>`; let tok = 0;
    /* đọc mẫu xong thì micro tự bật */
    const lead = slow => { const k = ++tok; if (Voice.cur) Voice.cur.drop(); Voice.say(en, slow).then(() => { if (k === tok && c.live() && P.mic) mb.start(); }); };
    $('[data-s]', b).onclick = () => lead(false); $('[data-sl]', b).onclick = () => lead(true);
    const mb = micBox($('[data-m]', b), c, alts => {
      let best = null; for (const a of alts) { const r = align(en, a); if (!best || r.score > best.score) best = { ...r, said: a }; }
      $('[data-w]', b).innerHTML = words(en, best); const ok = best.score >= .75; if (ok) { P.n.spoke++; }
      const n = best.near[0]; return { ok, msg: `Máy nghe được: “${esc(best.said)}”.` + (n ? ` Nhớ bật âm cuối của <b>${n[0]}</b>, máy đang nghe thành “${esc(n[1])}”.` : '') };
    }, () => { P.n.spoke++; }, en, () => lead(false)); lead(false);
  },
  /* Ghép cặp Anh - Việt */
  match(b, { pairs, kick }, c) {
    const L = shuf(pairs.map((p, i) => [i, p[0]])), R = shuf(pairs.map((p, i) => [i, p[1]])); let a = null, left = pairs.length, miss = 0; const wrong = new Set();
    b.innerHTML = `<p class="kick">${kick || 'Ghép từ với nghĩa'}</p><div class="grid2">${L.map((x, i) => `<button class="opt" data-l="${x[0]}">${x[1]}</button><button class="opt" data-r="${R[i][0]}">${R[i][1]}</button>`).join('')}</div>`;
    b.onclick = e => {
      const x = e.target.closest('.opt'); if (!x || x.classList.contains('off')) return; if (x.dataset.l) Voice.say(pairs[x.dataset.l][0]);
      if (!a || (a.dataset.l != null) === (x.dataset.l != null)) { if (a) a.classList.remove('sel'); a = x; x.classList.add('sel'); return; }
      const ok = (a.dataset.l ?? a.dataset.r) === (x.dataset.l ?? x.dataset.r); a.classList.remove('sel');
      if (ok) { a.classList.add('off'); x.classList.add('off'); burst(x, 7); sfx('ok', pairs.length - left + 1); buzz(); if (!--left) c.done(miss <= 1, { free: miss > 1, miss: [...wrong].map(i => pairs[i]) }); } else { miss++; wrong.add(+(a.dataset.l ?? x.dataset.l)); sfx('no'); buzz('no'); const y = a; [x, y].forEach(z => { z.classList.add('n'); setTimeout(() => z.classList.remove('n'), 400); }); } a = null;
    };
  },
  /* Viết tự do, chấm bằng luật ngay trên máy */
  essay(b, { w }, c) {
    b.innerHTML = `<p class="kick">Viết tự do</p><p class="big">${w[0]}</p><textarea lang="en" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Bài viết"></textarea><p class="sm mut">Thử dùng: ${w[1].map(x => `<b>${x}</b>`).join(', ')}</p><div data-o></div>`;
    const t = $('textarea', b), o = $('[data-o]', b); let tries = 0;
    const go = () => {
      const s = t.value.trim(), n = toks(s).length; if (n < 6) { toast('Viết thêm chút nữa nhé, ít nhất 6 từ.'); return t.focus(); }
      tries++; const e = lint(s), miss = w[1].filter(x => !s.toLowerCase().includes(x.toLowerCase())); t.blur(); c.clear();
      o.innerHTML = `<div class="stack"><div class="card stack"><h3>${e.length ? 'Nên sửa' : 'Không thấy lỗi thường gặp nào'}</h3>${e.length ? `<ul class="note">${e.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${miss.length ? `<p>Chưa dùng: <b>${miss.join(', ')}</b></p>` : ''}<p class="sm mut">Máy chỉ bắt được lỗi phổ biến, không thay được giáo viên.</p></div><div class="card stack"><div class="row sp"><h3>Bài mẫu</h3>${say$(w[2], 'Nghe')}</div><p>${w[2]}</p></div></div>`;
      o.scrollIntoView({ block: 'start', behavior: 'smooth' });
      if (e.length && tries < 3) c.btn('Sửa rồi kiểm lại', () => { t.focus(); c.clear(); c.btn('Kiểm tra', go); }, 'alt'); c.btn('Xong', () => c.next());
    }; c.btn('Kiểm tra', go); dictate(t, c.live);
  }
};
/** Tô màu từng từ theo kết quả so khớp */
function words(en, r) { let i = 0; return en.split(' ').map(w => { const n = toks(w).length, ok = r.hit.slice(i, i + n).every(Boolean); i += n; return `<span class="wd ${ok ? 'y' : 'n'}">${w}</span>`; }).join(' '); }
/** Nút micro của bài đọc to. Có nhận dạng thì chấm, không thì ghi âm để tự nghe lại.
    again: đọc lại mẫu rồi tự nghe tiếp sau một lần chưa đạt. Trả về { start }. */
function micBox(box, c, judge, selfOk, prompt, again) {
  let n = 0, rec = null, fail = 0, bypass = !Voice.canHear();
  box.innerHTML = `<button class="mic" aria-label="Bấm để nói">${ico('mic')}</button><p class="c mut" data-t style="margin-top:10px">${bypass ? 'Bấm để ghi âm, rồi nghe lại và tự so với mẫu' : P.mic ? 'Nghe mẫu xong, micro sẽ tự bật' : 'Bấm rồi nói'}</p><div data-r class="stack" style="margin-top:10px"></div>`;
  const m = $('.mic', box), t = $('[data-t]', box), r = $('[data-r]', box), on = v => m.classList.toggle('on', v);
  c.btn('Bây giờ không tiện nói', () => c.next(), 'txt');
  const res = alts => {
    const v = judge(alts); n++;
    if (v.ok || n >= 3) { t.textContent = ''; c.clear(); c.done(true, { free: !v.ok, hd: v.ok ? '' : 'Đã luyện 3 lần', note: v.msg + (v.ok ? '' : ' Câu này khó, lần sau luyện tiếp nhé.') }); }
    else { t.innerHTML = v.msg + (P.mic ? ' Nghe lại mẫu rồi nói lần nữa nhé.' : ' Thử lại nhé.'); if (P.mic) setTimeout(() => { if (c.live() && !Voice.cur) again(); }, 1800); }
  };
  const start = async () => {
    if (bypass || !c.live()) return; if (Voice.cur) return Voice.cur.stop(); on(true); t.textContent = 'Đang nghe, bạn nói đi…'; let alts;
    try { alts = await Voice.hear(p => { t.textContent = p; }, prompt); }
    catch (e) {
      if (!c.live()) return; on(false);
      if (/no-speech|timeout|no-match|cancel|aborted/.test(e)) t.textContent = 'Bấm micro rồi nói.';
      else if (/not-allowed|perm/.test(e)) { const soft = IOSW && Voice.deny < 2; t.textContent = soft ? 'Bấm micro rồi nói.' : 'App chưa được dùng micro. Bật quyền micro trong cài đặt máy.'; if (!soft) other(); }
      else { t.textContent = 'Máy chưa nhận dạng được lúc này. Bấm micro để thử lại.'; if (++fail > 1) other(); }
      return;
    }
    if (c.live()) { on(false); res(alts); }
  };
  /* lối phụ, chỉ hiện khi nhận dạng không chạy */
  const other = () => { if (r.firstChild) return; const b = el('<button class="btn alt">Ghi âm rồi tự nghe lại</button>'); b.onclick = () => { bypass = true; r.innerHTML = ''; record(); }; r.append(b); };
  const self = url => { m.innerHTML = ico('mic'); on(false); t.textContent = 'Nghe lại rồi so với giọng mẫu'; r.innerHTML = ''; const a = el('<audio controls style="width:100%"></audio>'); a.src = url; r.append(a); a.play().catch(() => {}); c.clear(); c.btn('Nghe ổn rồi', () => { selfOk(); c.done(true, { free: true }); }); };
  const record = async () => {
    if (rec) { const x = rec; rec = null; return self(await x.stop()); }
    try { rec = await Voice.record(); if (!c.live()) { rec.stop(); return; } on(true); m.innerHTML = ico('stop'); t.textContent = 'Đang ghi. Bấm để dừng.'; const me = rec; rec.end.then(u => { if (rec === me) { rec = null; self(u); } }); }
    catch (e) { t.textContent = 'Không mở được micro. Hãy đọc to theo mẫu rồi bấm tiếp.'; c.clear(); c.btn('Tôi đã đọc to', () => { selfOk(); c.done(true, { free: true }); }); }
  };
  m.onclick = () => bypass ? record() : start(); return { start };
}
/** Nút nói thay cho gõ: nhận dạng rồi viết vào ô */
function dictate(box, live) {
  if (!Voice.canHear()) return; const b = el(`<button class="btn alt">${ico('mic')}<span>Nói thay vì gõ</span></button>`), l = b.lastChild; box.after(b);
  b.onclick = async () => {
    if (box.disabled) return; if (Voice.cur) return Voice.cur.stop(); const old = box.value.trim(), put = x => { if (box.disabled) return; const p = old && !/[.!?]$/.test(old) ? old + '.' : old; box.value = (p ? p + ' ' : '') + cap(x); }; l.textContent = 'Đang nghe…';
    try { const a = await Voice.hear(put); if (live() && !box.disabled) { put(a[0]); if (!/[.!?]$/.test(box.value)) box.value += /^(do|does|did|is|are|was|were|can|could|would|will|what|where|when|why|who|how|have|has)\b/i.test(a[0]) ? '?' : '.'; } }
    catch (e) { if (live() && e !== 'cancel') toast(/not-allowed|perm/.test(e) ? 'App chưa được dùng micro.' : 'Chưa nghe rõ. Bấm nút rồi nói lại nhé.'); } l.textContent = 'Nói tiếp';
  };
}
/* ---------- Soạn bài tự động từ giáo trình ---------- */
const VOCAB = []; UNITS.forEach(u => u.v.forEach((w, i) => VOCAB.push({ k: u.id + ':' + i, w, tr: /^[ab]\d/.test(u.id) ? u.lv : u.id.slice(0, 2) })));
BANK.forEach(b => b.w.forEach(w => { if (!VOCAB.some(x => x.w[0] === w[0])) VOCAB.push({ k: 'b:' + w[0], w, tr: b.tr }); }));
const part = s => s.toLowerCase().split(/, /), clash = (a, b) => part(a[1]).some(x => part(b[1]).some(y => x === y || x.length > 2 && y.length > 2 && (x.includes(y) || y.includes(x))));
const others = (w, f, n = 2) => { const out = [], me = VOCAB.find(x => x.w === w || x.w[0] === w[0]), near = me ? VOCAB.filter(x => x.tr === me.tr) : VOCAB; for (const x of shuf(near)) { const v = f(x.w); if (x.w[0] !== w[0] && !clash(x.w, w) && v !== f(w) && !out.includes(v) && !/^\W*$/.test(v)) out.push(v); if (out.length === n) break; } return out; };
const wordEx = {
  vi: (w, k) => ({ t: 'mcq', wd: w, kick: 'Từ này nghĩa là gì?', q: w[0], opts: [w[1], ...others(w, x => x[1])], say: w[0], k }),
  en: (w, k) => ({ t: 'mcq', wd: w, kick: 'Tiếng Anh nói thế nào?', q: w[1], opts: [w[0], ...others(w, x => x[0])], sayAns: w[0], k }),
  hear: (w, k) => ({ t: 'mcq', wd: w, kick: 'Bạn nghe thấy từ nào?', big: 1, say: w[0], opts: [w[0], ...others(w, x => x[0])], k }),
  gap: (w, k) => w[5] ? { t: 'type', wd: w, kick: 'Điền từ còn thiếu', q: w[2].replace(new RegExp('\\b' + w[5].replace(/[-]/g, '\\-') + '\\b'), '___'), vi: w[3] || w[1], ans: w[5], full: w[2], k } : wordEx.en(w, k)
};
const STEPS = [
  ['Vocab', 'word', u => { const k = i => u.id + ':' + i, out = []; [[0, 1, 2, 3], [4, 5, 6, 7]].forEach(g => { g.forEach(i => out.push({ t: 'card', w: u.v[i] })); g.forEach((i, j) => out.push(wordEx[['vi', 'hear', 'en', 'vi'][j]](u.v[i]))); out.push({ t: 'match', pairs: g.map(i => u.v[i]) }); }); pick([0, 1, 2, 3, 4, 5, 6, 7], 3).forEach(i => out.push(wordEx.gap(u.v[i]))); return out; }],
  ['Grammar', 'gram', u => [{ t: 'info', h: u.g[0], li: u.g[1] }, ...u.q.map(q => ({ t: 'mcq', kick: 'Chọn từ đúng', q: q[0], opts: q[1], note: q[2] })), ...pick([...u.s, ...u.v.map(w => [w[2], w[3]])].filter(s => { const n = s[0].split(' ').length; return n >= 4 && n <= 10; }), 4).map(s => ({ t: 'order', en: s[0], vi: s[1] }))]],
  ['Listening', 'read', u => { const q = u.r.q; return [...q.slice(0, 2).map(x => ({ t: 'mcq', kick: `Nghe bài “${u.r.t}”, chưa xem chữ`, big: 1, say: u.r.x, sv: u.r.v, st: u.r.t, q: x[0], opts: x[1] })), { t: 'mcq', kick: `Đọc bài “${u.r.t}”. Chạm vào từ để nghe và xem nghĩa`, pass: u.r.x, sv: u.r.v, q: q[2][0], opts: q[2][1] }, ...pick([...u.s, ...u.v.map(w => [w[2], w[3]])].filter(s => s[0].split(' ').length <= 8), 3).map(s => ({ t: 'write1', mode: 'dic', en: s[0], vi: s[1] }))]; }],
  ['Dialogue', 'chat', null],
  ['Speaking', 'pen', u => [...u.s.slice(0, 4).map(s => ({ t: 'speak', en: s[0], vi: s[1] })), ...pick(u.v.map(w => [w[2], w[3]]), 2).map(s => ({ t: 'write1', mode: 'tr', en: s[0], vi: s[1] })), { t: 'essay', w: u.w }]]
];
function startStep(u, i) {
  if (u.gen) { const l = GSTEP[i](u); if (l) return play([...l, ...extra_(i, u.lv, 2, i ? null : u.w)], { title: STEPS[i][0], adapt: true, onEnd: acc => finish(u, i, acc) }); u.d = chat(u.tr); }
  if (i === 3) return talk(u);
  play([...STEPS[i][2](u), ...extra_(i, u.lv, 3, i ? null : u.v), ...mix(2, trOf())], { title: STEPS[i][0], adapt: true, onEnd: acc => finish(u, i, acc) });
}
function finish(u, i, acc) {
  const st = acc >= .9 ? 3 : acc >= .7 ? 2 : 1, d = P.done[u.id] = P.done[u.id] || [0, 0, 0, 0, 0], first = !d[i]; d[i] = Math.max(d[i], st);
  if (i === 0) (u.ks || u.v.map((_, j) => u.id + ':' + j)).forEach(k => { learn(k); if (KNOWN.has(word(k)) && P.srs[k][0] < 3) P.srs[k] = [3, day() + BOX[3]]; });
  if (i === 3) { quest(); P.q.npc++; if (first) P.n.npc++; }
  const cb = i === 3 ? 0 : Math.round(P5 * bless('combo')), xp0 = (first ? 20 : 10) + st * 3, bo = P.pet.bst > 0 ? 2 : 1, xp = (xpUp(xp0) + cb) * bo, xb = blessN('bone'), bone = (first ? 4 : 1) * st + xb, rw = [...gain(xp, bone), ...blessAfter(), ...Plan.tick('step')], nx = d.findIndex(x => !x); if (first && nx < 0) { rw.unshift(['🎁', `Rương quà xong bài: ${gift(2).join(', ')}`]); save(); }
  if (bo > 1) { P.pet.bst--; rw.push(['⚡', `Nhân đôi XP, còn ${P.pet.bst} chặng`]); }
  if (xp > xp0 || xb) rw.push(['🌟', `Cún chúc phúc: ${[xp / bo > xp0 ? `+${Math.round(xp / bo - xp0)} XP` : '', xb ? `+${xb} xương` : ''].filter(Boolean).join(', ')}`]); save();
  endScreen({ h: st === 3 ? 'Xuất sắc!' : st === 2 ? 'Làm tốt lắm!' : 'Xong rồi!', sub: `${u.en}: ${STEPS[i][0]}`, st, xp, bone, rw, next: nx >= 0 ? [`Tiếp: ${STEPS[nx][0]}`, () => startStep(u, nx)] : (() => { const n = nextStep(); return n ? [`Bài mới: ${n[0].en}`, () => startStep(...n)] : null; })() });
}
/** Màn tổng kết: hiện dần từng phần, nút bấm chỉ xuất hiện sau cùng để không bấm nhầm */
function endScreen({ h, sub, st, head = '', xp, bone, rw = [], next, again, againT = 'Chơi lại', big, rank, good = true }) {
  const root = el(`<div class="play endv"><div class="rays${good ? '' : ' dim_'}"></div><div class="stage"><div class="c" style="align-content:center">${trio(st === 1 || !good ? 'hi' : 'yay', 'ep')}${st ? `<div class="sts" aria-label="${st} trên 3 sao">${[0, 1, 2].map(i => `<span class="${i < st ? 'on' : ''}">⭐</span>`).join('')}</div>` : ''}${rank ? `<div class="row rkr"><span class="rk rk${rank}" aria-label="Hạng ${rank}">${rank}</span><div><span class="num_">0</span><div class="mut">${big[1]}</div></div></div>` : ''}${head}<h1>${h}</h1><p class="mut">${sub}</p><div class="row ern"><span class="stat">${coinI()} +<span data-x>0</span> XP</span><span class="stat">🦴 +${bone}</span></div><div class="stack rws">${rw.map(r => `<div class="card row"><span style="font-size:26px">${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div></div></div><div class="foot"><div></div></div></div>`);
  const f = $('.foot div', root), live = () => root.isConnected, at = (ms, fn) => setTimeout(() => { if (live()) fn(); }, T_(ms)), roll = (e, to, ms) => { if (!T_(1) || to < 1) { e.textContent = to; return; } const t0 = performance.now(); let was = -1; const go = t => { if (!live()) return; const v = Math.round(to * Math.min(1, (t - t0) / ms)); if (v !== was) { e.textContent = v; was = v; if (v % Math.ceil(to / 14) === 0) sfx('count'); } if (v < to) requestAnimationFrame(go); }; requestAnimationFrame(go); };
  const quit = fn => { root.remove(); playing = null; fn(); }, add = (t, fn, c = '') => { const b = el(`<button class="btn ${c}">${t}</button>`); b.onclick = () => { sfx('tap'); quit(fn); }; f.append(b); };
  let ready = false; playing = { leave: () => { if (ready) quit(render); }, end: 1 }; $('#app').append(root); Music.play('');
  let t = 150; at(t, () => { if (!rank) { sfx(good ? 'win' : 'over'); } buzz('big'); favs().forEach((id, k) => setTimeout(() => dogSnd(good && st !== 1 ? ['howl', 'love', 'arf'][k] : 'aww', id), T_(k * 420))); $$('.trio .pup', root).forEach(p => burst(p, 14)); });
  if (st) $$('.sts .on', root).forEach((e, i) => at(t += 330, () => { e.classList.add('go'); sfx('item', i); burst(e, 9); })); if (rank) { at(t += 250, () => roll($('.num_', root), big[0], 750)); at(t += 1000, () => { $('.rk', root).classList.add('go'); sfx('stamp'); buzz('big'); burst($('.rk', root), 18); }); }
  at(t += 450, () => { $('.ern', root).classList.add('go'); sfx('coin'); roll($('[data-x]', root), xp, 600); }); $$('.rws>*', root).forEach((e, i) => at(t += 380, () => { e.classList.add('go'); sfx(/🎁|🏆/.test(e.textContent) ? 'chest' : 'item', i + 2); burst(e, 8); e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }));
  at(t += 700, () => { mood(); if (next) add(...next); if (again) add(againT, again, next ? 'alt' : ''); add('Về trang chính', render, next || again ? 'alt' : ''); f.classList.add('late'); setTimeout(() => { ready = true; f.classList.remove('late'); }, T_(450)); });
}
/* ---------- Đối đáp với NPC ---------- */
function talk(u, free) {
  let mood_n = 0; const d = u.d, sx = voxFor(d), pit = 1; const HM = 5 + blessN('heart'); let listen = null, i = 0, hearts = HM, miss = 0, hide = !!free, dead = false;
  const root = el(`<div class="play"><header><button class="ib" aria-label="Thoát">${ico('x')}</button><div class="grow"><b class="hd">${d.n}</b><div class="sm mut" data-m aria-live="polite"></div></div><button class="chip" aria-pressed="${hide}" data-h>Tự nói</button></header><div class="stage"><div class="chat"></div></div><div class="foot"><div></div></div></div>`);
  $('#app').append(root); const chat = $('.chat', root), st = $('.stage', root), f = $('.foot div', root);
  const quit = () => { dead = true; if (Voice.cur) Voice.cur.drop(); Voice.stop(); root.remove(); playing = null; Snd.quiet = false; }, leave = async () => { if (await ask(`Dừng nói chuyện với ${d.n}?`, 'Dừng')) { quit(); render(); } };
  $('.ib', root).onclick = leave; playing = { leave }; mood(); $('[data-h]', root).onclick = e => { hide = !hide; e.currentTarget.setAttribute('aria-pressed', hide); if (Voice.cur) Voice.cur.drop(); if (begun && i < d.t.length) { reply(); if (hide && P.mic && listen) listen(); } }; let begun = false;
  const face = () => { $('[data-m]', root).textContent = `${'❤️'.repeat(hearts)}${'🤍'.repeat(Math.max(0, HM - hearts))}`; $('[data-m]', root).setAttribute('aria-label', `Thiện cảm ${hearts} trên ${HM}`); }, down = () => { st.scrollTop = st.scrollHeight; };
  const put = h => { const x = el(h); chat.append(x); down(); return x; };
  /* mở đầu: bạn là ai, ai nói trước, phải làm gì */
  const open = () => {
    face(); const c0 = put(`<div class="card stack tk0"><div class="c"><span class="tkf">${d.e}</span><h2>${d.n}</h2></div><div class="tks"><b>Tình huống</b><p>${d.c}</p></div><ol><li>${d.n} nói trước. Bạn nghe và đọc câu đó.</li><li>Đến lượt bạn, chọn câu trả lời hợp nhất ở dưới màn hình.</li><li>Chọn đúng thì câu chuyện đi tiếp, sai thì mất một tim và có gợi ý.</li></ol><p class="sm mut">Có ${d.t.length} lượt. Muốn khó hơn, bật “Tự nói” ở góc trên để tự trả lời bằng giọng nói.</p></div>`);
    const go = () => { if (begun || dead) return; begun = true; c0.remove(); put(`<div class="card sm"><b>Tình huống:</b> ${d.c}</div>`); npc(); }; f.innerHTML = ''; add('Bắt đầu trò chuyện', () => { sfx('power'); go(); }); st.scrollTop = 0; if (!T_(1)) go();
  };
  function npc() {
    const t = d.t[i], x = put(`<div class="npc"><span class="fa">${d.e}</span><button class="bub"><div>${t[0]} <span class="rb">${ico('snd')}</span></div><div class="sm mut" hidden>${t[1]}</div></button></div>`);
    $('.bub', x).onclick = () => { $('.mut', x).hidden = false; if (WPop.on) return; Voice.say(t[0], false, pit, sx); down(); }; reg(t[0], t[1]); if (t[4]) [t[2][0], ...t[3].map(z => z[0]), ...t[2].slice(1)].forEach((z, k) => reg(z, t[4][k] || t[4][0])); reply(); { const at = i; late(() => Voice.say(t[0].replace(/^\.\.\. /, ''), false, pit, sx)).then(() => { if (!dead && at === i && hide && P.mic && listen && !Voice.cur) listen(); }); }
    if (!i) put(`<p class="sm mut c">${hide ? 'Trả lời bằng giọng nói hoặc gõ vào ô bên dưới.' : 'Chọn một câu bên dưới để trả lời.'} Chạm vào lời thoại để nghe lại và xem nghĩa.</p>`);
  }
  function good(text) { burst(put(`<div class="bub me">${esc(text)}</div>`), 9); sfx('ok', mood_n = Math.min(6, mood_n + 1)); buzz('ok'); f.innerHTML = ''; const go = () => { if (dead) return; i++; if (i < d.t.length) npc(); else { quit(); const acc = Math.max(0, 1 - miss / d.t.length * .6); if (u.end) return u.end(acc); if (u.once) { quest(); P.q.npc++; P.n.npc++; const rw = [...gain(12, 3), ...Plan.tick('npc')]; save(); endScreen({ h: 'Đối đáp tốt lắm!', sub: `${d.n} đã chào tạm biệt bạn`, st: acc >= .9 ? 3 : acc >= .7 ? 2 : 1, xp: 12, bone: 3, rw, next: ['Thêm một đoạn nữa', meet] }); } else finish(u, 3, acc); } }; let went = false; const once = () => { if (!went) { went = true; go(); } }; if (hide) setTimeout(once, 500); else { add('Tiếp', once, 'alt'); Promise.race([Voice.say(text), new Promise(k => setTimeout(k, 1200 + text.length * 75))]).then(() => setTimeout(once, 250)); } }
  function bad(text, why) { miss++; mood_n = 0; sfx('no'); buzz('no'); hearts = Math.max(1, hearts - 1); face(); put(`<div class="bub me x">${esc(text)}</div>`); put(`<div class="card sm"><b>Gợi ý:</b> ${why}</div>`); reply(); }
  function judge(alts) {
    const t = d.t[i]; let best = [0]; for (const a of alts) { t[2].forEach(g => { const s = align(g, a).score; if (s > best[0]) best = [s, 1, g, '', a]; }); t[3].forEach(g => { const s = align(g[0], a).score; if (s > best[0] + .02) best = [s, 0, g[0], g[1], a]; }); }
    const said = best[4] || alts[0];
    if (best[1] && best[0] >= .5) { if (best[0] < .95) put(`<div class="card sm">Cách nói mẫu: <b>${best[2]}</b> ${say$(best[2])}</div>`); good(said); } else if (best[1] === 0 && best[0] >= .85) bad(said, best[3]);
    else { put(`<div class="bub me x">${esc(said)}</div>`); const e = lint(said.charAt(0).toUpperCase() + said.slice(1).replace(/[^.!?]$/, '$&.'))[0]; put(`<div class="card stack sm"><p>${e ? '<b>Lỗi:</b> ' + esc(e) : 'Câu này khác mẫu nên máy không chấm được.'} Có thể nói: <b>${t[2][0]}</b> ${say$(t[2][0])}</p></div>`); f.innerHTML = ''; add('Câu của tôi cũng hợp lý', () => good(said)); add('Thử lại', () => { reply(); if (P.mic && listen) listen(); }, 'alt'); }
  }
  const add = (t, fn, c = '') => { const b = el(`<button class="btn ${c}">${t}</button>`); b.onclick = fn; f.append(b); return b; };
  function reply() {
    const t = d.t[i]; f.innerHTML = ''; listen = null; if (!hide) f.append(el(`<div class="row sp trk"><b class="trn">Đến lượt bạn: chọn câu trả lời</b>${trAllBtn}</div>`));
    if (!hide) shuf([[t[2][0], ''], ...t[3]]).forEach(o => { const b = el(`<button class="opt">${o[0]}</button>`); b.onclick = () => { if (f.dataset.k) return; f.dataset.k = 1; $$('.opt', f).forEach(x => x.classList.add(x === b ? (o[1] ? 'n' : 'y') : 'dim')); setTimeout(() => { delete f.dataset.k; if (dead) return; if (o[1]) bad(o[0], o[1]); else good(o[0]); }, 320); }; f.append(b); });
    else {
      const can = Voice.canHear(), r = el(`<div class="row"><input class="grow" lang="en" autocomplete="off" aria-label="Câu trả lời" placeholder="${can ? 'Hoặc gõ câu trả lời' : 'Trả lời bằng tiếng Anh'}"><button class="ib" style="background:var(--soft)" aria-label="Gửi">${ico('go')}</button></div>`), inp = $('input', r), send = () => { const s = inp.value.trim(); if (s) { if (Voice.cur) Voice.cur.drop(); judge([s]); } };
      $('button', r).onclick = send; inp.onkeydown = e => { if (e.key === 'Enter') send(); };
      if (can) {
        const w = el(`<div class="c"><button class="mic" style="width:76px;height:76px" aria-label="Nói">${ico('mic')}</button><p class="mut" style="margin-top:6px">${P.mic ? 'Nghe xong, micro sẽ tự bật' : 'Bấm rồi nói'}</p></div>`), m = $('.mic', w), l = $('p', w); f.append(w);
        listen = m.onclick = async () => {
          if (Voice.cur) return Voice.cur.stop(); m.classList.add('on'); l.textContent = 'Đang nghe, bạn nói đi…';
          try { const a = await Voice.hear(p => { l.textContent = p; }); if (!dead && f.contains(w)) { P.n.spoke++; judge(a); } }
          catch (e) { m.classList.remove('on'); if (!dead) l.textContent = /not-allowed|perm/.test(e) && (!IOSW || Voice.deny > 1) ? 'App chưa được dùng micro. Bật quyền trong cài đặt máy.' : 'Bấm micro rồi nói.'; }
        };
      }
      f.append(r);
      add('Xem gợi ý', () => { hide = false; $('[data-h]', root).setAttribute('aria-pressed', false); reply(); }, 'txt');
    }
    requestAnimationFrame(down);
  }
  open();
}
