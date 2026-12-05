# Know Me

A free personality test: 64 questions in six chapters, about 15 to 20 minutes on a phone. It uses pictures and everyday situations instead of long forms, and it ends with your own results: your personality style, your five traits and what they mean, how you decide, what drives you, how to work with other people, words you can use, and instructions you can give an AI so it talks to you the way you like.

| | |
|---|---|
| **Take the test** | https://jcason-sudo.github.io/know-me/ |
| **Download the test** | [know-me.html](https://github.com/jcason-sudo/know-me/releases/latest/download/know-me.html): one file that opens in any browser, even offline |
| **Download everything** | [know-me-main.zip](https://github.com/jcason-sudo/know-me/archive/refs/heads/main.zip): the test, its source, the mail sender and the research |
| **The research behind it** | [docs/SCIENCE-INDEX.md](docs/SCIENCE-INDEX.md): 64 studies, each with a link |

## What the test is like

Six short chapters, a picture on every screen:

1. **Warm-up.** Two quick picture picks.
2. **Everyday you.** Short lines like "I start talking with people I don't know." Tap true or not true, then how true. There is no middle answer.
3. **A day in your life.** Eight moments, from a meeting with no plan to a free Saturday. Pick what you would do.
4. **How you decide.** A few choices about choices.
5. **What matters.** Pick the card that matters most and the one that matters least.
6. **You and AI.** Pick the AI reply you would rather get.

You start by signing in with your first name and email. At the end your results open on the screen and are emailed to you, and you can print them or save them as a PDF. You can also ask a friend to describe you in ten pictures and see their view next to yours.

## Your answers and your privacy

- Your answers stay in your browser.
- When you finish, your answers (as a short code) and your email address go to the mail sender, which writes the email and sends it once. It keeps only a scrambled form of your address for six hours, so the same address can't be flooded with emails. Nothing else is stored.
- If you tick "Also send a copy", the person who shared the test gets a short summary and your results code. It starts unticked.
- Under 18? Take it with a parent's or guardian's help. The sign-in asks you to confirm that; it never asks your age.

## Run your own copy

### Just open it
Download [know-me.html](https://github.com/jcason-sudo/know-me/releases/latest/download/know-me.html) and open it in a browser. Everything works except email, which opens your own mail app instead.

### Put it on the web with GitHub Pages (about 5 minutes, free)
1. Click **Fork** at the top of this page.
2. In your copy, open **Settings > Pages**, pick the `main` branch and the `/ (root)` folder, and click **Save**.
3. After a minute, your test is live at `https://<your-name>.github.io/know-me/`.
4. To change who gets copies, edit `ownerName` in [src/config.js](src/config.js) and rebuild (below).

### Add email (about 10 minutes, free)
Follow [apps-script/SETUP.md](apps-script/SETUP.md). It sets up a small mail sender in your own Google account; a free Gmail account can send to about 100 people a day.

### Change the questions
Edit [src/content.js](src/content.js), then rebuild the one-file page:

```text
python src/build.py --endpoint <your mail sender address> --owner "<your name>" --out index.html
node src/tests/engine_test.js
```

[src/README.md](src/README.md) explains the scoring rules and the rules for writing questions.

## How it is built

| Folder | What it holds |
|---|---|
| `index.html` | The test, as one file with the pictures and font inside |
| `src/` | The source: questions (`content.js`), scoring and results (`engine.js`), email layout (`mail.js`), screens (`app.js`), pictures, tests |
| `apps-script/` | The free mail sender for Google Apps Script, with tests |
| `docs/` | The research index |
| `tools/` | Small scripts that rebuild `src/science.js` and `apps-script/Engine.gs` |

## Limits

Know Me is a pilot. It has not been tested against a large group of people yet, so scores are a first read, not a measurement. It describes tendencies; it is not a diagnosis, and it must not be used for hiring, promotion or reviews.

## License

MIT (see [LICENSE](LICENSE)). The pictures were made for this project and are covered by the same license.
