// Runs Code.gs + Engine.gs in Node with stand-ins for the Google services, then checks the mail sender:
// sends to the person and a copy to the owner, refuses bad input, and keeps to its limits.
// Usage: node apps-script/test_mailer.js [--save-html out.html]
const assert = require('assert');
const fs = require('fs');
const { makeContext } = require('./harness.js');

const post = (ctx, body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);

const E = require(require('path').join(__dirname, require('fs').existsSync(require('path').join(__dirname, '../v3')) ? '../v3' : '../src', 'engine.js'));
const sample = require(require('path').join(__dirname, require('fs').existsSync(require('path').join(__dirname, '../v3')) ? '../v3' : '../src', 'tests/sample-explorer.json'));
const code = E.encode(sample.answers, { name: 'Sample', seconds: 690, screens: 64 });

// 1. A good request sends the manual to the person and a short note to the owner
let t = makeContext({ PAGE_URL: 'https://example.github.io/know-me/' });
assert.deepStrictEqual(JSON.parse(t.ctx.doGet().text).ok, true);
let r = post(t.ctx, { email: 'Person@Example.com', name: 'Sam<script>', code, copyOwner: true });
assert.strictEqual(r.ok, true, JSON.stringify(r));
assert.strictEqual(t.sent.length, 2);
const [toPerson, toOwner] = t.sent;
assert.strictEqual(toPerson.to, 'person@example.com');
assert.match(toPerson.subject, /^Samscript, here are your Know Me results$/); // tags are stripped, letters kept
assert(!/<script/i.test(toPerson.htmlBody), 'name must be cleaned');
assert(toPerson.htmlBody.includes('https://example.github.io/know-me/#r=KM3-'), 'manual link missing');
// the email is the summary (Example A): five parts open, plus buttons to the AI page and every detail
assert(toPerson.htmlBody.includes('305agentic-logo.png') && toPerson.htmlBody.includes('thank you for taking the test'));
for (const h of ["Why you're like this", "What you're good at", "What's harder for you", 'You and other people', 'What drives you', 'Where you shine', 'Try this:'])
  assert(toPerson.htmlBody.includes(h.replace(/'/g, '&#39;')) || toPerson.htmlBody.includes(h), 'missing in email: ' + h);
assert(/#r=KM3-[A-Za-z0-9_-]+&amp;v=ai/.test(toPerson.htmlBody) && /#r=KM3-[A-Za-z0-9_-]+&amp;v=detail/.test(toPerson.htmlBody), 'AI and detail buttons missing');
assert(!toPerson.htmlBody.includes('The research behind it'), 'the full report stays online');
assert(toPerson.body.includes('&v=ai') && toPerson.body.includes("WHAT YOU'RE GOOD AT"), 'plain-text version');
assert.strictEqual(toOwner.to, 'owner@example.com');
assert(toOwner.body.includes('KM3-') && toOwner.body.includes('person@example.com'));
// the link in the email opens the same manual
const linkCode = toPerson.htmlBody.match(/#r=(KM3-[A-Za-z0-9_-]+)/)[1];
assert.deepStrictEqual(E.decode(linkCode).a, sample.answers);
if (process.argv.includes('--save-html')) fs.writeFileSync(process.argv[process.argv.indexOf('--save-html') + 1], toPerson.htmlBody);

// 2. No copy to the owner unless the box was ticked
t = makeContext({ PAGE_URL: 'https://x.test/' });
r = post(t.ctx, { email: 'a@b.co', name: 'Al', code, copyOwner: false });
assert.strictEqual(r.ok, true); assert.strictEqual(t.sent.length, 1);

// 3. Refusals: trap field, bad address, list of addresses, bad code, too few answers
t = makeContext();
assert.strictEqual(post(t.ctx, { email: 'a@b.co', code, website: 'spam' }).ok, true); assert.strictEqual(t.sent.length, 0);
assert.strictEqual(post(t.ctx, { email: 'not-an-email', code }).ok, false);
assert.strictEqual(post(t.ctx, { email: 'a@b.co, c@d.co', code }).ok, false);
assert.strictEqual(post(t.ctx, { email: 'a@b.co', code: 'hello' }).ok, false);
assert.strictEqual(post(t.ctx, { email: 'a@b.co', code: E.encode({ E01: 3 }, {}) }).ok, false);
assert.strictEqual(t.sent.length, 0);

// 4. Limits: three emails per address, then a daily cap across everyone
t = makeContext({ DAILY_CAP: '4' });
for (let i = 0; i < 3; i++) assert.strictEqual(post(t.ctx, { email: 'same@b.co', code }).ok, true);
assert.strictEqual(post(t.ctx, { email: 'same@b.co', code }).ok, false);
assert.strictEqual(post(t.ctx, { email: 'other@b.co', code }).ok, true);
assert.strictEqual(post(t.ctx, { email: 'third@b.co', code }).ok, false, 'daily cap');
assert.strictEqual(t.sent.length, 4);
assert(!Object.keys(t.cache).some((k) => k.includes('@')), 'addresses must not be stored');

console.log('ok: mail sender sends, copies only on request, refuses bad input, keeps its limits');
