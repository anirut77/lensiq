"use strict";
// tests/unit/headroom-1207.test.js — S1 headroom (owner entry 93 item 1, parked item 33): gate-notice.html 318 / 320 KB, admin.html
// 690 / 700, tryon.html 619 / 630 were under the 2 % rule of the LOCKED budgets in tests/e2e/speed-budget.e2e.mjs (budgets unchanged).
// Their shared scripts carry long comments; the comments move word for word to docs/*-NOTES.md (same method as docs/CONFIG-NOTES.md and
// docs/FORTUNE-AI-NOTES.md; JSDoc type comments and tool directives stay, because the typecheck gate and report read them).
// LOCKED (evals-locks/headroom-1207.sha256) BEFORE the moved files are committed. Token-equality is proven without any git ref:
//   M1 for each moved file: while its bytes are the moved version (sha256 pinned below), its syntax tree (acorn, positions dropped, as
//      tools/move-comments.mjs tree()) hashes to the pinned hash of the same file on main 25a45bb9: no code changed. A later edit of
//      the file is reported (diagnostic) and M2-M4 keep guarding it.
//   M1H when git history has 25a45bb9, each pinned main tree hash is re-derived from `git show 25a45bb9:<file>`
//   M2 each moved file keeps at most 3 % of its bytes as non-type comments (comments without a JSDoc type tag or tool directive)
//   M3 each notes file names its script, holds at least the pinned number of moved notes, and the script points to it in line 1-3
//   M4 every page names each moved script with one ?v=, and not main's (lensiq-busy.js 3, studio-core.js 7, lensiq-tryon-core.js 3);
//      lensiq-i18n.js and i18n/zh-common.js are fetched with nav.js's ?v=, which is not main's 45 on any page
// The kilobytes themselves are measured by the locked S1 test (speed-budget.e2e.mjs), not here.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const acorn = require(path.join(ROOT, "node_modules", "acorn"));
const OPTS = { ecmaVersion: "latest", sourceType: "script", allowHashBang: true, allowReturnOutsideFunction: false };
/** same as tools/move-comments.mjs tree(): the syntax tree as JSON, positions and raw text dropped */
const tree = src => JSON.stringify(acorn.parse(src, OPTS), (k, v) => (k === "start" || k === "end" || k === "loc" || k === "range" || k === "raw" ? undefined : v));
const KEEP = /^\s*(eslint[\s-]|global\s|globals\s|@ts-|# sourceMappingURL|jshint|istanbul)/;
const TYPE = /@(type|param|returns?|typedef|template|this|property|prop|callback|satisfies|enum|implements|extends|augments|overload|import)\b/;
const MAIN = "25a45bb9";

/** file, notes, sha256 of the moved bytes, sha256 of main's syntax tree, minimum notes, main's ?v (null: fetched with nav.js's ?v) */
const FILES = [
  ["studio-core.js", "docs/STUDIO-CORE-NOTES.md", "a7fcc2a33bb96fe95d3bf83e056337fc2b60fbfd2255e8746b9b8238b373ede5", "f0b5a4c7fbfc39c347d340df95e24e110bf4ecc7bdc0a422427c98598255b4b1", 270, "7"],
  ["lensiq-busy.js", "docs/BUSY-NOTES.md", "d934e7ad639d626a101b96286ed138ea139cdbd19105a580defcc2a0e99a1666", "523138a53b88e00102d4238bcce2ed664447fda2be1d37143e89f6bfe0afbc56", 15, "3"],
  ["lensiq-i18n.js", "docs/I18N-JS-NOTES.md", "02730e398cc0e8d6c647035c89856cc16cd2e96a6cb4fda9163e72478920f9df", "1d846d2cba0fa04dbe1aac96dfb749ae8400a32e0ee58af0606994d03bdf31af", 27, null],
  ["i18n/zh-common.js", "docs/ZH-COMMON-NOTES.md", "bcd310172206acd07b1ef67b4917acf446e58e9db863507913256fc3ec404d4d", "893c7b0bdc25b2d47b5e93f8e6eff1f3ebf8864ad93c60c5b8b5c2a1e8729592", 17, null],
  ["lensiq-tryon-core.js", "docs/TRYON-CORE-NOTES.md", "9bbd5c5cd431ee4f6bb02502bdfb80aacf28682ca1ab9a539e7fddc0505bc972", "06d65cec070d321b60230806fa79a04f678945aee0f504a6f9325b243569206b", 26, "3"]
];

test("M1 each moved file (while it is the moved version) has the syntax tree of main 25a45bb9: no code changed", t => {
  for (const [f, , moved, mainTree] of FILES) {
    const src = read(f);
    if (sha(src) !== moved) { t.diagnostic(f + " changed since the comment move: M2-M4 guard it"); continue; }
    assert.equal(sha(tree(src)), mainTree, f + ": syntax tree differs from main " + MAIN);
  }
});

test("M1H the pinned main tree hashes are those of git 25a45bb9 (when history is present)", t => {
  for (const [f, , , mainTree] of FILES) {
    let src = null;
    try { src = execFileSync("git", ["show", MAIN + ":" + f], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 32 << 20 }); }
    catch { /* shallow checkout */ }
    if (src === null) { t.diagnostic("no " + MAIN + " in this checkout: the pinned hashes stand"); return; }
    assert.equal(sha(tree(src)), mainTree, f);
  }
});

