#!/usr/bin/env node
// tests/e2e/run.mjs — serves the repo with tests/e2e/serve.py (python http.server, threaded, backlog 128) on 127.0.0.1:<random>, then runs every
// tests/e2e/*.e2e.mjs against headless Chrome (no WebGL). Exits non-zero on any failure.
//   node tests/e2e/run.mjs [filter ...]  files whose name contains any filter word; LQ_BASE=http://127.0.0.1:8000 reuses a server
//   --retry=N / LQ_RETRY=N   re-run a failing file up to N times (CI uses 1); only the last attempt counts
//   LQ_FILE_TIMEOUT=ms       per-file time limit (default 900000 = 15 min) — a hung file fails instead of blocking the run;
//                            the message also names the 1-minute load average and the other heavy jobs (tools/load-guard.mjs busyNote)
//   --shard=i/n              run only shard i of n (tools/e2e-shards.mjs assign(); CI runs n jobs); no filter words with it
//   --mac-last               with --shard: the WebKit files (*webkit*) form the last shard only (CI runs it on macOS)
//   --manifest=path          write {shard, total, assigned, ran, passed, failed} as JSON at the end; CI's shard check job
//                            (tools/e2e-shards.mjs --check) turns CI red unless every test file ran exactly once
// Throw-away Chrome profiles (owner request 2026-11-13): profile folders left by an earlier killed run are swept first; a
// file that leaves a Chrome open FAILS (the runner closes it); the run FAILS if any profile folder it made is still on disk.
// Disk guard (owner order 2026-11-15): tools/disk-guard.mjs stops the run with exit 75 when free disk space is under 5 GB, before the
// server or Chrome starts and again before every test file (browsers closed, profile folders removed, server stopped). Skipped on
// CI runners and with LQ_DISK_GUARD=off: an environment precondition, not a test result. LQ_DISK_MIN_GB changes the limit.
// Load guard (owner decision 205, 2026-11-20): tools/load-guard.mjs then holds one heavy-job slot for the whole run (queues while the
// 1-minute load is over the limit or the slots are full; exit 75 after the maximum wait). A no-op on CI runners.
// Each *.e2e.mjs exports `default async function (ctx)`; ctx = {base, launch, check(name, fn), skip(name, why), fakeCams}.
import { spawn } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { closeAll, launch, leftoverProfiles, openBrowsers, sweepStale } from "./cdp.mjs";
import { allFiles, assign, baseFor, parseShard, weights } from "../../tools/e2e-shards.mjs";
import { EXIT_LOW_DISK, assertFreeSpace, checkFreeSpace } from "../../tools/disk-guard.mjs";
import { busyNote, holdSlot } from "../../tools/load-guard.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..");
const argv = process.argv.slice(2);
const retryArg = argv.find(a => a.startsWith("--retry="));
const RETRY = Math.max(0, parseInt(retryArg ? retryArg.slice(8) : process.env.LQ_RETRY || "0", 10) || 0);
const FILE_TIMEOUT = parseInt(process.env.LQ_FILE_TIMEOUT || "900000", 10) || 900000;
const filters = argv.filter(a => !a.startsWith("--"));
const shardArg = argv.find(a => a.startsWith("--shard="));
const manifestArg = argv.find(a => a.startsWith("--manifest="));
const SHARD = shardArg ? parseShard(shardArg.slice(8)) : null;
if (SHARD && filters.length) { console.error("--shard cannot be combined with filter words"); process.exit(2); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
assertFreeSpace({ label: "tests/e2e/run.mjs" }); // before the server and before any Chrome
// load guard: queues while the load is over the limit or the job slots are full. While queued, the disk guard is re-checked every
// round, so a run that waits stops with exit 75 as soon as the disk fills (nothing has started yet: no server, no Chrome).
await holdSlot({
  label: "tests/e2e/run.mjs",
  onQueued() {
    const room = checkFreeSpace({ label: "tests/e2e/run.mjs" });
    if (room.ok) return;
    console.error(room.message);
    console.error("disk-guard: stopping tests/e2e/run.mjs while it was queued for a load-guard slot (no test file started)");
    process.exit(EXIT_LOW_DISK);
  }
});

function freePort() {
  return new Promise((res, rej) => {
    const s = createServer(); s.unref(); s.on("error", rej);
    s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => res(port)); });
  });
}

let server = null, base = process.env.LQ_BASE ? process.env.LQ_BASE.replace(/\/$/, "") : null;
if (!base) {
  const port = await freePort();
  // tests/e2e/serve.py = python's http.server handler, threaded, listen backlog 128 (the stock server's 5 resets
  // connections when several runs share a loaded machine)
  server = spawn("python3", [join(repo, "tests", "e2e", "serve.py"), String(port), "127.0.0.1", repo], { stdio: ["ignore", "ignore", "pipe"] });
  server.stderr.on("data", () => {}); // access log
  base = `http://127.0.0.1:${port}`;
  let ok = false;
  for (let i = 0; i < 100 && !ok; i++) {
    try { ok = (await fetch(base + "/index.html")).ok; } catch { await sleep(100); }
  }
  if (!ok) { server.kill(); console.error("http.server did not start"); process.exit(2); }
}
const stopServer = () => { if (server && server.exitCode == null) server.kill(); };
process.on("exit", stopServer);
process.on("SIGINT", () => { stopServer(); process.exit(130); });

