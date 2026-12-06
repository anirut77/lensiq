// tools/faceread-s2.mjs — acceptance criterion S2 for the face reading page (docs/acceptance/faceread.md row S: "S1, plus S2 with
// 'reading shown <= 8 s after the photo' (proposed)"; README S2: FCP <= 3 s, first usable control <= 8 s, camera page: camera ready
// <= 15 s). Targets copied, not changed. Owner inbox entry 86 item 2, branch pet-face-exam-1206. Profile: docs/SPEED.md
// (tools/perf-measure.mjs PROFILE: CPU 4x throttle + Chrome DevTools Fast 3G, 390 x 844 mobile, cold cache). Same definitions and
// busy-machine rule as tools/petread-s2.mjs; FIXED HARNESS locked (evals-locks/faceread-s2-1206.sha256) before any measurement; it
// refuses to run unless its own field copy and the photo are locked and equal.
// Source of every number: synthetic, emulated mid-range phone (headless Chrome, which has NO WebGL, so face-api runs on its CPU or
// WASM backend: the reading time is an upper bound for a phone with a GPU), never a real phone.
// Definitions:
//   FCP                  paint timing "first-contentful-paint" (ms from navigation start)
//   first usable control #frStartCam is in the DOM, visible (>= 44 x 44 px), enabled, DOMContentLoaded has fired and LQI18N is up
//   camera ready         page A: after the control is usable it is pressed (time 0); camera ready = a <video> shows a frame
//                        (videoWidth > 0 and currentTime > 0). Device: tests/e2e/fake-cams.js (one camera, mode "ok").
//   reading after photo  page B (a new cold page, camera never opened): after the control is usable, the photo is given to the
//                        page's own upload input #frFile (time 0 = the change event); reading shown = FRCore.analyze() returned
//                        AND #frNarr is not aria-busy and has text (the same end point as faceread-90's consistency eval). If the
//                        page asks to "read anyway" (#frForce) the harness presses it and records forced: true.
//   Photo: one public image, Face Research Lab London Set 001_03.jpg (neutral front, a "dev" id of the attendance-face split, never a
//   test id), CC BY 4.0, DeBruine & Jones 2017, doi:10.6084/m9.figshare.5047666.v5; copied into the phase folder and locked.
// Runs: 3 (each a cold page A and a cold page B, own isolated context), median; 1-minute load average before/after each page; a run
// with load >= 20 is "busy machine" and does not count. Pass = the median of the counted runs meets every target, >= 3 counted runs.
// Output: ~/LENSIQ-field/evals/faceread-s2-1206/results/s2-<UTC>.json (and a line on stdout).
//   node tools/faceread-s2.mjs [--runs=3] [--cap=120]
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, loadavg } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertFreeSpace } from "./disk-guard.mjs";
import { assertLocked } from "./eval-guard.mjs";
import { PROFILE, median, serve } from "./perf-measure.mjs";
import { launch } from "../tests/e2e/cdp.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PHASE = "faceread-s2-1206";
const FIELD = join(homedir(), "LENSIQ-field", "evals", PHASE);
const PHOTO = "london-001_03.jpg";
export const TARGETS = { fcp: 3000, control: 8000, camera: 15000, reading: 8000 };
const BUSY_LOAD = 20;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sha = p => createHash("sha256").update(readFileSync(p)).digest("hex");

const SEL = "#frStartCam";
const CONTROL = `(() => { if (!window.__dcl || !window.LQI18N) return false; const b = [...document.querySelectorAll(${JSON.stringify(SEL)})]
  .find(e => { const r = e.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && !e.disabled && getComputedStyle(e).visibility !== "hidden"; });
  return !!b; })()`;
const PRESS = `(() => { const b = [...document.querySelectorAll(${JSON.stringify(SEL)})].find(e => e.getBoundingClientRect().width >= 44); b.click(); return performance.now(); })()`;
const CAM_READY = `(() => [...document.querySelectorAll("video")].some(v => v.videoWidth > 0 && v.currentTime > 0))()`;
const DCL = `document.addEventListener("DOMContentLoaded", () => { window.__dcl = 1; });`;
// page B: hand the photo to #frFile and wait for the reading; returns { t0, t1, forced, stop }
const UPLOAD = b64 => `(async () => {
  const bin = Uint8Array.from(atob(${JSON.stringify(b64)}), c => c.charCodeAt(0));
  const F = window.FRCore, orig = F.analyze; window.__lastR = null;
  F.analyze = function () { const r = orig.apply(this, arguments); window.__lastR = r; return r; };
  const inp = document.querySelector("#frFile"), dt = new DataTransfer();
  dt.items.add(new File([bin], "photo.jpg", { type: "image/jpeg" }));
  inp.files = dt.files;
  const t0 = performance.now();
  inp.dispatchEvent(new Event("change", { bubbles: true }));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const eng = () => document.querySelector("#frEngine");
  let forced = false;
  while (performance.now() - t0 < CAP_MS) {
    await sleep(50);
    if (window.__lastR) break;
    const f = document.querySelector("#frForce");
    if (f && !f.hidden) { forced = true; f.click(); continue; }
    if (eng() && eng().classList.contains("err")) return { t0, t1: null, forced, stop: eng().textContent.slice(0, 120) };
  }
  if (!window.__lastR) return { t0, t1: null, forced, stop: "timeout" };
  const narr = document.querySelector("#frNarr");
  while (performance.now() - t0 < CAP_MS && (!narr || narr.getAttribute("aria-busy") === "true" || !narr.textContent.trim())) await sleep(50);
  if (!narr || narr.getAttribute("aria-busy") === "true" || !narr.textContent.trim()) return { t0, t1: null, forced, stop: "no narrative" };
  return { t0, t1: performance.now(), forced, stop: null };
})()`;

