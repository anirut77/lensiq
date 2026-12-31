// RE-LOCK relock101 (2026-12-31, lane C integ-train-crowdv-1231 on main 989ae4d2, OWNER APPROVAL Tum 31 Dec, PARKED 247): F6 digest
//   value-only re-pin 61848bec... -> 221da4e4...; only crowd.html changed (crowd.js ?v=10 -> 11, i18n/zh-crowd.js ?v=8 -> 9); nothing else.
//   ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock101/REASON.txt
// RE-LOCK relock102 (2026-12-31, lane S2 integ-train-seo3-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246 P1): F6 digest value-only re-take 221da4e4... -> 1fcd8afe...
//   for the final tree (nav.js VISIBILITY + the SEO-1229 page edits); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock102/REASON.txt
// tests/unit/ux-s10f-art4-1213.test.js — UX round slot S10f (owner entries 126-127): image set 4 (ux/image-jobs-4.tsv, 86
// codes) encoded by tools/ux-images.py into art/ux/ + art/ux/manifest.json and wired by lensiq-ux-art.js, behind the SAME OFF UX
// switch (window.LQUX.on()): AP01-AP36 app icons of the system pages (page title + the cards of cat-*.html), LK01-LK28
// illustrated look cards (lensiq-look-art.js SVG stays as the fallback), FS1-FS5 five-element face shapes and EB1-EB6 brow types
// (faceread), SM1-SM4 siamsi (tarot.html#siamsee), DY1-DY8 day deities (horoscope hero: replace the letter dot), BD1-BD8
// พระประจำวัน (owner entry 127: beside the existing buddha / buddhaNote text only; no share card, no background, no crop, no
// overlay). Files that fail the aspect / by-eye checks and files that have not landed are not wired (the page keeps today's art).
// Written and locked BEFORE the code (~/LENSIQ-field/evals/ux-s10f-art4-1213/). Unit tests only (no new e2e file: Chrome shards
// are near their 50-min ceiling). Fails on origin/integ-ux-s10e f2e99ad1 (set 4 skipped: no class, no manifest code, no wiring).
// RELOCK 1 (2026-12-13, found on the first run against the code; ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock1/): test fault only — F4 compared
// the plain objects FACE / BROW / SIAMSI of the module's vm realm with deepStrictEqual against objects of this realm (different
// Object.prototype, so equal tables failed); they are copied into this realm first ({ ...x }), as the arrays already were
// (Array.from). Same expected values; nothing loosened.
//   F1 the encoder knows set 4: SET4 two-letter classes (klass()), steps per class (SM4 one 960 step), CODE_RE matches AP01 /
//      FS1, image-jobs-4.tsv is read, SKIP_PREFIXES empty
//   F2 manifest set-4 codes: class / name / steps / formats (AVIF + WebP + JPEG, PNG <= 192 for the transparent SM1-SM3), files
//      on disk with the manifest bytes, per-file caps by class, the original within 3 % of the ordered aspect, approved
//   F3 WIRED set 4 = manifest set 4 (pruned): at least the codes that pass on 2026-12-13; never AP06 (by eye: a PDF-brand-like
//      logo, the prompt said no logos; pinned original), never EB4 (thick brows: no measured brow type), never an original off
//      its aspect
//   F4 mappings and picture data: APP (36 pages, prompt order), LOOK (28 card ids of lensiq-look-art.js, prompt order), FACE (5
//      elements), BROW (measured types of faceread.js), DAY / BUDDHA (8, HSKB.days order), SIAMSI, PLACE4; appCode(),
//      dayIndex(); pic4() = lazy srcsets of manifest files only, box of PLACE4, null when not wired
//   F5 respectful พระประจำวัน: BD only in the Thai-tab placement, never a background (BG4 = SM4 only), CSS: object-fit contain, no
//      radius / cover / opacity / filter / pseudo overlay; the share card code and the horoscope page keep their bytes
//   F6 switch OFF: zero byte change on every page and script set 4 can reach (one digest), MODULES as on main, no page names
//      art/ux/; inert when off on a system page (no element, no listener, no observer)
//   F7 modest growth and on-state budgets: set-4 bytes <= 3 200 000; worst AVIF a page can ask for when on: system page <= 40 000,
//      faceread <= 120 000, horoscope <= 80 000, siamsi <= 100 000
// RE-LOCK relock2 (2026-12-14, slot S15, owner inbox entry 132 items 4 + 5): F6's one digest is re-taken with exactly two files
//      changed — tools/build-site.mjs (fakjai/ + art/ on the public test site only, approved) and lensiq-ux.js (only MODULES
//      "lensiq-ux-art.js?v=2", the ?v pin the owner approved relocking); every page and the other scripts in the digest keep
//      their bytes. F6 wants the ?v=2 entry. Nothing else changed.
// RE-LOCK relock3 (2026-12-14, slot S21, owner inbox entry 140 accessibility fixes): F6's one digest is re-taken with exactly
//      three pages changed — booth.html (?v bumps of booth.js / booth.css / zh-rt-booth.js for the keyboard way to pick an
//      activity participant), faceread.html (named camera overlay #frOverlay + ?v of zh-fortune-faceread.js) and teamface.html
//      (the same zh-fortune-faceread.js ?v, one ?v per script). Every other page and script in the digest keeps its bytes;
//      the switch-off rule is unchanged (none of these changes is behind or touches the UX switch). Nothing else changed.
// RE-LOCK relock6 (2026-12-14, slot S17b, owner entries 130 + 134 under 132-5 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (mascot animations; X2 had already changed them at ?v=2), so its one MODULES entry is
// "lensiq-ux-art.js?v=3" (was ?v=2). F6's digest is re-taken with exactly one changed file, lensiq-ux.js (that ?v only). Only the ?v literal and the one digest in F6 changed; nothing else.
// RE-LOCK relock11 (2026-12-14, slot S23c, OWNER-APPROVED: owner inbox entry 132 item 5, "relocks approved (X2 and the ?v pins)"; on integ-train-1214c 5593958c = main 45277179 + S24c + S26): F6's one digest is re-taken
//      on top of S17b's relock6 with exactly three pages changed, each only in i18n ?v literals for the S23 EN / ZH language
//      fixes: tarot.html (zh-fortune-tarot.js?v=9, zh-kb-siamsee.js?v=6), horoscope.html (zh-fortune-horoscope.js?v=11) and
//      booth.html (zh-rt-booth.js?v=5). faceread.html / teamface.html and every script in the digest keep their bytes.
//      (Numbered after every repo and field folder: S23 / S23b used unmerged numbers with other bytes, S25b holds the next ones.
//      S25b relocks the same pins for lensiq-busy.js ?v=5; whichever merges second re-takes these hashes on top of the other.)
// RE-LOCK relock13 (2026-12-15, slot S30 a11y-s30-1215 on main 800e57b6, OWNER-APPROVED: owner inbox entry 132 item 5 ?v / hash
//      relocks; source owner entries 143-145, Codex branch codex/a11y-mediums-1214 reviewed hunk by hunk): F6's one digest is re-taken; inside it only tarot.html
//      (tarot.css?v=5 -> ?v=6) and tarot.css (reduced-motion block, motion properties only) changed.
//      Only these sha256 values changed; every other pin, page list and assertion unchanged. Numbered past repo and field.
// RE-LOCK relock14 (2026-12-15, slot S34 ux-s34-1215 on main 37feeb2a, owner entries 151-152 image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: image set 5 swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=4" (was ?v=3). F6's digest is re-taken with exactly one changed file, lensiq-ux.js (that ?v only).
// Only the ?v literal and the one digest in F6 changed; nothing else. Numbered past repo and field.
// RE-LOCK relock15 (2026-12-16, slot S34c ux-s34c-1216 on main 9259cdde, owner entry 157 (parked 124 APPROVED) image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: the other 7 set-5 codes swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=5" (was ?v=4). F6's digest is re-taken with exactly one changed file, lensiq-ux.js (that ?v only).
// Only the ?v literal and the one digest in F6 changed; nothing else. Numbered past repo and field.
// RE-LOCK relock19 (2026-12-17, slot S38 beta-s38b-1217 on main 4902e29d, OWNER-APPROVED: owner inbox entries 158 / 159 / 164 / 167
// and 132 item 5 (?v relocks); ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock19/): F6: the digest re-pinned for lensiq-config.js (beta block), its ?v=33 on
// the pages and tools/build-site.mjs (option B).
// Pins only: every assertion and every other pin unchanged; normal visitors (no ?beta=1) get the same switches as on main.
// RE-LOCK relock20 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entries 162 / 163 /
//   164 ("Build fortune-deep.js behind a new OFF switch, beta turns it on") / 170 item 3, and 132 item 5 (?v and similar pins
//   take labelled relocks); ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock20/):
// F6: the digest re-pinned for lensiq-config.js (LENSIQ_FORTUNE_DEEP default-false line + one beta-only loader line for
//   fortune-deep.js) and its ?v=34 on the pages. Pins only: no assertion changed, nothing removed. Numbered past repo and field.
// RE-LOCK relock21 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entry 170 item 3
//   ("S42b fortune-deep.js": deep/ shipped on the public site only) and 162-164, 132 item 5; ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock21/):
// F6: the digest re-pinned for tools/build-site.mjs only (one ALLOW line for the deep reading library files + deep/ in isDevOnly:
//   public test site only, never a customer bundle). Pins only: no assertion changed, nothing removed.
// RE-LOCK relock22 (2026-12-18, slot S42b deep-s42b2-1217 on deep-s42b-1217 2b9a13f3, OWNER-APPROVED: owner inbox entries 164 / 170
//   (S42b deep reading library) and 162-164, 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock22/):
// F6:
//   the digest re-pinned for lensiq-config.js only: its full-line // comments (and one trailing comment) moved word for word
//   into docs/CONFIG-NOTES.md to cut page weight (e2e headroom-1208 H1, privacy.html); same syntax tree, no code byte changed.
//   Pins only: no assertion changed, nothing removed.
// RE-LOCK relock24 (2026-12-19, slot S42i deep-s42i-1219 on main ddf09a84, OWNER-APPROVED: owner inbox entries 176 / 181 ("wire the systems
//   with the S42b pattern") and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock24/):
// F6:
//   the one digest re-taken: pins only: lensiq-config.js (its beta-only deep loader names 9 more reading pages + fortune-deep.js?v=2) and its ?v=35 on the pages
//   re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same switches and scripts as on main.
// RE-LOCK relock25 (2026-12-19, slot S42n deep-s42n-1219 on main 3a080366, OWNER-APPROVED: owner inbox entry 183 (fortune-ai.js in beta on
//   luckycolor / planner, both wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock25/):
// F6:
//   the one digest re-taken: pins only: lensiq-config.js (beta-only: fortune-ai.js on luckycolor / planner, the deep loader names them, fortune-deep.js?v=3) and its
//   ?v=36 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock26 (2026-12-19, slot S42o deep-s42o-1219 on main ca9edb63, OWNER-APPROVED: owner inbox entry 183 (phase 2: compat and pet
//   wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock26/):
// F6:
//   the one digest re-taken: pins only: lensiq-config.js (beta-only: the deep loader also names compat / petread, fortune-deep.js?v=4; +15 bytes) and its
//   ?v=37 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock27 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock27/): F6 the combined pages + scripts digest 3eec405b... -> 76f5ff48... (lensiq-
//   config.js fortune-deep.js?v=5 in the beta block, ?v=38 on the pages). No assertion changed.
// RE-LOCK relock28 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows; ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock28/): F6 the combined pages + scripts digest 76f5ff48... -> 4f7c32f3...:
//   the pages' lensiq-config.js?v=38 -> ?v=39 (and compat.html compat-ui.js?v=5 -> ?v=6), lensiq-config.js fortune-deep.js?v=5 -> ?v=6; each changed
//   file differs from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock29 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH deep rows for astro /
//   iching / compat / compatn under ?beta=1; ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock29/): F6 pins only: the pages re-pinned to their new bytes (the
//   combined pages + scripts digest 4f7c32f3... -> c1588dba...): the pages' lensiq-config.js?v=39 -> ?v=40, lensiq-config.js fortune-deep.js?v=6 ->
//   ?v=7; each changed file differs from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed,
//   no pin removed.
// RE-LOCK relock30 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: dream EN / ZH deep rows under ?beta=1 +
//   fix9; ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock30/): F6 pins only: the pages re-pinned to their new bytes (the combined pages + scripts digest
//   c1588dba... -> 5bd57603...): the pages' lensiq-config.js?v=40 -> ?v=41, lensiq-config.js fortune-deep.js?v=7 -> ?v=8; each changed file differs
//   from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock31 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock31/): F6 pins only: the combined pages + scripts digest 5bd57603... -> a52c7fe6...: the pages'
//   lensiq-config.js?v=41 -> ?v=42, lensiq-config.js fortune-deep.js?v=8 -> ?v=9 and fengshui.html added to its ?beta=1 fortune-deep page list (a
//   beta-only line; normal visitors get the same scripts as on main); every changed page / tool differs from main only in those ?v pins (checked). No
//   assertion changed, no pin removed.
// RE-LOCK relock32 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock32/): F6 pins only: the combined pages +
//   scripts digest a52c7fe6... -> 5f26fd4d...: the pages' lensiq-config.js?v=42 -> ?v=43, lensiq-config.js fortune-deep.js?v=9 -> ?v=10; each changed
//   page / tool / script differs from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no
//   pin removed.
// RE-LOCK relock33 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock33/): F6 pins
//   only: the combined pages + scripts digest 5f26fd4d... -> 852ed3cf... (lensiq-config.js fortune-deep.js?v=10 -> ?v=11 in the beta block,
//   lensiq-config.js?v=43 -> ?v=44 on the pages; checked: no other byte of the listed files differs from main f17e1802). No assertion changed, no pin
//   removed.
// RE-LOCK relock34 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock34/): F6 pins only: the
//   combined pages + scripts digest 852ed3cf... -> 2e72974d... (lensiq-config.js fortune-deep.js?v=11 -> ?v=12 in the beta block,
//   lensiq-config.js?v=44 -> ?v=45 on the pages; checked: no other byte of the listed files differs from main 50bc02a3). No assertion changed, no pin
//   removed.
// RE-LOCK relock35 (2026-12-23, slot S64b, branch integ-speed-s64b-1223 on main 76b2171f, mobile speed pass, owner entry 200 item 4;
//   ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock35/): F6 pin only: the combined pages + scripts digest 2e72974d... -> 14f9828a...
//   only: fortune-period.js ?v=6 -> ?v=7 in the nine pages that load it (preload + script; checked: no other byte of the listed files differs from main 76b2171f).
//   No assertion changed, no pin removed.
// RE-LOCK relock39 (2026-12-24, slot S70 Crowd, branch integ-crowd-s70-1224 on main 2e6cd963, owner entries 207 / 211;
//   ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock39/): F6 pin only: the combined pages + scripts digest 14f9828a... -> 38477d14...
//   only: crowd.html crowd.js?v=9 -> ?v=10 (checked: no other byte of the listed files differs from main 2e6cd963).
//   relock36-38 belong to the unmerged go-live branches. No assertion changed, no pin removed.
// RE-LOCK relock41 (2026-12-25, slot S69, branch integ-gate-s69-1224 on main 2e6cd963, Gate honesty fixes, owner entries 207 / 211;
//   ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock41/): F6 pin only: the combined pages + scripts digest 14f9828a... -> 892838d1...:
//   medicine.html, parking.html and village.html, each only in ?v literals (lensiq-plate.js ?v=7, gate-kit.js ?v=7, gate-rules.js ?v=2,
//   medicine.js ?v=7; checked: no other byte of the listed files differs from main 2e6cd963). No assertion changed, no pin removed.
// RE-LOCK relock50 (2026-12-25, merge train 4, branch integ-train4-1225 on main 5b42a49b; ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock50/):
//   F6 pin only: the combined pages + scripts digest a68427a5... -> 0d46f1f0... = main 5b42a49b + crowd.html crowd.js ?v=10 (relock39)
//   + the ?v literals of medicine / parking / village (relock41). Hash-only; no assertion changed, no pin removed.
// RE-LOCK relock42 (2026-12-25, slot S71 integ-exam-s71-1225 on main 2e6cd963, owner entry 211 L5): F6's one digest is re-taken with
//      exactly one changed file, exam-hall.html (exam hall S2: script preloads, deferred TF.js tags, exam-hall.js?v=10).
//      Only the digest and its message changed; nothing else. Numbered past repo and field.
// RE-LOCK relock43 (2026-12-25, branch integ-exam-fix-1225 on integ-exam-s71-1225 67129697): F6's one digest is re-taken; changed
//      files exam.html, exam-hall.html, exam-lab.html, ?v= only (lensiq-exam.js 13, zh-exam.js 15, exam-hall.js 11).
//      Only the digest and its message changed; nothing else.
// RE-LOCK relock62 (2026-12-25, merge train 5, branch integ-train5-1225 on integ-train4-1225 bb545884; ~/LENSIQ-field/evals/ux-s10f-art4-1213/relock62/):
//   relock72 (golive-214ab2, 2026-12-25): F6 pin only, digest 20e616ba... -> 61848bec... = only tools/build-site.mjs changed (customerFiles keeps art/ux + art/brand, owner approval inbox 214 b)
//   F6 pin only: the combined pages + scripts digest 0d46f1f0... -> 20e616ba... = train 4 + exam-hall.html (relock42) + exam.html / exam-hall.html /
//   exam-lab.html ?v= literals (relock43), both lanes' own pins having been taken on main alone. Hash-only; no assertion changed, no pin removed.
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
const SET4 = ["AP", "LK", "FS", "EB", "SM", "DY", "BD"];
const klass = c => (SET4.includes(c.slice(0, 2)) ? c.slice(0, 2) : c[0]);
const isSet4 = c => SET4.includes(c.slice(0, 2));
const range = (p, n, w) => Array.from({ length: n }, (_, i) => p + String(i + 1).padStart(w, "0"));
const NAME = { AP: "lensiq-app-ap", LK: "lensiq-look-lk", FS: "fakduang-face-fs", EB: "fakduang-brow-eb", SM: "fakduang-siamsi-sm",
  DY: "fakduang-deity-dy", BD: "fakduang-buddha-bd" };
