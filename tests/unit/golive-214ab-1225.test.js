// RE-LOCK relock94 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/golive-214ab-1225/relock94/REASON.txt
"use strict";
// tests/unit/golive-214ab-1225.test.js — FIXED TEST SET, owner order inbox 214 (a) + (b), approved in writing 2026-12-25.
//   A1 the Pages workflow has ONE owner-values step: reads the repository secret OWNER_VALUES_JSON only through env, inside
//      the step does nothing when it is empty, never echoes / prints / traces the value, writes no file, commits nothing
//   A2 the step run for real (shell with a fake node on PATH): empty secret -> exit 0 and node is never called; set secret ->
//      node tools/owner-values.mjs inject --out _site --from-env OWNER_VALUES_JSON; the value never reaches stdout / stderr
//   A3 only that one step was added: the rest of the workflow keeps its steps, order, pins and permissions
//   A4 git hygiene: owner-values.local.json is git-ignored and untracked; no committed file names a value of the secret
//   B1 customerFiles keeps art/ux/ + art/brand/ images, still drops dev-updates/ fakjai/ deep/, the pay page stays
//   B2 the dev-only line and the art allowlist line of tools/build-site.mjs are unchanged (fakjai-off pins them)
//   B3 a real --customer --list: the art/ux + art/brand files are listed, no dev-only folder is, config stays locked
//   B4 UX_ON / FORTUNE_PAID / PAY_ON stay false in the committed lensiq-config.js; nav.js bytes unchanged
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync, spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const WF = ".github/workflows/pages-lfs.yml";
const NAME = "OWNER_VALUES_JSON";