{
  const sw = sweepStale();
  if (sw.removed.length) console.log(`removed ${sw.removed.length} Chrome test profile folder(s) left by an earlier stopped run`);
}
const fakeCams = readFileSync(join(here, "fake-cams.js"), "utf8");
const MAC_LAST = argv.includes("--mac-last");
if (MAC_LAST && !SHARD) { console.error("--mac-last needs --shard=i/n"); process.exit(2); }
const files = SHARD ? assign(allFiles(), weights(), SHARD.n, { macLast: MAC_LAST, base: baseFor(SHARD.n, MAC_LAST) })[SHARD.i - 1]
  : readdirSync(here).filter(f => f.endsWith(".e2e.mjs") && (!filters.length || filters.some(w => f.includes(w)))).sort();
const ran = [];
let pass = 0, fail = 0, skipped = 0;
const t0 = Date.now();
console.log(`LENSIQ e2e — ${base} — ${files.length} file(s)${SHARD ? ` — shard ${SHARD.i}/${SHARD.n}` : ""}`);
const flaky = [];
/** free space fell under the limit mid-run: close every Chrome, remove the profile folders, stop the server, exit 75 */
async function stopForLowDisk(message, nextFile) {
  console.error(message);
  console.error(`disk-guard: stopping the e2e run before ${nextFile} (${ran.length} of ${files.length} file(s) done); ${pass} passed, ${fail} failed so far`);
  await closeAll();
  for (const d of leftoverProfiles()) rmSync(d, { recursive: true, force: true });
  sweepStale();
  stopServer();
  process.exit(EXIT_LOW_DISK);
}
for (const f of files) {
  const room = checkFreeSpace({ label: "tests/e2e/run.mjs" }); // before every file, so a long run stops cleanly when the disk fills
  if (!room.ok) await stopForLowDisk(room.message, f);
  for (let attempt = 0; attempt <= RETRY; attempt++) {
    const last = attempt === RETRY;
    let fp = 0, ff = 0, fs = 0;
    console.log(attempt ? `\n# ${f} (retry ${attempt}/${RETRY})` : `\n# ${f}`);
    const ctx = {
      base, launch, fakeCams, repo,
      async check(name, fn) {
        const s = Date.now();
        try { await fn(); fp++; console.log(`  ok   ${name} (${Date.now() - s} ms)`); }
        catch (e) { ff++; console.log(`  FAIL ${name} (${Date.now() - s} ms)\n       ${String(e && e.stack || e).split("\n").slice(0, 4).join("\n       ")}`); }
      },
      skip(name, why) { fs++; console.log(`  skip ${name}${why ? " — " + why : ""}`); }
    };
    let timer;
    try {
      const mod = await import(pathToFileURL(join(here, f)).href);
      await Promise.race([mod.default(ctx), new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`timed out after ${FILE_TIMEOUT} ms; ${busyNote()}`)), FILE_TIMEOUT); })]);
    } catch (e) { ff++; console.log(`  FAIL ${f} crashed: ${e && e.stack || e}`); }
    finally { clearTimeout(timer); }
    const open = openBrowsers();
    if (open) {
      await closeAll(); ff++;
      console.log(`  FAIL ${f} left ${open} Chrome browser(s) open — close every launch() in a finally block (the runner closed it)`);
    }
    if (!ff || last) {
      pass += fp; fail += ff; skipped += fs;
      if (!ff && attempt) flaky.push(f);
      break;
    }
    console.log(`  (${ff} failure(s) — retrying ${f})`);
  }
  ran.push(f);
}
const left = leftoverProfiles();
if (left.length) {
  fail++;
  console.log(`\nFAIL ${left.length} throw-away Chrome profile folder(s) still on disk after the run:\n  ${left.slice(0, 10).join("\n  ")}`);
}
if (flaky.length) console.log(`\nflaky (passed on retry): ${flaky.join(", ")}`);
console.log(`\n${pass} passed, ${fail} failed, ${skipped} skipped — ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (manifestArg) {
  writeFileSync(manifestArg.slice(11), JSON.stringify({ shard: SHARD ? SHARD.i : 1, total: SHARD ? SHARD.n : 1, assigned: files, ran, passed: pass, failed: fail,
    seconds: Math.round((Date.now() - t0) / 1000) }, null, 1) + "\n");
}
stopServer();
process.exit(fail ? 1 : 0);