const STEPS = { AP: [64, 128], LK: [128, 256], FS: [160, 320], EB: [128, 256], SM: [128, 256], DY: [160, 320], BD: [160, 320] };
const ASPECT = { AP: 1, LK: 1, FS: 0.8, EB: 4 / 3, SM: 1, DY: 0.8, BD: 0.8 };
// per-file byte cap at the largest step (smaller steps are smaller)
const CAP = { AP: 8000, LK: 20000, FS: 16000, EB: 12000, SM: 25000, DY: 40000, BD: 40000 };
const PASS_1213 = range("AP", 36, 2).filter(c => c !== "AP06" && c !== "AP19").concat(range("LK", 28, 2),
  ["FS2", "FS3", "FS4", "FS5", "EB1", "EB5", "SM1", "SM2", "SM3", "SM4", "DY1", "DY3", "DY4"]);
const AP06_1213 = "67ea7da1d8b7172b43d854b2d4347c31246568542e39cbb280c638d151fc50ab";
const PAGES = ["afterhours", "attendance", "bays", "booth", "cameras", "converter", "creative", "crowd", "customers", "driver", "exam",
  "exam-hall", "exam-lab", "gate", "hr", "insights", "interview", "medicine", "neuro", "nutrition", "omr", "parking", "photobooth",
  "planner", "qc", "queue", "retail", "signage", "store", "studio", "tables", "teamface", "tryon", "village", "case-review",
  "creative-suite"];
