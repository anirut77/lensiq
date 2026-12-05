"use strict";
// tests/unit/crowd-warning.test.js — owner entry 54, queue item 6: when the crowd count fails (the detector throws, or the
// camera gives no picture) the page must say so, instead of freezing on the last number or recording zeros.
// LQCrowd.createHealth (pure) + static checks of lensiq-zonecam.js / crowd.js / i18n (TH/EN/ZH) / ?v= consistency.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const C = require("../../lensiq-crowd.js");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

test("createHealth: warns only after failAt failures in a row; one good frame clears it", () => {
  const h = C.createHealth({ failAt: 3 });
  assert.equal(h.state().failed, false);
  h.fail("error"); h.fail("error");
  assert.equal(h.state().failed, false, "two failures are not yet a warning");
  h.fail("error");
  assert.deepEqual({ failed: h.state().failed, kind: h.state().kind, n: h.state().n }, { failed: true, kind: "error", n: 3 });
  h.ok();
  assert.deepEqual(h.state(), { failed: false, kind: "", n: 0 });
  h.fail("noframe"); h.ok(); h.fail("noframe"); h.fail("noframe");
  assert.equal(h.state().failed, false, "a good frame resets the run");
});

test("createHealth: kind is the latest failure kind; reset() clears; bad input is safe", () => {
  const h = C.createHealth({ failAt: 2 });
  h.fail("noframe"); h.fail("error");
  assert.equal(h.state().kind, "error");
  h.reset(); assert.equal(h.state().failed, false);
  h.fail(); h.fail(undefined);
  assert.equal(h.state().kind, "error", "unknown kind falls back to error");
  assert.equal(C.createHealth().state().failed, false);
  assert.ok(C.HEALTH.failAt >= 2, "never warns on a single dropped frame");
});

test("lensiq-zonecam.js: pages that opt in get the failure callbacks and no zero-count frame; others unchanged", () => {
  const zc = read("lensiq-zonecam.js");
  assert.match(zc, /onDetectFail/); assert.match(zc, /onDetectOk/);
  // opt-in only: without onDetectFail the old behaviour (empty list) stays for queue / tables / bays / afterhours
  assert.match(zc, /if \(!model \|\| !video\.videoWidth\) \{\s*if \(o\.onDetectFail\) throw[^;]*lqNoFrame/);
  assert.match(zc, /o\.onDetectFail\(/);
  for (const p of ["queue", "tables", "bays", "afterhours"]) assert.ok(!/onDetectFail/.test(read(p + ".js")), p + " untouched");
});

test("crowd.js: health drives the tile ('—', never 0) and a role=alert warning; keys exist in EN and ZH without Thai", () => {
  const js = read("crowd.js");
  assert.match(js, /C\.createHealth\(/); assert.match(js, /onDetectFail/); assert.match(js, /onDetectOk/);
  assert.match(js, /T\("cr\.fail\.tile"/); assert.match(js, /T\("cr\.fail\.error"/); assert.match(js, /T\("cr\.fail\.noframe"/);
  assert.match(read("crowd.html"), /id="crFail"[^>]*role="alert"/);
  const load = (f, l) => { const w = {}; w.window = w; vm.runInNewContext(read("i18n/" + f), w); return Object.assign({}, ...w.LQI18N_Q.map(d => d[l] || {})); };
  const en = load("en-crowd.js", "en"), zh = load("zh-crowd.js", "zh");
  for (const k of ["cr.fail.tile", "cr.fail.error", "cr.fail.noframe"]) {
    assert.ok(en[k] && zh[k], k + " has EN and ZH");
    assert.ok(!/[ก-๛]/.test(en[k] + zh[k]), k + " no Thai in EN/ZH");
  }
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort());
  assert.match(js, /cr\.fail\.error", "[^"]*[ก-๛]/, "Thai fallback present");
  assert.match(en["cr.fail.error"], /not|cannot|can't/i); assert.match(en["cr.fail.noframe"], /camera|picture|image/i);
});

test("?v= cache-bust: one version per script across all html, above the previous values (zonecam 3, crowd.js 3, lensiq-crowd 2, zh-crowd 5)", () => {
  const MIN = { "lensiq-zonecam.js": 4, "crowd.js": 4, "lensiq-crowd.js": 3, "i18n/zh-crowd.js": 6 };
  const htmls = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
  for (const [s, min] of Object.entries(MIN)) {
    const seen = new Set();
    const re = new RegExp(`(?:src|href)="${s.replace(/[./]/g, "\\$&")}\\?v=(\\d+)"`, "g");
    for (const f of htmls) for (const m of read(f).matchAll(re)) seen.add(m[1]);
    assert.equal(seen.size, 1, `${s}: one version everywhere, got ${[...seen]}`);
    assert.ok(Number([...seen][0]) >= min, `${s} bumped to >= ${min}`);
  }
});

test("review fixes: alert text written only when it changes; Stop resets the health state; crowd.css bumped with .cr-fail; docs do not over-claim", () => {
  const js = read("crowd.js");
  assert.match(js, /if \(fe\.textContent !== msg\) fe\.textContent = msg/, "role=alert text not rewritten every render");
  assert.match(js, /function leaveDemo\(P\) \{\s*health\.reset\(\)/, "leaveDemo (run by Start and Stop) clears the warning state");
  assert.match(js, /\$\("stopCam"\)\.addEventListener\("click", \(\) => leaveDemo\(P\)\)/);
  const html = read("crowd.html");
  assert.match(read("crowd.css"), /\.cr-fail/);
  assert.match(html, /crowd\.css\?v=4/);
  for (const f of ["docs/ONE-PAGER-CROWD.md", "docs/CROWD-ACCURACY.md"]) {
    const d = read(f);
    assert.doesNotMatch(d, /never shows 0 for a failed count|\(never 0\)/, f + " over-claims");
    assert.match(d, /covered|muted|black/i, f + " states the covered-camera limit");
  }
});
