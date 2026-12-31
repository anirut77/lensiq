// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/ux-s13-say-1214/relock93/REASON.txt
// RE-LOCK relock4 (2026-12-14, slot S17b, owner entries 130 + 134 under 132-5 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (mascot animations; X2 had already changed them at ?v=2), so its one MODULES entry is
// "lensiq-ux-art.js?v=3" (was ?v=2). A8 re-pins the lensiq-ux.js hash (its only change is that ?v). Only the ?v literal and the lensiq-ux.js hash in A8 changed; nothing else.
// RE-LOCK relock9 (2026-12-14, slot S23c, OWNER-APPROVED: owner inbox entry 132 item 5, "relocks approved (X2 and the ?v pins)"; on integ-train-1214c 5593958c = main 45277179 + S24c + S26): A8 re-pins tarot.html,
//      horoscope.html, numbers.html and fortune.html, whose only change is i18n ?v literals for the S23 EN / ZH language fixes.
//      Every other A8 pin (lensiq-ux.js as S17b relock4 set it) and assertion unchanged.
//      (Numbered after every repo and field folder: S23 / S23b used unmerged numbers with other bytes, S25b holds the next ones.
//      S25b relocks the same pins for lensiq-busy.js ?v=5; whichever merges second re-takes these hashes on top of the other.)
// RE-LOCK relock11 (2026-12-15, slot S30 a11y-s30-1215 on main 800e57b6, OWNER-APPROVED: owner inbox entry 132 item 5 ?v / hash
//      relocks; source owner entries 143-145, Codex branch codex/a11y-mediums-1214 reviewed hunk by hunk): A8 re-pins tarot.html (its one change: tarot.css?v=5 -> ?v=6).
//      Only these sha256 values changed; every other pin, page list and assertion unchanged. Numbered past repo and field.
// RE-LOCK relock12 (2026-12-15, slot S34 ux-s34-1215 on main 37feeb2a, owner entries 151-152 image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: image set 5 swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=4" (was ?v=3). A8 re-pins the lensiq-ux.js hash (its only change is that ?v).
// Only the ?v literal and the lensiq-ux.js hash in A8 changed; nothing else. Numbered past repo and field.
// RE-LOCK relock14 (2026-12-16, slot S34c ux-s34c-1216 on main 9259cdde, owner entry 157 (parked 124 APPROVED) image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: the other 7 set-5 codes swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=5" (was ?v=4). A8 re-pins the lensiq-ux.js hash (its only change is that ?v).
// Only the ?v literal and the lensiq-ux.js hash in A8 changed; nothing else. Numbered past repo and field.
// RE-LOCK relock18 (2026-12-17, slot S38 beta-s38b-1217 on main 4902e29d, OWNER-APPROVED: owner inbox entries 158 / 159 / 164 / 167
// and 132 item 5 (?v relocks); ~/LENSIQ-field/evals/ux-s13-say-1214/relock18/): A8: the reading pages (?v=33 of lensiq-config.js only), lensiq-config.js
// (beta block) and tools/build-site.mjs (option B) re-pinned to their new bytes.
// Pins only: every assertion and every other pin unchanged; normal visitors (no ?beta=1) get the same switches as on main.
// RE-LOCK relock19 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entries 162 / 163 /
//   164 ("Build fortune-deep.js behind a new OFF switch, beta turns it on") / 170 item 3, and 132 item 5 (?v and similar pins
//   take labelled relocks); ~/LENSIQ-field/evals/ux-s13-say-1214/relock19/):
// A8:
//   pins only: the sha256 pins of the files this branch changes re-pinned to their new bytes: the pages (lensiq-config.js ?v=34 only)
//   and lensiq-config.js (LENSIQ_FORTUNE_DEEP default-false line + one beta-only loader line for fortune-deep.js). No assertion
//   changed, no pin removed; normal visitors (no ?beta=1) get the same switches and scripts as on main. Numbered past repo and field.
// RE-LOCK relock20 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entry 170 item 3
//   ("S42b fortune-deep.js": deep/ shipped on the public site only) and 162-164, 132 item 5; ~/LENSIQ-field/evals/ux-s13-say-1214/relock20/):
// A8:
//   pins only: the tools/build-site.mjs sha256 pin re-pinned to its new bytes (one ALLOW line for deep/<system>/<lang>/<area>.json +
//   deep/index.json, and deep/ added to isDevOnly so a customer bundle never carries it). No assertion changed, no pin removed.
// RE-LOCK relock21 (2026-12-18, slot S42b deep-s42b2-1217 on deep-s42b-1217 2b9a13f3, OWNER-APPROVED: owner inbox entries 164 / 170
//   (S42b deep reading library) and 162-164, 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s13-say-1214/relock21/):
// A8:
//   pins only: the lensiq-config.js sha256 pin re-pinned to its new bytes: its full-line // comments (and one trailing comment) moved word for word
//   into docs/CONFIG-NOTES.md to cut page weight (e2e headroom-1208 H1, privacy.html); same syntax tree (tools/move-comments.mjs --same),
//   no code byte changed. No assertion changed, no pin removed.
// RE-LOCK relock23 (2026-12-19, slot S42i deep-s42i-1219 on main ddf09a84, OWNER-APPROVED: owner inbox entries 176 / 181 ("wire the systems
//   with the S42b pattern") and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s13-say-1214/relock23/):
// A8:
//   pins only: lensiq-config.js (its beta-only deep loader names 9 more reading pages + fortune-deep.js?v=2) and its ?v=35 on the pages
//   re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same switches and scripts as on main.
// RE-LOCK relock24 (2026-12-19, slot S42n deep-s42n-1219 on main 3a080366, OWNER-APPROVED: owner inbox entry 183 (fortune-ai.js in beta on
//   luckycolor / planner, both wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s13-say-1214/relock24/):
// A8:
//   pins only: lensiq-config.js (beta-only: fortune-ai.js on luckycolor / planner, the deep loader names them, fortune-deep.js?v=3) and its
//   ?v=36 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock25 (2026-12-19, slot S42o deep-s42o-1219 on main ca9edb63, OWNER-APPROVED: owner inbox entry 183 (phase 2: compat and pet
//   wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s13-say-1214/relock25/):
// A8:
//   pins only: lensiq-config.js (beta-only: the deep loader also names compat / petread, fortune-deep.js?v=4; +15 bytes) and its
//   ?v=37 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock26 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/ux-s13-say-1214/relock26/): A8 pins only: lensiq-config.js and the reading pages with ?v=38 (dream, fortune,
//   horoscope, iching, luckycolor, numbers, tarot, zodiac) re-pinned to their new bytes. No assertion changed, no pin removed.
// RE-LOCK relock27 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows; ~/LENSIQ-field/evals/ux-s13-say-1214/relock27/): A8 pins only: dream / fortune / horoscope / iching / luckycolor /
//   numbers / tarot / zodiac.html and lensiq-config.js re-pinned to their new bytes: the pages' lensiq-config.js?v=38 -> ?v=39 (and compat.html
//   compat-ui.js?v=5 -> ?v=6), lensiq-config.js fortune-deep.js?v=5 -> ?v=6; each changed file differs from main only in those ?v pins (checked);
//   normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock28 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH deep rows for astro /
//   iching / compat / compatn under ?beta=1; ~/LENSIQ-field/evals/ux-s13-say-1214/relock28/): A8 pins only: 9 files (dream.html / fortune.html /
//   horoscope.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=39 -> ?v=40, lensiq-config.js fortune-deep.js?v=6 -> ?v=7; each
//   changed file differs from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin
//   removed.
// RE-LOCK relock29 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: dream EN / ZH deep rows under ?beta=1 +
//   fix9; ~/LENSIQ-field/evals/ux-s13-say-1214/relock29/): A8 pins only: 9 files (dream.html / fortune.html / horoscope.html ...) re-pinned to their
//   new bytes: the pages' lensiq-config.js?v=40 -> ?v=41, lensiq-config.js fortune-deep.js?v=7 -> ?v=8; each changed file differs from main only in
//   those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock30 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/ux-s13-say-1214/relock30/): A8 pins only: 9 files (dream.html / fortune.html / horoscope.html / iching.html ...) re-pinned
//   to their new bytes: the pages' lensiq-config.js?v=41 -> ?v=42, lensiq-config.js fortune-deep.js?v=8 -> ?v=9 and fengshui.html added to its
//   ?beta=1 fortune-deep page list (a beta-only line; normal visitors get the same scripts as on main); every changed page / tool differs from main
//   only in those ?v pins (checked). No assertion changed, no pin removed.
// RE-LOCK relock31 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/ux-s13-say-1214/relock31/): A8 pins only: 9 files (dream.html /
//   fortune.html / horoscope.html / iching.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=42 -> ?v=43, lensiq-config.js
//   fortune-deep.js?v=9 -> ?v=10; each changed page / tool / script differs from main only in those ?v pins (checked); normal visitors get the same
//   scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock32 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/ux-s13-say-1214/relock32/): S57 pins
//   only: 9 files (dream.html / fortune.html / horoscope.html / iching.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=43 ->
//   ?v=44, lensiq-config.js fortune-deep.js?v=10 -> ?v=11; each changed page / tool / script differs from main only in those ?v pins (checked);
//   normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock33 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/ux-s13-say-1214/relock33/): S59 pins only: 9
//   files (dream.html / fortune.html / horoscope.html / iching.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=44 -> ?v=45,
//   lensiq-config.js fortune-deep.js?v=11 -> ?v=12; each changed page / tool / script differs from main only in those ?v pins (checked); normal
//   visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock34 (2026-12-23, slot S64b, branch integ-speed-s64b-1223 on main 76b2171f, mobile speed pass, owner entry 200 item 4;
//   ~/LENSIQ-field/evals/ux-s13-say-1214/relock34/): pins: dream, horoscope, iching, luckycolor, tarot, zodiac .html sha256
//   only: fortune-period.js ?v=6 -> ?v=7 in the nine pages that load it (preload + script; checked: no other byte of the listed files differs from main 76b2171f).
//   No assertion changed, no pin removed.
// RE-LOCK relock91 (2026-12-29, lane SEO integ-seo-1229b on integ-seo-1229 e71e3184, OWNER-APPROVED Tum 29 Dec, PARKED 236): value-only re-pin, no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/ux-s13-say-1214/relock91/REASON.txt
"use strict";
// tests/unit/ux-s13-say-1214.test.js — UX slot S13 (owner inbox entry 131, phase 1): "ฟังหมอฮู้อ่าน", read the fortune result
// aloud with the browser's own speech (window.speechSynthesis), inside S3's result frame (lensiq-ux-result.js), behind the ONE
// UX switch (window.LQUX.on()). Written and locked BEFORE the product code (~/LENSIQ-field/evals/ux-s13-say-1214/); every check
// below fails on main f1a6ebfa (the read-aloud part does not exist there) except A8's off-state pins, which hold on main and must
// keep holding.
//   A1 pickVoice: ONLY voices with voice.localService === true (data never leaves the device: no network voice, ever); matched
//      to the page language TH / EN / ZH; null when the device has no local voice for that language
//   A2 sayParts: the result text only; by default a block marked personal, or holding the user's name / birth data / anything
//      they typed (also as digits only), is never read; withPersonal (an explicit toggle, default off) reads it; order kept;
//      long blocks are split into short pieces that keep their block index
//   A3 words: SAY has the same keys in TH / EN / ZH, EN / ZH without Thai, TH play label "ฟังหมอฮู้อ่าน", no promise about how
//      accurate the voice is; RATES 0.8 .. 1.2 with 1; every key listed in docs/UX-TEXT-DRAFTS-S13.md marked DRAFT
//   A4 in a page (stand-in DOM, switch on, horoscope): a local Thai voice -> the play button is shown; NOTHING is spoken until
//      the user taps it (not on load, not on voiceschanged, not on a re-render); a tap speaks the result with the local voice
//      only (never the network voice, even when that one is the default), without the name / birth year; pause / resume /
//      stop / speed reach speechSynthesis; the result element itself is not changed (readings byte-identical)
//   A5 hidden: no speechSynthesis, only network voices, or a local voice in another language only -> no play button shown;
//      crisis / calm state -> hidden and any speech stopped
//   A6 stops on page leave (pagehide, visibilitychange to hidden, beforeunload) and on a language switch (lq-lang); the
//      cancelled utterance's end never starts the next piece
//   A7 kiosk (existing detection: ?kiosk / ?booth, body.fk-kiosk): the speaker is OFF by default (no play button) until the
//      clear speaker toggle is switched on
//   A8 switch OFF: zero bytes / zero requests — the module touches neither the document nor speechSynthesis; the fortune
//      result pages, lensiq-ux.js (MODULES), lensiq-config.js, nav.js and tools/build-site.mjs keep main's bytes (relock2: as on
//      main b2137093 — S15 changed lensiq-ux.js to lensiq-ux-art.js?v=2 and the build-site allowlist); no page names
//      lensiq-ux-result.js; the read-aloud code lives only in lensiq-ux-result.js and calls no network API
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const FILE = path.join(ROOT, "lensiq-ux-result.js");
const THAI = /[฀-๿]/;
const LANGS = ["th", "en", "zh"];
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
const load = () => { delete require.cache[FILE]; return require(FILE); };
const J = v => JSON.parse(JSON.stringify(v)); // values made in a vm realm / module -> plain values for deepEqual