const CARDS = ["brow-arch", "brow-extend", "brow-lift", "brow-define", "brow-fill", "brow-open", "liner-thin", "liner-wing-short",
  "liner-wing-long", "liner-tight", "lip-warm", "lip-center", "lip-matte", "lip-gloss", "hair-open", "hair-cheek", "hair-chin",
  "hair-colour", "beard-jaw", "beard-light", "ear-drop", "ear-hoop", "ear-stud", "ear-angular", "glasses-round", "glasses-rect",
  "glasses-cat", "necklace-long"];

/** run lensiq-ux-art.js in a fresh realm; on = LQUX.on() (undefined = no LQUX) */
function load({ on = true, doc = null, pathname = "/horoscope.html" } = {}) {
  const win = { listeners: 0, observers: 0, addEventListener() { win.listeners++; } };
  if (on !== undefined) win.LQUX = { on: () => on };
  const ctx = { window: win, console, setTimeout, clearTimeout, location: { pathname, search: "", hostname: "localhost" },
    localStorage: { getItem: () => null, setItem() { throw new Error("no storage write"); }, removeItem() {} } };
  win.location = ctx.location; win.localStorage = ctx.localStorage;
  if (doc) { ctx.document = doc; win.document = doc; }
  ctx.MutationObserver = function () { win.observers++; this.observe = () => {}; this.disconnect = () => {}; };
  win.MutationObserver = ctx.MutationObserver;
  vm.createContext(ctx);
  vm.runInContext(read("lensiq-ux-art.js"), ctx);
  return win;
}
const A = () => load().LQArt;
const set4Wired = a => Object.keys(a.WIRED).filter(isSet4).sort();

