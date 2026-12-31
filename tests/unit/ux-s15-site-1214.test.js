// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/ux-s15-site-1214/relock93/REASON.txt
// tests/unit/ux-s15-site-1214.test.js — UX round slot S15 (owner inbox entry 132, 2026-12-14 08:45, items 4, 5 and 7):
//   item 4  ฝากใจ (fakjai/) and the new art (art/ux/, art/brand/) are published to the public TEST site only; the customer
//           bundle (tools/build-site.mjs --customer, the production input) stays exactly as before
//   item 5  ?v of lensiq-ux-art.js is bumped (its bytes change) — relock of the S10 I5 / S10c K7 pins approved by the owner
//   item 7  the B2B category heroes G05-G11 at the top of the seven cat-*.html pages, behind the SAME OFF UX switch
// Written and locked BEFORE the code (~/LENSIQ-field/evals/ux-s15-site-1214/). Unit tests only (no new e2e file: Chrome shards
// are near their 50-min ceiling). Fails on origin/main cf462fc3: H1 H4 H5 H6 H8; H2 H3 H7 H9 are guards that already hold.
//   H1 build-site ALLOW: compared with main's allowlist (frozen copy below) the public site gains EXACTLY the tracked
//      fakjai/*.html|js|css files and the art/ux/ + art/brand/ images (avif / webp / png / jpg; art/ux/manifest.json stays out);
//      every one of them is dev-only (isDevOnly), nothing else is added or dropped
//   H2 the customer file list is byte-for-byte the list main's rules give (main ALLOW minus dev-updates/): no fakjai/, art/ux/,
//      art/brand/ file can reach a customer
//   H3 a real customer build (--customer --out tmp): exactly that list; every file a byte copy of the repo file except
//      lensiq-config.js (customer lock) and nav.js (dev hook stripped), which equal the exported transforms of the repo file;
//      nav.js repo bytes keep the K3P pin (untouched)
//   H4 lensiq-ux.js MODULES = main's list with lensiq-ux-art.js?v=2 (one entry, the only change); lensiq-config.js still
//      loads lensiq-ux.js?v=1 and no page names lensiq-ux-art.js or art/ux/ (switch OFF = zero requests, as before)
//   H5 G05-G11 wired: WIRED rows [lensiq-cat-gNN, [540, 1080], "jpg"]; LQArt.CAT maps the data-cat of each cat-*.html page to
//      its code; heroPic(): srcsets of manifest files only (540w + 1080w), JPEG fallback at 540, box HERO 540 x 304 = the
//      encoded aspect within 1 % (whole image: object-fit contain, no crop); unknown category -> null; the largest AVIF the
//      hero can ask for (1080) <= 40 000 bytes, the 540 AVIF <= 20 000 (on-state cost of a cat page: one hero)
//   H6 DOM, switch ON (fake document): on a system cat page (cat-education.html) and on cat-fortune.html (a fortune page,
//      lq-ft) exactly one <picture class="lqa-pic lqa-hero"> becomes the FIRST child of main.cat > section.pd-hero;
//      aria-hidden, img alt "", loading lazy, decoding async, width 540 / height 304; a second scan adds nothing; the style
//      hides .lqa-pic in crisis / calm / print and boxes .lqa-hero (contain, aspect-ratio 540/304, no cover); an image error
//      removes it and marks the box (never asked for again)
//   H7 DOM, switch OFF (LQUX.on() false or missing) on the same pages: no element, no append, no listener, no observer
//   H8 tools/ux-pages-codes.mjs lists G05-G11 on their cat-*.html rows; no wired G code is left unplaced
//   H9 the cat-*.html pages, fakjai/fakjai.html and nav.js keep their bytes (no new page hook; the hero comes from the module)
// RE-LOCK relock1 (2026-12-14, slot S17b, owner entries 130 + 134 under 132-5 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (mascot animations; X2 had already changed them at ?v=2), so its one MODULES entry is
// "lensiq-ux-art.js?v=3" (was ?v=2). Only the ?v literal in H4 (still the only MODULES change vs the pre-S15 list) changed; nothing else.
// RE-LOCK relock5 (2026-12-15, slot S34 ux-s34-1215 on main 37feeb2a, owner entries 151-152 image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: image set 5 swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=4" (was ?v=3). Only the ?v literal in H4 (still the only MODULES change vs the pre-S15 list) changed; nothing else. Numbered past repo and field.
// RE-LOCK relock6 (2026-12-16, slot S34c ux-s34c-1216 on main 9259cdde, owner entry 157 (parked 124 APPROVED) image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: the other 7 set-5 codes swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=5" (was ?v=4). Only the ?v literal in H4 (still the only MODULES change vs the pre-S15 list) changed; nothing else. Numbered past repo and field.
// RE-LOCK relock9 (2026-12-17, slot S38 beta-s38b-1217 on main 4902e29d, OWNER-APPROVED: owner inbox entries 158 / 159 / 164 / 167
// and 132 item 5 (?v relocks); ~/LENSIQ-field/evals/ux-s15-site-1214/relock9/): H9: cat-* .html re-pinned (?v=33 of lensiq-config.js only; no page hook added).
// Pins only: every assertion and every other pin unchanged; normal visitors (no ?beta=1) get the same switches as on main.
// RE-LOCK relock10 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entries 162 / 163 /
//   164 ("Build fortune-deep.js behind a new OFF switch, beta turns it on") / 170 item 3, and 132 item 5 (?v and similar pins
//   take labelled relocks); ~/LENSIQ-field/evals/ux-s15-site-1214/relock10/):
// H9: cat-* .html
//   pins only: the sha256 pins of the files this branch changes re-pinned to their new bytes: the pages (lensiq-config.js ?v=34 only)
//   and lensiq-config.js (LENSIQ_FORTUNE_DEEP default-false line + one beta-only loader line for fortune-deep.js). No assertion
//   changed, no pin removed; normal visitors (no ?beta=1) get the same switches and scripts as on main. Numbered past repo and field.
// RE-LOCK relock11 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entry 170 item 3
//   ("S42b fortune-deep.js": deep/ shipped on the public site only) and 162-164, 132 item 5; ~/LENSIQ-field/evals/ux-s15-site-1214/relock11/):
// H1: the approved new public-site folders gain the deep reading library files (deep/index.json and deep/<system>/<lang>/<area>.json,
//   owner entry 170 item 3); stricter or equal: every added file must still match the approved list exactly, be dev-only (never in a
//   customer bundle, H2 unchanged) and pass forbiddenReason; deep/manifest.json must NOT be published and deep/index.json must be.
// RE-LOCK relock13 (2026-12-19, slot S42i deep-s42i-1219 on main ddf09a84, OWNER-APPROVED: owner inbox entries 176 / 181 ("wire the systems
//   with the S42b pattern") and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s15-site-1214/relock13/):
// H9:
//   the digest re-taken: pins only: lensiq-config.js (its beta-only deep loader names 9 more reading pages + fortune-deep.js?v=2) and its ?v=35 on the pages
//   re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same switches and scripts as on main.
// RE-LOCK relock14 (2026-12-19, slot S42n deep-s42n-1219 on main 3a080366, OWNER-APPROVED: owner inbox entry 183 (fortune-ai.js in beta on
//   luckycolor / planner, both wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s15-site-1214/relock14/):
// H9:
//   pins only: lensiq-config.js (beta-only: fortune-ai.js on luckycolor / planner, the deep loader names them, fortune-deep.js?v=3) and its
//   ?v=36 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock15 (2026-12-19, slot S42o deep-s42o-1219 on main ca9edb63, OWNER-APPROVED: owner inbox entry 183 (phase 2: compat and pet
//   wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/ux-s15-site-1214/relock15/):
// H9:
//   pins only: lensiq-config.js (beta-only: the deep loader also names compat / petread, fortune-deep.js?v=4; +15 bytes) and its
//   ?v=37 on the pages re-pinned to their new bytes. No assertion changed, no pin removed; normal visitors get the same scripts as on main.
// RE-LOCK relock16 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/ux-s15-site-1214/relock16/): H9 pins only: the seven cat-* pages (?v=38) re-pinned to their new bytes. No
//   assertion changed, no pin removed.
// RE-LOCK relock17 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows; ~/LENSIQ-field/evals/ux-s15-site-1214/relock17/): H9 pins only: the seven cat-* pages re-pinned to their new bytes:
//   the pages' lensiq-config.js?v=38 -> ?v=39 (and compat.html compat-ui.js?v=5 -> ?v=6), lensiq-config.js fortune-deep.js?v=5 -> ?v=6; each changed
//   file differs from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock18 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH deep rows for astro /
//   iching / compat / compatn under ?beta=1; ~/LENSIQ-field/evals/ux-s15-site-1214/relock18/): H9 pins only: 7 files (cat-education.html /
//   cat-fortune.html / cat-health.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=39 -> ?v=40, lensiq-config.js
//   fortune-deep.js?v=6 -> ?v=7; each changed file differs from main only in those ?v pins (checked); normal visitors get the same scripts as on
//   main. No assertion changed, no pin removed.
// RE-LOCK relock19 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: dream EN / ZH deep rows under ?beta=1 +
//   fix9; ~/LENSIQ-field/evals/ux-s15-site-1214/relock19/): H9 pins only: 7 files (cat-education.html / cat-fortune.html / cat-health.html ...)
//   re-pinned to their new bytes: the pages' lensiq-config.js?v=40 -> ?v=41, lensiq-config.js fortune-deep.js?v=7 -> ?v=8; each changed file differs
//   from main only in those ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock20 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/ux-s15-site-1214/relock20/): H9 pins only: 7 files (cat-education.html / cat-fortune.html / cat-health.html / cat-hr.html
//   ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=41 -> ?v=42, lensiq-config.js fortune-deep.js?v=8 -> ?v=9 and fengshui.html
//   added to its ?beta=1 fortune-deep page list (a beta-only line; normal visitors get the same scripts as on main); every changed page / tool
//   differs from main only in those ?v pins (checked). No assertion changed, no pin removed.
// RE-LOCK relock21 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/ux-s15-site-1214/relock21/): H9 pins only: 7 files
//   (cat-education.html / cat-fortune.html / cat-health.html / cat-hr.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=42 ->
//   ?v=43, lensiq-config.js fortune-deep.js?v=9 -> ?v=10; each changed page / tool / script differs from main only in those ?v pins (checked); normal
//   visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock22 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/ux-s15-site-1214/relock22/): S57 pins
//   only: 7 files (cat-education.html / cat-fortune.html / cat-health.html / cat-hr.html ...) re-pinned to their new bytes: the pages'
//   lensiq-config.js?v=43 -> ?v=44, lensiq-config.js fortune-deep.js?v=10 -> ?v=11; each changed page / tool / script differs from main only in those
//   ?v pins (checked); normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock23 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/ux-s15-site-1214/relock23/): S59 pins only: 7
//   files (cat-education.html / cat-fortune.html / cat-health.html / cat-hr.html ...) re-pinned to their new bytes: the pages' lensiq-config.js?v=44
//   -> ?v=45, lensiq-config.js fortune-deep.js?v=11 -> ?v=12; each changed page / tool / script differs from main only in those ?v pins (checked);
//   normal visitors get the same scripts as on main. No assertion changed, no pin removed.
// RE-LOCK relock91 (2026-12-29, lane SEO integ-seo-1229b on integ-seo-1229 e71e3184, OWNER-APPROVED Tum 29 Dec, PARKED 236): value-only re-pin, no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/ux-s15-site-1214/relock91/REASON.txt
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const { spawnSync, execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const shaB = b => crypto.createHash("sha256").update(b).digest("hex");
const sha = f => shaB(fs.readFileSync(path.join(ROOT, f)));
const MAN = () => JSON.parse(read("art/ux/manifest.json"));
const B = () => import(pathToFileURL(path.join(ROOT, "tools", "build-site.mjs")).href);
const tracked = () => execFileSync("git", ["ls-files", "-z", "--cached"], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 }).split("\0").filter(Boolean)
  .filter(f => { try { return fs.statSync(path.join(ROOT, f)).isFile(); } catch { return false; } });