/* ---------------- voices ---------------- */
const V = (name, lang, local, def) => ({ name, lang, localService: local, default: !!def, voiceURI: name });
const NET_TH = V("Google ไทย", "th-TH", false, true);
const LOC_TH = V("Kanya", "th-TH", true);
const LOC_EN = V("Samantha", "en-US", true);
const NET_EN = V("Google US English", "en-US", false, true);
const LOC_ZH = V("Tingting", "zh-CN", true);
const NET_ZH = V("Google 普通话", "zh-CN", false, true);

test("A1 pickVoice: local voices only, matched to TH / EN / ZH, null when none", () => {
  const X = load();
  assert.equal(typeof X.pickVoice, "function", "pickVoice exported");
  assert.equal(X.pickVoice([NET_TH, LOC_TH], "th"), LOC_TH, "the local Thai voice, not the network default");
  assert.equal(X.pickVoice([NET_TH], "th"), null, "only a network voice: none");
  assert.equal(X.pickVoice([LOC_EN, LOC_ZH], "th"), null, "no Thai voice: none");
  assert.equal(X.pickVoice([NET_EN, LOC_EN, LOC_TH], "en"), LOC_EN);
  assert.equal(X.pickVoice([NET_ZH, LOC_ZH, LOC_TH], "zh"), LOC_ZH);
  assert.equal(X.pickVoice([V("Sin-ji", "zh-HK", true)], "zh").lang, "zh-HK", "another Chinese local voice is fine");
  assert.equal(X.pickVoice([V("Tom", "en_GB", true)], "en").name, "Tom", "en_GB form");
  assert.equal(X.pickVoice([], "th"), null);
  assert.equal(X.pickVoice(undefined, "th"), null);
  for (const bad of ["true", 1, undefined, null, {}]) assert.equal(X.pickVoice([V("x", "th-TH", bad)], "th"), null, "localService " + JSON.stringify(bad) + " is not local");
  // fuzz: whatever the list, the answer is null or a local voice of the language
  let seed = 7;
  const rnd = n => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed % n; };
  const langs = ["th-TH", "th", "en-US", "en-GB", "zh-CN", "zh-TW", "ja-JP", "fr-FR", ""];
  const want = { th: /^th/i, en: /^en/i, zh: /^(zh|cmn)/i };
  for (let i = 0; i < 400; i++) {
    const list = Array.from({ length: rnd(6) }, (_, k) => V("v" + k, langs[rnd(langs.length)], rnd(3) === 0, rnd(4) === 0));
    for (const l of LANGS) {
      const v = X.pickVoice(list, l);
      if (v === null) { assert.ok(!list.some(x => x.localService === true && want[l].test(x.lang)), "a local " + l + " voice existed: " + JSON.stringify(list)); continue; }
      assert.ok(list.includes(v), "one of the given voices");
      assert.equal(v.localService, true, "never a network voice: " + JSON.stringify(v));
      assert.match(v.lang, want[l], "language " + l);
    }
  }
});

