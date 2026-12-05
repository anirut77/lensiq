#!/usr/bin/env node
// tools/gate-s2.mjs — Gate acceptance sheet (docs/acceptance/gate.md, locked 2026-11-18) criterion S2 for gate.html,
// parking.html and village.html, on the docs/SPEED.md profile (tools/perf-measure.mjs PROFILE: CPU 4x throttle + Chrome
// DevTools Fast 3G, 390 x 844 mobile, cold cache). Source of every number: synthetic, emulated mid-range phone (headless
// Chrome), never a real phone. FIXED HARNESS locked (evals-locks/gate-85.sha256) before it measured anything; it refuses to
// run unless its own field copy is locked and equal (tools/eval-guard.mjs).
// Targets (README S2 and the gate sheet, proposed; not changed here):
//   FCP <= 3000 ms; first usable control <= 8000 ms; camera pages: camera ready <= 15000 ms;
//   gate: "a read shown <= 2 s after the plate is steady" -> read <= 2000 ms.
// Definitions (fixed):
//   FCP                  paint timing "first-contentful-paint" (ms from navigation start)
//   first usable control visible (>= 44 x 44 px), enabled, and its page script has run: gate.html -> the parking link
//                        (main a.btn[href="parking.html"]) and LQI18N; parking.html -> #gkAckBtn and window.__LQ_PK;
//                        village.html -> #gkAckBtn and window.__LQ_VG (ms from navigation start)
//   camera ready         parking / village, after the first usable control: the PDPA notice is acknowledged and "open
//                        camera" pressed (time 0); ready = the first camera frame is on screen (#gkVideo videoWidth > 0 and
//                        currentTime > 0). The fake camera of tests/e2e/fake-cams.js is the device (canvas stream).
//   read                 parking / village, the real pipeline (no ?fakedet: plate finder + PP-OCRv5 Thai OCR + 5-frame vote).
//                        The camera is stopped and the synthetic sample plate (a drawn canvas, steady by construction) is
//                        shown. One warm-up read loads the models (its time is recorded as "first read incl. model
//                        download", NOT a target: a one-off per device, not per car). Then 3 reads of the same steady plate:
//                        "read now" pressed (time 0) -> a suggestion is shown (#gkPlate filled, the lane not busy, status
//                        "ok"). The run's read time = the median of the 3. A read that shows no suggestion within 30 s is a miss.
// Runs: 3 per page (cold, own context), median of the counted runs; every run records the 1-minute load average before
// and after; a run with a load average >= 20 is marked "busy machine" and does not count (docs/SPEED.md). Pass = the median
// meets every target of that page and at least 3 runs counted.
// relock-2 (2026-12-03, harness defect, see ~/LENSIQ-field/evals/gate-85/relock-2/NOTE.txt): #gkAckBtn stays disabled until
//   the required consent boxes #gkAck1 and #gkAck2 are ticked, so the harness never saw it enabled (control null). On parking /
//   village it now waits for those boxes (visible, enabled) and ticks each one that is not ticked, as a user would, before it
//   waits for the first usable control; ACK_CAM ticks only a box still unticked (a second click would untick it). Targets,
//   measured points, thresholds, runs and profile are unchanged.
// Output: ~/LENSIQ-field/evals/gate-85/results/s2-<UTC>.json (and a line per page on stdout).
//   node tools/gate-s2.mjs [--runs=3] [--cap=180]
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
const PHASE = "gate-85";
const FIELD = join(homedir(), "LENSIQ-field", "evals", PHASE);
export const TARGETS = { fcp: 3000, control: 8000, camera: 15000, read: 2000 };
const BUSY_LOAD = 20;
const READS = 3;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sha = p => createHash("sha256").update(readFileSync(p)).digest("hex");

const big = sel => `(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b || b.disabled) return false;
  const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; })()`;
