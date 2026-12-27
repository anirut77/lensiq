#!/usr/bin/env node
// tools/exam-hall-bench.mjs — exam hall (exam-hall.html, Mode A) at 30 simulated students on this machine. Owner entry 222 (B4).
// EVERY number is synthetic: scripted person boxes / a scripted fake camera; no real student, photo or video is read or made.
// Three parts, each labelled in the output:
//   A  monitor logic     the real LQExam.createHallMonitor (lensiq-exam.js) in Node: 30 seats, 5 frames/s, 10 simulated minutes,
//                        scripted events (seat vacated, extra person, phone). Cost per frame; time from onset to flag in SIMULATED time.
//   B  page loop         the real exam-hall.html in headless Chrome with Chrome's built-in fake camera and ?fakedet (scripted detections, no model):
//                        30 seats, 30 people, monitoring on at the page's top rate. Loop turns per second, page CPU share and heap
//                        (CDP Performance.getMetrics) and the whole browser's CPU / memory (ps over Chrome's process tree), wall-clock time from onset to flag (an event reaching the node's own log).
//   C  real model        the same page WITHOUT ?fakedet: vendored COCO-SSD on a synthetic camera frame (a plain picture, no people).
//                        Only the inference COST is meaningful (turns per second, ms per turn, page CPU, heap); nothing is said about
//                        how many real students it would find (see docs/exam/HALL-DETECTOR-RESULTS.md for recall by size).
// Headless Chrome of the test harness runs with WebGL off, so TF.js uses WASM: a laptop with WebGL on may be faster (not measured).
// Nothing leaves the machine: a localhost static server, no network call. Output: JSON in the field folder + a table on stdout.
//   node tools/exam-hall-bench.mjs [--seconds=60] [--students=30] [--dev]     --dev: skip the eval-guard check, writes nothing
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus, homedir, loadavg, totalmem, release } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "../tests/e2e/cdp.mjs";
import { assertFreeSpace } from "./disk-guard.mjs";
import { assertLocked } from "./eval-guard.mjs";
import { serve } from "./perf-measure.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const E = createRequire(import.meta.url)("../lensiq-exam.js");
const PHASE = "exam-pilot-1228";
const FIELD = join(homedir(), "LENSIQ-field", "evals", PHASE);
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith(`--${n}=`)); return a ? +a.slice(n.length + 3) : d; };
const SECONDS = Math.max(20, arg("seconds", 60)), N = Math.max(6, arg("students", 30)), DEV = process.argv.includes("--dev");
const COLS = 6, ROWS = Math.ceil(N / COLS), RECT = { x: 0.04, y: 0.3, w: 0.92, h: 0.66 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
const r1 = v => (v == null ? null : Math.round(v * 10) / 10);
const sha = p => createHash("sha256").update(readFileSync(p)).digest("hex");

/** synthetic seated person at seat k: a box inside the seat cell, tiny seeded jitter */
function personAt(seats, k, j = 0) {
  const xs = seats[k].poly.map(p => p[0]), ys = seats[k].poly.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0;
  return { x: x0 + w * 0.25 + j * w * 0.01, y: y0 + h * 0.1, w: w * 0.5, h: h * 0.8, score: 0.9 };
}
const seatsOf = () => E.gridSeats(RECT, ROWS, COLS, Array.from({ length: N }, (_, i) => String(i + 1))).slice(0, N);

/* ---------- A: monitor logic in Node ---------- */
function partA() {
  const seats = seatsOf(), fps = 5, dt = 1000 / fps, frames = 10 * 60 * fps;
  const mon = E.createHallMonitor(seats, { minLeaveMin: 0 }, null);
  let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const VAC = { seat: 14, at: 300000 }, EXTRA = { seat: 7, at: 400000 }, PH = { seat: 22, at: 500000 };
  const flags = {}, costs = [], t00 = 1.7e12;
  const heap0 = process.memoryUsage().heapUsed; const cpu0 = process.cpuUsage();
  for (let f = 0; f < frames; f++) {
    const t = f * dt, persons = [], phones = [];
    for (let k = 0; k < seats.length; k++) {
      if (k + 1 === VAC.seat && t >= VAC.at) continue;
      persons.push(personAt(seats, k, rnd() - 0.5));
    }
    if (t >= EXTRA.at && t < EXTRA.at + 30000) persons.push(Object.assign(personAt(seats, EXTRA.seat - 1, 3), { x: personAt(seats, EXTRA.seat - 1).x + 0.01 }));
    if (t >= PH.at && t < PH.at + 5000) { const p = personAt(seats, PH.seat - 1); phones.push({ x: p.x + p.w / 2, y: p.y + p.h / 2, w: 0.02, h: 0.03, score: 0.9 }); }
    const a = process.hrtime.bigint();
    const ev = mon.frame(t00 + t, { persons, phones }, { walk: false, elapsedMin: 60 });
    costs.push(Number(process.hrtime.bigint() - a) / 1000);
    for (const e of ev) { const key = e.sig + ":" + e.seat + ":" + e.lvl; if (!flags[key]) flags[key] = Math.round(t); }
  }
  const cpu = process.cpuUsage(cpu0), onset = (o, sig, lvl) => { const t = flags[`${sig}:${o.seat}:${lvl}`]; return t == null ? null : t - o.at; };
  return {
    label: "synthetic", what: "real LQExam.createHallMonitor, Node, scripted boxes", students: N, framesPerSecond: fps, simulatedMinutes: 10, frames,
    monitorCostPerFrameMicros: { p50: r1(pct(costs, 0.5)), p95: r1(pct(costs, 0.95)), max: r1(Math.max(...costs)) },
    cpuMsTotalForAllFrames: Math.round((cpu.user + cpu.system) / 1000), heapGrowthMB: r1((process.memoryUsage().heapUsed - heap0) / 1048576),
    timeToFlagSimulatedMs: { seatVacated_empty_info: onset(VAC, "empty", "info"), extraPerson_watch: onset(EXTRA, "extra", "watch"), extraPerson_check: onset(EXTRA, "extra", "check"), phone_check: onset(PH, "phone", "check") },
    falseFlagsOnSeatedSeats: Object.keys(flags).filter(k => !k.startsWith("room:") && ![VAC.seat, EXTRA.seat, PH.seat].includes(+k.split(":")[1]) && k.split(":")[1] !== "").length,
    note: "the thresholds are the product defaults (empty 20 s, extra person 5 s then 15 s, phone 3 of 5 frames); time-to-flag is dominated by them, not by compute"
  };
}

/* ---------- Chrome parts ---------- */
const INIT = `window.__dets = []; window.__calls = 0; window.__turnMs = [];
  try { localStorage.setItem("lq-lang", "th"); } catch (e) {}
  window.__LQ_FAKE_DET = key => { if (key === "exam-hall") { window.__calls++; return window.__dets; } return key === "exam-hall-faces" ? [] : null; };`;
/** CPU seconds and RSS (MB) summed over Chrome's process tree (ps; the harness' own Chrome only) */
function tree(pid) {
  const rows = execFileSync("ps", ["-axo", "pid=,ppid=,cputime=,rss="]).toString().trim().split("\n").map(l => l.trim().split(/\s+/));
  const kids = new Set([String(pid)]); let grew = true;
  while (grew) { grew = false; for (const [p, pp] of rows) if (kids.has(pp) && !kids.has(p)) { kids.add(p); grew = true; } }
  let cpu = 0, rss = 0;
  for (const [p, , ct, kb] of rows) if (kids.has(p)) {
    const [dd, rest] = ct.includes("-") ? ct.split("-") : [0, ct]; const parts = rest.split(":").map(Number);
    cpu += +dd * 86400 + parts.reduce((a, v) => a * 60 + v, 0); rss += +kb / 1024;
  }
  return { cpu, rss };
}
const metrics = async page => Object.fromEntries((await page.send("Performance.getMetrics")).metrics.map(m => [m.name, m.value]));

async function setup(page, base, fake) {
  await page.goto(`${base}/exam-hall.html?cpu${fake ? "&fakedet" : ""}`);
  await page.waitFor("window.__LQ_EXAM_HALL && window.LQI18N", 15000);
  await page.evaluate(() => { localStorage.removeItem("lq-exam-seats"); localStorage.removeItem("lq-exam-hall"); });
  await page.evaluate(() => { document.querySelector("#room").value = "BENCH"; document.querySelector("#nodeName").value = "bench"; document.querySelector("#setupForm").requestSubmit(); });
  await page.waitFor("document.querySelector('#engine').classList.contains('ok') && document.querySelector('#video').videoWidth > 0", 90000);
  await page.evaluate((r, c) => { document.querySelector("#gRows").value = String(r); document.querySelector("#gCols").value = String(c); document.querySelector("#gFirst").value = "1"; document.querySelector("#makeGrid").click(); }, ROWS, COLS);
  await page.evaluate(`document.querySelector("#fps").value = "5"; document.querySelector("#minLeave").value = "0"`);
}
async function seatsInPage(page) { return page.evaluate("__LQ_EXAM_HALL.seats"); }
function trimSeats(seats) { return seats.slice(0, N); }

async function measureWindow(page, secs, pid) {
  await page.send("Performance.enable");
  const p0 = tree(pid);
  const m0 = await metrics(page), c0 = await page.evaluate("window.__calls"), t0 = Date.now(), la0 = loadavg()[0];
  await sleep(secs * 1000);
  const p1 = tree(pid), m1 = await metrics(page), c1 = await page.evaluate("window.__calls"), el = (Date.now() - t0) / 1000;
  return {
    seconds: r1(el), turnsPerSecond: r1((c1 - c0) / el),
    pageMainThreadCpuPercentOfOneCore: r1(100 * (m1.TaskDuration - m0.TaskDuration) / (m1.Timestamp - m0.Timestamp)),
    pageScriptPercentOfOneCore: r1(100 * (m1.ScriptDuration - m0.ScriptDuration) / (m1.Timestamp - m0.Timestamp)),
    wholeBrowserCpuPercentOfOneCore: r1(100 * (p1.cpu - p0.cpu) / el), wholeBrowserRssMB: r1(p1.rss),
    jsHeapUsedMB: r1(m1.JSHeapUsedSize / 1048576), jsHeapGrowthMB: r1((m1.JSHeapUsedSize - m0.JSHeapUsedSize) / 1048576), loadAvgBeforeAfter: [r1(la0), r1(loadavg()[0])]
  };
}

async function partB(browser, base) {
  const pid = browser.proc.pid;
  const page = await browser.newPage(null, { isolated: true, initScripts: [INIT] });
  try {
    await setup(page, base, true);
    const seats = trimSeats(await seatsInPage(page));
    const all = seats.map((_, k) => personAt(seats, k)), L = JSON.stringify(all);
    if (seats.length !== N) throw new Error("grid gave " + seats.length + " seats");
    await page.evaluate(`window.__dets = ${L}`);
    await page.evaluate(() => document.querySelector("#runBtn").click());
    await page.waitFor(`__LQ_EXAM_HALL.monitoring && Object.values(__LQ_EXAM_HALL.mon.state().seats).filter(s => s.occupied).length === ${N}`, 15000);
    const win = await measureWindow(page, SECONDS, pid), ttf = {};
    const wait = async (sig, seat, lvl, cap) => {
      const t0 = Date.now(); try { await page.waitFor(`__LQ_EXAM_HALL.sent.some(m => m.sig === ${JSON.stringify(sig)} && m.seat === ${JSON.stringify(seat)}${lvl ? ` && m.lvl === ${JSON.stringify(lvl)}` : ""})`, cap, 100); } catch { return null; }
      return Date.now() - t0;
    };
    const without = seats.map((_, k) => k).filter(k => k !== 13).map(k => personAt(seats, k));
    await page.evaluate(`window.__dets = ${JSON.stringify(without)}`); ttf.seatVacated_empty_info = await wait("empty", "14", "info", 40000);
    await page.evaluate(`window.__dets = ${L}`); await sleep(3000);
    const extra = Object.assign({}, personAt(seats, 6, 3)); extra.x += 0.01;
    await page.evaluate(`window.__dets = ${JSON.stringify(all.concat([extra]))}`); ttf.extraPerson_watch = await wait("extra", "7", "watch", 20000);
    await page.evaluate(`window.__dets = ${L}`); await sleep(3000);
    const p = personAt(seats, 21); await page.evaluate(`window.__dets = ${JSON.stringify(all.concat([{ cls: "phone", x: p.x + p.w / 2, y: p.y + p.h / 2, w: 0.02, h: 0.03, score: 0.9 }]))}`);
    ttf.phone_check = await wait("phone", "22", "check", 15000);
    return { label: "synthetic", what: "real exam-hall.html + Chrome built-in fake camera + scripted detections (no model)", students: N, seatsInPage: seats.length, detectionLoopSetting: "5 per second (page maximum)", ...win, timeToFlagWallClockMs: ttf,
      flagsSentDuringRun: await page.evaluate("__LQ_EXAM_HALL.sent.length") };
  } finally { await page.close(); }
}

async function partC(browser, base) {
  const pid = browser.proc.pid;
  const page = await browser.newPage(null, { isolated: true, initScripts: [INIT + `
    window.__wrap = () => { const D = window.LQDetect; if (!D || D.__w) return; const f = D.detectCoco; D.detectCoco = async function () { const a = performance.now(); try { return await f.apply(this, arguments); } finally { window.__calls++; window.__turnMs.push(performance.now() - a); } }; D.__w = 1; };
    setInterval(() => window.__wrap && window.__wrap(), 20);`] });
  try {
    await setup(page, base, false);
    const bk = await page.evaluate(`(window.tf && tf.getBackend && tf.getBackend()) || "?"`);
    await page.evaluate(() => document.querySelector("#runBtn").click());
    await page.waitFor("__LQ_EXAM_HALL.monitoring", 15000);
    await sleep(5000); await page.evaluate("window.__turnMs.length = 0");
    const win = await measureWindow(page, SECONDS, pid), ms = await page.evaluate("window.__turnMs.slice()");
    return { label: "synthetic", what: "real exam-hall.html + vendored COCO-SSD on a synthetic camera frame (plain picture, no people): cost only", students: N, tfBackend: bk, 
      frameSize: await page.evaluate(`document.querySelector("#video").videoWidth + "x" + document.querySelector("#video").videoHeight`), ...win,
      detectorMsPerTurn: { p50: r1(pct(ms, 0.5)), p95: r1(pct(ms, 0.95)), max: r1(Math.max(...ms)), n: ms.length } };
  } finally { await page.close(); }
}

/** the newest locked field copy of this tool: relockN/tools/ with the highest N, else tools/ (re-locks never overwrite in place) */
function lockedCopy() {
  const n = readdirSync(FIELD).map(d => /^relock(\d+)$/.exec(d)).filter(Boolean).map(m => +m[1]).sort((a, b) => b - a);
  for (const i of n) { const f = join(FIELD, "relock" + i, "tools", "exam-hall-bench.mjs"); if (existsSync(f)) return f; }
  return join(FIELD, "tools", "exam-hall-bench.mjs");
}

async function main() {
  assertFreeSpace({ label: "tools/exam-hall-bench.mjs" });
  if (loadavg()[0] >= 6) throw new Error("load average " + loadavg()[0].toFixed(1) + " >= 6: not a clean run");
  let lock = null;
  if (!DEV) {
    const copy = lockedCopy(), g = assertLocked(PHASE, [copy]);
    if (g.files[0].sha256 !== sha(join(repo, "tools", "exam-hall-bench.mjs"))) throw new Error("differs from its locked field copy " + copy);
    lock = g.lockCommit;
  }
  const machine = { cpu: cpus()[0].model, logicalCores: cpus().length, ramGB: Math.round(totalmem() / 1073741824), os: release(), node: process.version };
  const head = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repo }).toString().trim();
  const out = { source: "SYNTHETIC: scripted boxes / fake camera; no real student, photo or video", head, at: new Date().toISOString(), machine, seconds: SECONDS, lock, dev: DEV, A: partA() };
  const srv = await serve(repo), browser = await launch();
  try {
    const probe = await browser.newPage(null, { isolated: true }); out.chrome = (/Chrome\/[\d.]+/.exec(await probe.evaluate("navigator.userAgent")) || [null])[0]; await probe.close();
    out.B = await partB(browser, srv.base);
    out.C = await partC(browser, srv.base);
  } finally { await browser.close(); srv.stop(); }
  console.log(JSON.stringify(out, null, 1));
  if (!DEV) {
    mkdirSync(join(FIELD, "results"), { recursive: true });
    const f = join(FIELD, "results", `bench-${out.at.replace(/[:.]/g, "-")}.json`); writeFileSync(f, JSON.stringify(out, null, 1)); console.error("written " + f);
  } else console.error("DEV RUN: nothing written, not a result");
}
await main();
