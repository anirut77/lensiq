// tests/unit/ux-s7-brand-1213.test.js — owner entries 114 + 115 (UX round brand layer), slot S7: the consumer brand ฝากดวง and
// the mascot หมอฮู้ behind the ONE UX switch (window.LQUX.on(), owner entry 113). Written and locked BEFORE the code
// (~/LENSIQ-field/evals/ux-s7-brand-1213/). Pure rules of lensiq-ux-brand.js and the shipped assets (page behaviour:
// tests/e2e/ux-s7-brand-1213.e2e.mjs):
//   B1 names: TH ฝากดวง / หมอฮู้; EN and ZH "FakDuang" + a mascot name marked [draft] (DRAFT.en / DRAFT.zh true); EN / ZH hold
//      no Thai; every TEXT key in all three languages; the old name จารย์ฮู้ / "jarn" is nowhere in the module
//   B2 mascotSrc(size, fmt) / iconSrc(size, variant, fmt): sizes round up to 64 / 192 / 512, formats avif / webp / png (default
//      png), PNG never above 192 (no full-size PNG on a page); icon variant night by default, cream on request; every path
//      returned is in ASSETS and the file exists in the repo
//   B3 assets art/brand/: only mor-hoo-* and fakduang-icon-{night,cream}-* at 64 / 192 / 512 in avif / webp / png, no 512 PNG,
//      no 1024 / full-size file, PNG pixel size = its name, each file <= 40 000 bytes, 64-px files <= 3 000 bytes, total
//      <= 215 000 bytes
//   B4 switch OFF = zero new requests: no page (*.html) and no other script names lensiq-ux-brand.js or art/brand/; the only
//      loader is S1's MODULES list in lensiq-ux.js (exactly one entry "lensiq-ux-brand.js?v=1")
//   B5 inert when off (LQUX.on() false, or LQUX missing): no element made, nothing appended, no listener, no observer,
//      LQShare.model / favicon untouched; mount() returns null
//   B6 brandTitle(title, lang): "… | LENSIQ" -> "… | ฝากดวง" (TH) / "… | FakDuang" (EN, ZH) for every fortune page title;
//      idempotent; a title without the trailing brand is unchanged (B2B names stay LENSIQ)
//   B7 fortune pages only: fortunePage(class) is true only for an <html> class list with lq-ft; no B2B page (index, omr,
//      exam*, gate*, crowd) carries lq-ft
//   B8 kiosk and print use the cream icon: iconVariant(true) = cream, iconVariant(false) = night; iconSources(kiosk) gives
//      a print source (cream) before the screen source (night), and only cream in kiosk
//   B9 share card: paintCard(ctx, 1080, 1350, img, lang) paints only the header mark area (every rect / image inside
//      x 40-600, y 40-150), writes exactly one text = the brand name of that language, draws the mascot only when an image
//      is given, and leaves the canvas state balanced (save / restore)
//   B10 no price / currency / buy-sell words in any language; LQBrand.KINDS covers hub, sheet, ritual, result, logo
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const THAI = /[฀-๿]/;
const CJK = /[一-鿿]/;
const FILE = "lensiq-ux-brand.js";

