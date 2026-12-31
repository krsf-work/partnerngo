/* What must work before a release, in the real app at phone size.
   `now` is this version, `old` a folder with an earlier one. */
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { wait, rows } = require('./phone'), XLSX = require('xlsx');
const eq = assert.deepStrictEqual;
const until = async (what, f, ms = 15000) => { const t = Date.now(); for(;;){ let v; try{ v = await f(); }catch(e){} if(v) return v; if(Date.now()-t > ms) throw Error('did not happen: '+what); await wait(250); } };
const note = (id, text) => `DB.debits.find(d=>d.id==='${id}').note = '${text}'; saveDB(); 0`;
const T = module.exports = {};

T['first visit: sign in, every page opens, nothing is written'] = async (W, now) => {
  const before = JSON.stringify(await W.get(''));
  for(const who of ['lead', 'pm']){
    const p = await (await W.phone(now)).open(who);
    for(const pg of ['home','myngos','ngo2','myokr','money','more','diary','bills','dash','bets','ngos','ngo','budget','debits','tasks','daily','okrupload','docs','admin']){
      const n = await p.run(x => { go(x, /^ngo2?$/.test(x) ? 'n1' : undefined); return document.getElementById('app').innerText.trim().length; }, pg);
      assert.ok(n > 40, who+': page '+pg+' is empty'); await wait(60);
    }
    eq(p.errors, [], who);
  }
  assert.strictEqual(JSON.stringify(await W.get('')), before);
};
T['a wrong password is refused'] = async (W, now) => {
  const p = await W.phone(now); p.tab = await p.ctx.newPage(); await p.tab.goto(p.home); await p.tab.fill('#loginUser', 'lead'); await p.tab.fill('#loginPass', 'not-this'); await p.tab.click('#loginBtn');
  await p.tab.getByText('Incorrect username or password').waitFor(); assert.ok(await p.run(() => !ME && !DB));
};
T['an NGO login sees only its own organisation'] = async (W, now) => {
  const p = await (await W.phone(now)).open('ngo'), all = await p.run(() => JSON.stringify(DB));
  assert.ok(all.includes('Train 45 teachers')); assert.ok(!all.includes('Trust Two') && !all.includes('trust two')); assert.ok(!all.includes('DB-01'));
  await p.saved(() => { DB.mbo[0].status = 'Done'; saveDB(); }); assert.strictEqual(await W.get('ngoData/n1/mbo/k1/status'), 'Done'); eq(p.errors, []);
};
T['debit note: typed in the form, saved, corrected'] = async (W, now) => {
  const p = await (await W.phone(now)).open('lead'), t = p.tab;
  await p.run(() => openDebitForm('n1', null)); await t.fill('#dfNo', 'DB-77'); await t.selectOption('#dfMonth', W.month); await t.fill('.sc-id', 'S-9'); await t.fill('.sc-amt', '250.50'); await t.fill('#dfNote', 'made up');
  await p.saved(() => saveDebit('n1', '')); let d = rows(await W.get('tracker/debits')).filter(x => x.dnNo==='DB-77');
  assert.strictEqual(d.length, 1); eq([d[0].amount, d[0].month, d[0].note, d[0].scrolls.length], [250.5, W.month, 'made up', 1]);
  await p.run(id => openDebitForm('n1', id), d[0].id); await t.fill('.sc-amt', '300'); await p.saved(id => saveDebit('n1', id), d[0].id);
  d = await W.debit(d[0].id); assert.strictEqual(d.amount, 300); assert.ok(d.history.some(h => /→ ₹300/.test(h.by))); eq((await W.debit('d1')).amount, 100); eq(p.errors, []);
};
T['debit note over the budget asks first'] = async (W, now) => {
  const p = await (await W.phone(now)).open('lead'), t = p.tab;
  await p.run(() => openDebitForm('n1', null)); await t.fill('#dfNo', 'DB-78'); await t.fill('.sc-id', 'S'); await t.fill('.sc-amt', '5000'); await p.saved(() => saveDebit('n1', ''));
  assert.ok(await t.locator('#confirmBg.show').count()); assert.strictEqual(rows(await W.get('tracker/debits')).length, 3);
  await t.locator('#confirmModal').getByRole('button', { name:'Save anyway' }).click(); await until('the note is saved', async () => rows(await W.get('tracker/debits')).length===4);
};
T['flagged email: accepted once, then off the list'] = async (W, now) => {
  const p = await (await W.phone(now)).open('lead'), t = p.tab;
  await p.run(() => acceptFlagged('f1')); await t.selectOption('#acceptNgo', 'n1'); await p.run(() => acceptFlaggedGo('f1')); await wait(500);
  await t.fill('#dfNo', 'DB-79'); await t.fill('.sc-id', 'S'); await t.fill('.sc-amt', '10'); await p.saved(() => saveDebit('n1', '')); await wait(600);
  assert.strictEqual((await W.get('tracker/flagged/f1')).dismissed, true); assert.strictEqual(rows(await W.get('tracker/debits')).filter(d => d.dnNo==='DB-79').length, 1);
};
T['budget plan: unchanged stays, a new total adds up'] = async (W, now) => {
  const p = await (await W.phone(now)).open('pm'), plan = async () => { const v = await W.get('tracker/budgets/'+W.bud+'/monthlyPlan'); return Array.from({ length:12 }, (_, i) => +v[i] || 0); };
  await p.run(() => openBudgetUpload('n1')); await p.saved(() => saveBudgetPlan('n1')); eq(await plan(), W.plan);
  await p.run(() => openBudgetUpload('n1')); await p.tab.fill('#bgAnnual', '2401'); await p.saved(() => saveBudgetPlan('n1'));
  const n = await plan(); assert.strictEqual(n.reduce((a, b) => a+b, 0), 2401); assert.strictEqual(n[1], 0); assert.strictEqual(await W.get('tracker/budgets/'+W.bud+'/totalAnnual'), 2401);
};
T['OKR sheet uploaded twice: no copies, ticks stay'] = async (W, now) => {
  const p = await (await W.phone(now)).open('pm'), f = path.join(os.tmpdir(), W.ns+'.xlsx'), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Objective No.','Objective','Key Result','Timeline','Status','Month'], [1,'Grow','Train 45 teachers','','Pending',W.month], [1,'Grow','Open 3 new centres','','',W.month]]), 'Sheet1');
  fs.writeFileSync(f, XLSX.write(wb, { type:'buffer', bookType:'xlsx' })); await W.put('ngoData/n1/mbo/k1/status', 'Done');
  for(let i = 0; i < 2; i++){
    await p.run(() => { v16LoadXlsx(); openMboUpload('n1'); }); await p.tab.waitForFunction(() => typeof XLSX!=='undefined'); await p.tab.setInputFiles('#v14Okr input[type=file]', f);
    await p.tab.locator('#v7NgoBtn:not([disabled])').click(); await until('two key results', async () => rows(await W.get('ngoData/n1/mbo')).length===2); await wait(500);
  }
  eq(rows(await W.get('ngoData/n1/mbo')).map(r => r.kr+'|'+r.status).sort(), ['Open 3 new centres|Pending', 'Train 45 teachers|Done']); fs.unlinkSync(f);
};
T['two phones at once: both changes stay'] = async (W, now) => {
  const a = await (await W.phone(now)).open('lead'), b = await (await W.phone(now)).open('lead2');
  await Promise.all([a.run(note('d1', 'from a')), b.run(note('d2', 'from b'))]);
  await until('both notes saved', async () => (await W.debit('d1')).note==='from a' && (await W.debit('d2')).note==='from b');
  await a.saved("DB.mbo.find(r=>r.id==='k1').status = 'Done'; saveDB(); 0"); await b.saved("DB.mbo.find(r=>r.id==='k1').comment = 'from b'; saveDB(); 0");
  await until('both parts of the key result saved', async () => { const k = await W.get('ngoData/n1/mbo/k1'); return k.status==='Done' && k.comment==='from b'; });
  await until('each phone shows the other change', async () => await a.run(() => DB.debits.find(d => d.id==='d2').note)==='from b' && await b.run(() => DB.debits.find(d => d.id==='d1').note)==='from a');
  /* the other person marks it paid while my form is open */
  await a.run(() => openDebitForm('n1', 'd3')); await b.saved(() => { DB.debits.find(d => d.id==='d3').status = 'Payment released'; saveDB(); }); await wait(500);
  await a.tab.fill('#dfNote', 'only a remark'); await a.saved(() => saveDebit('n1', 'd3')); const d = await W.debit('d3'); eq([d.status, d.note], ['Payment released', 'only a remark']);
};
T['internet lost: kept on the phone, saved once at the next opening'] = async (W, now) => {
  const p = await (await W.phone(now)).open('lead'); await p.lose();
  await p.run("DB.debits.push(Object.assign({}, DB.debits[0], { id:'new', dnNo:'DB-90', amount:7, scrolls:[{ scrollId:'x', amount:7 }] })); DB.mbo.find(r=>r.id==='k1').status = 'Done'; DB.teamMbo[0].status = 'Done'; "+note('d1', 'typed offline'));
  await until('the phone says it is not saved', async () => /Not saved online yet|No internet/.test(await p.text())); await p.close();
  await W.patch('tracker/debits/1', { note:'office' }); await p.find(); await p.open();
  await until('everything arrives', async () => (await W.debit('d1')).note==='typed offline'); await wait(500); await p.close(); await p.open(); await wait(500);
  const all = rows(await W.get('tracker/debits')); eq([all.length, all.filter(d => d.dnNo==='DB-90').length, all.find(d => d.id==='d2').note], [4, 1, 'office']);
  eq([await W.get('ngoData/n1/mbo/k1/status'), rows(await W.get('tracker/teamMbo'))[0].status], ['Done', 'Done']); eq(p.errors, []);
};
T['opened without internet: works, and is saved when online again'] = async (W, now) => {
  const p = await (await W.phone(now)).open('lead'); await wait(1500); await p.close(); await p.lose(); await p.open();
  assert.ok((await p.text()).includes('Pulse') || await p.run(() => DB.debits.length===3)); await p.run(note('d1', 'typed offline')); await wait(500); await W.patch('tracker/debits/1', { note:'office' });
  await p.find(); await until('it arrives', async () => (await W.debit('d1')).note==='typed offline', 60000); assert.strictEqual((await W.debit('d2')).note, 'office');
};
T['the same note changed by two people: Pulse asks'] = async (W, now) => {
  const p = await (await W.phone(now)).open('lead'); await p.lose(); await p.run(note('d1', 'mine')); await wait(300); await p.close();
  await W.patch('tracker/debits/0', { amount:555 }); await p.find(); await p.open(); const mine = p.tab.getByRole('button', { name:'Save mine' }); await mine.waitFor();
  eq([(await W.debit('d1')).note, (await W.debit('d1')).amount], ['', 555]); await mine.click(); await until('mine is added', async () => (await W.debit('d1')).note==='mine'); assert.strictEqual((await W.debit('d1')).amount, 555);
};
T['another person on the same phone does not see or send what is waiting'] = async (W, now) => {
  const p = await (await W.phone(now)).open('lead'); await p.lose(); await p.run(note('d1', 'of the first person')); await wait(300); await p.find();
  await p.close(); await p.lose(); await p.open(); await p.run(() => { doLogout(); }); await wait(2500); await p.find(); await p.tab.close(); await p.open('lead2'); await wait(1500);
  assert.strictEqual((await W.debit('d1')).note, ''); assert.ok(!(await p.run(() => JSON.stringify(DB))).includes('of the first person'));
};
const kr1 = W => W.get('ngoData/n1/mbo/k1'), setKr = (k, v) => `Object.assign(DB.mbo.find(r=>r.id==='k1'), stampEdit({ ${k}:'${v}' })); saveDB(); 0`;
T['two people on one key result at the same instant: both changes stay'] = async (W, now) => {
  const a = await (await W.phone(now)).open('lead'), b = await (await W.phone(now)).open('lead2');
  for(let i = 0; i < 6; i++){
    await W.patch('ngoData/n1/mbo/k1', { status:'Pending', comment:'' }); await wait(700);
    await Promise.all([a.run(setKr('status', 'Done')), b.run(setKr('comment', 'from b '+i))]);
    await until('both are saved, round '+i, async () => { const k = await kr1(W); return k.status==='Done' && k.comment==='from b '+i && k.kr==='Train 45 teachers'; }, 6000);
    await until('both phones show both', async () => (await Promise.all([a, b].map(p => p.run(() => { const k = DB.mbo.find(r=>r.id==='k1'); return k.status+k.comment; })))).every(t => t==='Donefrom b '+i), 6000);
  }
  assert.ok(![await a.text(), await b.text()].some(t => /please choose|need your choice|needs your choice/.test(t))); eq([a.errors, b.errors], [[], []]);
};
T['the same field at the same instant: one phone is asked, nothing is lost'] = async (W, now) => {
  const a = await (await W.phone(now)).open('lead'), b = await (await W.phone(now)).open('lead2');
  await Promise.all([a.run(setKr('comment', 'from a')), b.run(setKr('comment', 'from b'))]);
  const has = p => p.tab.getByRole('button', { name:'Save mine' }).count(); await until('one phone asks', async () => (await has(a))+(await has(b))===1); await wait(600);
  const p = await has(a) ? a : b, mine = p===a ? 'from a' : 'from b', other = p===a ? 'from b' : 'from a'; assert.strictEqual((await kr1(W)).comment, other);
  await p.saved(() => saveDB()); assert.strictEqual((await kr1(W)).comment, other);   // saving something else does not send it
  await p.tab.getByRole('button', { name:'Save mine' }).click(); await until('mine is saved after choosing', async () => (await kr1(W)).comment===mine); assert.strictEqual((await kr1(W)).status, 'Pending');
  await wait(500); assert.strictEqual(await p.tab.locator('.modal-bg.show').count(), 0); eq([a.errors, b.errors], [[], []]);
};
T['a key result removed by one and changed by the other does not come back in pieces'] = async (W, now) => {
  const a = await (await W.phone(now)).open('lead'), b = await (await W.phone(now)).open('lead2');
  await Promise.all([a.run(() => { DB.mbo = DB.mbo.filter(r => r.id!=='k1'); saveDB(); }), b.run(setKr('comment', 'from b'))]); await wait(2500);
  const k = await kr1(W); assert.ok(k===null || k.kr==='Train 45 teachers', JSON.stringify(k)); eq([a.errors, b.errors], [[], []]);
};
const book = rows => { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Sheet1'); return XLSX.write(wb, { type:'buffer', bookType:'xlsx' }); };
const plus = (m, n) => { const d = new Date(m+'-15T00:00:00Z'); d.setUTCMonth(d.getUTCMonth()+n); return d.toISOString().slice(0, 7); };
const HEAD = ['Objective No.','Objective','Key Result','Timeline','Status'], krs = async W => rows(await W.get('ngoData/n1/mbo')).filter(r => r.id!=='k1').map(r => r.kr+'|'+r.month).sort();
T['a sheet without a month: Pulse asks, and saves nothing before'] = async (W, now) => {
  const p = await (await W.phone(now)).open('pm'), t = p.tab, next = plus(W.month, 1), f = path.join(os.tmpdir(), W.ns+'.xlsx'); fs.writeFileSync(f, book([HEAD, [1,'Grow','Open 3 new centres',next+'-20',''], [1,'Grow','Visit 8 villages',next+'-25','']]));
  await p.run(() => { v16LoadXlsx(); V14.how = 'file'; openMboUpload('n1'); }); await t.waitForFunction(() => typeof XLSX!=='undefined'); await t.setInputFiles('#v14Okr input[type=file]', f);
  await t.getByText('Which month are these OKRs for?').waitFor(); assert.ok(await t.locator('#v7NgoBtn').isDisabled()); eq(await krs(W), []);
  const known = await p.run(m => OPEN_MONTHS.includes(m), next), m = known ? next : W.month; await t.locator('#v46Which button', { hasText:await p.run(x => monthLong(x), m) }).click();
  await t.locator('#v7NgoBtn:not([disabled])').click(); await until('saved in the chosen month', async () => (await krs(W)).length===2); eq(await krs(W), ['Open 3 new centres|'+m, 'Visit 8 villages|'+m]); eq(p.errors, []); fs.unlinkSync(f);
};
T['a linked sheet: its Month column counts; without a month Refresh asks once'] = async (W, now) => {
  const id = 'made_up_sheet_0000000001', last = plus(W.month, -1), long = m => new Date(m+'-15').toLocaleString('en-GB', { month:'short', year:'numeric', timeZone:'UTC' });
  await W.put('tracker/meta/okrLinks', { ngo_n1:{ tgt:'ngo:n1', sid:id, month:last, at:last+'-02', by:'Manager Test' } });
  W.sheets[id] = book([HEAD.concat('Month'), [1,'Grow','Open 3 new centres','','',long(W.month)]]);
  const p = await (await W.phone(now)).open('pm'), t = p.tab; await p.run(() => v22Refresh()); await until('the row is in its own month', async () => (await krs(W)).join()==='Open 3 new centres|'+W.month);
  W.sheets[id] = book([HEAD, [1,'Grow','Open 3 new centres','',''], [1,'Grow','Visit 8 villages','','']]); await p.run(() => { v4CloseSheet(); return v22Refresh(); }); await wait(500);
  assert.ok(/doesn't say the month/.test(await p.text())); eq(await krs(W), ['Open 3 new centres|'+W.month]);
  await t.getByRole('button', { name:'Open', exact:true }).click(); await t.getByText('Which month are these OKRs for?').waitFor(); await t.locator('#v46Which button', { hasText:await p.run(m => monthLong(m), W.month) }).click();
  await t.locator('#v7NgoBtn:not([disabled])').click(); const both = 'Open 3 new centres|'+W.month+',Visit 8 villages|'+W.month; await until('saved', async () => (await krs(W)).join()===both); await wait(900);
  W.sheets[id] = book([HEAD, [1,'Grow','Open 3 new centres','',''], [1,'Grow','Visit 8 villages','',''], [1,'Grow','Print 2 guides','','']]); await p.run(() => v22Refresh());
  await until('it does not ask again this month', async () => (await krs(W)).length===3); eq(p.errors, []);
};
T['a later release waits while someone types'] = async (W, now) => {
  const p = await (await W.phone(now)).open('lead'), same = () => p.run(() => window.__same===1).catch(() => false); p.version = 'V999.0';
  await p.run(() => { window.__same = 1; openDebitForm('n1', 'd1'); }); await p.tab.fill('#dfNote', 'half a sentence'); await p.run(() => v34Check(true)); await wait(2500);
  assert.ok(await same(), 'reloaded while typing'); assert.strictEqual(await p.tab.inputValue('#dfNote'), 'half a sentence');
  await p.run(() => { closeModal(); document.activeElement && document.activeElement.blur(); v34Check(true); }).catch(() => {}); await until('it reloads when free', async () => !(await same())); await p.ready();
};
T['a first budget for an NGO without one is saved, also after Clear budget'] = async (W, now) => {
  const key = W.bud.replace('n1', 'n2'), p = await (await W.phone(now)).open('pm'), set = async v => { await p.run(() => openBudgetUpload('n2')); await p.tab.fill('#bgAnnual', v); await p.saved(() => saveBudgetPlan('n2')); assert.strictEqual(await W.get('tracker/budgets/'+key+'/totalAnnual'), +v); };
  await set('777'); await p.run(() => clearBudget('n2')); await p.tab.locator('#confirmModal').getByRole('button', { name:'Clear budget' }).click(); await until('cleared', async () => !(await W.get('tracker/budgets/'+key))); await wait(900);
  await p.close(); await p.open(); await set('888'); eq(p.errors, []);
};
/* the change of the financial year, on made-up days */
const dn = (i, no, month, amount, status) => ({ id:'y'+i, ngoId:'n1', dnNo:no, amount, month, category:'Programme', date:month+'-05', note:'', status, scrolls:[{ scrollId:'S', amount }] }), PAID = 'Payment released', WAIT = 'Under review by Program Team';
const big = async p => (await p.tab.locator('.v-sumblock').innerText()).replace(/\s+/g, ' ');
T['1 March: next year opens, its budget starts empty and can be copied, this year stays'] = async (W, now) => {
  await W.at('2027-02-28'); let p = await (await W.phone(now)).open('pm'); await p.run(() => go('money')); assert.strictEqual(await p.tab.locator('#fySwitch').count(), 0); await p.close();
  await W.at('2027-03-01'); const was = await W.get('tracker/budgets/n1'); p = await (await W.phone(now)).open('pm'); const t = p.tab;
  await p.run(() => go('money')); assert.ok(/of ₹1,?200|1\.2/.test(await big(p)), await big(p)); await t.locator('#fySwitch button', { hasText:'2027-28' }).click(); assert.ok(/no budget yet/.test(await big(p)));
  await p.run(() => openBudgetUpload('n1')); assert.strictEqual(await t.inputValue('#bgAnnual'), ''); await t.getByRole('button', { name:'Copy last year' }).click(); assert.strictEqual(await W.get('tracker/budgets/n1~2027'), null);
  await p.saved(() => saveBudgetPlan('n1')); let b = await W.get('tracker/budgets/n1~2027'); eq([b.totalAnnual, b.monthlyPlan[0], b.annual.Salary, b.annual.Programme], [1200, 200, 600, 600]); eq(await W.get('tracker/budgets/n1'), was);
  await p.run(() => clearBudget('n1')); await t.locator('#confirmModal').getByRole('button', { name:'Clear budget' }).click(); await until('cleared', async () => !(await W.get('tracker/budgets/n1~2027'))); await wait(900); eq(await W.get('tracker/budgets/n1'), was);
  await p.run(() => openBudgetUpload('n1')); await t.getByRole('button', { name:'Copy last year' }).click(); await t.fill('#bgAnnual', '2400'); await p.saved(() => saveBudgetPlan('n1'));   // only the yearly amount changed
  b = await W.get('tracker/budgets/n1~2027'); eq([b.totalAnnual, b.monthlyPlan[0], +b.monthlyPlan[1] || 0], [2400, 400, 0]); eq(await W.get('tracker/budgets/n1'), was);
  await p.run(() => go('home')); eq(await p.run(() => [FY, CUR_MONTH, FY_END]), [2026, '2027-03', '2027-03']);
  assert.ok(await p.run(() => OPEN_MONTHS.includes('2027-04') && monthOpts('2027-03').includes('value="2027-04"'))); eq(p.errors, []);
};
T['April: a late March bill counts in the old year, numbers start again'] = async (W, now) => {
  await W.at('2027-04-15'); await W.put('tracker/budgets', { n1:{ totalAnnual:1000, monthlyPlan:Array(12).fill(80), annual:{ Programme:1000 } }, 'n1~2027':{ totalAnnual:5000, monthlyPlan:Array(12).fill(400), annual:{ Programme:5000 } } });
  await W.put('tracker/debits', [dn(1, 'DB-01', '2026-06', 700, PAID), dn(2, 'DB-02', '2027-03', 200, WAIT)]); const before = await W.get('tracker/budgets');
  const p = await (await W.phone(now)).open('lead'), t = p.tab, list = async () => rows(await W.get('tracker/debits')), add = async (no, m, a) => { await p.run(() => openDebitForm('n1', null)); await t.fill('#dfNo', no); await t.selectOption('#dfMonth', m); await t.fill('.sc-id', 'S'); await t.fill('.sc-amt', a); await p.saved(() => saveDebit('n1', '')); };
  await add('DB-01', '2027-04', '900'); assert.strictEqual(await t.locator('#confirmBg.show').count(), 0); assert.strictEqual((await list()).length, 3);   // same number, new year, within the new budget
  await add('DB-01', '2027-04', '5'); assert.strictEqual((await list()).length, 3); await p.run(() => closeModal());                                        // twice in one year is refused
  await add('DB-03', '2027-03', '300'); assert.ok(/2026-27/.test(await t.locator('#confirmModal').innerText())); await t.locator('#confirmModal').getByRole('button', { name:'Save anyway' }).click();
  await until('the March bill is saved', async () => (await list()).some(d => d.dnNo==='DB-03' && d.month==='2027-03'));
  await p.run(() => go('money')); let s = await big(p); assert.ok(/₹900/.test(s) && /18% used/.test(s) && /\b3 debit notes waiting/.test(s), s);           // unpaid bills of the old year stay in sight
  await t.locator('#fySwitch button', { hasText:'2026-27' }).click(); s = await big(p); assert.ok(/120% used/.test(s) && /\b2 debit notes waiting/.test(s), s);
  await p.run(() => go('debits')); assert.ok((await p.text()).includes('DB-02')); await p.run(() => go('home')); assert.strictEqual(await p.run(() => FY), 2027);
  eq(await W.get('tracker/budgets'), before); eq(p.errors, []);
};
T['the budget workbook goes back only into its own year'] = async (W, now) => {
  await W.at('2027-04-02'); await W.put('tracker/budgets', { n1:{ totalAnnual:1200, monthlyPlan:Array(12).fill(100), salaryPlan:Array(12).fill(40), otherPlan:Array(12).fill(60), annual:{ Salary:480, Programme:720 } } });
  const before = await W.get('tracker/budgets'), p = await (await W.phone(now)).open('pm'), t = p.tab, f = path.join(os.tmpdir(), W.ns+'-book.xlsx'); await p.run(() => { v16LoadXlsx(); }); await t.waitForFunction(() => typeof XLSX!=='undefined');
  const pick = async y => { await p.run(() => { closeModal(); go('budget'); }); await t.locator('#fySwitch button', { hasText:y }).click(); }, load = async () => { await p.run(() => openBudgetBookImport()); await t.setInputFiles('#bbFile', f); await wait(600); };
  await pick('2026-27'); const [d] = await Promise.all([t.waitForEvent('download'), p.run(() => { exportBudgetBook(); })]); assert.ok(d.suggestedFilename().includes('2026-27')); await d.saveAs(f);
  await pick('2027-28'); await load(); assert.ok(/This workbook is for 2026-27/.test(await t.locator('#bbPrev').innerText())); assert.ok(await t.locator('#bbApplyBtn').isDisabled()); eq(await W.get('tracker/budgets'), before);
  await pick('2026-27'); await load(); assert.ok(!(await t.locator('#bbApplyBtn').isDisabled()), await t.locator('#bbPrev').innerText()); await p.saved(() => bbApplyImport()); const b = await W.get('tracker/budgets');
  eq([b.n1.totalAnnual, b.n1.monthlyPlan, Object.keys(b).filter(k => /~/.test(k))], [1200, Array(12).fill(100), []]); fs.unlinkSync(f); eq(p.errors, []);
};
/* updates: once for every earlier version */
T.updates = {
  'closed and opened again: new version, data the same': async (W, now, old) => {
    const p = await (await W.phone(old)).open('lead'), was = await p.version_(), before = JSON.stringify(await W.get('')); await wait(1500); await p.close();
    p.dir = now; await p.open(); assert.notStrictEqual(await p.version_(), was); assert.strictEqual(JSON.stringify(await W.get('')), before);
    await p.saved(note('d1', 'after')); assert.strictEqual((await W.debit('d1')).note, 'after'); eq(p.errors, []);
  },
  'left open: changes by itself, not while someone types': async (W, now, old) => {
    const p = await (await W.phone(old)).open('lead'), was = await p.version_(), next = (fs.readFileSync(path.join(now, 'index.html'), 'utf8').match(/V34_VER = "([^"]+)"/) || [])[1];
    await p.saved(note('d2', 'saved before the update')); p.dir = now; p.version = next;
    await p.run(() => { openDebitForm('n1', 'd1'); document.getElementById('dfNote').focus(); }); await p.tab.fill('#dfNote', 'half a sentence'); await p.run(() => v34Check(true)); await wait(2500);
    eq([await p.version_(), await p.tab.inputValue('#dfNote')], [was, 'half a sentence']);
    await p.run(() => { closeModal(); document.activeElement && document.activeElement.blur(); v34Check(true); }).catch(() => {}); await until('the new version opens', async () => await p.version_()===next, 25000); await p.ready();
    assert.strictEqual((await W.debit('d2')).note, 'saved before the update'); assert.strictEqual((await W.debit('d1')).note, '');
  },
  'this year looks and adds up the same as before': async (W, now, old) => {
    await W.at('2026-12-31'); await W.put('tracker/debits', [dn(1, 'DB-01', '2026-04', 100, PAID), dn(2, 'DB-02', '2026-11', 250, WAIT), dn(3, 'DB-03', '2026-12', 330, PAID), Object.assign(dn(4, 'DB-04', '2026-12', 70, WAIT), { pendingReview:true })]);
    const see = async dir => { const p = await (await W.phone(dir)).open('pm'), out = {};
      for(const pg of ['dash','money','budget','debits','ngo:overview','ngo:budget','ngo:debits','ngo2:money']) out[pg] = await p.run(async x => { const [a, b] = x.split(':'); if(a==='ngo') NGO_TAB = b; if(a==='ngo2') V4.ngoTab.n1 = b; go(a, b ? 'n1' : undefined); await new Promise(r => setTimeout(r, 900)); return document.getElementById('content').innerText; }, pg);
      out.form = await p.run(() => { openDebitForm('n1', null); return [...document.querySelectorAll('#dfMonth option')].map(o => o.value+o.selected).join(); }); eq(p.errors, []); return out; };
    const a = await see(old), b = await see(now); Object.keys(a).forEach(k => assert.strictEqual(b[k], a[k], 'page '+k));
  },
  'an older version left open cannot touch the budget of the next year': async (W, now, old) => {
    await W.at('2027-04-02'); await W.put('tracker/budgets', { n1:{ totalAnnual:1200, monthlyPlan:Array(12).fill(100), annual:{ Programme:1200 } }, 'n1~2027':{ totalAnnual:4800, monthlyPlan:Array(12).fill(400), salaryPlan:Array(12).fill(100), otherPlan:Array(12).fill(300), annual:{ Salary:1200, Programme:3600 } } }); const next = await W.get('tracker/budgets/n1~2027');
    const p = await (await W.phone(old)).open('pm'); await p.run(() => openBudgetUpload('n1')); await p.tab.fill('#bgAnnual', '2400'); await p.saved(() => saveBudgetPlan('n1'));
    assert.strictEqual(await W.get('tracker/budgets/n1/totalAnnual'), 2400); eq(await W.get('tracker/budgets/n1~2027'), next);
  }
};
