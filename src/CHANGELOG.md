# v3 changelog

## 3.0-pilot.5, 2026-12-05

A tester asked "AI?" on general questions such as "Unclear plans make me uneasy" because they sat in the "You and AI" chapter. James: "just make 1 test with all the questions. Apply the fixes and push them to live test."

- **One test, no chapters.** The 64 questions are mixed (`ORDER` in content.js): warm-up pairs first, bonus last, never more than three of one kind in a row. No chapter screens; progress shows "Question N of 64". The seven thinking-style statements sit among the other "Think about the last month" statements. The questions about AI replies start at question 25 and name AI in the question itself.
- **Tester's wording fixes:** pairs say "Both may fit. Pick the one you'd choose more often."; the party pair offers "Find one friend for a quiet talk" (was "over coffee"); pictures ask "Would you usually do this?"; the day-out picture asks "Would you be the one who suggests?" and the copier picture "Would you be the calm one?"; the meeting scene is a volunteer group planning a neighborhood event; the decision questions give everyday examples (a big purchase, a trip, a job change; moving or leaving a job; a short class or a full course; a purchase or a project).
- The scene time labels ("Morning") and the "Round 1 of 5" label above the values cards are gone (the round now sits in the line under the question). The home screen's small label above the heading is gone.
- Anyone halfway through an older version picks up at their first unanswered question, with a note that the questions improved and their answers are saved.
- Scores do not change: they are worked out by question id, not order.
- Second opinion (DeepSeek on Foundry): go with changes. Taken: the updates question no longer reads as people against AI; a concrete example in the cheap-or-bigger-payoff question; the AI reply questions moved later; the resume note.

## 3.0-pilot.4, 2026-12-05

James picked Example A from docs/RESULTS-LAYOUT-IDEAS.md: "send this result to people who take the test", and make "Use my results with AI" and "See every detail" open fuller pages.

- **Results open on a summary** (about 3 phone screens, was 35): a thank-you, "You're a Driven Organizer", one line on what it means, then three rows (Where you shine / What to watch / What gets your best work) and five parts that open in place: Why you're like this, What you're good at, What's harder for you, You and other people, What drives you.
- **Every strength comes with proof** from the person's own answers (their strongest matching scene choice, or a strong statement answer), and says so when the scenes point the other way. Every flip side ends with "Try this". Built for any answers, not just the sample: 300 random answer sets pass.
- **"See every detail"** opens the full 13-section report. **"Use my results with AI"** opens a page with the instructions and Copy button, three task prompts, five steps, six first questions each with Copy, where to paste in Claude, ChatGPT, Gemini and Copilot, a note on sharing the PDF, and the studies behind the lines. The phone's back button returns to the summary.
- **The email is the summary** with all five parts open and the same two buttons, which open the page on the AI view or every detail (`#r=<code>&v=ai`, `&v=detail`). It is now about 14 KB (was 69 KB).
- **Printing** opens all five parts.
- New reference R65 (Vukasović and Bratko 2015, heritability about 40%).
- Impeccable: the side bar on "Try this" boxes, the small label above the style name and the 11 px text are gone. The detector finds nothing on the summary, detail or AI pages.
- Second opinion (DeepSeek on Foundry): go with changes. Taken: no "than most people" claims, since there are no norms yet. Rejected: a report link (the email already names admin@305agentic.com), a sign-in consent line (sign-in already says the email is used only to send results), and a worry that the email links fail on another device (the results code is in the link, and the test opens it in a fresh browser).

## 3.0-pilot.3, 2026-12-05

- Later still: research on how other tests present results, and three example layouts (A five-minute read, B strength and its catch, C how to work with me), recorded in docs/RESULTS-LAYOUT-IDEAS.md. Waiting for James to pick a direction; no change to the test yet.
- Later the same day: the "Your answers, question by question" section is removed again (James: only the styles and personality are needed). Results now have 13 sections.

James's brief: no "manual"; results written from the person's side, opening with a thank-you; sign in with email at the start so results are emailed automatically; the 305 Agentic logo; a polished look.