const CONTROL = {
  "gate.html": `(!!window.LQI18N && ${big('main a.btn[href="parking.html"]')})`,
  "parking.html": `(!!window.__LQ_PK && ${big("#gkAckBtn")})`,
  "village.html": `(!!window.__LQ_VG && ${big("#gkAckBtn")})`
};
const NS = { "parking.html": "__LQ_PK", "village.html": "__LQ_VG" };
const ACKS = JSON.stringify(["#gkAck1", "#gkAck2"]);
const ACK_BOXES = `${ACKS}.every(s => { const b = document.querySelector(s); if (!b || b.disabled) return false;
  const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; })`;
const TICK = `${ACKS}.forEach(s => { const b = document.querySelector(s); if (!b.checked) b.click(); });`;
const ACK_CAM = `(() => { document.querySelector("#gkOp").value = "s2"; const g = document.querySelector("#gkGate"); if (g) g.value = "s2";
  ${TICK} document.querySelector("#gkAckBtn").click();
  const t = performance.now(); document.querySelector("#gkCamBtn").click(); return t; })()`;
const CAM_READY = `(() => { const v = document.querySelector("#gkVideo"); return !!v && v.videoWidth > 0 && v.currentTime > 0; })()`;
const SAMPLE = `(() => { document.querySelector("#gkDemoBtn").click(); return true; })()`;
const SAMPLE_READY = `(() => !document.querySelector("#gkReadBtn").disabled && !document.querySelector("#gkDemo").hidden)()`;
const PRESS = ns => `(() => { const k = window.${ns}.kit.lane; if (k.read) k.read.done = true; document.querySelector("#gkPlate").value = "";
  document.querySelector("#gkStatus").dataset.kind = ""; const t = performance.now(); document.querySelector("#gkReadBtn").click(); return t; })()`;
const SHOWN = ns => `(() => { const k = window.${ns}.kit.lane; return !k.busy && document.querySelector("#gkPlate").value.trim() !== ""
  && document.querySelector("#gkStatus").dataset.kind === "ok"; })()`;

async function poll(page, expr, until) {
  for (;;) {
    const v = await page.evaluate(expr).catch(() => false);
    if (v) return await page.evaluate("performance.now()");
    if (Date.now() > until) return null;
    await sleep(50);
  }
}

async function once(browser, base, path, capSec, fakeCams) {
  const cam = !!NS[path];
  const init = cam ? [fakeCams, `window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" }; window.confirm = () => true;`] : [];
  const page = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", "th"); } catch (e) {}`, ...init] });
  const la0 = loadavg()[0];
  try {
    await page.send("Network.setCacheDisabled", { cacheDisabled: true });
    await page.send("Network.setBypassServiceWorker", { bypass: true }).catch(() => {});
    await page.send("Network.emulateNetworkConditions", PROFILE.net);
    await page.send("Emulation.setCPUThrottlingRate", { rate: PROFILE.cpuRate });
    await page.send("Emulation.setDeviceMetricsOverride", PROFILE.viewport);
    await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    const cap = Date.now() + capSec * 1000;
    page.send("Page.navigate", { url: `${base}/${path}${cam ? "?cpu" : ""}` }).catch(() => {});
    if (cam && (await poll(page, ACK_BOXES, cap)) != null) await page.evaluate(`(() => { ${TICK} return true; })()`);
    const control = await poll(page, CONTROL[path], cap);
    const fcp = await page.evaluate(`(performance.getEntriesByType("paint").find(e => e.name === "first-contentful-paint") || {}).startTime || null`).catch(() => null);
    const r = { path, fcp: fcp == null ? null : Math.round(fcp), control: control == null ? null : Math.round(control), camera: null, firstRead: null, reads: [], read: null };
    if (cam && control != null) {
      const t0 = await page.evaluate(ACK_CAM);
      const c = await poll(page, CAM_READY, cap);
      r.camera = c == null ? null : Math.round(c - t0);
      await page.evaluate(SAMPLE);
      if ((await poll(page, SAMPLE_READY, Date.now() + 30000)) != null) {
        const w0 = await page.evaluate(PRESS(NS[path]));
        const w1 = await poll(page, SHOWN(NS[path]), cap);
        r.firstRead = w1 == null ? null : Math.round(w1 - w0);
        if (w1 != null) {
          for (let i = 0; i < READS; i++) {
            await sleep(300);
            const a = await page.evaluate(PRESS(NS[path]));
            const b = await poll(page, SHOWN(NS[path]), Date.now() + 30000);
            r.reads.push(b == null ? null : Math.round(b - a));
          }
          r.read = r.reads.some(x => x == null) ? null : median(r.reads);
        }
      }
    }
    const la1 = loadavg()[0];
    r.load = [+la0.toFixed(2), +la1.toFixed(2)];
    r.busy = Math.max(la0, la1) >= BUSY_LOAD;
    return r;
  } finally { await page.close(); }
}

