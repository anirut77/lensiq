// tests/unit/ux-s34-1215.test.js — UX slot S34 (owner entries 151-152, 154-155, 2026-12-15): image set 5, the redone codes of
// ux/images-in/. Each original was measured (size, ratio of its ordered WxH, tools/ux-image-status.py pixel checks, flat bands at
// the edges) and looked at by eye by the builder. Owner entry 155 APPROVED a size cap for this set (total <= 800 KB, each tarot card
// <= 175 KB, carried here in S6) and the removal of these codes from ux-s10g G4 / ux-s10e E6 (labelled relocks, same procedure as
// S17 G4 relock2). Swapped in (tools/ux-images.py with the S10e card normalization and the S10f set-4 classes, wired by
// tools/ux-image-status.py --encode --wire, behind the SAME OFF UX switch):
//   cards T03 T09 T21 (3:5, full bleed: own deck 69 -> 72 / 78), B01 (ritual background: the owl small at the bottom, the middle
//   empty), AP06 (plain page + arrow, no logo; converter.html), FS1 (4:5), EB2 EB3 EB6 (4:3), DY2 DY6 (4:5, cropped by the CTO)
// NOT swapped:
//   T20 — LETTERBOX by measure and by eye: the file in images-in is the same original as at 09:48 (sha pinned) and still has a
//     smeared purple band of 71 px at the bottom (flat rows) and a streaked band at the top; the card rule forbids bars
//   DY8 — the CTO-cropped file (entry 154) passes (full bleed, 1024x1280), but it would take the set to 875 921 bytes, over the
//     owner's 800 KB cap (the 11 above are 794 015); the cap is never raised: it waits for an owner decision (pinned, out)
//   T08 TP01 TP10 TP14 TS05 — letterbox originals pulled by the owner (entry 154), regenerating; a later swap (old sha pinned, out)
//   V06 K05 — pass, but no V / K page placement exists (entry 155: leave for a design round); never encoded here
// Written and locked BEFORE the code (~/LENSIQ-field/evals/ux-s34-1215/). Unit tests only (no new e2e file). Fails on
// origin/main 37feeb2a (S1-S7).
//   S1 the 11 swapped codes in art/ux/manifest.json: the pinned new original (sha256 + px), its ratio = the ordered WxH (within
//      3 %), approved, class / name; files on disk with the manifest bytes, web steps of the right shape (cards 144x240 / 288x480,
//      "norm": [750, 1250]; others: longest side = the step, the original's aspect kept)
//   S2 wiring: DECK holds T03 T09 T21 (72 = 69 + 3); WIRED holds B01 AP06 FS1 EB2 EB3 EB6 DY2 DY6; their slots: appCode
//      (converter.html) = AP06, FACE.wood = FS1, BROW willow / crescent / sword = EB2 / EB3 / EB6, DAY Monday / Friday = DY2 / DY6;
//      pic4() / src() give files of the manifest only
//   S3 pages (tools/ux-pages-codes.mjs, the real wiring): converter.html AP06; faceread.html FS1 EB2 EB3 EB6; horoscope.html DY2
//      DY6; tarot.html T03 T09 T21 + B01 (ritual background); lek7.html B01; no swapped code is left unplaced
//   S4 V06 / K05 stay unencoded; the pinned originals that are out (T20, DY8, the five pulled cards) are in neither the manifest,
//      WIRED nor DECK; the status tool's hold list (MANUAL) names exactly T20 (bands) and DY8 (size cap), no longer AP06 / B01 / V06
//   S5 ?v: lensiq-ux-art.js bytes change, so lensiq-ux.js MODULES names "lensiq-ux-art.js?v=4" (was ?v=3; owner entries 132-5 / 133:
//      the ?v pins of lensiq-ux-art.js may be relocked), every other entry unchanged; still no page names the art module
//   S6 the owner's cap (entry 155) and the per-file caps by class (cards AVIF 240 <= 11 500 / 480 <= 36 000, every card file <=
//      20 000 / 60 000; B <= 90 000 at 540, <= 250 000 at 1080; AP 8 000; FS 16 000; EB 12 000; DY 40 000); each card <= 175 000
//      bytes in all; the swapped codes together <= 800 000 bytes (measured 794 015)
//   S7 docs/UX-TEXT-DRAFTS-S7.md records slot S34: the 11 swapped, T20 / DY8 / the five pulled cards / V06 K05 and why
// RE-LOCK relock2 (2026-12-15, branch ux-s34b-1215 on main 37feeb2a; coordinator decision on owner entries 155-156, option (b): ship
// the 11 codes that fit the owner's 800 KB cap; ~/LENSIQ-field/evals/ux-s34-1215/relock2/; relock1 is the unshipped 18-code scope on
// ux-s34-1215): T08 TP01 TP10 TP14 TS05 came back band-free and T20 re-cropped (entry 156), so they now PASS the pixel checks and
// the status tool would wire them on its next run; with DY8 they need ~1 MB more than the cap (owner decision). S4 therefore wants
// the hold list (MANUAL) to name exactly these 7 (reason: the 800 KB cap) plus V06 / K05 (reason: no page placement), instead of
// T20 / DY8 only. Stricter, not looser: the swapped 11, every pin and every cap are unchanged.
// RE-LOCK relock3 (2026-12-16, branch ux-s34c-1216 on main 9259cdde; OWNER-APPROVED 2026-12-16, owner inbox entry 157 (parked 124
// APPROVED): swap in the 7 remaining set-5 codes T08 T20 TP01 TP10 TP14 TS05 DY8 behind the OFF switch at normal quality under a
// SECOND size cap of about 1.04 MB for these 7; V06 and K05 stay held; ~/LENSIQ-field/evals/ux-s34-1215/relock3/): the owner-approved
// re-scope of the relock2 hold list. The 7 are no longer held: their own lock ux-s34c-1216 pins their originals (the relock1 shas,
// re-measured band-free) and carries the second cap (C6: <= 1 025 000 together, each card <= 175 000). Changes: S4 wants the hold list
// (MANUAL) to be exactly V06 / K05 (reason: no page placement; the 800 KB reason lines are gone with the codes), and DY8 (OUT, the
// same original) to be that pinned file, wired, instead of absent; S2 counts the own deck
// 72 + 6 = 78 (T08 T20 TP01 TP10 TP14 TS05); S5 names lensiq-ux-art.js?v=5 (entry 132-5 / 133 ?v relock: the art module bytes change
// again). Unchanged: the 11 S34 codes, their pins, S6 (<= 800 000 for the 11, each card <= 175 000), S4's OUT rule (a later original
// passes in its own swap) and S7.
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

