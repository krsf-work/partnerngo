const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { extract } = require('./harness');

/* V77.45: a change that could not be sent stays on the phone and goes on top
   of what is saved at the next opening online. Runs the shipped save, merge
   and listen code of two phones against one small pretend server. */
const src = fs.readFileSync(process.env.SAHKAR_APP || path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, z) => { const i = src.indexOf(a), j = src.indexOf(z, i); assert.ok(i>0 && j>i, a); return src.slice(i, j); };
const CODE = cut('const STORE_KEY', 'let fb = ') + cut('const ROLE_KEY', 'function sahkarTimeout') + cut('function stableJson', 'function emptyDB')
  + cut('let CLOUD_OK = false;', '/* ---- connect to Firebase') + cut('function cacheKey', 'function cacheClear') + cut('/* ---- live listeners', '/* ---- main load path')
  + (/function v45Rows/.test(src) ? extract(src, 'v45Rows')+'\n' : '') + cut('function canWritePart', 'let _retryTimer') + extract(src, 'toArr')+'\n' + ['FY_FIRST','fyOf','fyShort','fyName'].map(n=>extract(src, n)+'\n').join('') + extract(src, 'v28Hours')+'\n'
  + cut('const NGO_FIELDS', 'function ngoPortalListen') + extract(src, 'ngoPortalSave');
const J = v => v===undefined ? undefined : JSON.parse(JSON.stringify(v));
const tick = () => new Promise(r=>setImmediate(r));
const settle = async () => { for(let i=0;i<30;i++) await tick(); };
let clock = 1000;

function put(root, p, v){ const a = p.split('/').filter(Boolean), k = a.pop(); let o = root; a.forEach(x=>{ o = o[x] = o[x] || {}; }); if(v===null) delete o[k]; else o[k] = J(v); }
const look = (root, p) => p.split('/').filter(Boolean).reduce((o, x)=>o==null ? undefined : o[x], root);

