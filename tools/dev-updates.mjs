#!/usr/bin/env node
// tools/dev-updates.mjs — the build-time manifest of the dev-only "updated" dots (owner inbox entries 91 + 92, 2026-12-07).
// For every root page: its OWN files (page HTML + the local JS / CSS / i18n it names that fewer than SHARED_MIN pages name and
// no shared script names, + root files named after the page that no page names (palm-v2.js for palm.html; the longest page
// name wins), + the en sibling of each zh dictionary), a content version (sha256 of those files, 12 hex: what "seen" is keyed on), and when git history is there the
// last non-merge commit that changed them: short sha, date, subject and a one-line Thai "what changed" (the commit's
// "Updates-TH:" trailer, else a Thai lead + the subject). Hub pages also list the pages their cards link to (children).
// Deterministic and cheap (one `git log --name-only` pass). No git at runtime: the browser only reads the JSON.
// In a shallow checkout (CI) or without git the versions are the same and the commit fields are null (history "shallow" /
// "none"); the Pages deploy checks out full history (pages-lfs.yml fetch-depth 0) so the deployed file has dates.
// Written by the Pages workflow (pages-lfs.yml) as _site/dev-updates/updates.json after tools/build-site.mjs (public test site
// only, never in a customer bundle); not committed.
//   node tools/dev-updates.mjs [--out file]   print (or write) the manifest of this checkout (local: --out dev-updates/updates.json)
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** a file named by this many pages or more is shared (nav.js, styles.css, the fortune engine …), not a page's own */
export const SHARED_MIN = 11;
/** card links on hub pages (index, cat-*, fortune, cameras …) */
const CARD = /\b(?:pd-card|cat-card|ft-card|app|sl-go)\b/;
const isFile = f => { try { return statSync(f).isFile(); } catch { return false; } };

