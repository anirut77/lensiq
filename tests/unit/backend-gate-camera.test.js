"use strict";
// tests/unit/backend-gate-camera.test.js — Gate "Path A" receiver on the API Worker, TEST deployment only (owner inbox entry
// 82). FIXED TEST SET, locked (evals-locks/gate-camera-1206.sha256, ~/LENSIQ-field/evals/gate-camera-1206/) BEFORE
// backend/src/gate-camera.js, migration 0022_gate_camera.sql, the wrangler vars and tools/gate-camera-*.mjs were written.
// In-memory D1 (node:sqlite shim); no network; nothing deployed.
//
//   W1 switch GATE_CAMERA: only "test" opens the routes; anything else answers 404 gate_camera_off before any D1 statement;
//      committed config: [vars] (customer template) "off", production "off", [env.test] "test"; the committed [env.test]
//      PUBLIC_ROUTES list is NOT changed (the route stays closed on the test Worker until the owner applies the route tool)
//   W2 per-site auth before D1: no site hash configured -> 503 gate_camera_not_paired; wrong / missing token -> 401; a token
//      of another site -> 401; only sha256 hashes are configured (GATE_CAMERA_SITE_HASHES, never a token in a var)
//   W3 POST: Axis JSON / Hikvision XML / LENSIQ JSON stored as one normalised row; Dahua 422 vendor_undocumented; unknown
//      vendor 400; bad payload 422; body over the cap 413; multipart (images) 415; no Origin needed (cameras send none)
//   W4 dedup on the Worker: same event again = dup (one row); carState update replaces; same plate + lane in the window =
//      dup; "lost" ignored; stale or far-future camera time not stored (202 stale)
//   W5 no image stored: the table has no image column; a payload with a base64 image keeps only crop = 1
//   W6 GET for the site's own events (same token), newest first, bounded, since cursor; never the token or another site's rows
//   W7 retention: rows older than GATE_CAMERA_KEEP_HOURS (default 24) are deleted on the next write for that site
//   W8 migration 0022_gate_camera.sql listed in health.js with a schema probe
//   W9 tools: the route tool adds exactly "/v1/gate/camera/*" to [env.test.vars] PUBLIC_ROUTES only (dry run by default);
//      the token tool writes the token to a 0600 file and prints only "site:sha256"
// RE-LOCK 1 2026-12-06 (test bug found on the first run, before any product fix for it): W1 cut backend/wrangler.toml at the
// first TEXT "[env.test]", which is in the file's header comment, so the [vars] check read only comments. Now cut at the table
// header lines and assert both tables were found. Stricter only; no other case or assertion changed.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync, mkdtempSync, statSync } = require("node:fs");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { createEnv, req } = require("./backend-d1-shim.js");

const ROOT = join(__dirname, "..", "..");
const B = "../../backend/src/";
const FX = join(ROOT, "tests", "fixtures", "gate-camera");
const fx = n => readFileSync(join(FX, n), "utf8");
const sha = s => createHash("sha256").update(s).digest("hex");
const TOKEN_A = "test-only-token-site-a-0123456789abcdef";
const TOKEN_B = "test-only-token-site-b-0123456789abcdef";
const HASHES = `site-a:${sha(TOKEN_A)},site-b:${sha(TOKEN_B)}`;

async function setup(vars = {}) {
  const { handle } = await import(B + "index.js");
  const env = createEnv({ GATE_CAMERA: "test", GATE_CAMERA_SITE_HASHES: HASHES, ...vars });
  const rec = { on: false, sql: [] };
  const prep = env.DB.prepare.bind(env.DB), batch = env.DB.batch.bind(env.DB);
  env.DB.prepare = sql => { if (rec.on) rec.sql.push(String(sql)); return prep(sql); };
  env.DB.batch = stmts => { if (rec.on) rec.sql.push("BATCH"); return batch(stmts); };
  const call = async (p, o = {}) => {
    const headers = { ...(o.headers || {}) };
    if (o.token) headers.Authorization = "Bearer " + o.token;
    if (o.type) headers["Content-Type"] = o.type;
    const r = await handle(req(p, { method: o.method || "GET", body: o.body, headers, origin: o.origin === undefined ? null : o.origin }), env, {});
    let j = null; try { j = await r.clone().json(); } catch { /* not JSON */ }
    return { status: r.status, j, text: await r.clone().text() };
  };
  const rows = async () => (await env.DB.prepare("SELECT * FROM gate_camera_events ORDER BY received_at").all()).results;
  return { env, call, rec, rows };
}
const nowMs = () => Date.now();
const axisBody = (o = {}) => JSON.stringify({ ...JSON.parse(fx("axis-lpv-http-post.json")), capture_timestamp: String(nowMs()), ...o });
const P = (site, vendor) => `/v1/gate/camera/${site}/events?vendor=${vendor}`;

