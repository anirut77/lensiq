#!/usr/bin/env node
// tools/gate-camera-enable-route.mjs — Gate camera receiver (owner inbox 82 path A). PREPARED, NOT APPLIED.
//
//   *** APPLY ONLY WITH THE OWNER'S APPROVAL, AFTER A SITE HASH IS SET AND THE D1 BACKUP LINE IS IN THE OUTBOX ***
//
// Adds "/v1/gate/camera/*" to PUBLIC_ROUTES of [env.test.vars] in backend/wrangler.toml (the only change; the customer template,
// production and every other route are untouched). Without it the test Worker answers 404 route_off for the receiver even
// though GATE_CAMERA = "test".
// Applying it changes an asserted list, so these locked tests must be updated in the SAME commit as a documented re-lock
// (new relockN folder; evals-locks append-only):
//   - tests/unit/backend-deploy-gate.test.js (TEST_ROUTES constant and the wrangler.toml includes check)
//   - tests/unit/backend-leads-inbox.test.js (the PUBLIC_ROUTES deepEqual in the "form ON" test)
//   - tests/unit/backend-gate-camera.test.js (W1 "the committed allow-list is not changed")
// Usage:
//   node tools/gate-camera-enable-route.mjs                 dry run: prints the plan, writes nothing
//   node tools/gate-camera-enable-route.mjs --apply --owner-approved [--toml <file>]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const CAMERA_ROUTE = "/v1/gate/camera/*";

/** Adds CAMERA_ROUTE to PUBLIC_ROUTES of [env.test.vars] only. Idempotent. @param {string} toml */
export function enableRouteInToml(toml) {
  const start = toml.indexOf("[env.test.vars]");
  if (start < 0) throw new Error("wrangler.toml: [env.test.vars] not found (PUBLIC_ROUTES)");
  const rest = toml.slice(start + 1);
  const n = rest.search(/^\[/m);
  const end = n < 0 ? toml.length : start + 1 + n;
  const block = toml.slice(start, end);
  const re = /^(PUBLIC_ROUTES\s*=\s*")([^"\n]*)(")/m;
  const m = re.exec(block);
  if (!m) throw new Error("wrangler.toml: PUBLIC_ROUTES not found in [env.test.vars]");
  const list = m[2].split(",").map(s => s.trim()).filter(Boolean);
  if (list.includes(CAMERA_ROUTE)) return toml;
  return toml.slice(0, start) + block.replace(re, (_, a, b, c) => a + [...list, CAMERA_ROUTE].join(",") + c) + toml.slice(end);
}

function main(a) {
  const here = dirname(fileURLToPath(import.meta.url));
  const i = a.indexOf("--toml");
  const file = i >= 0 && a[i + 1] ? resolve(a[i + 1]) : join(here, "..", "backend", "wrangler.toml");
  const t0 = readFileSync(file, "utf8"), t1 = enableRouteInToml(t0);
  console.log("backend/wrangler.toml [env.test.vars] PUBLIC_ROUTES: " + (t1 === t0 ? "already contains " : "add ") + CAMERA_ROUTE);
  if (!a.includes("--apply")) { console.log("Dry run: nothing written. To apply: --apply --owner-approved (see the header for the locked tests to update)."); return 0; }
  if (!a.includes("--owner-approved")) { console.error("Refused: --apply needs --owner-approved. Nothing written."); return 1; }
  if (t1 !== t0) writeFileSync(file, t1);
  console.log("Written. Update the locked tests named in the header in the same commit (documented re-lock).");
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
