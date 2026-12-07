// tests/unit/omr-x-lazy.test.js — the X-sheet reader (lensiq-omr-box.js), its wording (omr-x.js) and dictionaries
// (i18n/*-omr-x.js) load only when a teacher uses an X-sheet (omr.js loadX(); S1 budget of omr.html): the page never
// loads them eagerly, omr.js asks for each one with a version, every om.* key of omr-x.js is in both dictionaries, and the
// lazily loaded files keep the page rules (no AI / network / image storage).
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = f => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");

test("omr.html does not load the X-sheet files; omr.js loads them on demand with a version", () => {
  const html = read("omr.html"), js = read("omr.js");
  for (const f of ["lensiq-omr-box.js", "omr-x.js", "i18n/zh-omr-x.js", "i18n/en-omr-x.js"]) assert.ok(!html.includes(f), "eager " + f);
  for (const f of ["lensiq-omr-box.js?v=", "omr-x.js?v=", "i18n/zh-omr-x.js?v="]) assert.ok(js.includes(f), "loadX asks for " + f);
});

test("every om.* key of omr-x.js is in en-omr-x.js and zh-omr-x.js, with no Thai there", () => {
  const keys = new Set([...read("omr-x.js").matchAll(/\bT\("([\w.]+)"/g)].map(m => m[1]));
  assert.ok(keys.size >= 15);
  for (const lang of ["en", "zh"]) {
    const src = read(`i18n/${lang}-omr-x.js`), have = new Set([...src.matchAll(/^\s*"([\w.]+)":/gm)].map(m => m[1]));
    const own = new Set([...read(`i18n/${lang}-omr.js`).matchAll(/^\s*"([\w.]+)":/gm)].map(m => m[1]));
    assert.deepEqual([...keys].filter(k => !have.has(k) && !own.has(k)), [], lang + " missing");
    assert.ok(!/[ก-๛]/.test(src), lang + " has no Thai");
  }
});

test("lazy X-sheet files: no AI / face / network APIs, no image persistence", () => {
  const js = read("omr-x.js") + read("lensiq-omr-box.js");
  for (const bad of [/face-api|faceapi|FaceDetector|detectFaces|lensiq-detect|\bort\.|onnx|tensorflow|tfjs/i, /emotion|deception|lie detect|attention score/i,
    /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|navigator\.share/]) assert.ok(!bad.test(js), "forbidden " + bad);
  assert.ok(!/toDataURL|localStorage/i.test(js), "no storage");
});

test("Node: LQOMR still exposes the X-sheet reader (boxReady true, BOX / boxRow from lensiq-omr-box.js)", () => {
  const O = require("../../lensiq-omr.js");
  assert.equal(O.boxReady(), true);
  assert.equal(typeof O.boxRow, "function"); assert.equal(typeof O.BOX.grainMax, "number");
  assert.deepEqual(O.boxRow(["E", "M", "E", "E"], "blackout"), { m: [1], flag: "", reason: "" });
});
