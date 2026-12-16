// tests/unit/ux-s34c-1216.test.js — UX slot S34c (owner entry 157, parked 124 APPROVED, recorded 2026-12-16): image set 5, the
// other 7. OWNER-APPROVED 2026-12-16: swap in the 7 remaining set-5 codes T08 T20 TP01 TP10 TP14 TS05 DY8 behind the OFF UX switch,
// at normal quality, under a SECOND size cap for these 7 together (about 1.04 MB; fixed here from the real encoded total as a round
// number), TP14 one quality step down so the card stays <= 175 000 bytes; V06 and K05 stay held (no page placement).
// The originals are the band-free files of owner entry 156 (T08 TP01 TP10 TP14 TS05 regenerated, T20 re-cropped, DY8 CTO-cropped,
// entry 154), the same sha256 as ux-s34-1215 relock1. Re-measured by the builder before this lock (four edges, flat rows and
// edge-smear rows of the original): T08 TP01 TP10 TP14 0 px; T20 8 px flat at the bottom, 5 px smear top / bottom; TS05 10 px smear
// at the top (the swapped T21 has 10); DY8 0 px; looked at by eye: full bleed, the gold frames whole.
// Encoded by tools/ux-images.py (normal quality: WebP 80, JPEG 78, AVIF ladder from 55; Q_STEP TP14 = 1: WebP 75, JPEG 73, AVIF
// ladder from 50) and wired by tools/ux-image-status.py --encode --wire. Real bytes: T08 152 669, T20 141 146, TP01 166 587,
// TP10 173 709, TP14 162 329 (178 193 at normal quality), TS05 145 465, DY8 81 906 = 1 023 811 -> cap 1 025 000.
// Written and locked BEFORE the code (~/LENSIQ-field/evals/ux-s34c-1216/). Unit tests only (no new e2e file). Fails on
// origin/main 9259cdde (C1-C7).
//   C1 the 7 codes in art/ux/manifest.json: the pinned original (sha256 + px), ratio = ordered WxH (within 3 %), approved, class /
//      name, opaque; files on disk with the manifest bytes, web steps of the right shape (cards 144x240 / 288x480, "norm"
//      [750, 1250]; DY8 longest side = the step, aspect kept); "q_step": 1 on TP14 only
//   C2 wiring: DECK holds T08 T20 TP01 TP10 TP14 TS05 (own deck 78 / 78); DY8 wired (JPEG fallback) as DAY[7] (Wednesday night);
//      pic4() / src() give files of the manifest only
//   C3 pages (tools/ux-pages-codes.mjs, the real wiring): tarot.html the 6 cards, horoscope.html DY8; none of the 7 unplaced
//   C4 hold list: tools/ux-image-status.py MANUAL = exactly V06 / K05 (reason: no page placement); V06 / K05 not encoded, not
//      wired; tools/ux-images.py Q_STEP = {"TP14": 1} and its WebP / JPEG ladders start at the normal 80 / 78
//   C5 ?v: lensiq-ux-art.js bytes change, so lensiq-ux.js MODULES names "lensiq-ux-art.js?v=5" (was ?v=4; owner entries 132-5 /
//      133), every other entry unchanged; still no page names the art module or art/ux/
//   C6 the owner's second cap (entry 157): the 7 together <= 1 025 000 bytes; each card <= 175 000; per-file caps by class (cards
//      AVIF 240 <= 11 500 / 480 <= 36 000, every card file <= 20 000 / 60 000; DY <= 40 000); the S34 eleven still <= 800 000
//      (both caps side by side: the set's 18 codes <= 1 825 000)
//   C7 docs/UX-TEXT-DRAFTS-S7.md records slot S34c: the 7, TP14's quality step, the cap, ?v=5, V06 / K05 held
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