// originals of 2026-12-15 (ux/images-in/, owner entries 151-152): code -> [sha256, px, ordered WxH, class, name]
const SWAP = {
  T03: ["72cf1b9a8452b1ce3515fae875c646b1c04d8bcdf72421a10326db7354e042c4", [750, 1250], [750, 1250], "T", "fakduang-tarot-t03"],
  T09: ["cd0fd6a14fca65a61ae3c930da058a03a01b23a059614263fbe2aa56180f3d55", [750, 1250], [750, 1250], "T", "fakduang-tarot-t09"],
  T21: ["f51d069998d793c28da8e4dd275434cd1cbaeaba737de03e3dad96ca2ebd9960", [750, 1250], [750, 1250], "T", "fakduang-tarot-t21"],
  B01: ["b838caef0d3b7b15296d6cbf6735c85bf9e0ddc420f1945259a74adfa2664e23", [1080, 1920], [1080, 1920], "B", "fakduang-bg-b01"],
  AP06: ["8f8726e1ada6b38982e8753797fdc6233e1a430b2f95fca8f40a594b0585556e", [1024, 1024], [1024, 1024], "AP", "lensiq-app-ap06"],
  FS1: ["94e85735de9e3100f84e43416dac593a6f0bf947f29f9e9adc59b35d507c1df8", [1024, 1280], [1024, 1280], "FS", "fakduang-face-fs1"],
  EB2: ["5f7af9605cb3d8d1258c08f4f7eac0afc985d197da74dbc4b1e238ce1ae6c273", [1024, 768], [1024, 768], "EB", "fakduang-brow-eb2"],
  EB3: ["90f8623237f0144cf58db5a6e2ce91b3af9ca7e0865cae58c717c63822dcce88", [1024, 768], [1024, 768], "EB", "fakduang-brow-eb3"],
  EB6: ["0b42279273cd9de6203edcb9182af102c426d06e462aec0b9e660277a426c992", [1024, 768], [1024, 768], "EB", "fakduang-brow-eb6"],
  DY2: ["0054f6671bf1cd17c950a784171dc1a8204bd95e9732c92709b56c8699c89b3b", [1024, 1280], [1024, 1280], "DY", "fakduang-deity-dy2"],
  DY6: ["c3dc946a63662415df258051a2507c1ea7a766a3ec47453e6f85c8425329acd6", [1024, 1280], [1024, 1280], "DY", "fakduang-deity-dy6"],
};
// pass, no placement for the class (never encoded here)
const READY = {
  V06: "4cc1f63284092f55c576273f771cf02ff0c12c62937200ede574c2de7949c2e6",
  K05: "da364a2bb9fe6e7a687c60edb1e1923fc8070f31f89582a6413b19782ee2aa11",
};
// out of this swap, original pinned: letterbox bands (T20; the five pulled by the owner, entry 154) or over the cap (DY8)
const OUT = {
  T20: "230fdba97e0b6f7fc5fffa7bce745a9d1a76f1fb2ff14e9cfd84395dc02db4cf",
  DY8: "abce22910153f0c0ae21a41894ed15ead8b4cc4e9c5557ff3beaf1efd4c7ef34",
  T08: "1e7030694cf949554b4a58ed9225bdf2ac2274d36ec8a6857e076de06dabfe71",
  TP01: "cb958df4a73834fc137363fcc155337d9bd0d46f463df436535931ba1f4f503f",
  TP10: "42e973011a253fcad1789f3dd4e058ad863c1219d64e0ca297cbdd61abcf331c",
  TP14: "7e1cd0934fd14125aa0475ad6b2bb7eb44160b2d8bd65dcbd3c08d5f22550623",
  TS05: "c9d92f0f906a43ba9f5688decbb9fcf37cab428e46f1254cbde56d20a61c411c",
};
const STEPS = { T: [240, 480], B: [540, 1080], AP: [64, 128], FS: [160, 320], EB: [128, 256], DY: [160, 320] };
const CARDS = ["T03", "T09", "T21"];

