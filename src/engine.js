// Know Me v3 engine: scores answers and writes the person's results as plain data.
// The app renders the data as a web page; tools/make_manual.js renders the same data as a Word manual.
(function (root) {
  "use strict";
  const isNode = typeof module === "object" && module.exports;
  const C = isNode ? require("./content.js") : root.KnowMe3Content;
  const SCI = isNode ? require("./science.js") : root.KnowMe3Science;
  function withContent(C) {
  const byId = Object.fromEntries(C.screens.map((s) => [s.id, s]));
  const TRAITS = ["E", "O", "A", "S", "C"];
  const r1 = (x) => Math.round(x * 10) / 10;
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);

  // ---------- scoring ----------
  function itemScore(item, v) { return item.dir < 0 ? 3 - v : v; }

  function band(x) {
    if (x == null) return { key: "none", label: "not enough answers" };
    if (x >= 2.4) return { key: "high", label: "near the top" };
    if (x >= 1.8) return { key: "upper", label: "above the middle" };
    if (x >= 1.2) return { key: "middle", label: "near the middle" };
    if (x >= 0.6) return { key: "lower", label: "below the middle" };
    return { key: "low", label: "near the bottom" };
  }
  const side = (b) => (b.key === "high" || b.key === "upper" ? "high" : b.key === "middle" ? "middle" : b.key === "none" ? "middle" : "low");

  function traitScores(ans) {
    const out = {};
    for (const t of TRAITS) {
      const st = [], pi = [], sc = [], pr = [], ev = [];
      for (const s of C.screens) {
        if (s.trait === t && (s.format === "statement" || s.format === "picture") && typeof ans[s.id] === "number") {
          const v = itemScore(s, ans[s.id]);
          (s.format === "statement" ? st : pi).push(v);
          ev.push({ id: s.id, format: s.format, raw: ans[s.id] });
        }
        if (s.format === "scenario" && ans[s.id]) {
          const o = s.options.find((x) => x.id === ans[s.id]);
          if (o && o.keys && t in o.keys) sc.push(o.keys[t]);
        }
        if (s.chapter === "warm" && s.format === "pair" && ans[s.id]) {
          const o = s.options.find((x) => x.id === ans[s.id]);
          if (o && o.keys && t in o.keys) pr.push(o.keys[t]);
        }
      }
      const core = mean(st.concat(pi));
      const scen = mean(sc);
      let agree = "none";
      if (core != null && scen != null) agree = Math.abs(core - scen) <= 1 ? "same" : "different";
      out[t] = { core: core == null ? null : r1(core), n: st.length + pi.length, statements: mean(st), pictures: mean(pi),
        scenario: scen == null ? null : r1(scen), scenarioN: sc.length, pairs: mean(pr), agree, band: band(core), evidence: ev };
    }
    return out;
  }

  function styleOf(t) {
    const E = t.E.core ?? 1.5, O = t.O.core ?? 1.5, Cc = t.C.core ?? 1.5;
    const change = (O + (3 - Cc)) / 2;
    const out = E >= 1.5, chg = change >= 1.5;
    const pick = (o, c) => o ? (c ? "explorer" : "organizer") : (c ? "inventor" : "planner");
    const key = pick(out, chg);
    // Near a line of the map (within 0.3): name the neighbour on the closer line, so a 1.6 is not sold as "outgoing" (James's dad's result, 2026-12-05).
    const dE = Math.abs(E - 1.5), dC = Math.abs(change - 1.5);
    const near = dE < 0.3 || dC < 0.3;
    const neighbor = near ? STYLES[dE <= dC ? pick(!out, chg) : pick(out, !chg)].name : null;
    const label = near ? STYLES[key].name + " (close to " + neighbor + ")" : STYLES[key].name;
    return { key, outgoing: r1(E), change: r1(change), near, neighbor, label, ...STYLES[key] };
  }

  function valueScores(ans) {
    const sc = Object.fromEntries(Object.keys(C.values).map((k) => [k, 0]));
    let rounds = 0;
    for (const s of C.screens.filter((x) => x.format === "bestworst")) {
      const a = ans[s.id];
      if (!a || !a.best || !a.worst) continue;
      rounds++; sc[a.best] += 1; sc[a.worst] -= 1;
    }
    const order = Object.keys(sc).sort((a, b) => sc[b] - sc[a]);
    return { scores: sc, rounds, top: order.slice(0, 3), bottom: order[order.length - 1] };
  }

  function decision(ans) {
    const tags = {};
    const pick = (id) => { const s = byId[id]; const o = s && s.options.find((x) => x.id === ans[id]); return o ? o : null; };
    for (const id of ["K1", "K2", "K4"]) { const o = pick(id); if (o) tags[o.tag] = (tags[o.tag] || 0) + 1; }
    const k3 = pick("K3"); if (k3 && k3.tag === "test") tags.test = (tags.test || 0) + 1;
    const order = Object.keys(tags).sort((a, b) => tags[b] - tags[a]);
    const k7 = (ans.K7 || []).map((x) => byId.K7.options.find((o) => o.id === x)).filter(Boolean);
    return { tags, main: order[0] || null, second: order[1] || null, first: pick("K1"), hard: pick("K2"), payoff: k3, facts: pick("K4"), stop: pick("K5"), opinion: pick("K6"), matters: k7 };
  }

  function aiStyle(ans) {
    const v = (id) => (typeof ans[id] === "number" ? itemScore(byId[id], ans[id]) : null);
    const nfc = mean(["AI2", "AI9", "AI15"].map(v).filter((x) => x != null));
    const nfcl = mean(["AI4", "AI7", "AI10"].map(v).filter((x) => x != null));
    const reply = (id) => { const s = byId[id]; const r = s.replies.find((x) => x.id === ans[id]); return r ? r.tag : null; };
    const choice = (id) => { const s = byId[id]; const o = s.options.find((x) => x.id === ans[id]); return o ? o.tag : null; };
    return { nfc: nfc == null ? null : r1(nfc), nfcl: nfcl == null ? null : r1(nfcl), detail: reply("AI1"), pick: reply("AI3"), feedback: reply("AI6"), compare: reply("AI8"),
      updates: choice("AI11"), learn: choice("AI12"), tone: choice("AI13"), unclear: choice("AI14"), saysShort: typeof ans.AI5 === "number" ? ans.AI5 >= 2 : null };
  }

  function quality(ans, meta = {}) {
    const notes = [];
    if (typeof ans.Q01 === "number" && ans.Q01 >= 2) notes.push("The reading check was answered as true, so some answers may have been tapped quickly.");
    const firsts = C.screens.filter((s) => s.chapter === "everyday" && !s.check && typeof ans[s.id] === "number").map((s) => ans[s.id] >= 2);
    if (firsts.length >= 20 && (firsts.every(Boolean) || firsts.every((x) => !x))) notes.push("Every everyday answer was on the same side, even for lines written in reverse, so the trait scores may not mean much.");
    if (meta.seconds && meta.screens && meta.seconds / meta.screens < 2.5) notes.push("The test was finished very fast, about " + Math.round(meta.seconds / meta.screens) + " seconds a screen.");
    return notes;
  }

  function profile(ans, meta = {}) {
    const traits = traitScores(ans);
    const style = styleOf(traits);
    const q = quality(ans, meta);
    if (Math.abs(style.outgoing - 1.5) < 0.3 || Math.abs(style.change - 1.5) < 0.3) q.push("Your scores sit close to the middle of the style map, so a neighboring style may fit you as well.");
    return { traits, style, values: valueScores(ans), decision: decision(ans), ai: aiStyle(ans), quality: q };
  }

  // ---------- text library (second person, plain words) ----------
  const STYLES = {
    explorer: { name: "Energetic Explorer", line: "outgoing and drawn to change: you start things and go after what is new", opposite: "planner" },
    organizer: { name: "Driven Organizer", line: "outgoing and drawn to structure: you lead with a plan and see it through", opposite: "inventor" },
    planner: { name: "Careful Planner", line: "reserved and drawn to structure: you think ahead and get the details right", opposite: "explorer" },
    inventor: { name: "Quiet Inventor", line: "reserved and drawn to change: you think on your own and find new angles", opposite: "organizer" }
  };
  const WORK_WITH = {
    explorer: "Great energy together. Agree up front who owns the last step.",
    organizer: "Agree on the plan and the dates early, then keep new ideas for the next round.",
    planner: "Send facts in writing first, give them a day, and explain any change of plan. They bring follow-through.",
    inventor: "Send the question ahead, let them think, then ask them first in the meeting."
  };

  const T = {
    E: {
      what: "How much you seek out people, talk and excitement. Its two halves are enthusiasm (enjoying people and good moments) and assertiveness (speaking up and taking the lead) [R3].",
      how: "People high on this trait get a bigger lift from rewards: a good conversation, a win, praise [R9]. The brain's dopamine system, which drives seeking and exploring, plays a part [R10]. This may help explain why time with people gives energy to some and drains others.",
      research: "Of the five traits, it has the strongest link to who becomes a leader (r = .31) [R11]. One study added a catch: outgoing leaders did worse with proactive teams, because they listened less to the team's ideas [R28].",
      high: { helps: ["Starting a meeting, a project or a conversation", "Building trust fast with new people", "Lifting a group's energy under pressure"], costs: ["Quieter people may stop talking, and their silence may not mean yes", "Deciding in the room before others have had time to think", "Calling everyone together when a short message would do"], tryThis: "With a strong team, ask for their ideas before giving yours [R28]." },
      low: { helps: ["Thinking things through before you speak", "Listening closely in one-to-one talks", "Working well alone for long stretches"], costs: ["Good ideas can go unheard in fast meetings", "Others may read quiet as having no opinion", "You may be left out of decisions made in the room"], tryThis: "Ask for the question ahead of a meeting, or send your view in writing first." },
      middle: { helps: ["You can lead a group or work alone, depending on the day"], costs: ["People may not know which side of you to expect"], tryThis: "Tell people which mode you're in: \"I'm in listening mode today.\"" }
    },
    O: {
      what: "Curiosity about ideas, beauty and new ways of doing things. Its two halves are openness (art, feelings, beauty) and intellect (ideas and reasoning) [R12].",
      how: "Openness shares the dopamine \"explore\" system with extraversion [R10]. The intellect half is linked to working memory, the mental space for holding and juggling ideas [R12]. Open people notice more options and tire of repetition sooner.",
      research: "The openness half predicts creative achievement in the arts, and the intellect half predicts it in the sciences [R13]. Openness has a link to leadership (r = .24) [R11], and of the five traits it overlaps most with what people value [R23].",
      high: { helps: ["Spotting better ways and learning fast", "Giving new ideas a fair hearing", "Connecting ideas from different fields"], costs: ["People who like routine can feel rushed by constant change", "Too many open threads at once", "A new idea can pull focus from finishing the current one"], tryThis: "When you add a new idea, name one thing to stop or postpone." },
      low: { helps: ["Sticking with what works and making it better", "Keeping things steady when others chase every new idea", "Finishing what's in front of you"], costs: ["You may pass on a better way because it's unfamiliar", "Others may read caution as being closed", "Change pushed on you can feel like a loss"], tryThis: "Give one new idea a small trial with an end date before you decide." },
      middle: { helps: ["You can try new things without dropping what works"], costs: ["You may wait for proof before trying something new"], tryThis: "Ask for one example of the new way working, then decide." }
    },
    A: {
      what: "How much you care about getting along: kindness, trust and cooperation. Its two halves are compassion (feeling for others) and politeness (respect and not pushing) [R3].",
      how: "Agreeable people feel more empathy and help more, across many kinds of situations [R14].",
      research: "People with kinder partners tend to be more satisfied in their relationships [R27]. This trait has the weakest link to leadership (r = .08) [R11], so kindness has little link to who ends up leading.",
      high: { helps: ["Disagreements stay about the work", "People trust you quickly", "Others feel safe raising problems with you"], costs: ["You may hold back a hard truth to keep the peace", "People may take your politeness as agreement", "You may say yes to more than you can do"], tryThis: "Say the hard part kindly and early: \"I see one problem, and I want us to fix it.\"" },
      low: { helps: ["You say what you think", "You hold firm in a tough negotiation", "You question plans others accept"], costs: ["Directness can land as harsh", "People may stop bringing you ideas", "Small disagreements can grow if you don't explain your reasons"], tryThis: "Say back what you heard before saying what you think." },
      middle: { helps: ["You can be kind and still push back"], costs: ["People may not know whether you agree or are just being polite"], tryThis: "Say which one it is: \"I agree\" or \"I hear you, and I see it differently.\"" }
    },
    S: {
      what: "How calm you stay and how fast you settle after something goes wrong. Its opposite, often called neuroticism, has two halves: getting upset quickly and worrying or feeling low [R3].",
      how: "People low on this trait react to threats, frustration and loss with stronger negative feelings, and the feeling lasts longer [R15]. People high on it bounce back faster.",
      research: "Calm partners tend to have more satisfied partners [R27]. Stability links to leadership (r = .24) [R11], and on average it rises with age [R5].",
      high: { helps: ["Steady when plans break", "Others calm down around you"], costs: ["People who worry more may think you're not taking a problem seriously", "You may underrate a risk that others feel strongly"], tryThis: "Name the risk out loud: \"I'm calm about this, and I take it seriously.\"" },
      low: { helps: ["You spot risks early", "You care a lot about getting things right"], costs: ["Worry can take energy from the task itself", "A small mistake can stay with you for days"], tryThis: "When worry starts, write down the one next step and do just that." },
      middle: { helps: ["You notice risks without getting stuck on them"], costs: ["Stress can build quietly in a busy week"], tryThis: "Plan one break into a heavy week before it starts." }
    },
    C: {
      what: "How organized, careful and reliable you are. Its two halves are industriousness (working hard and finishing) and orderliness (keeping things planned and tidy) [R3].",
      how: "It shows up as self-control in daily life: deciding what comes first, starting early on something due, doing what you promised without a reminder.",
      research: "This is the trait that predicted job performance in every type of job studied [R16]. It also predicts health habits [R17] and school grades about as well as intelligence does [R18]. On average it rises through adulthood [R5].",
      high: { helps: ["People can count on you", "Big jobs get done on time", "You plan before you start"], costs: ["Last-minute changes can frustrate you", "You may hold on to a plan after it stops working", "You may end up carrying the details for everyone"], tryThis: "Agree in advance what would make you change the plan." },
      low: { helps: ["Flexible when plans change", "Not stuck on process"], costs: ["Loose ends and slipping deadlines", "Others may end up carrying the details"], tryThis: "Write the next step down before you stop, and hand the last 20% of a big job to someone who enjoys details." },
      middle: { helps: ["You can plan when it counts and stay flexible when it doesn't"], costs: ["Things can slip in the weeks you don't plan"], tryThis: "Each week, pick the one or two jobs that need a plan, and plan only those." }
    }
  };

  const VALUE_TEXT = {
    selfDirection: { give: "Agree the goal, then let you choose the route.", group: "change" },
    stimulation: { give: "A mix of tasks and room for new ideas.", group: "change" },
    hedonism: { give: "Time to enjoy the work and the people around it.", group: "change" },
    achievement: { give: "Clear goals, and specific credit when you reach them.", group: "self" },
    power: { give: "A real say in decisions and a chance to lead.", group: "self" },
    security: { give: "Notice before changes, and a clear plan B.", group: "keep" },
    conformity: { give: "Clear rules and expectations up front.", group: "keep" },
    tradition: { give: "Respect for how things have been done, and the reason when something changes.", group: "keep" },
    benevolence: { give: "Work that helps people you care about, and time for them.", group: "others" },
    universalism: { give: "Fairness, and work that does some good beyond the group.", group: "others" }
  };
  const VALUE_GROUP = {
    change: "Your top values sit on the \"openness to change\" side of the values circle, across from security and following rules [R21]. Strict routines may drain you.",
    self: "Your top values sit on the \"achievement\" side of the values circle, across from putting others first [R21]. Clear goals and credit may give you energy.",
    keep: "Your top values sit on the \"keeping things steady\" side of the values circle, across from novelty and change [R21]. Sudden changes may drain you, so it can help to ask for notice.",
    others: "Your top values sit on the \"caring for others\" side of the values circle, across from status and power [R21]. Work that helps people may give you energy."
  };

  const DECIDE_TEXT = {
    rational: "gathering facts and comparing options",
    intuitive: "trusting your gut and your experience",
    dependent: "talking it through with people you trust",
    test: "trying a small step first and learning from it",
    avoidant: "putting hard calls off until you have to make them"
  };

  // ---------- summary page (Example A, chosen by James 2026-12-05) ----------
  // Per trait and side: what you're like (you), why (why), a short strength (shine),
  // a short watch-out (watch) and the headline of the flip side (flip).
  const SUM = {
    E: {
      high: { good: "Getting people moving.", you: "You get energy from people.", why: "A good talk, a win or praise gives you a real lift, so company recharges you.", shine: "getting people moving", watch: "talking over quieter people", flip: "You can fill the room." },
      low: { good: "Thinking before you speak.", you: "You recharge on your own.", why: "Company and noise give you only a small lift, so quiet time is where you refill.", shine: "thinking before you speak", watch: "keeping good ideas to yourself", flip: "Your ideas can go unheard." },
      middle: { good: "Fitting the room.", you: "You can go either way with people.", why: "Company gives you some lift, but not a big one, so you can lead a group or work alone.", shine: "leading a group or working alone as needed", watch: "leaving people unsure which side of you to expect", flip: "People may not know which you to expect." }
    },
    O: {
      high: { good: "Finding better ways.", you: "You're curious.", why: "You notice lots of options and get bored with repetition quickly.", shine: "spotting better ways", watch: "starting new things before finishing old ones", flip: "New ideas can pull you off course." },
      low: { good: "Sticking with what works.", you: "You stick with what works.", why: "You trust what has worked before, so a new way has to prove itself first.", shine: "sticking with what works", watch: "passing on a better way because it's new", flip: "You may pass on a better way." },
      middle: { good: "Trying new things with care.", you: "You're open, once you see a reason.", why: "You like a new idea when someone can show you why it's better.", shine: "trying new things without dropping what works", watch: "waiting too long for proof", flip: "You may wait too long for proof." }
    },
    A: {
      high: { good: "Hearing the other side.", you: "You make room for others.", why: "You feel for people quickly, and that pulls you toward helping and keeping the peace.", shine: "listening before you push", watch: "keeping a hard truth to yourself to keep the peace", flip: "Kindness can hide a hard truth." },
      low: { good: "Saying what you think.", you: "You say what you think.", why: "Getting it right matters more to you than keeping everyone comfortable.", shine: "saying what you think", watch: "coming across as harsh", flip: "Directness can land as harsh." },
      middle: { good: "Being kind and firm.", you: "You're kind but firm.", why: "You care about getting along, but not at any price.", shine: "being kind and still pushing back", watch: "leaving people unsure where you stand", flip: "People may not know where you stand." }
    },
    S: {
      high: { good: "Staying steady under pressure.", you: "You stay calm.", why: "Some people feel a setback hard and for a long time. You feel it less and settle faster, so you can think while others worry.", shine: "staying calm when plans break", watch: "missing a risk that worries others", flip: "Calm can look like you don't care." },
      low: { good: "Spotting risks early.", you: "You feel things strongly.", why: "Setbacks hit you hard and stay with you, which also keeps you alert to what could go wrong.", shine: "spotting risks early", watch: "letting worry eat your energy", flip: "Worry can eat your energy." },
      middle: { good: "Keeping stress in check.", you: "You handle stress fairly well.", why: "Stress reaches you, but it rarely takes over.", shine: "noticing risks without getting stuck on them", watch: "letting stress build quietly in a busy week", flip: "Stress can build quietly." }
    },
    C: {
      high: { good: "Getting things done.", you: "You plan and follow through.", why: "You decide what comes first and do what you promised without a reminder.", shine: "planning and finishing", watch: "holding on to a plan after it stops working", flip: "Your plan can outlive its use." },
      low: { good: "Rolling with change.", you: "You stay flexible.", why: "You'd rather respond to what comes than lock in a plan.", shine: "staying flexible when plans change", watch: "letting loose ends pile up", flip: "Loose ends can pile up." },
      middle: { good: "Planning when it counts.", you: "You plan when it counts.", why: "You plan when the stakes are high and go with the flow when they aren't.", shine: "planning when it counts", watch: "letting things slip in busy weeks", flip: "Things can slip in busy weeks." }
    }
  };
  const VALUE_SUM = {
    selfDirection: { best: "room to choose your own route", ask: "Agree on the goal, then pick the route yourself." },
    stimulation: { best: "variety and new ideas", ask: "Ask for a mix of tasks and room to try new ideas." },
    hedonism: { best: "time to enjoy the work and the people", ask: "Make time to enjoy the work and the people around it." },
    achievement: { best: "a clear goal and credit when it lands", ask: "Ask for clear goals and specific credit when you reach them." },
    power: { best: "a real say in decisions", ask: "Ask for a real say in decisions." },
    security: { best: "notice before things change", ask: "Ask for notice before changes, and a clear plan B." },
    conformity: { best: "clear rules up front", ask: "Ask for clear rules and expectations up front." },
    tradition: { best: "respect for how things are done", ask: "Ask for the reason when something that has always worked changes." },
    benevolence: { best: "work that helps people you care about", ask: "Look for work that helps people you care about, and protect time for them." },
    universalism: { best: "fair treatment and work that does some good", ask: "Look for fair rules and work that does some good beyond the group." }
  };
  // How each everyday scene reads after "When ..." (past tense), for the proof lines.
  const WHEN = {
    D1: "your group was about to meet with no plan", D2: "a fallen tree blocked your usual way", D3: "you and a friend disagreed about how to set up an event",
    D4: "a promise came due sooner than you thought", D5: "a friend showed you a new way to do a weekly task", D6: "you spotted a mistake halfway through putting a shelf together",
    D7: "a friend called, upset, on a busy day", D8: "you pictured a free Saturday with no plans"
  };
  const noRef = (s) => String(s).replace(/\s*\[R\d+\](,\s*\[R\d+\])*/g, "");
  const youForm = (s) => s.replace(/\bI do\b/g, "you do").replace(/\bmy\b/g, "your").replace(/\bme\b/g, "you");
  const joinAnd = (a) => (a.length <= 1 ? a.join("") : a.length === 2 ? a.join(" and ") : a.slice(0, -1).join(", ") + ", and " + a[a.length - 1]);

  // The person's own answer that backs up a strength: a scene choice first, then a strong statement answer.
  function proofFor(k, sd, p, ans) {
    if (sd === "middle") return null;
    const scenes = C.screens.filter((x) => x.format === "scenario" && ans[x.id] && WHEN[x.id]).map((s) => ({ s, o: s.options.find((x) => x.id === ans[s.id]) }))
      .filter(({ o }) => o && o.keys && k in o.keys && (sd === "high" ? o.keys[k] >= 2 : o.keys[k] <= 1))
      .sort((a, b) => (sd === "high" ? b.o.keys[k] - a.o.keys[k] : a.o.keys[k] - b.o.keys[k]));
    if (scenes.length) { const { s, o } = scenes[0]; return "When " + WHEN[s.id] + ", you chose to " + o.story.replace("until you understand", "until you understood") + "."; }
    const ev = p.traits[k].evidence.filter((e) => e.format === "statement" && (e.raw === 3 || e.raw === 0) && (sd === "high" ? itemScore(byId[e.id], e.raw) >= 2 : itemScore(byId[e.id], e.raw) <= 1));
    if (!ev.length) return null;
    const s = byId[ev[0].id];
    return "You answered \"" + twoTapLabel(s, ev[0].raw) + "\" to \"" + s.text.replace(/\.$/, "") + ".\"";
  }

  function summary(p, ans, name) {
    const t = p.traits;
    const keys = TRAITS.filter((k) => t[k].core != null);
    if (keys.length < 3) return null;
    const pron = keys.slice().sort((a, b) => Math.abs(t[b].core - 1.5) - Math.abs(t[a].core - 1.5)).slice(0, 3);
    const sd = (k) => side(t[k].band);
    const S3 = pron.map((k) => ({ k, s: sd(k), x: SUM[k][sd(k)], lib: T[k][sd(k)] }));
    const st = p.style;
    const article = /^[AEIOU]/.test(st.name) ? "an " : "a ";
    const lead = cap(st.line.split(": ").pop()) + "." + (st.near ? " Your answers also sit close to a second style, the " + st.neighbor + ", so read both and keep the one that sounds like you." : "");
    const warn = p.quality.filter((q) => !/neighboring style/.test(q));
    const v = p.values;
    const rows = [
      { label: "Where you shine", text: cap(joinAnd(S3.map((a) => a.x.shine))) + "." },
      { label: "What to watch", text: cap(joinAnd(S3.slice(0, 2).map((a) => a.x.watch))) + "." }
    ];
    if (v.rounds >= 3) rows.push({ label: "What gets your best work", text: cap(joinAnd(v.top.map((k) => VALUE_SUM[k].best))) + "." });

    // You and other people: the closest style first, your own style, then your opposite.
    const own = st.key, opp = st.opposite;
    const nearKey = st.near ? Object.keys(STYLES).find((k) => STYLES[k].name === st.neighbor) : null;
    const order = [nearKey, ...Object.keys(STYLES).filter((k) => k !== own && k !== opp && k !== nearKey), own, opp].filter((k, i, a) => k && a.indexOf(k) === i);
    const pairs = order.map((k) => ({ b: k === own ? "Another " + STYLES[k].name : STYLES[k].name + (k === nearKey ? " (close to you)" : k === opp ? " (your opposite)" : ""), t: WORK_WITH[k] }));

    const parts = [
      { id: "why", title: "Why you're like this", teaser: "Where these habits come from", blocks: [
        { type: "p", text: "Personality is part nature and part life. A review of family and twin studies with more than 100,000 people found that about 40% of the differences between people come from genes and 60% from life and surroundings. Traits also keep moving: most people grow calmer and more organized between 20 and 40." },
        { type: "p", text: "Three things stand out in your answers:" },
        { type: "points", items: S3.map((a) => ({ b: a.x.you, t: a.x.why })) },
        { type: "note", text: "Sources: Vukasović and Bratko, 2015; Roberts and others, 2006. The full list is under \"See every detail\"." }
      ] },
      { id: "good", title: "What you're good at", teaser: "Three strengths, with proof from your own answers", blocks: [
        { type: "points", items: S3.map((a) => {
          const proof = proofFor(a.k, a.s, p, ans);
          const mixed = t[a.k].agree === "different" ? "Your choices in the everyday scenes pointed a different way, so check this one with someone who knows you." : "";
          return { b: a.x.good, t: [proof || noRef(a.lib.helps[0]) + ".", mixed].filter(Boolean).join(" ") };
        }) }
      ] },
      { id: "harder", title: "What's harder for you", teaser: "Your strengths, pushed too far, with one fix each", blocks: [
        { type: "points", items: S3.map((a) => ({ b: a.x.flip, t: noRef(a.lib.costs[0]) + ".", fix: noRef(a.lib.tryThis) })) }
      ] },
      { id: "people", title: "You and other people", teaser: "What to expect with each of the four styles", blocks: [
        { type: "pairs", items: pairs },
        { type: "note", text: "Style models say opposite styles clash the most and also cover each other's gaps. No study has tested that, so use this to start a conversation, not to judge someone." }
      ] },
      { id: "drives", title: "What drives you", teaser: "What gives you energy, and what to ask for", blocks: v.rounds >= 3 ? [
        { type: "pairs", items: v.top.map((k) => ({ b: youForm(C.values[k].label), t: VALUE_SUM[k].ask })) },
        { type: "p", text: cap(lc(youForm(C.values[v.bottom].label))) + " came last for you." }
      ] : [{ type: "p", text: "Not enough value rounds were answered to rank what drives you." }] }
    ];
    return {
      greeting: "Hey" + (name ? " " + name : "") + ", thank you for taking the test. Here's what your answers say about you.",
      headline: "You're " + article + st.name,
      lead,
      warn: warn.length ? warn.join(" ") + " Read these results with extra care, or take the test again when you have 20 quiet minutes." : null,
      rows, parts,
      firstRead: "Know Me is a new test, so treat this as a first read: keep what fits, and question what doesn't with people who know you."
    };
  }

  // ---------- manual ----------
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const twoTapLabel = (s, v) => { const set = C.twoTap[s.format]; const all = set.second.yes.concat(set.second.no); const o = all.find((x) => x.value === v); return o ? o.label : ""; };

  function evidenceLines(t, ans) {
    const strong = t.evidence.filter((e) => e.raw === 3 || e.raw === 0).slice(0, 3);
    const use = strong.length ? strong : t.evidence.slice(0, 2);
    return use.map((e) => {
      const s = byId[e.id];
      const said = twoTapLabel(s, e.raw);
      return s.format === "statement" ? "\"" + s.text + "\" " + said + " (" + e.id + ")" : s.scene + " " + (C.version==="3.0-pilot.6" ? s.text : "Would you do this?") + " " + said + " (" + e.id + ")";
    });
  }

  function manual(ans, meta = {}) {
    const name = (meta.name || "").trim();
    const p = profile(ans, meta);
    const t = p.traits;
    const ranked = TRAITS.filter((k) => t[k].core != null).sort((a, b) => t[b].core - t[a].core);
    if (ranked.length < 3) return { title: (name ? name + "'s" : "Your") + " Know Me results", version: C.version, profile: p, welcome: null, sections: [
      { id: "snapshot", title: "Not enough answers yet", blocks: [{ type: "p", text: "Your results need more answers to the \"Think about the last month\" questions. Go back and answer a few you skipped, then come back here." }] }] };
    const top = ranked[0], second = ranked[1], low = ranked[ranked.length - 1];
    const tn = (k) => C.traits[k].name.toLowerCase();
    const sections = [];

    // 1. Snapshot
    const strengths = [top, second].map((k) => ({ k, s: T[k][side(t[k].band)].helps[0] }));
    const watch = [T[low][side(t[low].band)].costs[0], T[top][side(t[top].band)].costs[0]];
    const warn = p.quality.filter((q) => !/neighboring style/.test(q));
    const styleSay = p.style.near
      ? "Your answers sit between two styles: the " + p.style.name + " and the " + p.style.neighbor + ". Read both in section 7, \"Your style with other people\", and keep the one that sounds like you."
      : "Your answers point to the " + p.style.name + ": " + p.style.line + ".";
    sections.push({ id: "snapshot", title: "What your answers show", blocks: [
      ...(warn.length ? [{ type: "callout", label: "Before you read", text: warn.join(" ") + " Read these results with extra care, or take the test again when you have 20 quiet minutes." }] : []),
      { type: "lead", text: styleSay },
      { type: "p", text: "Your strongest trait is " + tn(top) + " (" + t[top].core + " of 3), followed by " + tn(second) + " (" + t[second].core + "). The one you lean on least is " + tn(low) + " (" + t[low].core + "). Check both ends with people who know you: they often spot what we miss." },
      { type: "table", head: ["Strength", "What it looks like"], rows: strengths.map((x) => [C.traits[x.k].name, x.s]) },
      { type: "table", head: ["Watch-out", "What it looks like"], rows: [[C.traits[low].name, watch[0]], [C.traits[top].name, watch[1]]] },
      { type: "note", text: "How to read the numbers: each trait score is your average on a 0 to 3 scale. Know Me is a pilot with no comparison group yet, so a score cannot say what share of people are like you. Codes like E01 point back to the question you answered." }
    ] });

    // 2. How personality works
    sections.push({ id: "how", title: "The science in two minutes", blocks: [
      { type: "p", text: "Psychologists describe personality with five broad traits. The same five show up in many languages and cultures [R1]. No end of a trait is good or bad." },
      { type: "bullets", items: [
        "Personality is part nature and part life: about 40% of the differences between people come from genes and 60% from life and surroundings [R65].",
        "A trait is an average. Your behavior swings from day to day, and the average across many days is stable [R4].",
        "Each trait has two halves, so two people with the same score can differ in which half drives it [R3].",
        "Traits predict real life a little at a time: in a large repeat study, 87% of 78 links held up [R7].",
        "Traits change. On average people become more organized and calmer from about age 20 to 40 [R5], and people who set a goal to change a trait tended to move that way [R6].",
        "Know Me uses traits rather than types, because many people get a different type when they retake the Myers-Briggs [R63]."
      ] }
    ] });

    // 3. Five traits
    const traitBlocks = [{ type: "bars", items: ranked.map((k) => ({ label: C.traits[k].name, value: t[k].core })) }];
    for (const k of ["E", "O", "A", "S", "C"]) {
      const x = t[k]; if (x.core == null) continue;
      const lib = T[k], lv = lib[side(x.band)];
      const ev = evidenceLines(x, ans);
      let check = "";
      if (x.agree === "same") check = "Your choices in the everyday scenes point the same way.";
      else if (x.agree === "different") check = "Your choices in the everyday scenes point a different way, so read this trait as mixed.";
      traitBlocks.push(
        { type: "h3", text: C.traits[k].name + ": " + x.core + ", " + x.band.label },
        { type: "p", label: "What it is.", text: lib.what },
        { type: "p", label: "How it works.", text: lib.how },
        { type: "p", label: "What research links it to.", text: lib.research },
        { type: "p", label: "In your answers.", text: ev.join(". ") + "." + (check ? " " + check : "") },
        { type: "table", head: ["Where it helps", "Where it can cost"], rows: zip(lv.helps, lv.costs) },
        { type: "callout", label: "Try this", text: lv.tryThis }
      );
    }
    sections.push({ id: "traits", title: "Your five traits, up close", blocks: traitBlocks });

    // 4. Situations
    const rows = C.screens.filter((s) => s.format === "scenario" && ans[s.id]).map((s) => {
      const o = s.options.find((x) => x.id === ans[s.id]);
      return [s.time + ": " + lc(s.prompt.replace(/ What do you do( first)?\?| What sounds best\?| What happens next\?/, "")), cap(o.story) + " (" + s.id + ")"];
    });
    const sitBlocks = [{ type: "p", text: "Traits rarely act alone. Here is what you chose in eight ordinary moments. Each row is worth checking with someone who knows you." },
      { type: "table", head: ["Moment", "What you'd do"], rows }];
    const ord = ans.X1;
    if (Array.isArray(ord) && ord.length >= 2) {
      const it = (id) => byId.X1.items.find((x) => x.id === id).label.toLowerCase();
      sitBlocks.push({ type: "p", text: "Bonus: in your to-do list you started with \"" + it(ord[0]) + "\" and left \"" + it(ord[ord.length - 1]) + "\" for last. It is a talking point only; on-screen tasks agree poorly with trait scores [R56]." });
    }
    sections.push({ id: "situations", title: "You in everyday moments", blocks: sitBlocks });

    // 5. Decide
    const d = p.decision; const dBlocks = [];
    if (d.main) {
      const tie = d.second && d.tags[d.second] === d.tags[d.main];
      const styleLine = tie ? "Your answers mix " + DECIDE_TEXT[d.main] + " with " + DECIDE_TEXT[d.second] + "."
        : "Your answers lean toward " + DECIDE_TEXT[d.main] + (d.second ? ", with a second habit of " + DECIDE_TEXT[d.second] : "") + ".";
      dBlocks.push({ type: "p", text: "Research describes several decision styles, such as rational, intuitive and leaning on others [R19]. " + styleLine });
    }
    const drows = [];
    if (d.first) drows.push(["Last real choice, first step", "\u201c" + d.first.label + "\u201d (K1)"]);
    if (d.hard) drows.push(["A choice that is hard to undo", "\u201c" + d.hard.label + "\u201d (K2)"]);
    if (d.payoff) drows.push(["Cheap test or bigger payoff", "\u201c" + d.payoff.label + "\u201d (K3)"]);
    if (d.facts) drows.push(["Facts and experience disagree", "\u201c" + d.facts.label + "\u201d (K4)"]);
    if (d.opinion) drows.push(["Someone you trust may disagree", "\u201c" + d.opinion.label + "\u201d (K6)"]);
    if (d.matters.length) drows.push(["What matters most", d.matters.map((o, i) => (i ? lc(o.label) : o.label)).join(" and ") + " (K7)"]);
    if (d.stop) {
      const st = { satisfice: "Once you have what you need. Researchers call this satisficing; it is linked to less regret [R20]",
        maximize: "Only when you are sure nothing is better. Researchers call this maximizing; it can find better options and is linked to more regret [R20]",
        middle: "After checking a few more, between hunting for the best and stopping at good enough [R20]",
        budget: "When you reach the time or effort you planned, a practical way to avoid endless searching [R20]" }[d.stop.tag];
      drows.splice(drows.length - (d.matters.length ? 1 : 0), 0, ["When you stop looking", st + " (K5)"]);
    }
    dBlocks.push({ type: "table", head: ["Situation", "What you do"], rows: drows });
    const bring = ["Lead with your recommendation in one sentence."];
    if (d.matters.length) bring.push("Show " + d.matters.map((o) => lc(o.label)).join(" and ") + " for each option, side by side.");
    if (d.opinion && d.opinion.tag === "challenge") bring.push("Point out the weak spot in the thinking; you asked for that.");
    if (d.payoff && d.payoff.tag === "payoff") bring.push("Show the upside and the worst case you would have to live with.");
    else if ((d.payoff && d.payoff.tag === "test") || (d.facts && d.facts.tag === "test")) bring.push("Propose the smallest test that would settle it.");
    dBlocks.splice(1, 0, { type: "bullets", label: "How to bring you a decision", items: bring });
    sections.push({ id: "decide", title: "How you make decisions", blocks: dBlocks });

    // 6. Drives
    const vv = p.values; const vb = [];
    if (vv.rounds >= 3) {
      vb.push({ type: "kpi", items: vv.top.map((k) => ({ value: C.values[k].label, note: (vv.scores[k] > 0 ? "+" : "") + vv.scores[k] + " across five rounds" })) });
      vb.push({ type: "p", text: "People everywhere weigh the same ten basic values against each other [R21]. Across your five rounds, these came out on top." });
      vb.push({ type: "table", head: ["What drives you", "What to give you"], rows: vv.top.map((k) => [C.values[k].label, VALUE_TEXT[k].give]) });
      vb.push({ type: "p", text: VALUE_GROUP[VALUE_TEXT[vv.top[0]].group] + " Your lowest was \"" + lc(C.values[vv.bottom].label) + "\"." });
      vb.push({ type: "p", text: "Research on motivation names three needs that feed good work: choice in how you work, getting better at something and feeling part of a group [R22]. Traits and values are related but different; openness overlaps with values the most [R23]." });
    } else vb.push({ type: "p", text: "Not enough value rounds were answered to rank your values." });
    sections.push({ id: "drives", title: "What drives you", blocks: vb });

    // 7. Others
    const opp = STYLES[p.style.opposite];
    sections.push({ id: "others", title: "Your style with other people", blocks: [
      { type: "map", style: p.style.key, outgoing: p.style.outgoing, change: p.style.change },
      { type: "p", text: "Style models such as Insights Discovery say people clash most with their opposite style, who can also cover their gaps [R37]. Research has not tested that, and fit research shows that how each person behaves counts for more than how alike two people are [R26], [R27]. Use the map to start a conversation." },
      { type: "table", head: ["Style", "How to work with them"], rows: Object.keys(STYLES).map((k) => [STYLES[k].name + (k === p.style.key ? " (your style)" : k === p.style.opposite ? " (your opposite)" : ""), WORK_WITH[k]]) },
      { type: "p", text: "Your opposite is the " + opp.name + ". Friends and colleagues often see your outward habits more clearly than you do [R24], so ask two of them whether this map fits." },
      { type: "table", head: ["When the other person", "What you can do"], rows: [
        ["Wants time to think before speaking", "Send the question ahead and pause before giving your view."],
        ["Wants the reasoning first", "Put the choice at the top, then the facts they want to check."],
        ["Likes to plan ahead", "Fix the time and place now and leave the rest open."],
        ["Prefers private thanks", "Ask before praising them in front of others."]
      ] }
    ] });

    // 8. Scripts
    sections.push({ id: "scripts", title: "Words that work for you", blocks: [
      { type: "p", text: "Ready-to-say lines built on your answers. Change the words so they sound like you." },
      { type: "table", head: ["Moment", "What you can say"], rows: scripts(p) }
    ] });

    // 9. AI
    sections.push({ id: "ai", title: "Your AI instructions", blocks: [
      { type: "p", text: "Paste this block into your AI's settings once. The next section shows where, for Claude, ChatGPT, Gemini and Copilot." },
      { type: "ai", lines: aiLines(p) },
      { type: "p", text: aiNote(p) },
      { type: "table", head: ["Task", "Prompt"], rows: [
        ["Compare two choices", "\"I'll paste two options. Give me your recommendation first, compare cost, quality and downside side by side, and tell me what fact would change your answer.\""],
        ["Feedback on a draft", "\"Read this as the person who must act on it. Quote the first line that gets unclear, give me a better line and tell me why it works.\""],
        ["Meeting update", "\"Lead with what we decided. Then a short table of next steps, owners and dates. Ask me before filling in a missing owner or date.\""]
      ] }
    ] });

    // 9b. Use your results with an AI (James, 2026-12-05: explain how to fill in the forms and pass this to Claude)
    sections.push({ id: "useai", title: "Use your results with Claude and other AIs", blocks: [
      { type: "p", text: "Your results work best when the AI you use knows them. Here is how to hand them over, from quickest to most complete." },
      { type: "steps", items: [
        ["Save your AI instructions once", "Copy the box in \"Your AI instructions\" above and paste it where your AI keeps standing instructions (see the table below). From then on it applies to every new chat."],
        ["Add a line about your life now", "Under the box, add one or two lines the test can't know: what you do, and what you're working on these weeks."],
        ["Give it everything for a big project", "Save your results as a PDF (the button on your results page), or use your Word copy if you have one, and add it to a Claude Project or a ChatGPT project as a file. The AI can then read all of your results, not just the box. The file holds all of your results, so add it only to an AI account you trust. For everyday use, the box alone is enough."],
        ["Start with a check", "In a new chat, paste: \"Here are my Know Me results. Tell me in three lines how you'll adapt to me, and one thing you think they got wrong.\" Correct anything that misses."],
        ["Keep it current", "When a reply misses, change the one line that caused it. Take the test again every six months."]
      ] },
      { type: "prompts", label: "Good first questions to ask", items: [
        "Here are my Know Me results. In three lines, tell me how you'll adapt to me, and one thing you think they got wrong.",
        "I have a hard conversation coming up with [name]. Use my results to help me plan what to say and what to avoid.",
        "Here's a decision I'm weighing: [describe it]. Bring it to me the way my results say works for me.",
        "Pick one thing from \"What's harder for you\" in my results and give me a two-week plan to work on it.",
        "I'm a " + p.style.name + ". I work with someone who seems to be a [style]. How should I adjust, and what should I ask of them?",
        "Review this draft the way my results say I like feedback: [paste it]."
      ] },
      { type: "table", head: ["AI", "Where to paste your instructions"], rows: [
        ["Claude", "Click your initials (bottom left) > Settings > Instructions for Claude. For a single project: open the project and edit its instructions."],
        ["ChatGPT", "Settings > Personalization > Custom instructions. On a phone: Settings > Customize ChatGPT."],
        ["Gemini", "Settings & help > Personal Intelligence > Instructions for Gemini > Add."],
        ["Microsoft Copilot", "Settings > Personalization > Custom instructions."]
      ] },
      { type: "note", text: "Menu names change from time to time. If you can't find these, open the AI's settings and look for \"Instructions\" or \"Personalization\"." }
    ] });

    // 10. Check and update
    sections.push({ id: "check", title: "Make these results yours", blocks: [
      { type: "steps", items: [["Try one idea", "Use one suggestion in a real conversation this week."], ["Ask two people", "Ask two people who know you what fits and what misses [R24], [R25]."], ["Fix the lines", "Rewrite any line that misses in your own words, and share it with your AI tools."], ["Retake the test", "Every six months. Traits shift, and people can change them on purpose [R5], [R6]."]] }
    ] });

    // The question-by-question answer list was removed (James, 2026-12-05 evening): results show styles and personality only.

    // 11. Accuracy
    const acc = [["Your own answers", "About 60 screens about your recent weeks. A busy month can tilt the results [R4]."],
      ["Five scored answers per trait", "Enough for a first read. Longer published tests use 12 to 48 questions per trait."],
      ["A pilot test", "This version has not yet been tested in a study. Scores are a first read until there are norms."],
      ["Research is about averages", "The studies describe thousands of people. Any one person can differ."],
      ["Four styles", "A rough map. Most people sit between styles [R29]."],
      ["Sharing", "Share your results only with people you choose. Under 18: share it with a parent's OK."]];
    p.quality.forEach((q) => acc.push(["Answer check", q]));
    sections.push({ id: "accuracy", title: "How accurate this is", blocks: [{ type: "table", head: ["Limit", "What it means"], rows: acc }] });

    // 12. Science index (only the studies cited above)
    const cited = new Set();
    JSON.stringify(sections).replace(/\[(R\d+)\]/g, (_, r) => cited.add(r));
    const list = [...cited].sort((a, b) => +a.slice(1) - +b.slice(1)).filter((r) => SCI[r]);
    sections.push({ id: "science", title: "The research behind it", blocks: [
      { type: "p", text: "The studies behind your results. The numbers match the full Know Me Science Index." },
      { type: "refs", items: list.map((r) => ({ id: r, finding: SCI[r].finding, cite: SCI[r].cite, url: SCI[r].url })) }
    ] });

    const welcome = {
      greeting: "Hey" + (name ? " " + name : "") + ", thank you for taking the test.",
      intro: "Here are your results. This is what they say about you, and how they read your strengths, your style and what drives you.",
      firstRead: "Know Me is a new test, so treat this as a first read: keep what fits, and question what doesn't with people who know you.",
      style: p.style.label || p.style.name,
      styleLine: p.style.near ? "Between two styles: read both and keep the one that fits" : p.style.line.charAt(0).toUpperCase() + p.style.line.slice(1),
      strengths: [top, second].map((k) => C.traits[k].name),
      values: p.values.rounds >= 3 ? p.values.top.map((k) => C.values[k].label) : []
    };
    return { title: (name ? name + "'s" : "Your") + " Know Me results", subtitle: "The " + (p.style.label || p.style.name), version: C.version, profile: p, welcome, summary: summary(p, ans, name), sections };
  }

  function zip(a, b) { const n = Math.max(a.length, b.length); const r = []; for (let i = 0; i < n; i++) r.push([a[i] || "", b[i] || ""]); return r; }

  function aiHeadline(p) {
    const a = p.ai;
    const first = a.detail === "walkThrough" ? "For a simple question, walk you through the reasoning, then give the answer." : "For a simple question, give you the answer first.";
    const hard = a.pick === "options" ? "For a hard choice, show two or three options side by side and let you pick." : "For a hard choice, give a clear recommendation, with the options side by side.";
    return first + " " + hard;
  }

  function aiLines(p) {
    const a = p.ai, t = p.traits, L = [];
    // One line for depth, so "answer first" and "show your thinking" never pull against each other (Kimi review, 2026-12-05).
    const deep = a.nfc != null && a.nfc >= 2, light = a.nfc != null && a.nfc <= 1;
    if (a.detail === "walkThrough") L.push(light ? "Walk me through how you got there in a few steps, then give me your answer." : "Walk me through how you got there, then give me your answer.");
    else L.push(deep ? "Give me the answer first. For hard questions, follow it with the reasoning and the trade-offs." : light ? "Give me the answer first, then a short reason. Skip the theory unless I ask." : "Give me the answer first, then a short reason. Explain more only when it changes the answer.");
    L.push(a.pick === "options" || (a.nfcl != null && a.nfcl < 1.2) ? "For choices, show me two or three options and let me choose." : "For choices, give me your pick and say why.");
    L.push(a.feedback === "gentle" ? "When you review my work, start with what works, then what to fix." : "When you review my work, tell me straight what's wrong and how to fix it.");
    const fmt = { table: "Use short tables for updates", bullets: "Use a few bullet points for updates", sentences: "Use a few plain sentences for updates", audio: "Write updates so they read well aloud" }[a.updates];
    const learn = { video: "a short demo or video when I'm learning something new", steps: "numbered steps when I'm learning something new", example: "one worked example when I'm learning something new", doing: "let me try it myself, with help nearby, when I'm learning something new" }[a.learn];
    if (fmt || learn) L.push([fmt, learn ? (fmt ? "and " : "Use ") + learn : ""].filter(Boolean).join(" ") + ".");
    if (a.compare) L.push(a.compare === "table" ? "Compare things in a small table." : "Compare things in a few plain sentences.");
    const tone = { direct: "Be direct and stick to the facts.", warm: "Be warm and friendly.", casual: "Keep it casual; a little humor is fine.", formal: "Keep it polite and formal." }[a.tone];
    if (tone) L.push(tone);
    if (a.unclear) L.push(a.unclear === "ask" ? "If my request is unclear, ask me before you guess." : "If my request is unclear, make your best guess and say what you assumed.");
    L.push("Point out the weak spot in my thinking before I decide.");
    if (t.C.core != null && t.C.core < 1.8) L.push("End plans with the next step and a date, and remind me of loose ends.");
    if (t.S.core != null && t.S.core < 1.2) L.push("When something goes wrong, keep a calm tone and give me one next step.");
    L.push("These lines come from a short pilot test. If one doesn't fit, follow what I ask in the moment.");
    return L;
  }

  function aiNote(p) {
    const a = p.ai;
    let gap = "";
    if (a.saysShort === true && a.detail === "walkThrough") gap = " One gap worth knowing: you said you'd rather get a short answer, but you picked the reply that walks through the reasoning.";
    if (a.saysShort === false && a.detail === "answerFirst") gap = " One gap worth knowing: you said you like longer explanations, but you picked the answer-first reply.";
    return "Why these lines: AI assistants tend to agree with the user, even when the user is wrong, so asking for the weak spot pushes against that [R32]. What people say they want from an AI does not always match what they pick [R31]." + gap;
  }

  function scripts(p) {
    const t = p.traits, d = p.decision, rows = [];
    const hi = (k) => t[k].core != null && t[k].core >= 1.8, lo = (k) => t[k].core != null && t[k].core < 1.2;
    rows.push(["Meeting a new team", hi("E") ? "\"I move fast and I like to talk things through. If I've skipped you, say so.\"" : "\"I think best when I see the question ahead of time. Send it my way and I'll come ready.\""]);
    rows.push(["Before deciding", "\"I'm leaning toward A. Before I commit, what's the strongest reason to choose B?\""]);
    rows.push(["Pushing back", "\"Can we look at the cost together? If that number changes, would you still pick this option?\""]);
    rows.push(["Asking for useful feedback", "\"Which part of my update was unclear? Show me what you'd change and why.\""]);
    rows.push(["Repairing a conversation", hi("E") ? "\"I put my idea on the table before I heard yours. What were you seeing that I missed?\"" : "\"I went quiet earlier, and I do have a view. Can I share it now?\""]);
    if (!hi("C")) rows.push(["Asking for help to finish", "\"I'm good at getting this started. Can you own the last mile: the checks, the details and the final send?\""]);
    else rows.push(["When plans change", "\"I work best with a plan and dates. If something changes, tell me early and I'll adjust.\""]);
    if (lo("S")) rows.push(["On a stressful day", "\"I'm feeling the pressure today. What's the one thing that has to get done?\""]);
    if (hi("O")) rows.push(["Parking a new idea", "\"New idea: I'll write it down for the next round so we can finish this one first.\""]);
    if (p.values.top.includes("achievement")) rows.push(["Asking for recognition", "\"When this lands, it would mean a lot to me if the team heard about it.\""]);
    return rows;
  }

  // ---------- results code ----------
  function encode(ans, meta) {
    const json = JSON.stringify({ v: C.version, a: ans, m: meta });
    const b64 = typeof Buffer !== "undefined" ? Buffer.from(json, "utf8").toString("base64") : btoa(unescape(encodeURIComponent(json)));
    return "KM3-" + b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decode(code) {
    const m = String(code).match(/KM[3F]-([A-Za-z0-9_-]+)/);
    if (!m) throw new Error("No Know Me code found");
    let b = m[1].replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "=";
    const json = typeof Buffer !== "undefined" ? Buffer.from(b, "base64").toString("utf8") : decodeURIComponent(escape(atob(b)));
    return JSON.parse(json);
  }

  // Friend view: ten picture items answered about the person [R24] [R25]
  function friendCompare(self, friendAns) {
    return TRAITS.map((k) => {
      const ids = C.friendIds.filter((id) => byId[id].trait === k);
      const f = mean(ids.filter((id) => typeof friendAns[id] === "number").map((id) => itemScore(byId[id], friendAns[id])));
      const s = mean(ids.filter((id) => typeof self[id] === "number").map((id) => itemScore(byId[id], self[id])));
      return { trait: k, self: s == null ? null : r1(s), friend: f == null ? null : r1(f) };
    });
  }

  return { withContent, profile, manual, encode, decode, friendCompare, traitScores, band, STYLES };
  }
  const api=withContent(C);
  if (isNode) module.exports = api; else root.KnowMe3Engine = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
