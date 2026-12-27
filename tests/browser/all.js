/* node all.js            starts the emulator and runs everything
   node all.js <words>    only tests whose name has these words */
const { spawnSync, execFileSync } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '../..');
if(!process.env.FIREBASE_EMULATOR_HUB){
  /* "demo-" projects can never reach a real Firebase project */
  const inside = ['node', path.join(__dirname, 'all.js'), ...process.argv.slice(2)].map(s => '"'+s+'"').join(' ');
  const r = spawnSync(path.join(__dirname, 'node_modules/.bin/firebase'), ['emulators:exec', '--project', 'demo-sahkar', '--only', 'database,auth', inside], { cwd:ROOT, stdio:'inherit' });
  process.exit(r.status===null ? 1 : r.status);
}
const { World, done } = require('./phone'), T = require('./pulse.test');
const now = process.env.PULSE_DIR ? path.resolve(process.env.PULSE_DIR) : ROOT, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pulse-'));
const git = (...a) => execFileSync('git', a, { cwd:ROOT, maxBuffer:1<<28 });
const verOf = d => (fs.readFileSync(path.join(d, 'index.html'), 'utf8').match(/V34_VER = "([^"]+)"/) || [])[1];
const list = Object.keys(T).filter(k => k!=='updates').map(k => [k, T[k]]);
/* the versions people may still have open: add the live one here at every release */
JSON.parse(fs.readFileSync(path.join(__dirname, 'older.json'), 'utf8')).forEach(c => {
  const dir = path.join(tmp, c); fs.mkdirSync(dir); fs.writeFileSync(path.join(tmp, 'x.tar'), git('archive', c, 'index.html', 'sw.js', 'version.txt', 'manifest.webmanifest', 'pulse-192.png', 'pulse-512.png', 'pulse-maskable-512.png', 'pulse-apple-touch.png'));
  execFileSync('tar', ['x', '-f', path.join(tmp, 'x.tar'), '-C', dir]); const v = verOf(dir);
  if(v!==verOf(now)) Object.keys(T.updates).forEach(k => list.push([`update from ${v}: ${k}`, (W, n) => T.updates[k](W, n, dir)]));
});
(async () => {
  const want = process.argv.slice(2).join(' ').toLowerCase(), todo = list.map((t, i) => [...t, i]).filter(t => t[0].toLowerCase().includes(want)), bad = [], total = todo.length + (want ? 0 : 1);
  if(!total) throw Error('no test has these words');
  console.log(`Pulse ${verOf(now)}: ${todo.length} tests at phone size`);
  await Promise.all(Array.from({ length:4 }, async () => { for(let t; (t = todo.shift());){
    const W = new World('t'+t[2]), at = Date.now(); let why = '', timer;
    try{ await W.start(); await Promise.race([t[1](W, now), new Promise((_, no) => { timer = setTimeout(() => no(Error('took too long')), 120000); })]); } catch(e){ why = String(e.message || e).split('\n').slice(0, 12).join('\n    '); }
    clearTimeout(timer); await W.end(); const s = ((Date.now()-at)/1000).toFixed(0)+' s';
    if(why){ bad.push(t[0]); console.log(`FAIL  ${t[0]} (${s})\n    ${why}`); } else console.log(`ok    ${t[0]} (${s})`);
  } }));
  if(!want){ const r = spawnSync('node', [path.join(ROOT, 'tests/rules.emulator.js')], { encoding:'utf8' }); console.log((r.status===0 ? 'ok    ' : 'FAIL  ')+'database rules: '+(r.stdout+r.stderr).trim().split('\n').pop()); if(r.status!==0) bad.push('database rules'); }
  await done(); fs.rmSync(tmp, { recursive:true, force:true });
  console.log(bad.length ? `\n${bad.length} of ${total} FAILED` : `\nall ${total} passed`); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