test("F1 the encoder knows image set 4 (two-letter classes, steps, job list)", () => {
  const py = read("tools/ux-images.py");
  assert.match(py, /^SET4 = \("AP", "LK", "FS", "EB", "SM", "DY", "BD"\)/m, "SET4");
  assert.match(py, /^def klass\(code\):/m, "klass()");
  assert.match(py, /^SKIP_PREFIXES = \(\)/m, "nothing skipped any more");
  assert.match(py, /"image-jobs-4\.tsv"/, "job list 4 read");
  assert.match(py, /^CODE_RE = r"\(\?:T\[WCSP\]\|AP\|LK\|\[A-Z\]\)\\d\{2\}\|\(\?:FS\|EB\|SM\|DY\|BD\)\\d"$/m, "CODE_RE");
  for (const [k, st] of Object.entries(STEPS)) {
    const re = new RegExp('"' + k + '": \\("' + NAME[k] + '", \\[' + st.join(", ") + "\\]");
    assert.match(py, re, "class " + k);
  }
  assert.match(py, /^CODE_STEPS = \{"SM4": \[960\]\}/m, "SM4 one 960 step");
  assert.match(read("tools/ux-image-status.py"), /klass\(/, "the status tool uses klass()");
});

test("F2 manifest set-4 codes: names, steps, formats, files, caps, aspect", () => {
  const m = MAN();
  const codes = Object.keys(m.codes).filter(isSet4);
  assert.ok(codes.length >= PASS_1213.length, "set-4 codes " + codes.length);
  for (const c of codes) {
    const e = m.codes[c], k = klass(c);
    assert.equal(e.class, k, c + " class");
    assert.equal(e.name, NAME[k] + c.slice(2).toLowerCase(), c + " name");
    assert.equal(e.approved, true, c + " approved");
    const steps = c === "SM4" ? [960] : STEPS[k];
    assert.deepEqual([...new Set(e.files.map(f => f.size))].sort((x, y) => x - y), steps, c + " steps");
    const transparent = k === "SM" && c !== "SM4";
    assert.equal(e.transparent, transparent, c + " transparent");
    for (const s of steps) {
      const fm = e.files.filter(f => f.size === s).map(f => f.fmt).sort();
      assert.deepEqual(fm, transparent ? (s <= 192 ? ["avif", "png", "webp"] : ["avif", "webp"]) : ["avif", "jpg", "webp"], c + " " + s + " formats");
    }
    const [w, h] = e.src.px, want = c === "SM4" ? 9 / 16 : ASPECT[k];
    assert.ok(Math.abs(w / h - want) / want <= 0.03, c + " original " + w + "x" + h + " within 3 % of the ordered aspect");
    const cap = c === "SM4" ? 100000 : CAP[k];
    for (const f of e.files) {
      assert.equal(f.path, "art/ux/" + e.name + "-" + f.size + "." + f.fmt, f.path);
      assert.equal(fs.statSync(path.join(ROOT, f.path)).size, f.bytes, f.path + " bytes as in the manifest");
      assert.ok(f.bytes <= cap, f.path + " " + f.bytes + " > " + cap);
      assert.ok(Math.max(...f.px) <= f.size, f.path + " px");
    }
    assert.equal(e.norm, undefined, c + " no card normalization");
  }
});

test("F3 WIRED set 4 = manifest set 4: the passing codes, never the failing ones", () => {
  const a = A(), m = MAN();
  const man4 = Object.keys(m.codes).filter(isSet4).sort();
  assert.deepEqual(set4Wired(a), man4, "WIRED set 4 = manifest set 4 (pruned)");
  for (const c of PASS_1213) assert.ok(a.has(c), c + " wired");
  for (const c of man4) {
    const w = a.WIRED[c], e = m.codes[c];
    assert.equal(w[0], e.name, c + " name");
    assert.deepEqual(Array.from(w[1]), [...new Set(e.files.map(f => f.size))].sort((x, y) => x - y), c + " steps");
    assert.equal(w[2], e.transparent ? "png" : "jpg", c + " fallback");
  }
  if (!m.codes.AP06 || m.codes.AP06.src.sha256 === AP06_1213) assert.equal(a.has("AP06"), false, "AP06 (logo) not wired");
  assert.equal(a.has("EB4"), false, "EB4: thick brows are not a measured type");
});

test("F4 mappings and picture data", () => {
  const a = A(), m = MAN();
  for (const k of ["APP", "LOOK", "FACE", "BROW", "DAY", "BUDDHA", "SIAMSI", "PLACE4"]) assert.equal(typeof a[k], "object", k);
  for (const f of ["appCode", "dayIndex", "pic4"]) assert.equal(typeof a[f], "function", f);
  assert.deepEqual(Object.keys(a.APP), PAGES.map(p => p + ".html"), "APP pages");
  assert.deepEqual(Object.values(a.APP), range("AP", 36, 2), "APP codes");
  assert.equal(a.appCode("gate.html"), "AP14");
  assert.equal(a.appCode("./sub/omr.html?x=1#y"), "AP21");
  assert.equal(a.appCode("index.html"), "");
  const look = require(path.join(ROOT, "lensiq-look-art.js"));
  assert.deepEqual(Object.keys(a.LOOK), CARDS, "LOOK card ids");
  assert.deepEqual(Object.values(a.LOOK), range("LK", 28, 2), "LOOK codes");
  for (const id of CARDS) assert.ok(look.IDS.includes(id), "card id of lensiq-look-art.js: " + id);
  assert.deepEqual({ ...a.FACE }, { wood: "FS1", fire: "FS2", earth: "FS3", metal: "FS4", water: "FS5" });
  const kb = require(path.join(ROOT, "faceread-kb.js"));
  for (const el of Object.keys(a.FACE)) assert.ok(kb.elements[el] && kb.elements[el].color, "element " + el);
  assert.deepEqual({ ...a.BROW }, { straight: "EB1", willow: "EB2", crescent: "EB3", short: "EB5", sword: "EB6" });
  const fr = read("faceread.js");
  for (const cat of Object.keys(a.BROW)) assert.match(fr, new RegExp('return "' + cat + '";'), "brow type of faceread.js: " + cat);
  const hs = require(path.join(ROOT, "horoscope-kb.js"));
  assert.equal(hs.days.length, 8);
  assert.deepEqual(Array.from(a.DAY), range("DY", 8, 1));
  assert.deepEqual(Array.from(a.BUDDHA), range("BD", 8, 1));
  hs.days.forEach((d, i) => {
    assert.equal(a.dayIndex(d.hex, hs.days), i, "day " + i);
    assert.equal(a.dayIndex(" " + d.hex.toUpperCase() + " ", hs.days), i, "day " + i + " (case, spaces)");
  });
  assert.equal(a.dayIndex("#123456", hs.days), -1);
  assert.equal(a.dayIndex("", hs.days), -1);
  assert.deepEqual({ ...a.SIAMSI }, { idle: "SM1", fall: "SM2", slip: "SM3", bg: "SM4" });
  const all = new Set(Object.values(m.codes).flatMap(e => e.files.map(f => f.path)));
  for (const [key, box] of Object.entries(a.PLACE4)) {
    assert.ok(Array.isArray(box) && box.length === 2 && box.every(n => Number.isInteger(n) && n > 0 && n <= 160), "PLACE4." + key);
  }
  for (const c of set4Wired(a).filter(x => x !== "SM4")) {
    const key = { AP: "app", LK: "look", FS: "face", EB: "brow", SM: c === "SM3" ? "slip" : "siamsi", DY: "deity", BD: "buddha" }[klass(c)];
    const p = a.pic4(c, key), box = a.PLACE4[key];
    assert.ok(p, c + " pic4");
    assert.equal(p.w, box[0]); assert.equal(p.h, box[1]);
    assert.ok(all.has(p.src), c + " fallback in the manifest: " + p.src);
    assert.ok(new RegExp("\\." + a.WIRED[c][2] + "$").test(p.src), c + " fallback format");
    for (const f of ["avif", "webp"]) {
      const parts = p[f].split(",").map(x => x.trim());
      assert.ok(parts.length >= 1);
      for (const q of parts) assert.ok(all.has(q.split(" ")[0]) && new RegExp("\\." + f + " \\d+w$").test(q), c + " srcset " + q);
    }
  }
  assert.equal(a.pic4("AP06", "app") === null || a.has("AP06"), true);
  assert.equal(a.pic4("XX9", "app"), null);
  assert.equal(a.pic4("AP01", "nope"), null);
});

test("F5 respectful พระประจำวัน: beside the text only, no background, no crop, no overlay; share card untouched", () => {
  const a = A();
  assert.deepEqual(Array.from(a.BG4), ["SM4"], "the only set-4 background is the siamsi stage");
  const css = String(a.CSS4);
  const rules = css.split("}").filter(r => /lqa-buddha/.test(r));
  assert.ok(rules.length >= 1, "a buddha rule");
  assert.ok(rules.some(r => /object-fit:contain/.test(r)), "object-fit contain");
  for (const r of rules) {
    assert.doesNotMatch(r, /radius|cover|opacity|filter|::?before|::?after|background-image|clip|mask|transform/, "buddha rule: " + r);
  }
  const src = read("lensiq-ux-art.js");
  assert.match(src, /pn-th/, "BD goes into the Thai tab (beside buddha / buddhaNote)");
  for (const f of ["fortune-share-card.js", "fortune-share.js", "horoscope.js"]) assert.doesNotMatch(read(f), /art\/ux\/|LQArt|buddha-bd/, f);
});

test("F6 switch OFF: zero byte change; inert when off on a system page", () => {
  const FILES = ["nav.js", "tools/build-site.mjs", "lensiq-ux.js", "lensiq-config.js", "horoscope.html", "horoscope.js", "horoscope-kb.js",
    "horoscope.css", "faceread.html", "faceread.js", "faceread-kb.js", "faceread.css", "tarot.html", "tarot.js", "tarot.css",
    "lensiq-look.js", "lensiq-look-art.js", "fortune-share-card.js", "index.html", "cat-education.html", "cat-fortune.html",
    "cat-health.html", "cat-hr.html", "cat-marketing.html", "cat-security.html", "cat-studio.html"].concat(PAGES.map(p => p + ".html"));
  const d = crypto.createHash("sha256");
  for (const f of FILES) d.update(f + "\0" + sha(f) + "\n");
  assert.equal(d.digest("hex"), "1fcd8afea99e3c77334c7e19a152038d11d330b602f062569fc464ab2b3cd329", "pages + scripts as on main " +
    "PARKED 246 relock102 (lane S2, ONE combined re-take on the final tree; relock91/93/94 digests of the older seo branches are superseded): " +
    "nav.js VISIBILITY +22 blog pages (P1), the SEO-1229 title/meta/FAQ/hreflang edits of tarot, horoscope, faceread, cat-fortune, index (value-only); " +
    "PARKED 247 relock101: crowd.html crowd.js?v=10 -> ?v=11 and i18n/zh-crowd.js?v=8 -> ?v=9 (value-only); " +
    "(train5 relock62: train4 + exam hall S2 relock42 + exam fix relock43, the ?v= / preload literals of exam.html, exam-hall.html, exam-lab.html; " +
    "(g1e relock40: tools/build-site.mjs --list change of relock38 taken back (main + the pay/index.html ALLOW line); " +
    "g1d relock38, CI fix: lensiq-config.js loader merged into the beta block (fewer bytes, same behaviour); " +
    "g1c relock37: lensiq-config.js loads lensiq-pay-unlock.js, not lensiq-pay.js, owner-approved 2026-12-24 entry 204 T2; " +
    "golive-g1 relock36: lensiq-config.js T1 loader + tools/build-site.mjs pay/index.html ALLOW line, owner-approved 2026-12-24 entry 204; " +
    "S44b relock27: lensiq-config.js fortune-deep.js?v=5 in the beta block + ?v=38 on the pages, owner entry 189; " +
    "S42h relock23: tools/build-site.mjs deep/ system segment [a-z][a-z0-9]* for lek7, owner entry 176; " +
    "S42b2 relock22: lensiq-config.js comments moved to docs, same syntax tree, owner entries 164 / 170; " +
    "(S42b relock21: tools/build-site.mjs deep/ ALLOW line + dev-only, owner entry 170 item 3; " +
    "(S42b relock20: lensiq-config.js LENSIQ_FORTUNE_DEEP line + beta-only loader, ?v=34 on the pages, owner entries 164 / 170; " +
    "S38 relock19: lensiq-config.js beta block + ?v=33 on the pages, build-site option B, owner entries 158 / 159 / 167; " +
    "S34c relock15: lensiq-ux.js art ?v=5 only; S34 relock14: lensiq-ux.js art ?v=4 only; S23c relock11: i18n ?v on tarot / horoscope / booth .html; S15 relock2: build-site, " +
    "lensiq-ux.js; S21 relock3: booth / faceread / teamface .html, owner entry 140; S20 relock5: lensiq-facevault.js ?v=2 on " +
    "attendance / booth / customers / exam / exam-hall / exam-lab)");
  const mods = /var MODULES = \[([^\]]*)\]/.exec(read("lensiq-ux.js"));
  assert.deepEqual([...mods[1].matchAll(/"([^"]+)"/g)].map(x => x[1]), ["lensiq-ux-brand.js?v=1", "lensiq-ux-result.js?v=1",
    "lensiq-ux-ritual.js?v=1", "lensiq-ux-today.js?v=1", "lensiq-ux-biz.js?v=1", "lensiq-ux-art.js?v=5", "lensiq-ux-deck.js?v=1"]);
  for (const f of fs.readdirSync(ROOT).filter(n => /\.html$/.test(n))) assert.doesNotMatch(read(f), /art\/ux\/|lensiq-ux-art/, f);
  for (const on of [false, undefined]) {
    const rec = { make: 0, add: 0, listen: 0, cls: 0 };
    const node = () => ({ appendChild() { rec.add++; }, insertBefore() { rec.add++; }, setAttribute() {}, getAttribute: () => null,
      addEventListener() { rec.listen++; }, querySelector: () => null, querySelectorAll: () => [],
      classList: { contains: () => false, add() { rec.cls++; }, remove() {} }, className: "" });
    const doc = { readyState: "complete", documentElement: node(), head: node(), body: node(), createElement() { rec.make++; return node(); },
      addEventListener() { rec.listen++; }, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null };
    const win = load({ on, doc, pathname: "/gate.html" });
    assert.equal(rec.make + rec.add + rec.cls + rec.listen + win.listeners + win.observers, 0, "inert with on=" + on + " " + JSON.stringify(rec));
  }
});