// ---- W1 switch ------------------------------------------------------------------------------------------------------
test("W1 switch off (unset, 'off', 'on', 'true') -> 404 gate_camera_off before D1", async () => {
  for (const v of [undefined, "", "off", "on", "true", "TEST "]) {
    const s = await setup({ GATE_CAMERA: v });
    s.rec.on = true;
    const r = await s.call(P("site-a", "axis"), { method: "POST", body: axisBody(), token: TOKEN_A, type: "application/json" });
    const g = await s.call(P("site-a", "axis"), { token: TOKEN_A });
    s.rec.on = false;
    if (v === "TEST ") { assert.equal(r.status, 202, "trimmed, any case: still the test switch"); continue; }
    assert.equal(r.status, 404, String(v));
    assert.equal(r.j.code, "gate_camera_off");
    assert.equal(g.status, 404);
    assert.deepEqual(s.rec.sql.filter(q => /gate_camera/.test(q)), [], "no gate camera statement while off");
  }
});

test("W1 committed config: customer and production off, test env 'test', test PUBLIC_ROUTES unchanged", () => {
  const toml = readFileSync(join(ROOT, "backend", "wrangler.toml"), "utf8");
  const prod = readFileSync(join(ROOT, "backend", "wrangler.production.toml"), "utf8");
  // relock1 (test bug): cut at the table header LINES; the file's header comment mentions "[env.test]" before the [vars] table
  const top = toml.slice(0, toml.search(/^\[env\.test\]$/m));
  const testVars = toml.slice(toml.search(/^\[env\.test\.vars\]$/m));
  assert.ok(top.includes("\n[vars]\n") && testVars.startsWith("[env.test.vars]"), "both tables found");
  assert.match(top, /^GATE_CAMERA = "off"$/m);
  assert.match(top, /^GATE_CAMERA_SITE_HASHES = ""$/m);
  assert.match(testVars, /^GATE_CAMERA = "test"$/m);
  assert.match(testVars, /^GATE_CAMERA_SITE_HASHES = "(?:[a-z0-9-]+:[0-9a-f]{64}(?:,[a-z0-9-]+:[0-9a-f]{64})*)?"$/m, "hashes only");
  assert.match(prod, /^GATE_CAMERA = "off"$/m);
  assert.match(prod, /^GATE_CAMERA_SITE_HASHES = ""$/m);
  assert.doesNotMatch(toml + prod, /GATE_CAMERA_[A-Z_]*TOKEN\s*=/, "no token is ever a var");
  const routes = [...toml.matchAll(/^PUBLIC_ROUTES\s*=\s*"([^"]*)"/gm)].map(m => m[1]);
  assert.ok(routes.every(r => !r.includes("/v1/gate/camera")), "the committed allow-list is not changed");
});

test("W1 the deployment allow-list still applies: route not listed -> 404 route off, before D1", async () => {
  const s = await setup({ PUBLIC_ROUTES: "/health,/v1/config" });
  s.rec.on = true;
  const r = await s.call(P("site-a", "axis"), { method: "POST", body: axisBody(), token: TOKEN_A, type: "application/json" });
  s.rec.on = false;
  assert.equal(r.status, 404);
  assert.notEqual(r.j.code, "gate_camera_off");
  assert.deepEqual(s.rec.sql.filter(q => /gate_camera/.test(q)), []);
  const s2 = await setup({ PUBLIC_ROUTES: "/health,/v1/config,/v1/gate/camera/*" });
  assert.equal((await s2.call(P("site-a", "axis"), { method: "POST", body: axisBody(), token: TOKEN_A, type: "application/json" })).status, 202);
});

