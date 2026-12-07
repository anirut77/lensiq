"use strict";
// tests/unit/petread-s2-load.test.js — pet reading, acceptance criterion S2 (docs/acceptance/petread.md row S via fortune-pages.md;
// README S2: first contentful paint <= 3 s, first usable control <= 8 s, camera ready <= 15 s on the docs/SPEED.md profile), load
// order of petread.html. Owner inbox entries 86 item 2 / 87 T2, branch pet-face-exam-1206.
// RE-LOCK 1 (phase petread-s2-1207, written and locked BEFORE the product change; the first version is phase petread-s2-1206):
// preloading every script (lock 1206) took the first usable control from 17.2 s to 10.0 s (locked harness tools/petread-s2.mjs,
// ~/LENSIQ-field/evals/petread-90/results/s2-2026-12-06T17-13-09-261Z.json: 10,064 / 10,042 / 10,002 ms, FCP 2,692 ms), still over 8 s.
// fortune-ai.js (0.58 MB, more than half of the page's script bytes) is used only to finish a reading (FortuneAI.renderSections and
// the shared safety check), so it becomes a <script type="text/lq-lazy"> tag that petread.js fetches itself right after
// DOMContentLoaded, as palm.html does since palm-90. What is NOT loosened: every guard of lock 1206 still holds for the parser-run
// scripts (preload of each, one ?v= per file, their order from main ade16a4f with the crisis net before the pet code, nothing async
// or deferred); new guards make the reading wait for fortune-ai.js and never render without it.
// RE-LOCK 2 (relock1/ of phase petread-s2-1207, 2026-12-07, branch health-1207, owner entry 93 item 1 / parked item 34): STRICTER placement
// of the two preloads of the files nav.js injects (lensiq-i18n.js, i18n/zh-common.js with nav.js's ?v=): they must come right BEFORE the
// nav.js tag. After it, nav.js has already inserted both scripts when the parser reaches the preloads, and the cache-disabled S1 measure
// fetched each file twice (31 / 31 requests). Every other guard and every other preload rule is unchanged.
// Guards (structure only; the timing is measured by the locked harness tools/petread-s2.mjs):
//   1. every parser-run script of the <body> (except nav.js itself) and the two files nav.js adds (lensiq-i18n.js and
//      i18n/zh-common.js with nav.js's ?v=) is listed once as <link rel="preload" as="script" href="SAME URL"> in the <body>, before
//      <main; the body scripts' preloads after the nav.js tag, the two nav.js files' preloads right before it (nothing but other
//      preload links between them and the tag); no preload without its parser-run script; no model; fortune-ai.js is not preloaded;
//   2. one ?v= per file across script and preload tags;
//   3. the parser-run tags keep their order from main ade16a4f with fortune-ai.js taken out (crisis net lensiq-helpline.js and
//      fortune-crisis.js before the pet code), none async / defer / typed; fortune-ai.js is named exactly once, as a
//      <script type="text/lq-lazy"> tag after petread.js;
//   4. petread.js loads it itself from that tag (only after DOMContentLoaded, started at once), and read() waits for it: when
//      window.FortuneAI is missing, read() calls deps() and returns BEFORE the crisis check, the compose step or any rendering, then
//      runs again; a failed load ends in the plain message, never in a reading without FortuneAI;
//   5. that message (key pet.err.load) is plain words in TH / EN / ZH, never a file name, the same wording as palm.eng.loadErr.
// RE-LOCK (field petread-s2-1207/relock2/, team T2 2026-12-07, from main 25a45bb9; relock1/ of the same phase is branch
// health-1207's stricter guard 1, not on main yet: the integration keeps both changes, written and locked BEFORE the product change; PARKED-FOR-OWNER 30,
// T1 re-score handoff item 8): guard 4 fixed the order wait -> crisisFirst(), so a Read with crisis words set no crisis flag while
// fortune-ai.js was still on its way (or after it failed). The crisis net (LQFortuneCrisis, fortune-crisis.js) is parser-run and
// needs no fortune-ai.js, so guard 4 now asks for crisisFirst() BEFORE the wait (as palm does); P.compose( and renderSections stay
// after it, so nothing renders without FortuneAI. Behaviour: tests/e2e/pet-crisis-first-1207.e2e.mjs. Guards 1-3 and 5 unchanged.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const html = read("petread.html");
const MODEL_RE = /(\.(onnx|ort|tflite|task|wasm|pb|traineddata)(\?|#|$))|(weights_manifest\.json)|(vendor\/models\/)|(-shard\d+)|(model\.json)|(vendor\/tfjs\/)|(face-api)/i;
const base = s => s.split("?")[0];
const code = src => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");

/** parser-run script order on main ade16a4f, fortune-ai.js taken out (a ?v= may change with its file, the order may not) */
const ORDER = ["lensiq-busy.js", "nav.js", "i18n/zh-fortune.js", "i18n/zh-petread.js", "lensiq-config.js", "lensiq-crashguard.js",
  "lensiq-camhelp.js", "lensiq-thai-canon.js", "fortune-read.js", "lensiq-helpline.js", "fortune-crisis.js", "fortune-straight.js",
  "lensiq-compat-stub.js", "lensiq-pet-kb.js", "lensiq-pet.js", "lensiq-pet-card.js", "petread.js"];

const bodyAt = html.indexOf("<body");
const tags = [...html.matchAll(/<script\b([^>]*)><\/script>/g)].map(m => {
  const attrs = m[1];
  return { at: m.index, attrs, src: (/\ssrc="([^"]+)"/.exec(attrs) || [])[1] || null, type: (/\stype="([^"]+)"/.exec(attrs) || [])[1] || null };
}).filter(t => t.src);
const run = tags.filter(t => !t.type);
const pre = [...html.matchAll(/<link rel="preload" as="script" href="([^"]+)">/g)].map(m => ({ href: m[1], at: m.index }));

test("petread.html: 1. every parser-run body script and nav.js's two files are preloaded once, in <body> before <main (nav.js's two files right before nav.js)", () => {
  const nav = run.find(t => base(t.src) === "nav.js");
  assert.ok(nav && nav.at > bodyAt && nav.src.includes("?"), "nav.js tag with ?v= in <body>");
  const q = nav.src.slice(nav.src.indexOf("?"));
  const injected = ["lensiq-i18n.js" + q, "i18n/zh-common.js" + q];
  const body = run.filter(t => t.at > bodyAt && base(t.src) !== "nav.js").map(t => t.src);
  assert.ok(body.length >= 15, "body scripts found: " + body.length);
  const hrefs = pre.map(p => p.href);
  for (const s of body) assert.ok(hrefs.includes(s), "script not preloaded: " + s);
  for (const s of injected) assert.ok(hrefs.includes(s), "nav.js file not preloaded: " + s);
  const main = html.indexOf("<main");
  for (const p of pre) {
    assert.ok(body.includes(p.href) || injected.includes(p.href), "preload without a matching parser-run script: " + p.href);
    if (injected.includes(p.href)) {
      assert.ok(p.at > bodyAt && p.at < nav.at, "nav.js file preloaded after the nav.js tag (fetched twice): " + p.href);
      assert.match(html.slice(p.at, nav.at), /^(<link rel="preload" as="script" href="[^"]+">\s*)+$/, "only preload links between it and the nav.js tag: " + p.href);
    } else assert.ok(p.at > nav.at, "preload before the nav.js tag: " + p.href);
    assert.ok(main > 0 && p.at < main, "preload after <main: " + p.href);
    assert.ok(!MODEL_RE.test(p.href) && base(p.href) !== "fortune-ai.js", "model or lazy fortune-ai.js preloaded: " + p.href);
  }
  assert.equal(new Set(hrefs).size, hrefs.length, "duplicate preload");
});

test("petread.html: 2. one ?v= per file across script and preload tags", () => {
  const by = new Map();
  for (const u of [...tags.map(t => t.src), ...pre.map(p => p.href)]) {
    const b = base(u);
    if (!by.has(b)) by.set(b, new Set());
    by.get(b).add(u);
  }
  for (const [b, set] of by) assert.equal(set.size, 1, b + " named with more than one URL: " + [...set].join(", "));
});

test("petread.html: 3. parser-run order from main ade16a4f (crisis net before the pet code); fortune-ai.js only as text/lq-lazy after petread.js", () => {
  assert.deepEqual(run.map(t => base(t.src)), ORDER);
  for (const t of run) assert.ok(!/\s(async|defer)\b/.test(t.attrs), "parser-run tag expected: " + t.src);
  const fa = tags.filter(t => base(t.src) === "fortune-ai.js");
  assert.equal(fa.length, 1, "fortune-ai.js named exactly once");
  assert.equal(fa[0].type, "text/lq-lazy", "fortune-ai.js is a text/lq-lazy tag");
  const pr = run.find(t => base(t.src) === "petread.js");
  assert.ok(fa[0].at > pr.at, "fortune-ai.js tag after petread.js");
  for (const t of tags.filter(x => x.type)) assert.equal(base(t.src), "fortune-ai.js", "no other typed script tag: " + t.src);
});

test("petread.js: 4. loads fortune-ai.js itself after DOMContentLoaded; read() runs the crisis check first, then waits for it and never renders without it", () => {
  const c = code(read("petread.js"));
  assert.match(c, /text\/lq-lazy/, "petread.js reads the text/lq-lazy tag");
  assert.match(c, /function deps\(/, "deps()");
  const d = c.slice(c.indexOf("function deps("), c.indexOf("function deps(") + 1500);
  assert.match(d, /domReady/, "deps() waits for DOMContentLoaded");
  assert.match(c, /const domReady = new Promise\([\s\S]{0,200}DOMContentLoaded/, "domReady resolves on DOMContentLoaded");
  assert.match(c, /\n\s*deps\(\)\.catch\(/, "deps() is started at once (not only on the first read)");
  const r = c.slice(c.indexOf("function read(quiet)"));
  const body = r.slice(0, r.indexOf("\n  }\n"));
  const wait = body.search(/if \(!W\.FortuneAI\) \{[^}]*deps\(\)\.then\(\(\) => read\(quiet\), loadErr\);\s*return;/);
  assert.ok(wait >= 0, "read() waits for deps() when FortuneAI is missing, then reads again; a failure ends in loadErr");
  // relock 2: the crisis check runs first, before the wait (the net needs no fortune-ai.js); nothing is composed or drawn before it
  const cf = body.indexOf("crisisFirst()");
  assert.ok(cf >= 0 && cf < wait, "crisisFirst() runs before the FortuneAI wait");
  for (const step of ["P.compose(", "renderSections"]) {
    const at = body.indexOf(step);
    assert.ok(at > wait, step + " only after the FortuneAI wait");
  }
  assert.match(c, /function loadErr\(\) \{[^}]*pet\.err\.load/, "loadErr() shows pet.err.load");
});

test("petread: 5. the load failure message is plain words in TH / EN / ZH, the same as palm's", () => {
  const m = /T\("pet\.err\.load",\s*"([^"]+)"/.exec(read("petread.js"));
  assert.ok(m, "pet.err.load used with a Thai default");
  assert.equal(m[1], "โหลดข้อมูลคำอ่านไม่สำเร็จ กรุณาตรวจการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง");
  assert.match(read("i18n/en-petread.js"), /"pet\.err\.load":\s*"The reading data did not load\. Please check your internet connection and try again\."/);
  assert.match(read("i18n/zh-petread.js"), /"pet\.err\.load":\s*"解读资料未能加载。请检查网络连接后再试一次。"/);
});
