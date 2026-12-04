"use strict";
// tests/unit/fortune-print-gaps15.test.js — fortune-print relock15 (2026-12-05), the typed question. Written before the fix; must fail
// on 6c82d0f3. Source half (tests/e2e/fortune-print-gaps15.e2e.mjs checks paper and card):
//   Q   iching.js and tarot.js write the question they show back ("คำถาม: <q>…</q>") inside an element marked data-lq-typed (never as
//       plain text of the result line); the pages load the new versions of both scripts
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");

// versions before the fix: iching.js ?v=20 (main 19), tarot.js ?v=22 (main 21)
for (const [file, meta, key, html, old] of [["iching.js", "icResMeta", "iching.resQ", "iching.html", 20], ["tarot.js", "trResMeta", "tarot.metaQ", "tarot.html", 22]]) {
  test(`Q ${file}: the question shown back is inside a data-lq-typed element`, () => {
    const s = SRC(file);
    const i = s.indexOf('$("#' + meta + '").innerHTML');
    assert.ok(i > 0, meta + " written");
    const line = s.slice(i, s.indexOf(";", s.indexOf(key, i)) + 1);
    assert.ok(line.includes(key), "the question label is in the line");
    assert.match(line, /data-lq-typed/, "the question part is marked data-lq-typed");
    const at = line.indexOf("data-lq-typed"), lab = line.indexOf(key), q = line.indexOf("esc(q)");
    assert.ok(at >= 0 && at < lab && lab < q, "the mark opens before the label and the question");
    const m = new RegExp("(?<![\\w-])" + file.replace(".", "\\.") + "\\?v=(\\d+)").exec(SRC(html));
    assert.ok(m && +m[1] > old, html + " loads " + file + " above v" + old + ": " + (m && m[0]));
  });
}
