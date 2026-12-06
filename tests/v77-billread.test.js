/* V77.34: picking the total and date out of a read bill. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const i = h.indexOf('function v32Parse'), j = h.indexOf('const V32 =', i);
const P = new Function(h.slice(i, j) + ' return v32Parse;')();
const T = '2026-12-06';
let r = P('Date: 02/12/26 07:15\nTotal Qty: 7 Sub Total 266.8\nCGST@2.5 2.5% 6.7\nRound off -0.2\nGrand Total %280.0\nPaid via Other [UPI]', T);
assert.deepStrictEqual(r, { amount:280, date:'2026-12-02' });
r = P('Date: 02-12-2026\nTOTAL 22 1314.00\nSGST 2.50(%) 32.37\nROUND 0.26\n₹ BILL AMT 1379.00', T);
assert.deepStrictEqual(r, { amount:1379, date:'2026-12-02' }, 'bill amount beats total');
r = P('Ta) Date; 02-17-2076\nTOTAL 22 1314.00', T);
assert.strictEqual(r.date, '', 'an impossible date is not used'); assert.strictEqual(r.amount, 1314);
assert.strictEqual(P('Invoice 5 Nov 2026\nNet Payable Rs. 1,25,000.50', T).amount, 125000.5);
assert.strictEqual(P('Invoice 5 Nov 2026', T).date, '2026-11-05');
assert.strictEqual(P('Paid ₹ 450', T).amount, 450, 'rupee sign without a total word');
assert.strictEqual(P('Date 07/12/2026\nTotal', T).date, '', 'a date after today is not used');
assert.deepStrictEqual(P('', T), { amount:null, date:'' });
assert.strictEqual(P('GSTIN 24AADCJ0793M1ZB\nTotal 99', T).amount, 99);
console.log('v77-billread ok');
