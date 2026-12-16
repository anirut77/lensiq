// tests/unit/ux-s10-images-1213.test.js — UX round slot S10 (owner entries 113-117, addendum 2 "IMAGES"): the owner's images
// (ux/images-in/<CODE>.png, encoded by tools/ux-images.py into art/ux/ + art/ux/manifest.json) wired onto the pages by
// lensiq-ux-art.js, behind the ONE UX switch (window.LQUX.on()). Written and locked BEFORE the code
// (~/LENSIQ-field/evals/ux-s10-images-1213/). Unit tests only (no new e2e file: Chrome shards are near their 50-min ceiling).
//   I1 lensiq-ux-art.js loads in Node without a document and exposes window.LQArt: WIRED, TOPIC, SCI, ZODIAC, SIGNS, POSE,
//      PLACE, has(), src(), srcset(), sciCode(), allowed(), on()
//   I2 WIRED is in step with art/ux/manifest.json: every wired code is in the manifest, approved, same name, same size steps,
//      fallback png (transparent) / jpg (opaque); every file it can name exists; no tarot face (T) is wired (owner approval)
//   I3 src(code, cssPx, fmt): smallest step >= 2 x cssPx (else the largest), PNG never above 192 px, unknown code / format
//      -> ""; srcset() lists only files of the manifest, in growing size, never above the first step >= 3 x cssPx
//   I4 art/ux/ files: names <name>-<step>.<avif|webp|png|jpg> of the manifest only, PNG pixel size <= 192, no file above 1080 px,
//      per-file byte caps by step (<= 64: 6 000 · <= 192: 30 000 · 512: 120 000 · 540: 90 000 · 960 / 1080: 250 000); the
//      placements on a page (PLACE) never ask for a step above 192 (icons) / 540 (card back, ritual background); the bytes a
//      page can ask for when on (largest AVIF candidates of its placements) stay <= 150 000 on tarot.html / lek7.html and
//      <= 400 000 on fortune.html (preview)
//   I5 switch OFF = zero requests: no page (*.html) names lensiq-ux-art.js or art/ux/; no other root script names
//      lensiq-ux-art.js except S1's MODULES list in lensiq-ux.js (exactly one entry "lensiq-ux-art.js?v=1"); only
//      lensiq-ux-art.js and lensiq-ux-brand.js name art/ux/
// RE-LOCK 1 (2026-12-14, slot S15, owner inbox entry 132 item 5: "relocks approved: the ?v pins of lensiq-ux-art.js (I5/K7)"):
//      the module's bytes change (G05-G11 heroes), so its one MODULES entry is "lensiq-ux-art.js?v=2" (was ?v=1). Only that
//      number changed; I5 still demands exactly one entry and still forbids any page or other script naming the module.
//   I6 inert when off (LQUX.on() false, or LQUX missing): no element made, nothing appended, no listener, no observer, no class
//   I7 fortune.html (the hub, where tests/e2e/ux-s7-brand-1213.e2e.mjs X2 allows only art/brand/ mascot files) gets art only
//      with the explicit preview flag (?art=1 or localStorage "lq-ux-art" = "1"; ?art=0 wins): allowed(path, search, stored)
//      is false on fortune.html without it, true with it, true on the other fortune pages; a run on /fortune.html with the
//      switch on and no flag makes no element, no listener, no observer
// RE-LOCK 2 (2026-12-14, owner inbox entry 132 item 5, "relocks approved (X2 and the ?v pins)"; owner decision 132-5: the new
//      image set is the standard and art/ux is on the TEST site only): the hub's art/ux codes are ACCEPTED, so allowed() is true
//      on fortune.html by default; ?art=0 (or localStorage "lq-ux-art" = "0") still turns it off there. Same test, same steps:
//      the default expectations flip, the "no element / listener / observer" run now uses ?art=0. S7 X2 relock2 accepts them.
//   I8 mappings: TOPIC covers every topic id of lensiq-ux.js (P02-P09 in the prompt order), SCI the 18 pages of the prompt
//      list (S01 fortune … S18 petread), ZODIAC = Z01-Z12, SIGNS = R01-R12, POSE hub P01 / shuffle P10 / think P11 /
//      result P12; sciCode() ignores folders, query and hash; an unknown page -> ""
//   I9 decorative and display only: every image lazy (no eager), alt "", aria-hidden; no request API, no storage write, no
//      random, no reading / share function touched; the module holds no user-facing text (no Thai, no CJK)
//   I10 art/ux/manifest.json is deterministic: sorted keys, one-space indent, trailing newline, no time stamp
// RE-LOCK relock3 (2026-12-14, slot S17b, owner entries 130 + 134 under 132-5 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (mascot animations; X2 had already changed them at ?v=2), so its one MODULES entry is
// "lensiq-ux-art.js?v=3" (was ?v=2). Only the ?v literal in I5 changed; nothing else.
// RE-LOCK relock4 (2026-12-15, slot S34 ux-s34-1215 on main 37feeb2a, owner entries 151-152 image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: image set 5 swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=4" (was ?v=3). Only the ?v literal in I5 changed; nothing else. Numbered past repo and field.
// RE-LOCK relock5 (2026-12-16, slot S34c ux-s34c-1216 on main 9259cdde, owner entry 157 (parked 124 APPROVED) image set 5 under 132-5 / 133 'relock the ?v pins of lensiq-ux-art.js'):
// lensiq-ux-art.js bytes change again (WIRED / DECK blocks: the other 7 set-5 codes swapped in), so its one MODULES entry is
// "lensiq-ux-art.js?v=5" (was ?v=4). Only the ?v literal in I5 changed; nothing else. Numbered past repo and field.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const FILE = "lensiq-ux-art.js";
const MAN = () => JSON.parse(read("art/ux/manifest.json"));

