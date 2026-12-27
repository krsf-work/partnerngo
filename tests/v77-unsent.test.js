const assert = require('assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { loadFns, extract } = require('./harness');
const src = fs.readFileSync(process.env.SAHKAR_APP || path.join(__dirname, '..', 'index.html'), 'utf8');
/* the merge section is read whole, as in merge.test.js */
const merge = src.slice(src.indexOf('const MERGE_CONFLICT'), src.indexOf('/* V75.5: the same clean-up'));

/* V77.45: a change on this phone that is still on its way stays when someone
   else's change arrives, and a save that waits says so. */
const FNS = ['v45Rows','stableJson','byOrd','ngoDataFlatten','NGO_SPLIT_PARTS','cloudListen'];
const row = (id, o) => Object.assign({ id, ngoId:'n1', kr:'k '+id, status:'Pending', ord:+id.slice(1) }, o);
const tree = rows => ({ n1:{ mbo:Object.fromEntries(rows.map(r=>[r.id, r])) } });

/* run the real listener */
function open(rows){
  let fire; const ctx = { console, DB:{ mbo:[], tasks:[] }, _lastRows:{ mbo:{}, tasks:{} }, _unsub:[], DB_PARTS:['mbo','tasks'],
    fb:{ db:{ ref:()=>({ on:(e,h)=>{ fire = h; }, off(){} }) } }, cacheSave(){}, setConnState(){}, ME:null };
  vm.createContext(ctx);
  vm.runInContext(merge.replace('const MERGE_CONFLICT', 'var MERGE_CONFLICT') + FNS.map(n=>extract(src, n)).join('\n'), ctx); ctx.cloudListen();
  const server = r => fire({ val:()=>JSON.parse(JSON.stringify(tree(r))) });
  server(rows);
  return { DB:ctx.DB, server, get:id=>ctx.DB.mbo.find(r=>r.id===id) };
}
{
  const p = open([row('k1'), row('k2'), row('k3')]);
  assert.strictEqual(p.DB.mbo.length, 3);
  p.get('k1').status = 'Done'; p.get('k2').comment = 'typed here';          // not sent yet
  p.DB.mbo.push(row('k9'));                                                // added here, not sent yet
  p.DB.mbo = p.DB.mbo.filter(r=>r.id!=='k3');                              // deleted here, not sent yet
  p.server([row('k1',{ comment:'from the office' }), row('k2'), row('k3'), row('k4')]);
  assert.strictEqual(p.get('k1').status, 'Done', 'my tick stays');
  assert.strictEqual(p.get('k1').comment, 'from the office', 'their comment arrives');
  assert.strictEqual(p.get('k2').comment, 'typed here');
  assert.ok(p.get('k9') && p.get('k4') && !p.get('k3'));
}
{ /* nothing changed here: exactly the server's copy, also when rows are gone or changed back */
  const p = open([row('k1',{ status:'Done' }), row('k2')]);
  p.server([row('k1')]);
  assert.strictEqual(p.get('k1').status, 'Pending'); assert.strictEqual(p.DB.mbo.length, 1);
}

/* a new version waits while something is typed, a window is open or a save is on its way */
{
  const busy = o => { const D = Object.assign({ win:null, fields:[], open:null, draft:{}, fly:0 }, o);
    return loadFns(['v34Busy','v45Typing'], { v33Over:()=>false, _saveRun:null, SAVE_OK:true, _flying:D.fly, NGO_CMT_OPEN:D.open, NGO_CMT_DRAFT:D.draft,
      document:{ activeElement:{ tagName:'BODY' }, querySelector:q=>q===".modal-bg.show" ? D.win : null, querySelectorAll:()=>D.fields } }).v34Busy(); };
  const field = (value, was, o) => Object.assign({ type:'text', offsetParent:{}, value, defaultValue:was }, o);
  assert.strictEqual(busy({}), false); assert.strictEqual(busy({ fields:[field('5000','5000')] }), false);
  assert.strictEqual(busy({ win:{} }), true, 'the debit note form is open, the keyboard is closed');
  assert.strictEqual(busy({ fields:[field('4100','5000')] }), true, 'an amount typed in the review list');
  assert.strictEqual(busy({ fields:[field('4100','5000',{ offsetParent:null })] }), false, 'not on the screen');
  assert.strictEqual(busy({ open:'k1', draft:{ k1:'half' } }), true, 'a comment of a partner'); assert.strictEqual(busy({ open:'k1' }), false);
  assert.strictEqual(busy({ fly:1 }), true, 'a partner\'s change is on its way');
}

/* the notice */
(async () => {
  const FNS2 = ['saveDB','v45Wait','v45Show'];
  for(const slow of [true, false]){
    const said = []; let timer = null, done;
    const F = loadFns(FNS2, { DB:{}, cacheSave(){}, _applyingRemote:false, CLOUD_OK:true, SAVE_OK:true, fb:{ ready:true }, ME:{ role:'PM' }, _saveRun:null, _saveAgain:false, _openedOff:false, _slow:false, _kept:true, _held:[],
      saveDBOnce:()=>new Promise(ok=>{ done = ok; }), v45Bar:t=>said.push(t), setTimeout:f=>{ timer = f; return 1; }, clearTimeout:()=>{ timer = null; } });
    const p = F.saveDB(); await null;
    if(slow){ timer(); assert.strictEqual(said[0], "Not saved online yet. Your changes are kept on this phone."); }
    done(true); assert.strictEqual(await p, true);
    assert.strictEqual(said[said.length-1], '', 'the notice goes away once it is saved'); assert.strictEqual(timer, null);
  }
  const said = [];                                                          // opened without internet
  const F = loadFns(FNS2, { DB:{}, cacheSave(){}, _applyingRemote:false, CLOUD_OK:false, SAVE_OK:true, fb:{ ready:true }, ME:{ role:'PM' }, _openedOff:true, _online:false, _kept:true, v45Bar:t=>said.push(t), toast(){ throw Error('must not say it is saved'); } });
  assert.strictEqual(await F.saveDB(), false);
  assert.ok(/kept on this phone and saved when you are online/.test(said[0]));
  console.log('v77-unsent: all assertions passed');
})().catch(e=>{ console.error(e); process.exit(1); });