test("A2 sayParts: result text only; name / birth data / typed entries left out unless the toggle is on", () => {
  const X = load();
  assert.equal(typeof X.sayParts, "function", "sayParts exported");
  const blocks = [
    { text: "ดวงของคุณ" },
    { text: "สมใจ · เกิดวันจันทร์ที่ 12 มีนาคม 2530 เวลา 10:30 น.", personal: true },
    { text: "ช่วงนี้งานเดินหน้าได้ดี ค่อย ๆ ทำทีละขั้น" },
    { text: "คุณสมใจ มีเสน่ห์ในการพูด" },
    { text: "เบอร์ 081 234 5678 ผลรวม 45" },
    { text: "ปีเกิด 2530 ตรงกับธาตุไฟ" },
    { text: "   " },
    { text: "ขอให้มีความสุข" },
  ];
  const personal = ["สมใจ", "2530", "081-234-5678", "10:30", "x"];
  const out = J(X.sayParts(blocks, { personal }));
  const said = out.map(p => p.text).join(" | ");
  assert.deepEqual(out.map(p => p.i), [0, 2, 7], "blocks read by default: " + said);
  for (const bad of ["สมใจ", "2530", "5678", "10:30", "มีนาคม"]) assert.ok(!said.includes(bad), "default never reads " + bad + ": " + said);
  assert.deepEqual(J(X.sayParts(blocks, { personal, withPersonal: false })), out, "withPersonal false = default");
  const all = J(X.sayParts(blocks, { personal, withPersonal: true }));
  assert.deepEqual(all.map(p => p.i), [0, 1, 2, 3, 4, 5, 7], "toggle on: every non-empty block, in order");
  assert.ok(all.map(p => p.text).join(" ").includes("สมใจ"), "toggle on reads the name");
  assert.deepEqual(J(X.sayParts([], { personal })), []);
  assert.deepEqual(J(X.sayParts(blocks.slice(0, 1))), [{ i: 0, text: "ดวงของคุณ" }], "no personal list: still works");
  // one-letter entries never blank the reading
  assert.deepEqual(J(X.sayParts([{ text: "a b c" }], { personal: ["a"] })).length, 1);
  // long blocks: short pieces, same block index, nothing lost
  const long = Array.from({ length: 30 }, (_, k) => "Sentence number " + k + " is here.").join(" ");
  const zh = Array.from({ length: 40 }, (_, k) => "这是第" + k + "句话。").join("");
  for (const t of [long, zh, "ก".repeat(900)]) {
    const ps = J(X.sayParts([{ text: "head" }, { text: t }]));
    assert.ok(ps.length > 2, "split: " + ps.length);
    assert.ok(ps.slice(1).every(p => p.i === 1), "pieces keep their block index");
    assert.ok(ps.every(p => p.text.length > 0 && p.text.length <= 300), "pieces <= 300 characters");
    assert.equal(ps.slice(1).map(p => p.text).join("").replace(/\s+/g, ""), t.replace(/\s+/g, ""), "nothing lost");
  }
});

