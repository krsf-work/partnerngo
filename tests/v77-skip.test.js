/* V77.30: skipping a Home card shows the next one, not the same card again. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const i = h.indexOf('function v13Queue'), j = h.indexOf('function v13Card', i);
const V13 = { skip:{}, n:0 };
const F = new Function('V13', 'function v13Key(x){ return x.kind+"|"+x.id; }\n' + h.slice(i, j) + ' return v13Queue;')(V13);
const L = [{ kind:'mykr', id:'a', bucket:'today' }, { kind:'task', id:'b', bucket:'week' }, { kind:'task', id:'c', bucket:'week' }, { kind:'task', id:'d', bucket:'later' }];
const ids = () => F(L).q.map(x => x.id);
assert.deepStrictEqual(ids(), ['a', 'b', 'c', 'd']); assert.strictEqual(F(L).week, false);
V13.skip['mykr|a'] = ++V13.n; assert.strictEqual(ids()[0], 'b', 'after skipping the only today card, the next card shows');
V13.skip['task|b'] = ++V13.n; assert.deepStrictEqual(ids(), ['c', 'd', 'a', 'b']);
V13.skip['task|c'] = ++V13.n; V13.skip['task|d'] = ++V13.n; assert.strictEqual(ids()[0], 'a', 'after all are skipped it starts again');
assert.strictEqual(F(L.slice(1)).week, true); assert.deepStrictEqual(F([]).q, []);
console.log('v77-skip ok');
