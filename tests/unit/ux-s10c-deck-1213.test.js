// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock93/REASON.txt
// tests/unit/ux-s10c-deck-1213.test.js — UX round slot S10c (owner entry 123, 2026-12-13 16:30 "tarot art swap APPROVED"):
// our own หมอฮู้ / Master Hoo tarot deck (ux/images-in/T00-T21, card back B04) on tarot.html, the daily card, the share card and
// print, behind the SAME OFF UX switch (window.LQUX.on(); dev mode only). Written and locked BEFORE the code
// (~/LENSIQ-field/evals/ux-s10c-deck-1213/). Unit tests only (no new e2e file: Chrome shards are near their 50-min ceiling); the
// existing e2e ux-ritual-1213 / ux-s3-result (readings identical with the switch on and off) are re-run, not edited.
//   K1 lensiq-ux-deck.js loads in Node without a document and exposes window.LQDeck: codeOf, has, decide, numeral, sources,
//      layout, on; lensiq-ux-art.js (slot S10) exposes the deck table LQArt.DECK + LQArt.face() / LQArt.faceSet() while its
//      icon table WIRED still holds no tarot face (S10 lock I2 / I3 unchanged: LQArt.src("T05", …) stays "")
//   K2 LQArt.DECK is in step with art/ux/manifest.json: only codes T00-T21, approved (owner entry 123), size steps 240 / 480,
//      JPEG fallback, widths as the files; every manifest T code is in DECK; every file exists
//   K3 card faces stay small: T files at 240 <= 20 000 bytes, at 480 <= 60 000; no T file above 480 px; the bytes tarot.html can
//      ask for when on (card back B04 at 540 + ten small faces + two large faces, AVIF) <= 220 000
//   K4 mapping: vendor/tarot/m00.jpg … m21.jpg -> T00 … T21 (same order as tarot-kb.js majors); a minor card, an unknown path or a
//      code without our art -> keep the current art; numeral(): "0", "I" … "XXI" (the card's own roman numeral of tarot-kb.js)
//   K5 lazy: decide(src, inCard, flipped) -> "keep" (no art of ours: today's file), "wait" (our face, card face down: no request at
//      all), "show" (our face, card shown: swap now); sources() picks AVIF / WebP srcsets of the DECK files and a JPEG fallback
//   K6 share card (fortune-share-card.js 1080 x 1350, unchanged): layout(n, x, y, w, h) puts n cards (3:5) inside the art box
//      without overlap, centred, for n = 1 … 10; the module lends art ONLY through window.LQShareArt (no canvas toBlob, no
//      HTMLCanvasElement, no LQShare.model: S7's one-shot wrapper in lensiq-ux-brand.js stays the only one)
//   K7 OFF = zero requests: no page names lensiq-ux-deck.js; lensiq-ux.js MODULES lists "lensiq-ux-deck.js?v=1" once, after
//      lensiq-ux-art.js; the deck module never names art/ux/ (paths come from LQArt)
//   K8 inert when off (LQUX.on() false or missing): no element, no listener, no observer, no class, no LQShareArt call; on the hub
//      (fortune.html) without the S10 preview flag ?art=1 the same (S7 X2 allows only art/brand/ files on the dev hub)
// RE-LOCK 6 (2026-12-14, owner inbox entry 132 item 5 / decision 132-5, with S10 I7 relock2 and S7 X2 relock2): the hub accepts
//      the art/ux codes by default, so K8's "nothing on the hub" run uses the opt-out ?art=0 instead of "no flag". Nothing else.
//   K9 readings byte-identical: tarot-kb.js / tarot.js / tarot.html / tarot.css / the tarot i18n files / fortune-share.js /
//      fortune-share-card.js / lensiq-ux-brand.js / lensiq-ux-today.js / lensiq-config.js / nav.js / tools/build-site.mjs keep their
//      bytes (sha256 as on main 029139dc); running the module with the switch on leaves window.TAROT_KB deep-equal
//   K10 display only and print: lazy, alt kept (the page's own <img> is reused), no request API, no storage, no random, no text
//      (no Thai, no CJK); its CSS never hides the deck in print (print shows the new art)
// RE-LOCK relock1 (2026-12-13, before the code commit): K9 read window.TAROT_KB from the vm context object instead of the fake
// window (tarot-kb.js sets root.TAROT_KB with root = window when a window exists), so it could never load the deck. Same
// assertions, now on the object tarot-kb.js really writes: not looser.
// RE-LOCK relock2 (2026-12-13, owner entry 124: our own minor arcana TW / TC / TS / TP 01-14 join the deck as they land):
// K2 accepts the minor codes in DECK (same manifest checks for every code); K5's "minor keeps today's art" picks a minor that
// has no art of ours yet instead of the fixed cups03 (the same assertion, it only stays true as files land); new K11: cardOf()
// maps every card of tarot-kb.js to its own-art code, fileOf() back to its vendor file, and decide() uses our face exactly for
// the cards in DECK. K1-K10 otherwise unchanged.
// RE-LOCK relock3 (2026-12-14, slot S14, OWNER-APPROVED: owner entry 132 items 1-3): K9's sha256 pins of lensiq-ux-brand.js and
// lensiq-ux-today.js move to their new bytes (text only: พี่ฮู้ EN / ZH "P'Hoo" / "胡哥"; non-good days "วันควรระวัง"; locked
// slot EN / ZH "Coming soon" / "即将推出"). Every other pin and assertion unchanged; readings files keep their pins.
// RE-LOCK relock5 (2026-12-14, slot S15, OWNER-APPROVED: owner entry 132 items 4 + 5; built on top of S14's relock3): K7 now wants
// "lensiq-ux-art.js?v=2" (the art module's bytes change; owner approved relocking the ?v pins I5 / K7; same order rule); K9 pins
// tools/build-site.mjs to its new bytes (fakjai/ + art/ux/ + art/brand/ on the public test site only, never a customer bundle).
// The brand.js / today.js pins stay exactly as relock3 set them. (relock4 was the same change made on main before relock3;
// superseded.) Same assertions otherwise; every pin stays an exact sha256.
// RE-LOCK relock7 (2026-12-14, slot S17b, owner entries 130 + 134 under 132-5 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (mascot animations; X2 had already changed them at ?v=2), so its one MODULES entry is
// "lensiq-ux-art.js?v=3" (was ?v=2). Only the ?v literal in K7 (same order rule) changed; nothing else.
// RE-LOCK relock12 (2026-12-14, slot S23c, OWNER-APPROVED: owner inbox entry 132 item 5, "relocks approved (X2 and the ?v pins)"; on integ-train-1214c 5593958c = main 45277179 + S24c + S26): K9's tarot.html pin is
//      re-taken because the page's only change is two ?v literals (i18n/zh-fortune-tarot.js?v=9, i18n/zh-kb-siamsee.js?v=6) for the
//      S23 EN / ZH language fixes. Every other pin (as S17b relock7 set them) keeps its value. Nothing else changed.
//      (Numbered after every repo and field folder: S23 / S23b used unmerged numbers with other bytes, S25b holds the next ones.
//      S25b relocks the same pins for lensiq-busy.js ?v=5; whichever merges second re-takes these hashes on top of the other.)
// RE-LOCK relock14 (2026-12-15, slot S30 a11y-s30-1215 on main 800e57b6, OWNER-APPROVED: owner inbox entry 132 item 5 ?v / hash
//      relocks; source owner entries 143-145, Codex branch codex/a11y-mediums-1214 reviewed hunk by hunk): K9 re-pins tarot.css (reduced-motion
//      block: tarot / siamsee keyframe animations off, motion properties only) and tarot.html (its one change: tarot.css?v=5 -> ?v=6).
//      Only these sha256 values changed; every other pin, page list and assertion unchanged. Numbered past repo and field.
// RE-LOCK relock15 (2026-12-15, slot S34 ux-s34-1215 on main 37feeb2a, owner entries 151-152 image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: image set 5 swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=4" (was ?v=3). Only the ?v literal in K7 (same order rule) changed; nothing else. Numbered past repo and field.
// RE-LOCK relock17 (2026-12-16, slot S34c ux-s34c-1216 on main 9259cdde, owner entry 157 (parked 124 APPROVED) image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: the other 7 set-5 codes swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=5" (was ?v=4). Only the ?v literal in K7 (same order rule) changed; nothing else. Numbered past repo and field.
// RE-LOCK relock21 (2026-12-17, slot S38 beta-s38b-1217 on main 4902e29d, OWNER-APPROVED: owner inbox entries 158 / 159 / 164 / 167
// and 132 item 5 (?v relocks); ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock21/): K9: tarot.html (?v=33 of lensiq-config.js only), lensiq-config.js (the beta
// block: ?beta=1 / ?beta=0 tester flag, switches on only while set) and tools/build-site.mjs (option B: applyBetaFeedback, public build only) re-pinned to
// their new bytes.
// Pins only: every assertion and every other pin unchanged; normal visitors (no ?beta=1) get the same switches as on main.
// RE-LOCK relock22 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entries 162 / 163 /
//   164 ("Build fortune-deep.js behind a new OFF switch, beta turns it on") / 170 item 3, and 132 item 5 (?v and similar pins
//   take labelled relocks); ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock22/):
// K9:
//   pins only: the sha256 pins of the files this branch changes re-pinned to their new bytes: the pages (lensiq-config.js ?v=34 only)
//   and lensiq-config.js (LENSIQ_FORTUNE_DEEP default-false line + one beta-only loader line for fortune-deep.js). No assertion
//   changed, no pin removed; normal visitors (no ?beta=1) get the same switches and scripts as on main. Numbered past repo and field.
// RE-LOCK relock23 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entry 170 item 3
//   ("S42b fortune-deep.js": deep/ shipped on the public site only) and 162-164, 132 item 5; ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock23/):
// K9:
//   pins only: the tools/build-site.mjs sha256 pin re-pinned to its new bytes (one ALLOW line for deep/<system>/<lang>/<area>.json +
//   deep/index.json, and deep/ added to isDevOnly so a customer bundle never carries it). No assertion changed, no pin removed.
// RE-LOCK relock24 (2026-12-18, slot S42b deep-s42b2-1217 on deep-s42b-1217 2b9a13f3, OWNER-APPROVED: owner inbox entries 164 / 170
//   (S42b deep reading library) and 162-164, 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock24/):
// K9:
//   pins only: the lensiq-config.js sha256 pin re-pinned to its new bytes: its full-line // comments (and one trailing comment) moved word for word
//   into docs/CONFIG-NOTES.md to cut page weight (e2e headroom-1208 H1, privacy.html); same syntax tree (tools/move-comments.mjs --same),
//   no code byte changed. No assertion changed, no pin removed.
// RE-LOCK relock26 (2026-12-19, slot S42i deep-s42i-1219 on main ddf09a84, OWNER-APPROVED: owner inbox entries 176 / 181 ("wire the systems
//   with the S42b pattern") and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock26/):
// K9:
//   pins only: lensiq-config.js (its beta-only deep loader names 9 more reading pages + fortune-deep.js?v=2) and its ?v=35 on the pages
//   re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same switches and scripts as on main.
// RE-LOCK relock27 (2026-12-19, slot S42n deep-s42n-1219 on main 3a080366, OWNER-APPROVED: owner inbox entry 183 (fortune-ai.js in beta on
//   luckycolor / planner, both wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock27/):
// K9:
//   pins only: lensiq-config.js (beta-only: fortune-ai.js on luckycolor / planner, the deep loader names them, fortune-deep.js?v=3) and its
//   ?v=36 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock28 (2026-12-19, slot S42o deep-s42o-1219 on main ca9edb63, OWNER-APPROVED: owner inbox entry 183 (phase 2: compat and pet
//   wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock28/):
// K9:
//   pins only: lensiq-config.js (beta-only: the deep loader also names compat / petread, fortune-deep.js?v=4; +15 bytes) and its
//   ?v=37 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock29 (2026-12-20, slot S43d integ-ux-s43d-1220 on main 43589540, OWNER-ORDERED: owner inbox entry 185, text readable
//   at rest; ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock29/): pin only: the sha256 of fortune-share.js re-pinned to its new bytes
//   (its dark-theme .lq-sp-box colours removed at the source: the box stays white with its own dark text; -89 B). No assertion
//   changed, no pin removed.
// RE-LOCK relock30 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock30/): K9 pins only: lensiq-config.js (beta-only: fortune-deep.js?v=5, same length) and
//   tarot.html (?v=38) re-pinned to their new bytes. No assertion changed, no pin removed.
// RE-LOCK relock31 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows; ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock31/): K9 pins only: tarot.html / lensiq-config.js re-pinned to their new
//   bytes: the pages' lensiq-config.js?v=38 -> ?v=39 (and compat.html compat-ui.js?v=5 -> ?v=6), lensiq-config.js fortune-deep.js?v=5 -> ?v=6; each
//   changed file differs from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin
//   removed.
// RE-LOCK relock32 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH deep rows for astro /
//   iching / compat / compatn under ?beta=1; ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock32/): K9 pins only: lensiq-config.js / tarot.html re-pinned
//   to their new bytes: the pages' lensiq-config.js?v=39 -> ?v=40, lensiq-config.js fortune-deep.js?v=6 -> ?v=7; each changed file differs from main
//   only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock33 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: dream EN / ZH deep rows under ?beta=1 +
//   fix9; ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock33/): K9 pins only: lensiq-config.js / tarot.html re-pinned to their new bytes: the pages'
//   lensiq-config.js?v=40 -> ?v=41, lensiq-config.js fortune-deep.js?v=7 -> ?v=8; each changed file differs from main only in those ?v pins
//   (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock34 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock34/): K9 pins only: lensiq-config.js / tarot.html re-pinned to their new bytes: the pages'
//   lensiq-config.js?v=41 -> ?v=42, lensiq-config.js fortune-deep.js?v=8 -> ?v=9 and fengshui.html added to its ?beta=1 fortune-deep page list (a
//   beta-only line; normal visitors get the same scripts as on main); every changed page / tool differs from main only in those ?v pins (checked). No
//   assertion changed, no pin removed.
// RE-LOCK relock35 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock35/): K9 pins only: lensiq-config.js /
//   tarot.html re-pinned to their new bytes: the pages' lensiq-config.js?v=42 -> ?v=43, lensiq-config.js fortune-deep.js?v=9 -> ?v=10; each changed
//   page / tool / script differs from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no
//   pin removed.
// RE-LOCK relock36 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock36/): S57 pins
//   only: lensiq-config.js / tarot.html re-pinned to their new bytes: the pages' lensiq-config.js?v=43 -> ?v=44, lensiq-config.js
//   fortune-deep.js?v=10 -> ?v=11; each changed page / tool / script differs from main only in those ?v pins (checked); normal visitors get the same
//   scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock37 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock37/): S59 pins only:
//   lensiq-config.js / tarot.html re-pinned to their new bytes: the pages' lensiq-config.js?v=44 -> ?v=45, lensiq-config.js fortune-deep.js?v=11 ->
//   ?v=12; each changed page / tool / script differs from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No
//   assertion changed, no pin removed.
// RE-LOCK relock38 (2026-12-23, slot S64b, branch integ-speed-s64b-1223 on main 76b2171f, mobile speed pass, owner entry 200 item 4;
//   ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock38/): K9 pin: tarot.html sha256
//   only: fortune-period.js ?v=6 -> ?v=7 in the nine pages that load it (preload + script; checked: no other byte of the listed files differs from main 76b2171f).
//   No assertion changed, no pin removed.
// RE-LOCK relock91 (2026-12-29, lane SEO integ-seo-1229b on integ-seo-1229 e71e3184, OWNER-APPROVED Tum 29 Dec, PARKED 236): value-only re-pin, no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/ux-s10c-deck-1213/relock91/REASON.txt
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const FILE = "lensiq-ux-deck.js";
const MAN = () => JSON.parse(read("art/ux/manifest.json"));
const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII",
  "XIX", "XX", "XXI"];

