# Gate camera events (Path A): build notes

Status: built on branch `gate-camera-1206` (owner inbox entry 82, design `docs/GATE-PLATE-PATHS.md` section A on branch
`plate-paths-1206`). **Everything is off for customers.** Nothing is deployed. No camera was bought. Source label for every
test number here: synthetic (fixtures in `tests/fixtures/gate-camera`, no real plate, person, camera or site).

Rules followed: only public vendor documentation is used; no vendor code, firmware, SDK or binaries; no reverse engineering;
no image is stored; a camera read never opens the barrier by itself.

## What is built

| Part | File | What it does |
|---|---|---|
| Adapters + rules (pure) | `gate-camera.js` (`LQGateCamera`) | Vendor payload to one normalised event; dedup; staleness; decision (never auto-open); lane read for the guard screen |
| Receiver (test Worker only) | `backend/src/gate-camera.js`, migration `0022_gate_camera.sql` | `POST /v1/gate/camera/:site/events?vendor=…` and `GET` (read-back) |
| Guard screen | `gate-camera-ui.js`, `i18n/en-gate-camera.js`, `i18n/zh-gate-camera.js`, wiring in `village.js` / `parking.js` | Camera read fills the confirm panel; guard confirms or types |
| Mock camera | `tools/gate-camera-mock.mjs` | Payloads from the fixtures; `--local` in-process demo (no network); `--url` only to localhost or the test Worker |
| Site token | `tools/gate-camera-token.mjs` | Owner-run: token to a 0600 file, prints only `site:sha256` |
| Route switch | `tools/gate-camera-enable-route.mjs` | Prepared, not applied: adds the route to the test Worker allow-list |

### Switches (all off for customers)

- Page: `window.LENSIQ_GATE_CAMERA === true` (not set anywhere in the repo; `lensiq-config.js` unchanged). Off: no camera
  script loads. Sales demo mode (`?demo=1`) never loads it.
- Worker: `GATE_CAMERA`. Only `"test"` opens the routes. `[vars]` (customer template) and `wrangler.production.toml` ship
  `"off"`; `[env.test.vars]` has `"test"`. Off: 404 `gate_camera_off` before any database statement.
- Test Worker allow-list: the committed `[env.test.vars] PUBLIC_ROUTES` does **not** include `/v1/gate/camera/*` (locked tests
  pin that list). Until the owner applies `tools/gate-camera-enable-route.mjs`, the test Worker answers 404 `route_off`.
- Pairing: `GATE_CAMERA_SITE_HASHES = "site:sha256hex,…"`, empty in every file. Empty: 503 `gate_camera_not_paired`.

### Normalised event

`{id, source, site, cameraId, laneId, at, receivedAt, plate, region, direction, conf, state, crop}`. `plate` keeps Thai letters,
digits and A-Z only (anything else becomes empty: manual check). `conf` is 0..1 or null and is shown only; it never feeds the
auto-open rule. `crop` is a flag that the camera offered an image; the image bytes are never kept.

### Fail-safe

- Camera reads enter the confirm panel with `conf 0`, `source "camera"`; `village.js` also forces `auto = false` for them.
  `decide()` always returns `auto: false`.
- Stale (camera time more than 10 s from now on the page; 120 s on the receiver), `lost`, unreadable: status `manual`, nothing
  is filled, the guard reads by eye. Unknown plate: `check: "manual"`. Feed down: message, manual opening unchanged.
- Dedup: same event id = duplicate (Axis re-sends its buffer after an outage); `carState update` replaces the earlier `new`;
  same plate on the same lane within 10 s = duplicate; `lost` ignored.
- The receiver authenticates per site before touching the database, caps bodies at 512 KB, refuses multipart (images) and
  XML with DOCTYPE / ENTITY, never echoes the plate to the camera, stores no image and no vendor payload, and deletes rows after
  24 h (on the next write for that site).

### Why the guard page reads a same-origin path

