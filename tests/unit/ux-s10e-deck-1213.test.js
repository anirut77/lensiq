// RE-LOCK relock184 (2027-01-02, lane fix2 integ-train-seo6-0102, owner approval 2 Jan 2027): merge onto stack2: help.html pin = current help.html (legal.js ?v=8); value-only.
// RE-LOCK relock162 (2027-01-02, lane SEO integ-train-seo5-0102, OWNER ORDER: merge train, SEO on top of the golive stack): value-only re-pin caused by the stack combination:
//   help.html sha256 75c9c9e7... -> ef668626... (the legal-draft text, relock138/139; the SEO train does not touch help.html); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock162/REASON.txt
// RE-LOCK relock139 (2027-01-01, lane legal integ-golive-legal-0101, OWNER ORDER entry 240 addendum, legal-draft text swap):
//   value-only re-pin: sha256 of help.html 75c9c9e7... -> ef668626...; no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock139/REASON.txt
// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock93/REASON.txt
// tests/unit/ux-s10e-deck-1213.test.js — UX round slot S10e (owner entry 125): the owner redid TC07 TS02 TW06 TW13 (full
// portrait, no bars); the minor deck is 56/56 files and G05-G11 are final. Card originals come in two 3:5 sizes (750x1250 and
// 971x1619 / 972x1619): the encoder NORMALIZES every card to ONE 3:5 master, 750x1250 (the ordered size of image-jobs-3.tsv and
// the smallest original, so no card is ever enlarged; every web step is a whole-pixel 3:5 copy of it: 144x240 and 288x480), by a
// deterministic resize only (no crop, so the gold frame and the banner are never cut; a card more than 3 % off 3:5 fails the
// check and keeps the vendor art). Image set 4 (AP LK FS EB SM DY BD, entries 126-127) belongs to a later slot: the shared
// tooling ignores those codes cleanly. Written and locked BEFORE the code (~/LENSIQ-field/evals/ux-s10e-deck-1213/). Unit tests
// only (no new e2e file: Chrome shards are near their 50-min ceiling). Fails on origin/main c69e3235 (E1 no normalized master
// recorded / no CARD_NORM, E4 no set-4 skip list).
// RELOCK 1 (2026-12-13, slot S10f, owner entries 126-127; ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock1/): image set 4 is
// now encoded and wired by slot S10f, so E4 no longer asks that set 4 be skipped (its own lock is
// tests/unit/ux-s10f-art4-1213.test.js, F1-F7) and keeps what it guarded for the deck: no set-4 code in DECK, none with a card
// normalization, the deck tooling unchanged. E6 keeps its 250 000-byte growth cap on everything that is NOT set 4 (set 4 has
// its own cap, 3 200 000 bytes, in ux-s10f F7) and keeps "art/ux/ holds only manifest files". Nothing else changed.
//   E1 every manifest T code records "norm": [750, 1250]; its original is within 3 % of 3:5; its files are exactly 144x240 (240)
//      and 288x480 (480), AVIF + WebP + JPEG; tools/ux-images.py declares CARD_NORM = {"T": (750, 1250)}
//   E2 the four redone cards are the owner's new files (sha256 + size pinned from the 2026-12-13 21:35 originals) and in DECK
//   E3 the per-file caps survive the normalization: AVIF 240 <= 11 500, 480 <= 36 000 (S10d D2), every T file <= 20 000 / 60 000
//      (S10c K3), card back + ten small + two large faces <= 220 000 for any draw; DECK holds the 69 that pass and only cards
//      whose originals are not 3:5 (T03 T08 T09 T20 T21 TP01 TP10 TP14 TS05, as measured 2026-12-13) may be missing
//   E4 (relock 1) image set 4 never touches the deck: no set-4 code (AP LK FS EB SM DY BD) in DECK or with a "norm"; the
//      encoder classes set 4 apart (klass(): SM1 is not a science icon S, DY1 / BD1 are not D / B), CARD_NORM stays T only
//   E5 switch OFF = zero new requests, zero byte change: budget pages (help / fortune / tarot / lek7), nav.js, build-site.mjs,
//      lensiq-ux.js, lensiq-config.js, tarot-kb.js, tarot.js keep their main bytes; MODULES as on main (lensiq-ux-art.js?v=1
//      pinned by S10 I5 / S10c K7); no page names art/ux/ or an art module; vendor deck + CREDITS stay
//   E6 modest repo growth: art/ux/ total WITHOUT set 4 <= main's 15 821 706 + 250 000 bytes (relock 1; set 4 capped by
//      ux-s10f F7), tarot faces <= main's 9 814 010 x 1.03; no T step above 480 (no unused 512 / 1080 card files)
// RE-LOCK relock2 (2026-12-14, slot S15, owner inbox entry 132 items 4 + 5): E5 re-pins tools/build-site.mjs (fakjai/ + art/ on
//      the public test site only, approved) and lensiq-ux.js (its only change: MODULES "lensiq-ux-art.js?v=2", the ?v pin the
//      owner approved relocking) to their new exact bytes, and wants that ?v=2 entry. Every other pin and assertion unchanged.
// RE-LOCK relock3 (2026-12-14, slot S17b, owner entries 130 + 134 under 132-5 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (mascot animations; X2 had already changed them at ?v=2), so its one MODULES entry is
// "lensiq-ux-art.js?v=3" (was ?v=2). E5 re-pins the lensiq-ux.js hash (its only change is that ?v). Only the ?v literal and the lensiq-ux.js hash in E5 changed; nothing else.
// RE-LOCK relock8 (2026-12-14, slot S23c, OWNER-APPROVED: owner inbox entry 132 item 5, "relocks approved (X2 and the ?v pins)"; on integ-train-1214c 5593958c = main 45277179 + S24c + S26): E5 re-pins fortune.html,
//      tarot.html and lek7.html, whose only change is i18n ?v literals for the S23 EN / ZH language fixes. Every other pin
//      (lensiq-ux.js / MODULES as S17b set them) and assertion unchanged.
//      (Numbered after every repo and field folder: S23 / S23b used unmerged numbers with other bytes, S25b holds the next ones.
//      S25b relocks the same pins for lensiq-busy.js ?v=5; whichever merges second re-takes these hashes on top of the other.)
// RE-LOCK relock10 (2026-12-15, slot S30 a11y-s30-1215 on main 800e57b6, OWNER-APPROVED: owner inbox entry 132 item 5 ?v / hash
//      relocks; source owner entries 143-145, Codex branch codex/a11y-mediums-1214 reviewed hunk by hunk): E5 re-pins tarot.html (its one change: tarot.css?v=5 -> ?v=6).
//      Only these sha256 values changed; every other pin, page list and assertion unchanged. Numbered past repo and field.
// RE-LOCK relock11 (2026-12-15, slot S34 ux-s34-1215 on main 37feeb2a, owner entries 151-152 image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: image set 5 swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=4" (was ?v=3). E5 re-pins the lensiq-ux.js hash (its only change is that ?v).
// Only the ?v literal and the lensiq-ux.js hash in E5 changed; nothing else. Numbered past repo and field.
// RE-LOCK relock15 (2026-12-16, slot S34c ux-s34c-1216 on main 9259cdde, owner entry 157 (parked 124 APPROVED) image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: the other 7 set-5 codes swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=5" (was ?v=4). E5 re-pins the lensiq-ux.js hash (its only change is that ?v).
// Only the ?v literal and the lensiq-ux.js hash in E5 changed; nothing else. Numbered past repo and field.
// RE-LOCK relock16 (2026-12-16, slot S34c ux-s34c-1216 on main 9259cdde; OWNER-APPROVED 2026-12-16, owner inbox entry 157 (parked
// 124 APPROVED): swap in the 7 remaining set-5 codes T08 T20 TP01 TP10 TP14 TS05 DY8 behind the OFF switch at normal quality under a
// SECOND size cap of about 1.04 MB for these 7, by the same procedure as entry 155 / relock12; ~/LENSIQ-field/evals/ux-s10e-deck-1213/
// relock16/): a re-scope of E6 like relock12. The 7 add 1 023 811 bytes (the 6 cards 941 905), far past E6's headroom; both E6 sums
// now also leave out these 7, with the SAME bounds; the 7 carry the owner's second cap in their own lock (ux-s34c-1216 C6: <= 1 025 000
// together, each card <= 175 000). E3's per-file caps and worst draw still cover every card. No other assertion changed.
// RE-LOCK relock12 (2026-12-15, slot S34 ux-s34-1215 on main 37feeb2a; OWNER-APPROVED 2026-12-15, owner inbox entry 155: "APPROVED
// new size cap for this image set: total <= 800 KB, each tarot card <= 175 KB; remove these codes from G4/E6 via the same relock
// procedure as S17 G4 relock2"; ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock12/): a re-scope of E6 like relock 1 (set 4). E6 caps
// art/ux without set 4 at main + 250 000 (headroom on 37feeb2a: 153 706) and the tarot faces at 9 814 010 x 1.03 (headroom
// 294 420); the redone cards T03 T09 T21 (487 703 bytes, every file inside the S10c / S10d caps) and B01 (108 385) cannot fit.
// Both E6 sums now leave out the 11 codes S34 swapped in, with the SAME bounds; the 11 carry the owner's cap in their own lock
// (ux-s34-1215 S6: <= 800 000 together, each card <= 175 000). E3's per-file caps and worst draw still cover every card, the new
// ones included. No other assertion changed.
// RE-LOCK relock20 (2026-12-17, slot S38 beta-s38b-1217 on main 4902e29d, OWNER-APPROVED: owner inbox entries 158 / 159 / 164 / 167
// and 132 item 5 (?v relocks); ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock20/): E5: help / fortune / lek7 / tarot .html (?v=33 of lensiq-config.js only),
// lensiq-config.js (beta block) and tools/build-site.mjs (option B) re-pinned to their new bytes.
// Pins only: every assertion and every other pin unchanged; normal visitors (no ?beta=1) get the same switches as on main.
// RE-LOCK relock21 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entries 162 / 163 /
//   164 ("Build fortune-deep.js behind a new OFF switch, beta turns it on") / 170 item 3, and 132 item 5 (?v and similar pins
//   take labelled relocks); ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock21/):
// E5:
//   pins only: the sha256 pins of the files this branch changes re-pinned to their new bytes: the pages (lensiq-config.js ?v=34 only)
//   and lensiq-config.js (LENSIQ_FORTUNE_DEEP default-false line + one beta-only loader line for fortune-deep.js). No assertion
//   changed, no pin removed; normal visitors (no ?beta=1) get the same switches and scripts as on main. Numbered past repo and field.
// RE-LOCK relock22 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entry 170 item 3
//   ("S42b fortune-deep.js": deep/ shipped on the public site only) and 162-164, 132 item 5; ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock22/):
// E5:
//   pins only: the tools/build-site.mjs sha256 pin re-pinned to its new bytes (one ALLOW line for deep/<system>/<lang>/<area>.json +
//   deep/index.json, and deep/ added to isDevOnly so a customer bundle never carries it). No assertion changed, no pin removed.
// RE-LOCK relock23 (2026-12-18, slot S42b deep-s42b2-1217 on deep-s42b-1217 2b9a13f3, OWNER-APPROVED: owner inbox entries 164 / 170
//   (S42b deep reading library) and 162-164, 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock23/):
// E5:
//   pins only: the lensiq-config.js sha256 pin re-pinned to its new bytes: its full-line // comments (and one trailing comment) moved word for word
//   into docs/CONFIG-NOTES.md to cut page weight (e2e headroom-1208 H1, privacy.html); same syntax tree (tools/move-comments.mjs --same),
//   no code byte changed. No assertion changed, no pin removed.
// RE-LOCK relock25 (2026-12-19, slot S42i deep-s42i-1219 on main ddf09a84, OWNER-APPROVED: owner inbox entries 176 / 181 ("wire the systems
//   with the S42b pattern") and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock25/):
// E5:
//   pins only: lensiq-config.js (its beta-only deep loader names 9 more reading pages + fortune-deep.js?v=2) and its ?v=35 on the pages
//   re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same switches and scripts as on main.
// RE-LOCK relock26 (2026-12-19, slot S42n deep-s42n-1219 on main 3a080366, OWNER-APPROVED: owner inbox entry 183 (fortune-ai.js in beta on
//   luckycolor / planner, both wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock26/):
// E5:
//   pins only: lensiq-config.js (beta-only: fortune-ai.js on luckycolor / planner, the deep loader names them, fortune-deep.js?v=3) and its
//   ?v=36 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock27 (2026-12-19, slot S42o deep-s42o-1219 on main ca9edb63, OWNER-APPROVED: owner inbox entry 183 (phase 2: compat and pet
//   wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock27/):
// E5:
//   pins only: lensiq-config.js (beta-only: the deep loader also names compat / petread, fortune-deep.js?v=4; +15 bytes) and its
//   ?v=37 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock28 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock28/): E5 pins only: lensiq-config.js (fortune-deep.js?v=5 in the beta block) and help /
//   fortune / lek7 / tarot (?v=38) re-pinned to their new bytes. No assertion changed, no pin removed.
// RE-LOCK relock29 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows; ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock29/): E5 pins only: fortune / help / lek7 / tarot.html and
//   lensiq-config.js re-pinned to their new bytes: the pages' lensiq-config.js?v=38 -> ?v=39 (and compat.html compat-ui.js?v=5 -> ?v=6),
//   lensiq-config.js fortune-deep.js?v=5 -> ?v=6; each changed file differs from main only in those ?v pins (checked); normal visitors get the same
//   scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock30 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH deep rows for astro /
//   iching / compat / compatn under ?beta=1; ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock30/): E5 pins only: 5 files (fortune.html / help.html /
//   lek7.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=39 -> ?v=40, lensiq-config.js fortune-deep.js?v=6 -> ?v=7; each
//   changed file differs from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin
//   removed.
// RE-LOCK relock31 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: dream EN / ZH deep rows under ?beta=1 +
//   fix9; ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock31/): E5 pins only: 5 files (fortune.html / help.html / lek7.html ...) re-pinned to their new
//   bytes: the pages' lensiq-config.js?v=40 -> ?v=41, lensiq-config.js fortune-deep.js?v=7 -> ?v=8; each changed file differs from main only in those
//   ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock32 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock32/): E5 pins only: fortune.html / help.html / lek7.html / lensiq-config.js / tarot.html re-pinned
//   to their new bytes: the pages' lensiq-config.js?v=41 -> ?v=42, lensiq-config.js fortune-deep.js?v=8 -> ?v=9 and fengshui.html added to its
//   ?beta=1 fortune-deep page list (a beta-only line; normal visitors get the same scripts as on main); every changed page / tool differs from main
//   only in those ?v pins (checked). No assertion changed, no pin removed.
// RE-LOCK relock33 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock33/): E5 pins only: fortune.html / help.html
//   / lek7.html / lensiq-config.js / tarot.html re-pinned to their new bytes: the pages' lensiq-config.js?v=42 -> ?v=43, lensiq-config.js
//   fortune-deep.js?v=9 -> ?v=10; each changed page / tool / script differs from main only in those ?v pins (checked); normal visitors get the same
//   scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock34 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock34/): S57 pins
//   only: fortune.html / help.html / lek7.html / lensiq-config.js / tarot.html re-pinned to their new bytes: the pages' lensiq-config.js?v=43 ->
//   ?v=44, lensiq-config.js fortune-deep.js?v=10 -> ?v=11; each changed page / tool / script differs from main only in those ?v pins (checked);
//   normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock35 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock35/): S59 pins only:
//   fortune.html / help.html / lek7.html / lensiq-config.js / tarot.html re-pinned to their new bytes: the pages' lensiq-config.js?v=44 -> ?v=45,
//   lensiq-config.js fortune-deep.js?v=11 -> ?v=12; each changed page / tool / script differs from main only in those ?v pins (checked); normal
//   visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock36 (2026-12-23, slot S64b, branch integ-speed-s64b-1223 on main 76b2171f, mobile speed pass, owner entry 200 item 4;
//   ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock36/): pins: tarot.html and lek7.html sha256
//   only: fortune-period.js ?v=6 -> ?v=7 in the nine pages that load it (preload + script; checked: no other byte of the listed files differs from main 76b2171f).
//   No assertion changed, no pin removed.
// RE-LOCK relock91 (2026-12-29, lane SEO integ-seo-1229b on integ-seo-1229 e71e3184, OWNER-APPROVED Tum 29 Dec, PARKED 236): value-only re-pin, no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock91/REASON.txt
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
// relock12 (slot S34, owner entry 155): image set 5 codes swapped in; capped by ux-s34-1215 S6 (<= 800 000 together)
const S34 = ["T03", "T09", "T21", "B01", "AP06", "FS1", "EB2", "EB3", "EB6", "DY2", "DY6"];
// relock16 (slot S34c, owner entry 157): the other 7 of image set 5; capped by ux-s34c-1216 C6 (<= 1 025 000 together)
const S34C = ["T08", "T20", "TP01", "TP10", "TP14", "TS05", "DY8"];
const NOT_3x5 = ["T03", "T08", "T09", "T20", "T21", "TP01", "TP10", "TP14", "TS05"];
const SET4 = ["AP", "LK", "FS", "EB", "SM", "DY", "BD"];
const REDONE = {
  TC07: ["d1fdb33c03c67b6926f54350e66e8d2c2c5250923b64662e09daa848120e0a30", [971, 1619]],
  TS02: ["5a1de2523d63240ffca3133fba263bad060927d0413588ae219d09e019be0e54", [750, 1250]],
  TW06: ["fa6e6b32d4d81132ad8565e1fbb33fb4596d804ac132032c00cbeb8e90852a18", [971, 1619]],
  TW13: ["ee32449bf577695fa78a27697a5e24f3eb783325dc7c6de62e9f1bc26dce77b4", [750, 1250]]
};

