// RE-LOCK relock183 (2027-01-02, lane fix2 integ-train-seo6-0102, owner approval 2 Jan 2027): merge onto stack2: help.html pin = current help.html (legal.js ?v=8); value-only.
// RE-LOCK relock161 (2027-01-02, lane SEO integ-train-seo5-0102, OWNER ORDER: merge train, SEO on top of the golive stack): value-only re-pin caused by the stack combination:
//   help.html sha256 75c9c9e7... -> ef668626... (the legal-draft text, relock138/139; the SEO train does not touch help.html); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock161/REASON.txt
// RE-LOCK relock138 (2027-01-01, lane legal integ-golive-legal-0101, OWNER ORDER entry 240 addendum, legal-draft text swap):
//   value-only re-pin: sha256 of help.html 75c9c9e7... -> ef668626...; no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock138/REASON.txt
// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock93/REASON.txt
// tests/unit/ux-s10d-deck-1213.test.js — UX round slot S10d (owner entries 122-124): the owner's own minor arcana TW / TC / TS / TP
// 01-14 (01 Ace … 10, 11 Page, 12 Knight, 13 Queen, 14 King) that landed in ux/images-in/ join our Master Hoo deck (LQArt.DECK of
// lensiq-ux-art.js, shown by lensiq-ux-deck.js) behind the SAME OFF UX switch; cards that fail the checks (a card shape other
// than 3:5) keep the vendor art; the B2B category heroes G05-G11 are encoded but wired nowhere (no UX module has a placement on
// the cat-*.html pages, and a new hook would change those pages with the switch off). Written and locked BEFORE the code
// (~/LENSIQ-field/evals/ux-s10d-deck-1213/). Unit tests only (no new e2e file: Chrome shards are near their 50-min ceiling).
// Fails on origin/main 41d0baae (36 own cards; four small faces above the AVIF target; no G code in the manifest).
//   D1 LQArt.DECK holds at least the 69 own cards that pass on 2026-12-13 (all 78 but T03 T08 T09 T20 T21 TP01 TP10 TP14 TS05,
//      whose originals are not 3:5); every DECK code is a manifest T code (approved, opaque), and every manifest T code is in DECK
//   D2 the tarot page stays inside the locked on-state budget however many own cards land: every face AVIF at 240 <= 11 500
//      bytes and at 480 <= 36 000, so card back (540 AVIF) + ten small + two large faces <= 220 000 for ANY draw (ux-s10c K3)
//   D3 G05-G11 encoded: class G, approved, opaque, names lensiq-cat-g05 … g11, steps 540 / 1080 with AVIF + WebP + JPEG, files on
//      disk with the manifest bytes (540 <= 90 000, 1080 <= 250 000: S10 I4 caps); they are in neither WIRED nor DECK, and no
//      page / script / stylesheet names them
//   D4 switch OFF = zero new requests, zero byte change: the pages of the speed budgets (help / fortune / tarot / lek7) and the
//      seven cat-*.html pages keep their main bytes; lensiq-ux.js MODULES is exactly main's list (lensiq-ux-art.js?v=1 stays:
//      S10 I5 and S10c K7 pin ?v=1, a locked test is never loosened); nav.js and tools/build-site.mjs untouched (art/ux/
//      stays unpublished)
//   D5 the vendor RWS deck and its CREDITS stay (the owner retires them after confirming 78 own cards): 78 vendor/tarot/*.jpg
//      files of tarot-kb.js exist, CREDITS.txt keeps its bytes
// RE-LOCK relock1 (2026-12-14, slot S15, owner inbox entry 132): item 7 puts G05-G11 at the top of the cat-*.html pages behind
//      the UX switch, so D3 now wants them WIRED (rows [lensiq-cat-gNN, [540, 1080], "jpg"]), still not in DECK, and named by
//      lensiq-ux-art.js only (no page, no other script / stylesheet / json); item 5 (?v pins) makes D4's MODULES entry
//      "lensiq-ux-art.js?v=2"; item 4 re-pins tools/build-site.mjs to its new bytes. D4 still pins the bytes of the budget pages
//      and of all seven cat-*.html pages (the hero comes from the module, no page hook) and nav.js. D1 D2 D5 unchanged.
// RE-LOCK relock2 (2026-12-14, slot S17b, owner entries 130 + 134 under 132-5 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (mascot animations; X2 had already changed them at ?v=2), so its one MODULES entry is
// "lensiq-ux-art.js?v=3" (was ?v=2). Only the ?v literal in D4 changed; nothing else.
// RE-LOCK relock7 (2026-12-14, slot S23c, OWNER-APPROVED: owner inbox entry 132 item 5, "relocks approved (X2 and the ?v pins)"; on integ-train-1214c 5593958c = main 45277179 + S24c + S26): D4 re-pins fortune.html,
//      tarot.html and lek7.html, whose only change is i18n ?v literals for the S23 EN / ZH language fixes. Every other pin
//      (lensiq-ux.js / MODULES as S17b set them) and assertion unchanged.
//      (Numbered after every repo and field folder: S23 / S23b used unmerged numbers with other bytes, S25b holds the next ones.
//      S25b relocks the same pins for lensiq-busy.js ?v=5; whichever merges second re-takes these hashes on top of the other.)
// RE-LOCK relock9 (2026-12-15, slot S30 a11y-s30-1215 on main 800e57b6, OWNER-APPROVED: owner inbox entry 132 item 5 ?v / hash
//      relocks; source owner entries 143-145, Codex branch codex/a11y-mediums-1214 reviewed hunk by hunk): D4 re-pins tarot.html (its one change: tarot.css?v=5 -> ?v=6).
//      Only these sha256 values changed; every other pin, page list and assertion unchanged. Numbered past repo and field.
// RE-LOCK relock10 (2026-12-15, slot S34 ux-s34-1215 on main 37feeb2a, owner entries 151-152 image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: image set 5 swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=4" (was ?v=3). Only the ?v literal in D4 changed; nothing else. Numbered past repo and field.
// RE-LOCK relock11 (2026-12-16, slot S34c ux-s34c-1216 on main 9259cdde, owner entry 157 (parked 124 APPROVED) image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: the other 7 set-5 codes swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=5" (was ?v=4). Only the ?v literal in D4 changed; nothing else. Numbered past repo and field.
// RE-LOCK relock15 (2026-12-17, slot S38 beta-s38b-1217 on main 4902e29d, OWNER-APPROVED: owner inbox entries 158 / 159 / 164 / 167
// and 132 item 5 (?v relocks); ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock15/): D4: help / fortune / lek7 / tarot / cat-* .html (?v=33 of lensiq-config.js
// only) and tools/build-site.mjs (option B, public build only) re-pinned to their new bytes.
// Pins only: every assertion and every other pin unchanged; normal visitors (no ?beta=1) get the same switches as on main.
// RE-LOCK relock16 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entries 162 / 163 /
//   164 ("Build fortune-deep.js behind a new OFF switch, beta turns it on") / 170 item 3, and 132 item 5 (?v and similar pins
//   take labelled relocks); ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock16/):
// D4:
//   pins only: the sha256 pins of the files this branch changes re-pinned to their new bytes: the pages (lensiq-config.js ?v=34 only)
//   and lensiq-config.js (LENSIQ_FORTUNE_DEEP default-false line + one beta-only loader line for fortune-deep.js). No assertion
//   changed, no pin removed; normal visitors (no ?beta=1) get the same switches and scripts as on main. Numbered past repo and field.
// RE-LOCK relock17 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entry 170 item 3
//   ("S42b fortune-deep.js": deep/ shipped on the public site only) and 162-164, 132 item 5; ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock17/):
// D4:
//   pins only: the tools/build-site.mjs sha256 pin re-pinned to its new bytes (one ALLOW line for deep/<system>/<lang>/<area>.json +
//   deep/index.json, and deep/ added to isDevOnly so a customer bundle never carries it). No assertion changed, no pin removed.
// RE-LOCK relock19 (2026-12-19, slot S42i deep-s42i-1219 on main ddf09a84, OWNER-APPROVED: owner inbox entries 176 / 181 ("wire the systems
//   with the S42b pattern") and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock19/):
// D4:
//   pins only: lensiq-config.js (its beta-only deep loader names 9 more reading pages + fortune-deep.js?v=2) and its ?v=35 on the pages
//   (digests) re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same switches and scripts as on main.
// RE-LOCK relock20 (2026-12-19, slot S42n deep-s42n-1219 on main 3a080366, OWNER-APPROVED: owner inbox entry 183 (fortune-ai.js in beta on
//   luckycolor / planner, both wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock20/):
// D4:
//   pins only: lensiq-config.js (beta-only: fortune-ai.js on luckycolor / planner, the deep loader names them, fortune-deep.js?v=3) and its
//   ?v=36 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock21 (2026-12-19, slot S42o deep-s42o-1219 on main ca9edb63, OWNER-APPROVED: owner inbox entry 183 (phase 2: compat and pet
//   wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock21/):
// D4:
//   pins only: lensiq-config.js (beta-only: the deep loader also names compat / petread, fortune-deep.js?v=4; +15 bytes) and its
//   ?v=37 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock22 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock22/): D4 pins only: the pages whose lensiq-config.js tag is ?v=38 (help, fortune, lek7,
//   tarot and the seven cat-* pages) re-pinned to their new bytes. No assertion changed, no pin removed.
// RE-LOCK relock23 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows; ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock23/): D4 pins only: the cat-* pages, fortune / help / lek7 / tarot.html
//   re-pinned to their new bytes: the pages' lensiq-config.js?v=38 -> ?v=39 (and compat.html compat-ui.js?v=5 -> ?v=6), lensiq-config.js
//   fortune-deep.js?v=5 -> ?v=6; each changed file differs from main only in those ?v pins (checked); normal visitors get the same scripts as on
//   main. No assertion changed, no pin removed.
// RE-LOCK relock24 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH deep rows for astro /
//   iching / compat / compatn under ?beta=1; ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock24/): D4 pins only: 11 files (cat-education.html /
//   cat-fortune.html / cat-health.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=39 -> ?v=40, lensiq-config.js
//   fortune-deep.js?v=6 -> ?v=7; each changed file differs from main only in those ?v pins (checked); normal visitors get the same scripts as on
//   main. No assertion changed, no pin removed.
// RE-LOCK relock25 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: dream EN / ZH deep rows under ?beta=1 +
//   fix9; ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock25/): D4 pins only: 11 files (cat-education.html / cat-fortune.html / cat-health.html ...)
//   re-pinned to their new bytes: the pages' lensiq-config.js?v=40 -> ?v=41, lensiq-config.js fortune-deep.js?v=7 -> ?v=8; each changed file differs
//   from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock26 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock26/): D4 pins only: 11 files (cat-education.html / cat-fortune.html / cat-health.html / cat-hr.html
//   ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=41 -> ?v=42, lensiq-config.js fortune-deep.js?v=8 -> ?v=9 and fengshui.html
//   added to its ?beta=1 fortune-deep page list (a beta-only line; normal visitors get the same scripts as on main); every changed page / tool
//   differs from main only in those ?v pins (checked). No assertion changed, no pin removed.
// RE-LOCK relock27 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock27/): D4 pins only: 11 files
//   (cat-education.html / cat-fortune.html / cat-health.html / cat-hr.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=42 ->
//   ?v=43, lensiq-config.js fortune-deep.js?v=9 -> ?v=10; each changed page / tool / script differs from main only in those ?v pins (checked); normal
//   visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock28 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock28/): S57 pins
//   only: 11 files (cat-education.html / cat-fortune.html / cat-health.html / cat-hr.html ...) re-pinned to their new bytes: the pages'
//   lensiq-config.js?v=43 -> ?v=44, lensiq-config.js fortune-deep.js?v=10 -> ?v=11; each changed page / tool / script differs from main only in those
//   ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock29 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock29/): S59 pins only: 11
//   files (cat-education.html / cat-fortune.html / cat-health.html / cat-hr.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=44
//   -> ?v=45, lensiq-config.js fortune-deep.js?v=11 -> ?v=12; each changed page / tool / script differs from main only in those ?v pins (checked);
//   normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock30 (2026-12-23, slot S64b, branch integ-speed-s64b-1223 on main 76b2171f, mobile speed pass, owner entry 200 item 4;
//   ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock30/): pins: tarot.html and lek7.html sha256
//   only: fortune-period.js ?v=6 -> ?v=7 in the nine pages that load it (preload + script; checked: no other byte of the listed files differs from main 76b2171f).
//   No assertion changed, no pin removed.
// RE-LOCK relock91 (2026-12-29, lane SEO integ-seo-1229b on integ-seo-1229 e71e3184, OWNER-APPROVED Tum 29 Dec, PARKED 236): value-only re-pin, no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/ux-s10d-deck-1213/relock91/REASON.txt
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
const MAN = () => JSON.parse(read("art/ux/manifest.json"));
const SUITS = ["W", "C", "S", "P"];
const ALL78 = Array.from({ length: 22 }, (_, i) => "T" + String(i).padStart(2, "0"))
  .concat(SUITS.flatMap(s => Array.from({ length: 14 }, (_, i) => "T" + s + String(i + 1).padStart(2, "0"))));
