/* Các màn chính: đăng nhập, chọn trình độ, học, ôn, chơi, trò chuyện, hồ sơ */
'use strict';
let tab = 'home', showOld = false, upd = null;
/** Mức kế tiếp nếu đã đi hết hai vòng từ mới của mức này */
const upLevel = () => { const t = trOf(), i = LV.indexOf(t); return i >= 0 && i < 3 && isDone(`${t.toLowerCase()}~${themes[t].length * 2 - 1}`) ? LV[i + 1] : ''; };
const app = $('#app');
const setTheme = () => {
  const t = P ? P.theme : 'auto', r = document.documentElement; if (t === 'auto') delete r.dataset.t; else r.dataset.t = t;
  const dark = t === 'dark' || t === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches; if (Nat.post) Nat.post({ c: 'bar', dark });
};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', setTheme);
/* ---------- Đăng nhập ---------- */
function auth(mode) {
  const names = Object.keys(Auth.users()); mode = mode || (names.length ? 'in' : 'up');
  const T = { in: ['Mừng bạn quay lại', 'Đăng nhập'], up: ['Học tiếng Anh cùng Cún Pro', 'Tạo tài khoản'], re: ['Đặt lại mật khẩu', 'Lưu mật khẩu mới'] }[mode];
  app.innerHTML = `<form class="auth"><div style="width:150px;margin:0 auto">${puppy('hi', '')}</div><div class="c stack"><h1>${T[0]}</h1>${mode === 'up' ? '<p class="mut">Nói được tiếng Anh trong đời sống và công việc. Không cần mạng.</p>' : ''}</div>
  <label>Tên đăng nhập<input name="u" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" required value="${mode !== 'up' && names.length === 1 ? esc(names[0]) : ''}"></label>
  ${mode === 're' ? '<label>Mã khôi phục 8 số<input name="c" inputmode="numeric" required></label>' : ''}
  <label>${mode === 're' ? 'Mật khẩu mới' : 'Mật khẩu'}<input name="p" type="password" autocomplete="${mode === 'in' ? 'current' : 'new'}-password" required></label>
  <p class="err" role="alert"></p><button class="btn">${T[1]}</button>
  ${mode === 'in' ? '<button type="button" class="btn alt" data-go="up">Tạo tài khoản mới</button><button type="button" class="btn txt" data-go="re">Quên mật khẩu</button>' : `<button type="button" class="btn txt" data-go="in">${mode === 'up' ? 'Tôi đã có tài khoản' : 'Quay lại đăng nhập'}</button>`}
  ${mode === 'up' ? '<p class="sm mut c">Tài khoản và tiến độ chỉ lưu trên máy này.</p>' : ''}</form>`;
  $$('[data-go]').forEach(b => b.onclick = () => auth(b.dataset.go));
  $('form').onsubmit = async e => {
    e.preventDefault(); const f = e.target, er = $('.err', f), b = $('.btn', f); er.textContent = ''; b.disabled = true;
    try {
      if (mode === 'up') { const r = await Auth.register(f.u.value, f.p.value); open_(r.u); sheet(`<h2>Mã khôi phục của bạn</h2><p>Dùng mã này khi quên mật khẩu. Hãy chụp màn hình hoặc ghi lại, app sẽ không hiện lại lần nữa.</p><div class="code">${r.code}</div><button class="btn">Tôi đã lưu mã</button>`, (v, c) => { v.dataset.lock = 1; $('.btn', v).onclick = () => { c(); onboard(); }; }); }
      else { open_(mode === 'in' ? await Auth.login(f.u.value, f.p.value) : await Auth.reset(f.u.value, f.c.value, f.p.value)); start(); }
    } catch (x) { er.textContent = typeof x === 'string' ? x : 'Có lỗi khi xử lý. Thử lại nhé.'; if (typeof x !== 'string') console.error(x); }
    b.disabled = false;
  };
}
/* ---------- Chọn trình độ ---------- */
function onboard() {
  setTheme();
  app.innerHTML = `<div class="wrap stack l" style="padding-bottom:32px"><div><h1>Bạn đang ở mức nào?</h1><p class="mut">Mức theo khung châu Âu CEFR, kèm điểm TOEIC Nghe–Đọc tương ứng để dễ hình dung. Đổi lại lúc nào cũng được.</p></div>
  <button class="btn" data-test>Làm bài xếp lớp (tối đa 16 câu)</button><div class="opts">${LV.map(l => `<button class="opt" data-l="${l}"><span class="row sp"><b class="hd" style="font-size:19px">${LEVELS[l].n}</b><span class="mut sm">${l} · TOEIC ${LEVELS[l].toeic}</span></span><span class="mut">${LEVELS[l].d}</span></button>`).join('')}</div></div>`;
  $$('[data-l]').forEach(b => b.onclick = () => goals(b.dataset.l)); $('[data-test]').onclick = () => placement(0);
}
function placement(n) {
  const l = LV[n]; let ok = 0; const w = EX.mcq;
  EX.place = (b, x, c) => w(b, x, { ...c, done(r, o) { if (r) ok++; c.done(r, { ...o, free: false }); } });
  play(PLACE[l].map(q => ({ t: 'place', kick: `Xếp lớp, phần ${n + 1}/4`, q: q[0], opts: q[1] })), { title: 'Xếp lớp', retry: false, onEnd: () => {
    if (ok >= 3 && n < 3) return placement(n + 1);
    const lv = l; app.innerHTML = `<div class="wrap stack l c"><div style="width:170px;margin:0 auto">${puppy('yay')}</div><div><p class="mut">Bạn nên bắt đầu từ</p><h1>${LEVELS[lv].n} (${lv})</h1></div><p>${LEVELS[lv].d}</p><p class="sm mut">Bài ngắn nên chỉ để chọn điểm bắt đầu, không phải kết quả TOEIC hay CEFR chính thức.</p><button class="btn">Bắt đầu ở mức này</button><button class="btn alt">Tự chọn mức khác</button></div>`;
    const [a, b] = $$('.btn'); a.onclick = () => goals(lv); b.onclick = onboard;
  } });
}
function goals(lv) {
  let tr = P.tr, g = P.goal;
  const draw = () => {
    app.innerHTML = `<div class="wrap stack l" style="padding-bottom:32px"><h1>Bạn muốn học gì trước?</h1><div class="opts">${TRACKS.map(t => `<button class="opt ${t.id === tr ? 'sel' : ''}" data-t="${t.id}">${t.ic} ${t.n}</button>`).join('')}</div><h2>Mỗi ngày học bao nhiêu?</h2><div class="opts">${[[20, 'Nhẹ nhàng', 'khoảng 5 phút'], [40, 'Vừa sức', 'khoảng 10 phút'], [80, 'Nghiêm túc', 'khoảng 20 phút']].map(x => `<button class="opt ${x[0] === g ? 'sel' : ''}" data-g="${x[0]}"><b>${x[1]}</b> <span class="mut">${x[2]}, ${x[0]} XP</span></button>`).join('')}</div><button class="btn">Bắt đầu học</button></div>`;
    $$('[data-t]').forEach(b => b.onclick = () => { tr = b.dataset.t; draw(); }); $$('[data-g]').forEach(b => b.onclick = () => { g = +b.dataset.g; draw(); });
    $('.wrap>.btn').onclick = () => { P.lv = lv; P.tr = tr; P.goal = g; P.flt = lv; save(); start(); };
  }; draw();
}
/* ---------- Khung chính ---------- */
const TABS = [['home', 'Học', 'home'], ['rev', 'Ôn tập', 'rep'], ['game', 'Chơi', 'game'], ['npc', 'Trò chuyện', 'chat'], ['me', 'Tôi', 'me']];
function start() { tab = 'home'; if (!P.lv) return onboard(); render(); setTimeout(() => { if (P && !playing && !Voice.ok() && !start.told) { start.told = 1; voiceHelp(); } }, 4000); }
function render() {
  if (!P) return auth(); setTheme(); const n = due().length;
  app.innerHTML = `<main class="wrap stack l"></main><nav class="tabs"><div>${TABS.map(t => `<button data-tab="${t[0]}"${t[0] === tab ? ' aria-current="page"' : ''}>${ico(t[2])}${t[1]}${t[0] === 'rev' && n ? `<span class="dot">${n > 99 ? '99+' : n}</span>` : ''}</button>`).join('')}</div></nav>`;
  $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); scrollTo(0, 0); }); VIEW[tab]($('main'));
}
const nextStep = () => { const u = road(trOf(), 1).next[0], d = P.done[u.id] || []; return [u, [0, 1, 2, 3, 4].findIndex(x => !d[x])]; };
const VIEW = {
  home(m) {
    const ph = PHRASES[day() % PHRASES.length], nx = nextStep(), tr = trOf(), R = road(tr), t = today(), h = new Date().getHours(), done = t >= P.goal;
    m.innerHTML = `<div class="row sp"><span class="stat" title="Chuỗi ngày">🔥 ${P.st}</span><button class="stat" data-shop style="min-height:44px">🦴 ${P.bone}</button><span class="stat">${t}/${P.goal} XP</span></div>
    <div class="hero"><div>${puppy(done ? 'yay' : h >= 23 || h < 5 ? 'zz' : 'hi')}</div><button class="say"><b>${ph[0]}${ico('snd')}</b><span class="mut">${ph[1]}</span></button></div>
    <div class="meter" role="progressbar" aria-label="Mục tiêu hôm nay" aria-valuenow="${t}" aria-valuemax="${P.goal}" style="margin-top:-20px"><i style="width:${Math.min(100, t / P.goal * 100)}%"></i></div>
    ${upd ? `<button class="card row" data-up style="text-align:left"><span style="font-size:26px">✨</span><span class="grow"><b>Có bản ${esc(upd.name)}</b><br><span class="mut sm">Chạm để cập nhật, tiến độ được giữ nguyên</span></span>${ico('go')}</button>` : ''}
    <button class="btn" data-next>${ico('go')}<span>${STEPS[nx[1]][0]}: ${nx[0].vi}</span></button>
    ${upLevel() ? `<button class="card row" data-lvup style="text-align:left"><span style="font-size:26px">🎓</span><span class="grow"><b>Bạn đã học hết từ mới của mức ${tr}</b><br><span class="mut sm">Sang mức ${upLevel()}, hoặc ở lại để ôn với câu mới</span></span>${ico('go')}</button>` : ''}
    <div class="stack"><div class="chips" aria-label="Lộ trình">${TRACKS.map(x => `<button class="chip" data-tr="${x.id}" aria-pressed="${x.id === P.tr}">${x.ic} ${x.n}</button>`).join('')}</div>
    ${P.tr === 'gt' ? `<div class="chips" aria-label="Trình độ">${LV.map(l => `<button class="chip" data-lv="${l}" aria-pressed="${l === (P.flt || P.lv)}">${l} ${LEVELS[l].n}</button>`).join('')}</div>` : ''}</div>
    ${R.old.length ? `<button class="btn alt" data-old>${showOld ? 'Ẩn' : 'Xem lại'} ${R.old.length} bài đã xong</button>` : ''}
    <div class="stack">${[...(showOld ? R.old : []), ...R.next].map(u => { const d = P.done[u.id] || []; return `<section class="card unit"><div class="row"><span class="em">${u.ic}</span><div class="grow"><h3>${u.no}. ${u.vi}</h3><p class="mut sm">${u.en}</p></div></div><div class="path"><svg viewBox="0 0 400 62" preserveAspectRatio="none" aria-hidden="true"><path d="M0 36C40 36 60 24 100 24S160 36 200 36 260 24 300 24 360 36 400 36"/></svg>${STEPS.map((s, i) => `<button class="node ${d[i] ? 'done' : nx[0].id === u.id && nx[1] === i ? 'next' : ''}" data-u="${u.id}" data-i="${i}"><span class="tb">${ico(s[1])}</span>${s[0]}<span class="stars"${d[i] ? ` aria-label="${d[i]} sao"` : ''}>${d[i] ? '★'.repeat(d[i]) : ''}</span></button>`).join('')}</div></section>`; }).join('')}</div><p class="mut c">Học tới đâu, bài mới hiện ra tới đó. Từ và câu cũ sẽ quay lại đúng lúc sắp quên.</p>`;
    $('.say', m).onclick = () => Voice.say(ph[0]); $('[data-shop]', m).onclick = shop; $('[data-next]', m).onclick = () => startStep(...nx); const ob = $('[data-old]', m), ub = $('[data-up]', m), lb = $('[data-lvup]', m); if (ob) ob.onclick = () => { showOld = !showOld; const y = scrollY; render(); scrollTo(0, y); }; if (ub) ub.onclick = () => updateSheet(); if (lb) lb.onclick = () => { P.lv = P.flt = upLevel(); save(); render(); scrollTo(0, 0); };
    $$('[data-tr]', m).forEach(b => b.onclick = () => { P.tr = b.dataset.tr; save(); const y = scrollY; render(); scrollTo(0, y); }); $$('[data-lv]', m).forEach(b => b.onclick = () => { P.flt = b.dataset.lv; save(); const y = scrollY; render(); scrollTo(0, y); });
    $$('.chips', m).forEach(c => { const x = $('[aria-pressed=true]', c); if (x) c.scrollLeft = x.offsetLeft - 60; });
    $$('.node', m).forEach(b => b.onclick = () => startStep(getUnit(b.dataset.u), +b.dataset.i));
  },
  rev(m) {
    const d = due(), all = Object.keys(P.srs).filter(word);
    m.innerHTML = `<h1>Ôn tập</h1><div class="card row"><div style="width:92px;flex:none">${puppy(d.length ? 'hi' : 'yay')}</div><div class="grow stack"><p>${d.length ? `<b>${d.length} từ</b> đến lúc ôn. Nhớ lại đúng lúc sắp quên thì từ mới ở lại lâu.` : all.length ? 'Chưa có từ nào đến hạn. Bạn vẫn có thể luyện thêm.' : 'Học xong chặng Từ vựng đầu tiên, từ sẽ xuất hiện ở đây để ôn lại.'}</p>${all.length ? `<button class="btn" data-go>${d.length ? 'Ôn ngay' : 'Luyện thêm'}</button>` : ''}</div></div>
    <div class="card"><button class="li" data-g><span style="font-size:24px">📐</span><span class="grow">Sổ tay ngữ pháp<br><span class="mut sm">${UNITS.length + PAT.length} mục, giải thích bằng tiếng Việt</span></span>${ico('go')}</button><button class="li" data-w><span style="font-size:24px">🔎</span><span class="grow">Tra từ trong app<br><span class="mut sm">${VOCAB.length} từ, có phiên âm Mỹ</span></span>${ico('go')}</button></div>
    ${all.length ? `<div class="stack"><h2>Từ của bạn (${all.length})</h2><div class="card">${all.sort((a, b) => P.srs[a][0] - P.srs[b][0]).slice(0, 60).map(k => { const w = word(k); return `<button class="li" data-k="${k}"><span class="grow"><b>${w[0]}</b> <span class="ipa sm">${w[4]}</span><br><span class="mut">${w[1]}</span></span><span class="pips" aria-label="Độ nhớ ${P.srs[k][0]} trên 6">${[1, 2, 3, 4, 5, 6].map(i => `<i class="${P.srs[k][0] >= i ? 'f' : ''}"></i>`).join('')}</span></button>`; }).join('')}</div></div>` : ''}`;
    const go = $('[data-go]', m); if (go) go.onclick = () => review(d.length ? d.slice(0, 15) : pick(all, 10), !d.length);
    $('[data-g]', m).onclick = grammarBook; $('[data-w]', m).onclick = dictBook; $$('[data-k]', m).forEach(b => b.onclick = () => Voice.say(word(b.dataset.k)[0]));
  },
  game(m) {
    m.innerHTML = `<h1>Chơi</h1><p class="mut">Từ trong trò chơi lấy từ mức bạn đang học và những từ đã gặp.</p><div class="card">${GAMES.map((g, i) => `<button class="li" data-i="${i}"><span class="em" style="font-size:30px">${g.ic}</span><span class="grow"><b class="hd" style="font-size:18px">${g.n}</b><br><span class="mut sm">${g.d}</span></span>${P.hi[g.id] ? `<span class="stat">${P.hi[g.id]}</span>` : ico('go')}</button>`).join('')}</div>`;
    $$('[data-i]', m).forEach(b => b.onclick = () => GAMES[b.dataset.i].run());
  },
  npc(m) {
    const grp = [...LV.map(l => [`${LEVELS[l].n} (${l})`, UNITS.filter(u => u.lv === l && /^[ab]\d/.test(u.id))]), ...TRACKS.slice(1).map(t => [t.n, UNITS.filter(u => t.p.test(u.id))])];
    const first = P.tr === 'gt' ? LV.indexOf(P.lv) : LV.length + TRACKS.findIndex(t => t.id === P.tr) - 1; grp.unshift(...grp.splice(first, 1));
    m.innerHTML = `<h1>Trò chuyện</h1><p class="mut">Mỗi nhân vật có một tình huống riêng. Trả lời khéo thì họ quý bạn hơn. Muốn thử sức thì bật “Tự nói”.</p><button class="btn" data-rnd>${ico('chat')}Gặp một người mới</button>${grp.map(g => `<section class="stack"><h2>${g[0]}</h2><div class="card">${g[1].map(u => `<button class="li" data-u="${u.id}"><span style="font-size:34px;line-height:1">${u.d.e}</span><span class="grow"><b>${u.d.n}</b>${(P.done[u.id] || [])[3] ? ' ❤️' : ''}<br><span class="mut sm">${u.d.c}</span></span></button>`).join('')}</div></section>`).join('')}`;
    $('[data-rnd]', m).onclick = meet; $$('[data-u]', m).forEach(b => b.onclick = () => talk(unit(b.dataset.u), (P.done[b.dataset.u] || [])[3] > 0));
  },
  me(m) {
    const s = stats(), d0 = day(), mx = Math.max(P.goal, ...[0, 1, 2, 3, 4, 5, 6].map(i => P.hist[d0 - i] || 0)), nm = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'], wd = new Date().getDay();
    m.innerHTML = `<div class="row"><div style="width:96px;flex:none">${puppy('hi')}</div><div class="grow"><h1>${esc(U)}</h1><p class="mut">${LEVELS[P.lv].n} (${P.lv}), TOEIC ${LEVELS[P.lv].toeic}</p></div></div>
    <div class="card row sp c">${[[P.xp, 'XP'], [P.best, 'chuỗi dài nhất'], [s.words, 'từ đã gặp'], [s.units, 'bài đã xong']].map(x => `<div><div class="hd" style="font-size:24px;font-weight:700">${x[0]}</div><div class="sm mut">${x[1]}</div></div>`).join('')}</div>
    <section class="card stack"><h2>7 ngày qua</h2><div class="week">${[6, 5, 4, 3, 2, 1, 0].map(i => { const v = P.hist[d0 - i] || 0; return `<div title="${v} XP"><i style="height:${v / mx * 58}px"></i>${i ? nm[(wd - i + 7) % 7] : 'Nay'}</div>`; }).join('')}</div></section>
    <section class="card stack"><h2>Nhiệm vụ hôm nay</h2>${QUESTS().map(q => `<div><div class="row sp"><span>${q[2]}</span><span class="mut sm">${q[1] ? 'Xong, +10 🦴' : `${q[3]}/${q[4]}`}</span></div><div class="meter"><i style="width:${q[3] / q[4] * 100}%"></i></div></div>`).join('')}</section>
    <section class="stack"><div class="row sp"><h2>Tủ đồ của Cún</h2><span class="stat">🦴 ${P.bone}</span></div><div class="shop">${SHOP.map(x => `<button data-b="${x.id}" class="${P.wear === x.id ? 'on' : ''}">${puppy('hi', x.id, 1)}<b>${x.n}</b><span class="mut">${P.wear === x.id ? 'Đang đeo' : P.own.includes(x.id) ? 'Đeo thử' : '🦴 ' + x.c}</span></button>`).join('')}</div></section>
    <section class="stack"><h2>Huy hiệu</h2><div class="bd">${BADGES.map((b, i) => `<button data-bd="${i}" class="${P.bd.includes(b[0]) ? '' : 'lock'}" aria-label="${b[2]}">${b[1]}</button>`).join('')}</div></section>
    <section class="card"><button class="li" data-a="lv"><span class="grow">Trình độ và mục tiêu</span><span class="mut">${P.lv}, ${P.goal} XP</span></button><button class="li" data-a="rate"><span class="grow">Tốc độ giọng đọc</span><span class="mut">${{ .8: 'Chậm', 1: 'Bình thường', 1.15: 'Nhanh' }[P.rate]}</span></button><button class="li" data-a="theme"><span class="grow">Giao diện</span><span class="mut">${{ auto: 'Theo máy', light: 'Sáng', dark: 'Tối' }[P.theme]}</span></button><button class="li" data-a="mic"><span class="grow">Tự bật micro khi đến lượt nói</span><span class="mut">${P.mic ? 'Bật' : 'Tắt'}</span></button><button class="li" data-a="voice"><span class="grow">Giọng nói và micro</span>${ico('go')}</button><button class="li" data-a="up"><span class="grow">Cập nhật app</span><span class="mut">${VER.name}</span></button><button class="li" data-a="bk"><span class="grow">Sao lưu, chuyển máy</span>${ico('go')}</button><button class="li" data-a="out"><span class="grow">Đăng xuất</span></button><button class="li" data-a="del" style="color:var(--red)"><span class="grow">Xóa tài khoản trên máy</span></button></section>`;
    const keep = () => { save(); const y = scrollY; render(); scrollTo(0, y); };
    $$('[data-b]', m).forEach(b => b.onclick = () => { const x = SHOP.find(z => z.id === b.dataset.b); if (P.wear === x.id) P.wear = ''; else if (P.own.includes(x.id)) P.wear = x.id; else if (P.bone >= x.c) { P.bone -= x.c; P.own.push(x.id); P.wear = x.id; toast(`Cún thích ${x.n.toLowerCase()} lắm!`); } else return toast(`Còn thiếu ${x.c - P.bone} xương. Học thêm vài chặng nhé.`); keep(); });
    $$('[data-bd]', m).forEach(b => b.onclick = () => { const x = BADGES[b.dataset.bd]; toast(`${x[2]}: ${x[3]}`); });
    const cyc = (a, v) => a[(a.indexOf(v) + 1) % a.length];
    const A = { lv: onboard, rate() { P.rate = cyc([.8, 1, 1.15], P.rate); keep(); Voice.say('This is how fast I speak.'); }, theme() { P.theme = cyc(['auto', 'light', 'dark'], P.theme); keep(); }, mic() { P.mic = P.mic ? 0 : 1; keep(); }, voice: voiceHelp, bk: backup, up: () => updateSheet(true), out() { save(); KV.del('me'); U = P = null; setTheme(); auth('in'); },
      async del() { if (await ask('Xóa tài khoản và toàn bộ tiến độ trên máy này? Không khôi phục được.', 'Xóa vĩnh viễn', 'Giữ lại')) { Auth.remove(U); U = P = null; auth(); } } };
    $$('[data-a]', m).forEach(b => b.onclick = () => A[b.dataset.a]());
  }
};
/** Tình huống ngẫu nhiên: tên, món, giờ, địa điểm mỗi lần một khác */
const meet = () => { const d = chat(trOf()); talk({ d, once: 1 }, false); };
const shop = () => { tab = 'me'; render(); $('.shop').scrollIntoView({ block: 'center' }); };
/* ---------- Ôn tập, sổ tay ---------- */
function review(keys, extra) {
  const ty = ['vi', 'en', 'hear', 'gap']; const list = shuf(keys).map((k, i) => { const b = P.srs[k][0]; return wordEx[b >= 3 ? ['gap', 'hear', 'en'][i % 3] : ty[i % 4]](word(k), extra ? undefined : k); });
  play(list, { title: 'Ôn tập', onEnd: acc => { quest(); P.q.rev += keys.length; const rw = gain(keys.length * 2, 3); endScreen({ h: 'Ôn xong!', sub: `${keys.length} từ, đúng ${Math.round(acc * 100)}%`, st: 0, xp: keys.length * 2, bone: 3, rw, next: due().length ? ['Ôn tiếp', () => review(due().slice(0, 15))] : null }); } });
}
function grammarBook() {
  sheet(`<div class="row sp"><h2>Sổ tay ngữ pháp</h2><button class="ib" data-c aria-label="Đóng">${ico('x')}</button></div><div>${UNITS.map((u, i) => `<button class="li" data-i="${i}"><span class="grow">${u.g[0]}</span><span class="mut sm">${/^[ab]\d/.test(u.id) ? u.lv : TRACKS.find(t => t.p.test(u.id)).ic}</span></button>`).join('')}</div><h2>Mẫu câu</h2><div>${PAT.map(p => `<button class="li" data-p="${p.id}"><span class="grow">${p.n}</span><span class="mut sm">${p.lv}</span></button>`).join('')}</div>`, (v, c) => { $('[data-c]', v).onclick = c; $$('[data-p]', v).forEach(b => b.onclick = () => { const p = PATID[b.dataset.p], tr = LV.includes(trOf()) || !p.act ? p.lv : trOf(), g = uniq(4, () => make(p, tr)); sheet(`<h2>${p.n}</h2><p>${p.tip}</p><ul class="note">${g.map(x => `<li><b>${x.en}</b><br>${x.vi}</li>`).join('')}</ul><button class="btn" data-go>Luyện 8 câu mới</button><button class="btn alt" data-x>Đóng</button>`, (w, cc) => { $('[data-x]', w).onclick = cc; $('[data-go]', w).onclick = () => { cc(); c(); play(uniq(8, () => sent(p.id, tr)).map((x, i) => i < 3 ? sx.gap(x) : auto(x)), { title: p.n, onEnd: acc => { const rw = gain(12, 2); endScreen({ h: 'Xong rồi!', sub: `${p.n}, đúng ${Math.round(acc * 100)}%`, st: 0, xp: 12, bone: 2, rw }); } }); }; }); }); $$('[data-i]', v).forEach(b => b.onclick = () => { const u = UNITS[b.dataset.i]; sheet(`<h2>${u.g[0]}</h2><ul class="note">${u.g[1].map(x => `<li>${x}</li>`).join('')}</ul><button class="btn" data-p>Luyện điểm này</button><button class="btn alt" data-x>Đóng</button>`, (w, cc) => { $('[data-x]', w).onclick = cc; $('[data-p]', w).onclick = () => { cc(); c(); startStep(u, 1); }; }); }); });
}
function dictBook() {
  const nd = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
  sheet(`<div class="row sp"><h2>Tra từ</h2><button class="ib" data-c aria-label="Đóng">${ico('x')}</button></div><input placeholder="Gõ tiếng Anh hoặc tiếng Việt" aria-label="Tìm từ" autocapitalize="off" autocorrect="off"><div data-l style="min-height:50vh"></div>`, (v, c) => {
    $('[data-c]', v).onclick = c; const i = $('input', v), l = $('[data-l]', v), draw = () => { const q = nd(i.value.trim()), a = VOCAB.filter(x => !q || nd(x.w[0]).includes(q) || nd(x.w[1]).includes(q)).sort((a, b) => nd(b.w[0]).startsWith(q) - nd(a.w[0]).startsWith(q)).slice(0, 40); l.innerHTML = a.map(x => `<button class="li" data-k="${x.k}"><span class="grow"><b>${x.w[0]}</b> <span class="ipa sm">${x.w[4]}</span><br>${x.w[1]}<br><span class="mut sm">${x.w[2]}</span></span>${ico('snd')}</button>`).join('') || '<p class="mut" style="padding:16px 0">Không có từ này trong giáo trình.</p>'; }; i.oninput = draw; draw(); l.onclick = e => { const b = e.target.closest('[data-k]'); if (b) Voice.say(word(b.dataset.k)[0]); }; });
}
/* ---------- Cài đặt ---------- */
function voiceHelp() {
  sheet(`<h2>Giọng nói và micro</h2><p>Giọng đọc: <b>${Voice.ok() ? 'dùng được' : 'máy chưa có giọng tiếng Anh'}</b><br>Chấm phát âm: <b>${Voice.canHear() ? 'dùng được' : 'chưa có, app sẽ ghi âm để bạn tự nghe lại'}</b></p><p class="mut">Muốn học không cần mạng, hãy tải sẵn giọng đọc và gói nhận dạng “English (US)” trong cài đặt của máy. Chưa tải gói nhận dạng thì máy có thể gửi giọng nói lên dịch vụ của Google hoặc Apple để xử lý.</p><button class="btn" data-t>Nghe thử</button>${Nat.post && Nat.caps.os === 'android' ? '<button class="btn alt" data-s>Mở cài đặt giọng đọc</button>' : ''}<button class="btn txt" data-c>Đóng</button>`, (v, c) => { $('[data-t]', v).onclick = () => Voice.say("Hi! I'm your English buddy. Let's learn together."); const s = $('[data-s]', v); if (s) s.onclick = () => Nat.post({ c: 'ttsSettings' }); $('[data-c]', v).onclick = c; });
}
function backup() {
  const enc = btoa(unescape(encodeURIComponent(JSON.stringify({ ...P, miss: [], seen: [] }))));
  sheet(`<h2>Sao lưu, chuyển máy</h2><p>Chép đoạn mã dưới đây sang máy mới, tạo tài khoản ở đó rồi dán vào ô thứ hai.</p><textarea readonly style="min-height:80px" aria-label="Mã sao lưu">${enc}</textarea><button class="btn" data-cp>Chép mã</button><textarea style="min-height:80px" placeholder="Dán mã từ máy cũ" aria-label="Mã cần khôi phục"></textarea><button class="btn alt" data-in>Khôi phục từ mã này</button><button class="btn txt" data-c>Đóng</button>`, (v, c) => {
    const [a, b] = $$('textarea', v); $('[data-c]', v).onclick = c; $('[data-cp]', v).onclick = () => { a.select(); let ok; try { ok = document.execCommand('copy'); } catch (e) {} toast(ok ? 'Đã chép mã.' : 'Hãy giữ vào đoạn mã để chép.'); };
    $('[data-in]', v).onclick = async () => { let d; try { d = cleanP(JSON.parse(decodeURIComponent(escape(atob(b.value.trim()))))); } catch (e) { return toast('Mã không hợp lệ. Hãy chép lại toàn bộ đoạn mã.'); } if (await ask('Thay tiến độ hiện tại bằng dữ liệu trong mã?', 'Thay thế', 'Hủy')) { P = d; save(); c(); render(); toast('Đã khôi phục tiến độ.'); } };
  });
}
/** Chỉ nhận dữ liệu đúng kiểu từ mã sao lưu */
function cleanP(d) {
  const f = fresh(), num = x => Number.isFinite(x) && x >= 0 ? x : 0; if (!d || d.v !== 1 || !LV.includes(d.lv)) throw 0;
  f.lv = d.lv; f.flt = LV.includes(d.flt) ? d.flt : d.lv; f.tr = TRACKS.some(t => t.id === d.tr) ? d.tr : 'gt'; f.goal = [20, 40, 80].includes(d.goal) ? d.goal : 40;
  for (const k of ['xp', 'bone', 'st', 'best', 'last']) f[k] = num(d[k]); for (const k in f.n) f.n[k] = num((d.n || {})[k]);
  for (const k in d.hist || {}) if (/^\d+$/.test(k)) f.hist[k] = num(d.hist[k]); for (const g of GAMES) if ((d.hi || {})[g.id]) f.hi[g.id] = num(d.hi[g.id]);
  for (const u of UNITS) if (Array.isArray((d.done || {})[u.id])) f.done[u.id] = [0, 1, 2, 3, 4].map(i => Math.min(3, num(d.done[u.id][i])));
  for (const k in d.done || {}) if (/^(a1|a2|b1|b2|it|ht|lg|kt|bh)~\d{1,4}$/.test(k) && Array.isArray(d.done[k])) f.done[k] = [0, 1, 2, 3, 4].map(i => Math.min(3, num(d.done[k][i])));
  for (const k in d.ps || {}) if (PATID[k] && Array.isArray(d.ps[k])) f.ps[k] = [Math.min(BOX.length - 1, num(d.ps[k][0])), num(d.ps[k][1])];
  for (const k in d.srs || {}) if ((/^[a-z0-9-]+:\d$/.test(k) || k.startsWith('b:')) && word(k) && Array.isArray(d.srs[k])) f.srs[k] = [Math.min(BOX.length - 1, num(d.srs[k][0])), num(d.srs[k][1])];
  f.own = SHOP.map(s => s.id).filter(x => (d.own || []).includes(x)); f.wear = f.own.includes(d.wear) ? d.wear : ''; f.bd = BADGES.map(b => b[0]).filter(x => (d.bd || []).includes(x)); f.rate = [.8, 1, 1.15].includes(d.rate) ? d.rate : 1; f.mic = d.mic === 0 ? 0 : 1; f.theme = ['auto', 'light', 'dark'].includes(d.theme) ? d.theme : 'auto'; return f;
}
/* ---------- Cập nhật trong app ---------- */
const UPSRC = 'https://raw.githubusercontent.com/longly-98/Puppy-pro-english/main/www/', RELS = 'https://github.com/longly-98/Puppy-pro-english/releases/latest';
const PWA = { reg: null };
/** Tìm bản mới. Trả về thông tin bản mới, hoặc null nếu đang dùng bản mới nhất. */
async function findUpdate() {
  if (Nat.post) {
    const r = await fetch(UPSRC + 'update.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; const m = await r.json();
    if (!Number.isInteger(m.v) || !Array.isArray(m.notes) || !m.files || !Object.entries(m.files).every(([f, h]) => /^[a-z]+\.(js|css|html)$/.test(f) && /^[0-9a-f]{64}$/.test(h))) throw 0;
    return m.v > VER.n ? { name: String(m.name), notes: m.notes.map(String), files: m.files, v: m.v, shell: +m.shell || 1 } : null;
  }
  if (!PWA.reg) return null; await PWA.reg.update(); const w = PWA.reg.installing; if (w) await new Promise(k => w.addEventListener('statechange', () => { if (w.state !== 'installing') k(); }));
  return PWA.reg.waiting ? { name: 'mới', notes: [], pwa: 1 } : null;
}
async function applyUpdate(m, step) {
  if (m.pwa) { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload()); PWA.reg.waiting.postMessage('go'); return; }
  const fs = Object.entries(m.files), got = [];
  for (const [f, h] of fs) { step(got.length / fs.length); const r = await fetch(UPSRC + f + '?h=' + h, { cache: 'no-store' }); if (!r.ok) throw 'net'; const t = await r.text(); if (SHA.sum(t) !== h) throw 'hash'; got.push([f, t]); }
  save(); Nat.post({ c: 'upBegin' }); for (const [name, text] of got) Nat.post({ c: 'upFile', name, text }); Nat.post({ c: 'upCommit', v: m.v });
}
function updateSheet(look) {
  sheet(`<h2>Cập nhật app</h2><p data-m>Đang dùng bản ${VER.name}.</p><div data-n></div><button class="btn" data-go hidden></button><button class="btn txt" data-c>Đóng</button>`, async (v, c) => {
    const m = $('[data-m]', v), n = $('[data-n]', v), go = $('[data-go]', v); $('[data-c]', v).onclick = c;
    if (look) { m.textContent = 'Đang tìm bản mới…'; try { upd = await findUpdate(); } catch (e) { m.textContent = 'Chưa kiểm tra được. Hãy bật mạng rồi thử lại.'; return; } }
    if (!upd) { m.textContent = `Bạn đang dùng bản mới nhất (${VER.name}).`; return; }
    m.textContent = `Có bản ${upd.name}. Bạn đang dùng ${VER.name}.`; n.innerHTML = upd.notes.length ? `<ul class="note">${upd.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; go.hidden = false;
    if (upd.shell > (Nat.caps.shell || 1)) { // phần vỏ native đổi: phải cài lại app
      n.append(el(`<p>${Nat.caps.os === 'android' ? 'Bản này cần cài lại APK. Tiến độ vẫn giữ nguyên khi cài đè.' : 'Bản này cần cài lại app trên iPhone. Hãy sao lưu trước trong mục Tôi.'}</p>`)); go.textContent = 'Mở trang tải'; go.onclick = () => Nat.post({ c: 'openUrl', url: RELS }); return;
    }
    go.textContent = 'Cập nhật ngay'; go.onclick = async () => { go.disabled = true; try { await applyUpdate(upd, p => { go.textContent = `Đang tải ${Math.round(p * 100)}%`; }); go.textContent = 'Đang mở lại app…'; } catch (e) { go.disabled = false; go.textContent = 'Thử lại'; m.textContent = e === 'hash' ? 'Bản mới đang được phát hành. Vài phút nữa thử lại nhé.' : 'Mất kết nối khi tải. App vẫn dùng bản cũ, chưa có gì thay đổi.'; } };
  });
}
/** Mỗi ngày tự tìm bản mới một lần, không làm phiền khi mất mạng */
const autoUpdate = async () => { if (KV.get('upd') === day() || navigator.onLine === false) return; try { upd = await findUpdate(); KV.set('upd', upd ? 0 : day()); if (upd && P && P.lv && tab === 'home' && !playing && !$('#layer').firstChild) render(); } catch (e) { /* sẽ thử lại lần mở sau */ } };
/* ---------- Trò chơi ---------- */
const gamePool = () => { const known = VOCAB.filter(x => P.srs[x.k]), a = VOCAB.filter(x => x.tr === trOf()); return [...new Map([...known, ...a].map(x => [x.w[0], x])).values()]; };
function gameEnd(id, score, unitTxt, again) {
  P.n.games++; const rec = score > (P.hi[id] || 0); if (rec) P.hi[id] = score; const xp = Math.min(20, 4 + score), bone = Math.min(6, 1 + (score / 4 | 0)), rw = gain(xp, bone);
  endScreen({ h: rec ? 'Kỷ lục mới!' : 'Hết giờ chơi!', sub: `${score} ${unitTxt}. Cao nhất: ${P.hi[id] || 0}`, st: 0, xp, bone, rw, again });
}
function arena(body) {
  const root = el(`<div class="play"><header><button class="ib" aria-label="Thoát">${ico('x')}</button><div class="grow big" data-q style="text-align:center"></div><span class="stat" data-s></span></header>${body}</div>`); app.append(root);
  const g = { root, dead: false, q: $('[data-q]', root), s: $('[data-s]', root), end() { g.dead = true; Voice.stop(); root.remove(); playing = null; } }; const leave = () => { g.end(); render(); }; $('.ib', root).onclick = leave; playing = { leave }; return g;
}
const GAMES = [
  { id: 'ball', ic: '🎾', n: 'Cún bắt bóng', d: 'Chạm đúng quả bóng có từ tiếng Anh trước khi nó rơi', run() {
    const g = arena(`<div class="sky"><div class="ground">${puppy('yay')}</div></div>`), sky = $('.sky', g.root), pool = gamePool(); let life = 3, sc = 0, balls = [], cur = null, last = 0, sp = 52;
    const hud = () => { g.s.textContent = `${'❤️'.repeat(life)} ${sc}`; };
    const wave = () => { balls.forEach(b => b.e.remove()); cur = pick(pool, 1)[0]; const ws = shuf([cur.w, ...pick(pool.filter(x => x.w[1] !== cur.w[1]), 2).map(x => x.w)]); g.q.textContent = cur.w[1]; const W = sky.clientWidth;
      balls = ws.map((w, i) => { const e = el(`<button class="drop">${w[0]}</button>`); sky.append(e); const slot = W / 3, x = Math.max(4, Math.min(W - e.offsetWidth - 4, slot * i + (slot - e.offsetWidth) / 2)); const b = { e, w, x, y: -70 - (i % 2 ? 78 : Math.random() * 20) }; e.onpointerdown = ev => { ev.preventDefault(); hit(b); }; e.onclick = ev => { if (!ev.detail) hit(b); }; return b; }); };
    const hit = b => { if (g.dead || !balls.includes(b)) return; if (b.w === cur.w) { sc++; sp += 3.5; Voice.say(b.w[0]); hud(); wave(); } else { b.e.style.background = 'var(--redbg)'; b.e.style.color = 'var(--red)'; balls = balls.filter(x => x !== b); setTimeout(() => b.e.remove(), 250); lose(); } };
    const lose = () => { life--; hud(); if (life <= 0) { g.end(); gameEnd('ball', sc, 'quả bóng', GAMES[0].run); return true; } };
    const tick = t => { if (g.dead) return; const dt = Math.min(.05, (t - (last || t)) / 1000); last = t; const H = sky.clientHeight - 80; let miss = false; for (const b of balls) { b.y += sp * dt; b.e.style.transform = `translate(${b.x}px,${b.y}px)`; if (b.y > H && b.w === cur.w) miss = true; } if (miss) { toast(`${cur.w[1]} = ${cur.w[0]}`); if (lose()) return; wave(); } requestAnimationFrame(tick); };
    hud(); wave(); requestAnimationFrame(tick);
  } },
  { id: 'ear', ic: '👂', n: 'Tai thính', d: 'Phân biệt cặp âm người Việt hay lẫn, 10 lượt', run() {
    const g = arena('<div class="stage"><div></div></div><div class="foot"><div></div></div>'), b = $('.stage>div', g.root), f = $('.foot div', g.root), ps = pick(PAIRS, 10); let i = 0, sc = 0;
    const go = () => { if (g.dead) return; if (i >= ps.length) { g.end(); return gameEnd('ear', sc, 'trên 10 lượt đúng', GAMES[1].run); } const p = ps[i++], a = Math.random() < .5 ? 0 : 1; g.q.textContent = 'Bạn nghe thấy từ nào?'; g.s.textContent = `${i}/10`; f.innerHTML = ''; $('.foot', g.root).className = 'foot';
      b.innerHTML = `<div class="c" style="padding:30px 0"><button class="snd xl" aria-label="Nghe lại">${ico('snd')}</button></div><div class="grid2"><button class="opt">${p[0]}</button><button class="opt">${p[1]}</button></div>`; const play1 = () => Voice.say(p[a]); $('.snd', b).onclick = play1; play1();
      $$('.opt', b).forEach((o, j) => o.onclick = () => { const ok = j === a; if (ok) sc++; $$('.opt', b).forEach((y, z) => { y.classList.add(z === a ? 'y' : 'n'); y.onclick = () => Voice.say(p[z]); }); $('.foot', g.root).className = 'foot ' + (ok ? 'ok' : 'no'); f.innerHTML = `<div><div class="hd">${ok ? 'Thính quá!' : 'Nhầm rồi'}</div><div>${p[2]}.</div><div class="sm">Chạm từng từ để nghe so sánh.</div></div>`; const n = el('<button class="btn">Tiếp</button>'); n.onclick = go; f.append(n); }); };
    go();
  } },
  { id: 'fast', ic: '⚡', n: '60 giây', d: 'Nghĩa đúng hay sai? Trả lời càng nhiều càng tốt', run() {
    const g = arena('<div class="stage"><div style="align-content:center"></div></div><div class="foot"><div class="grid2" style="grid-template-columns:1fr 1fr"><button class="btn bad" data-n>Sai</button><button class="btn" data-y>Đúng</button></div></div>'), b = $('.stage>div', g.root), pool = gamePool(); let sc = 0, left = 60, cur, ok, combo = 0;
    const nx = () => { cur = pick(pool, 1)[0]; ok = Math.random() < .5; const m = ok ? cur.w[1] : pick(pool.filter(x => x.w[1] !== cur.w[1]), 1)[0].w[1]; b.innerHTML = `<div class="card wc"><div class="w">${cur.w[0]}</div><div class="ipa">${cur.w[4]}</div><h2>${m}</h2></div><p class="c mut" style="min-height:24px">${combo >= 3 ? `Liền ${combo} câu đúng!` : ''}</p>`; };
    const ans = a => { if (g.dead) return; if (a === ok) { combo++; sc += combo >= 5 ? 2 : 1; } else { combo = 0; toast(`${cur.w[0]} = ${cur.w[1]}`); } g.s.textContent = sc; nx(); };
    $('[data-y]', g.root).onclick = () => ans(true); $('[data-n]', g.root).onclick = () => ans(false); g.s.textContent = 0; g.q.textContent = '60 giây'; nx();
    const t = setInterval(() => { if (g.dead) return clearInterval(t); g.q.textContent = `${--left} giây`; if (left <= 0) { clearInterval(t); g.end(); gameEnd('fast', sc, 'điểm', GAMES[2].run); } }, 1000);
  } },
  { id: 'mem', ic: '🃏', n: 'Lật thẻ', d: 'Tìm 6 cặp từ và nghĩa, nhớ vị trí càng ít lượt càng tốt', run() {
    const g = arena('<div class="stage"><div><div class="grid2" style="grid-template-columns:repeat(3,1fr)"></div></div></div>'), box = $('.grid2', g.root), ps = pick(gamePool(), 6); let open1 = null, lock = false, turns = 0, left = 6;
    const cards = shuf(ps.flatMap((p, i) => [[i, p.w[0], 1], [i, p.w[1], 0]])); g.q.textContent = 'Lật hai thẻ'; g.s.textContent = '0 lượt';
    cards.forEach(c => { const e = el('<button class="opt" style="min-height:96px;font-size:15px" aria-label="Thẻ úp"></button>'); const show = v => { e.textContent = v ? c[1] : ''; e.classList.toggle('sel', v); e.setAttribute('aria-label', v ? c[1] : 'Thẻ úp'); e.style.background = v ? '' : 'var(--soft)'; }; show(false); box.append(e);
      e.onclick = () => { if (lock || e.classList.contains('sel') || e.classList.contains('y')) return; show(true); if (c[2]) Voice.say(c[1]); if (!open1) { open1 = { c, e, show }; return; } turns++; g.s.textContent = `${turns} lượt`; const o = open1; open1 = null; if (o.c[0] === c[0]) { [o.e, e].forEach(x => { x.classList.remove('sel'); x.classList.add('y'); x.style.background = ''; }); if (!--left) setTimeout(() => { if (g.dead) return; g.end(); gameEnd('mem', Math.max(1, 24 - turns), `điểm sau ${turns} lượt`, GAMES[3].run); }, 700); } else { lock = true; setTimeout(() => { o.show(false); show(false); lock = false; }, 900); } }; });
  } }
];
/* iOS: bàn phím che màn hình mà không thu nhỏ trang, nên tự đẩy phần chân lên */
if (window.visualViewport) visualViewport.addEventListener('resize', () => { const k = Math.max(0, innerHeight - visualViewport.height); document.documentElement.style.setProperty('--kb', (k > 80 ? k : 0) + 'px'); if (k > 80 && playing) scrollTo(0, 0); });
/* Nút Back của Android */
window.__back = () => { const top = $('#layer').lastElementChild; if (top) { if (!top.dataset.lock) top.close(); return ''; } if (playing) { playing.leave(); return ''; } if (P && P.lv && tab !== 'home') { tab = 'home'; render(); return ''; } return 'exit'; };
if (!Nat.post && 'serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:' && !window.PP_NOSW) navigator.serviceWorker.register('sw.js').then(r => { PWA.reg = r; return autoUpdate(); }).catch(() => {});
{ const me = KV.get('me'); if (me && Auth.has(me)) { open_(me); start(); } else auth(); }
if (Nat.post) { Nat.post({ c: 'booted' }); setTimeout(autoUpdate, 3000); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