test("F7 modest growth; on-state budgets per page", () => {
  const a = A(), m = MAN();
  const b4 = Object.keys(m.codes).filter(isSet4).reduce((s, c) => s + m.codes[c].bytes, 0);
  assert.ok(b4 > 0, "set 4 encoded");
  assert.ok(b4 <= 3200000, "set-4 bytes " + b4);
  const avif = (c, key) => {
    if (!a.has(c)) return 0;
    if (c === "SM4") return m.codes.SM4.files.find(f => f.fmt === "avif").bytes;
    const p = a.pic4(c, key), big = p.avif.split(",").map(x => x.trim().split(" ")[0]).pop();
    return m.codes[c].files.find(f => f.path === big).bytes;
  };
  const worst = (codes, key, n) => codes.map(c => avif(c, key)).sort((x, y) => y - x).slice(0, n).reduce((s, x) => s + x, 0);
  const sys = worst(range("AP", 36, 2), "app", 1) + worst(range("AP", 36, 2), "appcard", 12);
  assert.ok(sys <= 40000, "system / cat page " + sys);
  const face = worst(range("LK", 28, 2), "look", 8) + worst(range("FS", 5, 1), "face", 1) + worst(range("EB", 6, 1), "brow", 1);
  assert.ok(face <= 120000, "faceread " + face);
  const horo = worst(range("DY", 8, 1), "deity", 1) + worst(range("BD", 8, 1), "buddha", 1);
  assert.ok(horo <= 80000, "horoscope " + horo);
  const ss = avif("SM4") + avif("SM1", "siamsi") + avif("SM2", "siamsi") + avif("SM3", "slip");
  assert.ok(ss <= 100000, "siamsi " + ss);
});
