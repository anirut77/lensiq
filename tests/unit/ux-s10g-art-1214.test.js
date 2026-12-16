// tests/unit/ux-s10g-art-1214.test.js — UX round slot S10g (owner entries 128-129, 2026-12-14): image sets 1-4 are FINAL
// (279 files). What changed since S10f: AP19 landed (neuro page app icon), AP31 (tables) and BD8 (Pa Lelai, seated) were redone.
// Every other code that failed before (cards T03 T08 T09 T20 T21 TP01 TP10 TP14 TS05; B01 V06 K05; AP06 FS1 EB2 EB3 EB6 DY2
// DY6 DY8) still has the SAME original (pinned below) and still fails its aspect / by-eye rule, so it stays unwired and the page
// keeps today's art. Owner asked (entry 129) for a board table "which pages use which codes": tools/ux-pages-codes.mjs builds it
// from the real wiring (lensiq-ux-art.js tables + the page hooks in the HTML + the S2 / S3 page tables), never by hand.
// Written and locked BEFORE the code (~/LENSIQ-field/evals/ux-s10g-art-1214/). Unit tests only (no new e2e file: Chrome shards
// are near their 50-min ceiling). Fails on origin/main f1a6ebfa (G1 G2 G4 G5).
//   G1 AP19 encoded from the landed original (pinned sha256) and wired: WIRED, pic4, the neuro page title code
//   G2 AP31 / BD8 encoded from the REDONE originals (pinned sha256), the old encodings gone; still wired, BD stays BD8 = Wed night
//   G3 the codes that still fail keep failing: a code whose original is the pinned failing one is never in the manifest, WIRED or
//      DECK; EB4 has no placement; the own deck is still the 69 passing cards (N/78 = 69 unless a card original changes)
//   G4 modest growth: manifest bytes <= main + 60 000; the redone codes within the S10f per-class caps
//   G5 tools/ux-pages-codes.mjs: rows per page from the real wiring (system page titles, cat-*.html cards, faceread, horoscope,
//      siamsi, tarot deck, ritual / result frame pages, hub preview); every listed code is wired or in the deck; every wired code
//      appears on a page except the ones with no placement (R01-R12, P13, P14, S01); deterministic Thai markdown
// RELOCK 1 (2026-12-14, found on the first run against the code; ~/LENSIQ-field/evals/ux-s10g-art-1214/relock1/): test fault
// only — NO_PLACE missed S01, the science icon of fortune.html itself: it is wired on main, but no a.ft-card / a.pd-card and no
// hub sheet link points at fortune.html (the hub does not link to itself), so the real wiring puts it on no page (the S10
// status report line "S01 -> hub card" was never true). Nothing else changed; no assertion removed or loosened elsewhere.
// RELOCK 2 (2026-12-14, slot S17, owner entries 130 + 134; ~/LENSIQ-field/evals/ux-s10g-art-1214/relock2/): a NEW asset family,
// the mascot animations (class AN, codes AN02-AN05, one animated WebP each), gets its own cap in its own lock
// (tests/unit/ux-s17-anim-1214.test.js A2: <= 28 000 bytes per file, AN total <= 100 000). G4 keeps its 60 000-byte cap on
// every code that is NOT an animation (same MAIN_BYTES, same bound); only the AN codes are left to the S17 cap. Nothing else changed.
// RE-LOCK relock3 (2026-12-15, slot S34 ux-s34-1215 on main 37feeb2a; OWNER-APPROVED 2026-12-15, owner inbox entry 155: "APPROVED
// new size cap for this image set: total <= 800 KB, each tarot card <= 175 KB; remove these codes from G4/E6 via the same relock
// procedure as S17 G4 relock2"; ~/LENSIQ-field/evals/ux-s10g-art-1214/relock3/): a re-scope of G4 like relock2. G4 caps the
// manifest at main f1a6ebfa + 60 000 bytes (headroom on 37feeb2a: 53 507); the 11 redone codes swapped in by S34 (cards T03 T09
// T21, B01, AP06 FS1 EB2 EB3 EB6 DY2 DY6; 794 015 bytes, every file inside the old per-class caps) cannot fit it. G4 now sums
// every code EXCEPT the AN codes and these 11, with the SAME MAIN_BYTES and the SAME +60 000; the 11 carry the owner's cap in
// their own lock (ux-s34-1215 S6: <= 800 000 together, each card <= 175 000). G3 already let a new original pass; its deck count
// 69 + changed = 72 holds. No other assertion changed.
// RE-LOCK relock5 (2026-12-16, slot S34c ux-s34c-1216 on main 9259cdde; OWNER-APPROVED 2026-12-16, owner inbox entry 157 (parked
// 124 APPROVED): swap in the 7 remaining set-5 codes T08 T20 TP01 TP10 TP14 TS05 DY8 behind the OFF switch at normal quality under a
// SECOND size cap of about 1.04 MB for these 7, by the same procedure as entry 155 / relock3; ~/LENSIQ-field/evals/ux-s10g-art-1214/
// relock5/; relock4 is the unshipped 18-code scope of branch ux-s34-1215): a re-scope of G4 like relock3. The 7 (1 023 811 bytes)
// cannot fit G4's +60 000; G4 now sums every code EXCEPT the AN codes, the S34 11 and these 7, with the SAME MAIN_BYTES and the SAME
// +60 000; the 7 carry the owner's second cap in their own lock (ux-s34c-1216 C6: <= 1 025 000 together, each card <= 175 000).
// No other assertion changed.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const MAN = () => JSON.parse(read("art/ux/manifest.json"));
function art() {
  const win = { addEventListener() {} };
  const ctx = { window: win, console, setTimeout, clearTimeout, location: { pathname: "/x.html", search: "", hostname: "localhost" } };
  win.location = ctx.location;
  vm.createContext(ctx);
  vm.runInContext(read("lensiq-ux-art.js"), ctx);
  return win.LQArt;
}
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// originals of 2026-12-14 (owner entry 129: final)
const NEW = {
  AP19: "aebdf952c0377937285def7cea09236a118ea50e48dd03bb353caf183ff61727",
  AP31: "a37a146c69d37ed1d1d36c9beffbf161c3b5473d954252bc8a8341d52ac42146",
  BD8: "a817bdf5d352df43914db92b66f22640b392295a0afd1aa2c033ab4533ea75bd",
};
const OLD = { AP31: "5c625685e975765f5825f955e2c21ec733768f0470f17455b714eb5b72d559ab", BD8: "eaab6b1bcd1d8223d26c87b71da9181951bcb76b3a22945371b4924e4f2e0476" };
// still failing on 2026-12-14 (same originals as the S10f board): aspect off, or by eye
const FAILING = {
  AP06: "67ea7da1d8b7172b43d854b2d4347c31246568542e39cbb280c638d151fc50ab",
  FS1: "9ad7d5de131b489de94e626d9d3aad05949ea7378bb659d2381dc8249d20a847",
  EB2: "36c36aebfe52f485dbe87fc88e244069328515de04ace9af8a906127be86328d",
  EB3: "aa761ea7a098efb99e3e59311fc72fba21d06a8d248c1fb8899dbb4427194d4d",
  EB6: "956bdea7e40f7e94e3fde0312662251b2ef6962d44d509bb98ba077fcf19add3",
  DY2: "bd0eaba74fa08378d03ccb1ac3e928360cf12583223076c4fe52eae28bf53fc6",
  DY6: "7bd8d09272f0e82d09ac7a304a4d23cb6e7e37546787d9fdade009ab18272a0d",
  DY8: "4175bf0964352740ef79f3ec014f254771b8b375bbb344e4c29a65aed1d7bcc0",
  B01: "98f3db724861c684821460e1a6be2e509973ffb3ddc81815ad0299e47a60e769",
  V06: "6e23807836a9f0963fc12f202ea59de7b73c178c8e6bf2f777655dc44b4c27bf",
  K05: "17768c0525cdc6ac4c1c34a512b68d165bf116f2d9333ef9f0f30a94e9c3ecbc",
};
const CARDS_FAILING = {
  T03: "7d9624b155dc53d05dcb00c217f29650bd3fa2ff458754512659566db8ad48f4",
  T08: "aab87b8faf97b9833d46d2261edf2a37b07abdf309059611da0e7d5b695a4404",
  T09: "3a030cb69db9e7ab85f92d36ac169b79878b978efaf6fba3092dd27b4b935b0d",
  T20: "cfa4ae2a9fefefb8702a8174ab90fdbef98218f861550ca2fa301ea78f8dd9e4",
  T21: "eed9a6e2a5c8368d75b3d36054a1b601e47b415c21fe1f2babf944bc6fe4ebe8",
  TP01: "44a7e22d130cba676b13ddd004bbe267df6e8911ab7006c19d0915e88244bca7",
  TP10: "a79743c62609a6479d7be0037f9fc9b0a70497ae138a1abf2b84ab759fbf9006",
  TP14: "dda9f87c28491c98ae6dfb6050bd6a84b52f4b68fb01302186a03160a793eed0",
  TS05: "24851e3818b58f1938179e73cbbb0f2158a2730aa99d0dccf3819f0c1fc3e6d7",
};
const MAIN_BYTES = 18562400; // art/ux/manifest.json total on origin/main f1a6ebfa (218 codes)
// relock 3 (slot S34, owner entry 155): image set 5 codes swapped in; capped by ux-s34-1215 S6 (<= 800 000 together)
const S34 = ["T03", "T09", "T21", "B01", "AP06", "FS1", "EB2", "EB3", "EB6", "DY2", "DY6"];
// relock 5 (slot S34c, owner entry 157): the other 7 of image set 5; capped by ux-s34c-1216 C6 (<= 1 025 000 together)
const S34C = ["T08", "T20", "TP01", "TP10", "TP14", "TS05", "DY8"];
const NO_PLACE = ["R01", "R02", "R03", "R04", "R05", "R06", "R07", "R08", "R09", "R10", "R11", "R12", "P13", "P14", "S01"];