function art() {
  const win = { addEventListener() {} };
  const ctx = { window: win, console, location: { pathname: "/tarot.html", search: "", hostname: "localhost" },
    localStorage: { getItem: () => null, setItem() { throw new Error("no storage write"); }, removeItem() {} } };
  win.location = ctx.location; win.localStorage = ctx.localStorage;
  vm.createContext(ctx);
  vm.runInContext(read("lensiq-ux-art.js"), ctx);
  return win.LQArt;
}

test("E1 every card normalized to one 3:5 master (750x1250): exact 144x240 / 288x480 files, no crop", () => {
  assert.match(read("tools/ux-images.py"), /^CARD_NORM = \{"T": \(750, 1250\)\}/m, "CARD_NORM in the encoder");
  const m = MAN();
  const T = Object.keys(m.codes).filter(c => /^T/.test(c));
  assert.ok(T.length >= 69, "faces " + T.length);
  const PX = { 240: [144, 240], 480: [288, 480] };
  for (const c of T) {
    const e = m.codes[c];
    assert.deepEqual(e.norm, [750, 1250], c + " norm");
    const [w, h] = e.src.px;
    assert.ok(Math.abs(w / h - 0.6) / 0.6 <= 0.03, c + " original " + w + "x" + h + " within 3 % of 3:5");
    assert.equal(e.files.length, 6, c + " six files");
    for (const s of [240, 480]) for (const f of ["avif", "webp", "jpg"]) {
      const x = e.files.find(y => y.size === s && y.fmt === f);
      assert.ok(x, c + " " + s + " " + f);
      assert.deepEqual(x.px, PX[s], x.path + " px");
      assert.equal(x.path, "art/ux/" + e.name + "-" + s + "." + f, x.path);
    }
  }
});

