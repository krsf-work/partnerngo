const assert = require('assert');
const { loadFns } = require('./harness');

/* V77.45: debit notes and budgets */
const J = v => JSON.parse(JSON.stringify(v));
/* saveDebit with a pretend form; `form` = what is on the screen when Save is pressed */
function save(note, was, form, opts){
  opts = opts || {};
  const DB = { debits:note ? [note] : [], budgets:{} }; let out = null;
  const F = loadFns(['saveDebit','toArr','stableJson','DN_STATUS','DN_STATUS_DEFAULT','fyOf','fyKey','fyShort','FY_FIRST'], { DB, ME:{ name:'Me' }, TODAY_ISO:'2026-12-25', FY:2026, FY_LAST:2026,
    window:{ _dfWas:was }, blockIfCantEditNgo:()=>false, readScrollLines:()=>form.lines, toast(t){ throw Error(t); }, stamp:()=>'now', fmtRsFull:n=>'₹'+n,
    el:id=>({ value:form[id] || '' }), document:{ querySelector:()=>({ value:form.status }) }, commitDebit:(n,e,o)=>{ out = o; } });
  F.saveDebit('n1', note ? note.id : ''); return J(out);
}
const paid = 'Payment released', review = 'Under review by Program Team';
const note = { id:'d1', ngoId:'n1', month:'2026-12', category:'Salary', dnNo:'DB-07', amount:300, scrolls:[{ amount:100, scrollId:'1' },{ amount:200, scrollId:'2' }], url:'', date:'2026-12-05', note:'', status:review, history:[{ status:review, at:'x', by:'A' }] };
const form = { dfMonth:'2026-12', dfCat:'Salary', dfNo:'DB-07', dfUrl:'', dfDate:'2026-12-05', dfNote:'', status:review, lines:[{ scrollId:'1', amount:100 },{ scrollId:'2', amount:200 }] };
{ /* someone marked it paid and corrected the amount while my form was open; I only typed a note */
  const now = Object.assign(J(note), { status:paid, amount:900, scrolls:[{ amount:900, scrollId:'9' }], history:note.history.concat({ status:paid, at:'y', by:'B' }) });
  const o = save(now, J(note), Object.assign({}, form, { dfNote:'mine' }));
  assert.strictEqual(o.status, paid); assert.strictEqual(o.amount, 900); assert.deepStrictEqual(o.scrolls, now.scrolls); assert.strictEqual(o.note, 'mine');
  assert.strictEqual(o.history.length, 2, 'nothing changed by me');
}
{ /* what I do change is saved, and a changed amount is written in the history */
  const o = save(J(note), J(note), Object.assign({}, form, { status:paid, lines:[{ scrollId:'1', amount:150 },{ scrollId:'2', amount:200 }] }));
  assert.strictEqual(o.status, paid); assert.strictEqual(o.amount, 350);
  assert.deepStrictEqual(o.history.slice(1).map(h=>h.status+'|'+h.by), [paid+'|Me', paid+'|Me · amount ₹300 → ₹350']);
}
{ const o = save(null, null, form); assert.strictEqual(o.amount, 300); assert.strictEqual(o.history.length, 1); assert.strictEqual(o.url, ''); }

