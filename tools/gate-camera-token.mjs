#!/usr/bin/env node
// tools/gate-camera-token.mjs — makes a per-site token for the Gate camera receiver (owner inbox 82 path A). OWNER-RUN.
// Writes a new random token to a local file (mode 0600, never overwritten) and prints ONLY the "site:sha256" line that goes into
// GATE_CAMERA_SITE_HASHES of [env.test.vars] (backend/wrangler.toml). The token itself is never printed, logged or committed;
// the owner copies it from the file into the camera's push settings (Axis: Auth-Header; others: Bearer header if offered).
// Usage: node tools/gate-camera-token.mjs --site <site-id> [--out <file>]
//        default file: ~/LENSIQ-field/secrets/gate-camera-<site-id>.token
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SITE_RE = /^[a-z0-9][a-z0-9-]{1,31}$/;
/** @param {string} site @param {string} token */
export function siteLine(site, token) {
  if (!SITE_RE.test(String(site))) throw new Error("site id: 2-32 characters, a-z 0-9 and -");
  return `${site}:${createHash("sha256").update(String(token)).digest("hex")}`;
}

function main(a) {
  const val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const site = val("--site") || "";
  if (!SITE_RE.test(site)) { console.error("usage: --site <site-id> (2-32 characters, a-z 0-9 and -) [--out <file>]"); return 2; }
  const out = resolve(val("--out") || join(homedir(), "LENSIQ-field", "secrets", `gate-camera-${site}.token`));
  if (existsSync(out)) { console.error("Refused: " + out + " exists (never overwritten). Delete it yourself to make a new one."); return 1; }
  mkdirSync(dirname(out), { recursive: true, mode: 0o700 });
  const token = randomBytes(32).toString("base64url");
  writeFileSync(out, token + "\n", { mode: 0o600, flag: "wx" });
  console.log("Token written to " + out + " (mode 0600; not shown here).");
  console.log("Put this line in GATE_CAMERA_SITE_HASHES of [env.test.vars] (comma-separate several sites):");
  console.log(siteLine(site, token));
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
