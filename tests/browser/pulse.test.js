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
  const p = await (await W.phone(now)).open('pm'), plan = async () => { const v = await W.get('tracker/budgets/n1/monthlyPlan'); return Array.from({ length:12 }, (_, i) => +v[i] || 0); };
  await p.run(() => openBudgetUpload('n1')); await p.saved(() => saveBudgetPlan('n1')); eq(await plan(), W.plan);
  await p.run(() => openBudgetUpload('n1')); await p.tab.fill('#bgAnnual', '2401'); await p.saved(() => saveBudgetPlan('n1'));
  const n = await plan(); assert.strictEqual(n.reduce((a, b) => a+b, 0), 2401); assert.strictEqual(n[1], 0); assert.strictEqual(await W.get('tracker/budgets/n1/totalAnnual'), 2401);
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
  const known = await p.run(m => FY_MONTHS.includes(m), next), m = known ? next : W.month; await t.locator('#v46Which button', { hasText:await p.run(x => monthLong(x), m) }).click();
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
  }
};