const NOT_3x5 = ["T03", "T08", "T09", "T20", "T21", "TP01", "TP10", "TP14", "TS05"];
const PASS_1213 = ALL78.filter(c => !NOT_3x5.includes(c));
const G = { G05: "cat-education", G06: "cat-fortune", G07: "cat-health", G08: "cat-hr", G09: "cat-marketing", G10: "cat-security", G11: "cat-studio" };

function art() {
  const win = { addEventListener() {} };
  const ctx = { window: win, console, location: { pathname: "/tarot.html", search: "", hostname: "localhost" },
    localStorage: { getItem: () => null, setItem() { throw new Error("no storage write"); }, removeItem() {} } };
  win.location = ctx.location; win.localStorage = ctx.localStorage;
  vm.createContext(ctx);
  vm.runInContext(read("lensiq-ux-art.js"), ctx);
  return win.LQArt;
}

test("D1 DECK holds the 69 own cards that pass (all but the 9 not 3:5), in step with the manifest", () => {
  assert.equal(PASS_1213.length, 69);
  const a = art(), m = MAN();
  const deck = Object.keys(a.DECK);
  for (const c of PASS_1213) assert.ok(deck.includes(c), "own card in DECK: " + c);
  assert.ok(deck.length >= 69 && deck.length <= 78, "deck " + deck.length + "/78");
  for (const c of deck) {
    assert.ok(ALL78.includes(c), "a card code: " + c);
    assert.equal(m.codes[c] && m.codes[c].approved, true, c + " approved in the manifest");
    assert.equal(m.codes[c].transparent, false, c + " opaque");
  }
  for (const c of Object.keys(m.codes).filter(x => /^T/.test(x))) assert.ok(deck.includes(c), "manifest T code in DECK: " + c);
});

