"use strict";
// tests/unit/omr-pilot-1228.test.js — B1 OMR pilot kit (owner entry 222: "gate 4 needs real sheets, make it easy to get them").
// Pins the parts outside the reader: tools/omr-pilot.mjs (keyless read-rate on a folder of real photos, KEY.csv scaffold that
// can never score an unfilled row, a synthetic self-test that renders the five pilot forms, fills and photographs them and
// reads them back, numbers-only output, no network) and the teacher guide (docs/omr-pilot-guide-TH.md).
// Synthetic sheets only (the locked generator, tools/omr-x-eval-gen.mjs). No real photo is opened. Written and locked BEFORE the code.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawnSync } = require("node:child_process");
const R = path.join(__dirname, "..", "..");
const load = () => import(pathToFileURL(path.join(R, "tools", "omr-pilot.mjs")).href);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "omr-pilot-test-"));

test("P1: selftest builds a synthetic pilot folder (all 5 pilot forms) and every sheet reads back right: 0 silent, 0 refused", async () => {
  const { synthFolder, readOnly } = await load();
  const dir = tmp();
  try {
    const made = await synthFolder(dir, { seed: 1228, perForm: 1 });
    assert.equal(made.sheets, 5);
    const k = fs.readFileSync(path.join(dir, "KEY.csv"), "utf8").split("\n").filter(l => l.trim());
    assert.equal(k.length, 6, "header + 5 rows");
    const r = readOnly(dir);
    assert.equal(r.photos, 5); assert.equal(r.read, 5); assert.equal(r.refused, 0);
    assert.deepEqual(Object.keys(r.forms).sort(), ["102", "2208", "3151", "4012", "519"]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("P2: the keyed score of the synthetic pilot folder has 0 silent rows (round trip of the generated sheet geometry)", async () => {
  const { synthFolder } = await load();
  const { measure } = await import(pathToFileURL(path.join(R, "tools", "omr-intake.mjs")).href);
  const dir = tmp();
  try {
    await synthFolder(dir, { seed: 1229, perForm: 1 });
    const m = measure(dir);
    assert.equal(m.keyed, 5); assert.equal(m.all.refused, 0); assert.equal(m.all.silent, 0);
    assert.ok(m.all.rows >= 5 * 20, "rows counted");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("P3: init-key scaffolds commented rows (never scored until the teacher removes #), never overwrites, and never counts as a key", async () => {
  const { synthFolder, initKey, readOnly } = await load();
  const dir = tmp();
  try {
    await synthFolder(dir, { seed: 1230, perForm: 1 });
    fs.rmSync(path.join(dir, "KEY.csv"));
    const a = initKey(dir);
    assert.equal(a.created, true); assert.equal(a.rows, 5);
    const lines = fs.readFileSync(path.join(dir, "KEY.csv"), "utf8").split("\n").filter(l => l.trim());
    assert.match(lines[0], /^sheet_file,q1,q2,.*,q100,ink$/);
    assert.ok(lines.slice(1).every(l => l.startsWith("#")), "every scaffold row is commented out");
    const { measure } = await import(pathToFileURL(path.join(R, "tools", "omr-intake.mjs")).href);
    assert.equal(measure(dir).keyed, 0, "nothing keyed until a row is filled in");
    const b = initKey(dir);
    assert.equal(b.created, false, "an existing KEY.csv is never overwritten");
    assert.equal(readOnly(dir).read, 5);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("P4: a blank / non-sheet photo is counted as refused with a reason, a missing folder is exit 2, and nothing is named in the output", async () => {
  const { synthFolder, readOnly, summaryLines } = await load();
  const G = await import(pathToFileURL(path.join(R, "tools", "omr-x-eval-gen.mjs")).href);
  const dir = tmp();
  try {
    await synthFolder(dir, { seed: 1231, perForm: 1 });
    const w = 400, h = 300;
    fs.writeFileSync(path.join(dir, "Somchai-Jaidee.png"), G.encodePngRgb(new Uint8Array(w * h * 3).fill(230), w, h));
    const r = readOnly(dir);
    assert.equal(r.photos, 6); assert.equal(r.read, 5); assert.equal(r.refused, 1);
    const text = summaryLines(r).join("\n");
    assert.ok(!/Somchai|Jaidee|\.png|\.jpg|xs-0|\//i.test(text), "no file name, extension or path in the output");
    assert.match(text, /6/); assert.match(text, /5/);
    const cli = spawnSync(process.execPath, [path.join(R, "tools", "omr-pilot.mjs"), "read", "--dir", path.join(dir, "nope")], { encoding: "utf8" });
    assert.equal(cli.status, 2);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("P5: CLI selftest prints numbers only and exits 0; usage without a command exits 2", () => {
  const ok = spawnSync(process.execPath, [path.join(R, "tools", "omr-pilot.mjs"), "selftest"], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /silent 0/); assert.match(ok.stdout, /refused 0/);
  assert.ok(!/\.png|\.jpg/i.test(ok.stdout));
  assert.equal(spawnSync(process.execPath, [path.join(R, "tools", "omr-pilot.mjs")], { encoding: "utf8" }).status, 2);
});

test("P6: the tool stays on this machine (no network API, no upload), and sheets use the existing local template maker", () => {
  const src = fs.readFileSync(path.join(R, "tools", "omr-pilot.mjs"), "utf8");
  assert.ok(!/\bfetch\s*\(|https?\.request|node:https?|node:net|XMLHttpRequest|WebSocket|sendBeacon/.test(src));
  assert.match(src, /omr-x-templates\.mjs/);
  assert.match(src, /omr-intake\.mjs/);
});

test("P7: teacher guide (Thai, one page): 2B pencil, 100 %, AirDrop / cable folder flow, the intake folder, no names, switch stays off", () => {
  const g = fs.readFileSync(path.join(R, "docs", "omr-pilot-guide-TH.md"), "utf8");
  for (const s of ["2B", "100", "AirDrop", "LENSIQ-field/intake/omr", "KEY.csv", "ไม่ใช้ชื่อ", "omr-pilot.mjs"]) assert.ok(g.includes(s), "guide mentions " + s);
  assert.ok(g.split("\n").length <= 70, "short enough for one page");
  assert.ok(!/\d{9,}/.test(g), "no long digit runs");
  assert.ok(!/รับประกัน|100\s*%\s*แม่น|แม่นยำ 100/.test(g), "no guarantee wording");
});