/** run the module in a fresh realm; doc = fake document (or none); on = LQUX.on() answer (undefined = no LQUX) */
function load({ on, doc = null, pathname = "/tarot.html", search = "", stored = null } = {}) {
  const win = { listeners: 0, observers: 0, addEventListener() { win.listeners++; } };
  if (on !== undefined) win.LQUX = { on: () => on };
  const ctx = { window: win, console, setTimeout, clearTimeout, Promise,
    location: { pathname, search, hostname: "localhost" },
    localStorage: { getItem: k => (k === "lq-ux-art" ? stored : null), setItem() { throw new Error("no storage write"); }, removeItem() {} } };
  win.location = ctx.location; win.localStorage = ctx.localStorage;
  if (doc) { ctx.document = doc; win.document = doc; }
  ctx.MutationObserver = function () { win.observers++; this.observe = () => {}; this.disconnect = () => {}; };
  win.MutationObserver = ctx.MutationObserver;
  vm.createContext(ctx);
  vm.runInContext(read(FILE), ctx);
  return win;
}
const A = () => load({ on: true }).LQArt;
function fakeDoc(rec, htmlClass = "lq-ft lq-ft-read") {
  const node = () => ({ appendChild() { rec.add++; }, insertBefore() { rec.add++; }, setAttribute() {}, getAttribute: () => null,
    hasAttribute: () => false, addEventListener() { rec.listen++; }, querySelector: () => null, querySelectorAll: () => [],
    classList: { contains: c => htmlClass.split(" ").includes(c), add() { rec.cls++; }, remove() {} }, className: htmlClass });
  return { readyState: "complete", currentScript: null, documentElement: node(), head: node(), body: node(),
    createElement() { rec.make++; return node(); }, addEventListener() { rec.listen++; }, querySelector: () => null,
    querySelectorAll: () => [], getElementById: () => null };
}

test("I1 lensiq-ux-art.js loads in Node and exposes window.LQArt", () => {
  assert.ok(fs.existsSync(path.join(ROOT, FILE)), FILE + " exists");
  const a = A();
  assert.ok(a, "window.LQArt");
  for (const k of ["WIRED", "TOPIC", "SCI", "ZODIAC", "SIGNS", "POSE", "PLACE"]) assert.equal(typeof a[k], "object", k);
  for (const f of ["has", "src", "srcset", "sciCode", "allowed", "on"]) assert.equal(typeof a[f], "function", f);
  assert.ok(Object.keys(a.WIRED).length >= 1, "at least one wired code");
});

