const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { loadFns } = require('./harness');

/* V77.43: uploading an MBO sheet must never wipe the month it covers. The old
   Upload MBO window dropped every saved row for that month, then added the
   sheet's rows, so statuses, comments and rows only in Pulse were lost. */
const row = o => Object.assign({ ownerId:'u1', month:'2026-12', type:'kr', objNum:'1', objective:'O',
  deadline:'2026-12-20', status:'', comment:'', ref:'' }, o);

function world(tick, me){
  const DB = { teamMbo:[
    row({ id:'done',  title:'Train 45 teachers', status:'Done', comment:'Finished early' }),
    row({ id:'extra', title:'Visit the Palanpur office' }),
    row({ id:'app',   title:'Call the bank', type:'action', source:'app' }),
    row({ id:'nov',   title:'November item', month:'2026-11' }),
    row({ id:'other', title:'Train 45 teachers', ownerId:'u2' })
  ] };
  const rows = [ row({ id:'s1', title:'Train 45 teachers', status:'Pending' }), row({ id:'s2', title:'Open 3 new centres' }) ];
  let n = 0;
  const F = loadFns(['v20Norm','v20Alike','v20Nums','v20MergeRow','v20Snap','v20Plan','V20_F','v20Target','v20Incoming','v20Existing','v20Save'], {
    DB, ME: me || { id:'pm', role:'PM' }, V14:{ tgt:'me:u1', how:'file', gone:['extra'] }, V4:{}, CUR_PAGE:'okrupload',
    TM_PENDING:{ ownerId:'u1', months:['2026-12'], rows }, V7_NGO_UP:null,
    el: id => id==='v20Rm' ? { checked:tick } : null, genId: p => p+(++n), stampEdit: r => r,
    saveDB: async () => true, render(){}, toast(){}, blockIfCantEditNgo: () => false, v7CanUploadOwn: () => true
  });
  const f = F.F || F;
  return { DB, save: f.v20Save };
}
const ids = DB => Array.from(DB.teamMbo, r => r.id).sort().join();

(async () => {
  /* box not ticked: nothing is lost */
  let w = world(false);
  assert.strictEqual(await w.save(), true);
  assert.strictEqual(ids(w.DB), 'app,done,extra,nov,other,s2');
  const d = w.DB.teamMbo.find(r => r.id==='done');
  assert.strictEqual(d.status, 'Done');
  assert.strictEqual(d.comment, 'Finished early');

  /* box ticked: only the row that is missing from the sheet goes */
  w = world(true); await w.save();
  assert.strictEqual(ids(w.DB), 'app,done,nov,other,s2');

  /* a lead cannot upload for someone else */
  w = world(true, { id:'u2', role:'Programme' });
  assert.strictEqual(await w.save(), false);
  assert.strictEqual(ids(w.DB), 'app,done,extra,nov,other');

  /* the Upload MBO button opens the Add OKRs window, on the person being viewed */
  for(const person of ['u1','']){
    let got; const V14 = {};
    const L = loadFns(['tmOpenUpload'], { V14, TM_FILTER:{ person }, v14AddOkr: t => { got = t; } });
    (L.F || L).tmOpenUpload();
    assert.strictEqual(got, person ? 'me:u1' : '');
    assert.strictEqual(V14.how, 'file');
  }

  /* and the code that replaced a whole month is gone from both pages */
  for(const f of ['index.html','demo.html']){
    const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    ['tmReplaceMonths','tmConfirmImport','v7NgoImport'].forEach(n => assert.ok(!src.includes(n), f+' still has '+n));
  }
  console.log('v77-upload: all assertions passed');
})().catch(e => { console.error(e); process.exit(1); });
