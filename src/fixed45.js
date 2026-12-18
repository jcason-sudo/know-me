// Fixed 45 is a separate report version. Pilot.5 remains available for older codes.
(function(root){
  'use strict';
  const node=typeof module==='object'&&module.exports;
  const legacy=node?require('./engine'):root.KnowMe3Engine;
  const original=node?require('./content'):root.KnowMe3Content;
  const screens=node?require('./fixed-items'):root.FixedItems;
  const C={...original,version:'3.0-pilot.6',screens};
  const E=legacy.withContent(C);
  function valid(s,value){
    if(s.format==='bestworst')return value && s.cards.includes(value.best)&&s.cards.includes(value.worst)&&value.best!==value.worst;
    if(['statement','picture'].includes(s.format))return Number.isInteger(value)&&value>=0&&value<=3;
    return (s.options||s.replies).some(o=>o.id===value);
  }
  const ids=new Set(screens.map(s=>s.id));
  const project=answers=>Object.fromEntries(Object.entries(answers).filter(([k,v])=>ids.has(k)&&v!=null));
  const cases=[
    ['first','Starting a decision',{
      a:'Start by asking what I want to achieve.',
      b:'Start with the realistic alternatives and what sets them apart.',
      c:'Help me identify someone whose experience could inform this choice.',
      d:'Suggest a small first step I can try before committing.',
      e:'Ask what my first instinct is and what evidence might change it.'}],
    ['hard','A choice that is hard to undo',{
      a:'For a hard-to-reverse choice, check my first instinct against the biggest downside.',
      b:'For a hard-to-reverse choice, separate verified facts from likely consequences.',
      c:'For a hard-to-reverse choice, suggest an independent person I could consult.',
      d:'For a hard-to-reverse choice, find a reversible alternative first.',
      e:'For a hard-to-reverse choice, show what waiting would cost and when to revisit it.'}],
    ['payoff','Cost versus potential gain',{
      a:'When the upside is uncertain, suggest a low-cost trial and what to learn from it.',
      b:'When the upside is high, show the worst plausible loss and ask whether I can accept it.'}],
    ['facts','Evidence conflicts with experience',{
      a:'When evidence conflicts with experience, ask what I have seen firsthand and check what changed.',
      b:'When evidence conflicts with experience, check the sources and whether they apply here.',
      c:'When evidence conflicts with experience, suggest a test that distinguishes the two.',
      d:'When evidence conflicts with experience, help me find someone familiar with both sides.'}]
  ];
  const table=(head,rows)=>({type:'table',head,rows});
  const para=text=>({type:'p',text});
  function guidance(p){
    const d=p.decision,a=p.ai;
    const contexts=cases.flatMap(([key,label,map])=>d[key]?[[label,d[key].label,map[d[key].id]]]:[]);
    const options=a.pick==='options';
    const compare=options?'Show two or three choices and leave the decision to me.':'Recommend one option and explain why.';
    const format=a.compare==='table'?'Use a small comparison table.':'Compare them in a few sentences.';
    const review=a.feedback==='gentle'?'Start with what works. Then show one change and why it helps.':'Name the biggest problem first and show me the fix.';
    const update={table:'Use a small table with progress, owners and dates.',sentences:'Summarize progress, owners and dates in a few sentences.',bullets:'List progress, owners and dates in short bullets.',audio:'Write a short spoken update on progress, owners and dates.'}[a.updates];
    return {contexts,compare,examples:[['Compare two choices',compare+' '+format+' '+contexts[2][2]],
      ['Review my draft',review],['Give me an update',update+' Flag anything missing.']]};
  }
  function manual(input,meta={}){
    const ans=project(input);
    if(screens.some(s=>!valid(s,ans[s.id])))throw Error('Finish the unanswered questions before opening results.');
    const m=E.manual(ans,meta),p=m.profile;
    const {contexts,compare,examples}=guidance(p);
    const section=id=>m.sections.find(s=>s.id===id);
    const counts=Object.values(p.decision.tags).sort((a,b)=>b-a);
    const mixed=counts[0]===counts[1];
    const patterns={rational:'checking your goals, options or evidence',dependent:'getting another perspective',test:'trying a small step first',intuitive:'starting from your own experience',avoidant:'waiting before acting'};
    const overview=mixed?'Your answers point in several directions. The situation matters.':
      'A pattern in your answers is '+patterns[p.decision.main]+'. Check where it fits and where you would act differently.';
    section('decide').blocks=[
      para(overview),table(['Situation','Your choice'],contexts.map(([label,choice])=>[label,choice])),
      {type:'bullets',label:'How someone can help you decide',items:[compare,...contexts.map(row=>row[2])]},
      para('These are suggestions based on four choices. This test did not ask when you stop looking, whose agreement you need or which trade-offs matter most.')];
    const pictureRows=screens.filter(s=>s.format==='picture').map(s=>{
      const set=C.twoTap.picture.second;
      return [s.text,set.yes.concat(set.no).find(o=>o.value===ans[s.id]).label];
    });
    const situations=section('situations');
    situations.title='Everyday choices in pictures';
    situations.blocks=[para('These are the ten picture questions you answered. They also count toward your five traits.'),table(['In the picture','Your answer'],pictureRows)];
    const ai=section('ai'), core=ai.blocks.find(b=>b.type==='ai').lines;
    // Separate updates from learning. The decision examples are new in pilot.6.
    const update={table:'Use short tables for updates.',bullets:'Use a few bullet points for updates.',sentences:'Use a few sentences for updates.',audio:'Write updates so they sound natural when read aloud.'}[p.ai.updates];
    const learn={video:'When I am learning, start with a short demo or video.',steps:'When I am learning, give me one written step at a time.',example:'When I am learning, show me a worked example.',doing:'When I am learning, let me try it myself and offer help.'}[p.ai.learn];
    const lines=[...core.slice(0,3),update,learn,...core.slice(4,-1),...contexts.map(row=>row[2]),core.at(-1)];
    if(lines.some(x=>!x))throw Error('Check the answers in this code.');
    ai.blocks=[para('Check these suggestions before you copy them. The first lines reflect your reply choices. The four optional decision tips come from your examples and have not been tested with participants. Edit anything that feels wrong.'),
      {type:'ai',lines,drafts:contexts.map(row=>row[2])},para('You picked the order, tone, feedback and format. The level of detail is an estimate from two questions. You can change it for any task.'),
      table(['Try it','Example request'],examples)];
    section('useai').blocks=[{type:'steps',items:[
      ['Review the text','Remove anything you do not want the assistant to know.'],
      ['Try one conversation','Paste only your approved instructions into a chat. Ask for a comparison or an update.'],
      ['Keep what works','Correct any mismatch. If you want to reuse these preferences, save only the lines you agree with in settings you control.']
    ]}];
    section('accuracy').blocks[0].rows[0][1]='45 questions, including five per trait. A busy month can affect how you answer [R4].';
    m.summary.parts.find(s=>s.id==='good').teaser='Three possible strengths to check against your experience';
    m.summary.parts.push({id:'decision',title:'How you make decisions',teaser:contexts[0][1],
      blocks:[para(overview),{type:'points',items:contexts.map(([label,choice,help])=>({b:label,t:choice+'.',fix:help}))}]});
    m.summary.rows.push({label:'When a choice is hard to undo',text:contexts[1][2]});
    const cited=new Set(JSON.stringify(m.sections.filter(s=>s.id!=='science')).match(/R\d+/g)||[]);
    const refs=section('science').blocks.find(b=>b.type==='refs');
    if(refs)refs.items=refs.items.filter(r=>cited.has(r.id));
    return m;
  }
  const api={C,E:{...E,manual},guidance,project};
  if(node)module.exports=api;
  else root.KnowMe45=api;
})(globalThis);
