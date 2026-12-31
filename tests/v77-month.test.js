const assert = require('assert'), { loadFns } = require('./harness');
const FY = ['2026-04','2026-05','2026-06','2026-07','2026-08','2026-09','2026-10','2026-11','2026-12','2027-01','2027-02','2027-03'];
const f = loadFns(['v46Month','v47Near','v46RowMonth','v46Hint','v46Ask','pickCol','tmParseDate','tmSerialToIso','tmIsoOf','tmWeekOfMonth','TM_MONTHS'], { OPEN_MONTHS:FY, TODAY_MONTH:'2027-01' }), F = f.F || f;
const M = { '2026-12':'2026-12', 'Dec 2026':'2026-12', "Dec'26":'2026-12', 'December':'2026-12', 'january':'2027-01', 'Jan-27':'2027-01', '2027-01-05':'2027-01', 'Sept 2026':'2026-09',
  '':'', '45':'', '2026-13':'', 'Marketing':'', 'May be later':'', 'Decide':'', '46000':'', 'Q3':'' };
Object.keys(M).forEach(k => assert.strictEqual(F.v46Month(k), M[k], k));
assert.strictEqual(F.v46RowMonth({ 'Key Result':'x', Month:46388 }), '2027-01');              // a date cell
assert.strictEqual(F.v46RowMonth({ 'Key Result':'x', 'Monthly target':46388 }), '');          // a number, not a date
assert.strictEqual(F.v46RowMonth({ 'Monthly target':'9', Month:'Dec 2026' }), '2026-12');
const d = (...a) => a.map(x => ({ timeline:x }));
assert.strictEqual(F.v46Hint(d('2027-01-10','2027-01-20','2026-12-30'), '2026-12'), '2027-01');
assert.strictEqual(F.v46Hint(d('2027-01-10','2026-12-20'), '2026-12'), '');                    // not clear
assert.strictEqual(F.v46Hint(d('','soon'), '2026-12'), '');
const ask = (l, hint) => F.v46Ask(l, { hint:hint || '' });
assert.strictEqual(ask({ month:'2026-12' }), true);                                             // chosen last month
assert.strictEqual(ask({ month:'2026-12', ok:'2027-01' }), false);                              // confirmed this month
assert.strictEqual(ask({ month:'2027-01' }), false);
assert.strictEqual(ask({ month:'2027-01' }, '2027-02'), true);                                  // the dates say another month
assert.strictEqual(ask({ month:'2027-01', hint:'2027-02' }, '2027-02'), false);                 // and that was seen
assert.strictEqual(ask({ month:'' }), true);
console.log('v77-month: all assertions passed');
