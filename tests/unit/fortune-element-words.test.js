"use strict";
// tests/unit/fortune-element-words.test.js — owner inbox entry 47 item 5, approved in entry 54: the element balance in words, not
// a percentage, on the palm and face-reading result card and on paper (the figure headline reads the card: plElPct / frElPct).
// Written before the change. Browser half: tests/e2e/fortune-element-words.e2e.mjs.
//   W1  palm.js / faceread.js no longer write "<pct>%" into the element card's balance line (#plElPct / #frElPct); they use the
//       new keys palm.el.balance / palm.el.balanceOne and faceread.el.balance / faceread.el.balanceOne
//   W2  the keys exist in EN and ZH, in their language (EN plain ASCII, ZH Han), and the balance with a second element names it
//       through {el}
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const R = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(R, f), "utf8");

test("W1 the element card's balance line is words, not a percentage", () => {
  for (const [f, id, k] of [["palm.js", "plElPct", "palm.el"], ["faceread.js", "frElPct", "faceread.el"]]) {
    const s = read(f);
    assert.doesNotMatch(s, new RegExp('\\$\\("#' + id + '"\\)\\.textContent\\s*=\\s*R\\.el\\.top\\.pct\\s*\\+\\s*"%"'), f + " still writes a percentage");
    for (const key of [k + ".balance", k + ".balanceOne"]) assert.ok(s.includes('"' + key + '"'), f + " uses " + key);
  }
});

test("W2 the keys exist in EN and ZH, in their language", () => {
  const files = { en: { palm: "i18n/en-fortune-palm.js", faceread: "i18n/en-fortune-faceread.js" }, zh: { palm: "i18n/zh-fortune-palm.js", faceread: "i18n/zh-fortune-faceread.js" } };
  for (const lang of ["en", "zh"]) for (const p of ["palm", "faceread"]) {
    const s = read(files[lang][p]);
    for (const key of [p + ".el.balance", p + ".el.balanceOne"]) {
      const m = new RegExp('"' + key.replace(/\./g, "\\.") + '"\\s*:\\s*"([^"]+)"').exec(s);
      assert.ok(m, `${lang} ${key} missing in ${files[lang][p]}`);
      assert.ok(lang === "en" ? /^[A-Za-z][\x20-\x7E]*$/.test(m[1]) : /[一-鿿]/.test(m[1]), `${lang} ${key} not in ${lang}: ${m[1]}`);
      assert.ok(!/%|\d/.test(m[1]), `${lang} ${key} has a number: ${m[1]}`);
      if (key.endsWith(".balance")) assert.ok(m[1].includes("{el}"), `${lang} ${key} names the second element`);
    }
  }
});