// ---- W2 auth --------------------------------------------------------------------------------------------------------
test("W2 per-site auth before D1: not paired 503, wrong / missing / other-site token 401", async () => {
  const np = await setup({ GATE_CAMERA_SITE_HASHES: "" });
  np.rec.on = true;
  const r0 = await np.call(P("site-a", "axis"), { method: "POST", body: axisBody(), token: TOKEN_A, type: "application/json" });
  np.rec.on = false;
  assert.deepEqual([r0.status, r0.j.code], [503, "gate_camera_not_paired"]);
  assert.deepEqual(np.rec.sql.filter(q => /gate_camera/.test(q)), []);
  const s = await setup();
  s.rec.on = true;
  for (const [tok, site] of [[null, "site-a"], ["wrong-token-wrong-token-wrong-token", "site-a"], [TOKEN_B, "site-a"], [TOKEN_A, "site-c"], [sha(TOKEN_A), "site-a"]]) {
    const r = await s.call(P(site, "axis"), { method: "POST", body: axisBody(), type: "application/json", ...(tok ? { token: tok } : {}) });
    assert.equal(r.status, 401, `${site} ${tok ? tok.slice(0, 6) : "none"}`);
    assert.equal(r.j.code, "unauthorized");
  }
  s.rec.on = false;
  assert.deepEqual(s.rec.sql.filter(q => /gate_camera/.test(q)), [], "refused before D1");
  // malformed hash config fails closed
  const bad = await setup({ GATE_CAMERA_SITE_HASHES: "site-a:notahash" });
  assert.equal((await bad.call(P("site-a", "axis"), { method: "POST", body: axisBody(), token: TOKEN_A, type: "application/json" })).status, 503);
  // bad site id
  assert.equal((await s.call(P("Site_A!", "axis"), { method: "POST", body: axisBody(), token: TOKEN_A, type: "application/json" })).status, 404);
});

// ---- W3 POST --------------------------------------------------------------------------------------------------------
test("W3 Axis, Hikvision, LENSIQ stored as one normalised row each; no Origin needed", async () => {
  const s = await setup();
  const a = await s.call(P("site-a", "axis"), { method: "POST", body: axisBody(), token: TOKEN_A, type: "application/json" });
  assert.equal(a.status, 202, a.text);
  assert.deepEqual([a.j.ok, a.j.action], [true, "new"]);
  const iso = new Date(nowMs()).toISOString().replace("Z", "+00:00");
  const hx = fx("hikvision-isapi-aid.xml").replace("2025-12-06T12:46:40+07:00", iso).replace("กข1234", "ขค5678");
  const h = await s.call(P("site-a", "hikvision"), { method: "POST", body: hx, token: TOKEN_A, type: "application/xml" });
  assert.equal(h.status, 202, h.text);
  const g = await s.call(P("site-a", "lensiq"), { method: "POST", body: JSON.stringify({ ...JSON.parse(fx("lensiq-generic.json")), at: nowMs() }), token: TOKEN_A, type: "application/json" });
  assert.equal(g.status, 202, g.text);
  const rows = await s.rows();
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map(r => r.source), ["axis", "hikvision", "lensiq"]);
  assert.deepEqual(rows.map(r => r.plate), ["กข1234", "ขค5678", "1กข1234"]);
  assert.ok(rows.every(r => r.site === "site-a"));
  assert.doesNotMatch(JSON.stringify(a.j) + JSON.stringify(h.j), /กข1234|ขค5678/, "the answer to the camera does not echo the plate");
});

test("W3 refusals: Dahua 422, unknown vendor 400, bad payload 422, too large 413, multipart 415", async () => {
  const s = await setup();
  const d = await s.call(P("site-a", "dahua"), { method: "POST", body: "{}", token: TOKEN_A, type: "application/json" });
  assert.deepEqual([d.status, d.j.code], [422, "vendor_undocumented"]);
  assert.equal((await s.call(P("site-a", "acme"), { method: "POST", body: "{}", token: TOKEN_A, type: "application/json" })).status, 400);
  assert.equal((await s.call("/v1/gate/camera/site-a/events", { method: "POST", body: axisBody(), token: TOKEN_A, type: "application/json" })).status, 400, "vendor is required");
  const bp = await s.call(P("site-a", "axis"), { method: "POST", body: "[1,2]", token: TOKEN_A, type: "application/json" });
  assert.equal(bp.status, 422);
  assert.equal((await s.call(P("site-a", "axis"), { method: "POST", body: "not json", token: TOKEN_A, type: "application/json" })).status, 400);
  const big = axisBody({ pad: "x".repeat(600 * 1024) });
  assert.equal((await s.call(P("site-a", "axis"), { method: "POST", body: big, token: TOKEN_A, type: "application/json" })).status, 413);
  assert.equal((await s.call(P("site-a", "axis"), { method: "POST", body: "--x\r\n", token: TOKEN_A, type: "multipart/form-data; boundary=x" })).status, 415);
  assert.equal((await s.rows()).length, 0, "nothing stored");
});