/** run the module in a fresh realm; doc = a fake document (or none); on = what LQUX.on() answers (undefined = no LQUX) */
function load({ on, doc = null, extra = {} } = {}) {
  const win = Object.assign({ addEventListener() { win.listeners++; }, listeners: 0, observers: 0 }, extra);
  if (on !== undefined) win.LQUX = { on: () => on };
  const ctx = { window: win, console, setTimeout, clearTimeout, Promise,
    location: { pathname: "/fortune.html", search: "", hostname: "localhost" },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
  if (doc) ctx.document = doc;
  ctx.MutationObserver = function () { win.observers++; this.observe = () => {}; this.disconnect = () => {}; };
  win.MutationObserver = ctx.MutationObserver;
  vm.createContext(ctx);
  vm.runInContext(read(FILE), ctx);
  return win;
}
const B = () => load({ on: true }).LQBrand;

test("B1 names: ฝากดวง / หมอฮู้ in TH, FakDuang + a [draft] mascot name in EN / ZH, no Thai in EN / ZH, old name gone", () => {
  const b = B();
  assert.ok(b && typeof b.name === "function" && typeof b.mascotName === "function", "window.LQBrand.name / mascotName");
  assert.equal(b.name("th"), "ฝากดวง");
  assert.equal(b.mascotName("th"), "หมอฮู้");
  for (const l of ["en", "zh"]) {
    assert.equal(b.name(l), "FakDuang", l + " brand");
    assert.ok(typeof b.mascotName(l) === "string" && b.mascotName(l).length > 1, l + " mascot name");
    assert.ok(!THAI.test(b.name(l) + b.mascotName(l)), l + " names hold no Thai");
    assert.equal(b.DRAFT[l], true, l + " names are marked draft");
  }
  assert.ok(CJK.test(b.mascotName("zh")), "ZH mascot name is Chinese");
  assert.equal(b.name("xx"), "ฝากดวง", "unknown language falls back to TH");
  const T = b.TEXT;
  const keys = Object.keys(T.th);
  assert.ok(keys.length >= 2, "TEXT keys");
  for (const l of ["en", "zh"]) {
    assert.deepEqual(Array.from(Object.keys(T[l])).sort(), Array.from(keys).sort(), l + ": same keys as th");
    for (const k of keys) {
      assert.ok(typeof T[l][k] === "string" && T[l][k].length > 0, l + "." + k);
      assert.ok(!THAI.test(T[l][k]), l + "." + k + " holds Thai: " + T[l][k]);
    }
  }
  for (const k of keys) assert.ok(THAI.test(T.th[k]), "th." + k + " is Thai");
  const src = read(FILE);
  assert.ok(!/จารย์/.test(src) && !/jarn/i.test(src), "the old mascot name is not in the module");
});

test("B2 mascotSrc / iconSrc: 64 / 192 / 512, avif / webp / png, PNG at most 192, night default, all in ASSETS and on disk", () => {
  const b = B();
  const A = Array.from(b.ASSETS);
  assert.ok(A.length >= 20, "ASSETS listed: " + A.length);
  for (const a of A) assert.ok(fs.existsSync(path.join(ROOT, a)), a + " exists");
  const fit = [[1, 64], [64, 64], [65, 192], [120, 192], [192, 192], [193, 512], [512, 512], [2000, 512]];
  for (const [s, n] of fit) {
    assert.equal(b.mascotSrc(s, "webp"), "art/brand/mor-hoo-" + n + ".webp", "mascot " + s);
    assert.equal(b.mascotSrc(s, "avif"), "art/brand/mor-hoo-" + n + ".avif", "mascot avif " + s);
    assert.equal(b.iconSrc(s, "cream", "webp"), "art/brand/fakduang-icon-cream-" + n + ".webp", "icon cream " + s);
    assert.equal(b.iconSrc(s, undefined, "avif"), "art/brand/fakduang-icon-night-" + n + ".avif", "icon default night " + s);
  }
  assert.equal(b.mascotSrc(64), "art/brand/mor-hoo-64.png", "png is the default format");
  assert.equal(b.mascotSrc(512, "png"), "art/brand/mor-hoo-192.png", "no PNG above 192");
  assert.equal(b.iconSrc(512, "night", "png"), "art/brand/fakduang-icon-night-192.png", "no icon PNG above 192");
  assert.equal(b.iconSrc(64, "bogus", "png"), "art/brand/fakduang-icon-night-64.png", "unknown variant = night");
  for (const s of [32, 64, 100, 192, 300, 512]) for (const f of ["avif", "webp", "png"]) {
    assert.ok(A.includes(b.mascotSrc(s, f)), "mascot in ASSETS " + s + f);
    for (const v of ["night", "cream"]) assert.ok(A.includes(b.iconSrc(s, v, f)), "icon in ASSETS " + s + v + f);
  }
});

test("B3 art/brand/: only mor-hoo-* / fakduang-icon-*, no 512 PNG, no full size, small files, total <= 215 000 bytes", () => {
  const dir = path.join(ROOT, "art", "brand");
  const files = fs.readdirSync(dir).filter(f => !f.startsWith("."));
  assert.ok(files.length >= 20, "files: " + files.length);
  let total = 0;
  for (const f of files) {
    const m = /^(mor-hoo|fakduang-icon-(?:night|cream))-(64|192|512)\.(avif|webp|png)$/.exec(f);
    assert.ok(m, "unexpected file name: " + f);
    const n = +m[2], buf = fs.readFileSync(path.join(dir, f));
    assert.ok(!(m[3] === "png" && n > 192), "no PNG above 192: " + f);
    assert.ok(buf.length <= 40000, f + ": " + buf.length + " bytes > 40 000");
    if (n === 64) assert.ok(buf.length <= 3000, f + ": " + buf.length + " bytes > 3 000");
    if (m[3] === "png") {
      assert.equal(buf.toString("latin1", 12, 16), "IHDR", f + " is a PNG");
      assert.equal(buf.readUInt32BE(16), n, f + " width");
      assert.equal(buf.readUInt32BE(20), n, f + " height");
    }
    total += buf.length;
  }
  assert.ok(total <= 215000, "total " + total + " bytes > 215 000");
  for (const n of [64, 192, 512]) for (const f of ["avif", "webp"]) {
    for (const b of ["mor-hoo", "fakduang-icon-night", "fakduang-icon-cream"]) assert.ok(files.includes(b + "-" + n + "." + f), b + "-" + n + "." + f);
  }
  for (const n of [64, 192]) for (const b of ["mor-hoo", "fakduang-icon-night", "fakduang-icon-cream"]) assert.ok(files.includes(b + "-" + n + ".png"), b + "-" + n + ".png fallback");
});

test("B4 OFF = zero requests: no page or other script names lensiq-ux-brand.js / art/brand/; S1's MODULES lists it once", () => {
  const all = fs.readdirSync(ROOT).filter(f => /\.(html|js|css)$/.test(f));
  for (const f of all) {
    if (f === FILE) continue;
    const s = read(f);
    if (f === "lensiq-ux.js") continue;
    assert.ok(!/lensiq-ux-brand/.test(s), f + " names lensiq-ux-brand.js");
    assert.ok(!/art\/brand\//.test(s), f + " names art/brand/");
  }
  const ux = read("lensiq-ux.js");
  const mods = /var MODULES = \[([^\]]*)\]/.exec(ux);
  assert.ok(mods, "MODULES list in lensiq-ux.js");
  assert.equal((mods[1].match(/"lensiq-ux-brand\.js\?v=1"/g) || []).length, 1, "MODULES has lensiq-ux-brand.js?v=1 once");
  assert.ok(!/art\/brand\//.test(ux), "lensiq-ux.js names no asset");
});

test("B5 inert when off: no element, no append, no listener, no observer, LQShare.model untouched, mount() = null", () => {
  for (const on of [false, undefined]) {
    const rec = { make: 0, add: 0, listen: 0 };
    const node = () => ({ appendChild() { rec.add++; }, insertBefore() { rec.add++; }, setAttribute() {}, addEventListener() { rec.listen++; }, classList: { contains: () => true, add() {} } });
    const doc = { readyState: "complete", currentScript: null, documentElement: node(), head: node(), body: node(),
      createElement() { rec.make++; return node(); }, addEventListener() { rec.listen++; }, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null };
    const model = function () { return {}; };
    const win = load({ on, doc, extra: { LQShare: { model } } });
    assert.equal(rec.make, 0, "elements made with on=" + on);
    assert.equal(rec.add, 0, "nodes appended with on=" + on);
    assert.equal(rec.listen + win.listeners, 0, "listeners with on=" + on);
    assert.equal(win.observers, 0, "observers with on=" + on);
    assert.equal(win.LQShare.model, model, "LQShare.model untouched with on=" + on);
    if (win.LQBrand) assert.equal(win.LQBrand.mount(node(), "hub"), null, "mount() = null with on=" + on);
  }
});

test("B6 brandTitle: '… | LENSIQ' -> ฝากดวง (TH) / FakDuang (EN, ZH) on every fortune page title, idempotent", () => {
  const b = B();
  const pages = fs.readdirSync(ROOT).filter(f => f.endsWith(".html") && /<html[^>]*class="[^"]*\blq-ft\b/.test(read(f)));
  assert.ok(pages.length >= 15, "fortune pages: " + pages.length);
  for (const p of pages) {
    const t = (/<title[^>]*>([^<]*)<\/title>/.exec(read(p)) || [])[1];
    assert.ok(t, p + " title");
    const th = b.brandTitle(t, "th");
    assert.ok(/\| ฝากดวง$/.test(th) && !/LENSIQ/.test(th), p + ": " + th);
    assert.equal(b.brandTitle(th, "th"), th, p + " idempotent");
    assert.ok(/\| FakDuang$/.test(b.brandTitle(t, "en")), p + " en");
    assert.ok(/\| FakDuang$/.test(b.brandTitle(t, "zh")), p + " zh");
  }
  assert.equal(b.brandTitle("Tarot | LENSIQ", "en"), "Tarot | FakDuang");
  for (const t of ["LENSIQ OMR", "LENSIQ — Computer Vision", "", "Exam hall"]) assert.equal(b.brandTitle(t, "th"), t, "unchanged: " + t);
});

test("B7 fortune pages only: fortunePage() needs lq-ft; no B2B page carries lq-ft", () => {
  const b = B();
  assert.equal(b.fortunePage("lq-ft"), true);
  assert.equal(b.fortunePage("js lq-ft theme-a"), true);
  for (const c of ["", "lq-ftx", "xlq-ft", "lq-omr", null, undefined]) assert.equal(b.fortunePage(c), false, "not fortune: " + c);
  const b2b = fs.readdirSync(ROOT).filter(f => /^(index|omr|exam[a-z-]*|gate[a-z-]*|crowd)\.html$/.test(f));
  assert.ok(b2b.length >= 6, "B2B pages found: " + b2b);
  for (const p of b2b) assert.ok(!/<html[^>]*class="[^"]*\blq-ft\b/.test(read(p)), p + " must stay LENSIQ (no lq-ft)");
});

