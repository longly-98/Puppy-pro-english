/* Âm thanh tổng hợp ngay trên máy (không có tệp nhạc nào): hiệu ứng, tiếng cún, nhạc nền, rung */
'use strict';
const setOf = k => P && P.set ? P.set[k] : { mus: .35, sfx: .7, voi: 1, vib: 1, lm: 0, track: 'cozy', trackH: 'home' }[k];
const Snd = {
  c: null, sg: null, mg: null, nb: null,
  /** Mở sau lần chạm đầu tiên, theo quy định của trình duyệt */
  init() {
    if (Snd.c) { if (Snd.c.state === 'suspended' && !Snd.hold) Snd.c.resume().catch(() => {}); return Snd.c; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    const c = Snd.c = new A(), lim = c.createDynamicsCompressor(); lim.connect(c.destination); Snd.sg = c.createGain(); Snd.mg = c.createGain(); Snd.sg.connect(lim); Snd.mg.connect(lim); Snd.mg.gain.value = 0;
    const n = Snd.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; Snd.vol(); return c;
  },
  vol() { if (!Snd.c) return; const t = Snd.c.currentTime; Snd.sg.gain.setTargetAtTime(setOf('sfx') * 2, t, .02); Snd.mg.gain.setTargetAtTime(setOf('mus') * .5 * (document.documentElement.dataset.v ? .25 : 1), t, .15); },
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
  count: () => Snd.tone(900, .035, { v: .09, type: 'triangle' }), stamp: () => { Snd.tone(140, .18, { to: 60, v: .5 }); Snd.noise(.1, { f: 1400, v: .3 }); Snd.tone(1568, .5, { at: .08, v: .12 }); }, item: n => Snd.tone(587 * Math.pow(1.122, (n || 0) * 2), .25, { type: 'triangle', v: .24 })
});
const sfx = (k, x) => { if (!setOf('sfx') || Snd.quiet || Voice.cur || !Snd.init()) return; Snd.vol(); FX[k](x); };
/* ---------- Tiếng cún: p là độ cao giọng theo giống ---------- */
const Dog = {
  bark(p = 1, n = 2) { for (let i = 0; i < n; i++) { const at = i * .2; Snd.tone(520 * p, .13, { at, to: 210 * p, type: 'sawtooth', v: .2 }); Snd.tone(330 * p, .12, { at, to: 150 * p, type: 'square', v: .1 }); Snd.noise(.09, { at, f: 1300 * p, v: .32 }); } },
  yip(p = 1) { [0, .13, .28].forEach((at, i) => Snd.tone(760 * p + i * 90, .1, { at, to: 1150 * p, type: 'triangle', v: .24 })); },
  whine(p = 1) { Snd.tone(620 * p, .34, { to: 980 * p, v: .2, a: .06 }); Snd.tone(960 * p, .5, { at: .32, to: 520 * p, v: .2, a: .05 }); },
  growl(p = 1) { Snd.tone(110 * p, .5, { to: 90 * p, type: 'sawtooth', v: .14, a: .05 }); Snd.noise(.45, { f: 260, v: .2 }); },
  eat() { for (let i = 0; i < 6; i++) { Snd.noise(.07, { at: i * .19, f: 1700 + (i % 2) * 900, v: .32, q: 2 }); Snd.noise(.05, { at: i * .19 + .07, f: 600, v: .2 }); } }, gulp() { Snd.tone(300, .12, { to: 140, v: .3 }); },
  pant() { for (let i = 0; i < 6; i++) Snd.noise(.1, { at: i * .16, f: i % 2 ? 1500 : 1000, v: .13 }); }, snore() { Snd.noise(.8, { f: 220, to: 420, v: .14 }); Snd.tone(900, .5, { at: .9, to: 500, v: .05 }); },
  love(p = 1) { Dog.yip(p); arp([880, 1109, 1319], .1, { at: 0, v: .1 }); }, robo() { [660, 880, 550, 990].forEach((f, i) => Snd.tone(f, .08, { at: i * .09, type: 'square', v: .1 })); }
};
const dogSnd = (k, id) => { if (!setOf('sfx') || Snd.quiet || Voice.cur || !Snd.init()) return; Snd.vol(); const b = BREED[id] || BREED.vang; if (id === 'robo' && /bark|yip|whine|love/.test(k)) Dog.robo(); if (Dog[k]) Dog[k](b.p); };
/* ---------- Nhạc nền: hợp âm và giai điệu gốc, chạy theo nhịp ---------- */
const SONGS = {
  cozy: { n: 'Quán ấm', bpm: 84, ch: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], root: 48, mel: [16, , 19, , 23, , 19, 16, 21, , , 19, 16, , , , 17, , 21, , 24, , 21, 17, 19, , 23, , 26, , , ,], drum: .5, wave: 'triangle' },
  sunny: { n: 'Nông trại nắng', bpm: 112, ch: [[0, 4, 7, 12], [5, 9, 12, 17], [7, 11, 14, 19], [0, 4, 7, 12]], root: 50, mel: [12, 16, 19, , 16, , 19, 24, 21, , 17, , 21, 24, , , 23, , 19, 23, 26, , 23, 19, 16, 19, 12, , , , 16, ,], drum: 1, wave: 'square' },
  night: { n: 'Đêm sao', bpm: 66, ch: [[0, 3, 7, 10], [8, 12, 15, 19], [3, 7, 10, 14], [10, 14, 17, 21]], root: 45, mel: [24, , , , 22, , 19, , 20, , , , , , 15, , 19, , , 22, , , 26, , 22, , , , , , , ,], drum: 0, wave: 'sine' },
  home: { n: 'Buổi sáng', bpm: 96, ch: [[0, 4, 7, 14], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 17]], root: 53, mel: [12, , 16, 19, , 16, 14, , 17, , 21, , 24, 21, , , 16, , 19, 21, , 19, 16, , 14, , 19, , 23, , 19, ,], drum: .7, wave: 'triangle' },
  end: { n: 'Tổng kết', bpm: 104, ch: [[0, 4, 7, 12], [7, 11, 14, 19], [9, 12, 16, 21], [5, 9, 12, 17]], root: 55, mel: [12, , , 16, , 19, , , 14, , , 19, , 23, , , 16, , , 21, , 24, , , 17, , 21, , 24, , 28, ,], drum: .6, wave: 'triangle' },
  game: { n: 'Giờ chơi', bpm: 138, ch: [[0, 7, 12, 16], [9, 16, 21, 24], [5, 12, 17, 21], [7, 14, 19, 23]], root: 48, mel: [24, , 24, 28, , 31, , 28, 21, , 24, , 28, , 24, , 29, , 33, , 29, 24, , 21, 26, , 31, , 35, , 31, ,], drum: 1.4, wave: 'square' }
};
const Music = {
  on: '', i: 0, next: 0, tm: 0,
  play(k) { if (!setOf('mus')) k = ''; if (k === Music.on) return; Music.on = k; clearInterval(Music.tm); if (!k) return; if (!Snd.init()) { Music.on = ''; return; } Music.i = 0; Music.next = Snd.c.currentTime + .1; Music.tm = setInterval(Music.step, 60); },
  step() {
    const c = Snd.c, s = SONGS[Music.on]; if (!s || !c || c.state !== 'running') return; Snd.vol(); if (Music.next < c.currentTime - .5) Music.next = c.currentTime + .05;
    while (Music.next < c.currentTime + .2) {
      const i = Music.i, at = Math.max(0, Music.next - c.currentTime), st = 30 / s.bpm, ch = s.ch[(i >> 3) % 4], hz = n => 440 * Math.pow(2, (s.root + n - 69) / 12), o = { out: Snd.mg };
      if (i % 8 === 0) ch.forEach(n => Snd.tone(hz(n), st * 7.5, { ...o, at, v: .09, a: .08 })); if (i % 4 === 0) Snd.tone(hz(ch[0] - 12), st * 3, { ...o, at, type: 'triangle', v: .26 });
      if (i % 2 === 1) Snd.tone(hz(ch[(i >> 1) % 4] + 12), st * 1.2, { ...o, at, type: 'sine', v: .07 });
      const m = s.mel[i % 32]; if (m != null && (i >> 5) % 4 !== 3) Snd.tone(hz(m), st * 1.8, { ...o, at, type: s.wave, v: s.wave === 'square' ? .05 : .15 });
      if (s.drum) { if (i % 4 === 0) Snd.tone(120, .14, { ...o, at, to: 45, v: .32 * s.drum }); if (i % 4 === 2) Snd.noise(.09, { ...o, at, f: 1900, v: .13 * s.drum }); Snd.noise(.03, { ...o, at, f: 8000, type: 'highpass', v: .045 * s.drum }); }
      Music.i++; Music.next += st;
    }
  }
};
/** Chọn nhạc theo chỗ đang đứng. Trong bài học mặc định không có nhạc để dễ nghe. */
function mood() { if (!P || document.hidden) return Music.play(''); Music.play(!playing ? (tab === 'pet' ? setOf('track') : setOf('trackH')) : playing.end ? 'end' : playing.game ? 'game' : playing.shop || playing.set ? setOf('track') : setOf('lm') && !IOSW ? setOf('trackH') : ''); }
/** Trước khi micro nghe: tắt hẳn âm để không lẫn vào giọng người học */
const hush = on => { Snd.hold = on; if (!Snd.c) return; if (on) Snd.c.suspend().catch(() => {}); else Snd.c.resume().catch(() => {}); };
document.addEventListener && (['pointerdown', 'touchend', 'click'].forEach(ev => document.addEventListener(ev, () => { if (!Snd.hold && (!Snd.c || Snd.c.state !== 'running')) { Snd.init(); mood(); } }, true)), document.addEventListener('visibilitychange', () => { if (!Snd.c) return; if (document.hidden) { Music.play(''); Snd.c.suspend().catch(() => {}); } else { Snd.init(); mood(); } }));
/* ---------- Rung ---------- */
let hapEl; const buzz = (k = 'tap') => {
  if (!setOf('vib')) return; const ms = { tap: 12, ok: [18, 40, 18], no: [60, 50, 60], big: [30, 40, 30, 40, 80] }[k];
  if (Nat.post) { if ((Nat.caps.shell || 1) >= 3) Nat.post({ c: 'buzz', k }); return; } if (navigator.vibrate) { navigator.vibrate(ms); return; }
  if (IOSW) { if (!hapEl) { hapEl = el('<label style="position:fixed;left:-99px;opacity:0" aria-hidden="true"><input type="checkbox" switch tabindex="-1"></label>'); document.body.append(hapEl); } hapEl.click(); } // Safari rung nhẹ khi công tắc đổi trạng thái
};