// band-free originals of owner entry 156 (ux/images-in/): code -> [sha256, px, ordered WxH, class, name]
const SWAP = {
  T08: ["011742a1bff5c9862799f9c9cbfb8f2ea69d6bd6fabddc2456cda8f7720555fe", [750, 1250], [750, 1250], "T", "fakduang-tarot-t08"],
  T20: ["0469ad93fa113878600a5f532e5164b446f045de12ceea112fc87bf24ed9369e", [750, 1250], [750, 1250], "T", "fakduang-tarot-t20"],
  TP01: ["8a0181de6010db7972f3ace84fa2b31ea844a9ea378557ab762ff59fe16f8c4a", [750, 1250], [750, 1250], "T", "fakduang-tarot-tp01"],
  TP10: ["d81c0201e8149a5595f6bbf8cca97c01c2c37935fd72afc66bae6e7268857fea", [750, 1250], [750, 1250], "T", "fakduang-tarot-tp10"],
  TP14: ["07754bf5cd07dd914efa18a0764843e522bc3d6e22164a51cadf146771f9a252", [750, 1250], [750, 1250], "T", "fakduang-tarot-tp14"],
  TS05: ["d29cceac26a7698d7cffe1a826e2aed6cc891709928f395e92248a71edfeee5f", [750, 1250], [750, 1250], "T", "fakduang-tarot-ts05"],
  DY8: ["abce22910153f0c0ae21a41894ed15ead8b4cc4e9c5557ff3beaf1efd4c7ef34", [1024, 1280], [1024, 1280], "DY", "fakduang-deity-dy8"],
};
const CARDS = ["T08", "T20", "TP01", "TP10", "TP14", "TS05"];
// the 11 codes of slot S34 (ux-s34-1215, owner cap 800 000 of entry 155)
const S34 = ["T03", "T09", "T21", "B01", "AP06", "FS1", "EB2", "EB3", "EB6", "DY2", "DY6"];
const HELD = ["K05", "V06"];
const STEPS = { T: [240, 480], DY: [160, 320] };
const CAP = 1025000; // owner entry 157: about 1.04 MB; real total 1 023 811 (TP14 one step down)
const CARD_CAP = 175000;

test("C1 the 7 codes: pinned originals, ratio rule, files of the right shape, TP14 one quality step down", () => {
  const m = MAN();
  for (const [c, [sha, px, want, klass, name]] of Object.entries(SWAP)) {
    const e = m.codes[c];
    assert.ok(e, c + " in the manifest");
    assert.equal(e.src.sha256, sha, c + " band-free original (entry 156)");
    assert.deepEqual(e.src.px, px, c + " original px");
    const ra = px[0] / px[1], rb = want[0] / want[1];
    assert.ok(Math.abs(ra - rb) / rb <= 0.03, c + " ratio " + ra.toFixed(3) + " vs ordered " + rb.toFixed(3));
    assert.equal(e.approved, true, c + " approved");
    assert.equal(e.class, klass, c + " class");
    assert.equal(e.name, name, c + " name");
    assert.equal(e.transparent, false, c + " opaque (ordered no)");
    assert.deepEqual([...new Set(e.files.map(f => f.size))].sort((x, y) => x - y), STEPS[klass], c + " steps");
    assert.deepEqual(e.files.map(f => f.fmt).sort(), ["avif", "avif", "jpg", "jpg", "webp", "webp"], c + " formats");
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
    if (c === "TP14") assert.equal(e.q_step, 1, "TP14 one quality step down");
    else assert.equal(has(e, "q_step"), false, c + " normal quality");
  }
  for (const [c, e] of Object.entries(m.codes)) if (c !== "TP14") assert.equal(has(e, "q_step"), false, c + " no quality step");
});

test("C2 wiring: deck 78 / 78; DY8 = Wednesday night", () => {
  const a = art(), m = MAN();
  for (const c of CARDS) {
    assert.ok(has(a.DECK, c), c + " in the deck");
    const d = a.DECK[c];
    assert.equal(d[0], SWAP[c][4], c + " deck name");
    assert.deepEqual(Array.from(d[1]), [240, 480], c + " deck steps");
    assert.equal(d[2], "jpg", c + " JPEG fallback");
    assert.deepEqual(Array.from(d[3]), [144, 288], c + " deck widths");
  }
  assert.equal(Object.keys(a.DECK).length, 78, "own deck 78 / 78");
  assert.ok(a.has("DY8"), "DY8 wired");
  assert.equal(a.WIRED.DY8[0], "fakduang-deity-dy8", "DY8 WIRED name");
  assert.equal(a.WIRED.DY8[2], "jpg", "DY8 JPEG fallback");
  assert.equal(Array.from(a.DAY)[7], "DY8", "Wednesday night (Rahu)");
  const all = new Set(Object.values(m.codes).flatMap(e => e.files.map(f => f.path)));
  const p = a.pic4("DY8", "deity");
  assert.ok(p && all.has(p.src), "DY8 picture from the manifest: " + (p && p.src));
  for (const s of p.avif.split(",").map(x => x.trim().split(" ")[0])) assert.ok(all.has(s), "DY8 avif " + s);
});

