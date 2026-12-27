/* V77.27: runs the shipped load/merge/save code against a small fake server. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, z) => { const i = h.indexOf(a), j = h.indexOf(z, i); assert.ok(i > 0 && j > i, a); return h.slice(i, j); };
const code = cut('const MERGE_CONFLICT', 'let _saveRun = null') + cut('let _saveRun = null', 'let _retryTimer') + cut('/* ===== V77.27 diary safety', '/* ===== V77.12 quick diary')
  + cut('const V12_SLOTS', 'function v12NowSlot') + cut('async function v12Save', '/* the Diary page') + cut('function dailyRec(', 'function dailyFilled')
  + cut('function dailyIso(', 'function dailyDateLabel') + cut('function fbKey(', 'function byOrd');
const toArr = v => Array.isArray(v) ? v.filter(Boolean) : Object.values(v || {});
// what Firebase does to keys that are mostly whole numbers
const fire = v => { if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) return v.length ? v.map(fire) : undefined; const o = {}; Object.keys(v).forEach(k => { const x = fire(v[k]); if (x !== undefined && x !== null) o[k] = x; }); const k = Object.keys(o); if (!k.length) return undefined;
  if (k.every(x => /^\d+$/.test(x)) && Math.max(...k) < 2 * k.length) { const a = []; k.forEach(x => { a[x] = o[x]; }); return a; } return o; };
const C = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
function device(server, store, o = {}) {
  const day = o.day || new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), msgs = [], st = { reload: 0 };
  const ls = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
  const fb = { ready: true, auth: { currentUser: { uid: o.me || 'a' } }, db: { ref: () => ({ update: async () => {}, transaction: f => { if (o.hang) return new Promise(() => {}); if (o.fail) return Promise.reject(Error('x')); const r = f(fire(C(server.logs))); server.logs = C(r); return Promise.resolve({ committed: true, snapshot: { val: () => fire(C(server.logs)) } }); } }) } };
  const api = new Function('toArr', 'localStorage', 'fb', 'TODAY_ISO', 'msgs', 'st', 'o', 'window', `
   const document={getElementById:()=>null,createElement:()=>({setAttribute(){}}),body:{appendChild(){}}},location={reload(){st.reload++}},navigator={},setTimeout2=globalThis.setTimeout; let CLOUD_OK=!o.offline,SAVE_OK=true,_applyingRemote=false,typed='';
   const DB_PARTS=['dailyLogs'],NGO_SPLIT_PARTS=[],V13={},ME={id:o.me||'a',name:'A',role:'APL'}; let _lastSynced={},DB={},_lastRows={};
   const setTimeout=(f,ms)=>{ if(ms>5000) return setTimeout2(f,20); return setTimeout2(f,ms>1000?5:ms); };
   const skeletonData=()=>({dailyLogs:[]}),cacheSave=()=>{},render=()=>{},toast=m=>msgs.push(m),el=()=>({value:typed}),v12StopMic=()=>{},
   v4DaysTo=d=>Math.round((new Date(d)-new Date(TODAY_ISO))/864e5),canWritePart=()=>true,canWriteNgoData=()=>false,setConnState=()=>{},scheduleSaveRetry=()=>{},v23Busy=()=>false,esc=x=>x,shortDate=x=>x,hourLabel=x=>x;
   ${code};
   return {load(raw){const x=normalizePart('dailyLogs',raw||[]);DB={dailyLogs:x};_lastSynced={dailyLogs:JSON.stringify(x)}},DB:()=>DB,async save(s,t){typed=t;V12.slot=s;V12.draft=t;return v12Save()},keep:v28Keep,left:v28Left,back:v28Back,merge:mergePart,roll:v28Roll,V12,hours:v28Hours,box:v28Box}`)
   (toArr, ls, fb, day, msgs, st, o, {});
  api.load(fire(C(server.logs))); api.msgs = msgs; api.st = st; api.day = day; return api;
}
const H = (a, t) => Object.fromEntries(a.map(k => [k, { for: '', detail: t }]));
const full = [9, 10, 11, 12, 13, 14, 15, 16, 17];
(async () => {
  // a full day is read, and someone else's save leaves it whole
  let s = { logs: [{ id: 'v', aplId: 'v', date: '2026-12-01', hours: H(full, 'work') }] };
  assert.ok(Array.isArray(fire(C(s.logs))[0].hours));
  let d = device(s, {});
  assert.deepStrictEqual(d.DB().dailyLogs[0].hours, H(full, 'work'));
  assert.strictEqual(await d.save(9, 'mine'), true);
  assert.deepStrictEqual(s.logs.find(r => r.id === 'v').hours, H(full, 'work'), 'full day survives another save');
  assert.deepStrictEqual(d.msgs, ['Saved 9 – 11 am']); assert.strictEqual(d.left().length, 0);
  // two devices, same new day
  s = { logs: [] }; const st2 = {}; let p = device(s, {}), l = device(s, st2);
  await p.save(9, 'phone'); await l.save(11, 'laptop');
  assert.strictEqual(s.logs.length, 1); assert.deepStrictEqual(Object.keys(s.logs[0].hours), ['9', '11']);
  // ...and the same existing day, including comments
  s.logs[0].comments = [{ text: 'c' }]; p = device(s, {}); l = device(s, {});
  await p.save(14, 'p2'); await l.save(16, 'l2'); assert.deepStrictEqual(Object.keys(s.logs[0].hours), ['9', '11', '14', '16']); assert.strictEqual(s.logs[0].comments.length, 1);
  // an hour cleared on purpose is cleared
  assert.deepStrictEqual(C(d.merge([{ id: '1', hours: H([9, 11], 'x') }], [{ id: '1', hours: H([11], 'x') }], [{ id: '1', hours: H([9, 11, 13], 'x') }]))[0].hours, H([11, 13], 'x'));
  // a new record with no comments does not wipe comments already there
  assert.strictEqual(C(d.merge([], [{ id: '1', hours: H([9], 'x'), comments: [] }], [{ id: '1', hours: {}, comments: [{ text: 'c' }] }]))[0].comments.length, 1);
  // offline, failed and hung saves never say Saved, and are offered after a reload
  for (const bad of [{ offline: 1 }, { fail: 1 }, { hang: 1 }]) {
    s = { logs: [] }; const store = {}; d = device(s, store, bad); const q = console.error; console.error = () => {};
    assert.strictEqual(await d.save(9, 'precious'), false); console.error = q;
    assert.ok(!d.msgs.some(m => /^Saved/.test(m)), JSON.stringify(bad)); assert.strictEqual(s.logs.length, 0);
    d = device(s, store); assert.ok(/precious/.test(d.box())); await d.back();
    assert.strictEqual(s.logs[0].hours['9'].detail, 'precious'); assert.strictEqual(d.left().length, 0);
  }
  // put back never replaces newer writing
  s = { logs: [] }; let store = {}; d = device(s, store, { offline: 1 }); await d.save(9, 'old'); s.logs = [{ id: 'z', aplId: 'a', date: d.day, hours: H([9], 'newer') }];
  d = device(s, store); await d.back(); assert.strictEqual(s.logs[0].hours['9'].detail, 'newer · old'); assert.strictEqual(d.left().length, 0);
  // rescue from an older version's offline copy; other people's are not offered
  s = { logs: [] }; store = {}; d = device(s, store); d.keep({ dailyLogs: [{ id: 'q', aplId: 'a', date: d.day, hours: H([11], 'rescued') }, { id: 'r', aplId: 'b', date: d.day, hours: H([11], 'other') }] }, d.DB());
  assert.deepStrictEqual(d.left().map(x => x.e.detail), ['rescued']); assert.strictEqual(s.logs.length, 0, 'nothing written until tapped');
  await d.back(); assert.strictEqual(s.logs.length, 1);
  // past midnight: yesterday is untouched, text kept, page reopens
  s = { logs: [{ id: 'y', aplId: 'a', date: '2020-01-01', hours: H([9], 'yesterday') }] }; store = {};
  d = device(s, store, { day: '2020-01-01' }); assert.strictEqual(await d.save(9, 'today'), undefined);
  await new Promise(r => setTimeout(r, 30));
  assert.strictEqual(s.logs[0].hours['9'].detail, 'yesterday'); assert.strictEqual(d.st.reload, 1); assert.ok(/today/.test(store['pulse:diaryDraft:a']));
  // and a page with typed text is never reopened by itself
  d.V12.draft = 'typing'; d.roll(); assert.strictEqual(d.st.reload, 1); d.V12.draft = ''; d.roll(); assert.strictEqual(d.st.reload, 2);
  console.log('v77-diary-safe ok'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
