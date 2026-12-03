/* V77.28: four diary slots from 3 Dec 2026; earlier days keep five and show what was saved. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, z) => { const i = h.indexOf(a), j = h.indexOf(z, i); assert.ok(i > 0 && j > i, a); return h.slice(i, j); };
const code = cut('const V12_SLOTS', 'function v12Pick');
const mk = (today, hour) => new Function('TODAY_ISO', 'Date', 'dailyRec', 'ME', code + ' return { v29Slots, v12NowSlot, v12Entry, V12_LABEL, V12_LONG };')
  (today, class { getHours(){ return hour; } }, () => null, { id:'a' });
const F = mk('2026-12-03', 10);
assert.deepStrictEqual(F.v29Slots('2026-12-03'), [9, 11, 14, 16]);
assert.deepStrictEqual(F.v29Slots('2027-01-10'), [9, 11, 14, 16]);
assert.deepStrictEqual(F.v29Slots('2026-12-02'), [9, 11, 13, 15, 17], 'past days keep five slots');
assert.deepStrictEqual(mk('2026-12-02', 10).v29Slots(), [9, 11, 13, 15, 17], 'a day before the start date');
assert.strictEqual(F.V12_LABEL[14], '2–4'); assert.strictEqual(F.V12_LABEL[16], '4–6');
assert.strictEqual(F.V12_LONG[14], '2 – 4 pm'); assert.strictEqual(F.V12_LONG[16], '4 – 6 pm');
const now = hr => mk('2026-12-05', hr).v12NowSlot();
assert.deepStrictEqual([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 22].map(now), [-1, 9, 9, 11, 11, 11, 14, 14, 16, 16, 99, 99]);
assert.deepStrictEqual([9, 13, 17, 18, 19].map(hr => mk('2026-12-02', hr).v12NowSlot()), [9, 13, 17, 17, 99], 'old days unchanged');
// a 2-4 entry is the 14:00 and 15:00 hours, so an old 3-5 entry on that day still shows
assert.ok(F.v12Entry({ 15:{ detail:'x' } }, 14)); assert.ok(F.v12Entry({ 17:{ detail:'y' } }, 16));
console.log('v77-slots ok');