/** a fresh realm with lensiq-ux-art.js then lensiq-ux-deck.js (S1's loader order); on = LQUX.on() (undefined = no LQUX) */
function load({ on, doc = null, pathname = "/tarot.html", search = "", stored = null, kb = false } = {}) {
  const win = { listeners: 0, observers: 0, shareArt: [], addEventListener() { win.listeners++; } };
  win.LQShareArt = (sel, fn) => { win.shareArt.push([sel, typeof fn]); };
  if (on !== undefined) win.LQUX = { on: () => on };
  const ctx = { window: win, console, setTimeout, clearTimeout, Promise,
    location: { pathname, search, hostname: "localhost" },
    localStorage: { getItem: k => (k === "lq-ux-art" ? stored : null), setItem() { throw new Error("no storage write"); }, removeItem() {} } };
  win.location = ctx.location; win.localStorage = ctx.localStorage;
  if (doc) { ctx.document = doc; win.document = doc; }
  ctx.MutationObserver = function () { win.observers++; this.observe = () => {}; this.disconnect = () => {}; };
  win.MutationObserver = ctx.MutationObserver;
  vm.createContext(ctx);
  if (kb) vm.runInContext(read("tarot-kb.js"), ctx);
  vm.runInContext(read("lensiq-ux-art.js"), ctx);
  vm.runInContext(read(FILE), ctx);
  return { win, ctx };
}
const K = () => load({ on: true }).win;
function fakeDoc(rec, htmlClass = "lq-ft lq-ft-read") {
  const node = () => ({ appendChild() { rec.add++; }, insertBefore() { rec.add++; }, setAttribute() {}, getAttribute: () => null,
    removeAttribute() {}, hasAttribute: () => false, addEventListener() { rec.listen++; }, querySelector: () => null,
    querySelectorAll: () => [], closest: () => null,
    classList: { contains: c => htmlClass.split(" ").includes(c), add() { rec.cls++; }, remove() {}, toggle() { rec.cls++; } }, className: htmlClass });
  return { readyState: "complete", currentScript: null, documentElement: node(), head: node(), body: node(),
    createElement() { rec.make++; return node(); }, createTextNode() { rec.make++; return node(); }, addEventListener() { rec.listen++; },
    querySelector: () => null, querySelectorAll: () => [], getElementById: () => null };
}

