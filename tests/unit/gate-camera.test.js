"use strict";
// tests/unit/gate-camera.test.js — Gate "Path A": plate events from an external ANPR camera (owner inbox entry 82, design
// docs/GATE-PLATE-PATHS.md section A on branch plate-paths-1206). FIXED TEST SET, locked (evals-locks/gate-camera-1206.sha256,
// ~/LENSIQ-field/evals/gate-camera-1206/) BEFORE gate-camera.js, gate-camera-ui.js, tools/gate-camera-mock.mjs and the page
// wiring were written. Source label: synthetic (fixtures in tests/fixtures/gate-camera, shapes from PUBLIC vendor docs only).
//
//   C1  adapters: Axis LPV HTTP POST JSON, Hikvision ISAPI EventNotificationAlert/AID XML, LENSIQ generic JSON -> one
//       normalised event; Dahua refused (vendor_undocumented); unknown vendor refused; every mapped field cites a public doc
//   C2  input hygiene: plate text cleaned (spaces / dashes, Thai + A-Z + 0-9 only, at most 16 chars, else ""), ids bounded,
//       XML with DOCTYPE / ENTITY refused, missing camera time refused (no_time), images never carried (crop flag only)
//   C3  dedup (pure): same id = dup; carState update replaces the earlier new; same plate + lane inside the window = dup;
//       a "lost" event is ignored
//   C4  fail-safe decision: never auto-open (even with auto-open on, exact resident plate, camera confidence 1.0); stale,
//       lost, unreadable -> manual check; unknown plate -> manual; look-alike / visitor / deny follow GateRules with the guard
//   C5  lane read for the guard screen: conf 0 (camera confidence kept apart as camConf), source "camera"; null when stale
//   C6  page wiring behind the NEW switch LENSIQ_GATE_CAMERA (off by default, absent from the customer config): pages load
//       nothing camera-related unless it is exactly true; village never auto-opens a camera read; the browser part only polls a
//       SAME-ORIGIN path (the pages' CSP connect-src 'self' is unchanged); TH / EN / ZH for every message
//   C7  the UI module in a sandbox: fresh event -> kit.setRead with source camera; stale / unreadable -> manual-check message,
//       no read; feed failure -> "read it yourself" message; a cross-origin feed address is refused
//   C8  mock camera script: builds each vendor payload from the fixtures, sends only to localhost or the lensiq-api-test Worker,
//       never prints the token; the local demo runs in-process (no network) and ends with every read waiting for the guard
//   C9  no vendor code: the fixtures folder holds only small text files (json / xml / txt), no binaries
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync, statSync, existsSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const ROOT = join(__dirname, "..", "..");
const FX = join(ROOT, "tests", "fixtures", "gate-camera");
const read = p => readFileSync(join(ROOT, p), "utf8");
const fx = n => readFileSync(join(FX, n), "utf8");
const LP = require("../../lensiq-plate.js");
const GR = require("../../gate-rules.js");
const GC = () => require("../../gate-camera.js");
const T0 = 1765000000000; // the fixtures' camera time (2025-12-06T05:46:40Z)
const AXIS_DOC = "https://developer.axis.com/vapix/applications/license-plate-verifier-api/";
const HIK_DOC = "https://open.hikvision.com/hardware/XMLs/XML_EventNotificationAlert.html";
const axis = (o = {}) => ({ ...JSON.parse(fx("axis-lpv-http-post.json")), ...o });
const residents = [{ house: "12/3", plates: [{ key: "กข1234", province: "bangkok" }] }];

