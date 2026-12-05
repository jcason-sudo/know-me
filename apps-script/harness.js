// Stand-ins for the Google services so Code.gs + Engine.gs can run in Node (used by the tests).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const DIR = __dirname;

function makeContext(props = {}) {
  const sent = [];
  const store = Object.assign({}, props);
  const cache = {};
  let quota = 100;
  const ctx = {
    console,
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => (k in store ? store[k] : null),
      setProperties: (o) => Object.assign(store, o) }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    MailApp: { sendEmail: (o) => { sent.push(o); quota -= 1; }, getRemainingDailyQuota: () => quota },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'owner@example.com' }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ text: t, setMimeType() { return this; } }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, s) => [...crypto.createHash('sha256').update(s, 'utf8').digest()],
      base64EncodeWebSafe: (bytes) => Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      base64DecodeWebSafe: (s) => [...Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64')],
      newBlob: (x) => ({ getDataAsString: () => Buffer.from(x).toString('utf8'), getBytes: () => [...Buffer.from(x, 'utf8')] }),
      formatDate: (d) => d.toISOString().slice(0, 10)
    }
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'Engine.gs'), 'utf8'), ctx, { filename: 'Engine.gs' });
  vm.runInContext(fs.readFileSync(path.join(DIR, 'Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' });
  return { ctx, sent, store, cache };
}
module.exports = { makeContext };
