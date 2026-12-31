/* Kiểm tra bộ chấm câu trên toàn bộ giáo trình: node scripts/test.js */
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const c = { window: {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, crypto: globalThis.crypto, TextEncoder, setTimeout, clearTimeout, console };
c.window = c; vm.createContext(c);
vm.runInContext(['content', 'data', 'core'].map(f => fs.readFileSync(path.join(__dirname, '../www', f + '.js'), 'utf8')).join('\n') + '\n;Object.assign(globalThis,{lint,align,same,toks,Auth,pbk,pbkJS,fresh,gain,grade,learn,due,setP:x=>{P=x},getP:()=>P,day})', c);
let n = 0, bad = 0;
const clean = (s, at) => { n++; const l = c.lint(s); if (l.length) { bad++; console.log('BÁO NHẦM', at, s, l); } };
for (const u of c.UNITS) {
  u.v.forEach(v => clean(v[2], u.id)); u.s.forEach(s => clean(s[0], u.id)); clean(u.w[2], u.id); clean(u.r.x.replace(/, \w+$/, '.'), u.id);
  u.d.t.forEach(t => { clean(t[0].replace(/^\.\.\. /, ''), u.id); t[2].forEach(x => clean(x, u.id)); });
}
const catches = ['I very like it.', 'I am agree with you.', "She don't like fish.", 'He gave me some advices.', 'Although it rained, but we went out.', 'I suggest you to add it.', 'You should to rest.', "I didn't went there.", 'It is more cheaper.', 'I have worked here since three years.', 'I have a orange.', 'I enjoy to cook.', 'I listen music.', 'Please wait me.', 'yes i know.'];
catches.forEach(s => assert(c.lint(s).length, 'bỏ sót: ' + s));
assert(c.same("I'm fine, thank you.", 'i am fine thank you')); assert(c.same('It costs $12.', 'it costs twelve dollars')); assert(c.same('at six thirty', 'at 6:30')); assert(c.same('twenty five', '25'));
assert(!c.same('I go', 'I went')); assert(c.align('She works in a bank', 'she work in a bank').near[0][0] === 'works');
assert(c.align('How are you today', 'how are you today').score === 1);
(async () => {
  const r = await c.Auth.register('Lan_01', 'matkhau').catch(e => e); assert(r.code.length === 8, r);
  for (const pw of ['matkhau', 'Mật khẩu có dấu', 'x'.repeat(80)]) assert(await c.pbk(pw, 'abc123') === c.pbkJS(pw, 'abc123'), 'pbkJS lệch');
  // SRS và chuỗi ngày
  c.setP(c.fresh()); c.learn('a1-1:0'); assert(c.due().length === 0); c.getP().srs['a1-1:0'][1] = c.day(); assert(c.due().length === 1);
  c.grade('a1-1:0', true); assert(c.getP().srs['a1-1:0'][1] === c.day() + 2); c.grade('a1-1:0', false); assert(c.getP().srs['a1-1:0'][0] === 0);
  c.getP().last = c.day() - 1; c.getP().st = 2; c.gain(10, 0); assert(c.getP().st === 3); c.gain(10, 0); assert(c.getP().st === 3);
  c.getP().last = c.day() - 3; c.gain(10, 0); assert(c.getP().st === 1);
  console.log(`${n} câu mẫu, báo nhầm ${bad}; bắt đúng ${catches.length} lỗi thường gặp. Đạt.`); if (bad) process.exit(1);
})();
