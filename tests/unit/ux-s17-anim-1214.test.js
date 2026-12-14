// tests/unit/ux-s17-anim-1214.test.js — UX round slot S17 (owner entries 130 + 134, 2026-12-14): the mascot animations of
// ~/Desktop/LENSIQ-review/ux/gif/ (6 frames x 512 px; GIF ~750 KB, WebP ~1.3 MB each) re-encoded SMALL by tools/ux-images.py
// --anim (one animated WebP per animation, 128 px = 2 x the 56 px ritual / hub mascot box, finite loop count) into art/ux/ +
// art/ux/manifest.json (class AN, codes AN01-AN06 in the owner's order: breathe, cheer, shuffle, think, wave, siamsi), and played
// by lensiq-ux-art.js behind the SAME OFF UX switch (window.LQUX.on()) only while a state lasts:
//   ritual (S2 dialog.lqr, step art of lensiq-ux-ritual.js): glow (ตั้งจิต) = think AN04 · cards (shuffle) = shuffle AN03 ·
//   tiles / grid (lek7) = think AN04 · open (เปิด, ritual done) = cheer AN02 · cup / stick / card = nothing (still pose)
//   hub (fortune.html, only with the art preview flag): wave AN05 once (hello)
// NOT encoded: AN01 breathe (it shows พี่ฮู้ — hoodie, no glasses — the ฝากใจ mascot; fortune pages show หมอฮู้ only: owner
// decision) and AN06 siamsi (siamsi.gif decodes to black silhouettes in all 6 frames and has no frame PNGs: owner re-export).
// The still pose stays the fallback: the animation is a background of the existing <picture> and the still <img> is hidden only
// once the animated file has loaded; prefers-reduced-motion / hidden tab / crisis / calm / print = the still, never animated.
// Written and locked BEFORE the code (~/LENSIQ-field/evals/ux-s17-anim-1214/). Unit tests only (no new e2e file: Chrome shards
// are near their 50-min ceiling). Fails on origin/main cf462fc3 (no AN code, no --anim, no ANIM table).
//   A1 the encoder: ux-images.py knows the AN class (klass("AN02") = "AN"), ANIM codes -> source names, the 128 px step, finite
//      loops, the --anim mode, the two skipped codes with their reason; the status tool keeps AN codes when it prunes
//   A2 manifest AN02-AN05: class / name / one animated WebP 128x128 each (RIFF parse: VP8X animation flag, ANIM loop count = the
//      manifest loop, never 0 = forever, 6 ANMF frames of 120 ms), file bytes = manifest bytes, <= 28 000 each, AN total
//      <= 100 000; sources pinned (sha256 of the 6 frame PNGs in order); AN01 / AN06 absent; no GIF / AVIF animation in art/ux/
//   A3 lensiq-ux-art.js tables: ANIM = manifest (generated block), animSrc() / animMs() from it only, ANIM codes never in WIRED /
//      DECK (the static wiring and the board table stay as they are), ANIM_STEP / ANIM_HUB mapping exact and every step key a real
//      step art of lensiq-ux-ritual.js; animFor(); animOk() false on reduced motion, hidden tab, crisis, calm; every animation
//      ends within 3 000 ms (a ritual step lasts 2 500-3 500 ms; the kiosk never loops forever)
//   A4 page behaviour (fake DOM): the file is asked for only when its state starts; the still <img> is hidden only after it has
//      loaded; it stops by itself after animMs(), on the next step, when the tab is hidden; reduced motion / crisis / OFF = no
//      request at all; the hub waves only with the art preview flag; siamsi steps stay still
//   A5 CSS and markup: decorative (aria-hidden picture of S7, no new text), crisis / calm / print / reduced-motion rules put the
//      still back; no page, no other script names an AN file; lensiq-ux.js, nav.js, build-site untouched by this slot
// RELOCK 1 (2026-12-14, found on the first run against the code, BEFORE the code commit; ~/LENSIQ-field/evals/ux-s17-anim-1214/
// relock1/): test fault only — page() took "on" from a destructuring default, so { on: undefined } (meant: no window.LQUX) ran
// with the switch ON and A4b failed on a correct module. "on" is now read with "on" in opts. Same cases, same assertions.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const MAN = () => JSON.parse(read("art/ux/manifest.json"));
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