/** tools/build-site.mjs ALLOW at origin/main cf462fc3 (frozen copy: CI has no main ref) */
const MAIN_ALLOW = [/^[^/]+\.html$/, /^[^/]+\.(js|css)$/, /^i18n\/[^/]+\.js$/, /^vendor\//, /^art\/fortune\/[^/]+\.svg$/, /^\.nojekyll$/,
  /^(404\.html|sitemap\.xml|robots\.txt)$/, /^share\/og-[a-z]+\.png$/, /^LICENSE$/, /^LICENSES\/[^/]+$/, /^dev-updates\/[\w-]+\.(html|js|css|json)$/];
const MAIN_DEV = f => /^dev-updates\//.test(f);
// relock24 (owner-approved 2026-12-24, entry 204 O9): build-site also publishes pay/index.html, on the public site AND in the customer
// bundle (not dev-only); that one file is the only change to these lists, every other assertion unchanged
const O9 = "pay/index.html";
// relock11 (owner entry 170 item 3): + the deep reading library files (index + one file per system / lang / area; never the manifest)
// relock12 (S42h, owner entry 176, parked 151): the deep/ system segment as the approved build-site pattern ([a-z][a-z0-9]*: lek7)
const NEW_DIRS = /^(fakjai\/[\w-]+\.(html|js|css)|art\/(ux|brand)\/[\w-]+\.(avif|webp|png|jpg)|deep\/(index|[a-z][a-z0-9]*\/(th|en|zh)\/[a-z]+)\.json)$/;
const CATS = { "cat-education.html": ["education", "G05"], "cat-fortune.html": ["fortune", "G06"], "cat-health.html": ["health", "G07"],
  "cat-hr.html": ["hr", "G08"], "cat-marketing.html": ["marketing", "G09"], "cat-security.html": ["security", "G10"], "cat-studio.html": ["studio", "G11"] };