function steps() {
  const t = read(WF).replace(/^ *#[^\n]*\n/gm, ""), i = t.indexOf("\n    steps:\n"), j = t.indexOf("\n  deploy:");
  const parts = t.slice(i, j).split(/\n {6}- /).slice(1);
  return parts.map(p => "- " + p);
}
const stepOf = () => {
  const s = steps().filter(x => x.includes(NAME) && /\n {8}run:/.test(x));
  assert.equal(s.length, 1, "exactly one step uses the secret");
  return s[0];
};
const runBlock = step => step.slice(step.indexOf("run: |") + 6).split("\n").filter(l => l.startsWith("          ")).map(l => l.slice(10)).join("\n");

test("A1 workflow: one owner-values step, secret through env only, conditional, no echo of the value, no file, no commit", () => {
  const wf = read(WF), s = stepOf(), code = runBlock(s);
  assert.equal((wf.match(new RegExp("secrets\\." + NAME, "g")) || []).length, 1, "the secret is named once");
  assert.match(s, /env:\n {10}OWNER_VALUES_JSON: \$\{\{ secrets\.OWNER_VALUES_JSON \}\}\n/);
  assert.match(code, /^set \+x$/m);
  assert.match(code, /if \[ -z "\$OWNER_VALUES_JSON" \]; then [^\n]*exit 0; fi/, "empty secret = nothing happens");
  // the only mention of the variable besides the empty test is the tool's --from-env NAME argument (no $ expansion)
  const uses = code.split("\n").filter(l => l.includes("OWNER_VALUES_JSON") && !/-z "\$OWNER_VALUES_JSON"/.test(l));
  assert.deepEqual(uses, ["node tools/owner-values.mjs inject --out _site --from-env OWNER_VALUES_JSON"]);
  const echoes = code.split("\n").filter(l => /\becho\b|printf|cat |tee|>>?\s|::debug|set -x|xtrace/.test(l.replace(/echo "no OWNER_VALUES_JSON secret[^"]*"/, "")));
  assert.deepEqual(echoes, [], "no echo/printf/redirect/trace of the value");
  assert.ok(!/\$\{?OWNER_VALUES_JSON/.test(code.replace(/-z "\$OWNER_VALUES_JSON"/, "")), "never expanded outside the empty test");
  assert.ok(!/git (add|commit|push)|owner-values\.local\.json/.test(code), "no commit, no values file in the checkout");
  assert.ok(!/\$\{\{ *secrets\./.test(code), "secret never interpolated into the script text");
  assert.ok(!/ACTIONS_STEP_DEBUG|ACTIONS_RUNNER_DEBUG/.test(wf));
  // order: after the build, before the checks and the upload
  const names = steps().map(x => /name: ([^\n]*)/.exec(x));
  const at = x => steps().findIndex(y => y.includes(x));
  assert.ok(at("node tools/build-site.mjs") < at(NAME) && at(NAME) < at("tools/check-legal.mjs") && at(NAME) < at("upload-pages-artifact"));
  assert.ok(names.length > 8);
});

function fakeNode() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "lq214-"));
  const log = path.join(d, "calls.txt");
  fs.writeFileSync(path.join(d, "node"), '#!/bin/sh\necho "node $*" >> "' + log + '"\nexit 0\n', { mode: 0o755 });
  return { d, log };
}
function runStep(env) {
  const { d, log } = fakeNode();
  const r = spawnSync("bash", ["-eo", "pipefail", "-c", runBlock(stepOf())], { cwd: d, env: { PATH: d + ":/usr/bin:/bin", ...env }, encoding: "utf8" });
  const calls = fs.existsSync(log) ? fs.readFileSync(log, "utf8") : "";
  fs.rmSync(d, { recursive: true, force: true });
  return { r, calls };
}

test("A2 the step run for real: empty = no tool call; set = inject with --from-env; value never printed", () => {
  for (const env of [{}, { OWNER_VALUES_JSON: "" }]) {
    const { r, calls } = runStep(env);
    assert.equal(r.status, 0); assert.equal(calls, "", "tool not called");
  }
  const SYN = JSON.stringify({ staffPin: "syn-" + crypto.randomBytes(6).toString("hex"), prices: {} });
  const { r, calls } = runStep({ OWNER_VALUES_JSON: SYN });
  assert.equal(r.status, 0);
  assert.equal(calls.trim(), "node tools/owner-values.mjs inject --out _site --from-env OWNER_VALUES_JSON");
  assert.ok(!(r.stdout + r.stderr + calls).includes(JSON.parse(SYN).staffPin), "value not in output");
});

test("A3 only the one step was added to the workflow (rest as on main)", () => {
  let base;
  try { base = execFileSync("git", ["show", "8ed4f613:" + WF], { cwd: ROOT, encoding: "utf8" }); } catch { return; } // shallow CI clone
  const now = read(WF), mine = stepOf();
  const strip = t => t.replace(/\n {6}# Owner values[\s\S]*?\n {10}node tools\/owner-values\.mjs inject[^\n]*\n/, "\n");
  assert.equal(strip(now), base, "workflow = main + the one step");
  assert.ok(mine.includes("inbox 214") || now.includes("owner approval 2026-12-25 (inbox 214 a)"));
  assert.match(now, /permissions:\n {2}contents: read\n {2}actions: read\n/);
});

test("A4 owner-values.local.json is git-ignored and untracked", () => {
  execFileSync("git", ["check-ignore", "-q", "owner-values.local.json"], { cwd: ROOT });
  const tracked = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n");
  assert.ok(!tracked.some(f => /(^|\/)(\w+\.)?owner-values\.local\.json$/.test(f)));
});

const B = () => import(pathToFileURL(path.join(ROOT, "tools", "build-site.mjs")).href);

test("B1 customerFiles: art/ux + art/brand stay; dev-updates, fakjai, deep go; pay stays", async () => {
  const b = await B();
  const art = ["art/ux/x-192.avif", "art/ux/manifest.json".replace(".json", ".png"), "art/brand/fakduang-icon-cream-64.webp"];
  const dev = ["dev-updates/index.html", "fakjai/fakjai.html", "deep/index.json"];
  assert.deepEqual(b.customerFiles([...art, ...dev, "pay/index.html", "nav.js", "art/fortune/a.svg"]), [...art, "pay/index.html", "nav.js", "art/fortune/a.svg"]);
  for (const f of art) assert.ok(b.ALLOW.some(re => re.test(f)), f + " is published");
});

test("B2 the dev-only line and the art allowlist line are unchanged", () => {
  const s = read("tools/build-site.mjs");
  assert.ok(s.includes("export const isDevOnly = rel => /^(dev-updates|fakjai|art\\/ux|art\\/brand|deep)\\//.test(rel);\n"));
  assert.ok(s.includes("/^art\\/(ux|brand)\\/[\\w-]+\\.(avif|webp|png|jpg)$/\n"));
  assert.ok(s.includes("/^pay\\/index\\.html$/"));
});

test("B3 a real customer bundle lists the art, no dev-only folder, config locked", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "lq214b-"));
  try {
    const r = spawnSync(process.execPath, ["tools/build-site.mjs", "--customer", "--out", out], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 });
    assert.equal(r.status, 0, r.stderr);
    for (const d of ["art/ux", "art/brand", "art/fortune", "pay"]) assert.ok(fs.readdirSync(path.join(out, d)).length > 0, d);
    for (const d of ["dev-updates", "fakjai", "deep"]) assert.ok(!fs.existsSync(path.join(out, d)), d + " left out");
    const ux = fs.readdirSync(path.join(out, "art/ux")), src = fs.readdirSync(path.join(ROOT, "art/ux")).filter(f => /\.(avif|webp|png|jpg)$/.test(f));
    assert.deepEqual(ux.sort(), src.sort(), "every art/ux file of the repo that the allowlist takes");
    assert.match(fs.readFileSync(path.join(out, "lensiq-config.js"), "utf8"), /^\/\* customer bundle/);
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});

test("B4 customer switches stay off; nav.js bytes untouched", () => {
  const cfg = read("lensiq-config.js");
  for (const k of ["LENSIQ_UX_ON", "LENSIQ_FORTUNE_PAID", "LENSIQ_PAY_ON"]) {
    const m = new RegExp("^window\\." + k + " = window\\." + k + " === true;$", "m").exec(cfg);
    if (k !== "LENSIQ_PAY_ON") assert.ok(m, k + " is the default-off line (only an explicit true turns it on)");
    assert.ok(!new RegExp("window\\." + k + "\\s*=\\s*true\\b").test(cfg), k + " never set to true in the committed config");
  }
  assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "nav.js"))).digest("hex").slice(0, 8), "2cc756db");
});