// ---- C1 adapters ----------------------------------------------------------------------------------------------------
test("C1 Axis LPV HTTP POST -> normalised event (fields per the public API page)", () => {
  const r = GC().normalize("axis", axis(), { site: "test-site", receivedAt: T0 + 500 });
  assert.equal(r.ok, true, JSON.stringify(r));
  const e = r.event;
  assert.equal(e.source, "axis");
  assert.equal(e.site, "test-site");
  assert.equal(e.plate, "กข1234", "plateUTF8 preferred over the ASCII transliteration");
  assert.equal(e.at, T0, "capture_timestamp (UNIX ms, UTC)");
  assert.equal(e.receivedAt, T0 + 500);
  assert.equal(e.cameraId, "TESTSERIAL01", "camera_info.SerialNumber");
  assert.equal(e.laneId, "1", "roiID");
  assert.equal(e.direction, "in", "carMoveDirection");
  assert.equal(e.state, "new", "carState");
  assert.equal(e.region, "Bangkok", "plateRegion");
  assert.ok(Math.abs(e.conf - 0.912) < 1e-9, "plateConfidence");
  assert.equal(e.id, "TESTSERIAL01:501", "camera serial + carID (Axis re-sends the same carID with carState update)");
  assert.equal(e.crop, false);
  assert.equal("raw" in e, false, "the vendor payload is not kept");
  for (const k of ["id", "source", "site", "cameraId", "laneId", "at", "receivedAt", "plate", "region", "direction", "conf", "state", "crop"]) assert.ok(k in e, k);
  // direction / state outside the documented values fall back safely
  const odd = GC().normalize("axis", axis({ carMoveDirection: "sideways", carState: "weird" }), { site: "s1", receivedAt: T0 }).event;
  assert.equal(odd.direction, "unknown");
  assert.equal(odd.state, "new");
  // a confidence outside 0..1 is not guessed into a scale
  assert.equal(GC().normalize("axis", axis({ plateConfidence: "87" }), { site: "s1", receivedAt: T0 }).event.conf, null);
  // no UTF-8 plate: plateText is used
  const asc = axis({ plateUTF8: "", plateUnicode: "", plateText: "AB 123" });
  assert.equal(GC().normalize("axis", asc, { site: "s1", receivedAt: T0 }).event.plate, "AB123");
});

test("C1 Hikvision ISAPI EventNotificationAlert / AID -> normalised event (open.hikvision.com page)", () => {
  const r = GC().normalize("hikvision", fx("hikvision-isapi-aid.xml"), { site: "test-site", receivedAt: T0 + 200 });
  assert.equal(r.ok, true, JSON.stringify(r));
  const e = r.event;
  assert.equal(e.source, "hikvision");
  assert.equal(e.plate, "กข1234", "AID/PlateInfo/plate");
  assert.equal(e.at, T0, "dateTime (ISO 8601 with offset)");
  assert.ok(Math.abs(e.conf - 0.925) < 1e-9, "AID/PlateInfo/confidence is 0..100 on the page -> 0..1");
  assert.equal(e.direction, "in", "AID/VehicleInfo/vehicleEnterState vehicleEnter");
  assert.equal(e.laneId, "1", "channelID");
  assert.equal(e.cameraId, "00:00:5e:00:53:02", "macAddress");
  assert.equal(e.state, "new");
  assert.equal(e.region, "", "AID/region is not used: its meaning could not be read on the public page");
  // vehicleExit -> out; eventState inactive -> lost; another eventType is refused
  const x = fx("hikvision-isapi-aid.xml");
  assert.equal(GC().normalize("hikvision", x.replace("vehicleEnter<", "vehicleExit<"), { site: "s", receivedAt: T0 }).event.direction, "out");
  assert.equal(GC().normalize("hikvision", x.replace(">active<", ">inactive<"), { site: "s", receivedAt: T0 }).event.state, "lost");
  const other = GC().normalize("hikvision", x.replace("<eventType>AID</eventType>", "<eventType>VMD</eventType>"), { site: "s", receivedAt: T0 });
  assert.deepEqual([other.ok, other.why], [false, "event_unsupported"]);
  // entities are decoded, CDATA read
  const ent = x.replace("<plate>กข1234</plate>", "<plate><![CDATA[กข 1234]]></plate>");
  assert.equal(GC().normalize("hikvision", ent, { site: "s", receivedAt: T0 }).event.plate, "กข1234");
});