const MAIN_MODULES = ["lensiq-ux-brand.js?v=1", "lensiq-ux-result.js?v=1", "lensiq-ux-ritual.js?v=1", "lensiq-ux-today.js?v=1",
  "lensiq-ux-biz.js?v=1", "lensiq-ux-art.js?v=1", "lensiq-ux-deck.js?v=1"];

test("H1 the public test site gains exactly fakjai/ and the art/ux + art/brand images, all dev-only", async () => {
  const b = await B(), files = tracked();
  const now = files.filter(f => b.ALLOW.some(re => re.test(f))), was = new Set(files.filter(f => MAIN_ALLOW.some(re => re.test(f))));
  const added = now.filter(f => !was.has(f)), dropped = [...was].filter(f => !now.includes(f));
  assert.deepEqual(dropped, [], "dropped from the site");
  assert.ok(added.length > 0, "nothing added");
  assert.equal(added.filter(f => f === O9).length, 1, "relock24: pay/index.html is published");
  assert.equal(b.isDevOnly(O9), false, "relock24: pay/index.html is not dev-only (customer bundle too)");
  assert.equal(b.forbiddenReason(O9), null);
  added.splice(added.indexOf(O9), 1);
  for (const f of added) assert.match(f, NEW_DIRS, "added outside the approved folders: " + f);
  const want = files.filter(f => NEW_DIRS.test(f));
  assert.deepEqual(added.sort(), want.sort(), "every fakjai / art file of those kinds is published");
  assert.ok(want.some(f => f === "fakjai/fakjai.html") && want.some(f => /^art\/brand\/mor-hoo-192\.png$/.test(f)) && want.some(f => /^art\/ux\/lensiq-cat-g05-540\.avif$/.test(f)));
  assert.ok(!now.includes("art/ux/manifest.json"), "the encoder manifest is not published");
  assert.ok(!now.includes("deep/manifest.json") && now.includes("deep/index.json"), "relock11: the deep index is published, its import manifest is not");
  for (const f of added) assert.equal(b.isDevOnly(f), true, "not dev-only: " + f);
  for (const f of [...was]) assert.equal(b.isDevOnly(f), MAIN_DEV(f), "dev-only status changed: " + f);
  for (const f of added) assert.equal(b.forbiddenReason(f), null, f);
});

