# v3 changelog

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
