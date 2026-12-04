"use strict";
// tests/unit/palm-s2-split.test.js — palm reading, acceptance criterion S2 (docs/acceptance/fortune-pages.md row S; README S2: first
// usable control <= 8 s on the docs/SPEED.md profile). Owner entry 74 item 3, branch fortune-s2-palm-1205. Written BEFORE the product
// change (fails on main 97239324). Locked: evals-locks/palm-s2-split.sha256 (field copy ~/LENSIQ-field/evals/palm-s2-split/).
// Measured before (tools/fortune-s2.mjs, median of 3, branch fortune-s2-speed): first usable control 7,980-8,028 ms against 8,000 ms.
// The page is bound by the bytes and the script the parser runs before DOMContentLoaded on Fast 3G with a 4x slower CPU.
// Split: the photo-analysis half of PalmCore (image filters, line tracing, line classes, reading, FortuneAI facts, mounts, two-hand
// comparison) leaves palm.js for palm-analysis.js, which palm.js fetches after DOMContentLoaded (deps()), like palm-kb.js and
// fortune-ai.js. Nothing a reading says changes; the crisis scripts keep their tags and their order.
// Guards (the timing itself is measured by the locked harness tools/fortune-s2.mjs; tests/unit/palm-s2-load.test.js still applies):
//   1. palm.html: the script tags are those of main 97239324, in the same order, all parser-run except the three text/lq-lazy files
//      (crisis order untouched); palm-analysis.js is not a script or preload tag (the first control does not wait for it);
//   2. palm.js loads palm-analysis.js itself, by one literal URL (so the crisis price scan's page-script walk still reads its text), from
//      deps() after DOMContentLoaded; the same URL everywhere in the repo; the read button and processImage() already wait for deps();
//   3. the crisis price scan's walk (crisis-escape-guard-lib pageScriptsAll) of palm.html includes palm-analysis.js;
//   4. Node: require("palm.js") still gives the whole PalmCore API (the 77 names of main 97239324);
//   5. browser order (no require): palm.js alone has the camera half and no analyze(); after palm-analysis.js runs, PalmCore has the
//      full API and analyze / buildFacts / buildComparison give exactly the Node results for the same synthetic hands;
//   6. the source rules other tests apply to palm.js hold for palm-analysis.js too (no Math.random, no regenerate(), no KB.sources,
//      no palm.conf.* badge, no "palm.howTo" text);
//   7. size: palm.js and palm-analysis.js are each under the 1500-code-line default (eslint max-lines), so palm.js leaves SIZE_CAPS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const exists = f => fs.existsSync(path.join(ROOT, f));
const code = src => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
const base = s => s.split("?")[0];
const NEW = "palm-analysis.js";

const MAIN_ORDER = ["lensiq-busy.js", "nav.js", "i18n/zh-fortune.js", "i18n/zh-fortune-palm.js", "i18n/zh-kb-palm.js", "lensiq-config.js",
  "lensiq-track.js", "lensiq-crashguard.js", "lensiq-camera.js", "lensiq-detect.js", "fortune-straight.js", "lensiq-thai-canon.js",
  "fortune-read.js", "lensiq-helpline.js", "fortune-crisis.js", "lensiq-capture-hint.js", "palm-handmodel.js", "palm.js",
  "palm-switch-loader.js", "palm-kb.js", "fortune-ai.js", "vendor/face-api.js"];