test("G1 AP19 (neuro) encoded from the landed original and wired", () => {
  const a = art(), m = MAN();
  assert.ok(m.codes.AP19, "AP19 in the manifest");
  assert.equal(m.codes.AP19.src.sha256, NEW.AP19, "AP19 original");
  assert.equal(m.codes.AP19.name, "lensiq-app-ap19");
  assert.ok(a.has("AP19"), "AP19 wired");
  assert.equal(a.appCode("neuro.html"), "AP19");
  const p = a.pic4("AP19", "app");
  assert.ok(p && /art\/ux\/lensiq-app-ap19-\d+\.jpg$/.test(p.src), "AP19 picture");
});

test("G2 AP31 / BD8 encoded from the redone originals; old encodings gone", () => {
  const a = art(), m = MAN();
  for (const c of ["AP31", "BD8"]) {
    assert.ok(m.codes[c], c + " in the manifest");
    assert.equal(m.codes[c].src.sha256, NEW[c], c + " redone original");
    assert.notEqual(m.codes[c].src.sha256, OLD[c], c + " not the old original");
    assert.ok(a.has(c), c + " wired");
    for (const f of m.codes[c].files) assert.ok(fs.existsSync(path.join(ROOT, f.path)), f.path);
  }
  assert.equal(Array.from(a.BUDDHA)[7], "BD8", "BD8 = Wednesday night (Pa Lelai)");
  assert.equal(a.appCode("tables.html"), "AP31");
});