test("E2 the four redone cards are the owner's new originals and in the deck", () => {
  const a = art(), m = MAN();
  for (const [c, [h, px]] of Object.entries(REDONE)) {
    assert.ok(m.codes[c], c + " in the manifest");
    assert.equal(m.codes[c].src.sha256, h, c + " original");
    assert.deepEqual(m.codes[c].src.px, px, c + " original size");
    assert.ok(Object.prototype.hasOwnProperty.call(a.DECK, c), c + " in DECK");
    assert.deepEqual(Array.from(a.DECK[c][3]), [144, 288], c + " widths");
  }
});

test("E3 caps hold after normalization; DECK = the cards that pass", () => {
  const a = art(), m = MAN();
  const T = Object.keys(m.codes).filter(c => /^T/.test(c));
  const CAP = { 240: 11500, 480: 36000 };
  for (const c of T) for (const f of m.codes[c].files) {
    assert.ok(f.bytes <= (f.size <= 240 ? 20000 : 60000), f.path + " " + f.bytes);
    if (f.fmt === "avif") assert.ok(f.bytes <= CAP[f.size], f.path + " avif " + f.bytes + " > " + CAP[f.size]);
    assert.equal(fs.statSync(path.join(ROOT, f.path)).size, f.bytes, f.path + " bytes as in the manifest");
  }
  const back = m.codes.B04.files.find(f => f.size === 540 && f.fmt === "avif").bytes;
  const big = T.map(c => m.codes[c].files.find(f => f.size === 480 && f.fmt === "avif").bytes).sort((x, y) => y - x);
  const small = T.map(c => m.codes[c].files.find(f => f.size === 240 && f.fmt === "avif").bytes).sort((x, y) => y - x);
  let sum = back;
  for (let i = 0; i < 10; i++) sum += small[i % small.length];
  for (let i = 0; i < 2; i++) sum += big[i % big.length];
  assert.ok(sum <= 220000, "worst draw " + sum);
  assert.ok(back + 10 * CAP[240] + 2 * CAP[480] <= 220000, "cap worst case");
  const deck = Object.keys(a.DECK).sort();
  assert.deepEqual(deck, T.slice().sort(), "DECK = manifest T codes");
  for (const c of ALL78) if (!deck.includes(c)) assert.ok(NOT_3x5.includes(c), "missing from DECK only when not 3:5: " + c);
  assert.ok(deck.length >= 69 && deck.length <= 78, "deck " + deck.length + "/78");
});

