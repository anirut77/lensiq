#!/usr/bin/env node
// tools/pii-range.mjs — base of the commit range the CI "No personal data" step scans with `pii-scan.mjs --range <base>..HEAD`.
// Prints the base sha, or nothing (= scan the FULL history of HEAD: fail closed). Tests: tests/unit/pii-range.test.js (locked).
//   node tools/pii-range.mjs [--main <rev>]      reads EVENT, BEFORE, PR_BASE, REF from the environment (CI passes them by env);
//                                                --main defaults to FETCH_HEAD (the step runs `git fetch --no-tags origin main`)
// Rules (parked item 6, owner entry 93):
//   push with a usable before (non-zero hex sha that is a commit here)  -> before (normal push; force-push whose old tip exists)
//   push of refs/heads/integ-* without one (new ref, or old tip gone)   -> merge-base(main, HEAD): exactly the commits that are not
//        on main. Commits on main were scanned by main's own push (main moves only by fast-forward of a scanned integ-* commit)
//        and the tracked-files step scans the whole tree, so nothing reachable from HEAD goes unscanned.
//   any other push without a usable before                              -> full history (unchanged, fail closed)
//   pull_request -> PR base; workflow_dispatch and others -> merge-base(main, HEAD)
//   a base equal to HEAD (empty range) -> HEAD's parent (the tip commit), or full history on a root commit; a non-hex base -> full.
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SHA_RE = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const ZERO_RE = /^0+$/;
const INTEG_RE = /^refs\/heads\/integ-[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * @param {{event?: string, before?: string, beforeIsCommit?: boolean, prBase?: string, ref?: string, head: string,
 *   mergeBase?: string|null, headParent?: string|null}} f
 * @returns {{base: string, why: string}} base "" = full history of HEAD
 */
export function resolvePiiBase(f) {
  const sha = (/** @type {string|null|undefined} */ s) => (typeof s === "string" && SHA_RE.test(s) ? s : "");
  const head = sha(f.head);
  /** a base equal to HEAD would be an empty range: use the tip commit instead (or the full history on a root commit) */
  const fin = (/** @type {string} */ b, /** @type {string} */ why) => {
    if (!b) return { base: "", why: why + "; no usable base: full history" };
    if (!head || b !== head) return { base: b, why };
    const p = sha(f.headParent);
    return p ? { base: p, why: why + "; base = HEAD: the tip commit" } : { base: "", why: why + "; base = HEAD on a root commit: full history" };
  };
  if (f.event === "pull_request") return fin(sha(f.prBase), "pull_request: PR base");
  if (f.event === "push") {
    const before = sha(f.before);
    if (before && !ZERO_RE.test(before) && f.beforeIsCommit === true) return fin(before, "push: before..HEAD");
    if (typeof f.ref === "string" && INTEG_RE.test(f.ref)) {
      return fin(sha(f.mergeBase), "push of a new or force-pushed integ-* ref: merge-base(main, HEAD)");
    }
    return { base: "", why: "push without a usable before (new ref or force-push), not integ-*: full history" };
  }
  return fin(sha(f.mergeBase), (f.event || "manual") + ": merge-base(main, HEAD)");
}

/** @param {string[]} args @returns {string} trimmed stdout, "" on any git error */
function git(args) {
  try { return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); }
  catch { return ""; }
}

/** @param {string[]} argv */
export function main(argv) {
  let mainRev = "FETCH_HEAD";
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--main") mainRev = argv[++i] || "";
    else { console.error("pii-range: unknown argument " + argv[i]); return 2; }
  }
  if (!mainRev || mainRev.startsWith("-")) { console.error("pii-range: --main needs a revision"); return 2; }
  const env = process.env;
  const head = git(["rev-parse", "--verify", "HEAD^{commit}"]);
  if (!SHA_RE.test(head)) { console.error("pii-range: no HEAD commit"); return 2; }
  const before = env.BEFORE || "";
  const beforeIsCommit = SHA_RE.test(before) && !ZERO_RE.test(before) && git(["cat-file", "-t", before]) === "commit";
  const mainSha = git(["rev-parse", "--verify", "--end-of-options", mainRev + "^{commit}"]);
  const mergeBase = mainSha ? git(["merge-base", mainSha, head]) : "";
  const headParent = git(["rev-parse", "--verify", "--quiet", "HEAD~1^{commit}"]);
  const r = resolvePiiBase({ event: env.EVENT || "", before, beforeIsCommit, prBase: env.PR_BASE || "", ref: env.REF || "", head, mergeBase, headParent });
  console.error("pii-range: " + r.why + (r.base ? " (" + r.base.slice(0, 12) + "..HEAD)" : ""));
  if (r.base) console.log(r.base);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
