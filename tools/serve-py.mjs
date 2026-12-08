// tools/serve-py.mjs — the static server of the headless tools (perf-measure / the S1 budget and S2 harnesses, print-samples,
// palm-trial): tests/e2e/serve.py, the same server tests/e2e/run.mjs starts (Python's http.server handler, so the same responses,
// headers and MIME types as `python3 -m http.server`, threaded, listen backlog 128). The stock server's backlog of 5 makes macOS
// reset a burst of ~30 script requests (luckycolor.html: #recBox empty 21 of 60 loads, lucky-1208); tests/unit/tools-serve-1208.test.js.
//   const { base, port, stop } = await servePy(dir)   127.0.0.1, a free port; resolves once /index.html answers; stop() ends it
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SERVE_PY = join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), "tests", "e2e", "serve.py");
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** a free TCP port on 127.0.0.1 */
export function freePort() {
  return new Promise((res, rej) => {
    const s = createServer(); s.unref(); s.on("error", rej);
    s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => res(port)); });
  });
}

/** serve `dir` with tests/e2e/serve.py on 127.0.0.1:<port> (a free port when 0); `tries` x 100 ms for /index.html to answer */
export async function servePy(dir, { port = 0, tries = 100 } = {}) {
  const p = port || await freePort();
  const proc = spawn("python3", [SERVE_PY, String(p), "127.0.0.1", resolve(dir)], { stdio: ["ignore", "ignore", "pipe"] });
  proc.stderr.on("data", () => {}); // access log
  const exited = new Promise(r => proc.once("exit", r));
  const stop = async () => { if (proc.exitCode == null && proc.signalCode == null) { proc.kill(); await exited; } };
  const base = `http://127.0.0.1:${p}`;
  for (let i = 0; i < tries; i++) {
    if (proc.exitCode != null) break;
    try { if ((await fetch(base + "/index.html")).ok) return { base, port: p, proc, stop }; } catch { await sleep(100); }
  }
  await stop(); throw new Error(`tests/e2e/serve.py did not start on ${base}`);
}
