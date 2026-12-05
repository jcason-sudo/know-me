// Know Me mail sender: a Google Apps Script web app (free, runs under your Google account).
// The test page posts { email, name, code, copyOwner }. This script rebuilds the results from the
// results code with the same engine as the page (Engine.gs) and emails it. Only template text and a
// cleaned first name go into the email, so nobody can use it to send their own text from your account.
//
// Script properties (Project Settings > Script properties):
//   PAGE_URL   public address of the test page, used for the "see your full results" button (required for links)
//   DAILY_CAP  most results emails per day (default 30; a free Gmail account can send to about 100 people a day,
//              and each result with a copy to you counts as 2)
//   OWNER_COPY set to "off" to stop copies to you

function settings_() {
  const p = PropertiesService.getScriptProperties();
  return {
    pageUrl: p.getProperty('PAGE_URL') || '',
    dailyCap: Number(p.getProperty('DAILY_CAP') || 30),
    ownerCopy: p.getProperty('OWNER_COPY') !== 'off'
  };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function hash_(s) {
  const d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(d).slice(0, 24);
}

function decode_(code) {
  const m = String(code || '').match(/KM3-([A-Za-z0-9_-]{20,8000})/);
  if (!m) throw new Error('no code');
  let b = m[1];
  while (b.length % 4) b += '=';
  const text = Utilities.newBlob(Utilities.base64DecodeWebSafe(b)).getDataAsString('UTF-8');
  return JSON.parse(text);
}

function encode_(answers, meta) {
  const json = JSON.stringify({ v: KnowMe3Content.version, a: answers, m: meta });
  return 'KM3-' + Utilities.base64EncodeWebSafe(Utilities.newBlob(json).getBytes()).replace(/=+$/, '');
}

function doGet() {
  return json_({ ok: true, service: 'know-me-mailer', version: KnowMe3Content.version });
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.website) return json_({ ok: true });                       // hidden trap field: bots fill it
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^\s@,;]{1,64}@[^\s@,;]{1,190}\.[^\s@,;]{2,}$/.test(email)) return json_({ ok: false, error: 'check the email address' });

    const s = settings_();
    const cache = CacheService.getScriptCache();
    const key = 'e' + hash_(email);                                      // only a hash of the address is kept, for 6 hours
    const sent = Number(cache.get(key) || 0);
    if (sent >= 3) return json_({ ok: false, error: 'too many emails to this address today' });

    const data = decode_(body.code);
    const name = KnowMe3Mail.cleanName(body.name || (data.m && data.m.name));
    const meta = Object.assign({}, data.m || {}, { name: name });
    const answers = data.a || {};
    const manual = KnowMe3Engine.manual(answers, meta);
    if (!manual.sections || manual.sections.length < 5) return json_({ ok: false, error: 'not enough answers to write your results' });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const props = PropertiesService.getScriptProperties();
      const day = Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd');
      const count = props.getProperty('day') === day ? Number(props.getProperty('count') || 0) : 0;
      const wantCopy = !!body.copyOwner && s.ownerCopy;
      if (count >= s.dailyCap || MailApp.getRemainingDailyQuota() < (wantCopy ? 2 : 1)) return json_({ ok: false, error: 'the daily email limit is reached, try tomorrow' });

      const code = encode_(answers, meta);
      const link = s.pageUrl ? s.pageUrl.split('#')[0] + '#r=' + code : '';
      const mail = KnowMe3Mail.render(manual, { name: name, link: link });
      MailApp.sendEmail({ to: email, subject: mail.subject, htmlBody: mail.html, body: mail.text, name: 'Know Me by 305 Agentic' });
      if (wantCopy) {
        const note = KnowMe3Mail.ownerNote(manual, { name: name, code: code, link: link });
        MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: note.subject, body: note.text + '\n\nSent to: ' + email, name: 'Know Me' });
      }
      props.setProperties({ day: day, count: String(count + 1) });
      cache.put(key, String(sent + 1), 21600);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'could not send, please try again' });
  }
}
