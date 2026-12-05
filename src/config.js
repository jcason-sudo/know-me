// Settings for one copy of Know Me. Change these when you host your own copy (see README).
(function (root) {
  "use strict";
  const config = {
    // Who shared the test. Shown in the "also send a copy to ..." box. Empty hides that box.
    ownerName: "James",
    // Web address of your mail sender (a Google Apps Script web app, see apps-script/README.md).
    // Empty: the email button opens the person's own mail app instead.
    emailEndpoint: ""
  };
  if (typeof module === "object" && module.exports) module.exports = config;
  else root.KnowMe3Config = Object.assign(config, root.KnowMe3Config || {});
})(typeof globalThis !== "undefined" ? globalThis : this);