test("S1 the 11 swapped codes: pinned new originals, ratio rule, files of the right shape", () => {
  const m = MAN();
  for (const [c, [sha, px, want, klass, name]] of Object.entries(SWAP)) {
    const e = m.codes[c];
    assert.ok(e, c + " in the manifest");
    assert.equal(e.src.sha256, sha, c + " new original (2026-12-15)");
    assert.deepEqual(e.src.px, px, c + " original px");
    const ra = px[0] / px[1], rb = want[0] / want[1];
    assert.ok(Math.abs(ra - rb) / rb <= 0.03, c + " ratio " + ra.toFixed(3) + " vs ordered " + rb.toFixed(3));
    assert.equal(e.approved, true, c + " approved");
    assert.equal(e.class, klass, c + " class");
    assert.equal(e.name, name, c + " name");
    assert.equal(e.transparent, false, c + " opaque (ordered no)");
    assert.deepEqual([...new Set(e.files.map(f => f.size))].sort((x, y) => x - y), STEPS[klass], c + " steps");
    for (const f of e.files) {
      assert.match(f.path, new RegExp("^art/ux/" + name + "-" + f.size + "\\.(avif|webp|jpg)$"), f.path);
      assert.equal(fs.statSync(path.join(ROOT, f.path)).size, f.bytes, f.path + " bytes as in the manifest");
      if (klass === "T") {
        assert.deepEqual(f.px, f.size === 240 ? [144, 240] : [288, 480], f.path + " exact 3:5 box");
      } else {
        assert.equal(Math.max(...f.px), f.size, f.path + " longest side = step");
        assert.ok(Math.abs(f.px[0] / f.px[1] - ra) / ra <= 0.01, f.path + " aspect kept");
      }
    }
    if (klass === "T") assert.deepEqual(e.norm, [750, 1250], c + " normalized card");
    assert.equal(e.bytes, e.files.reduce((s, f) => s + f.bytes, 0), c + " bytes = sum of files");
  }
});