test("K1 lensiq-ux-deck.js loads in Node; LQDeck + LQArt.DECK / face / faceSet; S10's WIRED keeps no tarot face", () => {
  assert.ok(fs.existsSync(path.join(ROOT, FILE)), FILE + " exists");
  const w = K();
  assert.ok(w.LQDeck, "window.LQDeck");
  for (const f of ["codeOf", "has", "decide", "numeral", "sources", "layout", "on"]) assert.equal(typeof w.LQDeck[f], "function", "LQDeck." + f);
  assert.equal(typeof w.LQArt.DECK, "object", "LQArt.DECK");
  for (const f of ["face", "faceSet"]) assert.equal(typeof w.LQArt[f], "function", "LQArt." + f);
  assert.ok(Object.keys(w.LQArt.DECK).length >= 1, "at least one face of ours");
  for (const c of Object.keys(w.LQArt.WIRED)) assert.ok(!/^T/.test(c), "WIRED holds no tarot face: " + c);
  assert.equal(w.LQArt.src("T05", 44, "avif"), "", "S10 src() stays icon-only");
});

test("K2 LQArt.DECK matches art/ux/manifest.json (T00-T21, approved, 240 / 480, JPEG fallback)", () => {
  const a = K().LQArt, m = MAN();
  const manT = Object.keys(m.codes).filter(c => /^T/.test(c)).sort();
  assert.deepEqual(Object.keys(a.DECK).sort(), manT, "DECK = the T codes of the manifest");
  for (const [code, d] of Object.entries(a.DECK)) {
    assert.match(code, /^T((0\d|1\d|2[01])|[WCSP](0[1-9]|1[0-4]))$/, code);
    const e = m.codes[code];
    assert.equal(e.approved, true, code + " approved (owner entry 123)");
    assert.equal(e.transparent, false, code + " opaque");
    assert.equal(d[0], e.name, code + " name");
    assert.deepEqual(Array.from(d[1]), [240, 480], code + " steps");
    assert.equal(d[2], "jpg", code + " fallback");
    const widths = [240, 480].map(s => e.files.find(f => f.size === s && f.fmt === "avif").px[0]);
    assert.deepEqual(Array.from(d[3]), widths, code + " widths");
    for (const f of e.files) assert.ok(fs.existsSync(path.join(ROOT, f.path)), f.path + " on disk");
    for (const s of [240, 480]) for (const f of ["avif", "webp", "jpg"]) {
      assert.ok(e.files.some(x => x.size === s && x.fmt === f), code + " " + s + " " + f);
    }
  }
  const any = Object.keys(a.DECK)[0], name = a.DECK[any][0];
  assert.equal(a.face(any, 60, "avif"), "art/ux/" + name + "-240.avif", "small card -> 240");
  assert.equal(a.face(any, 200, "webp"), "art/ux/" + name + "-480.webp", "large card -> 480");
  assert.equal(a.face(any, 999, "jpg"), "art/ux/" + name + "-480.jpg", "largest when none is big enough");
  assert.equal(a.face(any, 60, "gif"), "");
  assert.equal(a.face("T99", 60, "avif"), "");
  assert.equal(a.face("P01", 60, "avif"), "", "faces only");
  const set = a.faceSet(any, "avif").split(",").map(s => s.trim());
  assert.deepEqual(set, [0, 1].map(i => "art/ux/" + name + "-" + [240, 480][i] + ".avif " + a.DECK[any][3][i] + "w"));
});

