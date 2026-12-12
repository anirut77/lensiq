// tools/faceread-s2-gzip.mjs — SECOND measurement profile for the face page: the LOCKED S2 harness (tools/faceread-s2.mjs, phase
// faceread-s2-1206) with the pages served gzip-compressed, as the real host does (GitHub Pages, .nojekyll), next to the locked
// uncompressed profile. Owner entry 108 item (B), parked 53. The locked harness is NOT changed and stays the judged profile.
// How: the locked harness source is read, checked equal to its locked field copy (assertLocked + sha256), and run as a copy with
// exactly these substitutions (each must match once, or the tool stops): its static server (tests/e2e/serve.py, no compression)
// -> gzipServe() below; its results folder results/ -> results-gzip/ (file s2gz-<UTC>.json, "server" field added); its relative
// imports -> absolute. Definitions, profile (Fast 3G + 4x CPU, cold cache), photo, runs, medians and the busy rule are the harness's own.
// NOTICE — UNVERIFIED ASSUMPTION (owner entry 112 D): this profile assumes the real host (GitHub Pages) gzips application/wasm
// (vendor/tfjs-backend-wasm*.wasm) as well as the text types. It was NOT checked against the live site (the team does not contact it).
// The numbers that depend on it: "reading after photo" (the wasm engine, about 415 KB raw, is on that route in headless Chrome, which
// has no WebGL; a phone with WebGL does not fetch it) and, a little, "camera ready" when a photo / camera press preloads it. FCP and
// first control do not fetch the wasm. If the host sends .wasm uncompressed, the gzip "reading after photo" here is optimistic.
// Server: python3 http.server's responses (200, Content-Type by extension, Content-Length) plus "Content-Encoding: gzip" (level 6,
// "Vary: Accept-Encoding") for text types and application/wasm when the request accepts gzip; images, fonts, model weights
// (application/octet-stream) and media are sent as they are. Assumption (not measured here): the host compresses the same types.
// Not judged: no target applies to this profile (the locked one is judged); it prints and records the four numbers.
//   node tools/faceread-s2-gzip.mjs [--runs=3] [--cap=120]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { assertFreeSpace } from "./disk-guard.mjs";
import { assertLocked } from "./eval-guard.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PHASE = "faceread-s2-1206";
const FIELD = join(homedir(), "LENSIQ-field", "evals", PHASE);
const HARNESS = join(repo, "tools", "faceread-s2.mjs");
const sha = buf => createHash("sha256").update(buf).digest("hex");

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".txt": "text/plain", ".xml": "text/xml", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".bin": "application/octet-stream" };
const GZ = /^(text\/|application\/(json|manifest\+json|wasm)$|image\/svg\+xml$)/;

/** a static server of `dir` on 127.0.0.1 with gzip for the compressible types; { base, stop } like perf-measure's serve() */
export async function gzipServe(dir) {
  const root = resolve(dir), cache = new Map();
  const srv = createServer((req, res) => {
    let p;
    try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { res.writeHead(400).end(); return; }
    let file = normalize(join(root, p));
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    try { if (statSync(file).isDirectory()) file = join(file, "index.html"); } catch { /* 404 below */ }
    let body;
    try { body = readFileSync(file); } catch { res.writeHead(404, { "Content-Type": "text/html" }).end("not found"); return; }
    const type = TYPES[extname(file).toLowerCase()] || "application/octet-stream";
    const headers = { "Content-Type": type, "Last-Modified": statSync(file).mtime.toUTCString() };
    if (GZ.test(type)) {
      headers.Vary = "Accept-Encoding";
      if (/\bgzip\b/.test(String(req.headers["accept-encoding"] || ""))) {
        const k = file + ":" + body.length;
        if (!cache.has(k)) cache.set(k, gzipSync(body, { level: 6 }));
        body = cache.get(k); headers["Content-Encoding"] = "gzip";
      }
    }
    headers["Content-Length"] = body.length;
    res.writeHead(200, headers);
    res.end(req.method === "HEAD" ? undefined : body);
  });
  await new Promise((ok, no) => { srv.once("error", no); srv.listen(0, "127.0.0.1", ok); });
  const { port } = /** @type {import("node:net").AddressInfo} */ (srv.address());
  return { base: `http://127.0.0.1:${port}`, stop: () => new Promise(r => { srv.closeAllConnections(); srv.close(() => r(undefined)); }) };
}

/** the locked harness source with the gzip substitutions; throws when one does not match exactly once */
export function gzipHarnessSource(src, selfUrl) {
  const abs = rel => pathToFileURL(join(repo, "tools", rel)).href;
  const subs = [
    [`const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");`, `const repo = ${JSON.stringify(repo)};`],
    [`from "./disk-guard.mjs"`, `from ${JSON.stringify(abs("disk-guard.mjs"))}`],
    [`from "./eval-guard.mjs"`, `from ${JSON.stringify(abs("eval-guard.mjs"))}`],
    [`from "./perf-measure.mjs"`, `from ${JSON.stringify(abs("perf-measure.mjs"))}`],
    [`from "../tests/e2e/cdp.mjs"`, `from ${JSON.stringify(pathToFileURL(join(repo, "tests", "e2e", "cdp.mjs")).href)}`],
    [`const srv = await serve(repo);`, `const srv = await globalThis.__lqGzipServe(repo); // ${selfUrl}`],
    [`at: new Date().toISOString(), runs, rows: [] };`,
      `at: new Date().toISOString(), runs, rows: [], server: "gzip (tools/faceread-s2-gzip.mjs: text types + wasm, level 6), not the locked profile" };`],
    [`mkdirSync(join(FIELD, "results"), { recursive: true });`, `mkdirSync(join(FIELD, "results-gzip"), { recursive: true });`],
    [`join(FIELD, "results", \`s2-\${`, `join(FIELD, "results-gzip", \`s2gz-\${`],
    [`console.log(\`faceread.html counted`, `console.log(\`[gzip profile, not judged] faceread.html counted`]
  ];
  let out = src;
  for (const [a, b] of subs) {
    const n = out.split(a).length - 1;
    if (n !== 1) throw new Error(`faceread-s2-gzip: the locked harness changed (${n} matches for ${JSON.stringify(a.slice(0, 60))})`);
    out = out.replace(a, () => b);
  }
  return out;
}

async function main() {
  assertFreeSpace({ label: "tools/faceread-s2-gzip.mjs" });
  // the harness and the photo must be the locked ones (phase faceread-s2-1206); the copy run here differs only by the substitutions
  const g = assertLocked(PHASE, [join(FIELD, "tools", "faceread-s2.mjs"), join(FIELD, "london-001_03.jpg")]);
  const src = readFileSync(HARNESS);
  if (sha(src) !== g.files[0].sha256) throw new Error("tools/faceread-s2.mjs differs from its locked field copy; the gzip profile runs only the locked harness");
  const dir = join(process.env.LQ_SCRATCH || tmpdir(), `faceread-s2-gzip-${process.pid}`);
  mkdirSync(dir, { recursive: true });
  // the copy keeps the harness's file name: its main() compares sha(<repo>/tools/faceread-s2.mjs) with the lock, as when run directly
  const copy = join(dir, "faceread-s2.mjs");
  writeFileSync(copy, gzipHarnessSource(src.toString("utf8"), import.meta.url));
  try {
    globalThis.__lqGzipServe = gzipServe; // handed to the copy (importing this module from it would wait on its own top-level await)
    process.argv[1] = realpathSync(copy); // the copy's "run main() when started directly" test (module URLs are real paths: /tmp, /var)
    await import(pathToFileURL(copy).href);
  } finally { if (existsSync(dir)) rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
