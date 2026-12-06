/* gate-camera.js — LQGateCamera: plate events from an external ANPR camera (Gate "Path A", docs/GATE-CAMERA.md). Pure functions,
 * no network, no storage; unit-tested in tests/unit/gate-camera.test.js. Browser: window.LQGateCamera (after lensiq-plate.js and
 * gate-rules.js) · Node / Worker: module.exports (backend/src/gate-camera.js imports it).
 *
 * Adapters are built from PUBLIC vendor documentation only (FIELD_SOURCES cites the page per field). No vendor code, firmware or
 * SDK is used or inspected.
 *   normalize(vendor, body, {site, receivedAt}) -> {ok:true, event} | {ok:false, why}
 *     vendor: "axis" (License Plate Verifier HTTP POST JSON) | "hikvision" (ISAPI EventNotificationAlert, AID / PlateInfo XML) |
 *             "lensiq" (our own JSON, for edge boxes, the LAN receiver and the mock camera) | "dahua" (refused: no public doc)
 *     event = {id, source, site, cameraId, laneId, at (camera time, ms), receivedAt, plate, region, direction:"in"|"out"|"unknown",
 *              conf (0..1 or null), state:"new"|"update"|"lost", crop (boolean: the camera offered an image; never the bytes)}
 *   dedupe(recent, ev, {windowSec=10}) -> {action:"new"|"update"|"dup"|"ignore", replaces?}
 *   freshness(ev, now, {staleSec=10}) -> "fresh"|"stale"
 *   decide(ev, {residents, deny, passes}, {LP, GR, now, staleSec}) -> GateRules.decide result + {source:"camera", auto:false,
 *     check:"guard"|"manual", why}. FAIL-SAFE: auto is ALWAYS false; stale / lost / unreadable -> status "manual"; unknown ->
 *     check "manual". The guard confirms every camera read (CLAUDE.md: a person confirms every plate read).
 *   toLaneRead(ev, {LP, now, staleSec}) -> read object for GateKit setRead (conf 0, camConf apart, source "camera") or null.
 */