test("D2 every face AVIF under its target: the tarot on-state art stays <= 220 000 for any draw", () => {
  const m = MAN(), CAP = { 240: 11500, 480: 36000 };
  const T = Object.keys(m.codes).filter(c => /^T/.test(c));
  assert.ok(T.length >= 69, "faces " + T.length);
  for (const c of T) {
    for (const s of [240, 480]) {
      const f = m.codes[c].files.find(x => x.size === s && x.fmt === "avif");
      assert.ok(f, c + " " + s + " avif");
      assert.ok(f.bytes <= CAP[s], c + " " + s + " avif " + f.bytes + " > " + CAP[s]);
      assert.equal(fs.statSync(path.join(ROOT, f.path)).size, f.bytes, f.path + " bytes as in the manifest");
    }
  }
  const back = m.codes.B04.files.find(f => f.size === 540 && f.fmt === "avif").bytes;
  assert.ok(back + 10 * CAP[240] + 2 * CAP[480] <= 220000, "worst case " + (back + 10 * CAP[240] + 2 * CAP[480]));
});

test("D3 G05-G11 encoded (540 / 1080, AVIF + WebP + JPEG), wired as the cat-page heroes (relock1), named by no page", () => {
  const a = art(), m = MAN();
  for (const [code, page] of Object.entries(G)) {
    const e = m.codes[code];
    assert.ok(e, code + " (" + page + ") in the manifest");
    assert.equal(e.class, "G", code + " class");
    assert.equal(e.name, "lensiq-cat-" + code.toLowerCase(), code + " name");
    assert.equal(e.approved, true, code + " approved");
    assert.equal(e.transparent, false, code + " opaque");
    for (const s of [540, 1080]) for (const f of ["avif", "webp", "jpg"]) {
      const x = e.files.find(y => y.size === s && y.fmt === f);
      assert.ok(x, code + " " + s + " " + f);
      assert.equal(x.path, "art/ux/" + e.name + "-" + s + "." + f, code + " path");
      assert.ok(Math.max(...x.px) <= s, x.path + " px");
      assert.ok(x.bytes <= (s <= 540 ? 90000 : 250000), x.path + " " + x.bytes);
      assert.equal(fs.statSync(path.join(ROOT, x.path)).size, x.bytes, x.path + " bytes as in the manifest");
    }
    assert.equal(e.files.length, 6, code + " six files");
    assert.deepEqual(JSON.parse(JSON.stringify(a.WIRED[code] || null)), [e.name, [540, 1080], "jpg"], code + " wired (relock1)");
    assert.ok(!Object.prototype.hasOwnProperty.call(a.DECK, code), code + " not in the deck");
  }
  for (const f of fs.readdirSync(ROOT).filter(n => /\.(html|js|css|json|webmanifest)$/.test(n) && n !== "lensiq-ux-art.js")) {
    assert.doesNotMatch(read(f), /lensiq-cat-g\d/, f + " names a G file");
  }
});