test("C1 LENSIQ generic JSON, Dahua refused, unknown vendor refused", () => {
  const r = GC().normalize("lensiq", JSON.parse(fx("lensiq-generic.json")), { site: "test-site", receivedAt: T0 });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual([r.event.plate, r.event.laneId, r.event.cameraId, r.event.direction, r.event.conf, r.event.id, r.event.region],
    ["1กข1234", "in-1", "edge-1", "in", 0.9, "edge-1:0001", "กรุงเทพมหานคร"]);
  const iso = GC().normalize("lensiq", { ...JSON.parse(fx("lensiq-generic.json")), at: "2025-12-06T05:46:40.000Z" }, { site: "s", receivedAt: T0 });
  assert.equal(iso.event.at, T0, "ISO time accepted");
  const d = GC().normalize("dahua", "{}", { site: "s", receivedAt: T0 });
  assert.deepEqual([d.ok, d.why], [false, "vendor_undocumented"], "no public Dahua payload doc found: refused, not guessed");
  const u = GC().normalize("acme", {}, { site: "s", receivedAt: T0 });
  assert.deepEqual([u.ok, u.why], [false, "vendor_unknown"]);
  assert.deepEqual([...GC().VENDORS].sort(), ["axis", "dahua", "hikvision", "lensiq"]);
});

test("C1 every mapped vendor field cites a public documentation page", () => {
  const S = GC().FIELD_SOURCES;
  for (const k of ["plate", "at", "cameraId", "laneId", "direction", "state", "region", "conf", "crop"]) {
    assert.ok(S.axis[k] && S.axis[k].field && S.axis[k].doc && S.axis[k].doc.startsWith(AXIS_DOC), "axis " + k);
  }
  for (const k of ["plate", "at", "cameraId", "laneId", "direction", "state", "conf"]) {
    assert.ok(S.hikvision[k] && S.hikvision[k].field && S.hikvision[k].doc === HIK_DOC, "hikvision " + k);
  }
  assert.equal(S.dahua, null, "nothing mapped for Dahua");
  const doc = read("docs/GATE-CAMERA.md");
  assert.ok(doc.includes(AXIS_DOC) && doc.includes(HIK_DOC), "docs/GATE-CAMERA.md names both pages");
  assert.match(doc, /Dahua[^\n]*(not|no) public/i);
  assert.match(doc, /no vendor code|No vendor code/);
});

// ---- C2 hygiene -----------------------------------------------------------------------------------------------------
test("C2 plate text cleaned, odd characters -> empty plate (later: manual check), ids bounded", () => {
  const n = p => GC().normalize("lensiq", { ...JSON.parse(fx("lensiq-generic.json")), plate: p }, { site: "s", receivedAt: T0 }).event.plate;
  assert.equal(n(" กข-1234 "), "กข1234");
  assert.equal(n("ab·123"), "AB123");
  assert.equal(n("<script>"), "");
  assert.equal(n("1".repeat(17)), "");
  assert.equal(n(12345), "12345");
  assert.equal(n(null), "");
  const long = GC().normalize("lensiq", { ...JSON.parse(fx("lensiq-generic.json")), id: "x".repeat(300), cameraId: "c".repeat(300), laneId: "l".repeat(300) }, { site: "s", receivedAt: T0 }).event;
  assert.ok(long.id.length <= 80 && long.cameraId.length <= 40 && long.laneId.length <= 40);
  // no camera time = refused (staleness could not be judged)
  const nt = GC().normalize("axis", axis({ capture_timestamp: "" }), { site: "s", receivedAt: T0 });
  assert.deepEqual([nt.ok, nt.why], [false, "no_time"]);
  // not an object / not XML
  assert.equal(GC().normalize("axis", "nope", { site: "s", receivedAt: T0 }).ok, false);
  assert.equal(GC().normalize("hikvision", "<html></html>", { site: "s", receivedAt: T0 }).ok, false);
});

test("C2 XML with DOCTYPE or ENTITY is refused", () => {
  const x = fx("hikvision-isapi-aid.xml");
  const bad = x.replace("<EventNotificationAlert", "<!DOCTYPE a [<!ENTITY e SYSTEM \"file:///etc/passwd\">]>\n<EventNotificationAlert");
  const r = GC().normalize("hikvision", bad, { site: "s", receivedAt: T0 });
  assert.deepEqual([r.ok, r.why], [false, "bad_payload"]);
});

test("C2 images are never carried: crop is a flag only", () => {
  const withImg = axis({ imageArray: [{ ImageType: "plate", ImageFormat: "jpg", BinaryImage: "AAAA".repeat(50) }] });
  const e = GC().normalize("axis", withImg, { site: "s", receivedAt: T0 }).event;
  assert.equal(e.crop, true);
  assert.doesNotMatch(JSON.stringify(e), /AAAAAAAA/, "no image bytes in the event");
  const g = GC().normalize("lensiq", { ...JSON.parse(fx("lensiq-generic.json")), crop: true, image: "AAAA".repeat(50) }, { site: "s", receivedAt: T0 }).event;
  assert.equal(g.crop, true);
  assert.doesNotMatch(JSON.stringify(g), /AAAAAAAA/);
});

