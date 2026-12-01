const assert = require('assert');
const fs = require('fs'), path = require('path');
/* V77.25: tidy must fix slips and leave names, links, numbers and other
   languages alone. */
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = html.indexOf('const V26_TYPO'), z = html.indexOf('function v26Clear', a);
assert.ok(a > 0 && z > a, 'tidy block found');
const c = new Function(html.slice(a, z) + ' return { v26Tidy };')();
const same = t => assert.strictEqual(c.v26Tidy(t), t);
const is = (a, b) => { assert.strictEqual(c.v26Tidy(a), b); assert.strictEqual(c.v26Tidy(b), b, 'stable: ' + b); };
is('today I welcome Anup Dwivedi then I had a meeting with Vignan Ashram to propose scale of operations',
   'Today I welcome Anup Dwivedi then I had a meeting with Vignan Ashram to propose scale of operations.');
is('i  met  teh team ,and i dont agree', 'I met the team, and I don\'t agree.');
is('met a ngo on monday.Then went to office', 'Met an NGO on Monday. Then went to office.');
is('spoke to to them about the mou. they agreed', 'Spoke to them about the MoU. They agreed.');
is('see https://x.org/a,b.c?i=1 and mail me', 'See https://x.org/a,b.c?i=1 and mail me.');
is('sent budget.xlsx to a.b@x.org for review', 'Sent budget.xlsx to a.b@x.org for review.');
is('visited farms e.g. cotton and wheat plots', 'Visited farms e.g. cotton and wheat plots.');
is('આજે  મીટિંગ સારી રહી', 'આજે મીટિંગ સારી રહી.');
is('आज बैठक अच्छी रही', 'आज बैठक अच्छी रही।');
same('Paid Rs. 1,00,000 at 10.30 a.m. to Dr. Shah for 2.5 acres.');
same('Field visit');
same('Call at 9 a.m. with the team.');
same('- Calls\n- Budget review with the team');
same('Section i) and i.e. the rest is fine.');
same('Met Meting from IMPACT Teh Foundation.'.replace('Meting','Mehta').replace('Teh','TEH'));
assert.strictEqual(c.v26Tidy(''), '');
assert.strictEqual(c.v26Tidy(null), '');
assert.ok(c.v26Tidy('a '.repeat(1500)).length <= 2000);
/* a constructor-like word must not read from the prototype */
same('The constructor and toString words are fine.');
console.log('v77-tidy ok');
