/* A pretend phone: a phone-size browser that opens Pulse from a folder on this
   machine and talks to the local Firebase emulator. Nothing here can reach the
   live database: the address is replaced, and every other host is refused. */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const DBH = 'http://127.0.0.1:' + (process.env.RTDB_PORT || 9411), AUTH = 'http://127.0.0.1:' + (process.env.AUTH_PORT || 9412);
const MOD = path.join(__dirname, 'node_modules'), TYPES = { html:'text/html; charset=utf-8', js:'text/javascript', json:'application/json', webmanifest:'application/json', png:'image/png', txt:'text/plain' };
const wait = ms => new Promise(r => setTimeout(r, ms));
const rows = v => Object.values(v || {}).filter(Boolean);
let browser;

async function api(url, method, body){
  const r = await fetch(url, { method, headers:{ Authorization:'Bearer owner', 'Content-Type':'application/json' }, body: body===undefined ? undefined : JSON.stringify(body) });
  if(!r.ok) throw Error(method+' '+url+' '+r.status+' '+await r.text());
  return r.json();
}

/* one made-up foundation with its own database, so tests can run side by side */
class World {
  constructor(name){ this.name = name = name+'-'+process.pid; this.ns = 'demo-sahkar-'+name; this.phones = []; this.outside = new Set(); this.sheets = {}; this.day = process.env.PULSE_DAY || ''; }
  url(p){ return `${DBH}/${p}.json?ns=${this.ns}`; }
  get(p){ return api(this.url(p), 'GET'); }
  put(p, v){ return api(this.url(p), 'PUT', v); }
  patch(p, v){ return api(this.url(p), 'PATCH', v); }
  async debit(id){ return rows(await this.get('tracker/debits')).find(d => d.id===id); }
  async start(){
    await api(`${DBH}/.settings/rules.json?ns=${this.ns}`, 'PUT', JSON.parse(fs.readFileSync(path.join(__dirname, '../../database.rules.json'), 'utf8')));
    const uid = {};
    for(const u of ['lead', 'lead2', 'pm', 'ngo']) uid[u] = (await api(AUTH+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', 'POST', { email:this.mail(u), password:'made-up-123' })).localId;
    this.uid = uid; return this.seed();
  }
  /* the same made-up foundation on another day: Pulse then believes it is that day */
  at(day){ this.day = day; return this.seed(); }
  async seed(){
    const uid = this.uid, now = this.day || new Date(Date.now()+5.5*3600e3).toISOString(), M = this.month = now.slice(0, 7), y = +M.slice(0, 4), m = +M.slice(5), fy = m>3 ? y : y-1; this.bud = fy>2026 ? 'n1~'+fy : 'n1';
    const deb = i => ({ id:'d'+i, ngoId:'n1', dnNo:'DB-0'+i, amount:i*100, month:M, category:'Salary', date:M+'-05', note:'', status:'Under review by Program Team', scrolls:[{ scrollId:'S'+i, amount:i*100 }], history:[] });
    this.plan = [200, 0, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
    await this.put('', {
      tracker:{
        users:[{ id:'l1', role:'Programme', name:'Asha Test', username:'lead', ngoIds:['n1'], authUid:uid.lead }, { id:'l2', role:'Programme', name:'Ravi Test', username:'lead2', ngoIds:['n1'], authUid:uid.lead2 }, { id:'pm', role:'PM', name:'Manager Test', username:'pm', authUid:uid.pm }],
        ngos:[{ id:'n1', short:'MT1', name:'Made-up Trust One', partnership:'Active' }, { id:'n2', short:'MT2', name:'Made-up Trust Two', partnership:'Active' }],
        debits:[deb(1), deb(2), deb(3)],
        budgets:{ [this.bud]:{ totalAnnual:1200, monthlyPlan:this.plan, annual:{ Salary:600, Programme:600 }, salaryPlan:this.plan.map(v=>v/2), otherPlan:this.plan.map(v=>v/2) } },
        meta:{ fyLabel:'FY '+(m>3 ? y : y-1)+'-'+String((m>3 ? y : y-1)+1).slice(2) },
        flagged:{ f1:{ id:'f1', subject:'Debit note from Made-up Trust One', sender:'a@example.test', fileName:'made-up.pdf' } },
        teamMbo:[{ id:'t1', ownerId:'l1', type:'kr', month:M, objNum:'1', objective:'Grow', title:'Visit three villages', status:'', deadline:M+'-28' }] },
      ngoData:{ n1:{ profile:{ id:'n1', short:'MT1', name:'Made-up Trust One' }, mbo:{ k1:{ id:'k1', ngoId:'n1', month:M, objNum:1, objective:'Grow', kr:'Train 45 teachers', status:'Pending', ord:1 } }, tasks:{ a1:{ id:'a1', ngoId:'n1', title:'Send the report', status:'Open', ord:1 } } },
        n2:{ profile:{ id:'n2', short:'MT2', name:'Made-up Trust Two' }, mbo:{ k2:{ id:'k2', ngoId:'n2', month:M, objNum:1, objective:'Other', kr:'Belongs to trust two', status:'Pending', ord:1 } } } },
      roles:{ [uid.lead]:{ team:true, role:'Programme', userId:'l1' }, [uid.lead2]:{ team:true, role:'Programme', userId:'l2' }, [uid.pm]:{ team:true, role:'PM', userId:'pm' }, [uid.ngo]:{ team:false, role:'NGO', ngoId:'n1', userId:'u-n1', name:'Made-up Trust One' } },
      logins:Object.fromEntries(Object.keys(uid).map(u => [u, this.mail(u)])) });
    return this;
  }
  mail(u){ return (u+'-'+this.name+'@example.test').toLowerCase(); }
  async phone(dir){ const p = new Phone(this, dir); await p.on(); this.phones.push(p); return p; }
  async end(){ for(const p of this.phones) await p.off(); }
}

class Phone {
  constructor(world, dir){ this.world = world; this.dir = dir; this.net = true; this.errors = []; this.version = null; }
  async on(){
    /* the web address of Pulse: `dir` and `version` can be changed while the phone is open, as a release does */
    this.site = http.createServer((q, r) => {
      if(!this.net){ q.socket.destroy(); return; }
      let f = decodeURIComponent(q.url.split('?')[0]); if(f==='/') f = '/index.html';
      const send = (body, type) => { r.writeHead(200, { 'Content-Type':type, 'Cache-Control':'no-store' }); r.end(body); };
      if(f==='/version.txt' && this.version) return send(this.version, TYPES.txt);
      const file = path.join(this.dir, path.normalize(f)); if(!fs.existsSync(file) || !fs.statSync(file).isFile()){ r.writeHead(404); return r.end(); }
      send(f==='/index.html' ? this.page(fs.readFileSync(file, 'utf8')) : fs.readFileSync(file), TYPES[f.split('.').pop()] || 'application/octet-stream');
    });
    await new Promise(ok => this.site.listen(0, '127.0.0.1', ok));
    this.home = `http://127.0.0.1:${this.site.address().port}/`;
    browser = browser || chromium.launch(); 
    this.ctx = await (await browser).newContext({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true, locale:'en-IN', timezoneId:'Asia/Kolkata' });
    this.ctx.setDefaultTimeout(20000);
    await this.ctx.routeWebSocket(/.*/, ws => { if(!this.net || !ws.url().startsWith(DBH.replace('http', 'ws'))) ws.close(); else { this.ws = (this.ws || []).concat(ws); ws.connectToServer(); } });
    await this.ctx.route(u => !u.href.startsWith(this.home), r => {
      const u = r.request().url();
      if(u.startsWith(DBH) || u.startsWith(AUTH)) return this.net ? r.continue() : r.abort();
      /* the two public libraries come from this machine, also offline: a real phone has them in its browser cache */
      const lib = /^https:\/\/www\.gstatic\.com\/firebasejs\/[^/]+\/(firebase-[a-z-]+\.js)$/.exec(u), file = lib ? 'firebase/'+lib[1] : /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/xlsx\//.test(u) ? 'xlsx/dist/xlsx.full.min.js' : '';
      if(file) return r.fulfill({ body:fs.readFileSync(path.join(MOD, file)), contentType:TYPES.js, headers:{ 'Access-Control-Allow-Origin':'*' } });
      const sheet = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([^/]+)\/export/.exec(u);   // a made-up Google Sheet
      if(sheet && this.world.sheets[sheet[1]]) return r.fulfill({ body:this.world.sheets[sheet[1]], contentType:TYPES.png, headers:{ 'Access-Control-Allow-Origin':'*' } });
      if(/^https?:/.test(u)){ this.world.outside.add(new URL(u).host); return r.abort(); }
      return r.continue(); });
  }
  /* the shipped page with only the addresses changed */
  page(h){
    const swap = (a, b) => { const n = h.replace(a, b); if(n===h) throw Error('the page no longer has: '+a); h = n; };
    if(this.world.day){ swap('const TODAY = new Date();', `const TODAY = new Date('${this.world.day}T11:00:00');`); swap('function v28NewDay(){ return', 'function v28NewDay(){ return false &&'); }
    swap(/window\.FIREBASE_CONFIG = \{[\s\S]*?\};/, `window.FIREBASE_CONFIG = { apiKey:"fake", projectId:"demo-sahkar", appId:"x", messagingSenderId:"1", databaseURL:"${DBH}?ns=${this.world.ns}" };`);
    swap('fb.auth = firebase.auth();', `fb.auth = firebase.auth(); if(!window.__emu){ window.__emu = 1; fb.auth.useEmulator("${AUTH}", { disableWarnings:true }); }`);
    swap("connect-src 'self'", `connect-src 'self' ${DBH} ${DBH.replace('http', 'ws')} ${AUTH}`);
    swap("script-src 'self'", `script-src 'self' ${DBH}`); swap("frame-src 'self'", `frame-src 'self' ${DBH}`);
    h = h.replace(/ integrity="[^"]*"/g, '').replace(/\.integrity\s*=\s*"[^"]*"/g, '.title = ""');
    return h;
  }
  async open(user){
    this.tab = await this.ctx.newPage(); this.tab.on('pageerror', e => this.errors.push(e.message));
    await this.tab.goto(this.home, { waitUntil:'domcontentloaded' });
    if(user){ await this.tab.locator('#loginUser').waitFor({ state:'visible' }); await this.tab.fill('#loginUser', user); await this.tab.fill('#loginPass', 'made-up-123'); await this.tab.click('#loginBtn'); }
    await this.ready(); return this;
  }
  async ready(){ await this.tab.waitForFunction(() => typeof ME!=='undefined' && ME && DB && document.getElementById('app').style.display==='block', null, { timeout:50000 }); await wait(700); }
  async close(){ await this.tab.close(); }
  run(f, a){ return this.tab.evaluate(f, a); }
  async saved(f, a){ await this.run(f, a); await wait(900); }
  async lose(){ this.net = false; (this.ws || []).forEach(w => { try{ w.close(); }catch(e){} }); this.ws = []; await this.ctx.setOffline(true); await wait(400); }
  async find(){ this.net = true; await this.ctx.setOffline(false); }
  text(){ return this.run(() => document.body.innerText); }
  version_(){ return this.run(() => V34_VER); }
  async off(){ try{ await this.ctx.close(); }catch(e){} this.site.closeAllConnections(); this.site.close(); }
}
module.exports = { World, wait, rows, done: async () => { if(browser) await (await browser).close(); } };
