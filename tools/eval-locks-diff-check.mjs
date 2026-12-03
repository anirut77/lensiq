#!/usr/bin/env node
// tools/eval-locks-diff-check.mjs — CI rule for evals-locks/*.sha256 against a base commit (the merge base with main, or the
// pushed range). Fable ruling on pin-7 (2026-12-03): the residuals F1-F4 of `eval-guard repo --field` need only ADDED lock
// lines, and old pre-pin-4 copies of tools/eval-guard.mjs in other worktrees (and eval-locks-import) can still write them;
// the guard cannot tell who wrote a line, so CI checks the diff.
//
//   node tools/eval-locks-diff-check.mjs --base <commit> [--head <commit>] [--repo <dir>]
//     compares evals-locks/*.sha256 of <commit> with the working tree (or with --head <commit>). Exit 0 = clean, 1 = problems.
//
// Fails when
//   (1) an existing line of a lock file is edited or removed (lines are compared byte for byte, comments included), or a
//       lock file is deleted: lock files are append-only;
//   (2) an added unmarked hash line names a path whose previous latest unmarked hash in that lock file differs (base lines
//       and earlier added lines count, whatever their stamp): the field copy was changed in place (N1 of `lock`, enforced
//       here for tools that never ran it); the new version belongs in a new relockN/ path. History is not re-judged, but
//       only in a lock file ABSENT from the base (pin-9): there, a line whose block header "# locked <UTC>" is stamped
//       before RELOCK_RULE_FROM (the relockN/ rule, decision 153 ก, 2026-11-19) is accepted (re-applied branches carry old
//       blocks, e.g. fortune-print's print-report.sha256 of 2026-11-16/17). In a lock file of the base every added line is
//       judged, whatever its header says. A "# repo file" line never changes the latest unmarked hash of a path;
//   (3) an added hash line carries "field:" without the exact "# repo file" marker (a variant would count as a field line);
//   (4) an added "# repo file" line whose "field:" names its own path in this lock file's phase with a hash that is not the
//       latest unmarked hash of that path (a repo line cannot be its own, different, field copy);
//   (5) pin-10: an added line holds CR, a tab, another control character, DEL, a byte-order mark or a Unicode line
//       separator (U+0085, U+2028, U+2029): lock files are plain LF text, and the guard (split on \r?\n) may read such a
//       line differently from this tool. Lines are parsed as the guard parses them (a final "\r" hides nothing).
// Docs: docs/EVAL-LOCKS.md.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { lockEvents } from "./eval-guard.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FIELD_REF_RE = /field:\s*~\/LENSIQ-field\/evals\/([^\s,;)]+)/; // as tools/eval-guard.mjs
const LOCKED_RE = /^#\s*locked\s+(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ)/; // as tools/eval-guard.mjs
/** relockN/ rule (decision 153 ก, recorded 2026-11-19): in-place re-locks in blocks stamped before this are history */
export const RELOCK_RULE_FROM = "2026-11-20T00:00:00Z";

/** characters an added lock line may not hold (pin-10: fail closed where the guard's parsing could differ) */
const BAD_CHAR_RE = /[\u0000-\u0009\u000B-\u001F\u007F\u0085\u2028\u2029\uFEFF]/;
/** lines of a text, without the empty piece after a final newline @param {string} t */
const linesOf = t => { const l = t.split("\n"); if (l[l.length - 1] === "") l.pop(); return l; };

/**
 * Problems of the change from `base` to `head` (lock file name -> text). Empty = clean.
 * @param {Map<string, string>} base @param {Map<string, string>} head
 */