test("S2 wiring: deck 72 / 78 (relock3: 78 / 78); the set-4 slots and the ritual background", () => {
  const a = art(), m = MAN();
  for (const c of CARDS) assert.ok(has(a.DECK, c), c + " in the deck");
  assert.equal(Object.keys(a.DECK).length, 78, "own deck 69 + 3 + 6 (relock3: the 6 cards of ux-s34c-1216)");
  for (const c of ["B01", "AP06", "FS1", "EB2", "EB3", "EB6", "DY2", "DY6"]) {
    assert.ok(a.has(c), c + " wired");
    assert.equal(a.WIRED[c][0], SWAP[c][4], c + " WIRED name");
    assert.equal(a.WIRED[c][2], "jpg", c + " JPEG fallback");
  }
  assert.equal(a.appCode("converter.html"), "AP06");
  assert.equal(a.FACE.wood, "FS1");
  assert.equal(a.BROW.willow, "EB2");
  assert.equal(a.BROW.crescent, "EB3");
  assert.equal(a.BROW.sword, "EB6");
  assert.equal(Array.from(a.DAY)[1], "DY2", "Monday");
  assert.equal(Array.from(a.DAY)[5], "DY6", "Friday");
  const all = new Set(Object.values(m.codes).flatMap(e => e.files.map(f => f.path)));
  for (const [c, key] of [["AP06", "app"], ["FS1", "face"], ["EB2", "brow"], ["EB3", "brow"], ["EB6", "brow"], ["DY2", "deity"], ["DY6", "deity"]]) {
    const p = a.pic4(c, key);
    assert.ok(p && all.has(p.src), c + " picture from the manifest: " + (p && p.src));
    for (const s of p.avif.split(",").map(x => x.trim().split(" ")[0])) assert.ok(all.has(s), c + " avif " + s);
  }
  for (const f of ["avif", "webp", "jpg"]) assert.ok(all.has(a.src("B01", a.PLACE.bg[0], f)), "B01 " + f + " " + a.src("B01", a.PLACE.bg[0], f));
  for (const c of CARDS) {
    const d = a.DECK[c];
    assert.equal(d[0], SWAP[c][4], c + " deck name");
    assert.deepEqual(Array.from(d[1]), [240, 480], c + " deck steps");
    assert.deepEqual(Array.from(d[3]), [144, 288], c + " deck widths");
  }
});

test("S3 pages using the swapped codes (real wiring)", async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, "tools", "ux-pages-codes.mjs")).href);
  const r = mod.pagesCodes(ROOT);
  const by = Object.fromEntries(r.rows.map(x => [x.page, x.codes]));
  const want = { "converter.html": ["AP06"], "faceread.html": ["FS1", "EB2", "EB3", "EB6"], "horoscope.html": ["DY2", "DY6"],
    "tarot.html": ["T03", "T09", "T21", "B01"], "lek7.html": ["B01"] };
  for (const [p, codes] of Object.entries(want)) for (const c of codes) assert.ok(by[p] && by[p].includes(c), p + ": " + c);
  const tarot = r.rows.find(x => x.page === "tarot.html");
  assert.ok(tarot.places.some(p => p.codes.includes("B01") && /พื้นหลัง/.test(p.th)), "tarot: B01 named as the ritual background");
  for (const c of Object.keys(SWAP)) assert.equal(r.unplaced.includes(c), false, c + " placed");
  const md = mod.renderTH(r);
  assert.match(md, /converter\.html[^\n]*AP06/);
  assert.match(md, /lek7\.html[^\n]*B01/);
});