test("H2 the customer file list is exactly what main's rules give", async () => {
  const b = await B(), files = tracked();
  const cust = b.customerFiles(files.filter(f => b.ALLOW.some(re => re.test(f)))).sort();
  // relock72 (owner approval 2026-12-25, inbox 214 b): the customer list = main's rules + the published art/ux/ and art/brand/ files (CUSTOMER_ART)
  const artCust = files.filter(f => /^art\/(ux|brand)\//.test(f) && b.ALLOW.some(re => re.test(f)));
  const mainCust = files.filter(f => MAIN_ALLOW.some(re => re.test(f)) && !MAIN_DEV(f)).concat([O9], artCust).sort(); // relock24: + pay/index.html
  assert.deepEqual(cust, mainCust);
  assert.ok(artCust.length > 0 && artCust.every(f => cust.includes(f)), "art/ux + art/brand image files ride in the customer bundle");
  assert.deepEqual(cust.filter(f => /^(fakjai|dev-updates|deep)\//.test(f)), []);
  assert.deepEqual(cust.filter(f => /^(art\/ux|art\/brand)\//.test(f)).sort(), artCust.slice().sort());
});

test("H3 a real customer build: same files, byte copies (config lock / dev-hook strip only); nav.js pinned", async () => {
  const b = await B();
  assert.equal(sha("nav.js"), "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e", "nav.js untouched (K3P pin)");
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "lq-s15-cust-"));
  try {
    const out = path.join(d, "site");
    const r = spawnSync(process.execPath, [path.join(ROOT, "tools", "build-site.mjs"), "--customer", "--out", out], { cwd: ROOT, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const files = tracked(), want = files.filter(f => MAIN_ALLOW.some(re => re.test(f)) && !MAIN_DEV(f)).concat([O9],
      files.filter(f => /^art\/(ux|brand)\//.test(f) && b.ALLOW.some(re => re.test(f)))).sort(); // relock24: + pay/index.html; relock72: + art/ux + art/brand files
    assert.deepEqual(b.listTree(out), want, "exactly main's customer files + the art/ux and art/brand files");
    for (const f of want) {
      const got = fs.readFileSync(path.join(out, f));
      if (f === "lensiq-config.js") assert.equal(shaB(got), shaB(b.lockCustomerConfig(read(f))), f);
      else if (f === "nav.js") assert.equal(shaB(got), shaB(b.stripDevHook(read(f))), f);
      else assert.equal(shaB(got), sha(f), f + " is a byte copy");
    }
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test("H4 ?v of lensiq-ux-art.js bumped to 2 (the only MODULES change); switch OFF still names nothing", () => {
  const mods = /var MODULES = \[([^\]]*)\]/.exec(read("lensiq-ux.js"));
  assert.ok(mods, "MODULES list");
  const names = [...mods[1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
  assert.deepEqual(names, MAIN_MODULES.map(n => (n === "lensiq-ux-art.js?v=1" ? "lensiq-ux-art.js?v=5" : n)));
  assert.match(read("lensiq-config.js"), /"lensiq-ux\.js\?v=1"/);
  for (const f of fs.readdirSync(ROOT).filter(n => /\.html$/.test(n))) {
    const t = read(f);
    assert.doesNotMatch(t, /art\/ux\/|lensiq-ux-art|lensiq-cat-g\d/, f);
  }
});

/** run lensiq-ux-art.js in a fresh realm with a small fake DOM of a cat page */
function run({ on, page, ft = false, imgError = false } = {}) {
  const rec = { make: 0, add: 0, listen: 0, observers: 0, styles: [], watch: [] };
  const el = (tag, attrs = {}) => {
    const e = { tagName: tag.toUpperCase(), attrs: { ...attrs }, children: [], parentNode: null, listeners: {}, className: attrs.class || "",
      classList: {
        add(c) { if (!e.className.split(" ").includes(c)) e.className = (e.className + " " + c).trim(); },
        remove(c) { e.className = e.className.split(" ").filter(x => x !== c).join(" "); },
        contains(c) { return e.className.split(" ").includes(c); } },
      setAttribute(k, v) { if (k === "class") e.className = String(v); else e.attrs[k] = String(v); },
      getAttribute(k) { return k === "class" ? e.className : (k in e.attrs ? e.attrs[k] : null); },
      hasAttribute(k) { return k in e.attrs; },
      addEventListener(t, fn) { rec.listen++; (e.listeners[t] = e.listeners[t] || []).push(fn); },
      appendChild(c) { rec.add++; c.parentNode = e; e.children.push(c); return c; },
      insertBefore(c, ref) { rec.add++; c.parentNode = e; const i = ref ? e.children.indexOf(ref) : -1; if (i < 0) e.children.push(c); else e.children.splice(i, 0, c); return c; },
      removeChild(c) { e.children = e.children.filter(x => x !== c); c.parentNode = null; return c; },
      get firstChild() { return e.children[0] || null; },
      querySelector(s) { return query(e, s)[0] || null; }, querySelectorAll(s) { return query(e, s); },
      style: { getPropertyValue: () => "" } };
    return e;
  };
  const cls = (e, c) => String(e.className || "").split(" ").includes(c);
  /** the selectors the module uses on a cat page; anything else matches nothing */
  function query(scope, s) {
    const kids = scope.children || [];
    if (s === ":scope > section.pd-hero") return kids.filter(k => k.tagName === "SECTION" && cls(k, "pd-hero"));
    if (s === ":scope > .lqa-hero") return kids.filter(k => cls(k, "lqa-hero"));
    if (s === ":scope > .lqa-p4") return kids.filter(k => cls(k, "lqa-p4"));
    if (scope === docEl || scope === body) {
      if (s === "main.cat[data-cat]") return main ? [main] : [];
      if (s === "main.cat[data-cat] > section.pd-hero") return main ? kids0(main).filter(k => k.tagName === "SECTION" && cls(k, "pd-hero")) : [];
      if (s === "h1") return [h1];
    }
    return [];
  }
  const kids0 = e => e.children;
  const html = el("html", { class: ft ? "lq-ft lq-ft-menu" : "" });
  const docEl = html, head = el("head"), body = el("body");
  const [cat] = CATS[page];
  const main = el("main", { class: "pd cat", "data-cat": cat });
  const hero = el("section", { class: "pd-hero" }), eyebrow = el("span", { class: "eyebrow" }), h1 = el("h1");
  hero.children.push(eyebrow, h1); eyebrow.parentNode = hero; h1.parentNode = hero;
  main.children.push(hero); body.children.push(main);
  rec.add = 0; rec.listen = 0;
  const doc = { readyState: "complete", documentElement: html, head, body,
    createElement(t) { rec.make++; return el(t); }, createTextNode(t) { return { text: String(t) }; },
    addEventListener() { rec.listen++; }, querySelector: s => query(docEl, s)[0] || null, querySelectorAll: s => query(docEl, s),
    getElementById: id => head.children.find(c => c.attrs.id === id || c.id === id) || null };
  const origAppend = head.appendChild;
  head.appendChild = c => { if (c.children) rec.styles.push(c.children.map(x => x.text).join("")); return origAppend(c); };
  const win = { addEventListener() { rec.listen++; } };
  if (on !== undefined) win.LQUX = { on: () => on };
  const ctx = { window: win, document: doc, console, setTimeout: fn => { fn(); return 0; }, clearTimeout() {}, Promise,
    location: { pathname: "/" + page, search: "", hostname: "localhost" },
    localStorage: { getItem: () => null, setItem() { throw new Error("no storage write"); }, removeItem() {} } };
  ctx.MutationObserver = function (fn) { rec.observers++; rec.watch.push(fn); this.observe = () => {}; this.disconnect = () => {}; };
  Object.assign(win, { document: doc, location: ctx.location, localStorage: ctx.localStorage, MutationObserver: ctx.MutationObserver });
  vm.createContext(ctx);
  vm.runInContext(read("lensiq-ux-art.js"), ctx);
  return { win, rec, hero, h1, eyebrow, A: win.LQArt };
}

test("H5 G05-G11 wired; CAT maps every cat page; heroPic = manifest files, whole 16:9 image", () => {
  const { A } = run({ on: false, page: "cat-education.html" }), m = MAN();
  assert.equal(typeof A.heroPic, "function", "LQArt.heroPic");
  for (const [page, [cat, code]] of Object.entries(CATS)) {
    assert.match(read(page), new RegExp('<main\\b[^>]*\\bclass="[^"]*\\bcat\\b[^"]*"[^>]*\\bdata-cat="' + cat + '"'), page + " data-cat");
    assert.equal(A.CAT[cat], code, "CAT." + cat);
    assert.deepEqual(JSON.parse(JSON.stringify(A.WIRED[code] || null)), ["lensiq-cat-" + code.toLowerCase(), [540, 1080], "jpg"], code + " wired");
    const p = A.heroPic(cat), e = m.codes[code], files = new Set(e.files.map(f => f.path));
    assert.ok(p && p.code === code, cat);
    for (const f of ["avif", "webp"]) {
      const parts = p[f].split(",").map(x => x.trim().split(" "));
      assert.deepEqual(parts.map(x => x[1]), ["540w", "1080w"], code + " " + f);
      for (const [u] of parts) assert.ok(files.has(u), "manifest file " + u);
    }
    assert.equal(p.src, "art/ux/lensiq-cat-" + code.toLowerCase() + "-540.jpg");
    assert.ok(files.has(p.src));
    const px = e.files.find(f => f.size === 540).px;
    assert.deepEqual([p.w, p.h], Array.from(A.HERO));
    assert.ok(Math.abs(px[0] / px[1] - p.w / p.h) / (px[0] / px[1]) <= 0.01, code + " box aspect vs encoded " + px);
    const av = s => e.files.find(f => f.size === s && f.fmt === "avif").bytes;
    assert.ok(av(1080) <= 40000 && av(540) <= 20000, code + " hero AVIF bytes " + av(540) + " / " + av(1080));
  }
  assert.equal(Object.keys(A.CAT).length, 7);
  assert.equal(A.heroPic("nope"), null);
  assert.equal(A.heroPic(""), null);
});

test("H6 switch ON: one decorative lazy hero first in the page hero; idempotent; hidden in crisis / calm / print; error removes it", () => {
  for (const [page, ft] of [["cat-education.html", false], ["cat-security.html", false], ["cat-fortune.html", true]]) {
    const r = run({ on: true, page, ft }), code = CATS[page][1];
    const first = r.hero.children[0];
    assert.ok(first && first.tagName === "PICTURE", page + ": first child is the picture");
    assert.equal(r.hero.children.filter(c => String(c.className).includes("lqa-hero")).length, 1, page + " one hero");
    assert.ok(/(^| )lqa-pic( |$)/.test(first.className) && /(^| )lqa-hero( |$)/.test(first.className), first.className);
    assert.equal(first.getAttribute("aria-hidden"), "true");
    assert.equal(first.getAttribute("data-lqa"), code);
    assert.equal(r.hero.children[1], r.eyebrow, page + ": the eyebrow and heading stay after it");
    const srcs = first.children.filter(c => c.tagName === "SOURCE"), img = first.children.find(c => c.tagName === "IMG");
    assert.deepEqual(srcs.map(s => s.getAttribute("type")), ["image/avif", "image/webp"]);
    assert.ok(img, "img");
    assert.equal(img.getAttribute("alt"), ""); assert.equal(img.getAttribute("loading"), "lazy"); assert.equal(img.getAttribute("decoding"), "async");
    assert.equal(img.getAttribute("width"), "540"); assert.equal(img.getAttribute("height"), "304");
    assert.match(img.getAttribute("src"), /^art\/ux\/lensiq-cat-g\d\d-540\.jpg$/);
    const css = r.rec.styles.join("\n");
    assert.match(css, /html\[data-lq-crisis\] \.lqa-pic,html\[data-lq-calm\] \.lqa-pic\{display:none!important\}/, page + " crisis / calm");
    assert.match(css, /@media print\{\.lqa-pic\{display:none!important\}\}/, page + " print");
    const rule = /\.lqa-hero\{[^}]*\}/.exec(css);
    assert.ok(rule, page + " hero rule");
    assert.match(rule[0], /aspect-ratio:540\/304/); assert.doesNotMatch(rule[0], /cover|object-position|clip|transform/);
    assert.match(css, /\.lqa-pic img\{[^}]*object-fit:contain/, "whole picture");
    // a re-scan (the module's own observer firing on a page change) adds nothing
    const rescan = () => r.rec.watch.forEach(fn => fn([{ type: "childList", target: r.h1, addedNodes: [{ nodeType: 1, parentElement: null }] }]));
    assert.ok(r.rec.watch.length >= 1, page + " observer");
    const before = r.hero.children.length;
    rescan();
    assert.equal(r.hero.children.length, before, page + " idempotent");
    // image error: gone, marked, never asked for again
    assert.ok((img.listeners.error || []).length >= 1, "error handler");
    img.listeners.error.forEach(fn => fn());
    assert.equal(r.hero.children.filter(c => String(c.className).includes("lqa-hero")).length, 0, page + " removed on error");
    assert.equal(r.hero.getAttribute("data-lqa-x"), code);
    rescan();
    assert.equal(r.hero.children.filter(c => String(c.className).includes("lqa-hero")).length, 0, page + " not asked for again");
  }
});

test("H7 switch OFF (false or missing): nothing on the cat pages", () => {
  for (const on of [false, undefined]) for (const [page, ft] of [["cat-education.html", false], ["cat-fortune.html", true]]) {
    const r = run({ on, page, ft });
    assert.equal(r.rec.make + r.rec.add + r.rec.listen + r.rec.observers, 0, page + " on=" + on + " " + JSON.stringify(r.rec));
    assert.equal(r.hero.children.length, 2);
  }
});

test("H8 tools/ux-pages-codes.mjs: G05-G11 on their cat-*.html rows, none unplaced", async () => {
  const P = await import(pathToFileURL(path.join(ROOT, "tools", "ux-pages-codes.mjs")).href);
  const r = P.pagesCodes(ROOT);
  for (const [page, [, code]] of Object.entries(CATS)) {
    const row = r.rows.find(x => x.page === page);
    assert.ok(row && row.codes.includes(code), page + " lists " + code);
  }
  assert.deepEqual(r.unplaced.filter(c => /^G/.test(c)), []);
});

test("H9 no new page hook: cat pages, fakjai.html, nav.js keep their main bytes", () => {
  const PIN = {
    "cat-education.html": "593857c1d16ba67529286995dd3610f5c3b2f7158c1d06c0f495b840349a4dfc",
    "cat-fortune.html": "0b1756c569f28e5d7c729eb620a4a542584e2f73f44d992d5353712588c9d9fb",
    "cat-health.html": "9864d1e41a33c6db3fb270126b15b0a05a8a3eb3e4b058f0e2889ab95ac80588",
    "cat-hr.html": "4c16828c44949b95140bde1fe61d1d8604dff99f9cb0fabb305a950c01085d92",
    "cat-marketing.html": "cf453cec612f101bf2466e90027428d5206688cd748dfd1df81fd8112364bb32",
    "cat-security.html": "4c3567b9d622e41a93532dfb6a447680dbf367540a9cc1a1c2075bba1be1149d",
    "cat-studio.html": "71c0ad7a4131c30f4d6e563d844f5a9a4eb59fec4ccc9c1a2270c15ef7a868c4",
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e"
  };
  for (const [f, h] of Object.entries(PIN)) assert.equal(sha(f), h, f);
  assert.equal(sha("fakjai/fakjai.html"), shaB(execFileSync("git", ["show", "HEAD:fakjai/fakjai.html"], { cwd: ROOT })), "fakjai.html as committed");
  assert.match(read("fakjai/fakjai.html"), /<meta name="robots" content="noindex, nofollow">/);
});