test("A3 words TH / EN / ZH; speeds 0.8-1.2; drafts listed", () => {
  const X = load();
  assert.ok(X.SAY && X.SAY.th && X.SAY.en && X.SAY.zh, "SAY words");
  const keys = Object.keys(X.SAY.th).sort();
  for (const k of ["play", "pause", "resume", "stop", "speed", "personal", "speaker", "now"]) assert.ok(keys.includes(k), "key " + k);
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(X.SAY[l]).sort(), keys, l + ": same keys");
    for (const k of keys) {
      const s = X.SAY[l][k];
      assert.ok(typeof s === "string" && s.trim().length > 0, l + "." + k);
      if (l !== "th") assert.ok(!THAI.test(s), l + "." + k + " has no Thai: " + s);
      assert.doesNotMatch(s, /แม่น|ถูกต้อง|เหมือนจริง|accura|exact|perfect|real voice|准确|精准|逼真/i, l + "." + k + " promises nothing about the voice");
    }
  }
  assert.equal(X.SAY.th.play, "ฟังหมอฮู้อ่าน");
  assert.match(X.SAY.en.play, /Master Hoo/);
  assert.match(X.SAY.zh.play, /胡大师/);
  assert.ok(Array.isArray(X.RATES), "RATES");
  assert.equal(Math.min(...X.RATES), 0.8);
  assert.equal(Math.max(...X.RATES), 1.2);
  assert.ok(X.RATES.includes(1), "normal speed");
  const doc = read("docs/UX-TEXT-DRAFTS-S13.md");
  assert.match(doc, /DRAFT/);
  for (const k of keys) {
    const row = doc.split("\n").find(r => r.includes("`" + k + "`"));
    assert.ok(row, "docs lists key " + k);
    for (const l of LANGS) assert.ok(row.includes(X.SAY[l][k].split("{")[0].trim()), "docs row " + k + " has the " + l + " text");
  }
});