// ---- W4 dedup -------------------------------------------------------------------------------------------------------
test("W4 dedup, update, lost, stale", async () => {
  const s = await setup();
  const post = b => s.call(P("site-a", "axis"), { method: "POST", body: b, token: TOKEN_A, type: "application/json" });
  const t = nowMs();
  assert.equal((await post(axisBody({ capture_timestamp: String(t) }))).j.action, "new");
  assert.equal((await post(axisBody({ capture_timestamp: String(t) }))).j.action, "dup", "buffer resend");
  const u = await post(axisBody({ capture_timestamp: String(t + 300), carState: "update", plateUTF8: "กข1235", plateConfidence: "0.95" }));
  assert.equal(u.j.action, "update");
  let rows = await s.rows();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].plate, "กข1235");
  assert.equal(rows[0].state, "update");
  assert.equal((await post(axisBody({ capture_timestamp: String(t + 2000), carID: "502", plateUTF8: "กข1235" }))).j.action, "dup", "same plate + lane in 10 s");
  assert.equal((await post(axisBody({ capture_timestamp: String(t + 2000), carID: "503", carState: "lost" }))).j.action, "ignore");
  const old = await post(axisBody({ capture_timestamp: String(t - 10 * 60 * 1000), carID: "504", plateUTF8: "ขค1111" }));
  assert.deepEqual([old.status, old.j.stale, old.j.stored], [202, true, false]);
  const fut = await post(axisBody({ capture_timestamp: String(t + 10 * 60 * 1000), carID: "505", plateUTF8: "ขค2222" }));
  assert.equal(fut.j.stale, true);
  rows = await s.rows();
  assert.equal(rows.length, 1);
});

// ---- W5 no image ----------------------------------------------------------------------------------------------------
test("W5 no image column; a base64 image keeps only crop = 1", async () => {
  const s = await setup();
  const b = axisBody({ imageArray: [{ ImageType: "plate", ImageFormat: "jpg", BinaryImage: "QUJD".repeat(2000) }] });
  assert.equal((await s.call(P("site-a", "axis"), { method: "POST", body: b, token: TOKEN_A, type: "application/json" })).status, 202);
  const rows = await s.rows();
  assert.equal(rows[0].crop, 1);
  assert.doesNotMatch(JSON.stringify(rows), /QUJDQUJD/);
  const sql = readFileSync(join(ROOT, "backend", "migrations", "0022_gate_camera.sql"), "utf8");
  assert.doesNotMatch(sql, /BLOB|image|photo|raw|payload/i, "no column can hold an image or the vendor payload");
});

// ---- W6 GET ---------------------------------------------------------------------------------------------------------
test("W6 GET: own site only, newest first, since cursor, no token in the answer", async () => {
  const s = await setup();
  const t = nowMs();
  for (const [i, p] of [["1", "กข1111"], ["2", "กข2222"], ["3", "กข3333"]].entries()) {
    await s.call(P("site-a", "axis"), { method: "POST", body: axisBody({ carID: p[0], plateUTF8: p[1], capture_timestamp: String(t + i * 20) }), token: TOKEN_A, type: "application/json" });
  }
  await s.call(P("site-b", "axis"), { method: "POST", body: axisBody({ carID: "9", plateUTF8: "ขค9999" }), token: TOKEN_B, type: "application/json" });
  const g = await s.call("/v1/gate/camera/site-a/events", { token: TOKEN_A, origin: "https://site.example" });
  assert.equal(g.status, 200, g.text);
  assert.deepEqual(g.j.events.map(e => e.plate), ["กข3333", "กข2222", "กข1111"]);
  for (const k of ["id", "cameraId", "laneId", "at", "receivedAt", "plate", "region", "direction", "conf", "state", "crop", "source"]) assert.ok(k in g.j.events[0], k);
  assert.doesNotMatch(g.text, new RegExp(TOKEN_A + "|" + sha(TOKEN_A) + "|ขค9999"));
  const since = g.j.events[1].receivedAt;
  const g2 = await s.call(`/v1/gate/camera/site-a/events?since=${since}`, { token: TOKEN_A });
  assert.deepEqual(g2.j.events.map(e => e.plate), ["กข3333"]);
  assert.equal((await s.call("/v1/gate/camera/site-a/events", { token: TOKEN_B })).status, 401);
  assert.equal((await s.call("/v1/gate/camera/site-a/events", {})).status, 401);
});