test("E4 image set 4 (AP LK FS EB SM DY BD) never touches the deck (relock 1: wired by slot S10f)", () => {
  const py = read("tools/ux-images.py");
  assert.match(py, /^CARD_NORM = \{"T": \(750, 1250\)\}/m, "CARD_NORM stays T only");
  assert.match(py, /^def klass\(code\):/m, "set-4 classes apart from S / D / B");
  const a = art(), m = MAN();
  const re = new RegExp("^(" + SET4.join("|") + ")\\d");
  for (const c of Object.keys(a.DECK)) assert.doesNotMatch(c, re, "deck code " + c);
  for (const [c, e] of Object.entries(m.codes)) if (re.test(c)) {
    assert.equal(e.norm, undefined, c + " no card normalization");
    assert.notEqual(e.class, "T", c + " class");
  }
});

test("E5 switch OFF: zero new requests and zero byte change on the pages; readings untouched", () => {
  const PIN = {
    "help.html": "c1ceb56f940774580a9b65d9d2fbbfe8df37a799c3f6d8cb2a43f954d4a96eb4",
    "fortune.html": "a2a6efffafebc6656c9c13ec2a2cf5d86e07c9209ba265ced6b2b18faa14c238", // relock8 (S23c: ?v of zh-fortune-hub.js only)
    "tarot.html": "05f5151fa60ad620c3932dec3f094742b89a04621d6fe3291ea22a318123a373", // relock8 (S23c: ?v of zh-fortune-tarot.js / zh-kb-siamsee.js only)
    "lek7.html": "6aff5d2b407bd9a4d7b574699e3848264dc060adc701789148c7d88287fa7c33", // relock8 (S23c), relock41 (S72: ?v of lifecal.js only)
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e",
    // relock24 (S42h, owner entry 176, parked 151): build-site re-pinned: deep/ system segment [a-z][a-z0-9]* (lek7), nothing else
    // relock37 (owner-approved 2026-12-24, entry 204): re-pinned only, build-site.mjs: one ALLOW line pay/index.html (O9)
    // relock39 (g1d CI fix, 2026-12-24): re-pinned only, build-site.mjs: --list waits for the pipe before exit (same text)
    // relock40 (g1e, 2026-12-25): re-pinned only, build-site.mjs: the --list change is taken back, same bytes as relock37 (main + the ALLOW line)
    // relock42 (owner approval 2026-12-25 (inbox 214 b)): re-pinned only, build-site.mjs: customerFiles keeps art/ux + art/brand (the dev-only line and every ALLOW line unchanged)
    "tools/build-site.mjs": "2f38193ca3c5a1f5206d49924fc12a01ef1e741a61dff8a62e6dd1374fadd557", // relock2 (owner inbox 132.4), relock42
    "lensiq-ux.js": "2fbf9039838292d19a40ea743e2e2ba347289742dad283864b027b379881a324", // relock2 (132.5: art ?v=2 only), relock11 (?v=4 only), relock15 (?v=5 only)
    // relock37 (owner-approved 2026-12-24, entry 204): re-pinned only, lensiq-config.js: T1 loader (fortune-paid.js + pay check when LENSIQ_FORTUNE_PAID is true)
    // relock38 (g1c, owner-approved 2026-12-24 (entry 204) T2): re-pinned only, lensiq-config.js loads lensiq-pay-unlock.js, not lensiq-pay.js
    // relock39 (g1d CI fix, 2026-12-24): re-pinned only, lensiq-config.js: the T1/T2 loader merged into the beta block, 974 bytes fewer, same behaviour
    "lensiq-config.js": "771ec374a7393da5ce4479d7ee3f6c3d4a0ec423caa9cca2e6278ff1de77b626",
    "tarot-kb.js": "2925fc289569f90a2673bc57c606ddbbee58bba890b610fd3832bab121a3d308",
    "tarot.js": "d1f0cbb6185cc98c5b4a840142c929b09247163e223733716acce4b4cc90bb4c",
    "vendor/tarot/CREDITS.txt": "bd29004c1689ba6a0ae03babacd5271f76fbafd5aa2c3aac4c6dabb632fd1b24"
  };
  for (const [f, h] of Object.entries(PIN)) assert.equal(sha(f), h, f + " bytes as on main c69e3235 (build-site / lensiq-ux.js: S15 relock2)");
  const mods = /var MODULES = \[([^\]]*)\]/.exec(read("lensiq-ux.js"));
  assert.deepEqual([...mods[1].matchAll(/"([^"]+)"/g)].map(x => x[1]), ["lensiq-ux-brand.js?v=1", "lensiq-ux-result.js?v=1",
    "lensiq-ux-ritual.js?v=1", "lensiq-ux-today.js?v=1", "lensiq-ux-biz.js?v=1", "lensiq-ux-art.js?v=5", "lensiq-ux-deck.js?v=1"]);
  for (const f of fs.readdirSync(ROOT).filter(n => /\.html$/.test(n))) {
    const t = read(f);
    assert.doesNotMatch(t, /art\/ux\//, f + " names art/ux/");
    assert.doesNotMatch(t, /lensiq-ux-(art|deck)\.js/, f + " loads an art module");
  }
  const kb = require(path.join(ROOT, "tarot-kb.js"));
  assert.equal(kb.cards.length, 78);
  for (const c of kb.cards) assert.ok(fs.statSync(path.join(ROOT, c.img)).size > 0, "vendor file " + c.img);
});