(function (root, factory) {
  const m = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = m; else /** @type {any} */ (root).LQGateCamera = m;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const g = /** @type {any} */ (typeof self !== "undefined" ? self : {});
  const AXIS_DOC = "https://developer.axis.com/vapix/applications/license-plate-verifier-api/";
  const HIK_DOC = "https://open.hikvision.com/hardware/XMLs/XML_EventNotificationAlert.html";
  const VENDORS = Object.freeze(["axis", "hikvision", "dahua", "lensiq"]);
  /** normalised field -> vendor field + the public page it was read on (2026-12-06) */
  const FIELD_SOURCES = Object.freeze({
    axis: Object.freeze({
      plate: { field: "plateUTF8 (then plateUnicode, plateText)", doc: AXIS_DOC + "#push-events" },
      at: { field: "capture_timestamp (UNIX ms, UTC)", doc: AXIS_DOC + "#push-events" },
      cameraId: { field: "camera_info.SerialNumber (then sensorProviderID)", doc: AXIS_DOC + "#push-events" },
      laneId: { field: "roiID", doc: AXIS_DOC + "#push-events" },
      direction: { field: "carMoveDirection (samples: in, out, unknown)", doc: AXIS_DOC + "#push-events" },
      state: { field: "carState (new, update, lost)", doc: AXIS_DOC + "#push-events" },
      region: { field: "plateRegion", doc: AXIS_DOC + "#push-events" },
      conf: { field: "plateConfidence (sample 0.737210; scale not stated: values outside 0..1 are dropped)", doc: AXIS_DOC + "#push-events" },
      crop: { field: "imageArray (TCP sample) / plateImageType / imageFile2: presence only", doc: AXIS_DOC + "#push-events" },
      id: { field: "camera_info.SerialNumber + carID (internal runtime plate id)", doc: AXIS_DOC + "#push-events" }
    }),
    hikvision: Object.freeze({
      plate: { field: "AID/PlateInfo/plate", doc: HIK_DOC },
      at: { field: "dateTime (ISO 8601)", doc: HIK_DOC },
      cameraId: { field: "macAddress (then ipAddress)", doc: HIK_DOC },
      laneId: { field: "channelID", doc: HIK_DOC },
      direction: { field: "AID/VehicleInfo/vehicleEnterState (vehicleEnter, vehicleExit)", doc: HIK_DOC },
      state: { field: "eventState (active, inactive)", doc: HIK_DOC },
      conf: { field: "AID/PlateInfo/confidence (0..100.0)", doc: HIK_DOC },
      id: { field: "cameraId + channelID + dateTime", doc: HIK_DOC }
    }),
    dahua: null,
    lensiq: Object.freeze({ all: { field: "LENSIQ normalised JSON", doc: "docs/GATE-CAMERA.md" } })
  });

  const str = (v, max) => (v == null ? "" : String(v)).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
  const idStr = (v, max) => str(v, 400).replace(/[^\w:.\-+@]/g, "").slice(0, max);
  /** Thai letters / digits / A-Z only, separators removed; anything else (or > 16 chars) -> "" (manual check later) */
  function cleanPlate(v) {
    if (v == null || typeof v === "object") return "";
    const s = String(v).normalize("NFC").toUpperCase().replace(/[\s\-·.·_]/g, "");
    return s.length <= 16 && /^[0-9A-Zก-๎]*$/.test(s) ? s : "";
  }
  const dir = v => { const s = String(v == null ? "" : v).toLowerCase(); return s === "in" || s === "out" ? s : "unknown"; };
  const st = v => { const s = String(v == null ? "" : v).toLowerCase(); return s === "update" || s === "lost" ? s : "new"; };
  const unit = v => { const n = typeof v === "number" ? v : v == null || v === "" ? NaN : Number(v); return Number.isFinite(n) && n >= 0 && n <= 1 ? n : null; };
  function msOf(v) {
    if (v == null || v === "") return null;
    if (typeof v === "number") return Number.isFinite(v) && v > 0 ? Math.round(v) : null;
    const s = String(v).trim();
    if (/^\d{10,16}$/.test(s)) return Number(s);
    const t = Date.parse(s);
    return Number.isFinite(t) ? t : null;
  }
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const parseJson = b => { if (typeof b !== "string") return b; try { return JSON.parse(b); } catch { return null; } };

  /* ---------- tiny XML reader: element text by path, no DTD / entities beyond the five + numeric ---------- */
  function xmlDecode(s) {
    return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&(lt|gt|amp|quot|apos|#\d{1,7}|#x[0-9a-f]{1,6});/gi, (m, e) => {
      const k = e.toLowerCase();
      if (k === "lt") return "<"; if (k === "gt") return ">"; if (k === "amp") return "&"; if (k === "quot") return "\""; if (k === "apos") return "'";
      const n = k[1] === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    });
  }
  /** inner text of the first element at path a/b/c (namespace prefixes ignored) or "" */
  function xmlText(xml, path) {
    let scope = xml;
    for (const name of path.split("/")) {
      const re = new RegExp("<(?:[\\w.-]+:)?" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?" + name + "\\s*>");
      const m = re.exec(scope);
      if (!m) return "";
      scope = m[1];
    }
    return xmlDecode(scope).trim();
  }

  function event(o) {
    return { id: idStr(o.id, 80), source: o.source, site: idStr(o.site, 32), cameraId: idStr(o.cameraId, 40), laneId: idStr(o.laneId, 40), at: o.at,
      receivedAt: o.receivedAt, plate: cleanPlate(o.plate), region: str(o.region, 60), direction: dir(o.direction), conf: o.conf, state: st(o.state), crop: !!o.crop };
  }

  const adapters = {
    axis(body, o) {
      const b = parseJson(body);
      if (!isObj(b)) return { ok: false, why: "bad_payload" };
      const at = msOf(b.capture_timestamp);
      if (at == null) return { ok: false, why: "no_time" };
      const ci = isObj(b.camera_info) ? b.camera_info : {};
      const cameraId = str(ci.SerialNumber, 40) || str(b.sensorProviderID, 40) || "axis";
      const plate = [b.plateUTF8, b.plateUnicode, b.plateText].find(v => v != null && String(v).trim() !== "");
      const crop = (Array.isArray(b.imageArray) && b.imageArray.length > 0) || !!str(b.plateImageType, 20) || !!str(b.imageFile2, 200);
      return { ok: true, event: event({ id: cameraId + ":" + (str(b.carID, 40) || String(at)), source: "axis", site: o.site, cameraId, laneId: str(b.roiID, 40), at,
        receivedAt: o.receivedAt, plate, region: b.plateRegion, direction: b.carMoveDirection, conf: unit(b.plateConfidence), state: b.carState, crop }) };
    },
    hikvision(body, o) {
      if (typeof body !== "string" || /<!DOCTYPE|<!ENTITY/i.test(body)) return { ok: false, why: "bad_payload" };
      if (!/<(?:[\w.-]+:)?EventNotificationAlert[\s>]/.test(body)) return { ok: false, why: "bad_payload" };
      const x = (p) => xmlText(body, "EventNotificationAlert/" + p);
      if (x("eventType") !== "AID") return { ok: false, why: "event_unsupported" };
      const at = msOf(x("dateTime"));
      if (at == null) return { ok: false, why: "no_time" };
      const cameraId = str(x("macAddress"), 40) || str(x("ipAddress"), 40) || "hikvision", ch = str(x("channelID"), 40);
      const c = Number(x("AID/PlateInfo/confidence"));
      const enter = x("AID/VehicleInfo/vehicleEnterState");
      return { ok: true, event: event({ id: cameraId + ":" + ch + ":" + at, source: "hikvision", site: o.site, cameraId, laneId: ch, at, receivedAt: o.receivedAt,
        plate: x("AID/PlateInfo/plate"), region: "", direction: enter === "vehicleEnter" ? "in" : enter === "vehicleExit" ? "out" : "unknown",
        conf: x("AID/PlateInfo/confidence") !== "" && Number.isFinite(c) && c >= 0 && c <= 100 ? c / 100 : null,
        state: x("eventState") === "inactive" ? "lost" : "new", crop: false }) };
    },
    lensiq(body, o) {
      const b = parseJson(body);
      if (!isObj(b)) return { ok: false, why: "bad_payload" };
      const at = msOf(b.at);
      if (at == null) return { ok: false, why: "no_time" };
      const cameraId = str(b.cameraId, 40) || "camera";
      return { ok: true, event: event({ id: str(b.id, 400) || cameraId + ":" + at, source: "lensiq", site: o.site, cameraId, laneId: b.laneId, at, receivedAt: o.receivedAt,
        plate: b.plate, region: b.region, direction: b.direction, conf: unit(b.conf), state: b.state, crop: b.crop === true }) };
    }
  };

  function normalize(vendor, body, o = {}) {
    const v = String(vendor || "").toLowerCase();
    if (v === "dahua") return { ok: false, why: "vendor_undocumented" };
    if (!Object.prototype.hasOwnProperty.call(adapters, v)) return { ok: false, why: "vendor_unknown" };
    const opt = { site: o.site || "", receivedAt: o.receivedAt == null ? Date.now() : o.receivedAt };
    try { return adapters[v](body, opt); } catch { return { ok: false, why: "bad_payload" }; }
  }

  /** recent: earlier events of the same site [{id, plate, laneId, at, state}] */
  function dedupe(recent, ev, o = {}) {
    const win = Math.max(0, o.windowSec == null ? 10 : +o.windowSec) * 1000;
    if (!ev || ev.state === "lost") return { action: "ignore" };
    const same = (recent || []).find(r => r.id === ev.id);
    if (same) return ev.state === "update" ? { action: "update", replaces: same.id } : { action: "dup" };
    if (ev.plate && (recent || []).some(r => r.plate === ev.plate && r.laneId === ev.laneId && Math.abs(ev.at - r.at) <= win)) return { action: "dup" };
    return { action: "new" };
  }
  function freshness(ev, now, o = {}) {
    const lim = Math.max(1, o.staleSec == null ? 10 : +o.staleSec) * 1000;
    return ev && Number.isFinite(ev.at) && Math.abs(now - ev.at) <= lim ? "fresh" : "stale";
  }
  /** camera region text -> our province id when it names one (Thai or English name), else "" */
  function provinceOf(LP, region) {
    const r = String(region || "").trim().toLowerCase();
    if (!r || !LP || !LP.PROVINCES) return "";
    const p = LP.PROVINCES.find(x => x.th === r || String(x.en).toLowerCase() === r);
    return p ? p.id : "";
  }

  function decide(ev, ctx, o = {}) {
    const LP = o.LP || g.LQPlate, GR = o.GR || g.LQGateRules, now = o.now == null ? Date.now() : o.now;
    const base = { status: "manual", house: "", match: null, pass: null, auto: false, source: "camera", check: "manual", why: "no_event", key: "", province: "", eventId: ev ? ev.id : "" };
    if (!ev) return base;
    if (ev.state === "lost") return { ...base, why: "lost" };
    if (freshness(ev, now, { staleSec: o.staleSec }) !== "fresh") return { ...base, why: "stale" };
    const p = ev.plate ? LP.parse(ev.plate) : { ok: false };
    if (!p.ok) return { ...base, why: "unreadable" };
    const province = provinceOf(LP, ev.region);
    const c = ctx || {};
    const d = GR.decide({ key: p.key, province, conf: 0, agree: 0 }, { residents: c.residents || [], deny: c.deny || [], passes: c.passes || [], now, autoOpen: { on: false } });
    const unknown = d.status === "unknown";
    return { ...d, auto: false, source: "camera", check: unknown ? "manual" : "guard", why: unknown ? "unknown" : "confirm", key: p.key, province, eventId: ev.id };
  }

  function toLaneRead(ev, o = {}) {
    const LP = o.LP || g.LQPlate, now = o.now == null ? Date.now() : o.now;
    if (!ev || ev.state === "lost" || freshness(ev, now, { staleSec: o.staleSec }) !== "fresh" || !ev.plate) return null;
    const p = LP.parse(ev.plate);
    if (!p.ok) return null;
    return { key: p.key, line1: p.line1, province: provinceOf(LP, ev.region), conf: 0, agree: 0, n: 1, camConf: ev.conf == null ? null : ev.conf, source: "camera",
      eventId: ev.id, cameraId: ev.cameraId || "", laneId: ev.laneId || "", camAt: ev.at, at: now, alts: [], leadCheck: false, low: [], tapped: false };
  }

  return { VENDORS, FIELD_SOURCES, AXIS_DOC, HIK_DOC, normalize, dedupe, freshness, decide, toLaneRead, cleanPlate, provinceOf, xmlText };
});
