"use strict";
// tests/unit/headroom-1208-a.test.js — S3 headroom group A (owner inbox 101): admin.html and tryon.html carry their own stylesheet
// inline, verbatim (one request fewer; tests/e2e/headroom-1208-a.e2e.mjs measures the spare and the render). Checks: headroom-1208.lib.js.
// Team T2 headroom-1208; locked (evals-locks/headroom-1208.sha256) BEFORE the pages changed.
const { checks } = require("./headroom-1208.lib.js");

checks([
  { page: "admin.html", css: "admin.css", link: '<link rel="stylesheet" href="admin.css?v=13">', main: "0e0f50c1855fbf1ba27bc992f1f5621ad98cf90b7ee8fa6aa8f4f0e765233d63", now: "41afd7e597fa98639abccca5b6b4f6636b2cd8567f6e12a91b89c684e8cf889f" },
  { page: "tryon.html", css: "tryon.css", link: '<link rel="stylesheet" href="tryon.css?v=2">', main: "49818c1e180cb1eec9ee77cfbfbe34081e68d372f5c1b4520c27124b877a93f4", now: "00d865623834d7c5eeb86c07faf22e2d27909f0b1915b02b04a1267bca158a1a" },
]);
