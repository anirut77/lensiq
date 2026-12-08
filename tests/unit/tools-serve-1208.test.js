"use strict";
// tests/unit/tools-serve-1208.test.js — the repo's own tools serve pages with tests/e2e/serve.py (the e2e runner's server: Python's
// http.server handler, threaded, listen backlog 128), never with the stock `python3 -m http.server` (backlog 5). With 5, macOS
// resets connections when a page starts ~30 script requests at once (luckycolor.html: 17 preloads + 17 script tags); a driver on
// the stock server saw an empty #recBox 21 of 60 loads (TH 10/20, EN 4/20, ZH 7/20) where serve.py gave 0 of 270 (lucky-1208,
// 2026-12-09, ~/Desktop/LENSIQ-review/fortune/lucky-1208-recbox/). Team T2 tools-serve-1208; written and locked
// (evals-locks/tools-serve-1208.sha256) BEFORE the tools changed.
//   T1 no .mjs / .js / .sh file under tools/ or tests/ starts the stock server (spawn args "-m", "http.server" or a shell
//      "-m http.server").
//   T2 tools/perf-measure.mjs (serve(), used by the S1 budget and the S2 harnesses), tools/print-samples.mjs and tools/palm-trial.mjs
//      start their server through the shared helper tools/serve-py.mjs (servePy).
//   T3 servePy(dir) starts tests/e2e/serve.py on 127.0.0.1 at a free port and resolves once /index.html answers; it serves the same
//      bytes as the file on disk; a burst of 96 parallel requests all answer 200; stop() ends it.
//   T4 perf-measure's serve(dir) keeps its shape ({ base, stop }) and takes the same burst.
//   T5 tests/README.md no longer says these tools use the stock server, and names tools/serve-py.mjs.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync, statSync, existsSync } = require("node:fs");
const { join, relative } = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const SELF = relative(ROOT, __filename);
const SPAWN_STOCK = /["']-m["']\s*,\s*["']http\.server["']/;
const SHELL_STOCK = /-m\s+http\.server\b/;

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    if (n === "node_modules" || n.startsWith(".")) continue;
    const p = join(dir, n), s = statSync(p);
    if (s.isDirectory()) walk(p, out); else if (/\.(mjs|js|sh)$/.test(n)) out.push(p);
  }
  return out;
}

test("T1 no tool or test starts the stock python3 http.server", () => {
  const bad = [];
  for (const f of [...walk(join(ROOT, "tools")), ...walk(join(ROOT, "tests"))]) {
    const rel = relative(ROOT, f);
    if (rel === SELF) continue;
    const src = readFileSync(f, "utf8");
    if (SPAWN_STOCK.test(src) || (f.endsWith(".sh") && SHELL_STOCK.test(src))) bad.push(rel);
  }
  assert.deepEqual(bad, [], "these files still start the stock server (backlog 5): " + bad.join(", "));
});

test("T2 perf-measure, print-samples and palm-trial use tools/serve-py.mjs", () => {
  assert.ok(existsSync(join(ROOT, "tools", "serve-py.mjs")), "tools/serve-py.mjs is missing");
  for (const t of ["perf-measure.mjs", "print-samples.mjs", "palm-trial.mjs"]) {
    const src = readFileSync(join(ROOT, "tools", t), "utf8");
    assert.match(src, /from\s+["']\.\/serve-py\.mjs["']/, `tools/${t} does not import ./serve-py.mjs`);
    assert.match(src, /\bservePy\(/, `tools/${t} does not call servePy()`);
  }
  assert.match(readFileSync(join(ROOT, "tools", "serve-py.mjs"), "utf8"), /tests["'],\s*["']e2e["'],\s*["']serve\.py["']|tests\/e2e\/serve\.py/);
});

// 96 requests at once: every script and stylesheet luckycolor.html names, repeated
function burstPaths() {
  const html = readFileSync(join(ROOT, "luckycolor.html"), "utf8");
  const refs = [...new Set([...html.matchAll(/(?:src|href)="([^"#?]+\.(?:js|css))(?:\?[^"]*)?"/g)].map(m => m[1]).filter(p => !/^https?:/.test(p)))];
  assert.ok(refs.length >= 10, "luckycolor.html names " + refs.length + " scripts / styles");
  const out = [];
  for (let i = 0; out.length < 96; i++) out.push("/" + refs[i % refs.length] + "?burst=" + i);
  return out;
}
async function burst(base) {
  const res = await Promise.all(burstPaths().map(p => fetch(base + p).then(r => r.arrayBuffer().then(() => r.status), e => "ERR " + (e.cause && e.cause.code || e.message))));
  const bad = res.filter(s => s !== 200);
  assert.equal(bad.length, 0, `${bad.length} of ${res.length} parallel requests failed: ${[...new Set(bad)].join(", ")}`);
}

test("T3 servePy(dir) runs tests/e2e/serve.py: same bytes, a 96-request burst answers, stop() ends it", async () => {
  const { servePy } = await import(pathToFileURL(join(ROOT, "tools", "serve-py.mjs")).href);
  const s = await servePy(ROOT);
  try {
    assert.match(s.base, /^http:\/\/127\.0\.0\.1:\d+$/);
    const r = await fetch(s.base + "/index.html");
    assert.equal(r.status, 200);
    assert.ok(Buffer.from(await r.arrayBuffer()).equals(readFileSync(join(ROOT, "index.html"))), "index.html bytes differ");
    await burst(s.base);
  } finally { await s.stop(); }
  await assert.rejects(fetch(s.base + "/index.html"), "the server still answers after stop()");
});

test("T4 perf-measure serve(dir) keeps { base, stop } and takes the burst", async () => {
  const { serve } = await import(pathToFileURL(join(ROOT, "tools", "perf-measure.mjs")).href);
  const s = await serve(ROOT);
  try {
    assert.equal(typeof s.base, "string"); assert.equal(typeof s.stop, "function");
    await burst(s.base);
  } finally { await s.stop(); }
});

test("T5 tests/README.md: no tool left on the stock server; names tools/serve-py.mjs", () => {
  const md = readFileSync(join(ROOT, "tests", "README.md"), "utf8");
  assert.doesNotMatch(md, /still start the stock/, "tests/README.md still says tools use the stock server");
  assert.match(md, /tools\/serve-py\.mjs/);
});