/* a phone keeps its storage between openings; `net`: on, off, or deaf (it arrives, the answer does not come back) */
class Phone {
  constructor(server){ this.server = server; this.store = {}; }
  open(who, net){
    const S = this.server, me = this, on = {}; let pending = [];
    this.net = net || 'on'; this.said = []; this.asked = 0;
    const view = () => { const v = J(S); pending.forEach(u=>Object.keys(u).forEach(p=>put(v, p, u[p]))); return v; };
    const snap = v => ({ exists:()=>v!=null, val:()=>J(v)===undefined ? null : J(v) });
    const never = () => new Promise(()=>{});
    const db = { ref:p=>({
      on:(e, h)=>{ on[p] = h; }, off(){},
      update:u=>{ u = J(u); pending.push(u); if(on.ngoData) on.ngoData(snap(view().ngoData));
        if(me.net!=='off') Object.keys(u).forEach(x=>put(S, x, u[x]));
        if(me.net!=='on') return never(); pending = pending.filter(x=>x!==u); return Promise.resolve(); },
      transaction:f=>{ if(me.net==='off') return never(); const r = f(J(look(S, p))===undefined ? null : J(look(S, p))); if(r!==undefined) put(S, p, r);
        return me.net==='deaf' ? never() : Promise.resolve({ committed:r!==undefined, snapshot:snap(look(S, p)) }); }
    }) };
    const box = { store:this.store };
    const localStorage = new Proxy({}, { ownKeys:()=>Object.keys(box.store), getOwnPropertyDescriptor:(t, k)=>k in box.store ? { value:box.store[k], enumerable:true, configurable:true } : undefined,
      get:(t, k)=>({ getItem:x=>x in box.store ? box.store[x] : null, setItem:(x, v)=>{ if(me.full && x.indexOf('npp_')===0 || me.full && Object.keys(box.store).some(y=>y.indexOf('npp_')===0)) throw Error('full'); box.store[x] = String(v); }, removeItem:x=>{ delete box.store[x]; } })[k] });
    const ctx = this.ctx = vm.createContext({ console:{ error(){}, warn(){}, log:console.log }, localStorage, navigator:{ onLine:true }, setImmediate, setTimeout:()=>0, clearTimeout(){}, Date:class extends Date { static now(){ return ++clock; } },
      document:{ getElementById:()=>null, createElement:()=>({ setAttribute(){} }), body:{ appendChild(){} }, querySelector:()=>null }, fb:{ ready:true, db, auth:{ currentUser:{ uid:who.uid } } },
      ME:Object.assign({}, who), DB:null, CUR_PAGE:null, toast:t=>me.said.push(t), render(){}, setConnState(){}, scheduleSaveRetry(){}, skeletonData:()=>({}), normalizeBudgetRec(){}, ngoUserNgoId:()=>who.ngo, canEditNgo:id=>who.role==='PM' || (who.ngoIds||[]).indexOf(id)>=0, v33Over:()=>false,
      load:()=>J(S) });
    const run = c => vm.runInContext(c, ctx);
    run('var userById = ()=>null, ngoById = ()=>null, fmtDMY = x=>x, fmtRsFull = x=>String(x);' + CODE);
    ctx.net = this.net; ctx.who = who;
    run(`_authUid = who.uid;
      if(net==='off'){ DB = cacheLoad(); CLOUD_OK = false; }
      else { const s = load(); DB = {}; CLOUD_OK = true;
        if(ME.role==="NGO"){ ngoPortalApply(who.ngo, s.ngoData[who.ngo]); }
        else { DB_PARTS.forEach(p=>{ if(NGO_SPLIT_PARTS.indexOf(p)<0) DB[p] = normalizePart(p, s.tracker[p]) || {}; }); const f = ngoDataFlatten(s.ngoData); NGO_SPLIT_PARTS.forEach(p=>{ DB[p] = f[p]; _lastRows[p] = f.rows[p]; });
          DB_PARTS.forEach(p=>{ _lastSynced[p] = JSON.stringify(DB[p]); }); cloudListen(); }
        cacheSave(); }`);
    if(typeof ctx.v45Start==='function'){ run(`_openedOff = net==='off'; _online = net!=='off'; _open = "o"+Date.now(); v45Ask = ()=>{}; v45Start();`); }
    this.run = run; return settle();
  }
  change(code){ this.run('(()=>{'+code+'; saveDB();})()'); return settle(); }
  setNet(n){ this.net = n; if(typeof this.ctx.v45Start==='function') this.run('_online = '+(n!=='off')); }
  held(){ return typeof this.ctx.v45Start==='function' ? J(this.run('_held')) : []; }
  why(){ return this.held().map((e, i)=>this.run('v45What(_held['+i+'])+" | "+v45Why(_held['+i+'])')); }
  choose(i, mine){ this.run('_shown = _held.map(e=>stableJson(v45Now(e))); v45Pick('+i+','+mine+')'); return settle(); }
  kept(){ return Object.keys(this.store).filter(k=>/^pulse:unsent:/.test(k)); }
}
const lead = { uid:'u1', id:'l1', name:'Lead', role:'APL', ngoIds:['n1'] }, lead2 = { uid:'u2', id:'l2', name:'Second', role:'APL', ngoIds:['n1'] }, pm = { uid:'u0', id:'pm', name:'Manager', role:'PM' }, ngo = { uid:'u3', id:'x', name:'Trust', role:'NGO', ngo:'n1' };
const world = () => ({ tracker:{
  meta:{ a:1 }, users:[{ id:'l1', name:'Lead', username:'lead', loginEmail:'made-up@example.test', authUid:'u1', ngoIds:['n1'] }], ngos:[{ id:'n1', short:'MT1', state:'x' }],
  bigBets:[{ id:'b1', ngoId:'n1', title:'Goal', months:{ '2026-04':{ actual:1 } } }], budgets:{ n1:{ totalAnnual:100, monthlyPlan:[50,50] } }, scorecards:{ n1:{ '2026-11':{ OKR:4, Data:3 } } },
  debits:[1,2,3].map(i=>({ id:'d'+i, ngoId:'n1', dnNo:'DB-0'+i, amount:i*100, note:'', status:'Received', history:[{ status:'Received', at:'x', by:'A' }] })),
  documents:[{ id:'doc', ngoId:'n1', name:'MoU' }], refFiles:[], flagged:{ f1:{ subject:'s' } }, teamMbo:[{ id:'t1', ownerId:'l1', title:'mine', status:'Pending' }],
  dailyLogs:[{ id:'dl', aplId:'l1', date:'2026-12-24', hours:{ 9:{ for:'', detail:'a' } }, comments:[{ by:'pm', at:'1', text:'ok' }] }] },
  ngoData:{ n1:{ mbo:Object.fromEntries([1,2,3].map(i=>['k'+i, { id:'k'+i, ngoId:'n1', kr:'result '+i, status:'Pending', ord:i }])), tasks:{ a1:{ id:'a1', ngoId:'n1', title:'task', status:'Open', ord:1 } } } } });
const deb = (S, f) => Object.values(S.tracker.debits).filter(f), kr = (S, i) => S.ngoData.n1.mbo['k'+i];
const DONE = i => `DB.mbo.find(r=>r.id==='k${i}').status = 'Done'`, NOTE = (id, no) => `DB.debits.push({ id:'${id}', ngoId:'n1', dnNo:'${no}', amount:7, note:'', status:'Received', editedBy:ME.name })`;