/** local js / css named by a page (src or href), without query; never vendor/ or another origin */
function refs(html) {
  const out = new Set();
  for (const m of html.matchAll(/\s(?:src|href)\s*=\s*["']([^"'#?]+\.(?:js|css))(?:\?[^"']*)?["']/gi)) {
    const u = m[1].replace(/^\.\//, "");
    if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(u) || u.startsWith("/") || u.startsWith("vendor/") || u.includes("..")) continue;
    out.add(u);
  }
  return out;
}

/** pages linked from card elements of a hub page */
function cardLinks(html, pages, self) {
  const out = new Set();
  for (const m of html.matchAll(/<a\b([^>]*)>/gi)) {
    const a = m[1], cls = /\bclass\s*=\s*["']([^"']*)["']/i.exec(a), href = /\bhref\s*=\s*["']([^"'#?]+)/i.exec(a);
    if (!cls || !href || !CARD.test(cls[1])) continue;
    const p = href[1].replace(/^\.\//, "");
    if (p !== self && pages.includes(p)) out.add(p);
  }
  return [...out].sort();
}

/** One line of Thai: the commit's own Thai line when it has one, else a Thai lead + the subject (<= 140 characters). */
export function thaiLine(subject, trailer) {
  const one = s => String(s || "").replace(/\s+/g, " ").trim();
  const t = one(trailer);
  if (t) return t.length > 140 ? t.slice(0, 139) + "…" : t;
  const s = one(subject);
  const lead = /^(fix|hotfix|repair)/i.test(s) ? "แก้ไข" : /^(add|new|build)/i.test(s) ? "เพิ่ม"
    : /^(test|evals?-locks|relock)/i.test(s) ? "ทดสอบ" : "ปรับปรุง";
  const line = lead + ": " + s;
  return line.length > 140 ? line.slice(0, 139) + "…" : line;
}

function gitOut(root, args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 256 << 20, stdio: ["ignore", "pipe", "ignore"] });
}
/** "full" | "shallow" | "none" */
function historyKind(root) {
  try {
    const top = gitOut(root, ["rev-parse", "--show-toplevel"]).trim();
    if (realpathSync(top) !== realpathSync(root)) return "none";
    return gitOut(root, ["rev-parse", "--is-shallow-repository"]).trim() === "true" ? "shallow" : "full";
  } catch { return "none"; }
}
/** newest non-merge commit per file (one pass, newest first) for the files asked; idx = position in the log (0 = newest) */
function lastCommits(root, want) {
  const SEP = "\u001e";
  const out = gitOut(root, ["log", "--no-merges", "--name-only", "-z", "--format=" + SEP + "%h%x1f%cI%x1f%s%x1f%(trailers:key=Updates-TH,valueonly,separator=%x20)"]);
  const found = new Map(), left = new Set(want);
  let idx = 0;
  for (const block of out.split(SEP)) {
    if (!block) continue;
    if (!left.size) break;
    const z = block.indexOf("\0"); // -z: the header ends with NUL, then the file names (NUL / LF separated)
    const [h, date, subject, th] = (z >= 0 ? block.slice(0, z) : block).split("\u001f");
    const c = { idx: idx++, commit: h, date, subject, trailer: (th || "").trim() };
    for (const f of (z >= 0 ? block.slice(z + 1) : "").split(/[\0\n]/)) if (f && left.has(f)) { left.delete(f); found.set(f, c); }
  }
  return found;
}

/**
 * @param {{root?: string, sharedMin?: number, history?: boolean, pages?: string[]}} [o]
 *   history false: skip git (versions only). pages: default every root *.html.
 */
export function buildManifest(o = {}) {
  const root = o.root || repo, sharedMin = o.sharedMin || SHARED_MIN;
  const pages = (o.pages || readdirSync(root).filter(f => f.endsWith(".html") && isFile(join(root, f)))).slice().sort();
  const html = Object.fromEntries(pages.map(p => [p, readFileSync(join(root, p), "utf8")]));
  const named = Object.fromEntries(pages.map(p => [p, refs(html[p])]));
  const count = new Map();
  for (const p of pages) for (const f of named[p]) count.set(f, (count.get(f) || 0) + 1);
  // shared: named by sharedMin pages or more, or named inside one of those shared scripts (what nav.js injects on every page:
  // lensiq-i18n.js, i18n/zh-common.js, the report and Merit files …)
  const sharedSet = new Set([...count].filter(([, n]) => n >= sharedMin).map(([f]) => f));
  for (const f of [...sharedSet]) {
    if (!f.endsWith(".js") || !isFile(join(root, f))) continue;
    for (const m of readFileSync(join(root, f), "utf8").matchAll(/["'`]((?:i18n\/)?[\w-]+\.(?:js|css))(?:\?[^"'`]*)?["'`]/g)) sharedSet.add(m[1]);
  }
  const shared = f => sharedSet.has(f);
  const stems = pages.map(p => p.replace(/\.html$/, "")).sort((a, b) => b.length - a.length);
  const rootFiles = readdirSync(root).filter(f => /\.(js|css)$/.test(f) && isFile(join(root, f)));
  const cache = new Map(), text = f => { if (!cache.has(f)) cache.set(f, readFileSync(join(root, f), "utf8")); return cache.get(f); };
  const stemOf = f => stems.find(s => f.startsWith(s + "-") || f.startsWith(s + "."));
  const entries = {};
  for (const p of pages) {
    const stem = p.replace(/\.html$/, "");
    const own = new Set([p]);
    for (const f of named[p]) if (!shared(f) && isFile(join(root, f))) own.add(f);
    // files named after the page that no page names (loaded by the page's own scripts, e.g. palm-v2*.js): kept when nothing
    // else names one or one of the page's own files does (not when only another page's scripts load it, e.g. the fortune
    // caution chain of fortune.html's name); generated data files ("generated by tools/") are left out
    const cand = rootFiles.filter(f => stemOf(f) === stem && !shared(f) && !count.has(f) && !/generated by tools\//.test(text(f).slice(0, 400)));
    for (let more = true; more;) {
      more = false;
      for (const f of cand) {
        if (own.has(f)) continue;
        const by = rootFiles.filter(g => g !== f && text(g).includes(f)).concat(pages.filter(q => q !== p && html[q].includes(f)));
        if (!by.length || by.some(g => own.has(g))) { own.add(f); more = true; }
      }
    }
    for (const f of [...own]) {
      const m = /^i18n\/zh-(.+)$/.exec(f);
      if (m && isFile(join(root, "i18n", "en-" + m[1]))) own.add("i18n/en-" + m[1]);
    }
    const files = [...own].sort();
    const h = createHash("sha256");
    for (const f of files) { h.update(f + "\0"); h.update(readFileSync(join(root, f))); h.update("\0"); }
    const e = { v: h.digest("hex").slice(0, 12), files, commit: null, date: null, subject: null, th: null };
    const kids = cardLinks(html[p], pages, p);
    if (kids.length) e.children = kids;
    entries[p] = e;
  }
  const kind = o.history === false ? "none" : historyKind(root);
  if (kind === "full") {
    const all = new Set(Object.values(entries).flatMap(e => e.files));
    const last = lastCommits(root, all);
    for (const e of Object.values(entries)) {
      let best = null;
      for (const f of e.files) { const c = last.get(f); if (c && (!best || c.idx < best.idx)) best = c; }
      if (best) Object.assign(e, { commit: best.commit, date: best.date, subject: best.subject, th: thaiLine(best.subject, best.trailer) });
    }
  }
  return { schema: 1, history: kind, sharedMin, pages: entries };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), oi = args.indexOf("--out");
  const json = JSON.stringify(buildManifest()) + "\n";
  if (oi >= 0) { writeFileSync(resolve(args[oi + 1]), json); console.log("dev-updates: " + Buffer.byteLength(json) + " bytes -> " + args[oi + 1]); }
  else process.stdout.write(json);
}