// ---- W7 retention ---------------------------------------------------------------------------------------------------
test("W7 rows older than GATE_CAMERA_KEEP_HOURS are deleted on the next write", async () => {
  const s = await setup({ GATE_CAMERA_KEEP_HOURS: "1" });
  const old = nowMs() - 2 * 3600 * 1000;
  await s.env.DB.prepare("INSERT INTO gate_camera_events (site, id, source, camera_id, lane_id, plate, region, direction, conf, state, crop, at, received_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind("site-a", "old:1", "axis", "c", "1", "กข0001", "", "in", 0.9, "new", 0, old, old).run();
  await s.env.DB.prepare("INSERT INTO gate_camera_events (site, id, source, camera_id, lane_id, plate, region, direction, conf, state, crop, at, received_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind("site-b", "old:2", "axis", "c", "1", "กข0002", "", "in", 0.9, "new", 0, old, old).run();
  await s.call(P("site-a", "axis"), { method: "POST", body: axisBody(), token: TOKEN_A, type: "application/json" });
  const rows = await s.rows();
  assert.deepEqual(rows.map(r => r.id).sort(), ["TESTSERIAL01:501", "old:2"], "site-a purged on its write; site-b waits for its own write");
});

// ---- W8 migration ---------------------------------------------------------------------------------------------------
test("W8 migration 0022_gate_camera.sql listed in health.js with a schema probe", () => {
  assert.ok(existsSync(join(ROOT, "backend", "migrations", "0022_gate_camera.sql")));
  const h = readFileSync(join(ROOT, "backend", "src", "health.js"), "utf8");
  assert.match(h, /"0022_gate_camera\.sql"/);
  assert.match(h, /\["0022_gate_camera\.sql",\s*"SELECT [^"]*gate_camera_events/);
});

// ---- W9 tools -------------------------------------------------------------------------------------------------------
test("W9 route tool: adds exactly /v1/gate/camera/* to [env.test.vars] PUBLIC_ROUTES, idempotent, dry run by default", async () => {
  const T = await import(join(ROOT, "tools", "gate-camera-enable-route.mjs"));
  assert.equal(T.CAMERA_ROUTE, "/v1/gate/camera/*");
  const toml = readFileSync(join(ROOT, "backend", "wrangler.toml"), "utf8");
  const out = T.enableRouteInToml(toml);
  const a = toml.split("\n"), b = out.split("\n");
  assert.equal(a.length, b.length);
  const diff = a.map((l, i) => (l === b[i] ? null : i)).filter(i => i !== null);
  assert.equal(diff.length, 1);
  assert.match(a[diff[0]], /^PUBLIC_ROUTES = /);
  assert.ok(diff[0] > toml.slice(0, toml.indexOf("[env.test.vars]")).split("\n").length);
  assert.ok(b[diff[0]].endsWith(',/v1/gate/camera/*"'));
  assert.equal(T.enableRouteInToml(out), out);
  const before = readFileSync(join(ROOT, "backend", "wrangler.toml"), "utf8");
  const so = execFileSync(process.execPath, [join(ROOT, "tools", "gate-camera-enable-route.mjs")], { encoding: "utf8" });
  assert.match(so, /dry run/i);
  assert.equal(readFileSync(join(ROOT, "backend", "wrangler.toml"), "utf8"), before, "nothing written without --apply");
});

test("W9 token tool: 0600 file, prints only site:sha256, refuses to overwrite", async () => {
  const T = await import(join(ROOT, "tools", "gate-camera-token.mjs"));
  assert.equal(T.siteLine("site-a", TOKEN_A), `site-a:${sha(TOKEN_A)}`);
  assert.throws(() => T.siteLine("Bad Site", TOKEN_A), /site/);
  const dir = mkdtempSync(join(tmpdir(), "gc-tok-"));
  const file = join(dir, "t.token");
  const so = execFileSync(process.execPath, [join(ROOT, "tools", "gate-camera-token.mjs"), "--site", "site-x", "--out", file], { encoding: "utf8" });
  const tok = readFileSync(file, "utf8").trim();
  assert.ok(tok.length >= 40);
  assert.equal(statSync(file).mode & 0o777, 0o600);
  assert.ok(!so.includes(tok), "the token is not printed");
  assert.ok(so.includes(`site-x:${sha(tok)}`));
  assert.throws(() => execFileSync(process.execPath, [join(ROOT, "tools", "gate-camera-token.mjs"), "--site", "site-x", "--out", file], { encoding: "utf8", stdio: "pipe" }));
  assert.equal(readFileSync(file, "utf8").trim(), tok, "not overwritten");
});
