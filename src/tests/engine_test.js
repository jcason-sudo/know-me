// Runs the engine on many random answer sets and on edge cases; fails on errors or broken text.
const assert = require('assert');
const C = require('../content.js'), E = require('../engine.js');
function rand(seed) { let x = seed; return () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648; }
function randomAnswers(r, skip = 0) {
  const a = {};
  for (const s of C.screens) {
    if (r() < skip) continue;
    if (s.format === 'statement' || s.format === 'picture') a[s.id] = Math.floor(r() * 4);
    else if (s.format === 'pair' || s.format === 'scenario' || s.format === 'choice') a[s.id] = s.options[Math.floor(r() * s.options.length)].id;
    else if (s.format === 'reply') a[s.id] = s.replies[Math.floor(r() * 2)].id;
    else if (s.format === 'multi') a[s.id] = [s.options[0].id, s.options[1 + Math.floor(r() * (s.options.length - 1))].id];
    else if (s.format === 'bestworst') { const i = Math.floor(r() * 4); const j = (i + 1 + Math.floor(r() * 3)) % 4; a[s.id] = { best: s.cards[i], worst: s.cards[j] }; }
    else if (s.format === 'order') a[s.id] = s.items.map((x) => x.id).sort(() => r() - 0.5);
  }
  return a;
}
let n = 0; const styles = {};
for (let seed = 1; seed <= 300; seed++) {
  const r = rand(seed);
  const a = randomAnswers(r, seed % 5 === 0 ? 0.3 : 0);
  const m = E.manual(a, { name: 'T' + seed, seconds: 600, screens: 63 });
  const text = JSON.stringify(m.sections);
  assert(!/undefined|NaN|\bnull\b(?!,)/.test(text.replace(/"(core|scenario|pairs|statements|pictures|nfc|nfcl|saysShort)":null/g, '')), 'broken text for seed ' + seed);
  for (const tag of text.match(/\[R\d+\]/g) || []) assert(require('../science.js')[tag.slice(1, -1)], 'unknown ref ' + tag);
  assert.deepStrictEqual(E.decode(E.encode(a, { name: 'x' })).a, a);
  // the summary page (3.0-pilot.4): five parts, three rows or two, no broken text, every strength and flip side filled in
  if (m.summary) {
    const u = m.summary, st = JSON.stringify(u);
    assert(!/undefined|NaN|\bnull\b|\[object/.test(st.replace(/"warn":null/, '')), 'broken summary for seed ' + seed);
    assert.deepStrictEqual(u.parts.map((p) => p.id), ['why', 'good', 'harder', 'people', 'drives']);
    assert(u.rows.length >= 2 && u.rows.every((r) => r.text.length > 10));
    const pts = (id) => u.parts.find((p) => p.id === id).blocks.find((b) => b.type === 'points').items;
    assert(pts('good').length === 3 && pts('harder').length === 3 && pts('harder').every((x) => x.fix), 'seed ' + seed);
    assert.strictEqual(u.parts.find((p) => p.id === 'people').blocks[0].items.length, 4);
    assert(/^You're an? /.test(u.headline));
  }
  styles[m.profile.style.name] = (styles[m.profile.style.name] || 0) + 1; n++;
}
// empty answers must not crash
E.manual({}, {});
// reverse keying: all-3 on everyday gives middle scores, not high ones
const all3 = {}; C.screens.filter((s) => s.chapter === 'everyday').forEach((s) => (all3[s.id] = 3));
const p = E.profile(all3);
for (const k of ['E', 'O', 'A', 'S', 'C']) assert(p.traits[k].core < 2.4, 'reverse keying failed for ' + k);
assert(p.quality.length >= 1, 'straight-line answers should be flagged');
// each trait has 3 statements and 2 pictures, and every scenario option has keys
for (const k of ['E', 'O', 'A', 'S', 'C']) {
  assert.strictEqual(C.screens.filter((s) => s.trait === k && s.format === 'statement').length, 3);
  assert.strictEqual(C.screens.filter((s) => s.trait === k && s.format === 'picture').length, 2);
  assert(C.screens.filter((s) => s.format === 'scenario' && s.options.some((o) => o.keys && k in o.keys)).length >= 2, 'trait ' + k + ' needs 2 scenarios');
}
// never more than 4 of one format in a row inside a chapter
let run = 1;
for (let i = 1; i < C.screens.length; i++) { const a = C.screens[i - 1], b = C.screens[i]; run = a.format === b.format && a.chapter === b.chapter ? run + 1 : 1; assert(run <= 4 || b.format === 'bestworst' || b.format === 'scenario' || b.chapter === 'ai', 'run of ' + run + ' at ' + b.id); }
// each value shown exactly twice
const cnt = {}; C.screens.filter((s) => s.format === 'bestworst').forEach((s) => s.cards.forEach((c) => (cnt[c] = (cnt[c] || 0) + 1)));
Object.keys(C.values).forEach((k) => assert.strictEqual(cnt[k], 2, k));
console.log('ok', n, 'random manuals;', JSON.stringify(styles));
// one mixed test (3.0-pilot.5): warm-up first, bonus last, no long runs of one kind of question
assert.strictEqual(C.screens[0].id, 'W01'); assert.strictEqual(C.screens[C.screens.length - 1].id, 'X1');
assert.strictEqual(new Set(C.screens.map((s) => s.id)).size, 64);
{ let r = 1; for (let i = 1; i < C.screens.length; i++) { r = C.screens[i].chapter === C.screens[i - 1].chapter ? r + 1 : 1; assert(r <= 3, 'too many in a row from one topic at ' + C.screens[i].id); } }
console.log('ok one mixed test, 64 questions');
