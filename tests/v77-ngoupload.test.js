const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { loadFns } = require('./harness');

/* V77.44: Upload Excel on an NGO's OKR tab added every row again each time. */
const FNS = ['v20Norm','v20Alike','v20Nums','v20MergeRow','v20Snap','v20Plan','V20_F','v20Target','v20Incoming','v20Existing','v20Save'];
const load = (names, ctx) => { const f = loadFns(names, ctx); return f.F || f; };

(async () => {
  let n = 0;
  const DB = { mbo:[{ id:'other', ngoId:'n2', month:'2026-12', objNum:1, objective:'O', kr:'Train 45 teachers', status:'Pending' }] };
  const rec = o => Object.assign({ month:'2026-12', objNum:1, objective:'O', timeline:'2026-12-20', status:'Pending', comment:'', ref:'', isOther:false }, o);
  const upload = async () => {
    const MBO_MONTH = {};
    const F = load(FNS, { DB, ME:{ id:'pm', role:'PM' }, V14:{ tgt:'ngo:n1', how:'file', gone:[] }, V4:{ ngoMonth:{} }, MBO_MONTH, CUR_PAGE:'ngo',
      TM_PENDING:null, V7_NGO_UP:{ ngoId:'n1', months:['2026-12'], recs:[rec({ kr:'Train 45 teachers' }), rec({ kr:'Hold a fair', isOther:true })] },
      el:()=>null, genId:p=>p+(++n), stampEdit:r=>r, saveDB:async()=>true, render(){}, toast(){}, blockIfCantEditNgo:()=>false, v7CanUploadOwn:()=>true });
    assert.strictEqual(await F.v20Save(), true);
    assert.strictEqual(MBO_MONTH.n1, '2026-12');
  };
  await upload();
  assert.strictEqual(DB.mbo.length, 3);
  assert.strictEqual(DB.mbo.find(r => r.kr==='Hold a fair').isOther, true);
  DB.mbo.find(r => r.ngoId==='n1' && r.kr==='Train 45 teachers').status = 'Done';
  await upload();                                            // same sheet again
  assert.strictEqual(DB.mbo.length, 3, 'no duplicates');
  assert.strictEqual(DB.mbo.find(r => r.ngoId==='n1' && r.kr==='Train 45 teachers').status, 'Done');

  /* which sheets are read row by row */
  const own = rows => load(['v44OwnCols','v44Other','v46RowMonth','v46Month','pickCol'], { FY_MONTHS:['2026-12'], XLSX:{ utils:{ sheet_to_json:()=>rows } } }).v44OwnCols({ SheetNames:['a'], Sheets:{ a:{} } });
  assert.strictEqual(own([{ 'Key Result':'x', Month:'2026-11' }]), true);
  assert.strictEqual(own([{ 'Key Result':'x', Type:'Other' }]), true);
  assert.strictEqual(own([{ 'Key Result':'x', Month:'', Type:'Main' }]), false);
  assert.strictEqual(own([{ 'Key Result':'x' }]), false);

  /* the button opens the shared window for that NGO, and checks permission */
  for(const blocked of [false, true]){
    let got = null; const V14 = {};
    load(['openMboUpload'], { V14, blockIfCantEditNgo:()=>blocked, v14AddOkr:t=>{ got = t; } }).openMboUpload('n1');
    assert.strictEqual(got, blocked ? null : 'ngo:n1');
  }
  for(const f of ['index.html','demo.html'])
    assert.ok(!fs.readFileSync(path.join(__dirname, '..', f), 'utf8').includes('importMboFile'), f);
  console.log('v77-ngoupload: all assertions passed');
})().catch(e => { console.error(e); process.exit(1); });
