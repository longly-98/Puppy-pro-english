/* Âm thanh: hiệu ứng và tiếng cún tổng hợp trên máy, nhạc nền phát từ tệp, rung */
'use strict';
const setOf = k => P && P.set ? P.set[k] : { mus: .35, sfx: .7, voi: 1, vib: 1, lm: 0, track: 'rand', trackH: 'rand' }[k];
const Snd = {
  c: null, sg: null, mg: null, nb: null, chk: 0,
  /** Safari trên iPhone: mặc định Web Audio im theo nút gạt im lặng. Kiểu 'playback' thì vẫn kêu; lúc dùng micro trả về 'auto' */
  sess(t) { try { if (navigator.audioSession && !Nat.post) navigator.audioSession.type = t; } catch (e) { /* máy không hỗ trợ */ } },
  /** Gọi trong lần chạm: đánh thức bộ âm. Sau nửa giây mà đồng hồ âm thanh vẫn đứng im thì dựng bộ âm mới */
  wake() {
    if (Snd.hold || !Snd.init()) return; const c = Snd.c, t = c.currentTime, n = Date.now(); if (n - Snd.chk < 1500) return; Snd.chk = n;
    setTimeout(() => { if (Snd.c !== c || Snd.hold || document.hidden || c.state === 'running' && c.currentTime > t) return; Snd.dead = true; }, 600); if (!Snd.dead) return; Snd.dead = false; Music.stop(); Music.on = ''; Music.buf.clear(); Snd.c = null; try { c.close(); } catch (e) { /* đã đóng */ } Snd.init(); mood();
  },
  /** Mở sau lần chạm đầu tiên, theo quy định của trình duyệt */
  init() {
    if (Snd.c && Snd.c.state === 'closed') Snd.c = null; if (Snd.c) { if (Snd.c.state !== 'running' && !Snd.hold) Snd.c.resume().catch(() => {}); return Snd.c; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    Snd.sess('playback'); const c = Snd.c = new A(), lim = c.createDynamicsCompressor(); lim.connect(c.destination); Snd.sg = c.createGain(); Snd.mg = c.createGain(); Snd.sg.connect(lim); Snd.mg.connect(lim); Snd.mg.gain.value = 0;
    const n = Snd.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; Snd.vol(); return c;
  },
  vol() { if (!Snd.c) return; const t = Snd.c.currentTime; Snd.sg.gain.setTargetAtTime(setOf('sfx') * 2, t, .02); Snd.mg.gain.setTargetAtTime(document.documentElement.dataset.v ? 0 : setOf('mus') * .75, t, document.documentElement.dataset.v ? .03 : .35); },
  /** f: tần số, to: trượt tới, at: trễ (giây) */
  tone(f, dur, { to, at = 0, type = 'sine', v = .3, out, a = .008 } = {}) {
    const c = Snd.c; if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(out || Snd.sg); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur, { at = 0, f = 1200, q = 1, v = .3, type = 'bandpass', to, out } = {}) {
    const c = Snd.c; if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = Snd.nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(g); g.connect(out || Snd.sg); s.start(t, Math.random() * .8); s.stop(t + dur + .02);
  }
};
const arp = (fs, gap, o) => fs.forEach((f, i) => Snd.tone(f, .22, { at: i * gap, type: 'triangle', v: .26, ...o }));
const FX = {
  tap: () => Snd.tone(620, .06, { to: 880, v: .12 }), pick: () => Snd.tone(440, .08, { to: 660, v: .16, type: 'triangle' }),
  ok: n => { const k = Math.min(n || 1, 8), b = 523.25 * Math.pow(2, (k - 1) * 2 / 12); arp([b, b * 1.26, b * 1.5], .07); Snd.tone(b * 2, .35, { at: .2, v: .13 }); },
  no: () => { Snd.tone(220, .2, { to: 160, type: 'triangle', v: .28 }); Snd.tone(165, .3, { at: .13, to: 110, type: 'triangle', v: .26 }); },
  coin: () => { Snd.tone(988, .08, { type: 'square', v: .08 }); Snd.tone(1319, .32, { at: .07, type: 'square', v: .08 }); },
  buy: () => { FX.coin(); Snd.noise(.12, { at: .02, f: 5000, v: .1 }); arp([784, 988, 1175], .09, { v: .14 }); },
  win: () => { [[523, 0], [659, .12], [784, .24], [1047, .38], [784, .56], [1047, .68]].forEach(([f, t]) => { Snd.tone(f, .34, { at: t, type: 'triangle', v: .26 }); Snd.tone(f / 2, .34, { at: t, v: .16 }); }); Snd.noise(.5, { at: .7, f: 7000, v: .08, type: 'highpass' }); },
  lose: () => arp([392, 349, 311, 262], .16, { v: .22 }), pop: () => Snd.tone(300, .09, { to: 900, v: .22 }), flip: () => Snd.noise(.07, { f: 2500, v: .16 }), jump: () => Snd.tone(260, .24, { to: 720, type: 'square', v: .08 }),
  hit: () => { Snd.noise(.18, { f: 300, v: .5 }); Snd.tone(130, .2, { to: 60, v: .35 }); }, tick: () => Snd.tone(1200, .03, { v: .07, type: 'square' }), place: () => { Snd.tone(180, .12, { to: 90, v: .4 }); Snd.noise(.06, { f: 900, v: .2 }); },
  splash: () => [0, .16, .3].forEach(t => { Snd.noise(.22, { at: t, f: 900, to: 2600, v: .2 }); Snd.tone(500 + t * 900, .12, { at: t + .05, to: 1300, v: .1 }); }), squeak: () => { Snd.tone(900, .1, { to: 1700, v: .2 }); Snd.tone(1600, .12, { at: .13, to: 850, v: .16 }); },
  dig: () => [0, .13, .26].forEach(t => Snd.noise(.1, { at: t, f: 500, v: .35 })), chest: () => { Snd.noise(.2, { f: 400, v: .2 }); arp([523, 784, 1047, 1319, 1568], .08, { at: 0 }); }
};
/** Phát hiệu ứng. Im lặng khi micro đang nghe. */
Object.assign(FX, {
  whoosh: () => Snd.noise(.26, { f: 500, to: 3400, v: .16, q: .8 }), bub: n => { Snd.tone(380 + Math.min(n || 1, 10) * 55, .1, { to: 1300, v: .24 }); Snd.noise(.05, { f: 5000, v: .14 }); }, power: () => arp([523, 659, 784, 1047, 1319], .05, { type: 'square', v: .09 }), lock: () => { Snd.noise(.05, { f: 1800, v: .25 }); Snd.tone(150, .13, { at: .06, to: 110, type: 'square', v: .12 }); },
  horn: () => { [0, .3].forEach(t => [349, 440, 523].forEach(f => Snd.tone(f, .24, { at: t, type: 'sawtooth', v: .07, a: .02 }))); for (let i = 0; i < 6; i++) Snd.noise(.09, { at: .6 + i * .13, f: 900, v: .16 }); }, throw: () => Snd.tone(700, .3, { to: 240, v: .14, type: 'triangle' }), boom: () => { Snd.noise(.35, { f: 900, to: 120, v: .55, type: 'lowpass' }); Snd.tone(160, .3, { to: 45, v: .45 }); }, boss: () => { [98, 104, 98, 147].forEach((f, i) => Snd.tone(f, .3, { at: i * .22, type: 'sawtooth', v: .14 })); Snd.tone(420, .6, { at: .7, to: 760, type: 'sawtooth', v: .08 }); },
  over: () => { arp([523, 494, 440, 392], .17, { v: .24 }); Snd.tone(262, .9, { at: .7, v: .26, type: 'triangle' }); }, finish: () => { [[523, 0], [523, .13], [523, .26], [698, .4], [880, .62], [1047, .84]].forEach(([f, t]) => { Snd.tone(f, .32, { at: t, type: 'square', v: .09 }); Snd.tone(f / 2, .32, { at: t, type: 'triangle', v: .2 }); }); Snd.noise(.9, { at: .84, f: 6500, v: .09, type: 'highpass' }); },
  levelup: () => { arp([523, 659, 784, 1047, 1319, 1568], .085, { v: .24 }); [1047, 1319, 1568].forEach(f => Snd.tone(f, 1, { at: .56, v: .15, type: 'triangle' })); Snd.noise(.9, { at: .5, f: 7000, v: .08, type: 'highpass' }); },
  door: () => { Snd.noise(.34, { f: 380, to: 2600, v: .2, q: .7 }); arp([659, 880], .13, { at: 0, v: .16 }); }, brush: () => { Snd.noise(.16, { f: 3200, to: 5200, v: .16, q: 1.5 }); }, lull: () => [784, 659, 587, 523, 659, 523].forEach((f, i) => Snd.tone(f, .9, { at: i * .42, v: .16, a: .03 })),
  count: () => Snd.tone(900, .035, { v: .09, type: 'triangle' }), stamp: () => { Snd.tone(140, .18, { to: 60, v: .5 }); Snd.noise(.1, { f: 1400, v: .3 }); Snd.tone(1568, .5, { at: .08, v: .12 }); }, item: n => Snd.tone(587 * Math.pow(1.122, (n || 0) * 2), .25, { type: 'triangle', v: .24 })
});
const sfx = (k, x) => { if ((k === 'ok' || k === 'no') && playing && playing.hit) playing.hit(k === 'ok'); if (!setOf('sfx') || Snd.quiet || Voice.cur || !Snd.init()) return; Snd.vol(); FX[k](x); };
/* ---------- Tiếng cún: p là độ cao giọng theo giống ---------- */
/** Một tiếng phát ra từ cổ họng: nguồn răng cưa qua hai dải cộng hưởng, thêm hơi thở. f: [[tần số, lúc]], F: hai dải vang */
function throat(f, dur, { at = 0, v = .5, F = [650, 1500], F2, br = .25, a = .012, vib = 0, type = 'sawtooth' } = {}) {
  const c = Snd.c; if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), n = c.createBufferSource(), ng = c.createGain(); o.type = type; o.frequency.setValueAtTime(f[0][0], t); f.slice(1).forEach(([x, k]) => o.frequency.exponentialRampToValueAtTime(x, t + k * dur));
  if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 6; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + dur * .45); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  n.buffer = Snd.nb; n.loop = true; ng.gain.value = br; n.connect(ng); F.forEach((x, i) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 3.2 + i * 2; b.frequency.setValueAtTime(x, t); if (F2) b.frequency.linearRampToValueAtTime(F2[i], t + dur); const m = c.createGain(); m.gain.value = i ? .7 : 1.5; o.connect(b); ng.connect(b); b.connect(m); m.connect(g); }); { const q = c.createGain(); q.gain.value = .68; g.connect(q); q.connect(Snd.sg); } o.start(t); o.stop(t + dur + .03); n.start(t, Math.random() * .7); n.stop(t + dur + .03);
}
const Dog = {
  bark(p = 1, n = 2) { for (let i = 0; i < n; i++) throat([[170 * p, 0], [390 * p, .22], [190 * p, 1]], .17, { at: i * .24, v: .85, F: [560 * p, 1350 * p], F2: [820 * p, 1100 * p], br: .5 }); },
  arf(p = 1) { [0, .15].forEach((at, i) => throat([[300 * p, 0], [560 * p, .3], [330 * p, 1]], .12, { at, v: .75, F: [760 * p, 1900 * p], br: .4 })); throat([[330 * p, 0], [640 * p, .3], [300 * p, 1]], .2, { at: .36, v: .8, F: [780 * p, 1800 * p], br: .4 }); },
  yip(p = 1) { [0, .16].forEach((at, i) => throat([[520 * p, 0], [(860 + i * 120) * p, .4], [600 * p, 1]], .12, { at, v: .6, F: [1050 * p, 2300 * p], br: .15 })); },
  whine(p = 1) { throat([[620 * p, 0], [900 * p, .45], [640 * p, 1]], .5, { v: .42, F: [900 * p, 1900 * p], br: .08, a: .08, type: 'triangle' }); throat([[820 * p, 0], [560 * p, 1]], .45, { at: .58, v: .36, F: [800 * p, 1700 * p], br: .08, a: .06, type: 'triangle' }); },
  growl(p = 1) { throat([[95 * p, 0], [120 * p, .5], [85 * p, 1]], .7, { v: .6, F: [320, 900], br: .7, vib: 14 }); },
  howl(p = 1) { throat([[260 * p, 0], [520 * p, .22], [560 * p, .6], [330 * p, 1]], 1.5, { v: .55, F: [520 * p, 1000 * p], F2: [700 * p, 1200 * p], br: .1, a: .12, vib: 7 }); },
  giggle(p = 1) { for (let i = 0; i < 5; i++) throat([[(520 + i % 2 * 90) * p, 0], [700 * p, .5], [480 * p, 1]], .09, { at: i * .12, v: .42, F: [900 * p, 2000 * p], br: .6 }); },
  /* tiếng cưng nựng: chủ nựng "aww", cún liếm chụt */
  aww(p = 1) { throat([[300, 0], [390, .25], [230, 1]], .8, { v: .42, F: [760, 1150], F2: [430, 800], br: .12, a: .07, vib: 4 }); Dog.kiss(p, .75); },
  kiss(p = 1, at = 0) { [0, .2].forEach(t => { Snd.noise(.09, { at: at + t, f: 1400, to: 4200, v: .22, q: 3 }); Snd.tone(500 * p, .07, { at: at + t + .03, to: 1300 * p, v: .16 }); }); },
  sniff() { [0, .17, .34, .6].forEach(at => Snd.noise(.09, { at, f: 2600, to: 3800, v: .42, q: 1.4 })); }, yawn(p = 1) { throat([[420 * p, 0], [760 * p, .35], [300 * p, 1]], 1.1, { v: .36, F: [700 * p, 1500 * p], F2: [420 * p, 900 * p], br: .3, a: .15 }); }, sneeze(p = 1) { throat([[400 * p, 0], [900 * p, .8]], .16, { v: .3, F: [900, 2000] }); Snd.noise(.22, { at: .18, f: 3000, to: 1200, v: .5, q: .7 }); },
  eat() { for (let i = 0; i < 6; i++) { Snd.noise(.07, { at: i * .19, f: 1700 + (i % 2) * 900, v: .6, q: 2 }); Snd.noise(.05, { at: i * .19 + .07, f: 600, v: .2 }); } }, gulp() { Snd.tone(300, .12, { to: 140, v: .3 }); },
  pant() { for (let i = 0; i < 7; i++) Snd.noise(.11, { at: i * .15, f: i % 2 ? 1700 : 1000, v: .5, q: 1.6 }); }, snore() { throat([[80, 0], [95, 1]], .8, { v: .3, F: [240, 600], br: .9, a: .2 }); Snd.tone(900, .5, { at: .9, to: 500, v: .05 }); },
  love(p = 1) { Dog.yip(p); Dog.kiss(p, .34); arp([880, 1109, 1319], .1, { at: 0, v: .1 }); }, robo() { [660, 880, 550, 990].forEach((f, i) => Snd.tone(f, .08, { at: i * .09, type: 'square', v: .1 })); }
};
const dogSnd = (k, id) => { if (!setOf('sfx') || Snd.quiet || Voice.cur || !Snd.init()) return; Snd.vol(); const b = BREED[id] || BREED.vang; if (id === 'robo' && /bark|yip|whine|love|arf|howl|giggle/.test(k)) Dog.robo(); if (Dog[k]) Dog[k](b.p); };
/* ---------- Nhạc nền: các bản thu trong www/music, phát ngẫu nhiên theo từng nơi ---------- */
const SONGS = {
  morning: { n: 'Morning Light', at: 'home pet' }, canon: { n: 'Canon in D (lofi)', at: 'home' }, joy: { n: 'Ode to Joy', at: 'home end' }, bossa: { n: 'Porch Bossa', at: 'home pet' },
  cozy: { n: 'Cozy Café', at: 'pet home' }, ragtime: { n: 'The Entertainer', at: 'pet game' }, gymno: { n: 'Gymnopédie (night)', at: 'night' }, dream: { n: 'Cloud Dream', at: 'night' },
  turk: { n: 'Turkish March', at: 'game' }, funk: { n: 'Street Funk', at: 'game' }, rush: { n: 'Speed Up', at: 'game' }
};
const Music = {
  on: '', song: '', last: '', src: null, g: null, tk: 0, buf: new Map(), bad: 0,
  pool(k) { const w = k === 'home' ? setOf('trackH') : k === 'pet' ? setOf('track') : ''; if (SONGS[w]) return [w]; const t = k === 'pet' && typeof isNight === 'function' && isNight() ? ['pet', 'night'] : [k]; return Object.keys(SONGS).filter(x => SONGS[x].at.split(' ').some(y => t.includes(y))); },
  /** k: home, pet, game, end hoặc '' để tắt. Bản đang phát hợp nơi mới thì phát tiếp, không ngắt */
  play(k) { if (!setOf('mus')) k = ''; if (k === Music.on) return; Music.on = k; if (!k) return Music.stop(); if (!Snd.init()) { Music.on = ''; return; } if (Music.src && Music.pool(k).includes(Music.song)) return; Music.next(); },
  stop() { Music.tk++; const { src, g } = Music; Music.src = Music.g = null; if (!src || !Snd.c) return; const t = Snd.c.currentTime; src.onended = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .16); try { src.stop(t + .9); } catch (e) { /* đã dừng */ } },
  async load(k) {
    const b = Music.buf; if (b.has(k)) return b.get(k); const get = async (u, g = fetch) => { const r = await g(u); if (!r.ok) throw 0; return r.arrayBuffer(); }, f = `music/${k}.m4a`; let d; try { d = await get(f); if (d.byteLength < 9000) throw 0; } catch (e) { d = await get(f, upGet); }
    const a = await new Promise((ok, no) => { const p = Snd.c.decodeAudioData(d, ok, no); if (p && p.catch) p.catch(no); }); if (b.size > 1) b.delete(b.keys().next().value); b.set(k, a); return a;
  },
  /** Bản kế tiếp: bốc ngẫu nhiên, không lặp lại bản vừa phát */
  async next(want) {
    Music.stop(); const id = Music.tk, P_ = Music.pool(Music.on), o = P_.filter(x => x !== Music.last), k = want || r1(o.length ? o : P_); if (!k) return; Music.song = Music.last = k; let a; try { a = await Music.load(k); } catch (e) { if (id === Music.tk && ++Music.bad < 4) setTimeout(() => { if (id === Music.tk) Music.next(); }, 1500); return; }
    if (id !== Music.tk || !Music.on) return; Music.bad = 0; Snd.vol(); const c = Snd.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = a; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(1, c.currentTime + .7); s.connect(g); g.connect(Snd.mg); s.onended = () => { if (Music.src === s) Music.next(); }; s.start(); Music.src = s; Music.g = g;
  }
};
/** Chọn nhạc theo chỗ đang đứng. Trong bài học mặc định không có nhạc để dễ nghe. */
function mood() { if (!playing || playing.end || playing.game) Snd.quiet = false; if (!P || document.hidden) return Music.play(''); Music.play(playing && playing.exam ? '' : !playing ? (tab === 'pet' ? 'pet' : 'home') : playing.end ? 'end' : playing.game ? 'game' : playing.shop ? 'pet' : playing.set ? 'home' : setOf('lm') && !IOSW ? 'home' : ''); }
/** Trước khi micro nghe: tắt hẳn âm để không lẫn vào giọng người học */
const hush = on => { Snd.hold = on; if (!Snd.c) return; if (on) { Snd.sess('auto'); Snd.c.suspend().catch(() => {}); } else { Snd.sess('playback'); Snd.c.resume().catch(() => {}); } };
document.addEventListener && (['pointerdown', 'touchend', 'click'].forEach(ev => document.addEventListener(ev, () => { if (Snd.hold) return; const off = !Snd.c || Snd.c.state !== 'running'; Snd.wake(); if (off) mood(); }, true)), document.addEventListener('visibilitychange', () => { if (!Snd.c) return; if (document.hidden) { Music.play(''); Snd.c.suspend().catch(() => {}); } else { Snd.init(); mood(); } }));
/* ---------- Rung ---------- */
let hapEl; const buzz = (k = 'tap') => {
  if (!setOf('vib')) return; const ms = { tap: 12, ok: [18, 40, 18], no: [60, 50, 60], big: [30, 40, 30, 40, 80] }[k];
  if (Nat.post) { if ((Nat.caps.shell || 1) >= 3) Nat.post({ c: 'buzz', k }); return; } if (navigator.vibrate) { navigator.vibrate(ms); return; }
  if (IOSW) { if (!hapEl) { hapEl = el('<label style="position:fixed;left:-99px;opacity:0" aria-hidden="true"><input type="checkbox" switch tabindex="-1"></label>'); document.body.append(hapEl); } hapEl.click(); } // Safari rung nhẹ khi công tắc đổi trạng thái
};