test("I2 WIRED matches art/ux/manifest.json; every file exists; no tarot face wired", () => {
  const a = A(), m = MAN();
  assert.equal(m.dir, "art/ux/");
  for (const [code, w] of Object.entries(a.WIRED)) {
    const e = m.codes[code];
    assert.ok(e, code + " in the manifest");
    assert.equal(e.approved, true, code + " approved");
    assert.ok(!/^T/.test(code), code + ": tarot faces wait for the owner");
    assert.equal(w[0], e.name, code + " name");
    assert.deepEqual(Array.from(w[1]), [...new Set(e.files.map(f => f.size))].sort((x, y) => x - y), code + " steps");
    assert.equal(w[2], e.transparent ? "png" : "jpg", code + " fallback");
    assert.equal(a.has(code), true, code + " has()");
    for (const f of e.files) assert.ok(fs.existsSync(path.join(ROOT, f.path)), f.path + " on disk");
  }
  assert.equal(a.has("T00"), false);
  assert.equal(a.has("XX1"), false);
});

test("I3 src() / srcset() pick small files from the manifest only", () => {
  const a = A(), m = MAN();
  const all = new Set(Object.values(m.codes).flatMap(e => e.files.map(f => f.path)));
  for (const [code, [name, steps, fb]] of Object.entries(a.WIRED)) {
    for (const px of [16, 28, 32, 44, 56, 96, 150, 300, 700]) {
      const want = steps.find(s => s >= px * 2) || steps[steps.length - 1];
      for (const f of ["avif", "webp"]) assert.equal(a.src(code, px, f), "art/ux/" + name + "-" + want + "." + f, code + " " + px + " " + f);
      const s = a.src(code, px, fb);
      assert.ok(all.has(s), code + " fallback in manifest: " + s);
      if (fb === "png") assert.ok(Number(/-(\d+)\.png$/.exec(s)[1]) <= 192, "no PNG above 192: " + s);
      for (const f of ["avif", "webp", fb]) {
        const parts = a.srcset(code, px, f).split(",").map(x => x.trim()).filter(Boolean);
        assert.ok(parts.length >= 1, "srcset " + code);
        let last = 0;
        const cap = steps.find(st => st >= px * 3) || steps[steps.length - 1];
        for (const p of parts) {
          const mm = /^(\S+) (\d+)w$/.exec(p);
          assert.ok(mm && all.has(mm[1]), "srcset entry in manifest: " + p);
          assert.ok(Number(mm[2]) > last, "growing"); last = Number(mm[2]);
          const step = Number(/-(\d+)\.\w+$/.exec(mm[1])[1]);
          assert.ok(step <= cap, "no step above " + cap + ": " + p);
          if (f === "png") assert.ok(step <= 192, "no PNG above 192 in srcset");
        }
      }
    }
  }
  assert.equal(a.src("T05", 44, "avif"), "");
  assert.equal(a.src(Object.keys(a.WIRED)[0], 44, "gif"), "");
});

