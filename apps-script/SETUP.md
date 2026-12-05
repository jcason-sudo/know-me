# Set up the free mail sender (about 10 minutes)

The mail sender is a small Google Apps Script web app that runs under your Google account. The test page sends it the person's email address and their results code. It rebuilds the manual from the code and emails it. It only ever sends the Know Me template, so nobody can use it to send their own text from your account.

## Steps

1. Open https://script.google.com and click **New project**. Name it **Know Me mailer**.
2. Click the gear (**Project Settings**) and tick **Show "appsscript.json" manifest file in editor**.
3. Back in the editor (**<>**):
   - Open `appsscript.json` and replace everything with the contents of [appsscript.json](appsscript.json).
   - Open `Code.gs` and replace everything with the contents of [Code.gs](Code.gs).
   - Click **+ > Script**, name it `Engine`, and paste the contents of [Engine.gs](Engine.gs).
   - Click **Save**.
4. In **Project Settings > Script properties**, add:
   - `PAGE_URL` = the address of your test page, for example `https://<your-name>.github.io/know-me/`
   - optional: `DAILY_CAP` (default 30 results a day) and `OWNER_COPY` = `off` to stop copies to you.
5. Click **Deploy > New deployment**, choose the type **Web app**, and set:
   - **Execute as:** Me
   - **Who has access:** Anyone
   Click **Deploy**, then **Authorize access**. Google warns that the app isn't verified, because it is your own script: click **Advanced > Go to Know Me mailer** and allow it to send email as you.
6. Copy the **Web app URL** (it ends in `/exec`). Open it in a browser: it should show `{"ok":true,"service":"know-me-mailer",...}`.
7. Put the URL in the page: `python src/build.py --endpoint <the /exec URL> --out index.html`, then commit `index.html`.

## Good to know

- Emails come from your Gmail address, with the name "Know Me".
- A free Gmail account can send to about 100 people a day, and a result with a copy to you counts as 2. The default cap of 30 results a day leaves room for your own email. The script also checks Google's remaining quota before each send.
- Each address gets at most 3 emails in 6 hours. Only a scrambled form of the address is kept, for those 6 hours.
- After you change `Code.gs` or `Engine.gs`, use **Deploy > Manage deployments > Edit > New version**, so the same URL keeps working.
- Test it without Google: `node apps-script/test_mailer.js`.
