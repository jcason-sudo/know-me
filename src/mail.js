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
      case "callout": return '<p style="margin:10px 0 14px;padding:12px 14px;background:' + SAND + ';border-radius:10px;font-size:15px;color:' + INK + '"><b style="color:#B23D2E">' + esc(b.label) + ":</b> " + txt(b.text) + "</p>";
      case "points": return '<ul style="margin:0 0 12px;padding-left:20px;font-size:16px;line-height:1.55;color:' + INK + '">' + b.items.map((x) => '<li style="margin:0 0 12px"><b>' + esc(x.b) + "</b>" + (x.t ? " " + txt(x.t) : "") + (x.fix ? '<br><b style="color:' + RED + '">Try this:</b> ' + txt(x.fix) : "") + "</li>").join("") + "</ul>";
      case "pairs": return '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 12px;font-size:16px;line-height:1.5">' + b.items.map((x, i) => '<tr><td style="padding:10px 0;' + (i ? "border-top:1px solid " + LINE + ";" : "") + 'color:' + INK + '"><b style="display:block;color:' + SLATE + '">' + esc(x.b) + "</b>" + txt(x.t) + "</td></tr>").join("") + "</table>";
      case "prompts": return (b.label ? "<p " + P + "><b>" + esc(b.label) + "</b></p>" : "") + '<ul style="margin:0 0 12px;padding-left:20px;font-size:15px;color:' + INK + '">' + b.items.map((x) => '<li style="margin:4px 0">\u201c' + esc(x) + "\u201d</li>").join("") + "</ul>";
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

  // results: from KnowMe3Engine.manual(); opts: { name, link, logo }
  // The email is the summary page (Example A, James 2026-12-05) with all five parts open,
  // and two buttons that open the full detail and the AI page online.
  function render(results, opts = {}) {
    const name = cleanName(opts.name);
    const link = opts.link || "";
    const u = results.summary;
    const subject = (name ? name + ", here are" : "Here are") + " your Know Me results";
    const greeting = "Hey" + (name ? " " + name : "") + ", thank you for taking the test. Here's what your answers say about you.";
    const btn = (href, label, primary) => '<a href="' + esc(href) + '" style="display:inline-block;margin:0 8px 10px 0;padding:13px 18px;border-radius:10px;font-weight:800;font-size:16px;text-decoration:none;' + (primary ? "background:" + RED + ";color:#fff;border:2px solid " + RED : "background:#fff;color:" + SLATE + ";border:2px solid " + SLATE) + '">' + esc(label) + "</a>";
    const buttons = link ? '<p style="margin:22px 0 8px">' + btn(link + "&v=ai", "Use my results with AI", true) + btn(link + "&v=detail", "See every detail", false) + "</p>" : "";
    let body = "", textBody = [];
    if (u) {
      body = '<p style="margin:0 0 6px;font-size:17px;line-height:1.5;color:' + SLATE + '">' + esc(greeting) + "</p>" +
        (u.warn ? block({ type: "callout", label: "Before you read", text: u.warn }) : "") +
        '<p style="margin:0 0 10px;font-size:28px;line-height:1.15;font-weight:800;color:' + INK + '">' + esc(u.headline) + "</p>" +
        '<p style="margin:0 0 16px;font-size:17px;line-height:1.55;color:' + INK + '">' + esc(u.lead) + "</p>" +
        '<div style="background:' + SAND + ';border-radius:14px;padding:16px 16px 4px;margin:0 0 6px">' + u.rows.map((r) => '<p style="margin:0 0 2px;font-size:15px;font-weight:800;color:' + SLATE + '">' + esc(r.label) + '</p><p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:' + INK + '">' + esc(r.text) + "</p>").join("") + "</div>" +
        buttons +
        u.parts.map((p) => '<h2 style="margin:24px 0 8px;padding-top:14px;border-top:1px solid ' + LINE + ';font-size:20px;line-height:1.3;color:' + INK + '">' + esc(p.title) + "</h2>" + p.blocks.map(block).join("")).join("") +
        buttons +
        '<p style="margin:14px 0 0;font-size:14px;line-height:1.5;color:' + MUTED + '">' + esc(u.firstRead) + "</p>";
      const plain = (b) => b.type === "points" ? b.items.map((x) => "- " + x.b + (x.t ? " " + x.t : "") + (x.fix ? " Try this: " + x.fix : "")) : b.type === "pairs" ? b.items.map((x) => "- " + x.b + ": " + x.t) : [b.text || ""];
      textBody = [greeting, "", u.headline, u.lead, "", ...u.rows.map((r) => r.label + ": " + r.text), "",
        ...u.parts.flatMap((p) => [p.title.toUpperCase(), ...p.blocks.flatMap(plain), ""]),
        link ? "Use my results with AI: " + link + "&v=ai" : "", link ? "See every detail: " + link + "&v=detail" : "", "", u.firstRead];
    } else {
      body = '<p style="margin:0 0 12px;font-size:17px;color:' + INK + '">' + esc(greeting) + "</p>" + results.sections.map((s) => s.blocks.map(block).join("")).join("") + buttons;
      textBody = [greeting, "", link ? "See your results: " + link : ""];
    }
    const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#F6F5F2">' +
      '<div style="max-width:640px;margin:0 auto;padding:20px 12px;font-family:Public Sans,Segoe UI,Helvetica,Arial,sans-serif">' +
      '<div style="background:#fff;border-radius:18px;padding:22px 20px 20px">' +
      '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 18px;border-bottom:1px solid ' + LINE + '"><tr><td style="padding:0 0 12px"><img src="' + esc(opts.logo || LOGO_URL) + '" width="134" height="32" alt="305 Agentic" style="display:block;border:0;height:32px;width:134px"></td>' +
      '<td align="right" style="padding:0 0 12px;color:' + MUTED + ';font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">Know Me results</td></tr></table>' +
      body + "</div>" +
      '<p style="margin:16px 8px 0;font-size:13px;line-height:1.5;color:' + MUTED + '">You got this email because you took the Know Me personality test and gave this address. Know Me is a free pilot test by 305 Agentic, Miami: a first read of your tendencies, not a diagnosis, and not for hiring decisions. We keep no copy of your answers. Questions: admin@305agentic.com</p>' +
      "</div></body></html>";
    const text = textBody.concat(["", "Know Me is a free pilot test by 305 Agentic: a first read, not a diagnosis."]).join("\n");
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