test("I4 art/ux/ files: manifest names only, small, PNG <= 192 px; page placements stay small", () => {
  const a = A(), m = MAN();
  const known = new Map(Object.values(m.codes).flatMap(e => e.files.map(f => [f.path, f])));
  const files = fs.readdirSync(path.join(ROOT, "art/ux"));
  const cap = s => (s <= 64 ? 6000 : s <= 192 ? 30000 : s <= 512 ? 120000 : s <= 540 ? 90000 : 250000);
  for (const f of files) {
    if (f === "manifest.json") continue;
    const p = "art/ux/" + f, e = known.get(p);
    assert.ok(e, p + " is listed in the manifest");
    const mm = /-(\d+)\.(avif|webp|png|jpg)$/.exec(f);
    assert.ok(mm, p + " name");
    const step = Number(mm[1]);
    assert.ok(step <= 1080, p + " above 1080");
    const buf = fs.readFileSync(path.join(ROOT, p));
    assert.equal(buf.length, e.bytes, p + " bytes as in the manifest");
    assert.ok(buf.length <= cap(step), p + ": " + buf.length + " bytes > " + cap(step));
    if (mm[2] === "png") {
      assert.ok(step <= 192, p + " PNG step");
      assert.ok(buf.readUInt32BE(16) <= 192 && buf.readUInt32BE(20) <= 192, p + " PNG pixels");
    }
  }
  for (const e of Object.values(m.codes)) for (const f of e.files) assert.ok(fs.existsSync(path.join(ROOT, f.path)), f.path);
  // placements: { key: [cssPx, kind] }, kind icon | back | bg
  const P = a.PLACE;
  for (const [k, v] of Object.entries(P)) {
    assert.ok(Array.isArray(v) && typeof v[0] === "number" && /^(icon|back|bg)$/.test(v[1]), "PLACE." + k);
  }
  const worst = (code, key) => {
    if (!a.has(code)) return 0;
    const parts = a.srcset(code, P[key][0], "avif").split(",").map(x => x.trim().split(" ")[0]);
    const big = parts[parts.length - 1], step = Number(/-(\d+)\.avif$/.exec(big)[1]);
    assert.ok(step <= (P[key][1] === "icon" ? 192 : 540), key + " " + code + " asks for step " + step);
    return known.get(big).bytes;
  };
  const sum = list => list.reduce((s, [c, k]) => s + worst(c, k), 0);
  const ritual = [[a.POSE.shuffle, "ritual"], [a.POSE.think, "ritual"], [a.POSE.result, "result"], ["B04", "back"], ["B01", "bg"]];
  assert.ok(sum(ritual) <= 150000, "tarot / lek7 on-state art bytes " + sum(ritual));
  const hub = [[a.POSE.hub, "hub"], ...Object.values(a.TOPIC).map(c => [c, "tile"]), ...Object.values(a.SCI).map(c => [c, "sci"]),
    ["B04", "back"], [a.POSE.result, "result"]];
  assert.ok(sum(hub) <= 400000, "fortune.html (preview) on-state art bytes " + sum(hub));
});

