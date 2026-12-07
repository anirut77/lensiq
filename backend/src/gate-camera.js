// backend/src/gate-camera.js — Gate "Path A" receiver: plate events from an external ANPR camera (owner inbox entry 82,
// docs/GATE-CAMERA.md). TEST DEPLOYMENT ONLY: answers 404 gate_camera_off unless GATE_CAMERA = "test" (trimmed, any case), before
// any D1 statement; [vars] (customer template) and production ship "off". The committed [env.test] PUBLIC_ROUTES list does not
// contain the route either: tools/gate-camera-enable-route.mjs adds it when the owner approves.
//
//   POST /v1/gate/camera/:site/events?vendor=axis|hikvision|lensiq   (Authorization: Bearer <site token>)
//        202 {ok, id, action:"new"|"update"|"dup"|"ignore"} · 202 {ok, stale:true, stored:false} · 4xx with a code
//   GET  /v1/gate/camera/:site/events[?since=<receivedAt ms>]        (same token) -> {events:[...]} newest first, at most 50
//
// Auth (before D1): GATE_CAMERA_SITE_HASHES = "site:sha256hex(token),..." (hashes only: a token is never a var and is never
// logged or echoed). Nothing configured -> 503 gate_camera_not_paired (fail closed).
// Stored: plate text, region text, camera / lane id, camera time, receive time, direction, confidence, state, crop FLAG. Never an
// image, never the vendor payload. Rows older than GATE_CAMERA_KEEP_HOURS (default 24, 1..168) are deleted on the next write for
// that site. Events whose camera time is more than GATE_CAMERA_MAX_AGE_SEC (default 120) from now are not stored (stale).
// The receiver never opens anything: deciding stays on the guard's device (gate-camera.js decide(): never auto-open).
import GateCameraModule from "../../gate-camera.js";
import { sha256Hex, timingSafeEqual } from "./crypto.js";
import { HttpError, intVar, json, readText } from "./util.js";

/** @type {any} */
const GC = GateCameraModule;
export const GATE_CAMERA_OFF_BODY = Object.freeze({ error: "the camera receiver is not enabled in this deployment (gate_camera_off)", code: "gate_camera_off" });
export const MAX_BODY = 512 * 1024;
const PATH_RE = /^\/v1\/gate\/camera\/([^/]+)\/events$/;
const SITE_RE = /^[a-z0-9][a-z0-9-]{1,31}$/;
const COLS = "id, source, camera_id, lane_id, plate, region, direction, conf, state, crop, at, received_at";

/** @param {any} env */
export const gateCameraEnabled = env => String((env && env.GATE_CAMERA) || "").trim().toLowerCase() === "test";
/** @param {string} p */
export const isGateCameraPath = p => p === "/v1/gate/camera" || p.startsWith("/v1/gate/camera/");

/** "site:hex,site:hex" -> Map, or null when the value is malformed (fail closed) @param {any} v */
export function parseSiteHashes(v) {
  const s = String(v || "").trim();
  if (!s) return new Map();
  const m = new Map();
  for (const part of s.split(",")) {
    const x = /^([a-z0-9][a-z0-9-]{1,31}):([0-9a-f]{64})$/.exec(part.trim());
    if (!x) return null;
    m.set(x[1], x[2]);
  }
  return m;
}

/** @param {Request} request @param {any} env @param {string} site */
async function authorise(request, env, site) {
  const hashes = parseSiteHashes(env.GATE_CAMERA_SITE_HASHES);
  if (!hashes || hashes.size === 0) throw new HttpError(503, "this camera site is not paired yet (gate_camera_not_paired)", { code: "gate_camera_not_paired" });
  const h = request.headers.get("Authorization") || "";
  const tok = /^Bearer ([\x21-\x7e]{16,256})$/.exec(h);
  const want = hashes.get(site);
  // always hash something, so a wrong site and a wrong token take the same time
  const got = await sha256Hex(tok ? tok[1] : "-");
  if (!tok || !want || !timingSafeEqual(got, want)) throw new HttpError(401, "unauthorized", { code: "unauthorized" });
}

const rowOut = r => ({ id: r.id, source: r.source, cameraId: r.camera_id, laneId: r.lane_id, at: r.at, receivedAt: r.received_at, plate: r.plate, region: r.region,
  direction: r.direction, conf: r.conf, state: r.state, crop: !!r.crop });

