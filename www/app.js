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
  ${mode === 'up' ? '<p class="sm mut c">Tiến độ tự lưu trực tuyến. Đăng nhập máy khác là học tiếp được.</p>' : ''}</form>`;
  upBar(); $$('[data-go]').forEach(b => b.onclick = () => auth(b.dataset.go));
  $('form').onsubmit = async e => {
    e.preventDefault(); const f = e.target, er = $('.err', f), b = $('.btn', f); er.textContent = ''; b.disabled = true;
    try {
      if (mode === 'up') { const r = await Acct.up(f.u.value, f.p.value); open_(r.u); Net.start(); codeSheet(r.code, onboard); if (r.local) toast('Chưa có mạng: tài khoản đang lưu trên máy này.'); }
      else { open_(mode === 'in' ? await Acct.in(f.u.value, f.p.value) : await Acct.re(f.u.value, f.c.value, f.p.value)); if (!P.lv && Net.cfg) { b.textContent = 'Đang lấy tiến độ…'; await Net.pull(true); } start(); Net.start(); }
    } catch (x) { er.textContent = typeof x === 'string' ? x : 'Có lỗi khi xử lý. Thử lại nhé.'; if (typeof x !== 'string') console.error(x); }
    b.disabled = false;
  };
}
/* ---------- Chọn trình độ ---------- */
function onboard() {
  setTheme();
  app.innerHTML = `<div class="wrap stack l" style="padding-bottom:32px"><div><h1>Bạn đang ở mức nào?</h1><p class="mut">Mức theo khung châu Âu CEFR, kèm điểm TOEIC Nghe–Đọc tương ứng để dễ hình dung. Đổi lại lúc nào cũng được.</p></div>
  <button class="btn" data-test>Làm bài xếp lớp (tối đa 16 câu)</button><div class="opts">${LV.map(l => `<button class="opt" data-l="${l}"><span class="row sp"><b class="hd" style="font-size:19px">${LEVELS[l].n}</b><span class="mut sm">${l} · TOEIC ${LEVELS[l].toeic}</span></span><span class="mut">${LEVELS[l].d}</span></button>`).join('')}</div>${P.lv ? '' : '<button class="btn txt" data-rs>Tôi có bản sao tiến độ</button>'}</div>`;
  upBar(); const rs = $('[data-rs]'); if (rs) rs.onclick = () => backup(true);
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
    app.innerHTML = `<div class="wrap stack l" style="padding-bottom:32px"><h1>Bạn muốn học gì trước?</h1><div class="opts">${TRACKS.map(t => `<button class="opt ${t.id === tr ? 'sel' : ''}" data-t="${t.id}">${t.ic} ${t.n}</button>`).join('')}</div><h2>Mỗi ngày học bao nhiêu?</h2><div class="opts">${[[20, 'Nhẹ nhàng', '5 phút'], [60, 'Vừa sức', '15 phút'], [150, 'Tăng tốc', '40 phút']].map(x => `<button class="opt ${x[0] === g ? 'sel' : ''}" data-g="${x[0]}"><b>${x[1]}</b> <span class="mut">${x[2]}, ${x[0]} XP</span></button>`).join('')}</div><button class="btn">Bắt đầu học</button></div>`;
    $$('[data-t]').forEach(b => b.onclick = () => { tr = b.dataset.t; draw(); }); $$('[data-g]').forEach(b => b.onclick = () => { g = +b.dataset.g; draw(); });
    $('.wrap>.btn').onclick = () => { P.lv = lv; P.tr = tr; P.goal = g; P.flt = lv; save(); start(); };
  }; draw();
}
/* ---------- Khung chính ---------- */
const TABS = [['home', 'Học', 'home'], ['rev', 'Ôn, thi', 'rep'], ['pet', 'Nhà cún', 'paw'], ['game', 'Chơi', 'game'], ['npc', 'Trò chuyện', 'chat']];
function start() { tab = 'home'; if (!P.lv) return onboard(); render(); setTimeout(() => { if (P && !playing && tab === 'home' && !$('#layer').firstChild && ckNow().can && stats().steps) checkin(); }, T_(900)); setTimeout(() => { if (P && !playing && !Voice.ok() && !start.told) { start.told = 1; voiceHelp(); } }, 4000); }
function render() {
  if (!P) return auth(); setTheme(); const n = due().length;
  app.innerHTML = `<main class="wrap stack l v-${tab}"></main><nav class="tabs"><div>${TABS.map(t => `<button data-tab="${t[0]}"${t[0] === tab ? ' aria-current="page"' : ''}>${ico(t[2])}${t[1]}${t[0] === 'rev' && n ? `<span class="dot">${n > 99 ? '99+' : n}</span>` : t[0] === 'pet' && feel(P.pet.act) === 'hungry' ? '<span class="dot">!</span>' : ''}</button>`).join('')}</div></nav>`;
  $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; sfx('tap'); buzz(); render(); scrollTo(0, 0); }); VIEW[tab]($('main')); mood();
}
const nextStep = () => { const u = road(trOf(), 1).next[0], d = P.done[u.id] || []; return [u, [0, 1, 2, 3, 4].findIndex(x => !d[x])]; };
const VIEW = {
  home(m) {
    const fl = feel(P.pet.act), ph = fl === 'happy' ? PHRASES[day() % PHRASES.length] : TALK[fl][day() % TALK[fl].length], nx = nextStep(), tr = trOf(), R = road(tr, 6), ck = ckNow(), t = today(), h = new Date().getHours(), done = t >= P.goal;
    m.innerHTML = `<div class="row sp"><button class="row avb" data-me aria-label="Hồ sơ và cài đặt"><span class="av">${ico('me')}</span><b>${esc(U)}</b></button><span class="stat" title="Chuỗi ngày">🔥 ${P.st}</span><button class="stat" data-shop style="min-height:44px">${coinI()} ${wallet()}</button><button class="ib" data-set aria-label="Cài đặt">${ico('set')}</button></div>
    <div class="hero"><button data-pet aria-label="Vào nhà cún">${puppy(fl !== 'happy' ? face(P.pet.act) : done ? 'yay' : h >= 23 || h < 5 ? 'zz' : 'hi')}</button><button class="say"><b>${ph[0]}${ico('snd')}</b><span class="mut">${ph[1]}</span></button></div>
    <p class="sm mut" style="margin-top:-20px;text-align:right">Hôm nay ${t}/${P.goal} XP</p><div class="meter" role="progressbar" aria-label="Mục tiêu hôm nay" aria-valuenow="${t}" aria-valuemax="${P.goal}" style="margin-top:-10px"><i style="width:${Math.min(100, t / P.goal * 100)}%"></i></div>
    ${upd ? `<button class="card row upb" data-up><span class="gi_">🚀</span><span class="grow"><b>Có bản mới ${esc(upd.name)}</b><br><span class="sm">${upd.notes[0] ? esc(upd.notes[0]) : 'Chạm để cập nhật'}. Tiến độ được giữ nguyên.</span></span>${ico('go')}</button>` : ''}
    ${needBackup() ? '<button class="card row" data-bk style="text-align:left"><span style="font-size:26px">🛟</span><span class="grow"><b>Giữ tiến độ của bạn</b><br><span class="mut sm">Đang chỉ lưu trên máy này. Chạm để sao lưu</span></span></button>' : ''}
    ${ck.can ? `<button class="card row ckb" data-ck><span class="gi_">🎁</span><span class="grow"><b>Điểm danh hôm nay</b><br><span class="mut sm">Nhận ngay ${CK[ck.n]} XP, ngày ${ck.n + 1}/7</span></span>${ico('go')}</button>` : ''}
    ${!Net.cfg || Net.cfg.out ? `<button class="card row" data-lk style="text-align:left"><span style="font-size:28px">☁️</span><span class="grow"><b>${Net.cfg ? 'Đăng nhập lại để đồng bộ' : 'Bật tự lưu trực tuyến'}</b><br><span class="mut sm">Giữ tiến độ khi đổi máy hoặc máy bị dọn</span></span>${ico('go')}</button>` : ''}
    <button class="nxt" data-next><span class="nx1"><span class="nem">${nx[0].ic}</span><span class="grow"><small>Tiếp theo, bài ${nx[0].no}</small><b>${nx[0].vi}</b><span class="dts">${STEPS.map((x, i) => `<i class="${(P.done[nx[0].id] || [])[i] ? 'on' : i === nx[1] ? 'cu' : ''}"></i>`).join('')}<em>${STEPS[nx[1]][0]}</em></span></span></span><span class="go_">${ico('go')}Học ngay</span></button>
    ${Plan.html()}${Plan.tiles()}
    ${upLevel() ? `<button class="card row" data-lvup style="text-align:left"><span style="font-size:26px">🎓</span><span class="grow"><b>Bạn đã học hết từ mới của mức ${tr}</b><br><span class="mut sm">Sang mức ${upLevel()}, hoặc ở lại để ôn với câu mới</span></span>${ico('go')}</button>` : ''}
    <div class="stack"><div class="chips" aria-label="Lộ trình">${TRACKS.map(x => `<button class="chip" data-tr="${x.id}" aria-pressed="${x.id === P.tr}">${x.ic} ${x.n}</button>`).join('')}</div>
    ${P.tr === 'gt' ? `<div class="chips" aria-label="Trình độ">${LV.map(l => `<button class="chip" data-lv="${l}" aria-pressed="${l === (P.flt || P.lv)}">${l} ${LEVELS[l].n}</button>`).join('')}</div>` : ''}</div>
    ${R.old.length ? `<button class="btn alt" data-old>${showOld ? 'Ẩn' : 'Xem lại'} ${R.old.length} bài đã xong</button>` : ''}
    <div class="units">${[...(showOld ? R.old : []), ...R.next].map(u => { const d = P.done[u.id] || []; const op = unitOpen(u, R); return `<section class="card unit${op ? '' : ' lk'}${nx[0].id === u.id ? ' cur' : ''}"><div class="row"><span class="em">${op ? u.ic : '🔒'}</span><div class="grow"><h3>${u.no}. ${u.vi}</h3><p class="mut sm">${u.en}</p></div></div><div class="path"><svg viewBox="0 0 400 62" preserveAspectRatio="none" aria-hidden="true"><path d="M0 36C40 36 60 24 100 24S160 36 200 36 260 24 300 24 360 36 400 36"/></svg>${STEPS.map((s, i) => `<button class="node ${d[i] ? 'done' : nx[0].id === u.id && nx[1] === i ? 'next' : ''}" data-u="${u.id}" data-i="${i}"><span class="tb">${stepOpen(u, i, R) ? ico(s[1]) : ico('lock')}</span>${s[0]}<span class="stars"${d[i] ? ` aria-label="${d[i]} sao"` : ''}>${d[i] ? '★'.repeat(d[i]) : ''}</span></button>`).join('')}</div></section>`; }).join('')}</div><p class="mut c">Học tới đâu, bài mới hiện ra tới đó. Từ và câu cũ sẽ quay lại đúng lúc sắp quên.</p>`;
    Plan.bind(m); $('.say', m).onclick = () => Voice.say(ph[0]); $('[data-shop]', m).onclick = () => { tab = 'pet'; render(); }; { const pb = $('[data-pet]', m); pb.onclick = e => { const v = $('.pup', pb); v.style.animation = 'none'; void v.getBoundingClientRect(); v.style.animation = `tr-${r1(['jump', 'spin', 'dance', 'wave'])} .9s`; dogSnd(fl === 'hungry' ? 'whine' : r1(['bark', 'love', 'yip']), P.pet.act); buzz(); sparkle(e.clientX || 80, e.clientY || 160, ['❤️', '💛', '✨'], 7); }; } const cb = $('[data-ck]', m); if (cb) cb.onclick = checkin; const lk = $('[data-lk]', m); if (lk) lk.onclick = linkSheet; $('[data-me]', m).onclick = () => { tab = 'me'; render(); scrollTo(0, 0); }; $('[data-set]', m).onclick = () => settings(); $('[data-next]', m).onclick = () => { sfx('power'); buzz('ok'); startStep(...nx); }; const kb = $('[data-bk]', m); if (kb) kb.onclick = () => backup(); const ob = $('[data-old]', m), ub = $('[data-up]', m), lb = $('[data-lvup]', m); if (ob) ob.onclick = () => { showOld = !showOld; const y = scrollY; render(); scrollTo(0, y); }; if (ub) ub.onclick = () => updateSheet(); if (lb) lb.onclick = () => { P.lv = P.flt = upLevel(); save(); render(); scrollTo(0, 0); };
    $$('[data-tr]', m).forEach(b => b.onclick = () => { P.tr = b.dataset.tr; save(); const y = scrollY; render(); scrollTo(0, y); }); $$('[data-lv]', m).forEach(b => b.onclick = () => { P.flt = b.dataset.lv; save(); const y = scrollY; render(); scrollTo(0, y); });
    $$('.chips', m).forEach(c => { const x = $('[aria-pressed=true]', c); if (x) c.scrollLeft = x.offsetLeft - c.offsetLeft - 60; });
    $$('.node', m).forEach(b => b.onclick = () => { const u = [...R.old, ...R.next].find(x => x.id === b.dataset.u), i = +b.dataset.i; if (!stepOpen(u, i, R)) return lockSheet(u, i, R); sfx('pop'); buzz(); startStep(u, i); });
  },
  rev(m) {
    const d = due(), all = Object.keys(P.srs).filter(word);
    m.innerHTML = `<h1>Ôn tập và thi thử</h1><div class="two_"><button class="tile_ ex_" data-ex><span>📝</span><b>Thi thử</b><small>TOEIC, IELTS, VSTEP, THPT, vào 10</small></button><button class="tile_ dr_" data-dr><span>🎯</span><b>Luyện dạng bài</b><small>${Object.keys(DRILL).length} dạng, có giải thích</small></button></div><div class="card row"><div style="width:92px;flex:none">${puppy(d.length ? 'hi' : 'yay')}</div><div class="grow stack"><p>${d.length ? `<b>${d.length} từ</b> đến lúc ôn. Nhớ lại đúng lúc sắp quên thì từ mới ở lại lâu.` : all.length ? 'Chưa có từ nào đến hạn. Bạn vẫn có thể luyện thêm.' : 'Học xong chặng Từ vựng đầu tiên, từ sẽ xuất hiện ở đây để ôn lại.'}</p>${all.length ? `<button class="btn" data-go>${d.length ? 'Ôn ngay' : 'Luyện thêm'}</button>` : ''}</div></div>
    <div class="card"><button class="li" data-g><span style="font-size:24px">📐</span><span class="grow">Sổ tay ngữ pháp<br><span class="mut sm">${UNITS.length + PAT.length} mục, giải thích bằng tiếng Việt</span></span>${ico('go')}</button><button class="li" data-w><span style="font-size:24px">🔎</span><span class="grow">Tra từ trong app<br><span class="mut sm">${VOCAB.length} từ, có phiên âm Mỹ</span></span>${ico('go')}</button></div>
    ${all.length ? `<div class="stack"><h2>Từ của bạn (${all.length})</h2><div class="card">${all.sort((a, b) => P.srs[a][0] - P.srs[b][0]).slice(0, 60).map(k => { const w = word(k); return `<button class="li" data-k="${k}"><span class="grow"><b>${w[0]}</b> <span class="ipa sm">${w[4]}</span><br><span class="mut">${w[1]}</span></span><span class="pips" aria-label="Độ nhớ ${P.srs[k][0]} trên 6">${[1, 2, 3, 4, 5, 6].map(i => `<i class="${P.srs[k][0] >= i ? 'f' : ''}"></i>`).join('')}</span></button>`; }).join('')}</div></div>` : ''}`;
    const go = $('[data-go]', m); if (go) go.onclick = () => review(d.length ? d.slice(0, 15) : pick(all, 10), !d.length);
    $('[data-ex]', m).onclick = examHub; $('[data-dr]', m).onclick = drillHub; $('[data-g]', m).onclick = grammarBook; $('[data-w]', m).onclick = dictBook; $$('[data-k]', m).forEach(b => b.onclick = () => Voice.say(word(b.dataset.k)[0]));
  },
  game(m) {
    m.innerHTML = `<h1>Chơi</h1><p class="mut">Từ trong trò chơi lấy từ mức bạn đang học và những từ đã gặp.</p><div class="card">${GAMES.map((g, i) => `<button class="li gm" data-i="${i}"><span class="em" style="font-size:30px">${g.ic}</span><span class="grow"><b class="hd" style="font-size:18px">${g.n}</b><br><span class="mut sm">${g.d}</span></span>${P.hi[g.id] ? `<span class="stat">${P.hi[g.id]}</span>` : ico('go')}</button>`).join('')}</div>`;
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
    m.innerHTML = `<div class="row"><div style="width:96px;flex:none">${puppy('hi')}</div><div class="grow"><h1>${esc(U)}</h1><p class="mut">${LEVELS[P.lv].n} (${P.lv}), TOEIC ${LEVELS[P.lv].toeic}</p></div><button class="ib" data-a="set" aria-label="Cài đặt">${ico('set')}</button></div>
    <div class="card row sp c">${[[P.xp, 'XP'], [P.best, 'chuỗi dài nhất'], [s.words, 'từ đã gặp'], [s.units, 'bài đã xong']].map(x => `<div><div class="hd" style="font-size:24px;font-weight:700">${x[0]}</div><div class="sm mut">${x[1]}</div></div>`).join('')}</div>
    <section class="card stack"><h2>7 ngày qua</h2><div class="week">${[6, 5, 4, 3, 2, 1, 0].map(i => { const v = P.hist[d0 - i] || 0; return `<div title="${v} XP"><i style="height:${v / mx * 58}px"></i>${i ? nm[(wd - i + 7) % 7] : 'Nay'}</div>`; }).join('')}</div></section>
    <section class="card stack"><h2>Nhiệm vụ hôm nay</h2>${QUESTS().map(q => `<div><div class="row sp"><span>${q[2]}</span><span class="mut sm">${q[1] ? 'Xong, +10 🦴' : `${q[3]}/${q[4]}`}</span></div><div class="meter"><i style="width:${q[3] / q[4] * 100}%"></i></div></div>`).join('')}</section>
    <section class="card stack"><h2>Phần thưởng để làm gì?</h2><ul class="note"><li><b>XP</b>: mua cún, đồ ăn, trang phục và đồ trang trí. Đang có ${wallet()} XP để tiêu, tiêu rồi thành tích vẫn giữ nguyên.</li><li><b>Xương</b>: cho cún ăn vặt và thưởng khi dạy lệnh.</li><li><b>Cún đồng hành</b>: ${esc(dogOf().n)} đang giúp bạn: ${BREED[P.pet.act].bl.map(([k, v]) => BLESS[k][1](nice(blVal(v, lvOf(P.pet.act)))).toLowerCase()).join(', ')}.</li><li><b>Nhà ấm cúng</b>: cứ 2 món trang trí được thêm 1% XP, tối đa 10%. Hiện là ${cozy()}%.</li></ul><button class="btn alt" data-a="pet">Vào nhà cún</button></section>
    <section class="stack"><h2>Huy hiệu</h2><div class="bd">${BADGES.map((b, i) => `<button data-bd="${i}" class="${P.bd.includes(b[0]) ? '' : 'lock'}" aria-label="${b[2]}">${b[1]}</button>`).join('')}</div></section>
    <section class="card"><button class="li" data-a="set"><span class="grow">Cài đặt<br><span class="mut sm">Trình độ, âm thanh, giọng nói, tài khoản</span></span>${ico('go')}</button><button class="li" data-a="bk"><span class="grow">Giữ tiến độ lâu dài</span><span class="mut">${Cloud.cfg ? (Cloud.msg ? 'Cần xem lại' : 'Tự sao lưu') : 'Chưa bật'}</span></button><button class="li" data-a="up"><span class="grow">Cập nhật app</span><span class="mut">${VER.name}</span></button></section>`;
    $$('[data-bd]', m).forEach(b => b.onclick = () => { const x = BADGES[b.dataset.bd]; toast(`${x[2]}: ${x[3]}`); });
    const A = { set: () => settings(), bk: () => backup(), up: () => updateSheet(true), pet: () => { tab = 'pet'; render(); scrollTo(0, 0); } }; $$('[data-a]', m).forEach(b => b.onclick = () => A[b.dataset.a]());
  }
};
/** Tình huống ngẫu nhiên: tên, món, giờ, địa điểm mỗi lần một khác */
const meet = () => { const d = chat(trOf()); talk({ d, once: 1 }, false); };
/* ---------- Ôn tập, sổ tay ---------- */
function review(keys, extra) {
  const ty = ['vi', 'en', 'hear', 'gap']; sfx('tap'); const xp = xpUp(keys.length * 2 * (1 + bless('rev') / 100)), list = shuf(keys).map((k, i) => { const b = P.srs[k][0]; return wordEx[b >= 3 ? ['gap', 'hear', 'en'][i % 3] : ty[i % 4]](word(k), extra ? undefined : k); });
  play(list, { title: 'Ôn tập', onEnd: acc => { quest(); P.q.rev += keys.length; const rw = [...gain(xp, 3), ...Plan.tick('rev')]; save(); endScreen({ h: 'Ôn xong!', sub: `${keys.length} từ, đúng ${Math.round(acc * 100)}%`, st: 0, xp, bone: 3, rw, next: due().length ? ['Ôn tiếp', () => review(due().slice(0, 15))] : null }); } });
}
function grammarBook() {
  sheet(`<div class="row sp"><h2>Sổ tay ngữ pháp</h2><button class="ib" data-c aria-label="Đóng">${ico('x')}</button></div><div>${UNITS.map((u, i) => `<button class="li" data-i="${i}"><span class="grow">${u.g[0]}</span><span class="mut sm">${/^[ab]\d/.test(u.id) ? u.lv : TRACKS.find(t => t.p.test(u.id)).ic}</span></button>`).join('')}</div><h2>Mẫu câu</h2><div>${PAT.map(p => `<button class="li" data-p="${p.id}"><span class="grow">${p.n}</span><span class="mut sm">${p.lv}</span></button>`).join('')}</div>`, (v, c) => { $('[data-c]', v).onclick = c; $$('[data-p]', v).forEach(b => b.onclick = () => { const p = PATID[b.dataset.p], tr = LV.includes(trOf()) || !p.act ? p.lv : trOf(), g = uniq(4, () => make(p, tr)); sheet(`<h2>${p.n}</h2><p>${p.tip}</p><ul class="note">${g.map(x => `<li><b>${x.en}</b> ${say$(x.en)}<br>${x.vi}</li>`).join('')}</ul><button class="btn" data-go>Luyện 8 câu mới</button><button class="btn alt" data-x>Đóng</button>`, (w, cc) => { $('[data-x]', w).onclick = cc; $('[data-go]', w).onclick = () => { cc(); c(); play(uniq(8, () => sent(p.id, tr)).map((x, i) => i < 3 ? sx.gap(x) : auto(x)), { title: p.n, onEnd: acc => { const rw = gain(12, 2); endScreen({ h: 'Xong rồi!', sub: `${p.n}, đúng ${Math.round(acc * 100)}%`, st: 0, xp: 12, bone: 2, rw }); } }); }; }); }); $$('[data-i]', v).forEach(b => b.onclick = () => { const u = UNITS[b.dataset.i]; sheet(`<h2>${u.g[0]}</h2><ul class="note">${u.g[1].map(x => `<li>${x}</li>`).join('')}</ul><button class="btn" data-p>Luyện điểm này</button><button class="btn alt" data-x>Đóng</button>`, (w, cc) => { $('[data-x]', w).onclick = cc; $('[data-p]', w).onclick = () => { cc(); c(); startStep(u, 1); }; }); }); });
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
/** Chỉ nhận dữ liệu đúng kiểu từ mã sao lưu */
function cleanP(d) {
  const f = fresh(), num = x => Number.isFinite(x) && x >= 0 ? x : 0; if (!d || d.v !== 1 || !LV.includes(d.lv)) throw 0;
  f.lv = d.lv; f.flt = LV.includes(d.flt) ? d.flt : d.lv; f.tr = TRACKS.some(t => t.id === d.tr) ? d.tr : 'gt'; f.goal = [20, 40, 60, 80, 150].includes(d.goal) ? d.goal : 60; if (f.goal === 40 || f.goal === 80) f.goal = 60;
  for (const k of ['xp', 'bone', 'st', 'best', 'last']) f[k] = num(d[k]); for (const k in f.n) f.n[k] = num((d.n || {})[k]);
  for (const k in d.hist || {}) if (/^\d+$/.test(k)) f.hist[k] = num(d.hist[k]); for (const g of GAMES) if ((d.hi || {})[g.id]) f.hi[g.id] = num(d.hi[g.id]);
  for (const u of UNITS) if (Array.isArray((d.done || {})[u.id])) f.done[u.id] = [0, 1, 2, 3, 4].map(i => Math.min(3, num(d.done[u.id][i])));
  for (const k in d.done || {}) if (/^(a1|a2|b1|b2|it|ht|lg|kt|bh)~\d{1,4}$/.test(k) && Array.isArray(d.done[k])) f.done[k] = [0, 1, 2, 3, 4].map(i => Math.min(3, num(d.done[k][i])));
  for (const k in d.ps || {}) if (PATID[k] && Array.isArray(d.ps[k])) f.ps[k] = [Math.min(BOX.length - 1, num(d.ps[k][0])), num(d.ps[k][1])];
  for (const k in d.srs || {}) if ((/^[a-z0-9-]+:\d$/.test(k) || k.startsWith('b:')) && word(k) && Array.isArray(d.srs[k])) f.srs[k] = [Math.min(BOX.length - 1, num(d.srs[k][0])), num(d.srs[k][1])];
  f.bd = BADGES.map(b => b[0]).filter(x => (d.bd || []).includes(x)); f.rate = [.8, 1, 1.15].includes(d.rate) ? d.rate : 1; f.bk = num(d.bk); f.spent = num(d.spent); f.ex = (Array.isArray(d.ex) ? d.ex : []).filter(x => Array.isArray(x) && EXAMS[x[0]] && Object.prototype.hasOwnProperty.call(EXAMS, x[0])).map(x => [x[0], num(x[1]), String(x[2]).slice(0, 8), Math.min(100, num(x[3]))]).slice(-40); f.mo = num(d.mo); for (const k in d.dk || {}) if (Object.prototype.hasOwnProperty.call(DRILL, k)) f.dk[k] = Math.min(1, num(d.dk[k])); if (d.sp && Object.prototype.hasOwnProperty.call(SPRINT, d.sp.k) && [14, 30].includes(d.sp.n)) f.sp = { k: d.sp.k, n: d.sp.n, tg: num(d.sp.tg), d0: num(d.sp.d0) }; if (d.sg) { f.sg = { e: Math.min(NODES.length, num(d.sg.e) | 0), s: {}, c: {} }; NODES.forEach((_, i) => { if ((d.sg.s || {})[i]) f.sg.s[i] = Math.min(3, num(d.sg.s[i])); }); for (const k of ['mail', 'spk', 'ally', 'sam', 'prf', 'end']) if (typeof (d.sg.c || {})[k] === 'string') f.sg.c[k] = d.sg.c[k].slice(0, 8); } if (d.ck) f.ck = { d: num(d.ck.d), n: Math.min(7, num(d.ck.n)) }; for (const k in d.unl || {}) if (/^([a-z]\w-\d|[a-z]\w~\d{1,4})$/.test(k)) f.unl[k] = 1; if (d.set && SONGS.propertyIsEnumerable(d.set.trackH)) f.set.trackH = d.set.trackH; f.frz = num(d.frz); for (const k of ['mus', 'sfx', 'voi']) if (d.set && Number.isFinite(d.set[k])) f.set[k] = Math.min(1, Math.max(0, d.set[k])); if (d.set) { f.set.vib = d.set.vib ? 1 : 0; f.set.lm = d.set.lm ? 1 : 0; for (const k of ['ad', 'sau', 'svi']) f.set[k] = d.set[k] === 0 ? 0 : 1; if (SONGS.propertyIsEnumerable(d.set.track)) f.set.track = d.set.track; f.gd = [0, 1, 2].includes(d.gd) ? d.gd : 1; f.set.vx = {}; for (const v of VOX) { const t = (d.set.vx || {})[v[0]]; if (typeof t === 'string' && t) f.set.vx[v[0]] = t.slice(0, 160); } for (const k of ['va', 'vf', 'vm']) f.set[k] = String(d.set[k] || '').slice(0, 160); } f.pet = cleanPet(d.pet, d); f.mic = d.mic === 0 ? 0 : 1; f.theme = ['auto', 'light', 'dark'].includes(d.theme) ? d.theme : 'auto'; return f;
}
/* ---------- Cập nhật trong app ---------- */
const UPSRC = 'https://raw.githubusercontent.com/longly-98/Puppy-pro-english/main/www/', RELS = 'https://github.com/longly-98/Puppy-pro-english/raw/main/download/PuppyPro.apk';
const PWA = { reg: null };
/** Tìm bản mới. Trả về thông tin bản mới, hoặc null nếu đang dùng bản mới nhất. */
async function findUpdate() {
  if (Nat.post) {
    const r = await fetch(UPSRC + 'update.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; const m = await r.json();
    if (!Number.isInteger(m.v) || !Array.isArray(m.notes) || !m.files || !Object.entries(m.files).every(([f, h]) => /^[a-z]+\.(js|css|html)$/.test(f) && /^[0-9a-f]{64}$/.test(h))) throw 0;
    return m.v > VER.n ? { name: String(m.name), notes: m.notes.map(String), files: m.files, v: m.v, shell: +m.shell || 1 } : null;
  }
  if (!PWA.reg) return null; await PWA.reg.update(); const w = PWA.reg.installing; if (w) await new Promise(k => w.addEventListener('statechange', () => { if (w.state !== 'installing') k(); }));
  if (!PWA.reg.waiting) return null; let m = {}; try { m = await (await fetch('update.json?t=' + Date.now(), { cache: 'no-store' })).json(); } catch (e) { /* chưa đọc được ghi chú, vẫn cập nhật được */ } return { name: String(m.name || 'mới'), notes: Array.isArray(m.notes) ? m.notes.map(String) : [], pwa: 1 };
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
/** Thẻ báo bản mới ở màn đăng nhập và chọn trình độ. Chèn thêm chứ không vẽ lại, để không mất chữ đang gõ */
function upBar() { if (!upd || P && P.lv) return; const box = $('.auth', app) || $('.wrap', app); if (!box || $('.upb', box)) return; const b = el(`<button type="button" class="card row upb"><span class="gi_">🚀</span><span class="grow"><b>Có bản mới ${esc(upd.name)}</b><br><span class="sm">${upd.notes[0] ? esc(upd.notes[0]) : 'Chạm để cập nhật'}</span></span>${ico('go')}</button>`); b.onclick = () => updateSheet(); box.prepend(b); }
/** Tự tìm bản mới khi mở app và khi quay lại app, cách nhau ít nhất 30 phút. Có bản mới thì báo ngay ở trang chính */
let upAt = 0; const autoUpdate = async () => { if (upd || Date.now() - upAt < 18e5 || noNet()) return; upAt = Date.now(); try { upd = await findUpdate(); upBar(); if (upd && P && P.lv && !playing && !$('#layer').firstChild) { if (tab === 'home') render(); sfx('item', 3); toast(`Có bản mới ${upd.name}. Mở trang chính để cập nhật.`); } } catch (e) { upAt = 0; } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoUpdate(); });
/* ---------- Trò chơi ---------- */
const gamePool = () => { const known = VOCAB.filter(x => P.srs[x.k]), a = VOCAB.filter(x => x.tr === trOf()); return [...new Map([...known, ...a].map(x => [x.w[0], x])).values()]; };
function arena(body) {
  const root = el(`<div class="play"><header><button class="ib" aria-label="Thoát">${ico('x')}</button><div class="grow big" data-q style="text-align:center"></div><span class="stat" data-s></span><span class="gmd" aria-hidden="true"></span></header>${body}<div class="gbg" aria-hidden="true">${rep(9, i => `<i style="left:${(i * 37) % 96}%;animation-delay:-${i * 1.7}s;animation-duration:${11 + i % 4 * 3}s;font-size:${22 + i % 3 * 12}px">${['⭐', '🐾', '💛', '🎈', '✨'][i % 5]}</i>`)}</div></div>`); app.append(root); const who = fv(), gm = $('.gmd', root); gm.innerHTML = puppy('hi', undefined, 0, who); let gt = 0;
  const g = { root, dead: false, q: $('[data-q]', root), s: $('[data-s]', root), end() { g.dead = true; Voice.stop(); root.remove(); playing = null; } }; const leave = () => { g.end(); render(); }; $('.ib', root).onclick = leave; playing = { leave, game: 1, hit(ok) { root.classList.remove('hy', 'hn'); void root.offsetWidth; root.classList.add(ok ? 'hy' : 'hn'); gm.innerHTML = puppy(ok ? 'yay' : 'sad', undefined, 0, who); if (GR() < .3) dogSnd(ok ? r1(['yip', 'arf']) : 'whine', who); clearTimeout(gt); gt = setTimeout(() => { gm.innerHTML = puppy('hi', undefined, 0, who); }, 900); } }; mood(); return g;
}
const GAMES = [
  { id: 'ball', ic: '🎾', n: 'Cún bắt bóng', d: 'Chạm đúng quả bóng có từ tiếng Anh trước khi nó rơi', run() {
    const g = arena(`<div class="sky"><div class="ground">${puppy('yay')}</div></div>`), sky = $('.sky', g.root), pool = gamePool(); let cmb = 0, life = lives(), sc = 0, balls = [], cur = null, last = 0, sp = 52 * dsp();
    const hud = () => { g.s.textContent = `${'❤️'.repeat(life)} ${sc}`; };
    const wave = () => { balls.forEach(b => b.e.remove()); cur = pick(pool, 1)[0]; const ws = shuf([cur.w, ...pick(pool.filter(x => x.w[1] !== cur.w[1]), 2).map(x => x.w)]); g.q.textContent = cur.w[1]; const W = sky.clientWidth;
      balls = ws.map((w, i) => { const e = el(`<button class="drop">${w[0]}</button>`); sky.append(e); const slot = W / 3, x = Math.max(4, Math.min(W - e.offsetWidth - 4, slot * i + (slot - e.offsetWidth) / 2)); const b = { e, w, x, y: -70 - (i % 2 ? 78 : Math.random() * 20) }; e.onpointerdown = ev => { ev.preventDefault(); hit(b); }; e.onclick = ev => { if (!ev.detail) hit(b); }; return b; }); };
    const hit = b => { if (g.dead || !balls.includes(b)) return; if (b.w === cur.w) { burst(b.e, 9); sc++; cmb++; comboUp(g, cmb); sfx('ok', cmb); buzz(); sp += 3.5; Voice.say(b.w[0]); hud(); wave(); } else { b.e.style.background = 'var(--redbg)'; b.e.style.color = 'var(--red)'; balls = balls.filter(x => x !== b); setTimeout(() => b.e.remove(), 250); lose(); } };
    const lose = () => { cmb = 0; life--; hud(); sfx('no'); buzz('no'); $('.sky', g.root).classList.add('shk'); setTimeout(() => { const k = $('.sky', g.root); if (k) k.classList.remove('shk'); }, 400); if (life <= 0) { g.end(); gameEnd('ball', sc, 'quả bóng', GAMES[0].run); return true; } };
    const tick = t => { if (g.dead) return; const dt = Math.min(.05, (t - (last || t)) / 1000); last = t; const H = sky.clientHeight - 80; let miss = false; for (const b of balls) { b.y += sp * dt; b.e.style.transform = `translate(${b.x}px,${b.y}px)`; if (b.y > H && b.w === cur.w) miss = true; } if (miss) { toast(`${cur.w[1]} = ${cur.w[0]}`); if (lose()) return; wave(); } requestAnimationFrame(tick); };
    hud(); wave(); requestAnimationFrame(tick);
  } },
  { id: 'ear', ic: '👂', n: 'Tai thính', d: 'Phân biệt cặp âm người Việt hay lẫn, 10 lượt', run() {
    const g = arena('<div class="stage"><div></div></div><div class="foot"><div></div></div>'), b = $('.stage>div', g.root), f = $('.foot div', g.root), ps = pick(PAIRS, 10); let i = 0, sc = 0;
    const go = () => { if (g.dead) return; if (i >= ps.length) { g.end(); return gameEnd('ear', sc, 'trên 10 lượt đúng', GAMES[1].run); } const p = ps[i++], a = Math.random() < .5 ? 0 : 1; g.q.textContent = 'Bạn nghe thấy từ nào?'; g.s.textContent = `${i}/10`; f.innerHTML = ''; $('.foot', g.root).className = 'foot';
      b.innerHTML = `<div class="c" style="padding:30px 0"><button class="snd xl" aria-label="Nghe lại">${ico('snd')}</button></div><div class="grid2"><button class="opt">${p[0]}</button><button class="opt">${p[1]}</button></div>`; const play1 = () => Voice.say(p[a], GD === 0); $('.snd', b).onclick = play1; play1();
      $$('.opt', b).forEach((o, j) => o.onclick = () => { const ok = j === a; if (ok) sc++; sfx(ok ? 'ok' : 'no', sc); buzz(ok ? 'ok' : 'no'); if (ok) burst(o, 9); $$('.opt', b).forEach((y, z) => { y.classList.add(z === a ? 'y' : 'n'); y.onclick = () => Voice.say(p[z]); }); $('.foot', g.root).className = 'foot ' + (ok ? 'ok' : 'no'); f.innerHTML = `<div><div class="hd">${ok ? 'Thính quá!' : 'Nhầm rồi'}</div><div>${p[2]}.</div><div class="sm">Chạm từng từ để nghe so sánh.</div></div>`; const n = el('<button class="btn">Tiếp</button>'); n.onclick = go; f.append(n); }); };
    go();
  } },
  { id: 'fast', ic: '⚡', n: '60 giây', d: 'Nghĩa đúng hay sai? Trả lời càng nhiều càng tốt', run() {
    const g = arena('<div class="stage"><div style="align-content:center"></div></div><div class="foot"><div class="grid2" style="grid-template-columns:1fr 1fr"><button class="btn bad" data-n>Sai</button><button class="btn" data-y>Đúng</button></div></div>'), b = $('.stage>div', g.root), pool = gamePool(); let sc = 0, left = 60 + extra(), cur, ok, combo = 0;
    const nx = () => { cur = pick(pool, 1)[0]; ok = Math.random() < .5; const m = ok ? cur.w[1] : pick(pool.filter(x => x.w[1] !== cur.w[1]), 1)[0].w[1]; b.innerHTML = `<div class="card wc"><div class="w">${cur.w[0]}</div><div class="ipa">${cur.w[4]}</div><h2>${m}</h2></div><p class="c mut" style="min-height:24px">${combo >= 3 ? `Liền ${combo} câu đúng!` : ''}</p>`; };
    const ans = a => { if (g.dead) return; sfx(a === ok ? 'ok' : 'no', combo + 1); buzz(a === ok ? 'tap' : 'no'); if (a === ok) { burst($('.wc', b), 6); combo++; comboUp(g, combo); sc += combo >= 5 ? 2 : 1; } else { combo = 0; toast(`${cur.w[0]} = ${cur.w[1]}`); } g.s.textContent = sc; nx(); };
    $('[data-y]', g.root).onclick = () => ans(true); $('[data-n]', g.root).onclick = () => ans(false); g.s.textContent = 0; g.q.textContent = '60 giây'; nx();
    const t = setInterval(() => { if (g.dead) return clearInterval(t); g.q.textContent = `${--left} giây`; if (left <= 5 && left > 0) sfx('tick'); if (left <= 0) { clearInterval(t); g.end(); gameEnd('fast', sc, 'điểm', GAMES[2].run); } }, 1000);
  } },
  { id: 'mem', ic: '🃏', n: 'Lật thẻ', d: 'Tìm 6 cặp từ và nghĩa, nhớ vị trí càng ít lượt càng tốt', run() {
    const g = arena('<div class="stage"><div><div class="grid2" style="grid-template-columns:repeat(3,1fr)"></div></div></div>'), box = $('.grid2', g.root), ps = pick(gamePool(), [4, 6, 8][GD]), N = ps.length; let open1 = null, lock = T_(1) > 0, turns = 0, left = N, combo = 0;
    const cards = shuf(ps.flatMap((p, i) => [[i, p.w[0], 1], [i, p.w[1], 0]])); g.q.textContent = 'Lật hai thẻ'; g.s.textContent = '0 lượt';
    cards.forEach((c, k) => { const e = el(`<button class="opt mc" style="--k:${k}" aria-label="Thẻ úp"><span class="mi"><span class="mb">🐾</span><span class="mf"></span></span></button>`); const show = v => { if (v) $('.mf', e).textContent = c[1]; else setTimeout(() => { if (!e.classList.contains('sel')) $('.mf', e).textContent = ''; }, 260); e.classList.toggle('sel', v); e.setAttribute('aria-label', v ? c[1] : 'Thẻ úp'); }; box.append(e); setTimeout(() => { if (!g.dead) sfx('flip'); if (k === N * 2 - 1) lock = false; }, T_(120 + k * 70));
      e.onclick = () => { if (lock || e.classList.contains('sel') || e.classList.contains('y')) return; show(true); sfx('flip'); buzz(); if (c[2]) Voice.say(c[1]); if (!open1) { open1 = { c, e, show }; return; } turns++; g.s.textContent = `${turns} lượt`; const o = open1; open1 = null; if (o.c[0] === c[0]) { [o.e, e].forEach(x => { x.classList.remove('sel'); x.classList.add('y'); setTimeout(() => { if (!g.dead) burst(x, 12); }, T_(230)); }); combo++; setTimeout(() => { if (g.dead) return; sfx('ok', N + 1 - left); buzz('ok'); dogSnd('yip', P.pet.act); if (combo >= 2) { const n = combo; $$('.cbo', g.root).forEach(x => x.remove()); const t = el(`<b class="cbo">${n} cặp liền!</b>`); g.root.append(t); setTimeout(() => t.remove(), 850); } }, T_(230)); if (!--left) setTimeout(() => { if (g.dead) return; $$('.mc', box).forEach(x => x.classList.add('win')); sfx('power'); setTimeout(() => { if (g.dead) return; g.end(); gameEnd('mem', Math.max(1, 24 - Math.round(turns * 6 / N)), `điểm sau ${turns} lượt`, GAMES[3].run); }, T_(1100)); }, T_(900)); } else { combo = 0; lock = true; setTimeout(() => { if (g.dead) return; sfx('no'); buzz('no'); [o.e, e].forEach(x => x.classList.add('bad')); }, T_(380)); setTimeout(() => { if (g.dead) return; [o.e, e].forEach(x => x.classList.remove('bad')); sfx('flip'); o.show(false); show(false); lock = false; }, 1150); } }; });
  } }
];
/* Không cho phóng to thu nhỏ: Safari bỏ qua viewport nên phải chặn cả cử chỉ */
['gesturestart', 'gesturechange', 'gestureend'].forEach(e => document.addEventListener(e, x => x.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
/* iOS: bàn phím che màn hình mà không thu nhỏ trang, nên tự đẩy phần chân lên */
if (window.visualViewport) visualViewport.addEventListener('resize', () => { const k = Math.abs(visualViewport.scale - 1) > .02 ? 0 : Math.max(0, innerHeight - visualViewport.height); document.documentElement.style.setProperty('--kb', (k > 80 ? k : 0) + 'px'); if (k > 80 && playing) scrollTo(0, 0); });
/* Nút Back của Android */
window.__back = () => { const top = $('#layer').lastElementChild; if (top) { if (!top.dataset.lock) top.close(); return ''; } if (playing) { playing.leave(); return ''; } if (P && P.lv && tab !== 'home') { tab = 'home'; render(); return ''; } return 'exit'; };