async function poll(page, expr, until) {
  for (;;) {
    const v = await page.evaluate(expr).catch(() => false);
    if (v) return await page.evaluate("performance.now()");
    if (Date.now() > until) return null;
    await sleep(100);
  }
}

async function open(browser, base, capSec, init) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", "th"); } catch (e) {}`, DCL, ...init] });
  await page.send("Network.setCacheDisabled", { cacheDisabled: true });
  await page.send("Network.setBypassServiceWorker", { bypass: true }).catch(() => {});
  await page.send("Network.emulateNetworkConditions", PROFILE.net);
  await page.send("Emulation.setCPUThrottlingRate", { rate: PROFILE.cpuRate });
  await page.send("Emulation.setDeviceMetricsOverride", PROFILE.viewport);
  await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const cap = Date.now() + capSec * 1000;
  page.send("Page.navigate", { url: `${base}/faceread.html` }).catch(() => {});
  const control = await poll(page, CONTROL, cap);
  const fcp = await page.evaluate(`(performance.getEntriesByType("paint").find(e => e.name === "first-contentful-paint") || {}).startTime || null`).catch(() => null);
  return { page, cap, fcp: fcp == null ? null : Math.round(fcp), control: control == null ? null : Math.round(control) };
}

async function once(browser, base, capSec, fakeCams, b64) {
  const la0 = loadavg()[0];
  const r = { fcp: null, control: null, camera: null, reading: null, forced: null, stop: null, fcpB: null, controlB: null };
  // page A: load, control, camera
  const A = await open(browser, base, capSec, [fakeCams, `window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" };`]);
  try {
    r.fcp = A.fcp; r.control = A.control;
    if (A.control != null) {
      const t0 = await A.page.evaluate(PRESS);
      const cam = await poll(A.page, CAM_READY, A.cap);
      r.camera = cam == null ? null : Math.round(cam - t0);
    }
  } finally { await A.page.close(); }
  // page B: load, control, photo -> reading
  const B = await open(browser, base, capSec, []);
  try {
    r.fcpB = B.fcp; r.controlB = B.control;
    if (B.control != null) {
      const u = await B.page.evaluate(UPLOAD(b64).replace(/CAP_MS/g, String(capSec * 1000)));
      r.forced = u.forced; r.stop = u.stop;
      r.reading = u.t1 == null ? null : Math.round(u.t1 - u.t0);
    }
  } finally { await B.page.close(); }
  const la1 = loadavg()[0];
  r.load = [+la0.toFixed(2), +la1.toFixed(2)];
  r.busy = Math.max(la0, la1) >= BUSY_LOAD;
  return r;
}

async function main() {
  assertFreeSpace({ label: "tools/faceread-s2.mjs" });
  const self = join(repo, "tools", "faceread-s2.mjs");
  const g = assertLocked(PHASE, [join(FIELD, "tools", "faceread-s2.mjs"), join(FIELD, PHOTO)]);
  if (g.files[0].sha256 !== sha(self)) throw new Error("tools/faceread-s2.mjs differs from its locked field copy; re-lock before measuring");
  const argv = process.argv.slice(2);
  const arg = (n, d) => { const a = argv.find(x => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
  const runs = Math.max(3, +arg("runs", "3")), capSec = Math.max(30, +arg("cap", "120"));
  const fakeCams = readFileSync(join(repo, "tests", "e2e", "fake-cams.js"), "utf8");
  const b64 = readFileSync(join(FIELD, PHOTO)).toString("base64");
  const head = (await import("node:child_process")).execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repo }).toString().trim();
  const srv = await serve(repo);
  const browser = await launch();
  const out = { source: "synthetic, emulated mid-range phone (headless Chrome, no WebGL); photo: London Set 001_03.jpg, CC BY 4.0",
    profile: PROFILE, targets: TARGETS, head, lock: g.lockCommit, at: new Date().toISOString(), runs, rows: [] };
  try {
    const all = [];
    for (let i = 0; i < runs; i++) {
      try { all.push(await once(browser, srv.base, capSec, fakeCams, b64)); } catch (e) { all.push({ error: String(e.message || e) }); }
    }
    const ok = all.filter(r => !r.error && !r.busy);
    const m = k => median(ok.map(r => r[k]));
    const row = { path: "faceread.html", counted: ok.length, fcp: m("fcp"), control: m("control"), camera: m("camera"), reading: m("reading"), all };
    const misses = [];
    if (ok.length < 3) misses.push(`only ${ok.length} counted run(s)`);
    for (const k of ["fcp", "control", "camera", "reading"]) if (row[k] == null || row[k] > TARGETS[k]) misses.push(`${k} ${row[k]} > ${TARGETS[k]}`);
    row.pass = !misses.length; row.misses = misses;
    out.rows.push(row);
    console.log(`faceread.html counted ${ok.length}/${runs}  FCP ${row.fcp}  control ${row.control}  camera ${row.camera}  reading ${row.reading}` +
      `  ${row.pass ? "PASS" : "FAIL: " + misses.join("; ")}  load ${all.map(r => (r.load || []).join("/")).join(" ")}`);
  } finally { await browser.close(); srv.stop(); }
  mkdirSync(join(FIELD, "results"), { recursive: true });
  const file = join(FIELD, "results", `s2-${out.at.replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(out, null, 1));
  console.log("written " + file);
  process.exitCode = out.rows.every(r => r.pass) ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