test("B8 kiosk and print use the cream icon; screen uses night", () => {
  const b = B();
  assert.equal(b.iconVariant(true), "cream");
  assert.equal(b.iconVariant(false), "night");
  const scr = Array.from(b.iconSources(false), s => ({ media: s.media || "", srcset: s.srcset }));
  const pi = scr.findIndex(s => /print/.test(s.media)), si = scr.findIndex(s => !s.media);
  assert.ok(pi >= 0 && si > pi, "a print source before the screen source: " + JSON.stringify(scr));
  assert.ok(scr.filter(s => /print/.test(s.media)).every(s => /cream/.test(s.srcset)), "print = cream");
  assert.ok(scr.filter(s => !s.media).every(s => /night/.test(s.srcset)), "screen = night");
  const k = Array.from(b.iconSources(true), s => s.srcset);
  assert.ok(k.length > 0 && k.every(s => /cream/.test(s)), "kiosk = cream only: " + k);
});

test("B9 paintCard: header mark area only, one text = brand name, mascot only with an image, balanced state", () => {
  const b = B();
  const fake = () => {
    const c = { calls: [], depth: 0, max: 0 };
    const box = (n, x, y, w, h) => c.calls.push({ n, x, y, w, h });
    Object.assign(c, {
      save() { c.depth++; }, restore() { c.depth--; },
      fillRect: (x, y, w, h) => box("rect", x, y, w, h), clearRect: (x, y, w, h) => box("rect", x, y, w, h),
      drawImage(img, ...a) { const [x, y, w, h] = a.length >= 8 ? a.slice(4) : a; box("img", x, y, w, h); },
      fillText(t, x, y) { c.calls.push({ n: "text", t, x, y }); }, strokeText(t, x, y) { c.calls.push({ n: "text", t, x, y }); },
      measureText: t => ({ width: String(t).length * 20 }),
      createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
      beginPath() {}, closePath() {}, arc() {}, rect: (x, y, w, h) => box("rect", x, y, w, h), roundRect: (x, y, w, h) => box("rect", x, y, w, h),
      fill() {}, stroke() {}, clip() {}, moveTo() {}, lineTo() {}, translate() {}, scale() {}
    });
    return c;
  };
  const img = { complete: true, naturalWidth: 192, naturalHeight: 192, width: 192, height: 192 };
  for (const [l, want] of [["th", "ฝากดวง"], ["en", "FakDuang"], ["zh", "FakDuang"]]) {
    for (const withImg of [true, false]) {
      const c = fake();
      b.paintCard(c, 1080, 1350, withImg ? img : null, l);
      assert.equal(c.depth, 0, "save / restore balanced");
      const texts = c.calls.filter(x => x.n === "text");
      assert.deepEqual(Array.from(texts, x => x.t), [want], l + " text");
      const imgs = c.calls.filter(x => x.n === "img");
      assert.equal(imgs.length, withImg ? 1 : 0, l + " mascot drawn only with an image");
      for (const x of c.calls) {
        if (x.n === "text") { assert.ok(x.x >= 40 && x.x <= 600 && x.y >= 40 && x.y <= 150, "text inside the header: " + JSON.stringify(x)); continue; }
        assert.ok(x.x >= 40 && x.y >= 40 && x.x + x.w <= 600 && x.y + x.h <= 150, x.n + " inside the header mark area: " + JSON.stringify(x));
      }
    }
  }
  const c = fake();
  b.paintCard(c, 1080, 1350, { complete: false, naturalWidth: 0 }, "th");
  assert.equal(c.calls.filter(x => x.n === "img").length, 0, "an image not loaded yet is not drawn");
});

test("B10 no price / currency / buy-sell words; KINDS covers hub, sheet, ritual, result, logo", () => {
  const b = B();
  const words = JSON.stringify(b.TEXT) + JSON.stringify(b.NAMES);
  assert.ok(!/บาท|฿|\$|€|ราคา|price|元|价格|ซื้อ|ขาย|\bbuy\b|\bsell\b|买入|卖出/i.test(words), "no price / buy-sell words: " + words);
  for (const k of ["hub", "sheet", "ritual", "result", "logo"]) assert.ok(b.KINDS[k] > 0 && b.KINDS[k] <= 96, "KINDS." + k + " css px");
});