test("K3 faces stay small; tarot on-state art bytes <= 220 000", () => {
  const a = K().LQArt, m = MAN();
  for (const [code, e] of Object.entries(m.codes)) {
    if (!/^T/.test(code)) continue;
    for (const f of e.files) {
      assert.ok(f.size <= 480, f.path + " step");
      assert.ok(Math.max(...f.px) <= 480, f.path + " px");
      assert.ok(f.bytes <= (f.size <= 240 ? 20000 : 60000), f.path + ": " + f.bytes);
      assert.equal(fs.statSync(path.join(ROOT, f.path)).size, f.bytes, f.path + " bytes as in the manifest");
    }
  }
  const codes = Object.keys(a.DECK);
  const avif = (c, s) => m.codes[c].files.find(f => f.size === s && f.fmt === "avif").bytes;
  const big = codes.map(c => avif(c, 480)).sort((x, y) => y - x), small = codes.map(c => avif(c, 240)).sort((x, y) => y - x);
  const back = m.codes.B04.files.find(f => f.size === 540 && f.fmt === "avif").bytes;
  let sum = back;
  for (let i = 0; i < 10; i++) sum += small[i % small.length];
  for (let i = 0; i < 2; i++) sum += big[i % big.length];
  assert.ok(sum <= 220000, "tarot on-state deck bytes " + sum);
});