const LAZY = ["palm-kb.js", "fortune-ai.js", "vendor/face-api.js"];
const API = ["CANON", "DET", "ELEMENTS", "GUIDE_C", "GUIDE_HAND", "LINE_IDS", "LINE_MIN_CONF", "LM", "LT", "MOUNT_IDS", "NORMS", "TAP_ORDER",
  "TEMPLATES", "TOPIC_IDS", "TRACE", "TRACE_LOW", "addStat", "analyze", "analyzeStrength", "angleBetween", "buildComparison", "buildFacts",
  "buildReading", "classifyLines", "compareHands", "decodePalms", "detectLines", "dist", "estimateMounts", "fateUserNone", "fingerCat",
  "fingerDom", "fingerZ", "fitScore", "flipSide", "gaussBlur", "grayFrom", "guessSide", "guideTemplate", "handBox", "handChirality",
  "handContour", "handElement", "handFromLandmarks", "handFromTaps", "iou", "landmarksRoi", "lerp", "letterbox", "lineRead", "localContrast",
  "measureHand", "measureLine", "nms", "palmFrame", "palmRoi", "pickHand", "pinkyCat", "projectLandmarks", "resample", "resolveSide",
  "ridgeFilter", "roiCropMatrix", "round", "sample", "setKB", "skinMask", "snapTrace", "spline", "spreadCat", "ssdAnchors", "synthHand",
  "thumbAngleCat", "thumbCat", "traceAlong", "unletterbox"];
const MOVED = ["analyze", "buildFacts", "buildReading", "classifyLines", "detectLines", "grayFrom", "ridgeFilter", "estimateMounts", "buildComparison"];

test("palm.html: 1. script tags and order as on main (crisis order untouched); palm-analysis.js is not a tag", () => {
  const html = read("palm.html");
  const tags = [...html.matchAll(/<script\b([^>]*)><\/script>/g)].map(m => ({ attrs: m[1], src: (/\ssrc="([^"]+)"/.exec(m[1]) || [])[1] })).filter(t => t.src);
  assert.deepEqual(tags.map(t => base(t.src)), MAIN_ORDER);
  for (const t of tags) {
    if (LAZY.includes(base(t.src))) assert.match(t.attrs, /type="text\/lq-lazy"/, t.src);
    else assert.ok(!/\stype=|\s(async|defer)\b/.test(t.attrs), "parser-run tag expected: " + t.src);
  }
  assert.ok(!html.includes(NEW), "palm.html names palm-analysis.js (a tag or preload would make the first control wait for it)");
});

test("palm.js: 2. loads palm-analysis.js itself from deps(), by one literal URL used everywhere", () => {
  assert.ok(exists(NEW), NEW + " exists");
  const c = code(read("palm.js"));
  const urls = new Set();
  const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
    const rel = d ? d + "/" + e.name : e.name;
    if (e.isDirectory()) { if (!/^(node_modules|\.git|vendor|tests|docs|backend)$/.test(e.name)) walk(rel); }
    else if (/\.(js|html|mjs)$/.test(e.name)) for (const m of read(rel).matchAll(/palm-analysis\.js(\?v=\d+)?/g)) urls.add(m[0]);
  } };
  walk("");
  assert.equal(urls.size, 1, "one palm-analysis.js URL in the site: " + [...urls].join(", "));
  const url = [...urls][0];
  assert.match(url, /\?v=\d+$/, "versioned URL");
  assert.ok(c.includes('"' + url + '"'), "palm.js names " + url + " as a string literal");
  const d = c.slice(c.indexOf("function deps("));
  const body = d.slice(0, d.indexOf("return depsP;"));
  assert.ok(/DOMContentLoaded|domReady/.test(body), "deps() waits for DOMContentLoaded");
  assert.ok(/analysisDep\(\)|palm-analysis/.test(body), "deps() loads palm-analysis.js");
  const rd = c.slice(c.indexOf("function readNow"));
  assert.ok(/!PC\.analyze/.test(rd.slice(0, 400)), "readNow() waits for deps() while PalmCore.analyze is not there yet");
});

test("crisis price scan: 3. the page-script walk of palm.html reads palm-analysis.js", () => {
  const L = require("./crisis-escape-guard-lib.cjs");
  assert.ok(L.pageScriptsAll(ROOT, read("palm.html")).includes(NEW));
});

test("Node: 4. require('palm.js') still gives the whole PalmCore API", () => {
  const PC = require(path.join(ROOT, "palm.js"));
  for (const k of API) assert.ok(k in PC, "PalmCore." + k);
  for (const k of MOVED) assert.equal(typeof PC[k], "function", "PalmCore." + k);
});

