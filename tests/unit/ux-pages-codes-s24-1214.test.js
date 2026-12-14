"use strict";
// tests/unit/ux-pages-codes-s24-1214.test.js — FIXED TEST SET, slot S24, locked BEFORE the code (evals-locks/ux-pages-codes-s24-1214.sha256).
//  T1 tools/ux-pages-codes.mjs refuses unknown arguments (--help, -h, --bogus, a stray word, --out without a file, --out FILE plus an
//     extra word, --stdout plus --out): usage on stderr, exit code 2, and NOTHING written (neither its default output file
//     ~/Desktop/LENSIQ-review/ux/PAGES-USING-CODES-TH.md nor any --out file). HOME points at a temporary folder, so the real board
//     folder is never touched.
//  T2 the known forms still work: --stdout prints the table (exit 0, nothing written); --out FILE writes FILE (exit 0); no argument
//     writes the default file under HOME (exit 0)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..", "..");
const TOOL = path.join(ROOT, "tools", "ux-pages-codes.mjs");

function sandbox() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "s24-upc-"));
  const ux = path.join(home, "Desktop", "LENSIQ-review", "ux");
  fs.mkdirSync(ux, { recursive: true });
  return { home, ux, def: path.join(ux, "PAGES-USING-CODES-TH.md"), out: path.join(home, "custom.md") };
}
const run = (sb, args) => spawnSync(process.execPath, [TOOL, ...args], { cwd: sb.home, encoding: "utf8", env: { ...process.env, HOME: sb.home } });
const files = dir => fs.readdirSync(dir, { recursive: true }).filter(f => fs.statSync(path.join(dir, f)).isFile()).sort();

test("T1 unknown arguments: usage on stderr, exit 2, nothing written", () => {
  for (const args of [["--help"], ["-h"], ["--bogus"], ["stray"], ["--out"], ["--out", "custom.md", "extra"], ["--stdout", "--out", "custom.md"],
    ["--stdout", "--help"], ["--out=custom.md"]]) {
    const sb = sandbox();
    try {
      const r = run(sb, args);
      assert.equal(r.status, 2, JSON.stringify(args) + ": exit " + r.status + " " + r.stderr);
      assert.match(r.stderr, /usage/i, JSON.stringify(args) + ": usage on stderr");
      assert.match(r.stderr, /ux-pages-codes/, JSON.stringify(args) + ": usage names the tool");
      assert.equal(r.stdout.includes("| "), false, JSON.stringify(args) + ": table printed");
      assert.deepEqual(files(sb.home), [], JSON.stringify(args) + ": wrote " + files(sb.home).join(", "));
    } finally { fs.rmSync(sb.home, { recursive: true, force: true }); }
  }
});

test("T2 --stdout, --out FILE and no argument still work", () => {
  const sb = sandbox();
  try {
    let r = run(sb, ["--stdout"]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^# /, "the table on stdout");
    assert.deepEqual(files(sb.home), [], "--stdout wrote a file");
    r = run(sb, ["--out", sb.out]);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(fs.existsSync(sb.out) && fs.readFileSync(sb.out, "utf8").startsWith("# "), "--out FILE written");
    assert.equal(fs.existsSync(sb.def), false, "--out also wrote the default file");
    r = run(sb, []);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(fs.existsSync(sb.def), "no argument writes the default file under HOME");
  } finally { fs.rmSync(sb.home, { recursive: true, force: true }); }
});