test("K4 mapping: majors m00-m21 -> T00-T21; minors / unknown keep the current art; roman numerals", () => {
  const d = K().LQDeck, a = K().LQArt;
  for (let n = 0; n < 22; n++) {
    const t = "T" + String(n).padStart(2, "0");
    assert.equal(d.codeOf("vendor/tarot/m" + String(n).padStart(2, "0") + ".jpg"), t, "m" + n);
    assert.equal(d.codeOf("https://x.test/lensiq/vendor/tarot/m" + String(n).padStart(2, "0") + ".jpg?v=2"), t, "absolute m" + n);
    assert.equal(d.numeral(t), ROMAN[n], "numeral " + t);
    assert.equal(d.has(t), Object.prototype.hasOwnProperty.call(a.DECK, t), "has " + t);
  }
  const kb = require(path.join(ROOT, "tarot-kb.js"));
  for (const c of kb.cards) {
    if (c.arcana === "major") { assert.equal(d.codeOf(c.img), "T" + String(c.n).padStart(2, "0"), c.id); assert.equal(d.numeral(d.codeOf(c.img)), c.numeral, c.id); }
    else assert.equal(d.codeOf(c.img), "", "minor keeps its art: " + c.id);
  }
  for (const s of ["", "vendor/tarot/m22.jpg", "vendor/tarot/cups01.jpg", "art/ux/x.avif", "vendor/tarot/m5.jpg", null, undefined]) assert.equal(d.codeOf(s), "", String(s));
  assert.equal(d.has("T99"), false);
  assert.equal(d.numeral("T99"), "");
});

