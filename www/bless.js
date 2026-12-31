/* Chúc phúc của cún: độ hiếm, cấp độ, danh sách yêu thích và cách cộng dồn */
'use strict';
const RAR = [['Thường', '#6b7f9e', '○'], ['Hiếm', '#2f7de0', '◆'], ['Sử thi', '#9a4fd8', '✦'], ['Huyền thoại', '#e08a00', '♛']];
/* Loại chúc phúc: biểu tượng, câu mô tả, trần tối đa khi cộng dồn */
const BLESS = {
  xp: ['⭐', v => `+${v}% XP mỗi chặng học`, 60], rev: ['🔁', v => `+${v}% XP khi ôn tập`, 150], game: ['🎮', v => `+${v}% XP trò chơi`, 100], bone: ['🦴', v => `+${v} xương mỗi chặng`, 12], life: ['❤️', v => `+${v} mạng trong trò chơi`, 3], time: ['⏳', v => `+${v} giây trò tính giờ`, 40],
  hint: ['✂️', v => `${v} lần bỏ đáp án sai mỗi bài`, 5], shield: ['🛡️', v => `Giữ chuỗi khi nghỉ quá 2 ngày (sức mạnh ${v})`, 5], shop: ['🏷️', v => `Giảm ${v}% giá cửa hàng`, 35], check: ['🎁', v => `+${v}% XP điểm danh`, 150], luck: ['🍀', v => `${v}% cơ hội rơi quà sau mỗi chặng`, 60], combo: ['🔥', v => `+${v} XP mỗi khi đúng liền 5 câu`, 15],
  heart: ['💬', v => `+${v} tim khi trò chuyện`, 3], rank: ['🏆', v => `Dễ lên hạng trò chơi hơn ${v}%`, 30], bond: ['💞', v => `Cún lên cấp nhanh hơn ${v}%`, 150], feed: ['🍲', v => `Cún lâu đói hơn ${v}%`, 150], quest: ['📜', v => `+${v} xương mỗi nhiệm vụ`, 15]
};
const MAXLV = 20, bondLv = b => Math.min(MAXLV, Math.floor(Math.sqrt(b / 6)) + 1), lvNeed = l => 6 * l * l, lvOf = id => bondLv(P.pet.dogs[id].b);
/** Giá trị một chúc phúc ở cấp l: mỗi cấp tăng 10% */
const blVal = (base, l) => base * (1 + .1 * (l - 1)), nice = v => { const r = Math.round(v * 10) / 10; return String(r).replace('.', ','); };
const favs = () => { const G = P && P.pet; if (!G) return ['vang']; const f = (G.fav || []).filter(id => G.dogs[id]).slice(0, slots()); return f.length ? f : [G.act]; };
/** Một bé yêu thích ngẫu nhiên để hiện trong hiệu ứng */
const fv = () => r1(favs());
/** Bé ngoài danh sách góp 10% ở cấp 1, tăng dần tới 50% ở cấp 20 */
const share = id => favs().includes(id) ? 1 : .1 + .4 * (lvOf(id) - 1) / (MAXLV - 1);
function bless(k) {
  if (!P || !P.pet) return 0; let s = 0; for (const id of Object.keys(P.pet.dogs)) { const b = BREED[id].bl.find(x => x[0] === k); if (!b) continue; const d = P.pet.dogs[id], h = Math.max(0, d.f - (Date.now() - d.t) / 36e5 * 100 / 50); s += blVal(b[1], lvOf(id)) * share(id) * (h < 20 && k !== 'shield' ? .5 : 1); }
  return Math.min(BLESS[k][2], s);
}
const blessN = k => Math.floor(bless(k) + 1e-6), off = c => Math.ceil(c * (1 - bless('shop') / 100));
const blRows = (id, l, full) => BREED[id].bl.map(([k, b]) => { const v = blVal(b, l), n = blVal(b, l + 1); return `<div class="blr"><span>${BLESS[k][0]}</span><span class="grow">${BLESS[k][1](nice(v))}</span>${full && l < MAXLV ? `<small>→ ${nice(n)}</small>` : ''}</div>`; }).join('');
const rarTag = id => { const r = RAR[BREED[id].r]; return `<span class="rar" style="--rc:${r[1]}">${r[2]} ${r[0]}</span>`; };
/** Lên cấp: chúc mừng khi thân thiết vượt mốc */
function lvCheck(id) { const d = P.pet.dogs[id], l = bondLv(d.b); if (d.lv == null) d.lv = l; if (l <= d.lv) return false; d.lv = l; save(); if (!T_(1) || playing && !playing.end) return true; sfx('levelup'); buzz('big'); setTimeout(() => dogSnd('howl', id), 500); cover(`<div class="ci"><div class="lvd">${puppy('yay', undefined, 0, id)}</div><h1>${esc(d.n)} lên cấp ${l}!</h1><div class="blc">${blRows(id, l)}</div></div>`, 'lvu', 2300, () => {}); return true; }
const addBond = (id, n) => { P.pet.dogs[id].b += n * (1 + bless('bond') / 100); };
/** Học xong: các bé yêu thích thân hơn, có thể nhặt được quà */
function blessAfter() { favs().forEach(id => addBond(id, 3)); const o = []; if (GR() * 100 < bless('luck')) o.push(['🍀', `Cún nhặt được: ${gift(1)[0]}`]); favs().forEach(id => { const d = P.pet.dogs[id], l = bondLv(d.b); if (d.lv != null && l > d.lv) { d.lv = l; o.push(['💞', `${esc(d.n)} lên cấp ${l}, chúc phúc mạnh hơn`]); } }); return [...o, ...mileNews()]; }
/* Ô yêu thích: 1 ô có sẵn, đạt mốc được thêm ô miễn phí, hoặc mua bằng XP. Tối đa 5 ô */
const MAXSLOT = 5, SLOTC = [1500, 3000, 5000, 8000];
const MILES = [['Học xong 25 chặng', () => stats().steps, 25], ['Giữ chuỗi 7 ngày', () => P.best, 7], ['Nuôi 5 bé cún', () => Object.keys(P.pet.dogs).length, 5], ['Có một bé đạt cấp 10', () => Math.max(...Object.keys(P.pet.dogs).map(lvOf)), 10]];
const milesOk = () => MILES.filter(m => m[1]() >= m[2]).length, slots = () => Math.min(MAXSLOT, 1 + milesOk() + (P.pet.slb || 0)), slotCost = () => SLOTC[Math.min(P.pet.slb || 0, 3)];
function buySlot() { if (slots() >= MAXSLOT) { toast('Đã đủ 5 ô.'); return false; } if (!pay(off(slotCost()))) return false; P.pet.slb = (P.pet.slb || 0) + 1; save(); sfx('chest'); buzz('big'); return true; }
/** Đạt mốc mới thì báo ngay ở màn tổng kết */
function mileNews() { const n = milesOk(), o = []; if (n > (P.pet.mil || 0)) { if (slots() > Math.min(MAXSLOT, 1 + (P.pet.mil || 0) + (P.pet.slb || 0))) o.push(['🌟', 'Mở thêm 1 ô cún yêu thích']); P.pet.mil = n; } return o; }
function toggleFav(id) { const G = P.pet; G.fav = favs().slice(); if (G.fav.includes(id)) { if (G.fav.length < 2) { toast('Cần ít nhất một bé yêu thích.'); return false; } G.fav = G.fav.filter(x => x !== id); } else { if (G.fav.length >= slots()) { if (slots() === 1) { G.fav = [id]; G.act = id; save(); sfx('chest'); buzz('ok'); return true; } toast(`Danh sách đã đủ ${slots()} bé. Bỏ bớt một bé hoặc mở thêm ô nhé.`); sfx('no'); return false; } G.fav.push(id); } G.act = G.fav[0]; save(); sfx('chest'); buzz('ok'); return true; }
/** Bảng tổng: ba ô yêu thích và mọi chúc phúc đang có hiệu lực */
function blessBoard() {
  const G = P.pet, F = favs(), all = Object.keys(BLESS).map(k => [k, bless(k)]).filter(x => x[1] > .04);
  sheet(`<div class="row sp"><h2>Cún yêu thích</h2><button class="ib" data-c aria-label="Đóng">${ico('x')}</button></div><p class="mut">Bé trong ô chúc phúc đủ 100% và xuất hiện khi bạn học, chơi. Bé khác góp từ 10% đến 50% tùy cấp.</p><div class="favs">${[0, 1, 2, 3, 4].map(i => i >= slots() ? `<button data-lock class="mt_ lk_"><span>🔒</span>${i === slots() ? `<small>${coinI()} ${off(slotCost())}</small>` : ''}</button>` : F[i] ? `<button data-f="${F[i]}" style="--rc:${RAR[BREED[F[i]].r][1]}">${puppy('yay', undefined, 0, F[i])}<b>${esc(G.dogs[F[i]].n)}</b><small>Cấp ${lvOf(F[i])}</small></button>` : '<div class="mt_">＋</div>').join('')}</div>${Object.keys(G.dogs).length > 1 ? `<div class="avs">${Object.keys(G.dogs).filter(id => !F.includes(id)).map(id => `<button data-f="${id}"><span class="por" style="border-color:${RAR[BREED[id].r][1]}">${puppy('hi', undefined, 1, id)}</span><b>${esc(G.dogs[id].n)}</b><small class="mut">${Math.round(share(id) * 100)}%</small></button>`).join('')}</div><p class="sm mut c">Chạm vào một bé để thêm hoặc bỏ.</p>` : ''}${slots() < MAXSLOT ? `<div class="card" style="background:var(--soft)"><h3>Mốc nhận ô miễn phí</h3>${MILES.map(m => { const v = Math.min(m[2], m[1]()); return `<div class="blr"><span>${v >= m[2] ? '✅' : '🎯'}</span><span class="grow">${m[0]}</span><b>${v}/${m[2]}</b></div>`; }).join('')}</div>` : ''}<div class="card" style="background:var(--soft)"><h3>Đang được chúc phúc</h3>${all.map(([k, v]) => `<div class="blr"><span>${BLESS[k][0]}</span><span class="grow">${BLESS[k][1](/life|heart|hint|bone|shield/.test(k) ? Math.floor(v + 1e-6) || nice(v) : nice(v))}</span></div>`).join('') || '<p class="mut">Chưa có.</p>'}<p class="sm mut">Cộng chưa đủ 1 mạng, 1 tim, 1 xương thì chưa tính. Cún đói chỉ giúp một nửa.</p></div>`, (v, c) => {
    $$('[data-lock]', v).forEach(b => b.onclick = async () => { if (await ask(`Mở thêm một ô yêu thích với ${off(slotCost())} XP?`, 'Mở ô', 'Để sau') && buySlot()) { c(); blessBoard(); toast('Đã mở thêm một ô.'); } });
    $('[data-c]', v).onclick = () => { c(); if (tab === 'pet') care(); else if (tab === 'home') render(); }; $$('[data-f]', v).forEach(b => b.onclick = () => { const id = b.dataset.f; if (!toggleFav(id)) return; dogSnd(favs().includes(id) ? 'love' : 'whine', id); c(); blessBoard(); });
  });
}
/** Ba bé yêu thích đứng cạnh nhau, dùng ở màn tổng kết */
const trio = (mood, cls = '') => { const f = favs(); return `<div class="trio n${f.length} ${cls}">${f.map((id, i) => `<span style="--i:${i}">${puppy(mood, undefined, 0, id)}</span>`).join('')}</div>`; };
/* Tiếng cún khi trả lời: đúng thì sủa mừng, sai thì an ủi */
function react(ok, combo, who) { if (ok) { if (combo && combo % 5 === 0) { dogSnd('howl', who); peek(who); } else if (combo % 2 === 1) setTimeout(() => dogSnd(r1(['bark', 'arf', 'yip', 'giggle']), who), 180); } else setTimeout(() => dogSnd(r1(['whine', 'aww']), who), 200); }
/** Cún nhảy lên từ mép dưới kèm lời khen */
function peek(who) { if (!T_(1)) return; const t = r1(['Woohoo!', 'Amazing!', 'So smart!', 'High five!', 'You rock!']), e = el(`<div class="peek" aria-hidden="true"><b>${t}</b>${puppy('yay', undefined, 0, who)}</div>`); e.style.left = 10 + GR() * 50 + '%'; document.body.append(e); sfx('whoosh'); setTimeout(() => { const r = e.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + 30, ['⭐', '✨', '💛', '🎉'], 12); }, 260); setTimeout(() => e.remove(), 1500); }
