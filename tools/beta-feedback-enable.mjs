#!/usr/bin/env node
// tools/beta-feedback-enable.mjs — tester-link feedback (owner inbox entry 158, approved 2026-12-16). PREPARED, NOT APPLIED.
//
//   *** APPLY ONLY AT DEPLOY TIME, AFTER THE D1 BACKUP OF lensiq-test (docs/BETA-FEEDBACK-RUNBOOK.md) ***
//
// Adds, in [env.test.vars] of backend/wrangler.toml ONLY (the customer template, production and every other route untouched):
//   - "/v1/beta/feedback" to PUBLIC_ROUTES (without it the test Worker answers 404 route_off), and
//   - BETA_FEEDBACK = "test" (without it the route answers 404 beta_feedback_off; backend/src/beta-feedback.js).
// Applying it changes asserted lists, so these locked tests must be updated in the SAME commit as a documented re-lock
// (new relockN folder; evals-locks append-only):
//   - tests/unit/backend-deploy-gate.test.js (TEST_ROUTES constant and the wrangler.toml includes check)
//   - tests/unit/backend-leads-inbox.test.js (the PUBLIC_ROUTES deepEqual in the "form ON" test)
//   - tests/unit/backend-gate-camera.test.js (W1 "the committed allow-list is not changed")
//   - tests/unit/merit-enable-route.test.js (ME1 / ME2 read the committed list)
//   - tests/unit/beta-s38-1216.test.js (W1 "the committed wrangler.toml does not switch it on")
// Usage:
//   node tools/beta-feedback-enable.mjs                       dry run: prints the plan, writes nothing
//   node tools/beta-feedback-enable.mjs --apply --owner-approved [--toml <file>]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const BETA_ROUTE = "/v1/beta/feedback";
export const BETA_SWITCH = 'BETA_FEEDBACK = "test"';
const NOTE = "# Tester-link feedback (owner inbox 158; backend/src/beta-feedback.js): anonymous ratings, 180-day deletion, rate limited.";

/** Adds the route and the switch to [env.test.vars] only. Idempotent. @param {string} toml */
export function enableInToml(toml) {
  const start = toml.indexOf("[env.test.vars]");
  if (start < 0) throw new Error("wrangler.toml: [env.test.vars] not found");
  const rest = toml.slice(start + 1);
  const n = rest.search(/^\[/m);
  const end = n < 0 ? toml.length : start + 1 + n;
  let block = toml.slice(start, end);
  const re = /^(PUBLIC_ROUTES\s*=\s*")([^"\n]*)(")$/m;
  const m = re.exec(block);
  if (!m) throw new Error("wrangler.toml: PUBLIC_ROUTES not found in [env.test.vars]");
  const list = m[2].split(",").map(s => s.trim()).filter(Boolean);
  if (!list.includes(BETA_ROUTE)) block = block.replace(re, (_, a, b, c) => a + [...list, BETA_ROUTE].join(",") + c);
  if (!/^BETA_FEEDBACK\s*=/m.test(block)) block = block.replace(/^(PUBLIC_ROUTES\s*=\s*"[^"\n]*")$/m, "$1\n" + NOTE + "\n" + BETA_SWITCH);
  return toml.slice(0, start) + block + toml.slice(end);
}

function main(/** @type {string[]} */ a) {
  const here = dirname(fileURLToPath(import.meta.url));
  const i = a.indexOf("--toml");
  const file = i >= 0 && a[i + 1] ? resolve(a[i + 1]) : join(here, "..", "backend", "wrangler.toml");
  const t0 = readFileSync(file, "utf8"), t1 = enableInToml(t0);
  console.log("backend/wrangler.toml [env.test.vars]: " + (t1 === t0 ? "already enabled" : "add " + BETA_ROUTE + " to PUBLIC_ROUTES and " + BETA_SWITCH));
  if (!a.includes("--apply")) { console.log("Dry run: nothing written. To apply: --apply --owner-approved (see the header for the locked tests to update)."); return 0; }
  if (!a.includes("--owner-approved")) { console.error("Refused: --apply needs --owner-approved. Nothing written."); return 1; }
  if (t1 !== t0) writeFileSync(file, t1);
  console.log("Written. Update the locked tests named in the header in the same commit (documented re-lock).");
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