const CODES = { AN02: "cheer", AN03: "shuffle", AN04: "think", AN05: "wave" };
// sha256 of the six frame PNGs <name>-f1.png ... -f6.png concatenated in order (ux/gif/, landed 2026-12-14 08:25-08:38)
const SRC = {
  AN02: "c51dff46a4b35020ef5004a73ffee14b7a4fb14de1bfb6320361a2f294ad514f",
  AN03: "e5644feab14718cabba1e378090be59d7fd584d92a80f037399116d96f76947a",
  AN04: "f97631f8a7bec5a7d96ecb7e97bcbb0463f3ec947cb4867e13a4a0fafa14eb52",
  AN05: "f928b3cdf75b56ad771e57e7765995219c4d17b4f76b769252fd0c9797d5da25"
};
const STEP = { "lqr-glow": "AN04", "lqr-cards": "AN03", "lqr-tiles": "AN04", "lqr-grid": "AN04", "lqr-open": "AN02" };

/* ---------- a small fake page: enough DOM for lensiq-ux-art.js on a fortune page ---------- */
function el(cls = "", extra = {}) {
  const attrs = new Map(), classes = new Set(String(cls).split(/\s+/).filter(Boolean)), style = new Map();
  const n = {
    nodeType: 1, parentElement: null, parentNode: null, attrs, style: {
      setProperty: (k, v) => style.set(k, String(v)), removeProperty: k => style.delete(k), getPropertyValue: k => style.get(k) || "",
      get map() { return style; }
    },
    get className() { return [...classes].join(" "); },
    classList: { contains: c => classes.has(c), add: c => classes.add(c), remove: c => classes.delete(c) },
    getAttribute: k => (attrs.has(k) ? attrs.get(k) : null), setAttribute: (k, v) => attrs.set(k, String(v)),
    hasAttribute: k => attrs.has(k), removeAttribute: k => attrs.delete(k),
    appendChild(c) { return c; }, insertBefore(c) { return c; }, removeChild(c) { return c; }, replaceChild(c) { return c; },
    addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getClientRects: () => [{}], firstChild: null
  };
  return Object.assign(n, extra);
}
function page(opts = {}) {
  // "on" given as undefined = no window.LQUX at all (a destructuring default would turn it into true: relock 1)
  const on = "on" in opts ? opts.on : true;
  const { pathname = "/tarot.html", search = "", reduced = false, hidden = false, crisis = false, art = "lqr-cards", dialog = true,
    hub = false } = opts;
  const rec = { images: [], timers: [], now: 0, docListeners: {}, mm: [] };
  const H = el("lq-ft lq-ft-read");
  if (crisis) H.setAttribute("data-lq-crisis", "1");
  const pic = el("lqb-pic lqb-ritual lqb-m"); pic.setAttribute("data-lqb", "ritual"); pic.setAttribute("aria-hidden", "true");
  let stepArt = el(art);
  const dlg = el("lqr", { querySelector: s => (s === ".lqb-ritual" ? pic : s === ".lqr-art > div" ? stepArt
    : s === ".lqr-cards,.lqr-card" ? (/lqr-cards?\b/.test(stepArt.className) ? stepArt : null) : null) });
  const hp = el("lqb-pic lqb-hubpic lqb-m");
  const hubEl = el("", { querySelector: s => (s === '[data-lqb="hub"] picture' ? hp : null) });
  const doc = {
    readyState: "complete", currentScript: null, documentElement: H, head: el(), body: el(), hidden, visibilityState: hidden ? "hidden" : "visible",
    createElement: () => el(), createTextNode: t => ({ t }), getElementById: id => (id === "lqUxHub" && hub ? hubEl : null),
    querySelector: () => null, querySelectorAll: s => (s === "dialog.lqr" && dialog ? [dlg] : []),
    addEventListener(t, f) { (rec.docListeners[t] = rec.docListeners[t] || []).push(f); }
  };
  const win = { listeners: 0, addEventListener() { win.listeners++; } };
  if (on !== undefined) win.LQUX = { on: () => on };
  let id = 0;
  const ctx = {
    window: win, console, Promise, document: doc, location: { pathname, search, hostname: "localhost" },
    localStorage: { getItem: () => null, setItem() { throw new Error("no storage write"); }, removeItem() {} },
    setTimeout: (f, ms) => { rec.timers.push({ id: ++id, at: rec.now + (ms || 0), f }); return id; },
    clearTimeout: i => { rec.timers = rec.timers.filter(t => t.id !== i); },
    MutationObserver: function (cb) { rec.mo = cb; this.observe = () => {}; this.disconnect = () => {}; },
    matchMedia: q => { const m = { media: q, matches: /reduce/.test(q) ? reduced : false, addEventListener(t, f) { rec.mm.push(f); } }; return m; },
    Image: function () { const i = { src: "", onload: null, onerror: null, decoding: "" }; rec.images.push(i); return i; }
  };
  Object.assign(win, { document: doc, location: ctx.location, localStorage: ctx.localStorage, MutationObserver: ctx.MutationObserver,
    matchMedia: ctx.matchMedia, Image: ctx.Image, setTimeout: ctx.setTimeout, clearTimeout: ctx.clearTimeout });
  vm.createContext(ctx);
  vm.runInContext(read("lensiq-ux-art.js"), ctx);
  const advance = ms => {
    rec.now += ms;
    for (;;) {
      const due = rec.timers.filter(t => t.at <= rec.now).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!due) break;
      rec.timers = rec.timers.filter(t => t !== due); due.f();
    }
  };
  const step = cls => { stepArt = el(cls); if (rec.mo) rec.mo([{ type: "childList", addedNodes: [stepArt], target: dlg }]); advance(60); };
  const fire = t => (rec.docListeners[t] || []).forEach(f => f({ type: t }));
  return { rec, win, doc, H, pic, hp, advance, step, fire, art: () => stepArt, LQArt: win.LQArt };
}
const bgOf = p => p.style.getPropertyValue("background-image");
const A = () => page({ dialog: false }).LQArt;

