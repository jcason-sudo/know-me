// Feed one recorded page request into the mail sender and print what it would send.
// Usage: node apps-script/run_post.js request.json [PAGE_URL]
const fs = require('fs');
const { makeContext } = require('./harness.js');
const body = fs.readFileSync(process.argv[2], 'utf8');
const t = makeContext({ PAGE_URL: process.argv[3] || 'https://example.github.io/know-me/' });
const reply = JSON.parse(t.ctx.doPost({ postData: { contents: body } }).text);
console.log(JSON.stringify({ reply, sent: t.sent.map((m) => ({ to: m.to, subject: m.subject, html: !!m.htmlBody, chars: (m.htmlBody || m.body).length })) }));
