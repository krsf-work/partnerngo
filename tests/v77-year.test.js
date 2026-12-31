/* V77.47: which financial year a day and a month belong to */
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.env.SAHKAR_APP || path.join(__dirname, '..', 'index.html'), 'utf8'), eq = assert.deepStrictEqual, J = v => JSON.parse(JSON.stringify(v));
const cut = (a, z) => { const i = src.indexOf(a), j = src.indexOf(z, i); assert.ok(i>0 && j>i, a); return src.slice(i, j); };
const CODE = cut('const FY_FIRST', 'const MONTH_NAMES') + cut('const FY_NOW', '/* a document is') + cut('/* a month without its year', 'function v46Month');
const on = month => { const c = vm.createContext({ esc:x=>x, monthLong:x=>x, TODAY_MONTH:month, V4:{}, render(){}, DN_STATUS_DEFAULT:'x' }); vm.runInContext('var CUR_MONTH = "";'+CODE, c); return e => J(vm.runInContext(e, c)); };
const Y = (y, n) => ['04','05','06','07','08','09','10','11','12'].map(m=>y+'-'+m).concat(['01','02','03'].map(m=>(y+1)+'-'+m)).slice(0, n || 12);
let t = on('2026-12'); eq(t('FY_MONTHS'), Y(2026)); eq(t('OPEN_MONTHS'), Y(2026)); eq(t('[FY_NOW, FY_LAST, fySwitch(), fyName(), fyShort(FY)]'), [2026, 2026, '', 'FY 2026-27', '2026-27']);
assert.ok(!t('monthOpts("2026-12")').includes('optgroup')); eq(t('[fyOf("2027-03"), fyOf("2027-04"), fyOf("2027-04-01"), fyOf(""), fyOf(undefined)]'), [2026, 2027, 2027, 2026, 2026]);
eq(on('2027-02')('FY_LAST'), 2026);
t = on('2027-03'); eq(t('[FY_NOW, FY_LAST, FY_END]'), [2026, 2027, '2027-03']); eq(t('OPEN_MONTHS'), Y(2026).concat(Y(2027))); eq(t('[v47Near(4), v47Near(3), v47Near(12)]'), ['2027-04', '2027-03', '2026-12']);
eq(t('fySet(2027), [FY_END, CUR_MONTH, fyKey("n1")]'), ['2028-03', '2027-04', 'n1~2027']); eq(t('fySet(2026), [FY_END, CUR_MONTH, fyKey("n1")]'), ['2027-03', '2027-03', 'n1']);
t = on('2027-04'); eq(t('[FY_NOW, FY_LAST, FY_MONTHS[0], v47Near(3)]'), [2027, 2027, '2027-04', '2027-03']); eq(t('OPEN_MONTHS'), Y(2026).concat(Y(2027))); assert.ok(t('monthOpts("2027-04")').startsWith('<optgroup label="FY 2027-28">'));
t = on('2029-05'); eq(t('[FY_NOW, OPEN_MONTHS[0], OPEN_MONTHS.length]'), [2029, '2028-04', 24]); assert.ok(t('monthOpts("2026-05")').includes('value="2026-05" selected'));   // an old entry keeps its month
/* unpaid notes of an earlier year stay in sight, paid ones do not */
t = on('2027-05'); eq(t('[["2027-05","x"],["2027-03","x"],["2027-03","Payment released"]].map(a=>fyDn({ month:a[0], status:a[1] }))'), [true, true, false]);
eq(t('fySet(2026), [["2027-05","x"],["2027-03","x"],["2027-03","Payment released"]].map(a=>fyDn({ month:a[0], status:a[1] }))'), [false, true, true]);
console.log('v77-year: all assertions passed');
