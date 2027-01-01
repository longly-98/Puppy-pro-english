/* Tra nghĩa tại chỗ: chạm từ nào hiện nghĩa ngay cạnh từ đó; nút Dịch hiện nghĩa dưới từng đoạn, từng câu thoại */
'use strict';
const VNC = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
/** Các dạng gốc có thể có của một từ: bỏ sở hữu cách, số nhiều, đuôi thì, so sánh, trạng từ */
function stems(w) {
  const o = [w], a = x => { if (x.length > 1 && !o.includes(x)) o.push(x); }; if (/'s$|s'$/.test(w)) { a(w.replace(/'s$|'$/, '')); w = w.replace(/'s$|'$/, ''); }
  if (/ies$/.test(w)) a(w.replace(/ies$/, 'y')); if (/es$/.test(w)) a(w.slice(0, -2)); if (/s$/.test(w) && !/ss$/.test(w)) a(w.slice(0, -1));
  for (const s of ['ied', 'ier', 'iest', 'ily']) if (w.endsWith(s)) a(w.slice(0, -s.length) + 'y');
  for (const s of ['ed', 'ing', 'er', 'est', 'ly', 'ers']) if (w.endsWith(s)) { const b = w.slice(0, -s.length); a(b); a(b + 'e'); if (/([a-z])\1$/.test(b)) a(b.slice(0, -1)); }
  return o;
}
let DICT = null;
/** Trả về [từ, nghĩa, ví dụ, nghĩa ví dụ, phiên âm] hoặc undefined */
const lookup = w => {
  if (!DICT) { DICT = new Map(); for (const x of VOCAB) { const v = x.w, k = v[0].toLowerCase(); if (!DICT.has(k)) DICT.set(k, v); } for (const x of VOCAB) { const v = x.w, k = (v[5] || '').toLowerCase(); if (k && !DICT.has(k) && !GL[k]) DICT.set(k, v); } }
  w = w.toLowerCase().replace(/[’‘]/g, "'").replace(/é/g, 'e').replace(/^[^a-z]+|[^a-z]+$/g, ''); if (!w) return; const g = k => Object.prototype.hasOwnProperty.call(GL, k) ? [k, GL[k][0], '', '', GL[k][1]] : undefined;
  for (const k of stems(w)) { const v = DICT.get(k) || g(k); if (v) return v; }
  if (w.includes('-')) { const p = w.split('-').map(lookup); if (p.every(Boolean)) return [w, p.map(x => x[1].split(/[;,]/)[0]).join(' + '), '', '', '']; }
};
/* ---------- Bản dịch cả câu ---------- */
const kEn = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), sents = t => { const o = []; let p = 0, m; const re = /[.!?…]+["”']?(\s+)(?=["“'A-ZÀ-Ỹ0-9★])/g; while ((m = re.exec(t))) { if (/(?:^|[^A-Za-z])(?:Mr|Mrs|Ms|Dr|St)$/.test(t.slice(0, m.index))) continue; o.push(t.slice(p, m.index + m[0].length - m[1].length)); p = m.index + m[0].length; } o.push(t.slice(p)); return o.filter(Boolean); };
let RV = null; const rvAdd = (en, vi) => { if (en && vi) RV.set(kEn(en), [en, vi]); };
/** Nhớ thêm một câu đang hiện trên màn hình cùng bản dịch của nó */
const reg = (en, vi) => { rvAll(); rvAdd(en, vi); };
function rvAll() {
  if (RV) return RV; RV = new Map(); for (const v of VOCAB) if (v.w[3]) rvAdd(v.w[2], v.w[3]); for (const u of UNITS) { rvAdd(u.r.x, u.r.v); u.s.forEach(x => rvAdd(x[0], x[1])); u.d.t.forEach(t => rvAdd(t[0], t[1])); }
  for (const d of DOC) d.x.forEach((x, i) => rvAdd(x, d.v[i])); for (const d of CLO) rvAdd(d.x.map((x, i) => x + (d.g[i] ? d.g[i][0] : '')).join(''), d.v[0]); for (const d of [...DLG, ...TLK]) d.x.forEach((l, i) => rvAdd(Array.isArray(l) ? l[1] : l, d.v[i]));
  for (const C of SAGA) { C.e.forEach(e => { e.w.forEach(w => rvAdd(w[0], w[1])); e.x.forEach(l => l[0] === 's' ? rvAdd(l[2], l[3]) : l[0] === 'c' ? l[3].forEach(o => rvAdd(o[1], o[2])) : l[0] !== 'q' && rvAdd(l[1], l[2])); }); C.m.t.forEach(t => rvAdd(t[0], t[1])); } for (const r of REPLY) { rvAdd(...r[1]); rvAdd(...r[2]); }
  return RV;
}
/** Nghĩa của nguyên một câu hoặc một cụm, không có thì trả về '' */
function viOf(en) {
  const go = t => { const k = kEn(t); if (!k) return ''; const r = rvAll().get(k); return r ? r[1] : TV[h32(k)] || ''; }; let v = go(en); if (v) return v;
  const t = en.replace(/^\s*(?:\d+\.?|[A-F]\.?|Woman:|Man:|[A-Z][a-z]+ \(\d+:\d+\):)\s+/, ''); if (t !== en && (v = go(t))) return v; const S = sents(en); if (S.length > 1) { const q = S.map(go); if (q.every(Boolean)) return q.join(' '); } return '';
}
/** Câu chứa vị trí i trong đoạn txt, kèm nghĩa. all: chỉ dịch được cả đoạn */
function sentAt(txt, i) {
  const S = sents(txt); let p = 0, n = 0; for (; n < S.length; n++) { const at = txt.indexOf(S[n], p); p = at + S[n].length; if (i <= p) break; } n = Math.min(n, S.length - 1); const s = S[n].trim(), v = viOf(s); if (v) return { s, v };
  const w = viOf(txt); if (w) { const T = sents(w); return T.length === S.length ? { s, v: T[n] } : { s: txt.trim(), v: w, all: 1 }; } return { s, v: '' };
}
const WPop = {
  el: null, hl: null, on: '',
  close() { if (WPop.el) WPop.el.remove(); if (WPop.hl) WPop.hl.remove(); WPop.el = WPop.hl = null; WPop.on = ''; },
  /** Khung nhỏ cạnh từ: chọn dịch từ hoặc dịch câu. h: { w, rect, txt, i } */
  open(h) {
    WPop.close(); const { w, rect } = h, v = lookup(w), S = sentAt(h.txt, h.i), one = !S.v || kEn(S.s) === kEn(w); WPop.hl = el(`<i class="whl" aria-hidden="true"></i>`); Object.assign(WPop.hl.style, { left: rect.left - 3 + 'px', top: rect.top - 1 + 'px', width: rect.width + 6 + 'px', height: rect.height + 2 + 'px' });
    WPop.el = el(`<div class="wpop" role="dialog" aria-label="Dịch">${one ? '' : '<div class="wseg"><button data-m="w">Dịch từ</button><button data-m="s">Dịch câu</button></div>'}<div class="wb_"></div><s></s></div>`); document.body.append(WPop.hl, WPop.el); const p = WPop.el, B = $('.wb_', p);
    const place = () => { const W = p.offsetWidth, H = p.offsetHeight, c = rect.left + rect.width / 2, x = Math.max(8, Math.min(innerWidth - W - 8, c - W / 2)), ab = rect.top - 14, be = innerHeight - rect.bottom - 14, up = H + 6 <= ab || ab >= be; p.style.maxHeight = Math.max(120, up ? ab : be) + 'px'; const h_ = p.offsetHeight; p.style.left = x + 'px'; p.style.top = (up ? rect.top - h_ - 11 : rect.bottom + 11) + 'px'; p.classList.toggle('dn_', !up); $('s', p).style.left = Math.max(12, Math.min(W - 24, c - x - 7)) + 'px'; };
    const show = m => {
      $$('[data-m]', p).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); const base = v && v[0].toLowerCase() !== w.toLowerCase() ? v[0] : '', say = m === 'w' ? w : S.s;
      B.innerHTML = m === 'w' ? `<div class="row"><b>${esc(w)}</b>${base ? `<span class="sm mut">${esc(base)}</span>` : ''}<button class="rb" aria-label="Nghe">${ico('snd')}</button></div>${v && v[4] ? `<div class="ipa_">${esc(v[4])}</div>` : ''}<div class="mn_">${v ? esc(v[1]) : 'Tên riêng hoặc từ chưa có trong từ điển'}</div>` : `<div class="row"><span class="sm en_">${esc(S.s)}</span><button class="rb" aria-label="Nghe">${ico('snd')}</button></div><div class="mn_">${esc(S.v)}</div>`;
      $('.rb', B).onclick = e => { e.stopPropagation(); Voice.say(say); }; p.scrollTop = 0; place();
    };
    $$('[data-m]', p).forEach(b => b.onclick = () => { sfx('tap'); show(b.dataset.m); }); show('w');
  },
  /** Từ nằm dưới điểm chạm, kèm cả đoạn chứa nó */
  at(x, y, box) {
    let n, i; if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); if (c) { n = c.offsetNode; i = c.offset; } } else if (document.caretRangeFromPoint) { const c = document.caretRangeFromPoint(x, y); if (c) { n = c.startContainer; i = c.startOffset; } }
    if (!n || n.nodeType !== 3 || isVi(n.data)) return null; const s = n.data, ok = c => /[A-Za-zé'’-]/.test(c || ''); if (!ok(s[i]) && ok(s[i - 1])) i--; if (!ok(s[i])) return null; let a = i, b = i; while (ok(s[a - 1])) a--; while (ok(s[b + 1])) b++; while (a < b && /['’-]/.test(s[a])) a++; while (b > a && /['’-]/.test(s[b])) b--;
    const w = s.slice(a, b + 1); if (!/[A-Za-z]/.test(w)) return null; const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b + 1); const q = [...r.getClientRects()].find(k => x >= k.left - 6 && x <= k.right + 6 && y >= k.top - 6 && y <= k.bottom + 6); if (!q) return null;
    /* gom chữ của khối chứa từ, bỏ phần tiếng Việt và biểu tượng */
    let blk = n.parentElement; while (blk.parentElement && blk !== box && /^(B|I|S|U|SPAN|EM)$/.test(blk.tagName)) blk = blk.parentElement; let txt = '', at = 0; const it = document.createTreeWalker(blk, 4); let t; while ((t = it.nextNode())) { if (t.parentElement.closest('svg,.rb,.vi_,.vi_t,.nm_,.lt_,.qn_') || isVi(t.data)) continue; if (t === n) at = txt.length + a; txt += t.data; } return { w, rect: q, txt, i: at };
  }
};
const isVi = t => VNC.test(t.replace(/café/gi, ''));
/* vùng chữ tiếng Anh chạm được */
const TAPZ = '.doc p,.txt-en,.big,.note li,.bub,.nar,.fbk,.ev_ p,.dv_ p,.qx,.wd,.tx_,.wc,.rvw .opt,.wpop .en_', NOTAP = 'button:not(.bub):not(.nar),a,input,textarea,select,label', HOLD = '.opt,.sq,.errb,.tile';
/** Câu đang kiểm tra nghĩa của một từ: chưa trả lời thì chưa cho dịch, kẻo lộ đáp án */
const lockTr = t => { const k = t.closest('.play'); return !!(k && k.dataset.lk) && !!t.closest('.stage'); };
const inExam = t => !!t.closest('.exam:not(.setv)');
if (document.addEventListener) {
  let hold = 0, held = false;
  document.addEventListener('pointerdown', e => { const t = e.target; held = false; clearTimeout(hold); if (!t.closest || !t.closest(HOLD) || inExam(t) || !t.closest('.play') || playing && playing.game) return; const { clientX: x, clientY: y } = e; hold = setTimeout(() => { if (lockTr(t)) { held = true; return toast('Trả lời xong sẽ dịch được từ này.'); } const h = WPop.at(x, y, t.closest(HOLD)); if (!h) return; held = true; buzz(); WPop.open(h); WPop.on = '1'; }, 430); }, true);
  for (const k of ['pointerup', 'pointercancel', 'pointermove']) document.addEventListener(k, e => { if (k !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(hold); }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest(HOLD)) e.preventDefault(); });
  document.addEventListener('click', e => {
    if (held) { held = false; e.stopPropagation(); e.preventDefault(); return; } const t = e.target; if (!t.closest || WPop.el && WPop.el.contains(t)) return; const had = WPop.on; WPop.close();
    const tb = t.closest('[data-dich]'); if (tb) { e.stopPropagation(); trAll(tb); return; } if (inExam(t) || t.closest(NOTAP) || !t.closest(TAPZ)) return;
    const h = WPop.at(e.clientX, e.clientY, t.closest(TAPZ)); if (!h) return; const id = h.w + Math.round(h.rect.left) + Math.round(h.rect.top); if (id === had) return; if (!lookup(h.w) && !/^[A-Z]/.test(h.w) && !t.closest('.doc,.txt-en,.bub,.nar')) return;
    if (lockTr(t)) return toast('Trả lời xong sẽ dịch được từ này.'); WPop.open(h); WPop.on = id; if (!t.closest('button')) Voice.say(h.w);
  }, true);
  document.addEventListener('scroll', e => { if (WPop.el && !WPop.el.contains(e.target)) WPop.close(); }, true); window.addEventListener('resize', () => WPop.close());
}
/* ---------- Nút dịch tất cả: hiện nghĩa dưới từng câu và từng đáp án ---------- */
const TRB = '.big,.errl,.opt,.sq,.bub,.wc>h2';
function trAll(tb) {
  const doc = tb.dataset.dich === 'doc', q = tb.closest('.stage>div,.rvc_,.foot,.ask_'), card = doc && !q, c = card ? tb.closest('.doc,.card') : q || tb.closest('.sheet') || tb.parentElement; if (!card && lockTr(tb)) return toast('Trả lời xong sẽ dịch được câu này.');
  const on = tb.getAttribute('aria-pressed') !== 'true'; tb.setAttribute('aria-pressed', on); tb.lastElementChild.textContent = on ? 'Ẩn dịch' : doc ? 'Dịch' : 'Dịch tất cả'; sfx('tap'); if (card) { c.classList.toggle('dich', on); return; }
  $$('.doc,.card', c).concat(c.matches('.doc,.card') ? [c] : []).forEach(x => { if ($('.vi_t', x)) { x.classList.toggle('dich', on); const k = $('[data-dich=doc]', x); if (k) { k.setAttribute('aria-pressed', on); k.lastElementChild.textContent = on ? 'Ẩn dịch' : 'Dịch'; } } });
  $$(TRB, c).forEach(x => { if (!on) { delete x.dataset.vx; return; } const k = x.cloneNode(true); $$('svg,.rb,.lt_,.vi_,.vi_t,[hidden],i', k).forEach(z => z.remove()); const t = k.textContent.replace(/\s+/g, ' ').trim(); if (!/[A-Za-z]{2}|^[AI]$/.test(t) || isVi(t) || /^[A-F]$/.test(t)) return; const v = viOf(t) || (S => S.length > 1 && S.every(viOf) ? S.map(viOf).join(' ') : '')(sents(t)) || (/^[A-Za-z'’-]+$/.test(t) && lookup(t) || [])[1]; if (v) x.dataset.vx = v; });
}
const trAllBtn = `<button class="trb all_" type="button" data-dich="all" aria-pressed="false">${ico('chat')}<span>Dịch tất cả</span></button>`;
/** Nghĩa hiện kèm sau khi trả lời: câu hoàn chỉnh, hoặc đáp án đúng */
function afterVi(ex) {
  const q = ex.q; if (ex.wd || ex.t === 'match') return ''; if (ex.t === 'mcq' && typeof q === 'string' && q.includes('___')) return ex.sn ? '' : viOf(el(`<i>${q}</i>`).textContent);
  const o = ex.t === 'mcq' ? el(`<i>${ex.opts[0]}</i>`).textContent : ex.t === 'read4' || ex.t === 'duo' ? ex.q[1][0] : ex.t === 'err' ? ex.x[1].map(p => p[1] || p[0]).join(' ') + ex.x[2] : ex.t === 'xform' ? ex.x[3][0] : ex.t === 'tfng' ? ex.f[0] : ''; if (!o || isVi(o)) return ''; const v = viOf(o); return v ? `${o} → ${v}` : '';
}
/* ---------- Đoạn văn có bản dịch ---------- */
const trBtn = `<button class="trb" type="button" data-dich="doc" aria-pressed="false">${ico('chat')}<span>Dịch</span></button>`;
/** Ghép từng đoạn với bản dịch của nó */
const pv = (en, vi) => `<div class="docb">${en.map((p, i) => `<p>${p}</p>${vi && vi[i] ? `<p class="vi_t">${esc(vi[i])}</p>` : ''}`).join('')}</div>`;
const trCard = (title, en, vi) => el(`<div class="card doc"><div class="row sp"><p class="kick">${esc(title)}</p>${trBtn}</div>${pv(en.map(esc), vi)}</div>`);