/**
 * @param {Request} request @param {any} env @param {URL} url @param {Record<string, string>} cors
 * @returns {Promise<Response>}
 */
export async function gateCameraRoute(request, env, url, cors) {
  const m = PATH_RE.exec(url.pathname);
  const reply = (b, s = 200) => json(b, s, cors);
  if (!m || !SITE_RE.test(m[1])) return reply({ error: "not found", code: "not_found" }, 404);
  const site = m[1];
  if (request.method !== "POST" && request.method !== "GET") return reply({ error: "method not allowed" }, 405);
  await authorise(request, env, site);
  const now = Date.now();
  if (request.method === "GET") {
    const since = Math.max(0, Math.floor(Number(url.searchParams.get("since")) || 0));
    const r = await env.DB.prepare(`SELECT ${COLS} FROM gate_camera_events WHERE site = ? AND received_at > ? ORDER BY received_at DESC LIMIT 50`).bind(site, since).all();
    return reply({ events: (r.results || []).map(rowOut) });
  }
  const vendor = String(url.searchParams.get("vendor") || "").toLowerCase();
  if (!GC.VENDORS.includes(vendor)) return reply({ error: "vendor must be one of " + GC.VENDORS.join(", "), code: "vendor_unknown" }, 400);
  if (vendor === "dahua") return reply({ error: "no public payload documentation for this vendor (vendor_undocumented)", code: "vendor_undocumented" }, 422);
  const ct = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  const types = vendor === "hikvision" ? ["application/xml", "text/xml"] : ["application/json"];
  if (!types.includes(ct)) return reply({ error: "send " + types.join(" or ") + " without images (images are not accepted)", code: "unsupported_type" }, 415);
  const text = await readText(request, MAX_BODY);
  let body = text;
  if (vendor !== "hikvision") { try { body = JSON.parse(text); } catch { return reply({ error: "invalid JSON", code: "bad_json" }, 400); } }
  const n = GC.normalize(vendor, body, { site, receivedAt: now });
  if (!n.ok) return reply({ error: "the event could not be read (" + n.why + ")", code: n.why }, 422);
  const ev = n.event;
  const maxAge = intVar(env.GATE_CAMERA_MAX_AGE_SEC, 120, 5, 600) * 1000;
  if (Math.abs(now - ev.at) > maxAge) return reply({ ok: true, id: ev.id, stale: true, stored: false }, 202);
  const keep = intVar(env.GATE_CAMERA_KEEP_HOURS, 24, 1, 168) * 3600 * 1000;
  const windowSec = intVar(env.GATE_CAMERA_DEDUP_SEC, 10, 0, 300);
  await env.DB.prepare("DELETE FROM gate_camera_events WHERE site = ? AND received_at < ?").bind(site, now - keep).run();
  const recent = await env.DB.prepare("SELECT id, plate, lane_id, at, state FROM gate_camera_events WHERE site = ? AND (id = ? OR (lane_id = ? AND plate = ? AND at BETWEEN ? AND ?))")
    .bind(site, ev.id, ev.laneId, ev.plate, ev.at - windowSec * 1000, ev.at + windowSec * 1000).all();
  // receive time is a strictly increasing cursor per site (GET ?since= never skips an event that arrived in the same millisecond)
  const last = await env.DB.prepare("SELECT MAX(received_at) AS m FROM gate_camera_events WHERE site = ?").bind(site).first();
  const recv = Math.max(now, (last && Number(last.m)) ? Number(last.m) + 1 : 0);
  const d = GC.dedupe((recent.results || []).map(r => ({ id: r.id, plate: r.plate, laneId: r.lane_id, at: r.at, state: r.state })), ev, { windowSec });
  if (d.action === "new") {
    await env.DB.prepare(`INSERT INTO gate_camera_events (site, ${COLS}) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(site, ev.id, ev.source, ev.cameraId, ev.laneId, ev.plate, ev.region, ev.direction, ev.conf, ev.state, ev.crop ? 1 : 0, ev.at, recv).run();
  } else if (d.action === "update") {
    await env.DB.prepare("UPDATE gate_camera_events SET plate = ?, region = ?, direction = ?, conf = ?, state = ?, crop = ?, at = ?, received_at = ? WHERE site = ? AND id = ?")
      .bind(ev.plate, ev.region, ev.direction, ev.conf, ev.state, ev.crop ? 1 : 0, ev.at, recv, site, ev.id).run();
  }
  return reply({ ok: true, id: ev.id, action: d.action }, 202);
}