test("D4 switch OFF: budget pages and cat-* pages keep their bytes; MODULES as on main (?v=1 pinned); nav.js / build-site untouched", () => {
  const PIN = {
    "help.html": "c1ceb56f940774580a9b65d9d2fbbfe8df37a799c3f6d8cb2a43f954d4a96eb4",
    "fortune.html": "a2a6efffafebc6656c9c13ec2a2cf5d86e07c9209ba265ced6b2b18faa14c238", // relock7 (S23c: ?v of zh-fortune-hub.js only)
    "tarot.html": "05f5151fa60ad620c3932dec3f094742b89a04621d6fe3291ea22a318123a373", // relock7 (S23c: ?v of zh-fortune-tarot.js / zh-kb-siamsee.js only)
    "lek7.html": "6aff5d2b407bd9a4d7b574699e3848264dc060adc701789148c7d88287fa7c33", // relock7 (S23c), relock34 (S72: ?v of lifecal.js only)
    "cat-education.html": "593857c1d16ba67529286995dd3610f5c3b2f7158c1d06c0f495b840349a4dfc",
    "cat-fortune.html": "0b1756c569f28e5d7c729eb620a4a542584e2f73f44d992d5353712588c9d9fb",
    "cat-health.html": "9864d1e41a33c6db3fb270126b15b0a05a8a3eb3e4b058f0e2889ab95ac80588",
    "cat-hr.html": "4c16828c44949b95140bde1fe61d1d8604dff99f9cb0fabb305a950c01085d92",
    "cat-marketing.html": "cf453cec612f101bf2466e90027428d5206688cd748dfd1df81fd8112364bb32",
    "cat-security.html": "4c3567b9d622e41a93532dfb6a447680dbf367540a9cc1a1c2075bba1be1149d",
    "cat-studio.html": "71c0ad7a4131c30f4d6e563d844f5a9a4eb59fec4ccc9c1a2270c15ef7a868c4",
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e",
    // relock18 (S42h, owner entry 176, parked 151): build-site re-pinned: deep/ system segment [a-z][a-z0-9]* (lek7), nothing else
    // relock31 (owner-approved 2026-12-24, entry 204): re-pinned only, build-site.mjs: one ALLOW line pay/index.html (O9)
    // relock32 (g1d CI fix, 2026-12-24): re-pinned only, build-site.mjs: --list waits for the pipe before exit (same text)
    // relock33 (g1e, 2026-12-25): re-pinned only, build-site.mjs: the --list change is taken back, same bytes as relock31 (main + the ALLOW line)
    "tools/build-site.mjs": "2f38193ca3c5a1f5206d49924fc12a01ef1e741a61dff8a62e6dd1374fadd557" // relock1: owner inbox 132 item 4
  };
  for (const [f, h] of Object.entries(PIN)) assert.equal(sha(f), h, f + " bytes as on main 41d0baae (build-site: S15 relock1)");
  const mods = /var MODULES = \[([^\]]*)\]/.exec(read("lensiq-ux.js"));
  assert.ok(mods, "MODULES list");
  assert.deepEqual([...mods[1].matchAll(/"([^"]+)"/g)].map(x => x[1]), ["lensiq-ux-brand.js?v=1", "lensiq-ux-result.js?v=1",
    "lensiq-ux-ritual.js?v=1", "lensiq-ux-today.js?v=1", "lensiq-ux-biz.js?v=1", "lensiq-ux-art.js?v=5", "lensiq-ux-deck.js?v=1"]); // relock1, relock2 (?v=3), relock10 (?v=4), relock11 (?v=5)
  for (const f of fs.readdirSync(ROOT).filter(n => /\.html$/.test(n))) {
    const t = read(f);
    assert.doesNotMatch(t, /art\/ux\//, f + " names art/ux/");
    assert.doesNotMatch(t, /lensiq-ux-(art|deck)\.js/, f + " loads an art module");
  }
});

test("D5 the vendor RWS deck and its CREDITS stay", () => {
  const kb = require(path.join(ROOT, "tarot-kb.js"));
  assert.equal(kb.cards.length, 78);
  for (const c of kb.cards) assert.ok(fs.statSync(path.join(ROOT, c.img)).size > 0, "vendor file " + c.img);
  assert.equal(sha("vendor/tarot/CREDITS.txt"), "bd29004c1689ba6a0ae03babacd5271f76fbafd5aa2c3aac4c6dabb632fd1b24", "CREDITS.txt kept");
});