/* the scroll lines follow an amount corrected in the review */
{
  const F = loadFns(['v45FitLines','toArr'], {}), fit = d => { F.v45FitLines(d); return d.scrolls && J(d.scrolls).map(l=>l.amount); };
  assert.deepStrictEqual(fit({ amount:138000, scrolls:[{ amount:60000 },{ amount:40000 }] }), [60000,40000,38000]);
  assert.deepStrictEqual(fit({ amount:90000, scrolls:[{ amount:60000 },{ amount:40000 }] }), [60000,40000,-10000]);
  assert.deepStrictEqual(fit({ amount:5, scrolls:[{ amount:9 }] }), [5]);
  assert.deepStrictEqual(fit({ amount:100, scrolls:[{ amount:60 },{ amount:40 }] }), [60,40]);
  assert.strictEqual(fit({ amount:100 }), undefined);
}
/* the same number twice for one NGO */
{
  const DB = { debits:[{ id:'a', ngoId:'n1', dnNo:'DB-07' },{ id:'b', ngoId:'n1', dnNo:' db-07' },{ id:'c', ngoId:'n2', dnNo:'DB-07' }] }, F = loadFns(['v45SameNo','fyOf','FY_FIRST'], { DB });
  assert.strictEqual(F.v45SameNo('n1', 'DB-07').length, 2); assert.strictEqual(F.v45SameNo('n2', 'DB-07'), null);
}
/* a yearly amount stays exactly what was typed */
{
  const F = loadFns(['v45Fit'], {}), sum = a => a.reduce((x,y)=>x+y,0);
  for(const total of [1000000, 1200000, 1000001, 99999, 7]) assert.strictEqual(sum(F.v45Fit(Array(12).fill(Math.round(total/12)), total)), total);
  assert.deepStrictEqual(J(F.v45Fit([0,333,667,0], 1001)), [0,333,668,0]);
}
/* the old category name is changed at every read, not only when Pulse opens */
{
  const F = loadFns(['normalizeBudgetRec','toArr'], {}), b = { annual:{ Salary:600, 'Admin-Other':250, Other:50 }, totalAnnual:900, monthlyPlan:Array(12).fill(75) };
  F.normalizeBudgetRec(b); assert.deepStrictEqual(J(b.annual), { Salary:600, Other:300 });
  F.normalizeBudgetRec(b); assert.deepStrictEqual(J(b.annual), { Salary:600, Other:300 }, 'a second time changes nothing');
}
/* "exceeds the approved budget": a note that waits for an OK is not spent yet */
{
  const ask = waiting => { let q = 0, out = 0;
    const DB = { debits:[{ id:'x', ngoId:'n1', month:'2026-12', dnNo:'DB-01', amount:800, pendingReview:waiting }], budgets:{ n1:{ totalAnnual:1000 } } };
    const F = loadFns(['saveDebit','toArr','stableJson','DN_STATUS','DN_STATUS_DEFAULT','fyOf','fyKey','fyShort','FY_FIRST','dnCounts'], { DB, ME:{ name:'Me' }, TODAY_ISO:'2026-12-25', FY:2026, FY_LAST:2026, window:{}, blockIfCantEditNgo:()=>false,
      readScrollLines:()=>form.lines, toast(t){ throw Error(t); }, stamp:()=>'now', fmtRsFull:n=>'₹'+n, esc:x=>x, ngoById:()=>({ short:'N' }), confirmAction(){ q++; }, el:id=>({ value:form[id] || '' }), document:{ querySelector:()=>({ value:review }) }, commitDebit(){ out++; } });
    F.saveDebit('n1', ''); return [q, out]; };
  assert.deepStrictEqual(ask(true), [0,1]); assert.deepStrictEqual(ask(false), [1,0]);
}
/* Set Budget Plan: saved without a change, the plan stays; with a new amount it keeps its shape */
{
  const plan = [100,0,300,0,0,0,0,0,0,0,0,600], old = { annual:{ Salary:400, Travel:600 }, totalAnnual:1000, monthlyPlan:plan, salaryPlan:[0,0,300,0,0,0,0,0,0,0,0,100], otherPlan:[100,0,0,0,0,0,0,0,0,0,0,500] };
  const go = (annual, split) => { const DB = { budgets:{ n1:J(old) } }; let saves = 0;
    const F = loadFns(['saveBudgetPlan','v45Fit','fyKey','v47Last','FY_FIRST'], { DB, FY:2026, ME:{ name:'Me' }, TODAY_ISO:'2026-12-25', FY_MONTHS:Array.from({ length:12 }, (_,i)=>'m'+i), BUDGET_CATS:['Salary','Programme','Travel','Other'], window:{ _bgGridDirty:false },
      el:id=>({ bgAnnual:{ value:String(annual) }, bgSplit:{ value:split }, bbS0:{ value:'' } })[id] || null, saveDB:async()=>{ saves++; }, closeModal(){}, render(){}, toast(){}, ngoById:()=>({ short:'N' }) });
    F.saveBudgetPlan('n1'); return { b:J(DB.budgets.n1), saves }; };
  const same = go(1000, 'keep'); assert.strictEqual(same.saves, 0); assert.deepStrictEqual(same.b, old);
  const twice = go(2000, 'keep'); assert.strictEqual(twice.saves, 1); assert.deepStrictEqual(twice.b.monthlyPlan, plan.map(v=>v*2)); assert.strictEqual(twice.b.totalAnnual, 2000);
  assert.strictEqual(new Set(go(1200, 'even').b.monthlyPlan).size, 1);
}
/* Accept on a flagged email: after the note is saved the email leaves the list and its file is queued to be moved */
(async () => {
  for(const how of ['accept','cancel']){
    const moves = [], W = {}, DB = { debits:[], ngos:[{ id:'n1', short:'MT1' }], flagged:{ f1:{ id:'f1', url:'u', fileName:'a.pdf' } } };
    const F = loadFns(['acceptFlaggedGo','commitDebit','closeModal','v45SameNo','fyOf','FY_FIRST'], { DB, ME:{ name:'Me' }, TODAY_ISO:'2026-12-25', window:W, _lastFocus:null, el:()=>({ value:'n1', classList:{ remove(){} } }), setTimeout(){},
      openDebitForm(){}, saveDB:async()=>true, render(){}, toast(){}, debitToast:()=>'', genId:()=>'d1', monthLong:m=>m, ngoById:()=>DB.ngos[0], fb:{ db:{ ref:()=>({ set:async m=>{ moves.push(m); } }) } } });
    F.acceptFlaggedGo('f1');
    if(how==='cancel') F.closeModal();
    await F.commitDebit('n1', '', { dnNo:'DB-1', amount:5, month:'2026-12' });
    assert.strictEqual(DB.debits.length, 1); assert.strictEqual(!!DB.flagged.f1.dismissed, how==='accept');
    assert.strictEqual(moves.length, how==='accept' ? 1 : 0); if(moves[0]) assert.strictEqual(moves[0].newName, 'MT1 · DB-1 · 2026-12.pdf');
  }
  console.log('v77-money: all assertions passed');
})().catch(e=>{ console.error(e); process.exit(1); });