// ---- C3 dedup -------------------------------------------------------------------------------------------------------
test("C3 dedup: same id, update replaces new, same plate + lane inside the window, lost ignored", () => {
  const { dedupe } = GC();
  const e = (o = {}) => ({ id: "c:1", plate: "กข1234", laneId: "1", at: T0, state: "new", ...o });
  assert.deepEqual(dedupe([], e()), { action: "new" });
  assert.equal(dedupe([e()], e()).action, "dup", "same id again (Axis buffer resend)");
  assert.deepEqual(dedupe([e()], e({ state: "update", plate: "กข1235" })), { action: "update", replaces: "c:1" });
  assert.equal(dedupe([e()], e({ id: "c:2", at: T0 + 5000 })).action, "dup", "same plate, same lane, 5 s later");
  assert.equal(dedupe([e()], e({ id: "c:2", at: T0 + 11000 })).action, "new", "outside the default 10 s window");
  assert.equal(dedupe([e()], e({ id: "c:2", at: T0 + 5000, laneId: "2" })).action, "new", "another lane");
  assert.equal(dedupe([e()], e({ id: "c:2", at: T0 + 5000 }), { windowSec: 3 }).action, "new");
  assert.equal(dedupe([], e({ state: "lost" })).action, "ignore");
  assert.equal(dedupe([e()], e({ id: "c:2", plate: "", at: T0 + 1000 })).action, "new", "an empty plate is never merged into a read plate");
});

// ---- C4 fail-safe decision ------------------------------------------------------------------------------------------
test("C4 never auto-open: exact resident, camera confidence 1.0, auto-open switched on", () => {
  const ev = { id: "c:1", source: "axis", plate: "กข1234", region: "Bangkok", laneId: "1", direction: "in", conf: 1, state: "new", at: T0 };
  const d = GC().decide(ev, { residents, deny: [], passes: [], autoOpen: { on: true, minConf: 0.9, minAgree: 0.6 } }, { LP, GR, now: T0 + 1000 });
  assert.equal(d.status, "resident");
  assert.equal(d.house, "12/3");
  assert.equal(d.auto, false);
  assert.equal(d.source, "camera");
  assert.equal(d.check, "guard", "the guard confirms the camera's suggestion");
  assert.equal(d.province, "bangkok", "plateRegion mapped to a province id by name");
});

test("C4 stale, lost, unreadable, unknown -> manual check", () => {
  const D = (ev, now = T0 + 1000, o = {}) => GC().decide({ id: "c:1", source: "axis", plate: "กข1234", region: "", laneId: "1", direction: "in", conf: 0.99, state: "new", at: T0, ...ev },
    { residents, deny: [], passes: [], autoOpen: { on: true } }, { LP, GR, now, ...o });
  const stale = D({}, T0 + 11000);
  assert.deepEqual([stale.status, stale.check, stale.why, stale.auto], ["manual", "manual", "stale", false], "older than the default 10 s");
  assert.equal(D({}, T0 + 11000, { staleSec: 30 }).status, "resident", "site setting");
  assert.equal(D({ at: T0 + 60000 }, T0).why, "stale", "a camera clock far ahead is not trusted either");
  assert.deepEqual([D({ state: "lost" }).status, D({ state: "lost" }).why], ["manual", "lost"]);
  const unr = D({ plate: "" });
  assert.deepEqual([unr.status, unr.check, unr.why], ["manual", "manual", "unreadable"]);
  assert.equal(D({ plate: "ZZZ" }).why, "unreadable");
  const unk = D({ plate: "ขค5678" });
  assert.deepEqual([unk.status, unk.check, unk.auto], ["unknown", "manual", false]);
  assert.equal(GC().decide(null, {}, { LP, GR, now: T0 }).status, "manual");
});