The Gate pages' CSP is `connect-src 'self'` and the page promise is that nothing leaves the device. The browser part therefore
only polls a path on its own site (the LAN site receiver of the design, section A2). Pointing the page at the cloud Worker would
change the CSP and the privacy wording: an owner decision, not done here.

## Field sources (public documentation, read 2026-12-06)

| Normalised | Axis License Plate Verifier, HTTP POST JSON ([page](https://developer.axis.com/vapix/applications/license-plate-verifier-api/), "Push events") | Hikvision `XML_EventNotificationAlert`, AID block ([page](https://open.hikvision.com/hardware/XMLs/XML_EventNotificationAlert.html)) |
|---|---|---|
| plate | `plateUTF8`, then `plateUnicode`, `plateText` | `AID/PlateInfo/plate` |
| at | `capture_timestamp` (UNIX ms, UTC) | `dateTime` (ISO 8601) |
| cameraId | `camera_info.SerialNumber`, then `sensorProviderID` | `macAddress`, then `ipAddress` |
| laneId | `roiID` | `channelID` |
| direction | `carMoveDirection` (samples `in`, `out`, `unknown`) | `AID/VehicleInfo/vehicleEnterState` (`vehicleEnter`, `vehicleExit`) |
| state | `carState` (`new`, `update`, `lost`) | `eventState` (`active`, `inactive` = lost) |
| region | `plateRegion` | not used (`AID/region` meaning not readable on the page) |
| conf | `plateConfidence` (scale not stated; values outside 0..1 dropped) | `AID/PlateInfo/confidence` (0..100.0, divided by 100) |
| crop flag | `imageArray` (TCP sample), `plateImageType`, `imageFile2`: presence only | always false (images arrive as multipart, refused) |
| id | `SerialNumber` + `carID` | `cameraId` + `channelID` + `dateTime` |

The same map is in code (`LQGateCamera.FIELD_SOURCES`).

Limits of the sources: the Axis page states no scale for `plateConfidence` and no Thai plate support. The Hikvision page is the
open-platform SDK manual page for the traffic (AID) event; its comments are partly unreadable (encoding), and the separate
Hikvision "ANPR" event block is not public (partner portal), so it is **not supported**. **Dahua: no public payload documentation
found**, so the adapter refuses (`vendor_undocumented`) rather than guess. Every field must be re-checked against the official guide
for the exact camera model and firmware before a pilot.

## Tests (locked before the code)

`tests/unit/gate-camera.test.js` (C1–C9) and `tests/unit/backend-gate-camera.test.js` (W1–W9), lock
`evals-locks/gate-camera-1206.sha256`, field copy `~/LENSIQ-field/evals/gate-camera-1206/` (relock1: a W1 test bug, stricter only).

Local demo: `node tools/gate-camera-mock.mjs --local` (in-process Worker, in-memory D1, no network).

## Owner steps before anything runs on the test Worker

1. D1 backup and rollback line in the outbox (below), then apply migration 0022 to `lensiq-test` only.
2. `node tools/gate-camera-token.mjs --site <site-id>`; paste the printed `site:sha256` into `[env.test.vars] GATE_CAMERA_SITE_HASHES`.
3. Approve the route change: `node tools/gate-camera-enable-route.mjs --apply --owner-approved` plus the documented re-lock of the
   tests named in its header, CI green, then `npm run backend:deploy:test`.
4. Production and customer builds: no change (`GATE_CAMERA = "off"`, no site hash, page switch absent).

D1 backup + rollback line (test database only):
`npx wrangler d1 export lensiq-test --remote --env test --output ~/LENSIQ-field/backups/lensiq-test-pre-0022-$(date +%Y%m%d-%H%M).sql`
before `npm run backend:migrate`; rollback = `npx wrangler d1 execute lensiq-test --remote --env test --command "DROP TABLE IF EXISTS gate_camera_events; DELETE FROM d1_migrations WHERE name = '0022_gate_camera.sql'"`
(the migration only adds this table and its index) plus `npm run backend:rollback` to the previous Worker version. Run the
wrangler commands from `backend/` (its `wrangler.toml`).
