#!/usr/bin/env node
// tools/exam-hall-s2.mjs — Exam hall acceptance sheet (docs/acceptance/exam-hall.md) criterion S2 for exam-hall.html, on the
// docs/SPEED.md profile (tools/perf-measure.mjs PROFILE: CPU 4x + Fast 3G, 390 x 844, cold cache). Same method and definitions as
// tools/exam-s2.mjs (locked in examlab-90, which measures the other three exam pages and stays unchanged). Source of every
// number: synthetic, emulated mid-range phone (headless Chrome), never a real phone. Locked (evals-locks/exam-hall-s2-1225.sha256)
// before any measurement; it refuses to run unless its field copy is locked and equal.
// Targets (sheet S and acceptance README S2; not changed here): FCP <= 3000 ms, first usable control <= 8000 ms, camera <= 15000 ms.
//   first usable control  #startCam in the DOM, >= 44 x 44 px, enabled, and exam-hall.js has run (window.__LQ_EXAM_HALL)
//   camera ready          the room is filled and the form sent (time 0); first camera frame on screen (videoWidth > 0 and
//                         currentTime > 0); fake camera of tests/e2e/fake-cams.js
//   detector ready        recorded, NOT part of the target: COCO-SSD loaded and the status line ok
// The page is switched off for customers; tests/e2e/cdp.mjs shows it (OFF_PREVIEW), as in every exam-hall e2e test.
// Runs: >= 3 cold, median; a run with a 1-minute load average >= 20 does not count. Output: results/s2-<UTC>.json in the field folder.
//   node tools/exam-hall-s2.mjs [--runs=3] [--cap=120]
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, loadavg } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "../tests/e2e/cdp.mjs";
import { assertFreeSpace } from "./disk-guard.mjs";
import { assertLocked } from "./eval-guard.mjs";
import { PROFILE, median, serve } from "./perf-measure.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PHASE = "exam-hall-s2-1225";
const FIELD = join(homedir(), "LENSIQ-field", "evals", PHASE);
const TARGETS = { fcp: 3000, control: 8000, camera: 15000 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sha = p => createHash("sha256").update(readFileSync(p)).digest("hex");
const CONTROL = `(() => { const b = document.querySelector("#startCam"); if (!b || b.disabled || !window.__LQ_EXAM_HALL) return false;
  const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; })()`;
const CAMERA = `(() => { const v = document.querySelector("#video"); return v.videoWidth > 0 && v.currentTime > 0; })()`;
const DETECTOR = `window.__LQ_EXAM_HALL.detector.loaded === "coco" && document.querySelector("#engine").classList.contains("ok")`;
const SUBMIT = `(() => { document.querySelector("#room").value = "S2"; document.querySelector("#setupForm").requestSubmit(); return performance.now(); })()`;

async function poll(page, expr, until) {
  for (;;) {
    if (await page.evaluate(expr).catch(() => false)) return await page.evaluate("performance.now()");
    if (Date.now() > until) return null;
    await sleep(100);
  }
}

async function once(browser, base, capSec, fakeCams) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", "th"); } catch (e) {}`, fakeCams, `window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" };`] });
  const la0 = loadavg()[0];
  try {
    await page.send("Network.setCacheDisabled", { cacheDisabled: true });
    await page.send("Network.setBypassServiceWorker", { bypass: true }).catch(() => {});
    await page.send("Network.emulateNetworkConditions", PROFILE.net);
    await page.send("Emulation.setCPUThrottlingRate", { rate: PROFILE.cpuRate });
    await page.send("Emulation.setDeviceMetricsOverride", PROFILE.viewport);
    await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    const cap = Date.now() + capSec * 1000, since = (t, t0) => (t == null ? null : Math.round(t - t0));
    page.send("Page.navigate", { url: `${base}/exam-hall.html` }).catch(() => {});
    const control = await poll(page, CONTROL, cap);
    const fcp = await page.evaluate(`(performance.getEntriesByType("paint").find(e => e.name === "first-contentful-paint") || {}).startTime || null`).catch(() => null);
    const r = { fcp: since(fcp, 0), control: since(control, 0), camera: null, detector: null };
    if (control != null) {
      const t0 = await page.evaluate(SUBMIT);
      r.camera = since(await poll(page, CAMERA, cap), t0);
      r.detector = since(await poll(page, DETECTOR, cap), t0);
    }
    const la1 = loadavg()[0];
    return { ...r, load: [+la0.toFixed(2), +la1.toFixed(2)], busy: Math.max(la0, la1) >= 20 };
  } finally { await page.close(); }
}

async function main() {
  assertFreeSpace({ label: "tools/exam-hall-s2.mjs" });
  const g = assertLocked(PHASE, [join(FIELD, "tools", "exam-hall-s2.mjs")]);
  if (g.files[0].sha256 !== sha(join(repo, "tools", "exam-hall-s2.mjs"))) throw new Error("tools/exam-hall-s2.mjs differs from its locked field copy; re-lock before measuring");
  const arg = (n, d) => { const a = process.argv.find(x => x.startsWith(`--${n}=`)); return a ? +a.slice(n.length + 3) : d; };
  const runs = Math.max(3, arg("runs", 3)), capSec = Math.max(30, arg("cap", 120)), all = [];
  const fakeCams = readFileSync(join(repo, "tests", "e2e", "fake-cams.js"), "utf8"), at = new Date().toISOString();
  const srv = await serve(repo), browser = await launch();
  try {
    for (let i = 0; i < runs; i++) {
      try { all.push(await once(browser, srv.base, capSec, fakeCams)); } catch (e) { all.push({ error: String(e.message || e) }); }
    }
  } finally { await browser.close(); srv.stop(); }
  const ok = all.filter(r => !r.error && !r.busy), row = { counted: ok.length, misses: ok.length < 3 ? [`only ${ok.length} counted run(s)`] : [] };
  for (const k of ["fcp", "control", "camera", "detector"]) row[k] = ok.length && ok.every(r => r[k] != null) ? median(ok.map(r => r[k])) : null;
  for (const [k, t] of Object.entries(TARGETS)) if (row[k] == null || row[k] > t) row.misses.push(`${k} ${row[k]} > ${t}`);
  const head = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repo }).toString().trim();
  const dirty = !!execFileSync("git", ["status", "--porcelain", "-uno"], { cwd: repo }).toString().trim();
  console.log(`exam-hall.html @${head}${dirty ? "+dirty" : ""} counted ${ok.length}/${runs}  FCP ${row.fcp}  control ${row.control}  camera ${row.camera}` +
    `  (detector ${row.detector}, not a target)  ${row.misses.length ? "FAIL: " + row.misses.join("; ") : "PASS"}  load ${all.map(r => (r.load || [r.error]).join("/")).join(" ")}`);
  mkdirSync(join(FIELD, "results"), { recursive: true });
  const file = join(FIELD, "results", `s2-${at.replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify({ source: "synthetic, emulated mid-range phone (headless Chrome)", profile: PROFILE, targets: TARGETS, head, dirty, lock: g.lockCommit, at, row, all }, null, 1));
  console.log("written " + file);
  process.exitCode = row.misses.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