test("G3 still failing codes stay unwired; EB4 no placement; deck 69/78", () => {
  const a = art(), m = MAN();
  for (const [c, sha] of Object.entries(FAILING)) {
    if (m.codes[c] && m.codes[c].src.sha256 !== sha) continue; // a new original may pass (not today)
    assert.equal(has(m.codes, c), false, c + " (failing original) not in the manifest");
    assert.equal(a.has(c), false, c + " not wired");
  }
  for (const [c, sha] of Object.entries(CARDS_FAILING)) {
    if (m.codes[c] && m.codes[c].src.sha256 !== sha) continue;
    assert.equal(has(a.DECK, c), false, c + " (failing card) not in the deck");
    assert.equal(has(m.codes, c), false, c + " not in the manifest");
  }
  assert.equal(a.has("EB4"), false, "EB4: no measured brow type, no placement");
  const changed = Object.entries(CARDS_FAILING).filter(([c, sha]) => m.codes[c] && m.codes[c].src.sha256 !== sha).length;
  assert.equal(Object.keys(a.DECK).length, 69 + changed, "own deck N/78");
});

test("G4 modest growth", () => {
  const m = MAN();
  // relock 2: the animations (class AN) are capped by ux-s17-anim-1214 A2; every other code keeps this cap
  // relock 3 (owner entry 155): the 11 codes slot S34 swapped in are capped by their own lock ux-s34-1215 S6; every other code keeps this
  // relock 5 (owner entry 157): the 7 codes slot S34c swapped in are capped by their own lock ux-s34c-1216 C6
  const total = Object.entries(m.codes).filter(([c]) => !/^AN\d\d$/.test(c) && !S34.includes(c) && !S34C.includes(c)).reduce((s, [, e]) => s + e.bytes, 0);
  assert.ok(total <= MAIN_BYTES + 60000, "manifest bytes without the animations " + total);
  const CAP = { AP: 8000, BD: 40000 };
  for (const c of ["AP19", "AP31", "BD8"]) for (const f of m.codes[c].files) assert.ok(f.bytes <= CAP[c.slice(0, 2)], f.path + " " + f.bytes);
});

