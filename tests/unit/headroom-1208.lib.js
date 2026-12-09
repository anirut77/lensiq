"use strict";
// tests/unit/headroom-1208.lib.js — shared checks of tests/unit/headroom-1208-a.test.js / -b.test.js (S3 headroom, owner inbox 101).
// Team T2 headroom-1208; locked (evals-locks/headroom-1208.sha256) BEFORE the pages changed.
//   U1 the page has no <link> to the stylesheet and carries it inline, verbatim, exactly once ("<style>\n" + file + "</style>",
//      as gate.css on gate.html); the stylesheet file is still in the repo (other pages, the backend build and tests read it)
//   U2 while the page is the changed version (sha256 pinned), putting each inline copy back as main's <link> gives main
//      9c85623a's page byte for byte: nothing else in the page changed. A later edit of the page is reported (diagnostic); U1
//      keeps guarding it.
//   U2H when git history has 9c85623a, each pinned main hash is re-derived from `git show 9c85623a:<page>`
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const MAIN = "9c85623a";

/** @param {{ page: string, css: string, link: string, main: string, now: string }[]} PAGES */
function checks(PAGES) {
  for (const { page, css, link, main, now } of PAGES) {
    test(`U1 ${page}: ${css} inline and verbatim, no ${css} request`, () => {
      const html = read(page), block = "<style>\n" + read(css) + "</style>";
      assert.ok(!html.includes('href="' + css), page + " still links " + css);
      assert.equal(html.split(block).length - 1, 1, page + ": " + css + " inline, byte for byte, once");
    });
    test(`U2 ${page}: only the <link> -> inline swap changed the page (vs main ${MAIN})`, t => {
      const html = read(page);
      if (sha(html) !== now) { t.diagnostic(page + " changed since headroom-1208: U1 guards it"); return; }
      assert.equal(sha(html.split("<style>\n" + read(css) + "</style>").join(link)), main, page + ": un-inlined page differs from main " + MAIN);
    });
  }
  test(`U2H the pinned main hashes are those of git ${MAIN} (when history is present)`, t => {
    for (const { page, main } of PAGES) {
      let src = null;
      try { src = execFileSync("git", ["show", MAIN + ":" + page], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 32 << 20 }); }
      catch { /* shallow checkout */ }
      if (src === null) { t.diagnostic("no " + MAIN + " in this checkout: the pinned hashes stand"); return; }
      assert.equal(sha(src), main, page);
    }
  });
}

module.exports = { checks, read, ROOT };