export function diffProblems(base, head) {
  /** @type {string[]} */ const out = [];
  for (const name of [...base.keys()].sort()) if (!head.has(name)) out.push(`evals-locks/${name}: lock file deleted (lock files are append-only).`);
  for (const name of [...head.keys()].sort()) {
    const where = (/** @type {number} */ n) => `evals-locks/${name} line ${n}`;
    const b = linesOf(base.get(name) ?? ""), h = linesOf(/** @type {string} */ (head.get(name)));
    const firstDiff = b.findIndex((l, i) => h[i] !== l);
    if (firstDiff >= 0) {
      out.push(`${where(firstDiff + 1)}: existing line edited or removed (lock files are append-only; add a documented re-lock instead).`);
      continue; // the added part cannot be told apart from an edit
    }
    const phase = name.replace(/\.sha256$/, "");
    const own = `${phase.split("__").join("/")}/`;
    for (let i = b.length; i < h.length; i++) {
      const bad = h[i].match(BAD_CHAR_RE);
      if (bad) out.push(`${where(i + 1)}: added line holds U+${(/** @type {string} */ (bad[0])).charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")} ` +
        "(CR, tab, control character, BOM or line separator); lock files are plain LF text.");
    }
    // parsed as the guard parses a file (split on \r?\n): the final newline lets a last line ending "\r" be read too (pin-10)
    const events = lockEvents(h.join("\n") + "\n").filter(e => e.kind === "hash");
    /** @type {Map<string, string>} path -> latest unmarked hash so far */ const latest = new Map();
    /** @type {{line: number, stamp: string}[]} */ const header = []; // per line: the "# locked" header above it
    let cur = { line: 0, stamp: "" };
    h.forEach((l, i) => { const m = l.match(LOCKED_RE); if (m) cur = { line: i + 1, stamp: m[1] }; header[i + 1] = cur; });
    for (const e of events) {
      const path = e.path, hash = /** @type {string} */ (e.hash), raw = h[e.line - 1];
      if (e.line > b.length) {
        const ref = raw.match(FIELD_REF_RE);
        if (ref && !e.marked) out.push(`${where(e.line)}: ${path}: a hash line with "field:" must carry the exact marker "# repo file".`);
        if (ref && e.marked && ref[1] === own + path && latest.get(path) !== hash) {
          out.push(`${where(e.line)}: ${path}: a "# repo file" line names its own path as field copy with ${hash}, ` +
            `which is not the latest unmarked hash of that path (${latest.get(path) || "none"}).`);
        }
        const hd = header[e.line]; // pin-9: history only in a lock file absent from the base, under a real "# locked" header
        const history = !base.has(name) && hd.line > 0 && hd.stamp < RELOCK_RULE_FROM;
        if (!e.marked && !history && latest.has(path) && latest.get(path) !== hash) {
          out.push(`${where(e.line)}: ${path} changed in place: the previous latest unmarked line has ${latest.get(path)}, this one ${hash}. ` +
            "Never re-lock a field path with other bytes; lock the new version under a new relockN/ path.");
        }
      }
      if (!e.marked) latest.set(path, hash);
    }
  }
  return out;
}

/** @param {string} repo @param {string[]} args */
const git = (repo, args) => execFileSync("git", args, { cwd: repo, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }).toString();

/** lock files at a commit @param {string} repo @param {string} commit */
function filesAt(repo, commit) {
  /** @type {Map<string, string>} */ const out = new Map();
  for (const p of git(repo, ["ls-tree", "-z", "--name-only", commit, "--", "evals-locks/"]).split("\0").filter(Boolean)) { // -z: names unquoted
    const name = p.slice("evals-locks/".length);
    if (name.endsWith(".sha256") && !name.includes("/")) out.set(name, git(repo, ["show", `${commit}:${p}`]));
  }
  return out;
}

/** lock files of the working tree @param {string} repo */
function filesNow(repo) {
  const dir = join(repo, "evals-locks");
  /** @type {Map<string, string>} */ const out = new Map();
  if (existsSync(dir)) for (const f of readdirSync(dir).filter(f => f.endsWith(".sha256"))) out.set(f, readFileSync(join(dir, f), "utf8"));
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const opt = (/** @type {string} */ k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const repo = resolve(opt("--repo") || REPO), base = opt("--base"), headRef = opt("--head");
  if (!base) { console.error("usage: node tools/eval-locks-diff-check.mjs --base <commit> [--head <commit>] [--repo <dir>]"); process.exit(1); }
  const verify = (/** @type {string} */ ref) => { try { return git(repo, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]).trim(); } catch { return ""; } };
  const commit = verify(base), head = headRef ? verify(headRef) : "";
  if (!commit || (headRef && !head)) { console.error(`eval-locks-diff-check: ${commit ? headRef : base} is not a commit here (fetch it first)`); process.exit(1); }
  const p = diffProblems(filesAt(repo, commit), head ? filesAt(repo, head) : filesNow(repo));
  if (p.length) {
    console.error(`eval-locks-diff-check: ${p.length} problem(s) in evals-locks/ since ${commit.slice(0, 8)}:\n  - ${p.join("\n  - ")}\n` +
      "  Rules: docs/EVAL-LOCKS.md (lock files are append-only; field paths are never re-locked with other bytes).");
    process.exit(1);
  }
  console.log(`eval-locks-diff-check OK: evals-locks/ since ${commit.slice(0, 8)} only appends lines that keep the lock rules.`);
}