test("G5 pages-using-codes table from the real wiring", async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, "tools", "ux-pages-codes.mjs")).href);
  assert.equal(typeof mod.pagesCodes, "function");
  assert.equal(typeof mod.renderTH, "function");
  const r = mod.pagesCodes(ROOT), a = art();
  assert.ok(Array.isArray(r.rows) && r.rows.length > 0, "rows");
  const by = Object.fromEntries(r.rows.map(x => [x.page, x]));
  for (const x of r.rows) {
    assert.match(x.page, /^[a-z0-9-]+\.html$/, "page " + x.page);
    assert.deepEqual(x.codes, [...new Set(x.codes)].sort(), x.page + " codes sorted, unique");
    assert.ok(fs.existsSync(path.join(ROOT, x.page)), x.page + " exists");
    for (const c of x.codes) assert.ok(a.has(c) || has(a.DECK, c), x.page + ": " + c + " is wired or in the deck");
    assert.ok(Array.isArray(x.places) && x.places.length > 0, x.page + " places");
    for (const p of x.places) assert.ok(typeof p.th === "string" && /[\u0E00-\u0E7F]/.test(p.th) && p.codes.length > 0, x.page + " place");
  }
  assert.ok(by["neuro.html"].codes.includes("AP19"), "neuro: AP19");
  assert.ok(by["tables.html"].codes.includes("AP31"), "tables: AP31");
  for (const c of Object.keys(a.WIRED).filter(k => /^(BD|DY)\d$/.test(k))) assert.ok(by["horoscope.html"].codes.includes(c), "horoscope: " + c);
  for (const c of Object.keys(a.WIRED).filter(k => /^(FS|EB)\d$|^LK\d\d$/.test(k))) assert.ok(by["faceread.html"].codes.includes(c), "faceread: " + c);
  for (const c of Object.keys(a.DECK).concat(["SM1", "SM2", "SM3", "SM4"])) assert.ok(by["tarot.html"].codes.includes(c), "tarot: " + c);
  assert.ok(by["zodiac.html"].codes.includes("Z01"), "zodiac: Z01");
  assert.equal(by["gate.html"].codes.join(), "AP14", "gate: its title icon only");
  for (const p of ["index.html", "privacy.html"]) assert.equal(has(by, p), false, p + " uses no code");
  const used = new Set(r.rows.flatMap(x => x.codes));
  const unplaced = Object.keys(a.WIRED).filter(c => !used.has(c)).sort();
  assert.deepEqual(unplaced, r.unplaced, "unplaced list");
  for (const c of unplaced) assert.ok(NO_PLACE.includes(c), c + " wired but on no page");
  const md = mod.renderTH(r);
  assert.equal(md, mod.renderTH(mod.pagesCodes(ROOT)), "deterministic");
  assert.match(md, /^# /);
  assert.match(md, /\| หน้า \|/);
  assert.match(md, /neuro\.html[^\n]*AP19/);
  assert.doesNotMatch(md, /\d{4}-\d\d-\d\dT\d\d:/, "no timestamp");
});