/* ---------------- a small stand-in DOM (enough for lensiq-ux-result.js) ---------------- */
function makePage(o) {
  o = o || {};
  const made = [];
  const rec = { speak: [], cancel: 0, pause: 0, resume: 0 };
  const listeners = { win: {}, doc: {} };
  const on = (box, t, f) => { (box[t] = box[t] || []).push(f); };
  class El {
    constructor(tag) {
      this.tagName = String(tag).toUpperCase(); this.nodeType = 1; this.children = []; this.attrs = {}; this.ls = {};
      this.parentElement = null; this._text = ""; this._hidden = false; this.style = {}; this.value = ""; this.checked = false; this.type = "";
      const self = this;
      this.classList = {
        contains: c => self.className.split(/\s+/).includes(c),
        add: (...c) => { const s = new Set(self.className.split(/\s+/).filter(Boolean)); c.forEach(x => s.add(x)); self.className = [...s].join(" "); },
        remove: (...c) => { self.className = self.className.split(/\s+/).filter(x => x && !c.includes(x)).join(" "); },
        toggle: (c, f) => { const has = self.classList.contains(c); const want = f === undefined ? !has : !!f; if (want) self.classList.add(c); else self.classList.remove(c); return want; },
      };
      this.className = "";
    }
    get hidden() { return this._hidden; } set hidden(v) { this._hidden = !!v; }
    get id() { return this.attrs.id || ""; } set id(v) { this.attrs.id = String(v); }
    get isConnected() { return true; }
    get firstElementChild() { return this.children[0] || null; }
    get childNodes() { return this.children; }
    setAttribute(k, v) { if (k === "class") this.className = String(v); else if (k === "hidden") this._hidden = true; else this.attrs[k] = String(v); }
    getAttribute(k) { if (k === "class") return this.className; if (k === "hidden") return this._hidden ? "" : null; return k in this.attrs ? this.attrs[k] : null; }
    hasAttribute(k) { return this.getAttribute(k) !== null; }
    removeAttribute(k) { if (k === "hidden") this._hidden = false; else delete this.attrs[k]; }
    toggleAttribute(k, f) { const want = f === undefined ? !this.hasAttribute(k) : !!f; if (want) this.setAttribute(k, ""); else this.removeAttribute(k); return want; }
    addEventListener(t, f) { on(this.ls, t, f); }
    removeEventListener(t, f) { this.ls[t] = (this.ls[t] || []).filter(x => x !== f); }
    dispatch(t, extra) {
      const ev = Object.assign({ type: t, target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this._stop = true; } }, extra || {});
      for (let n = this; n && !ev._stop; n = n.parentElement) for (const f of (n.ls[t] || []).slice()) f.call(n, ev);
      return ev;
    }
    click() { this.dispatch("click"); }
    focus() {} blur() {} scrollIntoView() {}
    get textContent() { return this._text + this.children.map(c => c.textContent).join(" "); }
    set textContent(v) { this.children.forEach(c => { c.parentElement = null; }); this.children = []; this._text = String(v); }
    get innerText() { return this.textContent; }
    set innerHTML(v) { this.children.forEach(c => { c.parentElement = null; }); this.children = []; this._html = String(v); this._text = String(v).replace(/<[^>]*>/g, " "); }
    get innerHTML() { return this._html || ""; }
    appendChild(c) { if (c.parentElement) c.remove(); c.parentElement = this; this.children.push(c); return c; }
    append(...cs) { cs.forEach(c => (typeof c === "string" ? (this._text += c) : this.appendChild(c))); }
    prepend(...cs) { cs.reverse().forEach(c => { if (c.parentElement) c.remove(); c.parentElement = this; this.children.unshift(c); }); }
    insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentElement) c.remove(); c.parentElement = this; this.children.splice(this.children.indexOf(ref), 0, c); return c; }
    removeChild(c) { c.remove(); return c; }
    remove() { const p = this.parentElement; if (p) { p.children.splice(p.children.indexOf(this), 1); this.parentElement = null; } }
    before(c) { this.parentElement.insertBefore(c, this); }
    after(c) { const p = this.parentElement, i = p.children.indexOf(this); if (c.parentElement) c.remove(); c.parentElement = p; p.children.splice(p.children.indexOf(this) + 1 || i + 1, 0, c); }
    replaceChildren(...cs) { this.children.forEach(c => { c.parentElement = null; }); this.children = []; this._text = ""; this.append(...cs); }
    get previousElementSibling() { const p = this.parentElement; return p ? p.children[p.children.indexOf(this) - 1] || null : null; }
    get nextElementSibling() { const p = this.parentElement; return p ? p.children[p.children.indexOf(this) + 1] || null : null; }
    contains(n) { for (let a = n; a; a = a.parentElement) if (a === this) return true; return false; }
    cloneNode() { const c = new El(this.tagName); c._text = this.textContent; c.className = this.className; return c; }
    one(simple) { // one compound selector: tag, #id, .class, [attr], [attr="v"], :not(...) ignored
      const s = simple.replace(/:not\([^)]*\)/g, "");
      const tag = /^[a-z][a-z0-9]*/i.exec(s);
      if (tag && tag[0].toUpperCase() !== this.tagName) return false;
      for (const m of s.matchAll(/#([\w-]+)/g)) if (this.id !== m[1]) return false;
      for (const m of s.matchAll(/\.([\w-]+)/g)) if (!this.classList.contains(m[1])) return false;
      for (const m of s.matchAll(/\[([\w-]+)(?:([$^*]?=)"?([^"\]]*)"?)?\]/g)) {
        const v = this.getAttribute(m[1]); if (v === null) return false;
        if (m[2] === "=" && v !== m[3]) return false; if (m[2] === "$=" && !v.endsWith(m[3])) return false;
        if (m[2] === "^=" && !v.startsWith(m[3])) return false; if (m[2] === "*=" && !v.includes(m[3])) return false;
      }
      return !!(tag || /[#.[]/.test(s));
    }
    matches(sel) {
      return String(sel).split(",").some(part => {
        const chain = part.trim().split(/\s*>\s*|\s+/).filter(Boolean);
        if (!chain.length || !this.one(chain[chain.length - 1])) return false;
        let at = this.parentElement;
        for (let i = chain.length - 2; i >= 0; i--) { while (at && !at.one(chain[i])) at = at.parentElement; if (!at) return false; at = at.parentElement; }
        return true;
      });
    }
    closest(sel) { for (let a = this; a; a = a.parentElement) if (a.matches(sel)) return a; return null; }
    all() { const out = []; const walk = n => n.children.forEach(c => { out.push(c); walk(c); }); walk(this); return out; }
    querySelectorAll(sel) { return this.all().filter(e => e.matches(sel)); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 20, bottom: 20, right: 100 }; }
  }
  const el = (tag, attrs, text, kids) => { const e = new El(tag); for (const [k, v] of Object.entries(attrs || {})) { if (k === "value" || k === "type") e[k] = v; e.setAttribute(k, v); } if (text) e._text = text; (kids || []).forEach(k => e.appendChild(k)); return e; };
  const html = el("html", { lang: "th", class: "lq-ft" });
  const head = el("head"); const body = el("body");
  if (o.kioskClass) body.className = "fk-kiosk";
  html.appendChild(head); html.appendChild(body);
  const name = el("input", { id: "hsName", type: "text", value: "สมใจ" });
  const year = el("input", { id: "hsYear", type: "text", value: "2530" });
  const time = el("input", { id: "hsTime", type: "time", value: "10:30" });
  const form = el("form", { id: "hsForm" }, "", [el("label", {}, "ชื่อเล่น", [name]), year, time]);
  const result = el("section", { id: "hsResult", class: "hs-result" }, "", [
    el("h2", { id: "hsResTitle" }, "ดวงของคุณ"),
    el("p", { id: "hsResSub", class: "hs-sub" }, "สมใจ · เกิดวันจันทร์ที่ 12 มีนาคม 2530 เวลา 10:30 น."),
    el("div", { id: "pn-ov", class: "hs-panel", role: "tabpanel" }, "", [
      el("p", {}, "ช่วงนี้งานเดินหน้าได้ดี ค่อย ๆ ทำทีละขั้นแล้วจะเห็นผล"),
      el("p", {}, "คุณสมใจ มีเสน่ห์ในการพูด"),
      el("ul", {}, "", [el("li", {}, "การเงิน: วางแผนใช้จ่ายให้ชัด"), el("li", {}, "ความรัก: ใส่ใจคนใกล้ตัว")]),
    ]),
    el("div", { id: "pn-th", class: "hs-panel", role: "tabpanel", hidden: "" }, "", [el("p", {}, "แผงที่ซ่อนอยู่ไม่ถูกอ่าน")]),
  ]);
  const main = el("main", {}, "", [form, result]);
  body.appendChild(main);
  const snap = () => JSON.stringify(result.all().concat([result]).map(e => [e.tagName, e.attrs, e.className, e._text, e._hidden, e.children.length]));
  const doc = {
    readyState: "complete", documentElement: html, head, body, visibilityState: "visible", hidden: false,
    createElement: t => { const e = new El(t); made.push(e); return e; },
    createTextNode: t => { const e = new El("#text"); e.nodeType = 3; e._text = String(t); return e; },
    createRange: () => ({ selectNodeContents() {}, setStart() {}, setEnd() {} }),
    getElementById: id => (html.id === id ? html : html.querySelector("#" + id)),
    querySelector: s => html.querySelector(s), querySelectorAll: s => html.querySelectorAll(s),
    addEventListener: (t, f) => on(listeners.doc, t, f), removeEventListener() {},
  };
  const synthLs = {};
  let voices = o.voices || [];
  const synth = {
    speaking: false, paused: false, pending: false,
    getVoices: () => voices.slice(),
    speak(u) { rec.speak.push(u); this.speaking = true; },
    cancel() { rec.cancel++; this.speaking = false; },
    pause() { rec.pause++; this.paused = true; },
    resume() { rec.resume++; this.paused = false; },
    addEventListener: (t, f) => on(synthLs, t, f), removeEventListener() {},
  };
  function Utter(text) { this.text = String(text); this.lang = ""; this.voice = null; this.rate = 1; this.pitch = 1; this.volume = 1; this.onend = null; this.onerror = null; this.onstart = null; this.onboundary = null; }
  Utter.prototype.addEventListener = function (t, f) { const k = "_on" + t; (this[k] = this[k] || []).push(f); };
  const fire = (u, t, ev) => { const e = Object.assign({ type: t, utterance: u }, ev || {}); if (typeof u["on" + t] === "function") u["on" + t](e); for (const f of u["_on" + t] || []) f(e); };
  const timers = [];
  const win = {
    LQUX: o.on === false ? { on: () => false } : { on: () => true },
    LQI18N: { lang: o.lang || "th" },
    document: doc, location: { pathname: "/horoscope.html", search: o.search || "", hash: "" },
    navigator: { userAgent: "test" },
    addEventListener: (t, f) => on(listeners.win, t, f), removeEventListener() {}, dispatchEvent() { return true; },
    setTimeout: (f) => { timers.push(f); return timers.length; }, clearTimeout() {},
    requestAnimationFrame: f => { timers.push(f); return timers.length; },
    MutationObserver: function () { this.observe = () => {}; this.disconnect = () => {}; },
    getComputedStyle: e => ({ display: e && e._hidden ? "none" : "block", visibility: "visible", maxHeight: "none", getPropertyValue: () => "" }),
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    CustomEvent: function (t, d) { this.type = t; this.detail = d && d.detail; },
    Event: function (t) { this.type = t; },
  };
  if (o.synth !== false) { win.speechSynthesis = synth; win.SpeechSynthesisUtterance = Utter; }
  win.window = win; win.self = win;
  const flush = () => { for (let i = 0; i < 20 && timers.length; i++) timers.splice(0).forEach(f => { try { f(); } catch (e) { /* page keeps working */ } }); };
  const run = () => { vm.runInNewContext(read("lensiq-ux-result.js"), { window: win, globalThis: win, setTimeout: win.setTimeout, clearTimeout: win.clearTimeout, console }); flush(); };
  const fireWin = t => { for (const f of (listeners.win[t] || []).slice()) f({ type: t }); flush(); };
  const fireDoc = t => { for (const f of (listeners.doc[t] || []).slice()) f({ type: t }); flush(); };
  const visible = e => { for (let a = e; a; a = a.parentElement) if (a._hidden || (a.style && a.style.display === "none")) return false; return true; };
  const ctl = k => html.querySelectorAll('[data-lqux-say="' + k + '"]').filter(visible)[0] || null;
  const setVoices = v => { voices = v; (synthLs.voiceschanged || []).forEach(f => f({ type: "voiceschanged" })); if (typeof synth.onvoiceschanged === "function") synth.onvoiceschanged({}); flush(); };
  return { win, doc, html, body, result, rec, synth, made, run, flush, fireWin, fireDoc, ctl, setVoices, snap, fire, el, listeners };
}
const tap = (P, k) => { const b = P.ctl(k); assert.ok(b, "control " + k + " shown"); b.dispatch("click"); P.flush(); };