test("M2 non-type comments are at most 3 % of each moved file", () => {
  for (const [f] of FILES) {
    const src = read(f), total = Buffer.byteLength(src);
    let n = 0;
    acorn.parse(src, { ...OPTS, onComment: (b, text, s, e) => { if (!KEEP.test(text) && !TYPE.test(text)) n += Buffer.byteLength(src.slice(s, e)); } });
    assert.ok(n <= total * 0.03, `${f}: non-type comments ${n} of ${total} bytes (${(100 * n / total).toFixed(1)} %)`);
  }
});

test("M3 notes files hold the moved notes; each script points to its notes file at the top", () => {
  for (const [f, notes, , , min] of FILES) {
    const md = read(notes);
    const n = (md.match(/^## L\d+: /gm) || []).length;
    assert.ok(n >= min, `${notes}: ${n} notes, expected at least ${min}`);
    assert.ok(md.includes("`" + f + "`"), notes + " names " + f);
    assert.ok(read(f).split("\n").slice(0, 3).join("\n").includes(notes), f + " points to " + notes);
  }
});

test("M4 one ?v= per moved script across pages, never main's", () => {
  const html = fs.readdirSync(ROOT).filter(f => f.endsWith(".html")).map(f => [f, read(f)]);
  for (const [f, , , , , mainV] of FILES) {
    if (mainV === null) continue;
    const re = new RegExp("[\"/]" + f.replace(/[.]/g, "\\.") + "\\?v=(\\d+)", "g");
    const vs = new Set(); let pages = 0;
    for (const [, s] of html) { const m = [...s.matchAll(re)]; if (m.length) pages++; m.forEach(x => vs.add(x[1])); }
    assert.ok(pages >= 2, f + " pages: " + pages);
    assert.equal(vs.size, 1, f + " versions: " + [...vs].join(", "));
    assert.notEqual([...vs][0], mainV, f + " still at main's ?v=" + mainV);
  }
  const nav = new Set();
  for (const [, s] of html) for (const m of s.matchAll(/["/]nav\.js\?v=(\d+)/g)) nav.add(m[1]);
  assert.equal(nav.size, 1, "nav.js versions: " + [...nav].join(", "));
  assert.notEqual([...nav][0], "45", "lensiq-i18n.js / i18n/zh-common.js are fetched with nav.js's ?v=, still main's 45");
});
