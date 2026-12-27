/* Looks at the live site and changes nothing.
     node tests/live-check.js [commit]     (default: the files in this folder)
   LIVE_WAIT = seconds to wait for a new version to arrive. NO_BROWSER = skip opening the page. */
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SITE = process.env.LIVE_SITE || 'https://krsf-work.github.io/partnerngo/', ref = process.argv[2];
const want = f => ref ? execFileSync('git', ['show', ref+':'+f], { cwd:ROOT, maxBuffer:1<<28 }) : fs.readFileSync(path.join(ROOT, f));
const wait = ms => new Promise(r => setTimeout(r, ms)), get = u => fetch(u, { cache:'no-store', signal:AbortSignal.timeout(30000) });
(async () => {
  const html = want('index.html').toString(), ver = (html.match(/V34_VER = "([^"]+)"/) || [])[1], db = (html.match(/databaseURL: "([^"]+)"/) || [])[1];
  let bad = 0; const say = (ok, t) => { if(!ok) bad++; console.log((ok ? 'ok    ' : 'FAIL  ')+t); };
  const until = Date.now() + (+process.env.LIVE_WAIT || 0)*1000;
  for(const f of ['index.html', 'sw.js', 'version.txt', 'demo.html', 'manifest.webmanifest']){
    const w = want(f); let same = false, why = '';
    for(;;){ try{ const r = await get(SITE+f+'?check='+Date.now()); why = ' (answer '+r.status+')'; same = r.ok && Buffer.from(await r.arrayBuffer()).equals(w); }catch(e){ why = ' ('+e.message+')'; }
      if(same || Date.now() > until) break; await wait(8000); }
    say(same, f+' is the same as on GitHub'+(same ? '' : why));
  }
  /* a visitor without a login: only the answer code is looked at, never the content */
  for(const p of ['', 'tracker', 'ngoData', 'roles', 'logins']){
    let code = 0; try{ const r = await get(`${db}/${p}.json?shallow=true`); code = r.status; await r.body.cancel(); }catch(e){}
    say(code===401, 'without a login the database refuses /'+p+(code===401 ? '' : ' (answer '+code+')'));
  }
  if(!process.env.NO_BROWSER){
    const { chromium } = require(path.join(__dirname, 'browser/node_modules/playwright')), b = await chromium.launch(), errors = [];
    try{
      const t = await (await b.newContext({ viewport:{ width:390, height:844 }, isMobile:true })).newPage(); t.on('pageerror', e => errors.push(e.message));
      await t.goto(SITE, { waitUntil:'domcontentloaded' }); await t.locator('#loginUser').waitFor({ state:'visible', timeout:40000 });
      const shown = await t.evaluate(() => ({ v:V34_VER, data:!!(ME || DB) })); say(shown.v===ver && !shown.data && !errors.length, `the page opens at the sign-in, version ${shown.v}`+(errors.length ? ': '+errors[0] : ''));
    }catch(e){ say(false, 'the page opens: '+e.message.split('\n')[0]); } finally { await b.close(); }
  }
  console.log(bad ? `\n${bad} live checks FAILED` : `\nlive: ${ver}, all checks passed`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
