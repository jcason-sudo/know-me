# Know Me · fixed 45\n\nPilot.6 asks 45 questions using fixed-items.js. The report logic is in fixed45.js. The earlier 64-item content and engine remain available for pilot.5 codes and saved sessions. Use python build.py from this directory to build dist/know-me-45.html. The published build uses the user’s mail application. The optional tips stay out of the copy box until selected.\n\n## Historical pilot.5 notes\n\n# Know Me v3

The picture-and-scenario test (research: `../docs/SCIENCE-INDEX.md`, tags like [R44]).

## The test

One test of 64 questions, mixed (since 3.0-pilot.5, James 2026-12-05: no chapters, so no topic label changes how a question is read). The order is set by `ORDER` in `content.js`: the warm-up pairs first, the not-scored bonus last, never more than three questions of one kind in a row, and the questions about AI replies from question 25 on. Progress shows "Question N of 64". The `chapter` field stays as an internal tag for scoring.

| Kind (internal tag) | Screens | Format |
|---|---|---|
| Warm-up | 2 | Picture pairs (cross-check only) |
| Everyday | 26 | 15 "true for me" statements, 10 "would you usually do this?" pictures, 1 reading check |
| Day | 8 | "What would you do here?" scenes |
| Decide | 7 | Choices and one pair, each with an everyday example |
| Values | 5 | Most and least value cards |
| AI | 15 | 7 thinking-style statements (asked like the other statements), 4 reply picks and 4 settings that name AI in the question |
| Bonus | 1 | Tap six chores in order (not scored) |

Live: https://jcason-sudo.github.io/know-me/

Before the test: **Sign in to start** (first name, email, and a box for "18 or older, or a parent or guardian is helping me"; no age field). After the test: the results open on screen and are **emailed once, automatically** to that address (with an optional copy to the person who shared the test, ticked at sign-in). A link ending in `#r=KM3-...` opens the same results.

Also on the home screen: **Describe a friend** (ten picture questions about someone else, ends with a `KMF-` code) and **Open results from a code** (paste a `KM3-` code to see those results).

## Files

| File | What it does |
|---|---|
| `config.js` | Settings for one copy: who gets copies (`ownerName`) and the mail sender address (`emailEndpoint`) |
| `content.js` | Every screen: wording, pictures, trait keys, research tags. Edit questions here |
| `engine.js` | Scoring and the results text: the summary everyone sees first (headline, three rows, five parts) and the 13 sections behind "See every detail", including the AI instructions. Used by the app, the email and `tools/make_manual.js` |
| `mail.js` | Turns the results into the email, with the 305 Agentic logo (used by the mail sender in `../apps-script`) |
| `science.js` | Generated from `docs/SCIENCE-INDEX.md` by `python tools/build_science.py`. Do not edit |
| `app.js`, `style.css`, `index.html` | The screens and the look (white, slate and red, Public Sans) |
| `build.py` | Makes `dist/know-me-v3.html`, one file with pictures and font inside |
| `tests/` | `engine_test.js` (300 random answer sets, keying, coverage), `flow_test.py` (phone-size run through every screen, the results, send and the friend view) and `email_flow_test.py` (sign-in rules, the automatic email through the mail sender logic, sent once, and the `#r=` link) |

## Scoring rules

- Four answers on one screen, then Next (was two taps until 3.0-pilot.2): very true 3, a bit true 2, not really 1, not at all 0. Pictures: very likely 3, maybe 2, probably not 1, not at all 0. Reverse-worded items (`dir: -1`) are flipped (3 minus the answer). Ten of 25 trait items are reversed.
- A trait score is the average of its 3 statements and 2 pictures, on 0 to 3. Bands: 2.4 and up near the top, 1.8 above the middle, 1.2 near the middle, 0.6 below the middle, under 0.6 near the bottom.
- Scenarios: each answer carries one trait key (for example `{ E: 3 }`). The scenario average is shown as a cross-check ("points the same way" when within 1 point), never averaged into the trait score until the pilot shows the formats agree.
- Warm-up pairs are a cross-check only.
- Values: five rounds, each value shown twice; most +1, least -1. Top three are reported.
- Style map: outgoing = extraversion; change = (openness + 3 - planning) / 2. A score of 1.5 or more counts as outgoing or change. Within 0.3 of the line, the results name both styles ("Driven Organizer (close to Careful Planner)").
- Decision style: tags from K1, K2, K4 and K3, tallied; ties are reported as a mix.
- AI style: reply picks (AI1, AI3, AI6, AI8), need for cognition (AI2, AI9, AI15 reversed), need for closure (AI4, AI7 reversed, AI10), settings (AI11 to AI14). AI5 ("I'd rather get a short answer") is compared with the AI1 pick to spot a said-versus-picked gap.
- Quality notes: the reading check (Q01) answered as true; all everyday answers on one side; under 2.5 seconds a screen.

## Run, test, build

```text
python ../tools/build_science.py     # after editing docs/SCIENCE-INDEX.md
node tests/engine_test.js
python build.py
python tests/flow_test.py [screenshot-folder]
```

Open `index.html` in a browser to try the source directly (pictures load from `pictures/`).

## Rules for changing questions

1. Keep the wording plain (reading grade under 6) and run the humanizer score on the text.
2. Pictures show the situation, never the answer.
3. Each trait keeps 3 statements and 2 pictures, with some reversed. `tests/engine_test.js` checks this.
4. Bump `version` in `content.js` and add a line to `CHANGELOG.md`. A changed question means old codes may score differently.