- **Sign in to start:** first name and email are required before the test (and before "Describe a friend"). No age field (James: no reason to ask). One required box instead: "I'm 18 or older, or a parent or guardian is helping me", because an email from a child needs a parent's OK.
- **Results are emailed once, automatically,** to the sign-in address when the test ends. The page shows "Done! Your results are on their way". With no mail sender set up, it offers a mail-app link instead. Results also open on the screen either way.
- **Results, not a manual:** the page and email open with "Hey Sam, thank you for taking the test. Here are your results. This is what they say about you, and how they read your strengths, your style and what drives you." Then a style card (style, one-line description, top strengths, what drives you) and five trait bars. James's draft said "classifies your skills and background"; the test measures tendencies, not skills or background, so the line says strengths, style and what drives you.
- **New section names:** What your answers show, The science in two minutes, Your five traits up close, You in everyday moments, How you make decisions, What drives you, Your style with other people, Words that work for you, Your AI instructions, Make these results yours, How accurate this is, The research behind it.
- **305 Agentic logo** on the home screen, the results page header and footer, and the email (PNG served from the live site, because email apps block SVG). Email sender name: "Know Me by 305 Agentic".
- **Two new sections** (James: the results must show how to fill in the AI forms and pass them to Claude, and reflect every question and answer):
  - "Use your results with Claude and other AIs": five steps (save the instructions once, add a line about your life now, give the full PDF to a Claude or ChatGPT project, start with a check, keep it current) and where to paste in Claude, ChatGPT, Gemini and Copilot (menu paths checked against the vendors' help pages, 2026-12-05).
  - "Your answers, question by question": all 64 questions in words, grouped by chapter, with the answer given or "Skipped". On the page and in the Word file; the email points to it online to stay under Gmail's 102 KB clipping limit.
- Review of the Word results (Kimi K3.1 Pro on Foundry, 6,130 tokens), go with changes, all three taken:
  - Overtrust: a "first read" line now sits under the trait bars on the page, in the email and on the Word file's first page.
  - Privacy: the "give it the full PDF" step now says the file holds every answer, to add it only to an AI account you trust, and that the instructions box alone is enough for everyday use.
  - The AI box no longer says both "answer first, short reason" and "show your thinking"; one depth line is written from both answers.
- Word file (`tools/make_manual.js`): opens with the same thank-you and an at-a-glance list, says "results" throughout, saves as "<Name> - Know Me results.docx", and puts the 305 Agentic logo in the page header (`tools/add_logo.py`).
- Review (DeepSeek on Foundry, 1,213 tokens), go with changes:
  - Fixed: the footer now says plainly that the results code carries your answers in coded form.
  - Rejected: have the mail sender check the 18-or-parent box. Anyone can set that flag, so a server check adds no protection. Plus: one more record. Minus: more code for no gain.
  - Noted: deliverability. Send the first test to one non-Gmail address and check SPF and DKIM for 305agentic.com.
  - Rejected (already covered): "what if the sender is down". The results stay on screen and the page offers the mail-app link.

## 3.0-pilot.2, 2026-12-05

- **Every question: tap an answer, then Next.** James took the test and got stuck: after "True for me", a second row ("Very true / A bit true") appeared under the first and looked like the same row, so it seemed nothing happened, and other screens jumped ahead on a single tap. Now a tap only marks the answer (it stays highlighted, also when you go back), and a Next button, always in reach at the bottom of the screen, moves on. James asked for the Next button.
- **True/false and picture questions show all four answers at once** (very true, a bit true, not really, not at all; pictures: very likely, maybe, probably not, not at all). James picked this over keeping two steps plus Next. Scores are unchanged (3, 2, 1, 0) and there is still no middle answer. Trade-off: the two-step "branching" method [R38], [R39] is dropped; four fully labelled options sit in the range where reliability levels off [R40].
- Reading check now says "tap Not at all".
- **Borderline styles are named as borderline.** A result within 0.3 of a line on the style map now reads "Driven Organizer (close to Careful Planner)" in the summary, the email and the manual's snapshot, instead of "you lean outgoing" for a time-with-people score of 1.6 that was the person's lowest trait. Found on the first real result (James's tester, 2026-12-05).

- Home screen: "Know Me personality test", and the time now says 64 questions, about 15 to 20 minutes (was "about 12 minutes"). James found 12 minutes too short. The old figure came from v1's pace of about 12 seconds per simple statement; v3 has scenarios, best-and-worst picks and message replies that take longer. Estimate by format: about 15 to 16 minutes plus reading. The page records real time per person (`meta.seconds`), so the first pilot results will confirm it.

## 3.0-pilot.1 + email, 2026-12-05

- Results page: "Get your manual by email" box, with an optional copy to the person who shared the test (`config.js`); the copy box starts unticked. Without a mail sender it opens the person's own mail app.
- New mail sender for Google Apps Script (`../apps-script`): rebuilds the manual from the results code, so only template text is ever sent; 3 emails per address per 6 hours, a daily cap, a hidden trap field for bots; stores only a scrambled address for 6 hours.
- Links ending in `#r=KM3-...` open that manual (used by the email button).
- Public copy: `tools/build_public.py` builds github.com/jcason-sudo/know-me (MIT).
- Review (DeepSeek on Foundry, 1,101 tokens), go with changes:
  - Fixed: the "send a copy" box starts unticked, so nobody's results go to a third party by default.
  - Fixed: the daily cap is 30 results (each with a copy counts as 2 against Gmail's ~100 a day).
  - Rejected: "the mail-app fallback leaks the code". It opens the person's own mail app with their own results; nothing leaves their device unless they press Send. Plus of disabling it: one path less. Minus: no way to keep the manual when the sender is down.
  - Noted: emails come from a personal Gmail address and may land in spam for some providers; test with one non-Gmail address.

## 3.0-pilot.1, 2026-12-04

- First build of the approved v3 design (`docs/V3-PROPOSAL.md`).
- 64 screens in six chapters plus a bonus: two-tap statements, "would you do this?" pictures, picture pairs, scenarios, most-and-least value cards, AI reply picks, settings and an unscored to-do order task.
- The results page is the personal manual (12 parts, with research tags and a science index), built by the same engine that `tools/make_manual.js` uses for the Word version.
- Send my results (text plus a `KM3-` code), print or save as PDF, describe a friend (`KMF-` code) and add a friend's view.
- Review (DeepSeek on Foundry, 2,219 tokens), go with changes:
  - Fixed: scenario answers now carry one trait key each, so the cross-check is clean.
  - Fixed: "I'd rather get a short answer" no longer counts toward need for cognition; a new reversed item (AI15) does. AI5 is kept for the said-versus-picked check.
  - Fixed: scores within 0.3 of a style line get a note that a neighboring style may fit.
  - Rejected: "the style split gives 0.75 to 2.25 and ties are undefined". The change score runs 0 to 3 and 1.5 or more counts as change. Plus of changing: none. Minus: none; the rule is now written in `v3/README.md`.
  - Rejected: "the reading check could flag a fast teen as invalid". It only adds a line to the accuracy table; nothing is thrown out. Plus of a retry screen: fewer flags. Minus: one more screen and a test that feels like a quiz.
- Red team of the generated manual (Kimi K3.1 Pro on Foundry, 6,634 tokens), go with changes:
  - Fixed: the style line and value lines no longer state identity as fact ("your answers place you in the ... corner", "may drain you"), and the snapshot asks the reader to check both scores with people who know them.
  - Fixed: answer-quality problems now show as a "Read this first" box at the top of the manual, with an offer to retake.
  - Fixed: the friend view no longer calls gaps under one point noise; it says small gaps may be chance and are something to talk about.
  - Rejected for now: block the manual when a quality check fails. Plus: fewer weak profiles. Minus: the person gets nothing after 12 minutes. The top warning covers it.
  - Next, not done: a "doesn't fit" button per section that feeds back into the manual. Plus: better accuracy and pilot data. Minus: more screens and code; worth adding after the 10-person timing test.