test("S4 V06 / K05 not encoded; the pinned originals that are out stay out; hold list", () => {
  const a = art(), m = MAN();
  for (const c of Object.keys(READY)) {
    assert.equal(has(m.codes, c), false, c + " not encoded (no " + c[0] + " placement)");
    assert.equal(a.has(c), false, c + " not wired");
  }
  for (const [c, sha] of Object.entries(OUT)) {
    // relock3 (owner entry 157): DY8 is the SAME original, swapped in by ux-s34c-1216 under the owner's second cap: it must be
    // that pinned file, wired; every other OUT code keeps the rule below
    if (c === "DY8") { assert.equal(m.codes[c].src.sha256, sha, "DY8 = the pinned original (ux-s34c-1216)"); assert.ok(a.has(c), "DY8 wired"); continue; }
    if (m.codes[c] && m.codes[c].src.sha256 !== sha) continue; // a later original may pass (its own swap)
    assert.equal(has(m.codes, c), false, c + " (out of this swap) not in the manifest");
    assert.equal(a.has(c), false, c + " not wired");
    assert.equal(has(a.DECK, c), false, c + " not in the deck");
  }
  const py = read("tools/ux-image-status.py");
  const man = /\nMANUAL = \{([\s\S]*?)\n\}/.exec(py);
  assert.ok(man, "MANUAL table");
  const keys = [...man[1].matchAll(/^\s*"([A-Z]+\d+)":/gm)].map(x => x[1]).sort();
  // relock3 (owner entry 157): the 7 set-5 codes outside the 800 KB swap are swapped in by ux-s34c-1216; only V06 / K05 stay held
  const HELD = ["K05", "V06"];
  assert.deepEqual(keys, HELD, "held: V06 / K05 only (no page placement)");
  for (const c of ["V06", "K05"]) assert.match(man[1], new RegExp('"' + c + '":[^\\n]*จุดวาง'), c + " reason names the missing placement");
});

test("S5 ?v of lensiq-ux-art.js bumped to 4 (relock3: 5); switch OFF still names nothing", () => {
  const mods = /var MODULES = \[([^\]]*)\]/.exec(read("lensiq-ux.js"));
  assert.deepEqual([...mods[1].matchAll(/"([^"]+)"/g)].map(x => x[1]), ["lensiq-ux-brand.js?v=1", "lensiq-ux-result.js?v=1",
    "lensiq-ux-ritual.js?v=1", "lensiq-ux-today.js?v=1", "lensiq-ux-biz.js?v=1", "lensiq-ux-art.js?v=5", "lensiq-ux-deck.js?v=1"]); // relock3: ?v=5 (S34c)
  for (const f of fs.readdirSync(ROOT).filter(n => /\.html$/.test(n))) assert.doesNotMatch(read(f), /art\/ux\/|lensiq-ux-art/, f);
});

test("S6 owner cap (entry 155) and per-file caps of the swapped codes", () => {
  const m = MAN();
  const CAP = { AP: 8000, FS: 16000, EB: 12000, DY: 40000 };
  let total = 0;
  for (const [c, [, , , klass]] of Object.entries(SWAP)) {
    const e = m.codes[c];
    total += e.bytes;
    for (const f of e.files) {
      if (klass === "T") {
        assert.ok(f.bytes <= (f.size <= 240 ? 20000 : 60000), f.path + " " + f.bytes);
        if (f.fmt === "avif") assert.ok(f.bytes <= (f.size <= 240 ? 11500 : 36000), f.path + " avif " + f.bytes);
      } else if (klass === "B") {
        assert.ok(f.bytes <= (f.size <= 540 ? 90000 : 250000), f.path + " " + f.bytes);
      } else {
        assert.ok(f.bytes <= CAP[klass], f.path + " " + f.bytes + " > " + CAP[klass]);
      }
    }
    if (klass === "T") assert.ok(e.bytes <= 175000, c + " card bytes " + e.bytes);
  }
  assert.ok(total <= 800000, "S34 swapped bytes " + total);
});

test("S7 docs record slot S34", () => {
  const s = read("docs/UX-TEXT-DRAFTS-S7.md");
  const i = s.indexOf("S34");
  assert.ok(i >= 0, "S34 section");
  const sec = s.slice(i);
  for (const c of Object.keys(SWAP).concat(Object.keys(READY), Object.keys(OUT))) assert.match(sec, new RegExp("\\b" + c + "\\b"), c + " named");
  assert.match(sec, /letterbox/i);
  assert.match(sec, /\?v=4/);
});