/** chunks of a RIFF WebP file */
function webp(buf) {
  assert.equal(buf.toString("ascii", 0, 4), "RIFF"); assert.equal(buf.toString("ascii", 8, 12), "WEBP");
  assert.equal(buf.readUInt32LE(4) + 8, buf.length, "RIFF size");
  const out = [];
  for (let o = 12; o + 8 <= buf.length;) {
    const id = buf.toString("ascii", o, o + 4), n = buf.readUInt32LE(o + 4);
    out.push({ id, data: buf.subarray(o + 8, o + 8 + n) });
    o += 8 + n + (n & 1);
  }
  return out;
}

test("A1 the encoder knows the AN class, its sources, its step and loops; the status tool keeps AN codes", () => {
  const py = read("tools/ux-images.py");
  assert.match(py, /^ANIM = \{"AN01": "breathe", "AN02": "cheer", "AN03": "shuffle", "AN04": "think", "AN05": "wave", "AN06": "siamsi"\}$/m, "ANIM codes");
  assert.match(py, /^ANIM_STEP = 128$/m, "one 128 px step (2 x the 56 px mascot box)");
  assert.match(py, /^ANIM_LOOP = \{"AN02": 3, "AN03": 4, "AN04": 4, "AN05": 3\}$/m, "finite loops per code");
  assert.match(py, /^ANIM_SKIP = \{/m, "skipped codes listed");
  assert.match(py, /"AN01": "[^"\n]*(P'Hoo|พี่ฮู้)[^"\n]*"/, "AN01 skip reason names พี่ฮู้");
  assert.match(py, /"AN06": "[^"\n]*(black|ดำ)[^"\n]*"/, "AN06 skip reason: black silhouettes");
  assert.match(py, /ap\.add_argument\("--anim"/, "--anim mode");
  assert.match(py, /ANIM:BEGIN/, "writes the ANIM block of lensiq-ux-art.js");
  assert.match(py, /^SET4 = \("AP", "LK", "FS", "EB", "SM", "DY", "BD"\)$/m, "SET4 unchanged");
  assert.match(py, /^def klass\(code\):\n[\s\S]{0,400}?"AN"/m, "klass() knows AN");
  const st = read("tools/ux-image-status.py");
  assert.match(st, /^ANIM_CLASSES = \{"AN"\}$/m, "status tool: AN class");
  assert.match(st, /def animable\(code/, "status tool: animable()");
  assert.match(st, /keep = \{[^}]*animable\(c/, "prune keeps AN codes");
});

test("A2 manifest AN02-AN05: one small animated WebP each, finite loop, pinned sources; AN01 / AN06 absent", () => {
  const m = MAN();
  let total = 0;
  for (const [code, name] of Object.entries(CODES)) {
    const e = m.codes[code];
    assert.ok(e, code + " in the manifest");
    assert.equal(e.class, "AN", code + " class");
    assert.equal(e.name, "mor-hoo-" + code.toLowerCase(), code + " name");
    assert.equal(e.transparent, true); assert.equal(e.approved, true);
    assert.equal(e.frames, 6, code + " frames"); assert.equal(e.frame_ms, 120, code + " frame ms");
    assert.ok(Number.isInteger(e.loop) && e.loop >= 1 && e.loop <= 5, code + " loop " + e.loop);
    assert.equal(e.src.sha256, SRC[code], code + " source frames (" + name + ")");
    assert.deepEqual(e.src.px, [512, 512]);
    assert.equal(e.files.length, 1, code + " one file");
    const f = e.files[0];
    assert.deepEqual({ path: f.path, fmt: f.fmt, size: f.size, px: f.px },
      { path: "art/ux/mor-hoo-" + code.toLowerCase() + "-128.webp", fmt: "webp", size: 128, px: [128, 128] }, code + " file");
    const buf = fs.readFileSync(path.join(ROOT, f.path));
    assert.equal(buf.length, f.bytes, f.path + " bytes as in the manifest");
    assert.equal(e.bytes, f.bytes, code + " bytes");
    assert.ok(f.bytes <= 28000, f.path + " " + f.bytes + " > 28 000");
    total += f.bytes;
    const ch = webp(buf), x = ch[0];
    assert.equal(x.id, "VP8X", f.path + " extended format");
    assert.ok(x.data[0] & 0x02, f.path + " animation flag");
    assert.equal(1 + x.data.readUIntLE(4, 3), 128, "canvas width"); assert.equal(1 + x.data.readUIntLE(7, 3), 128, "canvas height");
    const anim = ch.find(c => c.id === "ANIM");
    assert.ok(anim, f.path + " ANIM chunk");
    assert.equal(anim.data.readUInt16LE(4), e.loop, f.path + " loop count = manifest (never 0 = forever)");
    const frames = ch.filter(c => c.id === "ANMF");
    assert.equal(frames.length, 6, f.path + " frames");
    for (const fr of frames) assert.equal(fr.data.readUIntLE(12, 3), 120, f.path + " frame duration");
  }
  assert.ok(total <= 100000, "AN total " + total);
  for (const c of ["AN01", "AN06"]) assert.equal(has(m.codes, c), false, c + " not encoded");
  for (const f of fs.readdirSync(path.join(ROOT, "art/ux"))) assert.doesNotMatch(f, /\.gif$|-an\d\d-\d+\.avif$/, "no GIF / AVIF animation: " + f);
});

test("A3 tables: ANIM = manifest, ANIM codes outside WIRED / DECK, step mapping, animFor(), animOk(), short", () => {
  const a = A(), m = MAN();
  assert.deepEqual(Object.keys(a.ANIM).sort(), Object.keys(CODES));
  for (const [code, row] of Object.entries(a.ANIM)) {
    const e = m.codes[code];
    assert.deepEqual(Array.from(row), [e.name, 128, e.frames, e.frame_ms, e.loop], code + " row");
    assert.equal(a.animSrc(code), e.files[0].path, code + " animSrc");
    assert.equal(a.animSrc(code.toLowerCase()), e.files[0].path, code + " animSrc (case)");
    assert.equal(a.animMs(code), e.frames * e.frame_ms * e.loop, code + " animMs");
    assert.ok(a.animMs(code) > 0 && a.animMs(code) <= 3000, code + " ends within 3 s: " + a.animMs(code));
    assert.equal(has(a.WIRED, code), false, code + " not in WIRED");
    assert.equal(has(a.DECK, code), false, code + " not in DECK");
  }
  for (const c of ["AN01", "AN06", "P10", "", null, "T00"]) { assert.equal(a.animSrc(c), "", "animSrc " + c); assert.equal(a.animMs(c), 0, "animMs " + c); }
  assert.deepEqual({ ...a.ANIM_STEP }, STEP);
  assert.equal(a.ANIM_HUB, "AN05");
  const R = require(path.join(ROOT, "lensiq-ux-ritual.js"));
  const arts = new Set(Object.values(R.KINDS).flatMap(k => k.art.map(x => "lqr-" + x)));
  for (const k of Object.keys(STEP)) assert.ok(arts.has(k), k + " is a step art of the ritual");
  for (const k of arts) if (!has(STEP, k)) assert.ok(["lqr-cup", "lqr-stick", "lqr-card"].includes(k), k + " unmapped on purpose");
  assert.equal(a.animFor("lqr-cards"), "AN03");
  assert.equal(a.animFor("x lqr-open y"), "AN02");
  assert.equal(a.animFor("lqr-glow"), "AN04");
  for (const c of ["lqr-cup", "lqr-stick", "lqr-card", "", "hub", null]) assert.equal(a.animFor(c), "", "animFor " + c);
  const ok = { reduced: false, hidden: false, crisis: false, calm: false };
  assert.equal(a.animOk(ok), true);
  for (const k of Object.keys(ok)) assert.equal(a.animOk({ ...ok, [k]: true }), false, "animOk with " + k);
  assert.equal(a.animOk(null), false);
});

test("A4 page: asked for only when the state starts; still until loaded; stops by itself, on the next step, on a hidden tab", () => {
  const p = page();
  assert.equal(p.rec.images.length, 1, "one probe for the shuffle step");
  const u3 = "art/ux/mor-hoo-an03-128.webp";
  assert.equal(p.rec.images[0].src, u3);
  assert.equal(p.pic.classList.contains("lqa-anim"), false, "still <img> kept until the animation has loaded");
  assert.equal(bgOf(p.pic), "");
  p.rec.images[0].onload();
  assert.equal(p.pic.classList.contains("lqa-anim"), true, "playing");
  assert.match(bgOf(p.pic), /art\/ux\/mor-hoo-an03-128\.webp/);
  p.advance(p.LQArt.animMs("AN03") + 1);
  assert.equal(p.pic.classList.contains("lqa-anim"), false, "stopped by itself after animMs");
  assert.equal(bgOf(p.pic), "", "background gone");
  // same step again (another mutation): no second request
  if (p.rec.mo) p.rec.mo([{ type: "childList", addedNodes: [el("x")], target: p.doc.body }]);
  p.advance(60);
  assert.equal(p.rec.images.length, 1, "a step plays once");
  // next step: ritual done -> cheer
  p.step("lqr-open");
  assert.equal(p.rec.images.length, 2);
  assert.equal(p.rec.images[1].src, "art/ux/mor-hoo-an02-128.webp");
  p.rec.images[1].onload();
  assert.equal(p.pic.classList.contains("lqa-anim"), true);
  // a step change while playing stops it first
  p.step("lqr-glow");
  assert.equal(p.rec.images[2].src, "art/ux/mor-hoo-an04-128.webp");
  assert.equal(p.pic.classList.contains("lqa-anim"), false, "old animation stopped on the next step");
  p.rec.images[2].onload();
  assert.equal(p.pic.classList.contains("lqa-anim"), true);
  // tab hidden: back to the still
  p.doc.hidden = true; p.doc.visibilityState = "hidden"; p.fire("visibilitychange");
  assert.equal(p.pic.classList.contains("lqa-anim"), false, "hidden tab: still");
  assert.equal(bgOf(p.pic), "");
  // a probe that loads after the tab was hidden does not start
  p.doc.hidden = false; p.doc.visibilityState = "visible";
  p.step("lqr-cards");
  p.doc.hidden = true; p.doc.visibilityState = "hidden";
  p.rec.images[3].onload();
  assert.equal(p.pic.classList.contains("lqa-anim"), false, "never starts on a hidden tab");
  // a failed file keeps the still
  p.doc.hidden = false; p.doc.visibilityState = "visible";
  p.step("lqr-tiles");
  p.rec.images[4].onerror();
  assert.equal(p.pic.classList.contains("lqa-anim"), false, "error: still");
  // siamsi steps: no animation file (AN06 not encoded)
  const n = p.rec.images.length;
  p.step("lqr-cup"); p.step("lqr-stick"); p.step("lqr-card");
  assert.equal(p.rec.images.length, n, "siamsi / daily pick steps stay still");
});

test("A4b reduced motion, crisis, calm, switch OFF: no request at all; hub waves only with the preview flag", () => {
  for (const o of [{ reduced: true }, { crisis: true }, { hidden: true }, { on: false }, { on: undefined }]) {
    const p = page(o);
    assert.equal(p.rec.images.length, 0, "no request with " + JSON.stringify(o));
    assert.equal(p.pic.classList.contains("lqa-anim"), false);
    assert.equal(bgOf(p.pic), "");
  }
  const c = page({ dialog: true });
  c.H.setAttribute("data-lq-calm", "1");
  c.step("lqr-open");
  assert.equal(c.rec.images.length, 1, "calm: the open step asks for nothing");
  // reduced motion switched on while playing: still
  const r = page();
  r.rec.images[0].onload();
  assert.equal(r.pic.classList.contains("lqa-anim"), true);
  assert.ok(r.rec.mm.length >= 1, "listens to the reduced-motion setting");
  r.rec.mm.forEach(f => f({ matches: true }));
  assert.equal(r.pic.classList.contains("lqa-anim"), false, "reduced motion turned on: still");
  // hub: wave once with ?art=1, nothing without the flag
  const h = page({ pathname: "/fortune.html", search: "?dev=1&art=1", dialog: false, hub: true });
  assert.deepEqual(h.rec.images.map(i => i.src), ["art/ux/mor-hoo-an05-128.webp"], "hub hello: wave");
  h.rec.images[0].onload();
  assert.equal(h.hp.classList.contains("lqa-anim"), true);
  h.advance(h.LQArt.animMs("AN05") + 1);
  assert.equal(h.hp.classList.contains("lqa-anim"), false, "the wave ends (no endless loop on an idle kiosk hub)");
  if (h.rec.mo) h.rec.mo([{ type: "childList", addedNodes: [el("x")], target: h.doc.body }]);
  h.advance(60);
  assert.equal(h.rec.images.length, 1, "waves once");
  const h0 = page({ pathname: "/fortune.html", search: "?dev=1", dialog: false, hub: true });
  assert.equal(h0.rec.images.length, 0, "hub without the art flag: nothing (S7 X2)");
});

test("A5 CSS and markup: still back in crisis / calm / print / reduced motion; nothing else names an AN file", () => {
  const raw = read("lensiq-ux-art.js"), src = raw.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  assert.match(src, /\.lqa-anim\{[^}]*background-size:contain/, "animation drawn as a contained background");
  assert.match(src, /\.lqa-anim img\{opacity:0\}/, "still hidden only while playing");
  assert.match(src, /html\[data-lq-crisis\] \.lqa-anim[^{]*\{background-image:none!important\}/, "crisis: no animation");
  assert.match(src, /html\[data-lq-calm\] \.lqa-anim/, "calm: no animation");
  assert.match(src, /@media print\{\.lqa-anim\{background-image:none!important\}/, "print: no animation");
  assert.match(src, /@media \(prefers-reduced-motion:reduce\)\{\.lqa-anim\{background-image:none!important\}/, "reduced motion (CSS too)");
  assert.doesNotMatch(raw, /[฀-๿]/, "no Thai in the module"); assert.doesNotMatch(raw, /[一-鿿]/, "no CJK");
  for (const f of fs.readdirSync(ROOT).filter(n => /\.(html|js|css|mjs)$/.test(n))) {
    if (f === "lensiq-ux-art.js") continue;
    assert.doesNotMatch(read(f), /mor-hoo-an\d|\bAN0[1-6]\b/, f + " names an animation");
  }
  // no new module: the animations live in lensiq-ux-art.js (MODULES names checked without their ?v, which another slot bumps)
  const mods = /var MODULES = \[([^\]]*)\]/.exec(read("lensiq-ux.js"));
  assert.deepEqual([...mods[1].matchAll(/"([^"?]+)(\?v=\d+)?"/g)].map(x => x[1]), ["lensiq-ux-brand.js", "lensiq-ux-result.js",
    "lensiq-ux-ritual.js", "lensiq-ux-today.js", "lensiq-ux-biz.js", "lensiq-ux-art.js", "lensiq-ux-deck.js"], "MODULES names");
});