(async () => {
  { /* closed without internet: everything arrives once, on top of what others did */
    const S = world(), A = new Phone(S), B = new Phone(S);
    await A.open(lead); A.setNet('off');
    await A.change("DB.teamMbo[0].status = 'Done'"); await A.change(DONE(1)); await A.change(DONE(2)); await A.change(NOTE('new1', 'DB-40')); await A.change("DB.debits = DB.debits.filter(d=>d.id!=='d3')");
    assert.strictEqual(kr(S, 1).status, 'Pending');
    await B.open(lead2); await B.change("DB.mbo.find(r=>r.id==='k3').comment = 'other'; DB.debits.find(d=>d.id==='d2').note = 'other'");
    await A.open(lead);
    assert.deepStrictEqual([kr(S, 1).status, kr(S, 2).status, S.tracker.teamMbo[0].status], ['Done', 'Done', 'Done'], 'ticks made without internet are saved at the next opening');
    assert.strictEqual(deb(S, d=>d.dnNo==='DB-40').length, 1); assert.strictEqual(deb(S, d=>d.id==='d3').length, 0);
    assert.strictEqual(kr(S, 3).comment, 'other'); assert.strictEqual(deb(S, d=>d.id==='d2')[0].note, 'other');
    assert.strictEqual(A.kept().length, 0, 'nothing is left on the phone'); assert.strictEqual(A.held().length, 0);
    assert.ok(A.said.some(t=>/^5 changes from last time are saved/.test(t)), A.said.join());
    /* and never again */
    kr(S, 1).status = 'Pending'; S.tracker.debits = deb(S, d=>d.id!=='new1'); await A.open(lead);
    assert.strictEqual(kr(S, 1).status, 'Pending'); assert.strictEqual(deb(S, d=>d.id==='new1').length, 0);
  }
  { /* someone else changed or removed the same item: asked, not decided */
    const S = world(), A = new Phone(S), B = new Phone(S);
    await A.open(lead); A.setNet('off');
    await A.change(DONE(1)); await A.change("DB.debits[0].note = 'mine'; DB.debits[0].history.push({ status:'mine', at:'1', by:'Lead' })"); await A.change("DB.debits[1].note = 'mine'"); await A.change(NOTE('new2', 'DB-50')); await A.change("DB.debits = DB.debits.filter(d=>d.id!=='d3')");
    await B.open(pm); await B.change("DB.mbo.find(r=>r.id==='k1').comment = 'office'; const d = DB.debits.find(d=>d.id==='d1'); d.status = 'Released'; d.history.push({ status:'Released', at:'2', by:'Manager' }); DB.debits = DB.debits.filter(x=>x.id!=='d2'); DB.debits.find(d=>d.id==='d3').amount = 5; "+NOTE('b1', 'db-50 '));
    const before = JSON.stringify(S); await A.open(lead);
    assert.strictEqual(JSON.stringify(S), before, 'nothing changes before the person has chosen');
    const why = A.why(); assert.strictEqual(why.length, 5, why.join('\n')); assert.ok(why.some(t=>/removed this meanwhile/.test(t)) && why.some(t=>/logged meanwhile by Manager/.test(t)));
    await A.open(lead); assert.strictEqual(A.held().length, 5, 'asked again after "Later"');
    const at = id => A.held().findIndex(e=>e.k===id);
    await A.choose(at('k1'), true); assert.deepStrictEqual([kr(S, 1).status, kr(S, 1).comment], ['Done', 'office']);
    await A.choose(at('d1'), true); const d1 = deb(S, d=>d.id==='d1')[0]; assert.deepStrictEqual([d1.note, d1.status, d1.history.map(h=>h.status).join()], ['mine', 'Released', 'Received,Released,mine']);
    await A.choose(at('d2'), false); assert.strictEqual(deb(S, d=>d.id==='d2').length, 0, 'what was removed stays removed');
    await A.choose(at('new2'), false); assert.strictEqual(deb(S, d=>/50/.test(d.dnNo)).length, 1);
    await A.choose(at('d3'), true); assert.strictEqual(deb(S, d=>d.id==='d3').length, 0);
    assert.strictEqual(A.held().length + A.kept().length, 0);
  }
  { /* closed while it was on its way: what arrived is not sent again, what was undone meanwhile is asked */
    const S = world(), A = new Phone(S); await A.open(lead); A.setNet('deaf'); await A.change(DONE(1));
    assert.strictEqual(kr(S, 1).status, 'Done'); assert.strictEqual(A.kept().length, 1); await A.open(lead); assert.strictEqual(A.held().length + A.kept().length, 0);
    A.setNet('deaf'); await A.change(NOTE('new3', 'DB-60')); assert.strictEqual(deb(S, d=>d.id==='new3').length, 1);
    S.tracker.debits = deb(S, d=>d.id!=='new3'); await A.open(lead);
    assert.strictEqual(deb(S, d=>d.id==='new3').length, 0, 'a removed note does not come back by itself'); assert.strictEqual(A.held().length, 1);
    await A.choose(0, false); assert.strictEqual(A.kept().length, 0);
  }
  { /* opened without internet, twice; and another person on the same phone in between */
    const S = world(), A = new Phone(S); await A.open(lead);
    await A.open(lead, 'off'); await A.change(DONE(1)); await A.change(NOTE('new4', 'DB-80'));
    await A.open(lead, 'off'); assert.strictEqual(A.run("DB.mbo.find(r=>r.id==='k1').status+DB.debits.filter(d=>d.id==='new4').length"), 'Done1', 'still on the screen'); await A.change(DONE(2));
    const mine = A.kept().map(k=>A.store[k]).join();
    await A.open(lead2); assert.deepStrictEqual([kr(S, 1).status, kr(S, 2).status, A.held().length, deb(S, d=>d.id==='new4').length, A.run("DB.debits.filter(d=>d.id==='new4').length")], ['Pending', 'Pending', 0, 0, 0], 'another person neither sends nor sees it');
    await A.change(DONE(3)); assert.strictEqual(A.kept().map(k=>A.store[k]).join(), mine, 'and does not touch it');
    await A.open(lead); assert.deepStrictEqual([1,2,3].map(i=>kr(S, i).status), ['Done', 'Done', 'Done']); assert.strictEqual(deb(S, d=>d.id==='new4').length, 1); assert.strictEqual(A.kept().length, 0);
  }
  { /* every part, no login details, no space, an NGO login, a right that is gone */
    const S = world(), A = new Phone(S); await A.open(pm); A.setNet('off'); A.full = true;
    await A.change("DB.users[0].name = 'New'; DB.users[0].username = 'new'; DB.meta.a = 2; DB.ngos[0].state = 'y'; DB.bigBets[0].months['2026-05'] = { actual:2 }; DB.budgets.n1.totalAnnual = 200; DB.scorecards.n1['2026-11'].OKR = 5; DB.documents[0].name = 'N'; DB.flagged.f1.dismissed = true; DB.dailyLogs[0].comments.push({ by:'pm', at:'2', text:'new' }); DB.tasks[0].status = 'Done'");
    const text = A.kept().map(k=>A.store[k]).join(); assert.ok(text.length>50, 'kept although the storage is full'); assert.ok(!/username|loginEmail|authUid|"users"|example\.test|"detail"/.test(text), 'no login details and no diary text');
    A.full = false; S.tracker.dailyLogs[0].hours[11] = { for:'', detail:'b' }; await A.open(pm); const T = S.tracker;
    assert.deepStrictEqual([T.meta.a, T.ngos[0].state, T.bigBets[0].months['2026-05'].actual, T.budgets.n1.totalAnnual, T.scorecards.n1['2026-11'], T.documents[0].name, T.flagged.f1.dismissed, S.ngoData.n1.tasks.a1.status], [2, 'y', 2, 200, { OKR:5, Data:3 }, 'N', true, 'Done']);
    assert.strictEqual(T.dailyLogs[0].comments.length, 2); assert.strictEqual(T.dailyLogs[0].hours[11].detail, 'b'); assert.strictEqual(T.users[0].name, 'Lead'); assert.strictEqual(A.held().length + A.kept().length, 0);

    const N = new Phone(S); await N.open(ngo); N.setNet('off'); await N.change(DONE(1)+"; DB.mbo[1].comment = 'x'"); kr(S, 2).status = 'Not Done'; await N.open(ngo);
    assert.strictEqual(kr(S, 1).status, 'Done'); assert.strictEqual(N.held().length, 1); await N.choose(0, true); assert.deepStrictEqual([kr(S, 2).status, kr(S, 2).comment], ['Not Done', 'x']); assert.strictEqual(N.kept().length, 0);

    const L = new Phone(S); await L.open(lead); L.setNet('off'); await L.change(DONE(3)); await L.open(Object.assign({}, lead, { ngoIds:[] }));
    assert.strictEqual(kr(S, 3).status, 'Pending'); assert.ok(/cannot be changed from your login/.test(L.why()[0])); await L.choose(0, true); assert.strictEqual(kr(S, 3).status, 'Pending');
  }
  console.log('v77-kept: all assertions passed');
})().catch(e=>{ console.error(e); process.exit(1); });
