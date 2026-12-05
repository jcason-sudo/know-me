// Know Me v3 app: home, chapters, nine answer formats (tap an answer, then Next), results manual, send, print, friend view.
(function () {
  "use strict";
  const C = globalThis.KnowMe3Content, E = globalThis.KnowMe3Engine, CFG = globalThis.KnowMe3Config || {};
  const STORE = "km3-session";
  const app = document.getElementById("app");
  const ASSETS = globalThis.KnowMe3Assets || {};
  const img = (id) => ASSETS["question-assets/" + id + ".webp"] || (globalThis.KnowMe3PictureBase || "../v2/question-assets/") + id + ".webp";

  let S = null; // session: { name, age, answers, meta, pos, mode, friendOf }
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
  const picture = (id, alt, cls = "pic") => el("img", { class: cls, src: img(id), alt: alt || "", loading: "lazy" });
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* storage can be off in some browsers */ } }
  function load() { try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { return null; } }
  function clearSaved() { try { localStorage.removeItem(STORE); } catch (e) { /* ignore */ } }
  function view(...kids) { app.replaceChildren(...kids); window.scrollTo(0, 0); const h = app.querySelector("h1,h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }

  const flow = () => S.mode === "friend" ? C.screens.filter((s) => C.friendIds.includes(s.id)) : C.screens;
  function track() { if (shownAt) { const dt = Math.min(120, (Date.now() - shownAt) / 1000); S.meta.seconds = Math.round((S.meta.seconds || 0) + dt); } shownAt = Date.now(); }

  // ---------- home ----------
  function home() {
    const saved = load();
    const name = el("input", { id: "name", class: "input", type: "text", autocomplete: "given-name", placeholder: "Your first name", maxlength: "40" });
    const age = el("div", { class: "radios", role: "radiogroup", "aria-label": "Age" },
      el("label", {}, el("input", { type: "radio", name: "age", value: "adult" }), " I'm 18 or older"),
      el("label", {}, el("input", { type: "radio", name: "age", value: "teen" }), " I'm under 18, and a parent or guardian said OK"));
    const err = el("p", { class: "err", role: "alert" });
    const start = (mode) => () => {
      const a = app.querySelector("input[name=age]:checked");
      if (!name.value.trim()) { err.textContent = "Please type your first name."; name.focus(); return; }
      if (!a) { err.textContent = "Please pick one of the two age options."; return; }
      S = { v: C.version, name: name.value.trim(), age: a.value, answers: {}, meta: { name: name.value.trim(), seconds: 0, screens: 0, started: new Date().toISOString().slice(0, 10) }, pos: -1, mode };
      if (mode === "friend") { S.friendOf = (app.querySelector("#friendof").value || "").trim() || "your friend"; }
      save(); next();
    };
    const friendBox = el("details", { class: "friend" }, el("summary", {}, "Describe a friend instead (2 minutes)"),
      el("p", {}, "Answer ten picture questions about someone you know well. Friends often see habits that people miss about themselves."),
      el("input", { id: "friendof", class: "input", type: "text", placeholder: "Your friend's first name", maxlength: "40" }),
      btn("Describe my friend", start("friend"), "secondary"));
    const codeBox = el("details", { class: "friend" }, el("summary", {}, "Open results from a code"),
      el("textarea", { id: "codein", class: "input", rows: "3", placeholder: "Paste a code that starts with KM3-" }),
      btn("Show the manual", () => { try { const d = E.decode(document.getElementById("codein").value); S = { name: d.m && d.m.name, answers: d.a, meta: d.m || {}, mode: "view" }; results(); } catch (e) { document.getElementById("codemsg").textContent = "That code didn't work. Check that it starts with KM3- and was copied whole."; } }, "secondary"), el("p", { id: "codemsg", class: "err", role: "alert" }));
    view(el("main", { class: "home" },
      el("p", { class: "kicker" }, "Know Me personality test"),
      el("h1", {}, "How you work, decide and get along"),
      el("p", { class: "lead" }, "64 questions in six chapters, with pictures and everyday moments. It takes about 15 to 20 minutes, and you can stop and pick up later on the same device. At the end you get your own manual: your traits, what drives you, how to work with others, and instructions you can give an AI."),
      el("ul", { class: "facts" }, el("li", {}, "No right or wrong answers"), el("li", {}, "Your answers stay on this device unless you choose to email or send them"), el("li", {}, "Based on the Big Five, the best-tested model of personality")),
      saved && saved.pos >= 0 && saved.mode !== "view" ? el("div", { class: "resume" }, el("p", {}, "You have a test in progress for " + saved.name + "."), btn("Pick up where I left off", () => { S = saved; next(true); }, "primary"), btn("Start over", () => { clearSaved(); home(); }, "link")) : null,
      el("label", { for: "name", class: "label" }, "First name"), name, age, err,
      btn("Start", start("self"), "primary big"), friendBox, codeBox,
      el("p", { class: "small" }, "A pilot test, version " + C.version + ". It describes tendencies; it is not a diagnosis and not for hiring decisions.")));
  }

  // ---------- flow ----------
  function next(resume) {
    const list = flow();
    if (!resume) S.pos += 1;
    if (S.pos >= list.length) return finish();
    const s = list[S.pos];
    const prev = list[S.pos - 1];
    if (!resume && S.mode !== "friend" && (!prev || prev.chapter !== s.chapter) && !S.seenIntro?.[s.chapter]) return chapterIntro(s.chapter);
    save(); render(s);
  }
  function back() { if (S.pos > 0) { S.pos -= 1; save(); render(flow()[S.pos]); } else home(); }

  function chapterIntro(id) {
    const ch = C.chapters.find((c) => c.id === id), i = C.chapters.indexOf(ch) + 1;
    S.seenIntro = S.seenIntro || {}; S.seenIntro[id] = true; save();
    view(el("main", { class: "intro" }, el("p", { class: "kicker" }, id === "bonus" ? "Bonus" : "Chapter " + i + " of 6"), el("h2", {}, ch.title), el("p", { class: "lead" }, ch.intro),
      btn(id === "bonus" ? "Try it" : "Start the chapter", () => render(flow()[S.pos]), "primary big"),
      id === "bonus" ? btn("Skip to my manual", () => finish(), "link") : null));
  }

  function frame(s, ...body) {
    const list = flow();
    const ch = C.chapters.find((c) => c.id === s.chapter);
    const inCh = list.filter((x) => x.chapter === s.chapter), k = inCh.indexOf(s) + 1;
    const pct = Math.round((S.pos / list.length) * 100);
    track(); S.meta.screens = Math.max(S.meta.screens || 0, S.pos + 1);
    return el("main", { class: "screen f-" + s.format },
      el("div", { class: "top" }, btn("← Back", back, "link"), el("span", { class: "where" }, (S.mode === "friend" ? "About " + S.friendOf : ch.title) + " · " + k + " of " + inCh.length)),
      el("div", { class: "bar", role: "progressbar", "aria-valuenow": pct, "aria-valuemin": "0", "aria-valuemax": "100" }, el("i", { style: "width:" + pct + "%" })),
      ...body,
      s.format !== "order" ? btn("Skip this one", () => { delete S.answers[s.id]; next(); }, "link skip") : null);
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
    const q = s.format === "picture" && S.mode === "friend" ? "Would " + S.friendOf + " do this?" : s.text;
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
    return frame(s, picture(s.img, s.alt), s.time ? el("p", { class: "kicker" }, s.time) : null, el("h2", { class: "q" }, s.prompt), P.box, P.go);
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
    return frame(s, el("p", { class: "kicker" }, "Round " + round + " of 5"), prompt, el("p", { class: "sub" }, "Tap one card for most, then another for least. Tap again to undo."), cards, go);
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
    return frame(s, el("h2", { class: "q" }, s.prompt), el("p", { class: "sub" }, "Tap a task again to take it out of the order."), list, go);
  }

  // ---------- finish and results ----------
  function finish() {
    track(); shownAt = 0;
    if (S.mode === "friend") return friendDone();
    S.done = true; S.pos = flow().length; save(); results();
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
      case "ai": { const text = b.lines.join("\n"); return el("div", { class: "aibox" }, el("ul", {}, b.lines.map((l) => el("li", {}, l))), copyBox(text)); }
      case "steps": return el("ol", { class: "steps" }, b.items.map(([h, t]) => el("li", {}, el("b", {}, h + ". "), refify(t))));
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

  function results() {
    let m;
    try { m = E.manual(S.answers, S.meta || {}); } catch (e) { view(el("main", {}, el("h2", {}, "Something went wrong building the manual."), el("p", {}, String(e)))); return; }
    const nav = el("nav", { class: "toc", "aria-label": "Sections" }, m.sections.map((s, i) => el("a", { href: "#sec-" + s.id }, (i + 1) + ". " + s.title)));
    const friendArea = el("div", { id: "friendview" });
    const makeActions = () => el("div", { class: "actions noprint" },
      S.mode !== "view" ? btn("Send my results", () => sendModal(m), "primary") : null,
      btn("Print or save as PDF", () => window.print(), "secondary"),
      el("details", { class: "friend" }, el("summary", {}, "Add a friend's view"),
        el("p", {}, "Ask a friend to open this test and pick \"Describe a friend instead\". Paste the code they send you here."),
        el("textarea", { id: "fcode", class: "input", rows: "3", placeholder: "Paste a code that starts with KMF-" }),
        btn("Show their view", () => { try { const d = E.decode(document.getElementById("fcode").value); friendArea.replaceChildren(friendSection(E.friendCompare(S.answers, d.a), d.m)); friendArea.scrollIntoView(); } catch (e) { document.getElementById("fmsg").textContent = "That code didn't work. It should start with KMF-."; } }, "secondary"), el("p", { id: "fmsg", class: "err", role: "alert" })),
      S.mode !== "view" ? btn("Start over", (ev) => { const b = ev.currentTarget; if (b.dataset.sure) { clearSaved(); S = null; home(); } else { b.dataset.sure = "1"; b.textContent = "Tap again to clear your answers and start over"; } }, "link") : btn("Back to the start", () => { S = null; if (location.hash.startsWith("#r=")) history.replaceState(null, "", location.href.split("#")[0]); home(); }, "link"));
    const actions = makeActions();
    const secs = m.sections.map((s, i) => el("section", { id: "sec-" + s.id }, el("h2", {}, (i + 1) + ". " + s.title), s.blocks.map(block)));
    view(el("main", { class: "manual" }, el("p", { class: "kicker" }, "Know Me · your manual"), el("h1", {}, m.title), emailCard(), actions, nav, secs.slice(0, 7), friendArea, secs.slice(7)));
    if (location.hash && location.hash.startsWith("#ref-")) location.hash = "";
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
    lines.push("", "Code (lets the sender rebuild the full manual):", E.encode(S.answers, S.meta));
    const text = lines.join("\n");
    const dlg = el("dialog", { class: "modal" }, el("h2", {}, "Send your results"), el("p", {}, "Tap Copy, then paste it into a text, WhatsApp or email to the person who sent you this test."), copyBox(text), btn("Close", () => { dlg.close(); dlg.remove(); }, "link"));
    document.body.append(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }

  // ---------- email ----------
  function manualLink(code) { return location.href.split("#")[0] + "#r=" + code; }
  function emailCard() {
    const code = E.encode(S.answers, S.meta || {});
    const name = S.name || (S.meta && S.meta.name) || "";
    const input = el("input", { id: "email", class: "input", type: "email", autocomplete: "email", inputmode: "email", placeholder: "you@example.com", maxlength: "120" });
    const copy = CFG.ownerName && S.mode !== "view" ? el("input", { type: "checkbox", id: "copyowner" }) : null;
    const hp = el("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", class: "hp", "aria-hidden": "true" });
    const msg = el("p", { class: "small", role: "status" });
    const mailto = (to) => "mailto:" + encodeURIComponent(to) + "?subject=" + encodeURIComponent("My Know Me manual") + "&body=" + encodeURIComponent("My Know Me manual: " + manualLink(code) + "\n\nResults code: " + code);
    const go = btn("Email me my manual", async () => {
      const email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = "Please check the email address."; input.focus(); return; }
      if (!CFG.emailEndpoint) { location.href = mailto(email); msg.textContent = "Your mail app should open with a link to your manual. Tap Send to keep it."; return; }
      go.disabled = true; msg.textContent = "Sending...";
      try {
        const r = await fetch(CFG.emailEndpoint, { method: "POST", body: JSON.stringify({ v: C.version, email, name, code, copyOwner: !!(copy && copy.checked), website: hp.value }) });
        const j = await r.json().catch(() => ({}));
        if (!j.ok) throw new Error(j.error || "no reply");
        msg.textContent = "Sent to " + email + ". It can take a minute; check your spam folder too.";
      } catch (e) {
        go.disabled = false;
        msg.replaceChildren("That didn't go through (" + e.message + "). ", el("a", { href: mailto(email) }, "Send it from your own mail app instead"), ".");
      }
    }, "primary");
    return el("div", { class: "emailcard noprint" }, el("h2", {}, "Get your manual by email"),
      el("p", {}, "Type your email and we'll send you this manual. Nothing is stored."),
      el("label", { for: "email", class: "label" }, "Your email"), input,
      copy ? el("label", { class: "check" }, copy, " Also send a copy to " + CFG.ownerName + ", who shared this test") : null,
      hp, go, msg);
  }

  // ---------- start ----------
  const hash = location.hash || "";
  if (hash.startsWith("#r=")) {
    try { const d = E.decode(decodeURIComponent(hash.slice(3))); S = { name: d.m && d.m.name, answers: d.a, meta: d.m || {}, mode: "view" }; results(); }
    catch (e) { home(); }
  } else {
    const saved = load();
    if (saved && saved.done) { S = saved; results(); } else home();
  }
})();
