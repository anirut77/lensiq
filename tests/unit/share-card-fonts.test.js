// tests/unit/share-card-fonts.test.js — owner inbox slot S3c (2026-12-09), regression for the WebKit flake of
// tests/e2e/fortune-share-print-webkit.e2e.mjs W2+W3 [iching/th] (CI run 48060957212: "1 request(s): …/prompt-500-latin-ext.woff2"
// while the card was made). Root cause: LQShareCard.fonts(text) preloaded the card's font faces for only the FIRST 200 characters
// of the text, so a character of another subset further on (an I Ching pinyin tone mark such as "ǐ" at character 231) made the
// browser fetch that face during the share tap. Reproduced in Chrome: 1 of 20 iching TH readings (gist of 327 characters, "ǐ" at 231).
// Rule: every character of the card text is in the sample handed to document.fonts.load, for every card weight (700 / 500 / 400),
// however long the text; the fixed sample (Thai, Latin, digits) stays in.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadCard() {
  const calls = [];
  const document = { fonts: { load: (font, sample) => { calls.push({ font, sample }); return Promise.resolve([]); } } };
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "..", "fortune-share-card.js"), "utf8"), { window, document, console });
  return { card: window.LQShareCard, calls };
}

test("fonts(text): every character of a long text is preloaded in each card weight (a tone mark at character 231 too)", async () => {
  const { card, calls } = loadCard();
  const text = "ก".repeat(231) + "ǐ" + " Qián Kǔn Lǚ 乾坤 " + "ข".repeat(300) + "ō";
  await card.fonts(text);
  const weights = calls.map(c => c.font.split(" ")[0]).sort();
  assert.deepEqual(weights, ["400", "500", "700"], "one load per card weight: " + JSON.stringify(calls.map(c => c.font)));
  for (const c of calls) {
    for (const ch of new Set(text)) if (/\S/.test(ch)) assert.ok(c.sample.includes(ch), `${c.font}: "${ch}" (U+${ch.codePointAt(0).toString(16).toUpperCase()}) is not preloaded`);
    for (const ch of "LENSIQ กขคงจฉ ABCabc 0123456789 ·…:/") if (/\S/.test(ch)) assert.ok(c.sample.includes(ch), `${c.font}: fixed sample character "${ch}" kept`);
  }
});

test("fonts(text): the sample stays small for a long text (each character once)", async () => {
  const { card, calls } = loadCard();
  await card.fonts("กขค ".repeat(5000) + "ǐ");
  for (const c of calls) assert.ok(c.sample.length < 400, `${c.font}: sample of ${c.sample.length} characters`);
  assert.ok(calls.every(c => c.sample.includes("ǐ")));
});

test("fonts(): no text and no FontFaceSet are fine", async () => {
  const { card, calls } = loadCard();
  await card.fonts("");
  await card.fonts(undefined);
  assert.equal(calls.length, 6);
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "..", "fortune-share-card.js"), "utf8"), { window, document: {}, console });
  await window.LQShareCard.fonts("ǐ");
});
