// tests/unit/admin-attr-i18n.test.js — S6 quality sweep 2026-12-11 (locked BEFORE the fix, phase sweep-1211-admin-attrs).
// admin.html: every aria-label / placeholder / title attribute that carries Thai text must be translated through
// data-i18n-attr (en and zh dictionaries i18n/en-admin.js, zh-admin.js), so an English or Chinese screen reader / form
// does not announce Thai. Found by the sweep: nav.ad-tabs aria-label, input[name=temperature] placeholder, input[name=colours] placeholder.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const ROOT = join(__dirname, "..", "..");
const html = readFileSync(join(ROOT, "admin.html"), "utf8");
const TH = /[฀-๿]/;
const dict = f => { const s = readFileSync(join(ROOT, "i18n", f), "utf8"); return s; };
const en = dict("en-admin.js"), zh = dict("zh-admin.js");

test("admin.html: Thai aria-label / placeholder / title attributes go through data-i18n-attr with en + zh entries", () => {
  const bad = [];
  for (const m of html.matchAll(/<[a-z][^>]*>/gi)) {
    const tag = m[0];
    const map = {};
    const da = tag.match(/data-i18n-attr="([^"]+)"/);
    if (da) for (const p of da[1].split(";")) { const [a, k] = p.split(":"); map[a.trim()] = k.trim(); }
    for (const a of ["aria-label", "placeholder", "title"]) {
      const v = tag.match(new RegExp("\\s" + a + '="([^"]*)"'));
      if (!v || !TH.test(v[1])) continue;
      const key = map[a];
      if (!key) { bad.push(a + " has no data-i18n-attr: " + v[1].slice(0, 40)); continue; }
      const re = new RegExp('"' + key.replace(/\./g, "\\.") + '"\\s*:');
      if (!re.test(en)) bad.push(key + " missing in en-admin.js");
      if (!re.test(zh)) bad.push(key + " missing in zh-admin.js");
    }
  }
  assert.deepEqual(bad, []);
});