/** run palm.js (and optionally palm-analysis.js) the way palm.html does: no require, no module, window = the global */
function browserCore(withAnalysis) {
  const ctx = { console, Math, JSON, Float32Array, Uint8Array, Int32Array, Array, Object, Number, String, Date };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ["palm-kb.js", "palm-handmodel.js", "lensiq-track.js", "palm.js"].concat(withAnalysis ? [NEW] : [])) {
    vm.runInContext(read(f), ctx, { filename: f });
  }
  return ctx;
}

test("browser order: 5. palm.js alone has no analyze(); with palm-analysis.js the results equal Node's", () => {
  const alone = browserCore(false);
  assert.ok(alone.PalmCore && typeof alone.PalmCore.guideTemplate === "function", "camera half in palm.js");
  assert.equal(alone.PalmCore.analyze, undefined, "analyze() is in palm-analysis.js");
  const ctx = browserCore(true);
  for (const k of API) assert.ok(k in ctx.PalmCore, "PalmCore." + k + " after palm-analysis.js");
  const PC = require(path.join(ROOT, "palm.js"));
  const run = (P) => {
    const out = [];
    for (const [side, sc] of [["left", 1], ["right", 1.15]]) {
      const h = P.handFromLandmarks(P.synthHand({ x: 100, y: 80, w: 300 * sc, h: 420 * sc }, side));
      const lines = {};
      P.LINE_IDS.forEach(id => { lines[id] = { cp: P.TEMPLATES[id].pts.map(q => [q[0], q[1]]), present: true }; });
      const R = P.analyze({ hand: h, lines, seed: 7, side, isDominant: side === "right" });
      const f = P.buildFacts(R, { topic: "love", side, isDominant: side === "right" });
      out.push({ R: JSON.parse(JSON.stringify(R)), f: JSON.parse(JSON.stringify(f)) });
    }
    const cmp = P.buildComparison(P.analyze({ hand: P.handFromLandmarks(P.synthHand({ x: 0, y: 0, w: 300, h: 420 }, "left")), lines: {}, seed: 1 }),
      P.analyze({ hand: P.handFromLandmarks(P.synthHand({ x: 0, y: 0, w: 330, h: 400 }, "right")), lines: {}, seed: 1 }), { seed: 3 });
    out.push(JSON.parse(JSON.stringify(cmp)));
    return JSON.stringify(out);
  };
  ctx.__run = run;
  const inVm = vm.runInContext("__run(PalmCore)", ctx);
  assert.equal(inVm, run(PC));
});

test("source rules: 6. what other tests check in palm.js holds for palm-analysis.js", () => {
  const s = read(NEW);
  assert.ok(!/Math\.random/.test(s), "Math.random");
  assert.ok(!/\.regenerate\(/.test(s), "regenerate()");
  assert.ok(!/\b(?:KB|K)\.(?:sources|readingSources)\b/.test(s) && !/#\w+Sources\b/.test(s), "source list");
  assert.ok(!/T\("palm\.conf\.(hi|mid|lo)"/.test(s), "palm.conf.* badge");
  assert.doesNotMatch(s, /["']palm\.howTo["']/);
  for (const k of ["faceread.eng.idle", "palm.eng.idle", "studio.js.ready.idle"]) assert.ok(!s.includes('"' + k + '"'), k);
});

test("size: 7. palm.js and palm-analysis.js are under the 1500-code-line default; palm.js has left SIZE_CAPS", async () => {
  const { Linter } = await import("eslint");
  const { SIZE_CAPS, SIZE_DEFAULT } = await import(pathToFileURL(path.join(ROOT, "eslint.config.mjs")).href);
  for (const f of ["palm.js", NEW]) {
    const m = new Linter().verify(read(f), [{ languageOptions: { ecmaVersion: 2024, sourceType: "script" },
      rules: { "max-lines": ["error", { max: 1, skipBlankLines: true, skipComments: true }] } }]).find(x => x.ruleId === "max-lines");
    const n = m ? Number(/\((\d+)\)/.exec(m.message)[1]) : 1;
    assert.ok(n <= SIZE_DEFAULT, f + ": " + n + " code lines");
  }
  assert.ok(!("palm.js" in SIZE_CAPS), "palm.js entry left in SIZE_CAPS");
});
