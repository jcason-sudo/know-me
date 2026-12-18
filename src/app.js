// Know Me v3 app: home, chapters, nine answer formats (tap an answer, then Next), sign-in (name and email), results page, automatic email, send, print, friend view.
(function () {
  "use strict";
  const F=globalThis.KnowMe45, CFG=globalThis.KnowMe3Config || {};
  let C=F.C,E=F.E;
  function selectVersion(v){
    if(v===F.C.version){C=F.C;E=F.E}
    else if(v===globalThis.KnowMe3Content.version){C=globalThis.KnowMe3Content;E=globalThis.KnowMe3Engine}
    else throw Error("This code needs the version of Know Me that created it.");
  }
  function openResult(d){
    if(!d || !d.a || d.m?.friend)throw Error("Use a self-report here.");
    if(d.v===F.C.version)F.E.manual(d.a,d.m||{});
    selectVersion(d.v);
    S={v:d.v,name:d.m?.name,answers:d.a,meta:d.m||{},mode:"view"};
  }
  const STORE = "km3-session";
  const app = document.getElementById("app");
  const ASSETS = globalThis.KnowMe3Assets || {};
  const img = (id) => ASSETS["question-assets/" + id + ".webp"] || (globalThis.KnowMe3PictureBase || "../v2/question-assets/") + id + ".webp";

  let S = null; // session: { name, email, copyOwner, answers, meta, pos, mode, friendOf, emailed }
  let shownAt = 0;

  // ---------- helpers ----------
  function el(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) n.append(k.nodeType ? k : document.createTextNode(k));
    return n;
  }
  const btn = (label, on, cls = "") => el("button", { type: "button", class: "btn " + cls, onclick: on }, label);
  const LOGO = ASSETS["305agentic-logo.svg"] || "assets/305agentic-logo.svg";
  const brand = () => el("a", { class: "brand", href: "https://305agentic.com/", target: "_blank", rel: "noopener", "aria-label": "305 Agentic" }, el("img", { src: LOGO, alt: "305 Agentic", width: "134", height: "32" }));
  const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/;
  const picture = (id, alt, cls = "pic") => el("img", { class: cls, src: img(id), alt: alt || "", loading: "lazy" });
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* storage can be off in some browsers */ } }
  function load() { try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { return null; } }
  function clearSaved() { try { localStorage.removeItem(STORE); } catch (e) { /* ignore */ } }
  function view(...kids) { app.replaceChildren(...kids); window.scrollTo(0, 0); const h = app.querySelector("h1,h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }

  const flow = () => S.mode === "friend" ? C.screens.filter((s) => C.friendIds.includes(s.id)) : C.screens;
  function track() { if (shownAt) { const dt = Math.min(120, (Date.now() - shownAt) / 1000); S.meta.seconds = Math.round((S.meta.seconds || 0) + dt); } shownAt = Date.now(); }

  // ---------- home ----------
  function home() {
    selectVersion(F.C.version);
    const saved = load();
    const name = el("input", { id: "name", class: "input", type: "text", autocomplete: "given-name", placeholder: "Your first name", maxlength: "40", required: true });
    const email = el("input", { id: "email", class: "input", type: "email", autocomplete: "email", inputmode: "email", placeholder: "you@example.com", maxlength: "120", required: true });
    // No age field (James, 2026-12-05): one box covers the only reason to ask, a parent's OK for children.
    const ok = el("input", { type: "checkbox", id: "adultok" });
    const copy = CFG.emailEndpoint && CFG.ownerName ? el("input", { type: "checkbox", id: "copyowner" }) : null;
    const err = el("p", { class: "err", role: "alert" });
    [name, email, ok].forEach((x) => x.addEventListener("input", () => { err.textContent = ""; }));
    const start = (mode) => () => {
      selectVersion(F.C.version);
      if (!name.value.trim()) { err.textContent = "Please type your first name."; name.focus(); return; }
      if (!EMAIL_RE.test(email.value.trim())) { err.textContent = "Please type a working email address. Use it to save a copy of your results."; email.focus(); return; }
      if (!ok.checked) { err.textContent = "Please tick the box: you're 18 or older, or a parent or guardian is helping you."; return; }
      const nm = name.value.trim();
      S = { v: C.version, name: nm, email: email.value.trim(), copyOwner: !!(copy && copy.checked), answers: {}, meta: { name: nm, seconds: 0, screens: 0, started: new Date().toISOString().slice(0, 10) }, pos: -1, mode };
      if (mode === "friend") { S.friendOf = (app.querySelector("#friendof").value || "").trim() || "your friend"; }
      save(); next();
    };
    const friendBox = el("details", { class: "friend" }, el("summary", {}, "Describe a friend instead (2 minutes)"),
      el("p", {}, "Answer ten picture questions about someone you know well. Friends often see habits that people miss about themselves. Fill in your own name and email above first."),
      el("input", { id: "friendof", class: "input", type: "text", placeholder: "Your friend's first name", maxlength: "40" }),
      btn("Describe my friend", start("friend"), "secondary"));
    const codeBox = el("details", { class: "friend" }, el("summary", {}, "Open results from a code"),
      el("textarea", { id: "codein", class: "input", rows: "3", placeholder: "Paste a code that starts with KM3-" }),
      btn("Show the results", () => { try { const d = E.decode(document.getElementById("codein").value); openResult(d); results("summary"); } catch (e) { document.getElementById("codemsg").textContent = "That code didn't work. Check that it starts with KM3- and was copied whole."; } }, "secondary"), el("p", { id: "codemsg", class: "err", role: "alert" }));
    view(el("main", { class: "home" }, brand(),
      el("h1", {}, "Discover how you work, decide and get along"),
      el("p", { class: "lead" }, "Answer 45 questions about everyday habits, choices and how you like to communicate. See your five traits, get advice for tough decisions and try AI instructions based on your answers. You can pause and return on this device."),
      el("ul", { class: "facts" }, el("li", {}, "No right or wrong answers"), el("li", {}, CFG.emailEndpoint ? "We send a copy by email" : "You can send a copy from your mail app"), el("li", {}, "Based on the Big Five, the best-tested model of personality")),
      saved && [F.C.version,globalThis.KnowMe3Content.version].includes(saved.v) && saved.pos >= 0 && saved.mode !== "view" && saved.email ? el("div", { class: "resume" }, el("p", {}, "You have a test in progress for " + saved.name + "." + (saved.v !== C.version ? " You can finish the original version with your saved answers." : "")), btn("Pick up where I left off", () => { S = saved; selectVersion(saved.v); next(true); }, "primary"), btn("Start over", () => { clearSaved(); home(); }, "link")) : null,
      el("div", { class: "signin" },
        el("h2", {}, "Sign in to start"),
        el("label", { for: "name", class: "label" }, "First name"), name,
        el("label", { for: "email", class: "label" }, "Email for your copy"), email,
        el("label", { class: "check" }, ok, " I'm 18 or older, or a parent or guardian is helping me"),
        copy ? el("label", { class: "check" }, copy, " Also send a copy of my results to " + CFG.ownerName + ", who shared this test") : null,
        err, btn("Start the test", start("self"), "primary big")),
      friendBox, codeBox,
      el("p", { class: "small" }, "A pilot test, version " + C.version + ", by 305 Agentic. It describes tendencies; it is not a diagnosis and not for hiring decisions. " + (CFG.emailEndpoint ? "When you finish, your email and results code go to the mail sender." : "Your results open here. Your browser saves your answers on this device. Sending a copy uses your mail app. A results code includes your answers, so keep it private."))));
  }

  // ---------- flow ----------
  function next(resume) {
    const list = flow();
    if (!resume) S.pos += 1;
    if (S.review && !resume) while(S.pos < list.length && S.answers[list[S.pos].id]!=null) S.pos++;
    if (S.pos >= list.length) return finish();
    const s = list[S.pos];
    save(); render(s);
  }
  function back() { if (S.pos > 0) { S.pos -= 1; save(); render(flow()[S.pos]); } else home(); }

  function frame(s, ...body) {
    const list = flow();
    const pct = Math.round((S.pos / list.length) * 100);
    track(); S.meta.screens = Math.max(S.meta.screens || 0, S.pos + 1);
    return el("main", { class: "screen f-" + s.format },
      el("div", { class: "top" }, btn("← Back", back, "link"), el("span", { class: "where" }, (S.mode === "friend" ? "About " + S.friendOf + " · " : "Question ") + (S.pos + 1) + " of " + list.length)),
      el("div", { class: "bar", role: "progressbar", "aria-valuenow": pct, "aria-valuemin": "0", "aria-valuemax": "100" }, el("i", { style: "width:" + pct + "%" })),
      ...body,
      btn("Skip this one", () => { delete S.answers[s.id]; next(); }, "link skip"));
  }
  function render(s) {
    const R = { statement: fourScreen, picture: fourScreen, pair: pairScreen, scenario: choiceScreen, choice: choiceScreen, multi: multiScreen, bestworst: bestWorstScreen, reply: replyScreen, order: orderScreen }[s.format];
    view(R(s));
  }

  // One answer, then Next (James, 2026-12-05): a tap only marks the choice; nothing moves on until the person taps Next.
  function picker(s, initial, cls = "stack") {
    let cur = initial == null ? null : initial;
    const go = btn("Next →", () => { if (cur == null) return; S.answers[s.id] = cur; save(); next(); }, "primary next");
    go.disabled = cur == null;
    const box = el("div", { class: cls, role: "radiogroup", "aria-label": "Your answer" });
    const choose = (b, v) => {
      cur = v; go.disabled = false;
      box.querySelectorAll("button").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-checked", String(on)); });
      go.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    const option = (tag, attrs, v, ...kids) => {
      const b = el(tag, Object.assign({ type: "button", role: "radio", "aria-checked": String(cur === v) }, attrs), ...kids);
      if (cur === v) b.classList.add("on");
      b.addEventListener("click", () => choose(b, v));
      return b;
    };
    return { box, go, option };
  }

  function fourScreen(s) {
    const set = C.twoTap[s.format];
    const opts = set.second.yes.concat(set.second.no);
    const prior = typeof S.answers[s.id] === "number" ? S.answers[s.id] : null;
    const P = picker(s, prior, "stack four");
    P.box.append(...opts.map((o) => P.option("button", { class: "btn choice" }, o.value, o.label)));
    const q = s.format === "picture" && S.mode === "friend" ? (s.observer || "Would " + S.friendOf + " do this?") : s.text;
    return frame(s, picture(s.img, s.alt),
      s.format === "picture" ? el("p", { class: "scene" }, s.scene) : el("p", { class: "sub" }, s.check ? "Quick check" : "Think about the last month."),
      el("h2", { class: "q" }, q), P.box, P.go);
  }

  function pairScreen(s) {
    const hasImgs = s.options.every((o) => o.img);
    const P = picker(s, S.answers[s.id], hasImgs ? "pair" : "stack");
    P.box.append(...s.options.map((o) => P.option("button", { class: "card" }, o.id, o.img ? picture(o.img, o.alt, "cardpic") : null, el("span", {}, o.label))));
    return frame(s, !hasImgs && s.img ? picture(s.img, s.alt) : null, el("h2", { class: "q" }, s.prompt), s.sub ? el("p", { class: "sub" }, s.sub) : null, P.box, P.go);
  }

  function choiceScreen(s) {
    const P = picker(s, S.answers[s.id]);
    P.box.append(...s.options.map((o) => P.option("button", { class: "btn choice" }, o.id, o.label)));
    return frame(s, picture(s.img, s.alt), el("h2", { class: "q" }, s.prompt), P.box, P.go);
  }

  function multiScreen(s) {
    const picked = new Set(S.answers[s.id] || []);
    const go = btn("Next →", () => { S.answers[s.id] = [...picked]; save(); next(); }, "primary next");
    go.disabled = picked.size === 0;
    const list = el("div", { class: "stack" }, s.options.map((o) => {
      const b = btn(o.label, () => {
        if (picked.has(o.id)) picked.delete(o.id); else if (picked.size < s.max) picked.add(o.id);
        list.querySelectorAll(".btn").forEach((x, i) => { const on = picked.has(s.options[i].id); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
        go.disabled = picked.size === 0;
      }, "choice" + (picked.has(o.id) ? " on" : ""));
      b.setAttribute("aria-pressed", picked.has(o.id)); return b;
    }));
    return frame(s, picture(s.img, s.alt), el("h2", { class: "q" }, s.prompt), el("p", { class: "sub" }, s.sub), list, go);
  }

  function bestWorstScreen(s) {
    const prev = S.answers[s.id] || {};
    const st = { best: prev.best || null, worst: prev.worst || null };
    const prompt = el("h2", { class: "q" });
    const go = btn("Next →", () => { if (!st.best || !st.worst) return; S.answers[s.id] = { best: st.best, worst: st.worst }; save(); next(); }, "primary next");
    const cards = el("div", { class: "cards" });
    const draw = () => {
      prompt.textContent = !st.best ? "Which matters most to you right now?" : !st.worst ? "Which matters least?" : "Most and least picked. Tap Next.";
      go.disabled = !(st.best && st.worst);
      cards.replaceChildren(...s.cards.map((k) => {
        const v = C.values[k];
        const tag = st.best === k ? el("b", { class: "tag most" }, "MOST") : st.worst === k ? el("b", { class: "tag least" }, "LEAST") : null;
        return el("button", { type: "button", class: "vcard" + (st.best === k || st.worst === k ? " on" : ""), onclick: () => {
          if (st.best === k) st.best = null; else if (st.worst === k) st.worst = null;
          else if (!st.best) st.best = k; else if (!st.worst) st.worst = k;
          draw();
          if (st.best && st.worst) go.scrollIntoView({ block: "nearest", behavior: "smooth" });
        } }, tag, picture(v.img, v.alt, "cardpic"), el("span", {}, v.label));
      }));
    };
    draw();
    const round = C.screens.filter((x) => x.format === "bestworst").indexOf(s) + 1;
    return frame(s, prompt, el("p", { class: "sub" }, "What matters to you, round " + round + " of 5. Tap one card for most, then another for least. Tap again to undo."), cards, go);
  }

  function replyScreen(s) {
    const body = (r) => r.table ? el("table", { class: "mini" }, r.table.map((row, i) => el("tr", {}, row.map((c) => el(i === 0 ? "th" : "td", {}, c))))) : el("span", {}, r.text);
    const P = picker(s, S.answers[s.id]);
    P.box.append(...s.replies.map((r, i) => P.option("button", { class: "reply" }, r.id, el("b", {}, "Reply " + "AB"[i]), body(r))));
    return frame(s, el("div", { class: "chat" }, el("span", { class: "who" }, "You asked an AI:"), el("b", {}, s.ask)), el("h2", { class: "q" }, "Which reply would you rather get?"), P.box, P.go);
  }

  function orderScreen(s) {
    const order = [];
    const go = btn("Done →", () => { S.answers[s.id] = order.slice(); save(); next(); }, "primary next"); go.disabled = true;
    const list = el("div", { class: "stack" });
    const draw = () => { list.replaceChildren(...s.items.map((it) => {
      const n = order.indexOf(it.id);
      return el("button", { type: "button", class: "choice btn order" + (n >= 0 ? " on" : ""), onclick: () => { if (n >= 0) order.splice(n, 1); else order.push(it.id); go.disabled = order.length !== s.items.length; draw(); } },
        el("b", { class: "num" }, n >= 0 ? String(n + 1) : ""), it.label);
    })); };
    draw();
    return frame(s, el("h2", { class: "q" }, s.prompt), el("p", { class: "sub" }, "Last one, just for fun: it is not scored. Tap a task again to take it out of the order."), list, go);
  }

  // ---------- finish and results ----------
  function finish() {
    track(); shownAt = 0;
    if (S.mode === "friend" && (C!==F.C || flow().every(s=>S.answers[s.id]!=null))) return friendDone();
    if(C===F.C){
      const gaps=flow().filter(s=>S.answers[s.id]==null);
      if(gaps.length){
        S.pos=flow().indexOf(gaps[0]); S.review=true; save();
        view(el("main",{class:"intro"},el("h1",{},"Some questions are still open"),
          el("p",{},gaps.length+" left. Complete them to get your results, or leave without a score."),
          btn("Review skipped questions",()=>next(true),"primary"),
          btn("Leave and resume later",home,"secondary"),startOver()));
        return;
      }
    }
    S.done = true; S.pos = flow().length; save(); results("summary");
  }

  function friendDone() {
    const code = E.encode(S.answers, { friendOf: S.friendOf, by: S.name, friend: true }).replace("KM3-", "KMF-");
    view(el("main", { class: "intro" }, el("h2", {}, "Thank you"), el("p", { class: "lead" }, "Send this code to " + S.friendOf + ". They can paste it into their Know Me results to see your view next to theirs."),
      copyBox(code), btn("Back to the start", () => { clearSaved(); S = null; home(); }, "link")));
  }

  function copyBox(text) {
    const area = el("textarea", { class: "input code", rows: "5", readonly: true }, text);
    const msg = el("p", { class: "small", role: "status" });
    return el("div", {}, area, btn("Copy", async () => {
      try { await navigator.clipboard.writeText(text); msg.textContent = "Copied. Now paste it into a text, WhatsApp or email."; }
      catch (e) { area.focus(); area.select(); msg.textContent = "The text is selected. Use your phone's Copy."; }
    }, "primary"), msg);
  }

  const refify = (text) => {
    const frag = document.createDocumentFragment();
    String(text).split(/(\[R\d+\])/).forEach((part) => {
      const m = part.match(/^\[(R\d+)\]$/);
      frag.append(m ? el("a", { class: "ref", href: "#ref-" + m[1] }, m[1]) : document.createTextNode(part));
    });
    return frag;
  };

  function block(b) {
    switch (b.type) {
      case "lead": return el("p", { class: "lead" }, refify(b.text));
      case "p": return el("p", {}, b.label ? el("b", {}, b.label + " ") : null, refify(b.text));
      case "note": return el("p", { class: "note" }, refify(b.text));
      case "h3": return el("h3", {}, b.text);
      case "callout": return el("div", { class: "callout" }, el("b", {}, b.label + ": "), refify(b.text));
      case "bullets": return el("div", {}, b.label ? el("p", { class: "label" }, b.label) : null, el("ul", {}, b.items.map((x) => el("li", {}, refify(x)))));
      case "table": return el("div", { class: "tablewrap" }, el("table", {}, el("thead", {}, el("tr", {}, b.head.map((h) => el("th", {}, h)))), el("tbody", {}, b.rows.map((r) => el("tr", {}, r.map((c, i) => el("td", {}, i === 0 ? el("b", {}, refify(c)) : refify(c))))))));
      case "bars": return el("div", { class: "bars" }, b.items.map((x) => el("div", { class: "barrow" }, el("span", { class: "bl" }, x.label), el("span", { class: "track" }, el("i", { style: "width:" + Math.round((x.value / 3) * 100) + "%" })), el("b", {}, x.value.toFixed(1)))), el("p", { class: "small" }, "0 to 3 scale. Average of five answers per trait."));
      case "kpi": return el("div", { class: "kpi" }, b.items.map((x, i) => el("div", { class: "tile" + (i === 0 ? " first" : "") }, el("b", {}, x.value), el("span", {}, x.note))));
      case "map": return mapSvg(b);
      case "ai": {
        const drafts=b.drafts || [], base=b.lines.filter(line=>!drafts.includes(line));
        const box=el("div",{class:"aibox"},el("ul",{},base.map(l=>el("li",{},l))));
        const copy=el("div",{},copyBox(base.join("\n")));
        if(drafts.length){
          const include=el("input",{type:"checkbox",class:"tips-opt-in",autocomplete:"off"});
          include.addEventListener("change",()=>{
            copy.replaceChildren(copyBox((include.checked?b.lines:base).join("\n")));
          });
          box.append(el("details",{class:"draft-tips"},el("summary",{},"Preview four decision tips"),
            el("ul",{},drafts.map(l=>el("li",{},l))),
            el("label",{class:"check"},include,"Include these tips in the text below")));
        }
        box.append(copy);return box;
      }
      case "steps": return el("ol", { class: "steps" }, b.items.map(([h, t]) => el("li", {}, el("b", {}, h + ". "), refify(t))));
      case "points": return el("ul", { class: "points" }, b.items.map((x) => el("li", {}, el("b", {}, x.b), x.t ? " " + x.t : "", x.fix ? el("span", { class: "fix" }, el("b", {}, "Try this: "), x.fix) : null)));
      case "pairs": return el("ul", { class: "pairs" }, b.items.map((x) => el("li", {}, el("b", {}, x.b), x.t)));
      case "prompts": return el("div", { class: "prompts" }, b.label ? el("p", { class: "label" }, b.label) : null, el("ul", {}, b.items.map((x) => {
        const msg = el("span", { class: "small", role: "status" });
        return el("li", {}, el("span", {}, "\u201c" + x + "\u201d"), " ", btn("Copy", async () => { try { await navigator.clipboard.writeText(x); msg.textContent = " Copied."; } catch (e) { msg.textContent = " Select the text and copy it."; } }, "link mini"), msg);
      })));
      case "refs": return el("ol", { class: "refs" }, b.items.map((r) => el("li", { id: "ref-" + r.id }, el("b", {}, r.id + " "), r.finding + " ", r.url ? el("a", { href: r.url, target: "_blank", rel: "noopener" }, r.cite) : r.cite)));
      default: return null;
    }
  }

  function mapSvg(b) {
    const NS = "http://www.w3.org/2000/svg";
    const s = (tag, a, txt) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) n.setAttribute(k, v); if (txt) n.textContent = txt; return n; };
    const svg = s("svg", { viewBox: "0 0 320 260", class: "map", role: "img", "aria-label": "Four styles on two scales. Your style: " + E.STYLES[b.style].name });
    const q = [["organizer", 40, 20], ["explorer", 180, 20], ["planner", 40, 130], ["inventor", 180, 130]];
    q.forEach(([k, x, y]) => { svg.append(s("rect", { x, y, width: 130, height: 100, rx: 10, class: k === b.style ? "quad on" : "quad" })); svg.append(s("text", { x: x + 65, y: y + 54, "text-anchor": "middle", class: "qt" }, E.STYLES[k].name)); });
    const px = 40 + (b.change / 3) * 270, py = 230 - (b.outgoing / 3) * 210;
    svg.append(s("circle", { cx: px, cy: py, r: 7, class: "dot" }));
    svg.append(s("text", { x: 175, y: 254, "text-anchor": "middle", class: "ax" }, "structure ← → change"));
    svg.append(s("text", { x: 14, y: 130, "text-anchor": "middle", class: "ax", transform: "rotate(-90 14 130)" }, "reserved ← → outgoing"));
    return el("div", { class: "mapwrap" }, svg);
  }

  // Results come in three views (James, 2026-12-05): the summary everyone sees first (Example A),
  // "See every detail" (the full report) and "Use my results with AI" (instructions, steps, first questions).
  let RV = "summary";
  function go(v) { try { history.pushState({ kmv: v }, ""); } catch (e) { /* file:// or sandboxed */ } results(v); }
  const backBtn = () => btn("\u2190 Back to your summary", () => go("summary"), "link back noprint");
  const rfoot = () => el("footer", { class: "rfoot" }, el("img", { src: LOGO, alt: "305 Agentic", width: "100", height: "24" }), el("p", {}, "Know Me is a free pilot test by 305 Agentic, Miami. It describes tendencies, not a diagnosis. Version " + C.version + "."));
  const startOver = () => S.mode !== "view"
    ? btn("Start over", (ev) => { const b = ev.currentTarget; if (b.dataset.sure) { clearSaved(); S = null; home(); } else { b.dataset.sure = "1"; b.textContent = "Tap again to clear your answers and start over"; } }, "link")
    : btn("Back to the start", () => { S = null; if (location.hash.startsWith("#r=")) history.replaceState(null, "", location.href.split("#")[0]); home(); }, "link");

  function results(v) {
    if (v) RV = v;
    let m;
    try { m = E.manual(S.answers, S.meta || {}); } catch (e) { view(el("main", {}, el("h2", {}, "Something went wrong building your results."), el("p", {}, String(e)))); return; }
    if (!m.summary && RV === "summary") RV = "detail";
    const head = el("header", { class: "rhead" }, brand(), el("span", { class: "rtag" }, "Know Me results"));
    if (RV === "summary") view(el("main", { class: "manual sumpage" }, head, mailStatus(m), summaryView(m), rfoot()));
    else if (RV === "ai") view(el("main", { class: "manual" }, head, backBtn(), aiView(m), backBtn(), rfoot()));
    else view(el("main", { class: "manual" }, head, m.summary ? backBtn() : null, detailView(m), m.summary ? backBtn() : null, rfoot()));
    if (location.hash && location.hash.startsWith("#ref-")) location.hash = "";
  }

  function summaryView(m) {
    const u = m.summary;
    const parts = u.parts.map((p, i) => el("details", { class: "part", open: i === 0 ? true : null },
      el("summary", {}, el("h3", {}, p.title), el("span", {}, p.teaser)), el("div", { class: "partbody" }, p.blocks.map(block))));
    return el("div", { class: "sum" },
      el("p", { class: "hello" }, u.greeting),
      u.warn ? el("div", { class: "callout" }, el("b", {}, "Before you read: "), u.warn) : null,
      el("h1", {}, u.headline),
      el("p", { class: "lead" }, u.lead),
      el("dl", { class: "sfield" }, u.rows.flatMap((r) => [el("dt", {}, r.label), el("dd", {}, r.text)])),
      el("h2", {}, "Go deeper: open any part"),
      el("div", { class: "parts" }, parts),
      el("div", { class: "btnrow noprint" }, btn("Use my results with AI", () => go("ai"), "go"), btn("See every detail", () => go("detail"), "secondary")),
      el("div", { class: "quiet noprint" },
        S.mode !== "view" ? btn("Send my results to someone", () => sendModal(m), "link") : null,
        btn("Save as PDF", () => window.print(), "link"), startOver()),
      el("p", { class: "small" }, u.firstRead));
  }

  function detailView(m) {
    const nav = el("nav", { class: "toc", "aria-label": "Sections" }, m.sections.map((s, i) => el("a", { href: "#sec-" + s.id }, (i + 1) + ". " + s.title)));
    const friendArea = el("div", { id: "friendview" });
    const actions = el("div", { class: "actions noprint" },
      S.mode !== "view" ? btn("Send my results to someone", () => sendModal(m), "secondary") : null,
      btn("Print or save as PDF", () => window.print(), "secondary"),
      el("details", { class: "friend" }, el("summary", {}, "Add a friend's view"),
        el("p", {}, "Ask a friend to open this test and pick \"Describe a friend instead\". Paste the code they send you here."),
        el("textarea", { id: "fcode", class: "input", rows: "3", placeholder: "Paste a code that starts with KMF-" }),
        btn("Show their view", () => { try { const d = E.decode(document.getElementById("fcode").value); if(!d.m?.friend || ![F.C.version,globalThis.KnowMe3Content.version].includes(d.v)) throw Error("Observer code required"); friendArea.replaceChildren(friendSection(E.friendCompare(S.answers, d.a), d.m)); friendArea.scrollIntoView(); } catch (e) { document.getElementById("fmsg").textContent = "That code didn't work. It should start with KMF-."; } }, "secondary"), el("p", { id: "fmsg", class: "err", role: "alert" })),
      startOver());
    const secs = m.sections.map((s, i) => el("section", { id: "sec-" + s.id }, el("h2", {}, el("span", { class: "num" }, String(i + 1)), s.title), s.blocks.map(block)));
    return el("div", { class: "detail" },
      el("h1", {}, m.summary ? "Every detail" : m.title),
      el("p", { class: "lead" }, "All of your results in one place: each trait up close, your everyday choices, how you decide, what drives you, your style with other people, words that work for you, your AI instructions and the research behind it."),
      actions, nav, secs.slice(0, 7), friendArea, secs.slice(7));
  }

  function aiView(m) {
    const pick = m.sections.filter((s) => s.id === "ai" || s.id === "useai");
    const cited = new Set(); JSON.stringify(pick).replace(/\[(R\d+)\]/g, (_, r) => cited.add(r));
    const sci = m.sections.find((s) => s.id === "science");
    const refs = sci ? sci.blocks.find((b) => b.type === "refs") : null;
    const mine = refs ? { type: "refs", items: refs.items.filter((r) => cited.has(r.id)) } : null;
    return el("div", { class: "aiview" },
      el("h1", {}, "Use your results with AI"),
      el("p", { class: "lead" }, "Review the wording and copy only the instructions you want to try."),
      pick.map((s) => el("section", { id: "sec-" + s.id }, el("h2", {}, s.id === "ai" ? "Your instructions, ready to paste" : "How to hand them over"), s.blocks.map(block))),
      el("section", {}, el("h2", {}, "Keep your answers private"),
        el("p", {}, "You can copy just the lines you choose. Your PDF and results code contain more personal information."),
        btn("Open every detail to save as a PDF", () => go("detail"), "secondary")),
      mine && mine.items.length ? el("section", {}, el("h2", {}, "Why these lines work"), block(mine)) : null);
  }

  function friendSection(rows, meta) {
    return el("section", { id: "sec-friend" }, el("h2", {}, "How " + ((meta && meta.by) || "your friend") + " sees you"),
      el("p", {}, refify("Your friend answered ten picture questions about you. Friends often see outward habits more clearly than we do, and we know our inner states better [R24], [R25].")),
      block({ type: "table", head: ["Trait", "You", "Your friend"], rows: rows.map((r) => [C.traits[r.trait].name, r.self == null ? "-" : r.self.toFixed(1), r.friend == null ? "-" : r.friend.toFixed(1)]) }),
      el("p", { class: "small" }, "Each trait rests on two picture questions, so small gaps may be chance. Treat a gap as something to talk about, not a result."));
  }

  function sendModal(m) {
    const p = m.profile;
    const lines = ["Know Me v3 results for " + (S.name || "me"), "", "Style: " + (p.style.label || p.style.name)];
    ["E", "O", "A", "S", "C"].forEach((k) => { const t = p.traits[k]; if (t.core != null) lines.push(C.traits[k].name + ": " + t.core.toFixed(1) + " (" + t.band.label + ")"); });
    if (p.values.rounds >= 3) lines.push("Top values: " + p.values.top.map((k) => C.values[k].label).join(", "));
    lines.push("", "Code (opens the full results on the Know Me page):", E.encode(S.answers, S.meta));
    const text = lines.join("\n");
    const dlg = el("dialog", { class: "modal" }, el("h2", {}, "Send your results"), el("p", {}, "Tap Copy, then paste it into a text, WhatsApp or email to the person who sent you this test."), copyBox(text), btn("Close", () => { dlg.close(); dlg.remove(); }, "link"));
    document.body.append(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }

  // ---------- email ----------
  function manualLink(code) { return location.href.split("#")[0] + "#r=" + code; }
  async function sendResults(addr) {
    const code = E.encode(S.answers, S.meta || {});
    const name = S.name || (S.meta && S.meta.name) || "";
    if (!CFG.emailEndpoint) throw new Error("no sender");
    const r = await fetch(CFG.emailEndpoint, { method: "POST", body: JSON.stringify({ v: C.version, email: addr, name, code, copyOwner: !!S.copyOwner, website: "" }) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(j.error || "no reply");
  }
  // Results are emailed once, automatically, to the address given at sign-in.
  let mailBox = null;
  function mailStatus(m) {
    if (S.mode === "view" || !S.email) return null;
    if (mailBox && mailBox.km === S) return mailBox;
    const code = E.encode(S.answers, S.meta || {});
    const msg = el("p", {}, "");
    const box = el("div", { class: "mailstatus noprint", role: "status" }, msg);
    box.km = S; mailBox = box;
    const mailto = "mailto:" + encodeURIComponent(S.email) + "?subject=" + encodeURIComponent("My Know Me results") + "&body=" + encodeURIComponent("My Know Me results: " + manualLink(code) + "\n\nResults code: " + code);
    const fallback = (why) => { box.classList.add("warn"); msg.replaceChildren(why + " ", el("a", { href: mailto }, "Send them to " + S.email + " from your mail app"), "."); };
    if (S.emailed) { msg.textContent = "Your results were sent to " + S.email + ". Check your spam folder if you don't see them."; return box; }
    if (!CFG.emailEndpoint) { msg.replaceChildren("Keep a copy: ", el("a", { href: mailto }, "send your results to " + S.email + " from your mail app"), "."); return box; }
    msg.textContent = "Sending your results to " + S.email + "...";
    sendResults(S.email).then(() => { S.emailed = true; save(); box.classList.add("ok"); msg.textContent = "Done! Your results are on their way to " + S.email + ". Check your spam folder if you don't see them in a few minutes."; })
      .catch((e) => fallback("We couldn't email your results (" + e.message + ")."));
    return box;
  }

  // ---------- start ----------
  window.addEventListener("popstate", (e) => {
    if (!S || !(S.done || S.mode === "view")) return;
    const v = e.state && e.state.kmv;
    if (!v && /^#(sec|ref)-/.test(location.hash)) return;
    if (app.querySelector("main.manual")) results(v || "summary");
  });
  window.addEventListener("beforeprint", () => document.querySelectorAll("details.part").forEach((d) => { d.open = true; }));
  const hash = location.hash || "";
  if (hash.startsWith("#r=")) {
    const vm = hash.match(/[&?]v=(summary|detail|ai)\b/);
    try { const d = E.decode(decodeURIComponent(hash.slice(3))); openResult(d); results(vm ? vm[1] : "summary"); }
    catch (e) { home(); }
  } else {
    const saved = load();
    if (saved && saved.done && [F.C.version,globalThis.KnowMe3Content.version].includes(saved.v)) { selectVersion(saved.v); S = saved; results("summary"); } else home();
  }
})();