test("E6 modest repo growth; no card step above 480", () => {
  const m = MAN();
  const T = Object.keys(m.codes).filter(c => /^T/.test(c));
  const listed = Object.values(m.codes).reduce((s, e) => s + e.bytes, 0);
  assert.equal(m.total_bytes, listed, "total_bytes = sum of codes");
  const re4 = new RegExp("^(" + SET4.join("|") + ")\\d");
  // relock12 (owner entry 155): the 11 codes swapped in by slot S34 are capped by their own lock ux-s34-1215 S6
  // relock16 (owner entry 157): the 7 codes swapped in by slot S34c are capped by their own lock ux-s34c-1216 C6
  const not4 = Object.entries(m.codes).filter(([c]) => !re4.test(c) && !S34.includes(c) && !S34C.includes(c)).reduce((s, [, e]) => s + e.bytes, 0);
  assert.ok(not4 <= 15821706 + 250000, "art/ux total without set 4 " + not4);
  const tb = T.filter(c => !S34.includes(c) && !S34C.includes(c)).reduce((s, c) => s + m.codes[c].bytes, 0);
  assert.ok(tb <= Math.round(9814010 * 1.03), "tarot faces " + tb);
  for (const c of T) for (const f of m.codes[c].files) assert.ok(f.size <= 480, f.path + " step");
  let disk = 0;
  for (const f of fs.readdirSync(path.join(ROOT, "art/ux"))) if (f !== "manifest.json") disk += fs.statSync(path.join(ROOT, "art/ux", f)).size;
  assert.equal(disk, m.total_bytes, "art/ux/ holds only manifest files");
});