test("A4 in a page: play shown with a local voice; nothing spoken until tapped; local voice only; no name / birth data", () => {
  const P = makePage({ voices: [NET_TH, LOC_TH, LOC_EN] });
  const before = P.snap();
  P.run();
  assert.ok(P.ctl("play"), "play button shown (local Thai voice on the device)");
  assert.equal(P.ctl("play").textContent.includes("ฟังหมอฮู้อ่าน"), true, "label ฟังหมอฮู้อ่าน");
  assert.equal(P.rec.speak.length, 0, "nothing spoken on load");
  P.setVoices([NET_TH, LOC_TH, LOC_EN]);
  P.result.querySelector("li").dispatch("focusin"); P.flush();
  assert.equal(P.rec.speak.length, 0, "nothing spoken on voiceschanged / re-render");
  const personal = P.ctl("personal");
  assert.ok(personal, "the name / birth-data toggle is shown");
  assert.equal(personal.checked, false, "the toggle is off by default");
  tap(P, "play");
  assert.equal(P.rec.speak.length, 1, "one piece at a time after the tap");
  const u = P.rec.speak[0];
  assert.equal(u.voice, LOC_TH, "the local Thai voice (never the network default)");
  assert.equal(u.voice.localService, true);
  assert.ok(Math.abs(u.rate - 1) < 1e-9, "normal speed");
  // run through every piece: none holds the name / birth data, the hidden panel is not read
  for (let i = 0; i < 20 && P.rec.speak.length && P.rec.speak[P.rec.speak.length - 1] !== P._last; i++) {
    const last = P.rec.speak[P.rec.speak.length - 1]; P._last = last; P.fire(last, "end"); P.flush();
  }
  const said = P.rec.speak.map(x => x.text).join(" | ");
  assert.ok(said.includes("ช่วงนี้งานเดินหน้าได้ดี") && said.includes("ใส่ใจคนใกล้ตัว"), "the result text is read: " + said);
  for (const bad of ["สมใจ", "2530", "10:30", "มีนาคม", "แผงที่ซ่อนอยู่", "ชื่อเล่น"]) assert.ok(!said.includes(bad), "not read by default: " + bad + " in " + said);
  assert.ok(P.rec.speak.every(x => x.voice === LOC_TH), "every piece uses the local voice");
  assert.equal(P.snap(), before, "the result element is not changed (readings byte-identical)");
});

