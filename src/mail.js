// Know Me v3: turns a manual (from engine.js) into an email with inline styles.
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

  // manual: from KnowMe3Engine.manual(); opts: { name, link, ownerName }
  function render(manual, opts = {}) {
    const name = cleanName(opts.name);
    const link = opts.link || "";
    const subject = (name ? name + ", your" : "Your") + " Know Me manual";
    const intro = (name ? "Hi " + esc(name) + "," : "Hi,") + " here is the personal manual from your Know Me test. Each tag like <sup>R4</sup> points to a study listed at the end.";
    const html = '<!DOCTYPE html><html><body style="margin:0;padding:0;background:#fff">' +
      '<div style="max-width:640px;margin:0 auto;padding:20px 18px;font-family:Public Sans,Segoe UI,Helvetica,Arial,sans-serif">' +
      '<p style="margin:0 0 4px;color:' + RED + ';font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase">Know Me</p>' +
      '<h1 style="margin:0 0 12px;font-size:24px;line-height:1.2;color:' + INK + '">' + esc(manual.title) + "</h1>" +
      "<p " + P + ">" + intro + "</p>" +
      (link ? '<p style="margin:0 0 18px"><a href="' + esc(link) + '" style="display:inline-block;background:' + SLATE + ';color:#fff;text-decoration:none;padding:11px 16px;border-radius:10px;font-weight:700">Open your manual with pictures and the style map</a></p>' : "") +
      manual.sections.map((s, i) => '<h2 style="margin:26px 0 8px;padding-top:8px;border-top:2px solid ' + SLATE + ';font-size:20px;color:' + INK + '">' + (i + 1) + ". " + esc(s.title) + "</h2>" + s.blocks.map(block).join("")).join("") +
      '<p style="margin:26px 0 0;font-size:13px;color:' + MUTED + '">You got this email because you asked for your Know Me results. Know Me is a pilot test: a first read, not a diagnosis, and not for hiring decisions. Nothing else was sent or stored.</p>' +
      "</div></body></html>";
    const traitsBlock = (manual.sections.find((s) => s.id === "traits") || { blocks: [] }).blocks.find((b) => b.type === "bars");
    const aiBlock = (manual.sections.find((s) => s.id === "ai") || { blocks: [] }).blocks.find((b) => b.type === "ai");
    const text = [manual.title, "", (name ? "Hi " + name + ", here" : "Here") + " is the summary of your Know Me manual.", "",
      ...(traitsBlock ? traitsBlock.items.map((x) => x.label + ": " + Number(x.value).toFixed(1) + " of 3") : []), "",
      ...(aiBlock ? ["Instructions for an AI:", ...aiBlock.lines.map((l) => "- " + l), ""] : []),
      link ? "Open your full manual: " + link : "", "", "Know Me is a pilot test: a first read, not a diagnosis."].join("\n");
    return { subject, html, text };
  }

  // Short note for the person who shared the test (only when the test-taker ticked the box).
  function ownerNote(manual, opts = {}) {
    const p = manual.profile, name = cleanName(opts.name) || "Someone";
    const lines = [name + " finished Know Me and asked for a copy to go to you.", "", "Style: " + (p.style.label || p.style.name)];
    ["E", "O", "A", "S", "C"].forEach((k) => { const t = p.traits[k]; if (t && t.core != null) lines.push(k + ": " + t.core.toFixed(1) + " (" + t.band.label + ")"); });
    lines.push("", "Results code (rebuild the Word manual with tools/make_manual.js):", opts.code || "");
    if (opts.link) lines.push("", "Open the manual: " + opts.link);
    return { subject: "Know Me results: " + name, text: lines.join("\n") };
  }

  const api = { render, ownerNote, cleanName };
  if (typeof module === "object" && module.exports) module.exports = api; else root.KnowMe3Mail = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
