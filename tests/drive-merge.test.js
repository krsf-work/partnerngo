const assert = require('assert');
const { loadFns } = require('./harness');

/* Refresh from Drive: what a sheet may and may not change in Pulse. */
const F = loadFns(['v20Norm','v20Alike','v20Nums','v20MergeRow','v20Snap','v20Plan'], {});
const me = { title:'title', due:'deadline', extra:['rank'], dueMeta:['deadlineRaw','deadlineFixed'] };
const ngo = { title:'kr', due:'timeline', extra:[], dueMeta:[] };
const row = o => Object.assign({ id:'a', month:'2026-11', type:'kr', objNum:'1', objective:'O', title:'Train 45 teachers',
  deadline:'2026-11-20', status:'', comment:'', ref:'' }, o);
const snap = o => Object.assign({ status:'', comment:'', ref:'', deadline:'2026-11-20' }, o);
const plan = (a, b) => F.v20Plan(a, b, me);
const counts = p => [p.add.length, p.change.length, p.same.length, p.gone.length].join();
let p;

/* same sheet again: nothing changes, ids stay */
p = plan([row()], [row({ id:'n' })]);
assert.strictEqual(counts(p), '0,0,1,0');
assert.strictEqual(p.same[0].row.id, 'a');

/* Done in Pulse survives anything the sheet says */
['', 'Not Done', 'In Progress', 'Pending'].forEach(st => {
  p = plan([row({ status:'Done' })], [row({ status:st })]);
  assert.strictEqual(p.same[0].row.status, 'Done', st);
});
assert.strictEqual(F.v20MergeRow({ kr:'x', status:'Done' }, { kr:'x', status:'Pending' }, ngo).status, 'Done');
/* Done in the sheet reaches Pulse; a Pending cell undoes nothing */
p = plan([row()], [row({ status:'Done' })]);
assert.strictEqual(p.change[0].row.status, 'Done');
assert.strictEqual(F.v20MergeRow({ kr:'x', status:'Not Done' }, { kr:'x', status:'Pending' }, ngo).status, 'Not Done');

/* dates */
p = plan([row()], [row({ deadline:'2026-11-25' })]);
assert.strictEqual(p.change[0].row.deadline, '2026-11-25');
p = plan([row()], [row({ deadline:'' })]);
assert.strictEqual(p.same[0].row.deadline, '2026-11-20');

/* what was typed in Pulse stays while the sheet's cell is unchanged */
p = plan([row({ comment:'mine', sheet:snap({ comment:'old' }) })], [row({ comment:'old' })]);
assert.strictEqual(p.same[0].row.comment, 'mine');
p = plan([row({ comment:'mine' })], [row({ comment:'sheet' })]);
assert.strictEqual(p.same[0].row.comment, 'mine');
p = plan([row({ status:'In Progress', sheet:snap({ status:'Not Done' }) })], [row({ status:'Not Done' })]);
assert.strictEqual(p.same[0].row.status, 'In Progress');

/* a small rewording is the same item; a different number is not */
p = plan([row({ status:'Done', title:'Train 45 community teachers in Odisha' })], [row({ title:'Train 45 community teachers across Odisha' })]);
assert.strictEqual(counts(p), '0,1,0,0');
assert.strictEqual(p.change[0].row.status, 'Done');
p = plan([row()], [row({ title:'Train 60 teachers' })]);
assert.strictEqual(counts(p), '1,0,0,1');

/* other month or type never matches; missing rows are only reported */
assert.strictEqual(counts(plan([row()], [row({ month:'2026-12' })])), '1,0,0,1');
assert.strictEqual(counts(plan([row()], [row({ type:'action' })])), '1,0,0,1');

/* equal titles pair one to one, by objective first */
p = plan([row({ id:'a', objNum:'1' }), row({ id:'b', objNum:'2' })], [row({ objNum:'3' }), row({ objNum:'1' })]);
assert.strictEqual(p.same.map(x => x.row.id).join(), 'a,b');

/* Gujarati titles are compared, not stripped to nothing */
assert.strictEqual(counts(plan([row({ title:'ગામ મુલાકાત' })], [row({ title:'શાળા તાલીમ' })])), '1,0,0,1');

/* the saved rows handed in are not touched */
const o = row(); plan([o], [row({ status:'Done' })]);
assert.strictEqual(o.status, ''); assert.ok(!o.sheet);

console.log('drive-merge: all assertions passed');