async function main() {
  assertFreeSpace({ label: "tools/gate-s2.mjs" });
  const self = join(repo, "tools", "gate-s2.mjs");
  const g = assertLocked(PHASE, [join(FIELD, "relock-2", "gate-s2.mjs")]);
  if (g.files[0].sha256 !== sha(self)) throw new Error("tools/gate-s2.mjs differs from its locked field copy; re-lock before measuring");
  const argv = process.argv.slice(2);
  const arg = (n, d) => { const a = argv.find(x => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
  const runs = Math.max(3, +arg("runs", "3")), capSec = Math.max(60, +arg("cap", "180"));
  const fakeCams = readFileSync(join(repo, "tests", "e2e", "fake-cams.js"), "utf8");
  const head = (await import("node:child_process")).execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repo }).toString().trim();
  const srv = await serve(repo);
  const browser = await launch();
  const out = { source: "synthetic, emulated mid-range phone (headless Chrome)", profile: PROFILE, targets: TARGETS, head, lock: g.lockCommit,
    at: new Date().toISOString(), runs, rows: [] };
  try {
    for (const p of ["gate.html", "parking.html", "village.html"]) {
      const all = [];
      for (let i = 0; i < runs; i++) {
        try { all.push(await once(browser, srv.base, p, capSec, fakeCams)); } catch (e) { all.push({ path: p, error: String(e.message || e) }); }
      }
      const ok = all.filter(r => !r.error && !r.busy);
      const m = k => (ok.some(r => r[k] == null) ? null : median(ok.map(r => r[k])));
      const cam = !!NS[p];
      const row = { path: p, counted: ok.length, fcp: m("fcp"), control: m("control"), camera: cam ? m("camera") : undefined,
        read: cam ? m("read") : undefined, firstRead: cam ? median(ok.map(r => r.firstRead).filter(x => x != null)) : undefined, all };
      const misses = [];
      if (ok.length < 3) misses.push(`only ${ok.length} counted run(s)`);
      if (row.fcp == null || row.fcp > TARGETS.fcp) misses.push(`FCP ${row.fcp} > ${TARGETS.fcp}`);
      if (row.control == null || row.control > TARGETS.control) misses.push(`control ${row.control} > ${TARGETS.control}`);
      if (cam && (row.camera == null || row.camera > TARGETS.camera)) misses.push(`camera ${row.camera} > ${TARGETS.camera}`);
      if (cam && (row.read == null || row.read > TARGETS.read)) misses.push(`read ${row.read} > ${TARGETS.read}`);
      row.pass = !misses.length; row.misses = misses;
      out.rows.push(row);
      console.log(`${p.padEnd(14)} counted ${ok.length}/${runs}  FCP ${row.fcp}  control ${row.control}` +
        (cam ? `  camera ${row.camera}  read ${row.read}  (first read incl. model download ${row.firstRead}, not a target)` : "") +
        `  ${row.pass ? "PASS" : "FAIL: " + misses.join("; ")}  load ${all.map(r => (r.load || []).join("/")).join(" ")}`);
    }
  } finally { await browser.close(); srv.stop(); }
  mkdirSync(join(FIELD, "results"), { recursive: true });
  const file = join(FIELD, "results", `s2-${out.at.replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(out, null, 1));
  console.log("written " + file);
  process.exitCode = out.rows.every(r => r.pass) ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