test("K5 lazy: keep / wait / show; sources() from the DECK files", () => {
  const d = K().LQDeck, a = K().LQArt;
  const mine = Object.keys(a.DECK)[0], src = "vendor/tarot/m" + mine.slice(1) + ".jpg";
  const notMine = Array.from({ length: 22 }, (_, i) => "T" + String(i).padStart(2, "0")).find(c => !a.DECK[c]);
  assert.equal(d.decide(src, true, false), "wait", "face down: no request");
  assert.equal(d.decide(src, true, true), "show", "turned over: our face");
  assert.equal(d.decide(src, false, false), "show", "not a card button (modal, hub card): shown");
  const SU = { W: "wands", C: "cups", S: "swords", P: "pentacles" };
  const bare = Object.keys(SU).flatMap(k => Array.from({ length: 14 }, (_, i) => "T" + k + String(i + 1).padStart(2, "0"))).find(c => !a.DECK[c]);
  if (bare) {
    const f = "vendor/tarot/" + SU[bare[1]] + bare.slice(2) + ".jpg";
    assert.equal(d.decide(f, true, true), "keep", "minor without art of ours: current art " + f);
    assert.equal(d.decide(f, true, false), "keep");
  }
  if (notMine) assert.equal(d.decide("vendor/tarot/m" + notMine.slice(1) + ".jpg", true, true), "keep", notMine + " without our art");
  assert.equal(d.decide("", true, true), "keep");
  const s = d.sources(mine, 84);
  assert.equal(s.avif, a.faceSet(mine, "avif"));
  assert.equal(s.webp, a.faceSet(mine, "webp"));
  assert.equal(s.fallback, a.face(mine, 84, "jpg"));
  assert.equal(s.sizes, "84px");
  assert.equal(d.sources(mine, 0).sizes, "120px", "unknown width -> 120px");
  assert.equal(d.sources("T99", 84), null);
});

test("K6 share card: layout fits the art box; art only through window.LQShareArt", () => {
  const d = K().LQDeck;
  const box = { x: 90, y: 160, w: 900, h: 340 };
  for (let n = 1; n <= 10; n++) {
    const r = d.layout(n, box.x, box.y, box.w, box.h);
    assert.equal(r.length, n, "n " + n);
    let minX = Infinity, maxX = -Infinity;
    r.forEach((q, i) => {
      assert.ok(q.w > 0 && q.h > 0, "size " + n);
      assert.ok(Math.abs(q.w / q.h - 0.6) < 0.01, "3:5 " + n);
      assert.ok(q.x >= box.x - 0.01 && q.y >= box.y - 0.01 && q.x + q.w <= box.x + box.w + 0.01 && q.y + q.h <= box.y + box.h + 0.01, "inside " + n + " " + JSON.stringify(q));
      if (i) assert.ok(q.x >= r[i - 1].x + r[i - 1].w - 0.01, "no overlap " + n);
      minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x + q.w);
    });
    assert.ok(Math.abs((minX - box.x) - (box.x + box.w - maxX)) < 1, "centred " + n);
  }
  assert.ok(d.layout(1, 90, 160, 900, 340)[0].h >= 300, "one card is large");
  const src = read(FILE).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  assert.match(src, /LQShareArt/, "lends art through LQShareArt");
  for (const bad of [/toBlob/, /HTMLCanvasElement/, /LQShare\.model/, /\.model\s*=/, /getContext\s*\(/]) assert.doesNotMatch(src, bad, "module uses " + bad);
});

