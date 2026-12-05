// Know Me v3: turns a person's results (from engine.js) into an email with inline styles and the 305 Agentic logo.
// Used by the mail sender (apps-script) and by the tests. Only template text and the
// person's cleaned first name go into the email, so the sender cannot be used to mail arbitrary text.
(function (root) {
  "use strict";
  const INK = "#23282D", SLATE = "#33484F", RED = "#C74634", SAND = "#F3F1ED", MUTED = "#5B6B70", LINE = "#D9D5CE";
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const txt = (s) => esc(s).replace(/\[(R\d+)\]/g, '<sup style="color:' + SLATE + ';font-size:11px">$1</sup>');
  const P = 'style="margin:0 0 12px;font-size:16px;line-height:1.5;color:' + INK + '"';

  function cleanName(n) { return String(n || "").replace(/[^A-Za-zÀ-ɏ .'-]/g, "").trim().slice(0, 40); }

  function block(b) {
    switch (b.type) {
      case "lead": return '<p style="margin:0 0 12px;font-size:18px;line-height:1.45;color:' + INK + '">' + txt(b.text) + "</p>";
      case "p": return "<p " + P + ">" + (b.label ? "<b>" + esc(b.label) + "</b> " : "") + txt(b.text) + "</p>";
      case "note": return '<p style="margin:0 0 12px;font-size:14px;color:' + MUTED + '">' + txt(b.text) + "</p>";
      case "h3": return '<h3 style="margin:22px 0 6px;font-size:17px;color:' + SLATE + '">' + esc(b.text) + "</h3>";
      case "callout": return '<p style="margin:10px 0 14px;padding:10px 14px;background:' + SAND + ";border-left:4px solid " + RED + ';font-size:15px;color:' + INK + '"><b>' + esc(b.label) + ":</b> " + txt(b.text) + "</p>";
      case "bullets": return (b.label ? "<p " + P + "><b>" + esc(b.label) + "</b></p>" : "") + '<ul style="margin:0 0 12px;padding-left:20px;font-size:15px;color:' + INK + '">' + b.items.map((x) => '<li style="margin:4px 0">' + txt(x) + "</li>").join("") + "</ul>";
      case "table": return '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:8px 0 14px;font-size:14px">' +
        "<tr>" + b.head.map((h) => '<th align="left" style="background:' + SLATE + ';color:#fff;padding:7px 9px;font-size:12px;text-transform:uppercase">' + esc(h) + "</th>").join("") + "</tr>" +
        b.rows.map((r, i) => "<tr>" + r.map((c, j) => '<td valign="top" style="padding:7px 9px;border-bottom:1px solid ' + LINE + ";" + (i % 2 ? "background:" + SAND + ";" : "") + 'color:' + INK + '">' + (j === 0 ? "<b>" + txt(c) + "</b>" : txt(c)) + "</td>").join("") + "</tr>").join("") + "</table>";
      case "bars": return '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:8px 0 14px;font-size:14px">' + b.items.map((x, i) => {
        const w = Math.max(2, Math.min(100, Math.round((x.value / 3) * 100)));
        return '<tr><td style="padding:4px 8px 4px 0;width:38%;color:' + INK + '">' + esc(x.label) + '</td><td style="padding:4px 0"><div style="background:' + SAND + ';height:12px;border-radius:6px"><div style="width:' + w + "%;height:12px;border-radius:6px;background:" + (i === b.items.length - 1 ? RED : SLATE) + '"></div></div></td><td style="padding:4px 0 4px 8px;width:36px;text-align:right"><b>' + Number(x.value).toFixed(1) + "</b></td></tr>";
      }).join("") + "</table>";
      case "kpi": return "<p " + P + ">" + b.items.map((x, i) => (i ? " · " : "") + "<b>" + esc(x.value) + "</b>").join("") + "</p>";
      case "map": return "";
      case "ai": return '<div style="background:' + SAND + ';padding:10px 14px;margin:8px 0 14px;font-size:15px;color:' + INK + '">' + b.lines.map((l) => esc(l)).join("<br>") + "</div>";
      case "steps": return '<ol style="margin:0 0 12px;padding-left:22px;font-size:15px;color:' + INK + '">' + b.items.map(([h, t]) => '<li style="margin:4px 0"><b>' + esc(h) + ".</b> " + txt(t) + "</li>").join("") + "</ol>";
      case "refs": return '<ul style="margin:0;padding-left:0;list-style:none;font-size:13px;color:' + INK + '">' + b.items.map((r) => '<li style="margin:6px 0"><b>' + esc(r.id) + "</b> " + esc(r.finding) + " " + (r.url ? '<a href="' + esc(r.url) + '" style="color:' + SLATE + '">' + esc(r.cite) + "</a>" : esc(r.cite)) + "</li>").join("") + "</ul>";
      default: return "";
    }
  }

  const LOGO_URL = "https://jcason-sudo.github.io/know-me/assets/305agentic-logo.png";
  const TRAIT_KEYS = ["E", "O", "A", "S", "C"];

  // results: from KnowMe3Engine.manual(); opts: { name, link, logo }
  function render(results, opts = {}) {
    const name = cleanName(opts.name);
    const link = opts.link || "";
    const w = results.welcome || { greeting: "Hey" + (name ? " " + name : "") + ", thank you for taking the test.", intro: "Here are your results.", style: "", styleLine: "", strengths: [], values: [] };
    const t = (results.profile && results.profile.traits) || {};
    const names = { E: "Time with people", O: "Trying new things", A: "Listening and making room", S: "Handling everyday stress", C: "Planning and follow-through" };
    const subject = (name ? name + ", here are" : "Here are") + " your Know Me results";
    const chip = (x, bg) => '<span style="display:inline-block;margin:0 6px 6px 0;padding:5px 12px;border-radius:999px;background:' + bg + ";color:" + INK + ';font-size:14px;font-weight:700">' + esc(x) + "</span>";
    const bars = '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:16px 0 6px;font-size:15px">' + TRAIT_KEYS.filter((k) => t[k] && t[k].core != null).map((k) => {
      const v = t[k].core, wd = Math.max(3, Math.min(100, Math.round((v / 3) * 100)));
      return '<tr><td style="padding:5px 10px 5px 0;width:44%;color:' + INK + '">' + names[k] + '</td><td style="padding:5px 0"><div style="background:' + SAND + ';height:10px;border-radius:5px"><div style="width:' + wd + "%;height:10px;border-radius:5px;background:" + RED + '"></div></div></td><td style="padding:5px 0 5px 10px;width:34px;text-align:right;color:' + INK + '"><b>' + v.toFixed(1) + "</b></td></tr>";
    }).join("") + "</table>";
    const hero = '<p style="margin:0 0 6px;font-size:24px;line-height:1.25;font-weight:800;color:' + INK + '">' + esc(w.greeting) + "</p>" +
      '<p style="margin:0 0 16px;font-size:17px;line-height:1.5;color:' + SLATE + '">' + esc(w.intro) + "</p>" +
      (w.style ? '<div style="background:' + SLATE + ';border-radius:16px;padding:18px 18px 12px;margin:0 0 4px">' +
        '<p style="margin:0 0 4px;color:#F2B8AE;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">Your personality style</p>' +
        '<p style="margin:0 0 6px;color:#fff;font-size:26px;line-height:1.2;font-weight:800">' + esc(w.style) + "</p>" +
        '<p style="margin:0 0 12px;color:#E6ECEE;font-size:16px">' + esc(w.styleLine) + ".</p>" +
        '<p style="margin:0 0 4px;color:#C9D3D6;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">Top strengths</p><div>' + w.strengths.map((x) => chip(x, "#fff")).join("") + "</div>" +
        (w.values.length ? '<p style="margin:6px 0 4px;color:#C9D3D6;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">What drives you</p><div>' + w.values.map((x) => chip(x, SAND)).join("") + "</div>" : "") +
        "</div>" : "") + bars +
      '<p style="margin:0 0 18px;font-size:13px;color:' + MUTED + '">Each trait is your average on a 0 to 3 scale. ' + esc(w.firstRead || "") + '</p>';
    const button = link ? '<p style="margin:0 0 22px"><a href="' + esc(link) + '" style="display:inline-block;background:' + RED + ';color:#fff;text-decoration:none;padding:13px 20px;border-radius:12px;font-weight:800;font-size:16px">See your full results online</a></p>' : "";
    const html = '<!DOCTYPE html><html><body style="margin:0;padding:0;background:#F6F5F2">' +
      '<div style="max-width:640px;margin:0 auto;padding:20px 12px;font-family:Public Sans,Segoe UI,Helvetica,Arial,sans-serif">' +
      '<div style="background:#fff;border-radius:18px;padding:22px 20px 18px">' +
      '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 18px;border-bottom:1px solid ' + LINE + '"><tr><td style="padding:0 0 12px"><img src="' + esc(opts.logo || LOGO_URL) + '" width="134" height="32" alt="305 Agentic" style="display:block;border:0;height:32px;width:134px"></td>' +
      '<td align="right" style="padding:0 0 12px;color:' + MUTED + ';font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">Know Me results</td></tr></table>' +
      hero + button +
      results.sections.filter((s) => s.id !== "answers").map((s, i) => '<h2 style="margin:26px 0 10px;padding-top:12px;border-top:1px solid ' + LINE + ';font-size:20px;line-height:1.3;color:' + INK + '"><span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;border-radius:14px;background:' + RED + ';color:#fff;font-size:14px;margin-right:8px">' + (i + 1) + "</span>" + esc(s.title) + "</h2>" + s.blocks.map(block).join("")).join("") +
      '<p style="margin:22px 0 0;font-size:15px;color:' + INK + '">Your answers, question by question, are listed in your full results online.</p>' +
      (button ? '<div style="margin-top:22px">' + button + "</div>" : "") +
      "</div>" +
      '<p style="margin:16px 8px 0;font-size:12px;line-height:1.5;color:' + MUTED + '">You got this email because you took the Know Me personality test and gave this address. Know Me is a free pilot test by 305 Agentic, Miami: a first read of your tendencies, not a diagnosis, and not for hiring decisions. We keep no copy of your answers. Questions: admin@305agentic.com</p>' +
      "</div></body></html>";
    const text = [w.greeting, "", w.intro, "", w.style ? "Your personality style: " + w.style : "", w.strengths.length ? "Top strengths: " + w.strengths.join(", ") : "", w.values.length ? "What drives you: " + w.values.join(", ") : "", "",
      ...TRAIT_KEYS.filter((k) => t[k] && t[k].core != null).map((k) => names[k] + ": " + t[k].core.toFixed(1) + " of 3"), "",
      link ? "See your full results online: " + link : "", "", "Know Me is a free pilot test by 305 Agentic: a first read, not a diagnosis."].join("\n");
    return { subject, html, text };
  }

  // Short note for the person who shared the test (only when the test-taker ticked the box).
  function ownerNote(manual, opts = {}) {
    const p = manual.profile, name = cleanName(opts.name) || "Someone";
    const lines = [name + " finished Know Me and asked for a copy to go to you.", "", "Style: " + (p.style.label || p.style.name)];
    ["E", "O", "A", "S", "C"].forEach((k) => { const t = p.traits[k]; if (t && t.core != null) lines.push(k + ": " + t.core.toFixed(1) + " (" + t.band.label + ")"); });
    lines.push("", "Results code (paste into \"Open results from a code\" on the test page):", opts.code || "");
    if (opts.link) lines.push("", "Open their results: " + opts.link);
    return { subject: "Know Me results: " + name, text: lines.join("\n") };
  }

  const api = { render, ownerNote, cleanName };
  if (typeof module === "object" && module.exports) module.exports = api; else root.KnowMe3Mail = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
