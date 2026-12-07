#!/usr/bin/env node
// tools/gate-camera-mock.mjs — mock ANPR camera for the Gate camera receiver (owner inbox 82 path A; docs/GATE-CAMERA.md).
// Builds vendor payloads from the PUBLIC-doc fixtures in tests/fixtures/gate-camera (synthetic plates only) and either
//   --local                      runs an in-process demo: the real Worker code over an in-memory D1 (no network at all), then
//                                prints what the guard screen would do with each event (always: the guard confirms)
//   --url <base> --site <id>     POSTs one event to a receiver. Only localhost / 127.0.0.1 / [::1] or the TEST Worker
//                                (https://lensiq-api-test.<account>.workers.dev) are accepted; anything else is refused.
//                                The site secret is read from the file given by --secret-file (or GATE_CAMERA_SECRET) and never printed.
//   --vendor axis|hikvision|lensiq  --plate <text>  --lane <id>  --conf <0..1>  --dir in|out  --state new|update|lost  --id <carID>
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes, createHash } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, "..");
const FX = join(ROOT, "tests", "fixtures", "gate-camera");
const require = createRequire(import.meta.url);

/** @param {string} vendor @param {{plate?: string, at?: number, laneId?: string, id?: string, conf?: number, direction?: string, state?: string, region?: string, crop?: boolean}} o */
export function payload(vendor, o = {}) {
  const at = o.at == null ? Date.now() : o.at;
  if (vendor === "axis") {
    const b = JSON.parse(readFileSync(join(FX, "axis-lpv-http-post.json"), "utf8"));
    if (o.plate != null) { b.plateUTF8 = o.plate; b.plateUnicode = o.plate; b.plateText = o.plate; }
    Object.assign(b, { capture_timestamp: String(at), roiID: o.laneId || b.roiID, carID: o.id || b.carID, carState: o.state || "new",
      plateConfidence: String(o.conf == null ? 0.9 : o.conf), carMoveDirection: o.direction || "in" });
    if (o.region != null) b.plateRegion = o.region;
    return { contentType: "application/json", body: JSON.stringify(b) };
  }
  if (vendor === "hikvision") {
    let x = readFileSync(join(FX, "hikvision-isapi-aid.xml"), "utf8");
    const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    x = x.replace(/<dateTime>[^<]*<\/dateTime>/, `<dateTime>${new Date(at).toISOString()}</dateTime>`);
    if (o.plate != null) x = x.replace(/<plate>[^<]*<\/plate>/, `<plate>${esc(o.plate)}</plate>`);
    if (o.laneId) x = x.replace(/<channelID>[^<]*<\/channelID>/, `<channelID>${esc(o.laneId)}</channelID>`);
    if (o.conf != null) x = x.replace(/<confidence>[^<]*<\/confidence>/, `<confidence>${(o.conf * 100).toFixed(1)}</confidence>`);
    if (o.direction === "out") x = x.replace("vehicleEnter<", "vehicleExit<");
    if (o.state === "lost") x = x.replace(">active<", ">inactive<");
    return { contentType: "application/xml", body: x };
  }
  if (vendor === "lensiq") {
    const b = JSON.parse(readFileSync(join(FX, "lensiq-generic.json"), "utf8"));
    for (const k of ["plate", "laneId", "id", "conf", "direction", "state", "region", "crop"]) if (o[k] != null) b[k] = o[k];
    b.at = at;
    return { contentType: "application/json", body: JSON.stringify(b) };
  }
  if (vendor === "dahua") throw new Error("dahua: no public payload documentation found (undocumented); no mock payload");
  throw new Error("unknown vendor " + vendor);
}

/** only a local receiver or the TEST Worker @param {string} url */
export function targetAllowed(url) {
  let u;
  try { u = new URL(url); } catch { return false; }
  if (u.username || u.password) return false;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
  if (local) return u.protocol === "http:" || u.protocol === "https:";
  return u.protocol === "https:" && /^lensiq-api-test\.[a-z0-9-]+\.workers\.dev$/.test(u.hostname);
}