test("A4b pause / resume / stop / speed / personal toggle reach speechSynthesis", () => {
  const P = makePage({ voices: [LOC_TH] });
  P.run();
  tap(P, "play");
  assert.equal(P.rec.speak.length, 1);
  tap(P, "pause");
  assert.equal(P.rec.pause, 1, "pause");
  const resume = P.ctl("resume") || P.ctl("play");
  assert.ok(resume, "resume control while paused");
  resume.dispatch("click"); P.flush();
  assert.equal(P.rec.resume, 1, "resume");
  assert.equal(P.rec.speak.length, 1, "resume does not speak again");
  const rate = P.ctl("rate");
  assert.ok(rate, "speed control");
  rate.value = "1.2"; rate.dispatch("change"); rate.dispatch("input"); P.flush();
  const last = P.rec.speak[P.rec.speak.length - 1];
  assert.ok(Math.abs(last.rate - 1.2) < 1e-9 || P.rec.speak.length === 1, "speed applies");
  P.fire(last, "end"); P.flush();
  assert.ok(Math.abs(P.rec.speak[P.rec.speak.length - 1].rate - 1.2) < 1e-9, "next piece at 1.2x");
  const c0 = P.rec.cancel;
  tap(P, "stop");
  assert.ok(P.rec.cancel > c0, "stop cancels");
  const n = P.rec.speak.length;
  P.fire(P.rec.speak[n - 1], "end"); P.flush();
  assert.equal(P.rec.speak.length, n, "after stop nothing more is spoken");
  // the toggle: name / birth data read only when the user turns it on
  const t = P.ctl("personal"); t.checked = true; t.dispatch("change"); P.flush();
  tap(P, "play");
  for (let i = 0; i < 20; i++) { const u = P.rec.speak[P.rec.speak.length - 1]; const k = P.rec.speak.length; P.fire(u, "end"); P.flush(); if (P.rec.speak.length === k) break; }
  assert.ok(P.rec.speak.slice(n).map(x => x.text).join(" ").includes("สมใจ"), "toggle on: the name is read");
  for (const v of [0.8, 1.2]) assert.ok(P.ctl("rate").querySelectorAll("option").some(op => Number(op.value || op.getAttribute("value")) === v), "speed option " + v);
});

test("A5 hidden: no speechSynthesis / network voices only / other language only / crisis", () => {
  for (const [why, o] of [["no speechSynthesis", { synth: false }], ["network voices only", { voices: [NET_TH, NET_EN] }],
    ["local voice in another language only", { voices: [LOC_EN, LOC_ZH, NET_TH] }], ["no voices", { voices: [] }],
    ["EN page, only a Thai local voice", { voices: [LOC_TH, NET_EN], lang: "en" }]]) {
    const P = makePage(o);
    P.run();
    assert.equal(P.ctl("play"), null, why + ": no play button");
    assert.equal(P.rec.speak.length, 0, why + ": nothing spoken");
  }
  const L = makePage({ voices: [] });
  L.run();
  assert.equal(L.ctl("play"), null, "no voice yet");
  L.setVoices([NET_TH, LOC_TH]);
  assert.ok(L.ctl("play"), "a local voice arriving later shows the button");
  assert.equal(L.rec.speak.length, 0, "and still nothing spoken");
  const C = makePage({ voices: [LOC_TH] });
  C.run();
  tap(C, "play");
  const c0 = C.rec.cancel;
  C.html.setAttribute("data-lq-crisis", "1");
  C.fireWin("lq-crisis"); C.flush();
  assert.ok(C.rec.cancel > c0, "crisis: speech stopped");
  assert.equal(C.ctl("play"), null, "crisis: no play button shown");
  const n = C.rec.speak.length; C.fire(C.rec.speak[n - 1], "end"); C.flush();
  assert.equal(C.rec.speak.length, n, "crisis: nothing more spoken");
  const K = makePage({ voices: [LOC_TH] });
  K.html.setAttribute("data-lq-calm", "");
  K.run();
  assert.equal(K.ctl("play"), null, "calm state: no play button");
});

test("A6 stops on page leave and on a language switch; a cancelled piece never starts the next", () => {
  const cases = [["pagehide", P => P.fireWin("pagehide")], ["beforeunload", P => P.fireWin("beforeunload")],
    ["visibilitychange", P => { P.doc.visibilityState = "hidden"; P.doc.hidden = true; P.fireDoc("visibilitychange"); P.fireWin("visibilitychange"); }],
    ["lq-lang", P => { P.win.LQI18N.lang = "en"; P.html.setAttribute("lang", "en"); P.fireWin("lq-lang"); }]];
  for (const [why, leave] of cases) {
    const P = makePage({ voices: [LOC_TH, LOC_EN] });
    P.run();
    tap(P, "play");
    assert.equal(P.rec.speak.length, 1, why + ": speaking");
    const c0 = P.rec.cancel;
    leave(P);
    assert.ok(P.rec.cancel > c0, why + ": speechSynthesis.cancel() called");
    P.fire(P.rec.speak[0], "end"); P.fire(P.rec.speak[0], "error", { error: "interrupted" }); P.flush();
    assert.equal(P.rec.speak.length, 1, why + ": nothing spoken after leaving");
  }
});

