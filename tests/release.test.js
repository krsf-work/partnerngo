/* The parts of a release that must say the same version. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), num = v => v.match(/\d+/g).map(Number);
const ver = f => (read(f).match(/V34_VER = "(V\d+\.\d+)"/) || [])[1];
const v = ver('index.html'); assert.ok(v, 'index.html has no version');
assert.strictEqual(ver('demo.html'), v, 'demo.html has another version');
assert.strictEqual((read('sw.js').match(/CACHE = '([^']+)'/) || [])[1], 'pulse-'+v.toLowerCase().replace('.', '-'), 'sw.js has another version');
assert.ok(read('CHANGELOG.md').includes(v), 'CHANGELOG.md does not mention '+v);
/* version.txt makes open phones reload: it may follow later, but never be ahead */
const t = read('version.txt').trim(); assert.ok(/^V\d+\.\d+$/.test(t), 'version.txt is not a version');
const [a, b] = num(t), [c, d] = num(v); assert.ok(a < c || (a===c && b <= d), 'version.txt is ahead of the app');
console.log('release: all parts say '+v+', version.txt '+t);