test("K7 OFF = zero requests: only lensiq-ux.js MODULES loads lensiq-ux-deck.js (after lensiq-ux-art.js); no art/ux/ in it", () => {
  for (const f of fs.readdirSync(ROOT).filter(n => /\.(html|js|css)$/.test(n))) {
    if (f === "lensiq-ux.js" || f === FILE) continue;
    assert.ok(!/lensiq-ux-deck/.test(read(f)), f + " names lensiq-ux-deck.js");
  }
  const mods = /var MODULES = \[([^\]]*)\]/.exec(read("lensiq-ux.js"));
  assert.ok(mods, "MODULES list");
  const names = [...mods[1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
  assert.equal(names.filter(n => /^lensiq-ux-deck\.js/.test(n)).length, 1, "one entry: " + names);
  // RE-LOCK 5: lensiq-ux-art.js?v=2 (owner inbox 132 item 5); the order rule is unchanged
  assert.ok(names.indexOf("lensiq-ux-deck.js?v=1") > names.indexOf("lensiq-ux-art.js?v=5") && names.indexOf("lensiq-ux-art.js?v=5") >= 0, "after the art module: " + names);
  assert.doesNotMatch(read(FILE), /art\/ux\//, "paths come from LQArt");
});

test("K8 inert when off; nothing on the hub without the preview flag", () => {
  for (const on of [false, undefined]) {
    const rec = { make: 0, add: 0, listen: 0, cls: 0 };
    const { win } = load({ on, doc: fakeDoc(rec), pathname: "/tarot.html" });
    assert.equal(rec.make + rec.add + rec.cls, 0, "DOM touched with on=" + on + " " + JSON.stringify(rec));
    assert.equal(rec.listen + win.listeners + win.observers, 0, "listeners / observers with on=" + on);
    assert.equal(win.shareArt.length, 0, "no share art with on=" + on);
  }
  const rec = { make: 0, add: 0, listen: 0, cls: 0 };
  const { win } = load({ on: true, doc: fakeDoc(rec, "lq-ft lq-ft-menu"), pathname: "/fortune.html", search: "?dev=1&art=0" });
  assert.equal(rec.make + rec.add + rec.cls + rec.listen + win.observers + win.shareArt.length, 0, "hub with ?art=0: " + JSON.stringify(rec));
  const rec2 = { make: 0, add: 0, listen: 0, cls: 0 };
  const r2 = load({ on: true, doc: fakeDoc(rec2, "fk"), pathname: "/omr.html" });
  assert.equal(rec2.make + rec2.add + rec2.cls + rec2.listen + r2.win.shareArt.length, 0, "B2B page: nothing");
  // on, tarot.html: it starts (style + observer) and lends art for the tarot result and the daily card only
  const rec3 = { make: 0, add: 0, listen: 0, cls: 0 };
  const r3 = load({ on: true, doc: fakeDoc(rec3), pathname: "/tarot.html" });
  assert.ok(r3.win.observers >= 1, "observer when on");
  assert.deepEqual(r3.win.shareArt.map(x => x[0]).sort(), ["#trDailyText", "#trResult"], "share art roots");
});

test("K9 readings byte-identical: tarot / share / brand / switch files unchanged; TAROT_KB untouched when on", () => {
  const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
  const PIN = {
    "tarot.html": "05f5151fa60ad620c3932dec3f094742b89a04621d6fe3291ea22a318123a373", // relock12 (S23c: ?v of zh-fortune-tarot.js / zh-kb-siamsee.js only)
    "tarot.js": "d1f0cbb6185cc98c5b4a840142c929b09247163e223733716acce4b4cc90bb4c",
    "tarot-kb.js": "2925fc289569f90a2673bc57c606ddbbee58bba890b610fd3832bab121a3d308",
    "tarot.css": "2a0a30f59a41f53f38adfcd6c3cf18cc9d6f504b4bae50fb4422291b654dcf20",
    "tarot-depth.js": "55124be46e015d42ac6ca6bd78872ebb433aaf72c80d544ba0dba6576735025e",
    "i18n/zh-fortune-tarot.js": "18292014bad8e399ecff693b272cd2f991d4ca28a8d133c247c515e454e58124",
    "i18n/zh-kb-tarot.js": "b529e21d70c2b33d5f2f5ee8e6b273b3d68dfc0c08766d2ddb4b255ce46dd86e",
    "i18n/en-kb-tarot.js": "208ecf78493f0f99c7d66a6a2d84a21aeced6a49cbe317899d32999e67c492a1",
    // relock29 (S43d, owner entry 185): pin only: fortune-share.js without its dark-theme .lq-sp-box colours (-89 B)
    "fortune-share.js": "d6cd91053f7438e2b85c6b115f14581308b6b8ab7eca343b0e978cdc2bddf6c7",
    "fortune-share-card.js": "e5aaeadd3122ebd0593303c88c4d4f6ae47d9c3f3b7b7f369dd09447fdb00e1a",
    // relock3 (2026-12-14, OWNER-APPROVED entry 132 items 1-3, slot S14): text-only bytes of these two switched-on modules
    // (P'Hoo / 胡哥, "วันควรระวัง", "Coming soon" / "即将推出"); every other pin unchanged
    "lensiq-ux-brand.js": "a76248ec565c797f5e4f3eb706abc28303666d583185656fb7da077bc8d45827",
    "lensiq-ux-today.js": "a317e3b747d9f5877d4811db2de464b90e2fcd29d411b9c5b3d420de4e4a03eb",
    // relock39 (owner-approved 2026-12-24, entry 204): re-pinned only, lensiq-config.js: T1 loader (fortune-paid.js + pay check when LENSIQ_FORTUNE_PAID is true)
    // relock40 (g1c, owner-approved 2026-12-24 (entry 204) T2): re-pinned only, lensiq-config.js loads lensiq-pay-unlock.js, not lensiq-pay.js
    // relock41 (g1d CI fix, 2026-12-24): re-pinned only, lensiq-config.js: the T1/T2 loader merged into the beta block, 974 bytes fewer, same behaviour
    "lensiq-config.js": "771ec374a7393da5ce4479d7ee3f6c3d4a0ec423caa9cca2e6278ff1de77b626",
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e",
    // RE-LOCK 5: build-site.mjs re-pinned to its owner-approved bytes (inbox 132 item 4: fakjai/ + art/ on the test site only)
    // relock25 (S42h, owner entry 176, parked 151): build-site re-pinned: deep/ system segment [a-z][a-z0-9]* (lek7), nothing else
    // relock39 (owner-approved 2026-12-24, entry 204): re-pinned only, build-site.mjs: one ALLOW line pay/index.html (O9)
    // relock41 (g1d CI fix, 2026-12-24): re-pinned only, build-site.mjs: --list waits for the pipe before exit (same text)
    // relock42 (g1e, 2026-12-25): re-pinned only, build-site.mjs: the --list change is taken back, same bytes as relock39 (main + the ALLOW line)
    "tools/build-site.mjs": "2f38193ca3c5a1f5206d49924fc12a01ef1e741a61dff8a62e6dd1374fadd557"
  };
  for (const [f, h] of Object.entries(PIN)) assert.equal(sha(f), h, f + " bytes as on main 029139dc (build-site: S15 relock5)");
  const plain = v => JSON.stringify(v, (k, x) => (typeof x === "function" ? "fn:" + x.length : x));
  const rec = { make: 0, add: 0, listen: 0, cls: 0 };
  const off = load({ on: false, kb: true }).win, onr = load({ on: true, kb: true, doc: fakeDoc(rec), pathname: "/tarot.html" }).win;
  const before = plain(load({ kb: true }).win.TAROT_KB);
  assert.ok(before.length > 10000, "TAROT_KB loaded");
  assert.equal(plain(off.TAROT_KB), before, "off");
  assert.equal(plain(onr.TAROT_KB), before, "on: card names, meanings, order and image paths unchanged");
});

test("K10 display only: lazy, the page's own <img> kept (alt), no request / storage / random / text; print shows the deck", () => {
  const raw = read(FILE), src = raw.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  assert.match(src, /"loading",\s*"lazy"/, "lazy images");
  assert.doesNotMatch(src, /eager/, "no eager image");
  assert.doesNotMatch(src, /setAttribute\(\s*"alt"/, "the page's alt text is kept (no alt written)");
  for (const bad of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /\.setItem\s*\(/, /sessionStorage/, /indexedDB/,
    /Math\.random/, /document\.write/, /\bseed/i, /innerHTML\s*=/, /TAROT_KB/, /\bKB\./, /\.img\s*=/]) {
    assert.doesNotMatch(src, bad, "module uses " + bad);
  }
  assert.doesNotMatch(raw, /[฀-๿]/, "no Thai text");
  assert.doesNotMatch(raw, /[一-鿿]/, "no CJK text");
  const css = K().LQDeck.CSS;
  assert.equal(typeof css, "string");
  assert.ok(css.length > 0, "CSS");
  assert.doesNotMatch(css, /display:\s*none/, "the deck is never hidden (screen or print)");
  assert.doesNotMatch(css, /lqa-pic/, "not S10's decorative class (S10 hides that in print)");
});

test("K11 own art for every card that has it (T / TW / TC / TS / TP), today's file for the rest", () => {
  const d = K().LQDeck, a = K().LQArt;
  for (const f of ["cardOf", "fileOf"]) assert.equal(typeof d[f], "function", "LQDeck." + f);
  const kb = require(path.join(ROOT, "tarot-kb.js"));
  const SU = { wands: "W", cups: "C", swords: "S", pentacles: "P" };
  const seen = new Set();
  for (const c of kb.cards) {
    const want = c.arcana === "major" ? "T" + String(c.n).padStart(2, "0") : "T" + SU[c.suit] + String(c.n).padStart(2, "0");
    assert.equal(d.cardOf(c.img), want, c.id);
    assert.equal(d.fileOf(want), c.img.split("/").pop(), "fileOf " + want);
    assert.equal(d.decide(c.img, true, true), a.DECK[want] ? "show" : "keep", "decide " + c.id);
    assert.equal(d.decide(c.img, true, false), a.DECK[want] ? "wait" : "keep", "face down " + c.id);
    seen.add(want);
  }
  assert.equal(seen.size, 78, "78 distinct codes");
  for (const code of Object.keys(a.DECK)) assert.ok(seen.has(code), "DECK code is a card: " + code);
  for (const s of ["vendor/tarot/wands00.jpg", "vendor/tarot/cups15.jpg", "vendor/tarot/coins01.jpg", ""]) assert.equal(d.cardOf(s), "", s);
  assert.equal(d.numeral("TW01"), "", "Ace: no numeral");
  assert.equal(d.numeral("TC05"), "V");
  assert.equal(d.numeral("TP14"), "", "court: no numeral");
});
