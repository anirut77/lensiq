#!/usr/bin/env node
// tools/eval-locks-mode-check.mjs — CI rule: every entry under evals-locks/ must be a regular file of git mode 100644.
// A symlink (120000) lock file is read by `git show` as its target text but followed by readFileSync in
// tools/eval-guard.mjs, so the two can disagree; an executable (100755) or a submodule (160000) is equally unexpected.
//
//   node tools/eval-locks-mode-check.mjs [--ref <rev>] [--base <rev>] [--repo <dir>]
//     checks `git ls-tree -r -z <rev> -- evals-locks` for HEAD (or --ref), and for --base when given.
//     Exit 0 = clean, 1 = problems (or a ref that cannot be read: fail closed).
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DIR = "evals-locks";

/**
 * Parse `git ls-tree -r -z` output: records "<mode> SP <type> SP <sha> TAB <path>" separated by NUL. The path is
 * everything after the first TAB of a record, so newlines or tabs in it cannot forge another entry.
 * @param {string} out @returns {{mode: string, type: string, sha: string, path: string}[]}
 */
export function parseLsTree(out) {
  return out.split("\0").filter(r => r !== "").map(rec => {
    const tab = rec.indexOf("\t");
    const [mode, type, sha] = rec.slice(0, tab).split(" ");
    return { mode, type, sha, path: rec.slice(tab + 1) };
  });
}

/** problems of the entries (empty = clean) @param {{mode: string, type: string, path: string}[]} entries @param {string} label */
export function modeProblems(entries, label) {
  return entries.filter(e => e.mode !== "100644" || e.type !== "blob")
    .map(e => `${label}: ${JSON.stringify(e.path)} has mode ${e.mode} (${e.type}); only regular files of mode 100644 are allowed under ${DIR}/.`);
}

/** @param {string} repo @param {string} rev */
export function checkRev(repo, rev) {
  let out;
  try {
    out = execFileSync("git", ["ls-tree", "-r", "-z", rev, "--", DIR], { cwd: repo, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    return [`${rev}: git ls-tree failed (${String(/** @type {any} */ (e).stderr || e).trim()}).`];
  }
  return modeProblems(parseLsTree(out), rev);
}

function main() {
  const a = process.argv.slice(2);
  const opt = (/** @type {string} */ n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
  const repo = resolve(opt("--repo") ?? resolve(dirname(fileURLToPath(import.meta.url)), ".."));
  const revs = [opt("--ref") ?? "HEAD", ...(opt("--base") ? [/** @type {string} */ (opt("--base"))] : [])];
  const problems = revs.flatMap(r => checkRev(repo, r));
  if (problems.length) { for (const p of problems) console.error(p); process.exit(1); }
  console.log(`eval-locks-mode-check: every entry under ${DIR}/ is a regular 100644 file (${revs.join(", ")}).`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
