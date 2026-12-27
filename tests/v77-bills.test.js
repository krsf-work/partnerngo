/* V77.33: bills. The picture maths and the A4 layout, without a browser. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const i = h.indexOf('function v31Otsu'), j = h.indexOf('/* ---------- photo -> scan'), k = h.indexOf('/* ---------- storage: this phone only'), l = h.indexOf('/* ---------- picture maths');
assert.ok(i > 0 && j > i && k > 0 && l > k);
const F = new Function(h.slice(i, j) + ' return { v31Otsu, v31Detect, v31H, v31Map, v31Rows, v31Warp, v31Clean, v31Trim, v31Pack, v31Words, v32Arrange };')();

/* bills never go to the shared database */
const code = h.slice(h.indexOf('/* ===== V77.33 Bills'), h.indexOf('/* ===== V77.16 Home filter + NGO row ===== */'));
assert.ok(code.length > 5000);
assert.ok(!/saveDB\s*\(|firebase|fetch\s*\(|XMLHttpRequest|cloudSave/.test(code), 'bills code must not save to the cloud or call out');

/* a white sheet, tilted, on a dark table: corners found */
const w = 200, hh = 260, g = new Uint8Array(w*hh).fill(40);
const Q = [[50, 30], [150, 40], [140, 230], [45, 220]];
const inside = (x, y) => Q.every((p, n) => { const o = Q[(n+1)%4]; return (o[0]-p[0])*(y-p[1]) - (o[1]-p[1])*(x-p[0]) >= 0; });
for(let y = 0; y < hh; y++) for(let x = 0; x < w; x++) if(inside(x, y)) g[y*w+x] = 230;
const d = F.v31Detect(g, w, hh);
assert.ok(d && d.fill > 0.9 && d.fill < 1.1);
d.quad.forEach((p, n) => assert.ok(Math.hypot(p[0]-Q[n][0], p[1]-Q[n][1]) < 4, 'corner ' + n));
assert.strictEqual(F.v31Detect(new Uint8Array(w*hh).fill(200), w, hh), null, 'no paper, no guess');

/* the square maps onto the corners */
const H = F.v31H(Q);
[[0,0],[1,0],[1,1],[0,1]].forEach((u, n) => { const p = F.v31Map(H, u[0], u[1]); assert.ok(Math.abs(p[0]-Q[n][0]) < 1e-6 && Math.abs(p[1]-Q[n][1]) < 1e-6); });

/* straightened picture is upright, the right shape, and white inside */
const src = new Uint8ClampedArray(w*hh*4); for(let n = 0; n < w*hh; n++){ src[n*4] = src[n*4+1] = src[n*4+2] = g[n]; src[n*4+3] = 255; }
const rows = F.v31Rows(g, w, hh, d.thr, Q); assert.ok(rows && rows.n >= 40);
const o = F.v31Warp(src, w, hh, Q, rows, 1800);
assert.ok(o.h > o.w && o.w > 80 && o.h > 170);
assert.ok(o.data[((o.h>>1)*o.w + (o.w>>1))*4] > 200);
F.v31Clean(o.data, o.w, o.h); F.v31Trim(o.data, o.w, o.h);
assert.strictEqual(o.data[0], 255); assert.strictEqual(o.data[((o.h>>1)*o.w + (o.w>>1))*4], 255);

/* three narrow bills share one A4 page; nothing leaves the page or overlaps */
const three = [{ id:'a', w:728, h:1800 }, { id:'b', w:687, h:1800 }, { id:'c', w:888, h:1654 }];
const pg = F.v31Pack(three, 3);
assert.strictEqual(pg.length, 1); assert.strictEqual(pg[0].length, 3);
const check = pages => pages.forEach(items => items.forEach((a, n) => {
  assert.ok(a.x >= 8 - 0.01 && a.y >= 8 - 0.01 && a.x + a.w <= 202.01 && a.y + a.h + 6 <= 289.01, 'inside the page');
  items.slice(n+1).forEach(b => assert.ok(a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h + 6 <= b.y + 0.01 || b.y + b.h + 6 <= a.y + 0.01, 'no overlap'));
}));
check(pg);
const many = []; for(let n = 0; n < 14; n++) many.push({ id:'m'+n, w: n%5 === 4 ? 1600 : 700, h: n%5 === 4 ? 1100 : 1500 + n*40 });
[2, 3, 4].forEach(c => { const p = F.v31Pack(many, c); check(p); assert.strictEqual(p.reduce((s, x) => s + x.length, 0), 14, 'every bill placed once'); });
const tall = F.v31Pack([{ id:'t', w:300, h:3000 }], 2); check(tall); assert.ok(Math.abs(tall[0][0].w/tall[0][0].h - 0.1) < 1e-6, 'shape kept');
pg[0].forEach((a, n) => assert.ok(Math.abs(a.w/a.h - three[n].w/three[n].h) < 1e-6, 'bills are never stretched'));

assert.strictEqual(F.v31Words(1729), 'One Thousand Seven Hundred and Twenty Nine Rupees Only');
assert.strictEqual(F.v31Words(178912), 'One Lakh Seventy Eight Thousand Nine Hundred and Twelve Rupees Only');
assert.strictEqual(F.v31Words(70), 'Seventy Rupees Only');
assert.strictEqual(F.v31Words(10000000), 'One Crore Rupees Only');
/* Arrange: by date keeps the order; fewest pages puts tall bills first and never loses one */
const mix = [{ id:'w', w:1600, h:1000 }, { id:'t', w:700, h:1900 }, { id:'m', w:800, h:1200 }];
assert.deepStrictEqual(F.v32Arrange(mix, 'date').map(x => x.id), ['w', 't', 'm']);
assert.deepStrictEqual(F.v32Arrange(mix, 'fit').map(x => x.id), ['t', 'm', 'w']);
assert.deepStrictEqual(mix.map(x => x.id), ['w', 't', 'm'], 'the list itself is not changed');
/* V77.45: Today counts the bills on this phone without the Bills page being opened */
(async () => {
  const { loadFns } = require('./harness'), V31 = { list:null, uid:null }; let draws = 0, reads = 0, html = '';
  const T = loadFns(['v33BillTile','v31Load','v31Sort'], { V31, ME:{ id:'l1' }, CUR_PAGE:'home', v31Can:()=>true, vi:()=>'', v31Tx:async()=>{ reads++; return [{ id:'a', uid:'l1' },{ id:'b', uid:'l1', printed:true },{ id:'c', uid:'l2' }]; },
    render(){ draws++; html = T.v33BillTile(); } });
  assert.ok(/<b>0<\/b>/.test(T.v33BillTile())); await new Promise(ok=>setTimeout(ok, 5));
  assert.ok(/<b>1<\/b><small>Bills to print/.test(html)); assert.deepStrictEqual([draws, reads], [1, 1], 'read once, drawn once');
  console.log('v77-bills ok');
})().catch(e=>{ console.error(e); process.exit(1); });