test("C3 pages using the 7 codes (real wiring)", async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, "tools", "ux-pages-codes.mjs")).href);
  const r = mod.pagesCodes(ROOT);
  const by = Object.fromEntries(r.rows.map(x => [x.page, x.codes]));
  for (const c of CARDS) assert.ok(by["tarot.html"] && by["tarot.html"].includes(c), "tarot.html: " + c);
  assert.ok(by["horoscope.html"] && by["horoscope.html"].includes("DY8"), "horoscope.html: DY8");
  for (const c of Object.keys(SWAP)) assert.equal(r.unplaced.includes(c), false, c + " placed");
});

test("C4 hold list = V06 / K05 only; not encoded; the quality step table", () => {
  const a = art(), m = MAN();
  const py = read("tools/ux-image-status.py");
  const man = /\nMANUAL = \{([\s\S]*?)\n\}/.exec(py);
  assert.ok(man, "MANUAL table");
  const keys = [...man[1].matchAll(/^\s*"([A-Z]+\d+)":/gm)].map(x => x[1]).sort();
  assert.deepEqual(keys, HELD, "held: V06 / K05 only");
  for (const c of HELD) {
    assert.match(man[1], new RegExp('"' + c + '":[^\\n]*จุดวาง'), c + " reason names the missing placement");
    assert.equal(has(m.codes, c), false, c + " not encoded (no " + c[0] + " placement)");
    assert.equal(a.has(c), false, c + " not wired");
  }
  const ui = read("tools/ux-images.py");
  assert.match(ui, /\nQ_STEP = \{"TP14": 1\}\n/, "only TP14 leaves the normal quality, one step");
  assert.match(ui, /\nWEBP_Q = \(80, /, "WebP normal quality 80");
  assert.match(ui, /\nJPEG_Q = \(78, /, "JPEG normal quality 78");
  assert.match(ui, /\nAVIF_Q = \(55, 50, 45, 40, 35\)\n/, "AVIF ladder unchanged");
});

test("C5 ?v of lensiq-ux-art.js bumped to 5; switch OFF still names nothing", () => {
  const mods = /var MODULES = \[([^\]]*)\]/.exec(read("lensiq-ux.js"));
  assert.deepEqual([...mods[1].matchAll(/"([^"]+)"/g)].map(x => x[1]), ["lensiq-ux-brand.js?v=1", "lensiq-ux-result.js?v=1",
    "lensiq-ux-ritual.js?v=1", "lensiq-ux-today.js?v=1", "lensiq-ux-biz.js?v=1", "lensiq-ux-art.js?v=5", "lensiq-ux-deck.js?v=1"]);
  for (const f of fs.readdirSync(ROOT).filter(n => /\.html$/.test(n))) assert.doesNotMatch(read(f), /art\/ux\/|lensiq-ux-art/, f);
});

test("C6 owner's second cap (entry 157) and per-file caps of the 7", () => {
  const m = MAN();
  let total = 0;
  for (const [c, [, , , klass]] of Object.entries(SWAP)) {
    const e = m.codes[c];
    total += e.bytes;
    for (const f of e.files) {
      if (klass === "T") {
        assert.ok(f.bytes <= (f.size <= 240 ? 20000 : 60000), f.path + " " + f.bytes);
        if (f.fmt === "avif") assert.ok(f.bytes <= (f.size <= 240 ? 11500 : 36000), f.path + " avif " + f.bytes);
      } else {
        assert.ok(f.bytes <= 40000, f.path + " " + f.bytes + " > 40000");
      }
    }
    if (klass === "T") assert.ok(e.bytes <= CARD_CAP, c + " card bytes " + e.bytes);
  }
  assert.ok(total <= CAP, "S34c bytes " + total + " > " + CAP);
  const s34 = S34.reduce((s, c) => s + m.codes[c].bytes, 0);
  assert.ok(s34 <= 800000, "S34 eleven " + s34);
  assert.ok(total + s34 <= 1825000, "image set 5 (18 codes) " + (total + s34));
});

test("C7 docs record slot S34c", () => {
  const s = read("docs/UX-TEXT-DRAFTS-S7.md");
  const i = s.indexOf("Slot S34c");
  assert.ok(i >= 0, "S34c section");
  const end = s.indexOf("\n`--brand`", i);
  assert.ok(end > i, "S34c paragraph ends before the --brand line");
  const sec = s.slice(i, end);
  for (const c of Object.keys(SWAP).concat(HELD)) assert.match(sec, new RegExp("\\b" + c + "\\b"), c + " named");
  assert.match(sec, /Q_STEP/);
  assert.match(sec, /1 025 000/);
  assert.match(sec, /1 023 811/);
  assert.match(sec, /\?v=5/);
  assert.match(sec, /157/);
});