test("C4 deny, visitor pass and look-alike follow GateRules, always with the guard", () => {
  const ev = { id: "c:9", source: "axis", plate: "กข1234", region: "", laneId: "1", direction: "in", conf: 0.99, state: "new", at: T0 };
  const deny = [{ key: "กข1234", province: "", why: "test" }];
  const dd = GC().decide(ev, { residents, deny, passes: [] }, { LP, GR, now: T0 });
  assert.deepEqual([dd.status, dd.auto, dd.check], ["deny", false, "guard"]);
  const passes = [{ code: "V-AAAAAA", house: "7", key: "ขค5678", from: T0 - 1000, to: T0 + 3600000, uses: 1, used: 0 }];
  const v = GC().decide({ ...ev, plate: "ขค5678" }, { residents, deny: [], passes }, { LP, GR, now: T0 });
  assert.deepEqual([v.status, v.house, v.auto], ["visitor", "7", false]);
  const look = GC().decide({ ...ev, plate: "กฃ1234" }, { residents, deny: [], passes: [], autoOpen: { on: true } }, { LP, GR, now: T0 });
  if (look.status === "resident") assert.equal(look.match.exact, false);
  assert.equal(look.auto, false);
});

// ---- C5 lane read ---------------------------------------------------------------------------------------------------
test("C5 lane read: conf 0, camera confidence apart, null when stale / lost / unreadable", () => {
  const ev = { id: "c:1", source: "axis", cameraId: "cam", plate: "กข1234", region: "Bangkok", laneId: "1", direction: "in", conf: 0.97, state: "new", at: T0 };
  const r = GC().toLaneRead(ev, { LP, now: T0 + 2000 });
  assert.equal(r.key, "กข1234");
  assert.equal(r.province, "bangkok");
  assert.equal(r.conf, 0, "never reaches the auto-open threshold");
  assert.equal(r.agree, 0);
  assert.equal(r.camConf, 0.97);
  assert.equal(r.source, "camera");
  assert.equal(r.eventId, "c:1");
  assert.equal(GC().toLaneRead(ev, { LP, now: T0 + 20000 }), null);
  assert.equal(GC().toLaneRead({ ...ev, state: "lost" }, { LP, now: T0 }), null);
  assert.equal(GC().toLaneRead({ ...ev, plate: "" }, { LP, now: T0 }), null);
  assert.equal(GR.decide({ key: r.key, province: r.province, conf: r.conf, agree: r.agree }, { residents, autoOpen: { on: true, minConf: 0.9, minAgree: 0.6 } }).auto, false);
});

// ---- C6 page wiring -------------------------------------------------------------------------------------------------
test("C6 switch LENSIQ_GATE_CAMERA: off by default, pages load the camera scripts only when exactly true", () => {
  assert.doesNotMatch(read("lensiq-config.js"), /LENSIQ_GATE_CAMERA\s*=\s*(window\.LENSIQ_GATE_CAMERA\s*!==\s*false|true)/, "never on in the shipped config");
  for (const f of ["village.js", "parking.js"]) {
    const s = read(f);
    assert.match(s, /LENSIQ_GATE_CAMERA\s*===\s*true/, f + " checks the switch strictly");
    const i = s.indexOf("gate-camera-ui.js");
    assert.ok(i > 0, f + " loads gate-camera-ui.js");
    assert.match(s.slice(Math.max(0, i - 700), i), /LENSIQ_GATE_CAMERA\s*===\s*true/, f + ": the load sits behind the switch");
  }
  for (const h of ["village.html", "parking.html", "gate.html"]) {
    assert.doesNotMatch(read(h), /gate-camera/, h + ": no static camera script tag (nothing loads while the switch is off)");
  }
});