test("I5 OFF = zero requests: only lensiq-ux.js MODULES loads lensiq-ux-art.js; no page names art/ux/", () => {
  for (const f of fs.readdirSync(ROOT).filter(n => /\.(html|js|css)$/.test(n))) {
    const s = read(f);
    if (f.endsWith(".html")) {
      assert.ok(!/lensiq-ux-art/.test(s), f + " names lensiq-ux-art.js");
      assert.ok(!/art\/ux\//.test(s), f + " names art/ux/");
      continue;
    }
    if (f !== "lensiq-ux.js" && f !== FILE) assert.ok(!/lensiq-ux-art/.test(s), f + " names lensiq-ux-art.js");
    if (f !== FILE && f !== "lensiq-ux-brand.js") assert.ok(!/art\/ux\//.test(s), f + " names art/ux/");
  }
  const mods = /var MODULES = \[([^\]]*)\]/.exec(read("lensiq-ux.js"));
  assert.ok(mods, "MODULES list");
  const names = [...mods[1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
  assert.equal(names.filter(n => /^lensiq-ux-art\.js/.test(n)).length, 1, "one entry: " + names);
  assert.ok(names.includes("lensiq-ux-art.js?v=5"), "?v=5 (relock5): " + names);
});

test("I6 inert when off: no element, no append, no listener, no observer, no class", () => {
  for (const on of [false, undefined]) {
    const rec = { make: 0, add: 0, listen: 0, cls: 0 };
    const win = load({ on, doc: fakeDoc(rec), pathname: "/tarot.html" });
    assert.equal(rec.make + rec.add + rec.cls, 0, "DOM touched with on=" + on + " " + JSON.stringify(rec));
    assert.equal(rec.listen + win.listeners, 0, "listeners with on=" + on);
    assert.equal(win.observers, 0, "observers with on=" + on);
  }
});

test("I7 fortune.html art by default, ?art=0 turns it off (relock2: S7 X2 accepts the art/ux hub codes)", () => {
  const a = A();
  assert.equal(a.allowed("/fortune.html", "", null), true);
  assert.equal(a.allowed("/fortune.html", "?dev=1", null), true);
  assert.equal(a.allowed("/lensiq/fortune.html", "?dev=1&art=1", null), true);
  assert.equal(a.allowed("/fortune.html", "", "1"), true);
  assert.equal(a.allowed("/fortune.html", "?art=0", "1"), false);
  for (const p of ["/tarot.html", "/lek7.html", "/zodiac.html", "/lensiq/astro.html"]) assert.equal(a.allowed(p, "", null), true, p);
  const rec = { make: 0, add: 0, listen: 0, cls: 0 };
  const win = load({ on: true, doc: fakeDoc(rec, "lq-ft lq-ft-menu"), pathname: "/fortune.html", search: "?dev=1&art=0" });
  assert.equal(rec.make + rec.add + rec.cls, 0, "fortune.html with ?art=0: DOM touched " + JSON.stringify(rec));
  assert.equal(rec.listen + win.listeners + win.observers, 0, "fortune.html with ?art=0: listeners / observers");
  const rec2 = { make: 0, add: 0, listen: 0, cls: 0 };
  load({ on: true, doc: fakeDoc(rec2, "fk"), pathname: "/omr.html", search: "?art=1" });
  assert.equal(rec2.make + rec2.add + rec2.cls + rec2.listen, 0, "B2B page (no lq-ft): nothing");
});

test("I8 mappings: topics, sciences, zodiac, signs, poses", () => {
  const a = A();
  const ids = [...read("lensiq-ux.js").matchAll(/topic\("(\w+)"/g)].map(x => x[1]);
  assert.deepEqual(ids, ["life", "work", "money", "love", "health", "biz", "decide", "merit"]);
  ids.forEach((id, i) => assert.equal(a.TOPIC[id], "P" + String(i + 2).padStart(2, "0"), "TOPIC." + id));
  const pages = ["fortune", "luckycolor", "horoscope", "tarot", "bazi", "taksa", "lifegraph", "report", "iching", "lek7", "zodiac",
    "astro", "fengshui", "dream", "numbers", "palm", "faceread", "petread"];
  pages.forEach((p, i) => assert.equal(a.SCI[p + ".html"], "S" + String(i + 1).padStart(2, "0"), "SCI." + p));
  assert.equal(Object.keys(a.SCI).length, 18);
  assert.deepEqual(Array.from(a.ZODIAC), Array.from({ length: 12 }, (_, i) => "Z" + String(i + 1).padStart(2, "0")));
  assert.deepEqual(Array.from(a.SIGNS), Array.from({ length: 12 }, (_, i) => "R" + String(i + 1).padStart(2, "0")));
  assert.equal(a.POSE.hub, "P01"); assert.equal(a.POSE.shuffle, "P10"); assert.equal(a.POSE.think, "P11"); assert.equal(a.POSE.result, "P12");
  assert.equal(a.sciCode("tarot.html#siamsee"), "S04");
  assert.equal(a.sciCode("https://x.test/lensiq/palm.html?x=1"), "S16");
  assert.equal(a.sciCode("./zodiac.html"), "S11");
  assert.equal(a.sciCode("compat.html"), "");
  assert.equal(a.sciCode(""), "");
});

test("I9 decorative and display only: lazy, alt empty, aria-hidden; no request, storage, random or reading touch; no text", () => {
  const raw = read(FILE), src = raw.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  assert.match(src, /"loading",\s*"lazy"/, "lazy images");
  assert.doesNotMatch(src, /eager/, "no eager image");
  assert.match(src, /"alt",\s*""/, "alt empty");
  assert.match(src, /"aria-hidden",\s*"true"/, "aria-hidden");
  for (const bad of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /\.setItem\s*\(/, /sessionStorage/, /indexedDB/,
    /Math\.random/, /document\.write/, /LQShare/, /\bseed/i, /innerHTML\s*=/, /\.textContent\s*=/]) {
    assert.doesNotMatch(src, bad, "module uses " + bad);
  }
  assert.doesNotMatch(raw, /[฀-๿]/, "no Thai text (no new strings)");
  assert.doesNotMatch(raw, /[一-鿿]/, "no CJK text");
});

test("I10 art/ux/manifest.json is deterministic", () => {
  const txt = read("art/ux/manifest.json");
  const sortDeep = v => Array.isArray(v) ? v.map(sortDeep) : v && typeof v === "object"
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sortDeep(v[k])])) : v;
  assert.equal(txt, JSON.stringify(sortDeep(JSON.parse(txt)), null, 1) + "\n");
  assert.doesNotMatch(txt, /"(time|date|generated|mtime|created)"/i, "no time stamp");
  assert.doesNotMatch(txt, /20\d\d-\d\d-\d\dT/, "no ISO time");
});