test("A7 kiosk: speaker off by default; the clear speaker toggle turns the button on", () => {
  for (const o of [{ search: "?kiosk=1" }, { search: "?booth" }, { kioskClass: true }]) {
    const P = makePage(Object.assign({ voices: [LOC_TH] }, o));
    P.run();
    assert.equal(P.ctl("play"), null, JSON.stringify(o) + ": no play button by default");
    const s = P.ctl("speaker");
    assert.ok(s, JSON.stringify(o) + ": speaker toggle shown");
    assert.equal(s.checked, false, "speaker off by default");
    s.checked = true; s.dispatch("change"); P.flush();
    assert.ok(P.ctl("play"), JSON.stringify(o) + ": play after the speaker is switched on");
    assert.equal(P.rec.speak.length, 0, "still nothing spoken until tapped");
  }
  const N = makePage({ voices: [LOC_TH] });
  N.run();
  assert.equal(N.ctl("speaker"), null, "not kiosk: no speaker toggle needed");
});

test("A8 switch OFF: zero bytes, zero requests; speech never touched", () => {
  const src = read("lensiq-ux-result.js");
  for (const LQUX of [undefined, { on: () => false }]) {
    const touched = [];
    const trap = name => new Proxy({}, { get(_, k) { touched.push(name + "." + String(k)); throw new Error("touched " + name + "." + String(k)); } });
    const win = { LQUX, document: trap("document"), speechSynthesis: trap("speechSynthesis"), location: { pathname: "/horoscope.html", search: "" },
      SpeechSynthesisUtterance: function () { touched.push("SpeechSynthesisUtterance"); },
      addEventListener: () => touched.push("addEventListener"), setTimeout: () => touched.push("setTimeout") };
    win.window = win;
    vm.runInNewContext(src, { window: win, globalThis: win, setTimeout: win.setTimeout });
    assert.deepEqual(touched, [], "nothing touched with LQUX " + (LQUX ? "off" : "missing"));
  }
  const PIN = {
    "tarot.html": "05f5151fa60ad620c3932dec3f094742b89a04621d6fe3291ea22a318123a373",
    "zodiac.html": "f469e9f46b0be8d91dd219a30056c9bdbf56775d1233c67d4c816f23d611a18e",
    "horoscope.html": "fe75bb29dd3ca38f5d6d881123a7cad8dc378f1b5ce0c76c666303c1206099ee",
    "numbers.html": "a66c06c862f297047d19bb15efba5436290dc8e6b06baad5f2839c26bb9cdbe3",
    "iching.html": "df84690efc138e4ab41458763c3d6d90770a04b6ffdb9b67f66b6cabb2230bc6",
    "dream.html": "fb266eba56d69639ee341d27c519cce13d6f231e1033466bae6288dada8c1b9c",
    "luckycolor.html": "f47c9023b4b59eca06258645b38d79ce5a550c841b7484bf5af78681e63e43b2",
    "fortune.html": "a2a6efffafebc6656c9c13ec2a2cf5d86e07c9209ba265ced6b2b18faa14c238",
    "lensiq-ux.js": "2fbf9039838292d19a40ea743e2e2ba347289742dad283864b027b379881a324", // relock12 (?v=4 only), relock14 (?v=5 only)
    // relock35 (owner-approved 2026-12-24, entry 204): re-pinned only, lensiq-config.js: T1 loader (fortune-paid.js + pay check when LENSIQ_FORTUNE_PAID is true)
    // relock36 (g1c, owner-approved 2026-12-24 (entry 204) T2): re-pinned only, lensiq-config.js loads lensiq-pay-unlock.js, not lensiq-pay.js
    // relock37 (g1d CI fix, 2026-12-24): re-pinned only, lensiq-config.js: the T1/T2 loader merged into the beta block, 974 bytes fewer, same behaviour
    "lensiq-config.js": "771ec374a7393da5ce4479d7ee3f6c3d4a0ec423caa9cca2e6278ff1de77b626",
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e",
    // relock22 (S42h, owner entry 176, parked 151): build-site re-pinned: deep/ system segment [a-z][a-z0-9]* (lek7), nothing else
    // relock35 (owner-approved 2026-12-24, entry 204): re-pinned only, build-site.mjs: one ALLOW line pay/index.html (O9)
    // relock37 (g1d CI fix, 2026-12-24): re-pinned only, build-site.mjs: --list waits for the pipe before exit (same text)
    // relock38 (g1e, 2026-12-25): re-pinned only, build-site.mjs: the --list change is taken back, same bytes as relock35 (main + the ALLOW line)
    "tools/build-site.mjs": "2f38193ca3c5a1f5206d49924fc12a01ef1e741a61dff8a62e6dd1374fadd557",
  };
  // relock3 (S19 language batch, owner entry 137): zodiac / numbers / iching / dream.html carry the S19 ?v bumps; other pins as on main b2137093
  for (const [f, h] of Object.entries(PIN)) assert.equal(sha(f), h, f + " bytes as on main b2137093");
  const mods = /var MODULES = \[([^\]]*)\]/.exec(read("lensiq-ux.js"));
  assert.ok(mods, "MODULES list");
  assert.deepEqual([...mods[1].matchAll(/"([^"]+)"/g)].map(x => x[1]), ["lensiq-ux-brand.js?v=1", "lensiq-ux-result.js?v=1",
    "lensiq-ux-ritual.js?v=1", "lensiq-ux-today.js?v=1", "lensiq-ux-biz.js?v=1", "lensiq-ux-art.js?v=5", "lensiq-ux-deck.js?v=1"], "no new module");
  const rootFiles = fs.readdirSync(ROOT);
  for (const f of rootFiles.filter(n => /\.html$/.test(n))) {
    const h = read(f);
    assert.doesNotMatch(h, /<script[^>]+lensiq-ux-result\.js/, f + ": lensiq-ux-result.js never loaded by a page");
    assert.doesNotMatch(h, /lqux-say/, f);
  }
  for (const f of rootFiles.filter(n => /\.js$/.test(n) && n !== "lensiq-ux-result.js")) assert.doesNotMatch(read(f), /lqux-say|ฟังหมอฮู้อ่าน/, f + ": read-aloud code only in lensiq-ux-result.js");
  assert.match(src, /lqux-say/, "read-aloud lives in lensiq-ux-result.js");
  assert.match(src, /localService\s*===\s*true/, "local voices only, strictly");
  for (const re of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /\bimport\s*\(/, /https?:\/\/(?!www\.w3\.org)/]) assert.doesNotMatch(src, re, "no network API: " + re);
});