test("C6 village: a camera read never auto-opens", () => {
  const s = read("village.js");
  assert.match(s, /read\s*&&\s*read\.source\s*===\s*["']camera["']\)\s*d\.auto\s*=\s*false/);
});

test("C6 the browser part polls a same-origin path only; page CSPs unchanged", () => {
  const ui = read("gate-camera-ui.js");
  assert.doesNotMatch(ui, /https?:\/\//, "no absolute URL in the browser part");
  assert.doesNotMatch(ui, /LENSIQ_API_BASE|workers\.dev/);
  for (const h of ["village.html", "parking.html"]) assert.match(read(h), /connect-src 'self' data: blob:;/, h);
});

test("C6 TH / EN / ZH for every camera message", () => {
  const ui = read("gate-camera-ui.js");
  const keys = [...ui.matchAll(/T\("(gc\.[a-z0-9.]+)"/gi)].map(m => m[1]);
  assert.ok(keys.length >= 5, "messages go through T(key, thai)");
  for (const lang of ["en", "zh"]) {
    const f = `i18n/${lang}-gate-camera.js`;
    assert.ok(existsSync(join(ROOT, f)), f);
    const d = read(f);
    for (const k of new Set(keys)) assert.ok(d.includes(`"${k}"`), `${f} has ${k}`);
  }
});

// ---- C7 UI module in a sandbox --------------------------------------------------------------------------------------
function sandbox() {
  const elements = [];
  const mk = () => { const el = { textContent: "", dataset: {}, hidden: false, attrs: {}, children: [], setAttribute(k, v) { this.attrs[k] = v; }, prepend(c) { this.children.unshift(c); }, appendChild(c) { this.children.push(c); }, remove() {} }; elements.push(el); return el; };
  const w = { LQPlate: LP, LQGateRules: GR, document: { createElement: mk }, setInterval: () => 1, clearInterval() {}, console };
  w.window = w; w.self = w;
  const ctx = vm.createContext(w);
  vm.runInContext(read("gate-camera.js"), ctx, { filename: "gate-camera.js" });
  vm.runInContext(read("gate-camera-ui.js"), ctx, { filename: "gate-camera-ui.js" });
  return { w, mk };
}
test("C7 UI: fresh event fills the lane for the guard; stale / unreadable shows manual check; bad address refused", async () => {
  const { w, mk } = sandbox();
  assert.ok(w.LQGateCameraUI && typeof w.LQGateCameraUI.attach === "function");
  const reads = [];
  const kit = { lane: { read: null }, setRead(r) { reads.push(r); this.lane.read = r; }, cfg: () => ({}) };
  const mount = mk();
  let clock = T0 + 1000;
  const T = (k, th, v) => k + (v && v.p ? ":" + v.p : "");
  const ui = w.LQGateCameraUI.attach(kit, { mount, url: "/gate-camera/events", now: () => clock, T, noTimer: true, fetch: async () => { throw new Error("down"); } });
  const ev = { id: "c:1", source: "axis", cameraId: "cam", plate: "กข1234", region: "", laneId: "1", direction: "in", conf: 0.9, state: "new", at: T0 };
  assert.equal(ui.feed(ev), true);
  assert.equal(reads.length, 1);
  assert.equal(reads[0].source, "camera");
  assert.equal(reads[0].conf, 0);
  assert.match(ui.statusEl.textContent, /^gc\.st\.read/);
  assert.equal(ui.feed(ev), false, "same event id twice: ignored");
  kit.lane.read = null;
  clock = T0 + 60000;
  assert.equal(ui.feed({ ...ev, id: "c:2" }), false, "stale");
  assert.equal(reads.length, 1);
  assert.match(ui.statusEl.textContent, /^gc\.st\.manual/);
  clock = T0 + 1000;
  assert.equal(ui.feed({ ...ev, id: "c:3", plate: "" }), false, "unreadable");
  assert.match(ui.statusEl.textContent, /^gc\.st\.manual/);
  // a pending guard decision is not overwritten
  kit.lane.read = { key: "x", done: false };
  assert.equal(ui.feed({ ...ev, id: "c:4" }), false);
  assert.match(ui.statusEl.textContent, /^gc\.st\.busy/);
  // feed down -> the guard is told to read it themselves
  await ui.poll();
  assert.match(ui.statusEl.textContent, /^gc\.st\.down/);
  // cross-origin / protocol-relative feed addresses are refused
  for (const url of ["https://evil.example/x", "//evil.example/x", "javascript:alert(1)", ""]) {
    const u2 = w.LQGateCameraUI.attach(kit, { mount: mk(), url, now: () => clock, T, noTimer: true, fetch: async () => { throw new Error("must not fetch"); } });
    assert.equal(u2.off, true, url);
    assert.match(u2.statusEl.textContent, /^gc\.st\.url/);
  }
});

test("C7 UI: poll reads {events:[...]} from the same-origin feed and keeps a since cursor", async () => {
  const { w, mk } = sandbox();
  const reads = [], urls = [];
  const kit = { lane: { read: null }, setRead(r) { reads.push(r); }, cfg: () => ({}) };
  const ev = { id: "c:7", source: "lensiq", cameraId: "cam", plate: "กข1234", region: "", laneId: "1", direction: "in", conf: 0.9, state: "new", at: T0, receivedAt: T0 + 10 };
  const ui = w.LQGateCameraUI.attach(kit, { mount: mk(), url: "/gate-camera/events", now: () => T0 + 1000, T: k => k, noTimer: true,
    fetch: async u => { urls.push(u); return { ok: true, json: async () => ({ events: [ev] }) }; } });
  await ui.poll();
  assert.equal(reads.length, 1);
  await ui.poll();
  assert.equal(reads.length, 1, "the same event is not offered twice");
  assert.match(urls[0], /^\/gate-camera\/events(\?|$)/);
  assert.match(urls[1], /since=1765000000010/);
});

// ---- C8 mock camera -------------------------------------------------------------------------------------------------
test("C8 mock camera: payloads from the fixtures, target allow-list, token never printed", async () => {
  const M = await import(join(ROOT, "tools", "gate-camera-mock.mjs"));
  const a = M.payload("axis", { plate: "ขค5678", at: T0, laneId: "2", id: "77" });
  assert.equal(a.contentType, "application/json");
  const aj = JSON.parse(a.body);
  assert.deepEqual([aj.plateUTF8, aj.capture_timestamp, aj.roiID, aj.carID], ["ขค5678", String(T0), "2", "77"]);
  assert.equal(GC().normalize("axis", aj, { site: "s", receivedAt: T0 }).event.plate, "ขค5678");
  const h = M.payload("hikvision", { plate: "ขค5678", at: T0 });
  assert.match(h.contentType, /xml/);
  assert.equal(GC().normalize("hikvision", h.body, { site: "s", receivedAt: T0 }).event.at, T0);
  const g = M.payload("lensiq", { plate: "ขค5678", at: T0 });
  assert.equal(GC().normalize("lensiq", JSON.parse(g.body), { site: "s", receivedAt: T0 }).event.plate, "ขค5678");
  assert.throws(() => M.payload("dahua", {}), /undocumented/);
  for (const ok of ["http://127.0.0.1:8787/v1/gate/camera/test-site/events", "http://localhost:8787/x", "https://lensiq-api-test.someone.workers.dev/v1/gate/camera/s/events"]) assert.equal(M.targetAllowed(ok), true, ok);
  for (const bad of ["https://lensiq-api.someone.workers.dev/x", "https://lensiq-prod-api.example/x", "https://example.com/x", "http://192.168.1.5/x", "https://lensiq-api-test.evil.com/x", "ftp://localhost/x"]) {
    assert.equal(M.targetAllowed(bad), false, bad);
  }
  const src = read("tools/gate-camera-mock.mjs");
  assert.doesNotMatch(src, /console\.(log|error)\([^)]*token/i, "the token is never printed");
});

test("C8 local demo: in-process Worker + in-memory D1, no network, every read waits for the guard", async () => {
  const M = await import(join(ROOT, "tools", "gate-camera-mock.mjs"));
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("no network in the local demo"); };
  try {
    const out = await M.localDemo({ now: T0, quiet: true });
    assert.ok(Array.isArray(out.rows) && out.rows.length >= 4, "several scripted events");
    assert.ok(out.rows.every(r => r.auto === false), "no auto-open");
    const by = Object.fromEntries(out.rows.map(r => [r.name, r]));
    assert.equal(by.resident.status, "resident");
    assert.equal(by.duplicate.action, "dup");
    assert.equal(by.stale.stored, false);
    assert.equal(by.unknown.check, "manual");
  } finally { globalThis.fetch = realFetch; }
});

// ---- C9 no vendor code ----------------------------------------------------------------------------------------------
test("C9 fixtures are small text files only (no vendor code, firmware or SDK binaries)", () => {
  const files = readdirSync(FX);
  assert.ok(files.length >= 4);
  for (const f of files) {
    assert.match(f, /\.(json|xml|txt)$/, f);
    assert.ok(statSync(join(FX, f)).size < 8192, f);
    assert.doesNotMatch(readFileSync(join(FX, f)).toString("latin1"), /[\x00-\x08\x0e-\x1f]/, f + " is text");
  }
});
