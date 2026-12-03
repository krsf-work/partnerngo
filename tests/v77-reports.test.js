/* V77.31: the PM sets who reports to whom; only reportsTo changes, no loops, a failed save is undone. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, z) => { const i = h.indexOf(a), j = h.indexOf(z, i); assert.ok(i > 0 && j > i, a); return h.slice(i, j); };
const code = cut('function teamOf(', '/* Every NGO this user may SEE') + cut('function v30Leads', '/* ===== V77.16 Home filter');
function make(role, ok) {
  const DB = { users: [
    { id:'p', name:'Pradyumn', role:'APL', username:'1', authUid:'x1' }, { id:'d', name:'Dnyaneshwar', role:'APL', username:'2', authUid:'x2' },
    { id:'v', name:'Vanshita', role:'Programme' }, { id:'a', name:'Ananya', role:'APL' }, { id:'m', name:'Munjal', role:'PM' }, { id:'f', name:'Fin', role:'Finance' } ] };
  const msgs = [], saves = [];
  const F = new Function('DB', 'ME', 'toast', 'saveDB', 'stampEdit', 'render', 'el', 'esc', 'jsArg', 'v4Initials', 'v4OpenSheet',
    code + ' return { v30Set, reportsToOptions, teamOf };')(DB, { id:'m', role }, m => msgs.push(m), async () => { saves.push(JSON.stringify(DB.users)); return ok; },
    u => { u.editedBy = 'Munjal'; }, () => {}, () => null, x => x, x => x, x => x, () => {});
  return { DB, F, msgs, saves };
}
(async () => {
  let t = make('PM', true);
  const before = JSON.stringify(t.DB.users.map(u => [u.id, u.username, u.authUid, u.role]));
  await t.F.v30Set('d', 'p');
  assert.strictEqual(t.DB.users[1].reportsTo, 'p'); assert.strictEqual(t.saves.length, 1);
  assert.deepStrictEqual(t.msgs, ['Dnyaneshwar now reports to Pradyumn']);
  assert.strictEqual(JSON.stringify(t.DB.users.map(u => [u.id, u.username, u.authUid, u.role])), before, 'logins and roles untouched');
  assert.ok(t.F.teamOf('p').has('d') && !t.F.teamOf('d').has('p'), 'manager sees down only');
  await t.F.v30Set('p', 'd'); assert.ok(!t.DB.users[0].reportsTo, 'no loop'); assert.strictEqual(t.saves.length, 1);
  assert.ok(!t.F.reportsToOptions(t.DB.users[3]).some(o => o.id === 'm' || o.id === 'f'), 'PM and Finance are not managers');
  await t.F.v30Set('d', 'p'); assert.strictEqual(t.saves.length, 1, 'same value, no save');
  await t.F.v30Set('d', ''); assert.strictEqual(t.DB.users[1].reportsTo, '');
  t = make('PM', false); await t.F.v30Set('a', 'v');
  assert.ok(!t.DB.users[3].reportsTo, 'failed save is undone'); assert.match(t.msgs[0], /Not saved/);
  t = make('APL', true); await t.F.v30Set('a', 'v'); assert.ok(!t.DB.users[3].reportsTo && !t.saves.length, 'only the PM');
  console.log('v77-reports ok');
})().catch(e => { console.error(e); process.exit(1); });