/** in-process demo: real Worker + in-memory D1; Date.now() follows a scripted clock; no network */
export async function localDemo(o = {}) {
  const { createEnv, req } = require("../tests/unit/backend-d1-shim.js");
  const GC = require("../gate-camera.js"), LP = require("../lensiq-plate.js"), GR = require("../gate-rules.js");
  const { handle } = await import(join(ROOT, "backend", "src", "index.js"));
  const realNow = Date.now;
  let clock = o.now == null ? realNow() : o.now;
  Date.now = () => clock;
  const token = randomBytes(24).toString("base64url"); // in-process only, never printed
  const site = "demo-site";
  const env = createEnv({ GATE_CAMERA: "test", GATE_CAMERA_SITE_HASHES: `${site}:${createHash("sha256").update(token).digest("hex")}` });
  const ctx = {
    residents: [{ house: "12/3", plates: [{ key: "กข1234", province: "bangkok" }] }], deny: [],
    passes: [{ code: "V-DEMO01", house: "7", key: "ขค5678", province: "", from: clock - 60000, to: clock + 3600000, uses: 1, used: 0 }]
  };
  const call = async (path, init) => {
    const r = await handle(req(path, { origin: null, ...init, headers: { Authorization: "Bearer " + token, ...(init.headers || {}) } }), env, {});
    return { status: r.status, j: await r.json().catch(() => null) };
  };
  const steps = [
    ["resident", "axis", { plate: "กข1234", region: "Bangkok", id: "601" }],
    ["duplicate", "axis", { plate: "กข1234", region: "Bangkok", id: "601" }],
    ["corrected", "axis", { plate: "กข1234", region: "Bangkok", id: "601", state: "update", conf: 0.95 }],
    ["visitor", "hikvision", { plate: "ขค5678", laneId: "2" }],
    ["unknown", "lensiq", { plate: "ฉช9999", id: "edge-1:0002", laneId: "in-2" }],
    ["unreadable", "lensiq", { plate: "", id: "edge-1:0003", laneId: "in-3" }],
    ["stale", "axis", { plate: "กข7777", id: "602", ageSec: 600 }]
  ];
  const rows = [];
  try {
    for (const [name, vendor, p] of steps) {
      clock += 1500;
      const pl = payload(vendor, { ...p, at: clock - (p.ageSec || 0) * 1000 });
      const r = await call(`/v1/gate/camera/${site}/events?vendor=${vendor}`, { method: "POST", body: pl.body, headers: { "Content-Type": pl.contentType } });
      const row = { name, vendor, http: r.status, action: r.j && r.j.action || "", stored: !!(r.j && r.j.action && r.j.action !== "dup" && r.j.action !== "ignore"),
        status: "manual", check: "manual", auto: false, why: r.j && r.j.stale ? "stale" : (r.j && r.j.code) || "" };
      if (r.j && r.j.id && !r.j.stale) {
        const g = await call(`/v1/gate/camera/${site}/events`, { method: "GET" });
        const ev = ((g.j && g.j.events) || []).find(e => e.id === r.j.id);
        const d = GC.decide(ev, ctx, { LP, GR, now: clock + 300 });
        Object.assign(row, { status: d.status, check: d.check, auto: d.auto, why: d.why, plate: ev ? ev.plate : "" });
      }
      rows.push(row);
    }
  } finally { Date.now = realNow; }
  if (!o.quiet) {
    console.log("Local demo (in-process Worker, in-memory D1, no network). Every camera read waits for the guard:");
    for (const r of rows) {
      const why = r.why ? " (" + r.why + ")" : "";
      console.log(`  ${r.name.padEnd(11)} ${r.vendor.padEnd(9)} HTTP ${r.http}  ${String(r.action || "-").padEnd(6)} -> ${r.status.padEnd(8)} check=${r.check} auto=${r.auto}${why}`);
    }
  }
  return { rows };
}

async function main(a) {
  const val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  if (a.includes("--local")) { await localDemo({}); return 0; }
  const base = val("--url"), site = val("--site"), vendor = val("--vendor") || "axis";
  if (!base || !site) { console.error("usage: --local | --url <base> --site <id> [--vendor axis|hikvision|lensiq] [--plate ...] [--secret-file <file>]"); return 2; }
  if (!targetAllowed(base)) { console.error("Refused: only localhost or https://lensiq-api-test.<account>.workers.dev (test Worker)."); return 1; }
  const tf = val("--secret-file");
  const secret = (tf ? readFileSync(resolve(tf), "utf8") : process.env.GATE_CAMERA_SECRET || "").trim();
  if (!secret) { console.error("No site secret: give --secret-file <file> or set GATE_CAMERA_SECRET."); return 2; }
  const p = payload(vendor, { plate: val("--plate"), laneId: val("--lane"), id: val("--id"), conf: val("--conf") == null ? undefined : Number(val("--conf")),
    direction: val("--dir"), state: val("--state") });
  const r = await fetch(`${base.replace(/\/+$/, "")}/v1/gate/camera/${encodeURIComponent(site)}/events?vendor=${vendor}`,
    { method: "POST", headers: { "Content-Type": p.contentType, Authorization: "Bearer " + secret }, body: p.body });
  const j = await r.json().catch(() => null);
  console.log(`HTTP ${r.status} ${j ? JSON.stringify({ action: j.action, stale: j.stale, code: j.code }) : ""}`);
  return r.ok ? 0 : 1;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).then(c => { process.exitCode = c; });
