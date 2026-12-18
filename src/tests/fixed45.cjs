'use strict';
const assert=require('node:assert/strict');
const {C,E}=require('../fixed45');
const legacy=require('../engine');
const {readFileSync}=require('node:fs');
assert.equal(C.version,'3.0-pilot.6');
assert.equal(C.screens.length,45);
assert.equal(new Set(C.screens.map(s=>s.id)).size,45);
const page=readFileSync(require('node:path').join(__dirname,'../../index.html'),'utf8');
assert(page.includes('Answer 45 questions'));
assert(!require('../config').emailEndpoint);
for(const name of ['engine','fixed-items','fixed45','app']){
  assert(page.replaceAll('\r\n','\n').includes(readFileSync(require('node:path').join(__dirname,'../'+name+'.js'),'utf8').replaceAll('\r\n','\n')));
}
for(let i=0;i<24;i++){
  const a={};
  for(const s of C.screens){
    const opts=s.replies||s.options;
    a[s.id]=s.cards?{best:s.cards[0],worst:s.cards[1]}:opts?opts[i%opts.length].id:i%4;
  }
  const m=E.manual(a);
  assert.equal(m.sections.length,13);
  assert.equal(m.profile.style.label,legacy.profile(a).style.label);
  assert.deepEqual(E.decode(E.encode(a,{})).a,a);
  assert.throws(()=>E.manual({...a,K2:null}));
  const ai=m.sections.find(s=>s.id==='ai').blocks;
  const choices=ai.find(b=>b.type==='table').rows;
  assert.equal(choices[0][1].startsWith('Show'),m.profile.ai.pick==='options');
  const advice=m.sections.find(s=>s.id==='decide').blocks[2].items.slice(1);
  assert.deepEqual(ai.find(b=>b.type==='ai').lines.slice(-5,-1),advice);
}
console.log('45 questions, source parity, decision guidance, AI and result codes verified.');
