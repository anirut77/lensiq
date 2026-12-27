"use strict";
// tests/unit/crowd-pilot-1228.test.js — B3 นับไว (crowd count) pilot kit, lane integ-crowd-pilot-1228 (owner entry 222).
// tools/crowd-intake.mjs reads the owner's crowd photo folder (~/LENSIQ-field/intake/crowd: photos + COUNTS.csv with the
// hand count) and prints ONLY aggregate numbers: photo counts, counts per density band and per capture condition against
// the target for 20-30 photos, and with --score the count error of the shipped crowd.html detector pipeline (people in
// view, no identification, no face, no tracking of a person). It never prints a file name, never writes or copies a photo,
// never uses the network. Everything here runs on synthetic images made in the OS temp folder with the browser step injected.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");

const repo = path.join(__dirname, "..", "..");
const load = () => import(path.join(repo, "tools", "crowd-intake.mjs"));
const src = fs.readFileSync(path.join(repo, "tools", "crowd-intake.mjs"), "utf8");

/** a valid W x H grey PNG (no image library) */
function png(W, H) {
  const crcT = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => {
    const l = Buffer.alloc(4), c = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]);
    l.writeUInt32BE(d.length); c.writeUInt32BE(crc(td));
    return Buffer.concat([l, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 0;
  const raw = Buffer.alloc((W + 1) * H, 128);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const FILES = ["CROWDA1.png", "CROWDA2.png", "CROWDA3.png", "CROWDA4.png", "CROWDA5.png"];
// hand counts: 0 and 4 sparse, 20 and 30 medium, 80 dense (out of scope)
const HAND = [0, 4, 20, 30, 80];
function makeFolder() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "crowd-intake-"));
  FILES.forEach((f, i) => fs.writeFileSync(path.join(dir, f), png(80 + i, 60)));
  fs.writeFileSync(path.join(dir, "CROWDHEIC1.heic"), Buffer.from("....ftypheic"));
  fs.writeFileSync(path.join(dir, "CROWDUNLAB.png"), png(32, 32));
  fs.writeFileSync(path.join(dir, "SOURCES.csv"), "file_or_folder,source,licence_or_consent,note\nfolder,own shop,own photos,\nfolder2,event,,\n");
  const cond = ["indoor;near", "outdoor;far", "lowlight;occluded", "indoor", "outdoor;far"];
  fs.writeFileSync(path.join(dir, "COUNTS.csv"), ["image_file,people_count_by_hand,note,conditions",
    ...FILES.map((f, i) => `${f},${HAND[i]},,${cond[i]}`), "MISSINGFILE.png,7,,indoor", "BADCOUNT.png,abc,,", ""].join("\n"));
  return dir;
}
/** the injected browser step: the page's detector counts hand count + 1 (under the cap), the dense photo is capped at 40 */
const fakeEval = async items => items.map(it => ({ file: it.file, count: Math.min(40, it.hand + 1), capped: it.hand + 1 >= 40 }));

test("C1 arguments: default folder is the intake crowd folder; --score and --json; bad input is explicit", async () => {
  const T = await load();
  const a = T.parseArgs([], { HOME: "/home/x" });
  assert.equal(a.dir, path.resolve("/home/x/LENSIQ-field/intake/crowd"));
  assert.equal(a.counts, path.join(a.dir, "COUNTS.csv"));
  assert.deepEqual([a.score, a.json], [false, false]);
  const b = T.parseArgs(["--dir", "/d", "--counts", "/c.csv", "--score", "--json"], {});
  assert.deepEqual([b.dir, b.counts, b.score, b.json], [path.resolve("/d"), path.resolve("/c.csv"), true, true]);
  assert.throws(() => T.parseArgs(["--nope"], {}), /unknown/);
  assert.throws(() => T.parseArgs(["--dir"], {}), /needs a value/);
});

test("C2 photos stay outside the repo (field-data/ only); a missing folder is explicit", async () => {
  const T = await load();
  await assert.rejects(() => T.run(T.parseArgs(["--dir", path.join(repo, "docs")], {})), /inside the repo/);
  await assert.rejects(() => T.run(T.parseArgs(["--dir", path.join(os.tmpdir(), "no-such-crowd-folder-1228")], {})), /not found/);
});

test("C3 density bands and tolerances: sparse up to 10 (+-1), medium 11-49 (+-15%), dense 50+ (out of scope, +-25%)", async () => {
  const T = await load();
  assert.deepEqual([0, 10, 11, 49, 50, 300].map(T.bandOf), ["sparse", "sparse", "medium", "medium", "dense", "dense"]);
  assert.equal(T.tolerance(0), 1); assert.equal(T.tolerance(10), 1);
  assert.ok(Math.abs(T.tolerance(20) - 3) < 1e-9); assert.ok(Math.abs(T.tolerance(40) - 6) < 1e-9);
  assert.ok(Math.abs(T.tolerance(80) - 20) < 1e-9);
  assert.equal(T.inScope("sparse"), true); assert.equal(T.inScope("medium"), true); assert.equal(T.inScope("dense"), false);
});

test("C4 counts sheet: valid rows, bad numbers counted not echoed, conditions tags, unknown tags counted", async () => {
  const T = await load();
  const p = T.readCounts("image_file,people_count_by_hand,note,conditions\na.png,5,,indoor;near\nb.png,x,,\nc.png,-2,,\nd.png,12,,BOGUS;far\n# c.png,1,,\n");
  assert.equal(p.rows.length, 2); assert.equal(p.badRows, 2);
  assert.deepEqual([...p.rows[0].tags].sort(), ["indoor", "near"]);
  assert.deepEqual([...p.rows[1].tags].sort(), ["far"]); assert.equal(p.rows[1].unknown, 1);
  assert.deepEqual(p.rows.map(r => r.band), ["sparse", "medium"]);
  assert.equal(T.readCounts("nothing here").rows.length, 0);
  assert.equal(T.readCounts("image_file,note\nx,y\n").missingColumns, true, "a sheet without people_count_by_hand is flagged");
});

test("C5 targets for 20-30 photos: bands and conditions; gaps are whole numbers", async () => {
  const T = await load();
  for (const k of ["sparse", "medium", "dense"]) assert.ok(T.TARGETS.bands[k] > 0, k);
  for (const k of ["indoor", "outdoor", "lowlight", "far", "near", "occluded"]) assert.ok(T.TARGETS.tags[k] > 0, k);
  const rows = T.readCounts("image_file,people_count_by_hand,note,conditions\na.png,5,,indoor\nb.png,25,,far\n").rows;
  const cov = T.coverage(rows);
  assert.equal(cov.photos, 2); assert.equal(cov.byBand.sparse, 1); assert.equal(cov.byBand.medium, 1); assert.equal(cov.byTag.far, 1);
  assert.ok(cov.gaps.every(g => Number.isInteger(g.have) && Number.isInteger(g.need) && g.have < g.need));
  const g = cov.gaps.find(x => x.tag === "sparse");
  assert.deepEqual([g.have, g.need], [1, T.TARGETS.bands.sparse]);
});

test("C6 score maths: MAE, MAPE, bias, share within tolerance, per band; dense reported but out of scope", async () => {
  const T = await load();
  const s = T.scoreRows([
    { hand: 4, count: 4 }, { hand: 4, count: 6 }, { hand: 20, count: 20 }, { hand: 20, count: 10 }, { hand: 80, count: 40, capped: true },
  ]);
  assert.equal(s.sparse.n, 2); assert.equal(s.sparse.within, 0.5); assert.equal(s.sparse.mae, 1); assert.equal(s.sparse.bias, 1);
  assert.equal(s.medium.n, 2); assert.equal(s.medium.within, 0.5); assert.equal(s.medium.bias, -5); assert.equal(s.medium.mape, 25);
  assert.equal(s.dense.n, 1); assert.equal(s.dense.capped, 1);
  assert.equal(s.inScope.n, 4); assert.equal(s.inScope.within, 0.5);
  assert.equal(T.scoreRows([]).inScope.n, 0);
});

test("C7 report on a synthetic folder: numbers only, no file name, no folder path, folder untouched", async () => {
  const T = await load();
  const dir = makeFolder();
  const before = fs.readdirSync(dir).sort();
  const rep = await T.run(T.parseArgs(["--dir", dir, "--score"], {}), { evaluate: fakeEval });
  assert.equal(rep.photos, 6, "5 counted + 1 uncounted decodable photos");
  assert.equal(rep.heic, 1);
  assert.equal(rep.countedRows, 5); assert.equal(rep.countedMissingFile, 1); assert.equal(rep.badRows, 1); assert.equal(rep.unlabelled, 1);
  assert.deepEqual(rep.sources, { rows: 2, withLicence: 1 });
  assert.deepEqual(rep.coverage.byBand, { sparse: 2, medium: 2, dense: 1 });
  assert.ok(rep.score && rep.score.photos === 5);
  assert.equal(rep.score.sparse.n, 2); assert.equal(rep.score.dense.capped, 1);
  const text = T.formatReport(rep), json = JSON.stringify(rep);
  for (const out of [text, json]) {
    for (const f of [...FILES, "CROWDHEIC1", "CROWDUNLAB", "MISSINGFILE", "BADCOUNT", "SOURCES", "COUNTS", "own shop"]) assert.ok(!out.includes(f), `no "${f}"`);
    assert.ok(!out.includes(dir), "the folder path is not printed");
  }
  assert.match(text, /sparse/); assert.match(text, /dense/);
  assert.deepEqual(fs.readdirSync(dir).sort(), before, "the folder is untouched");
});

test("C8 without --score no browser step runs and the report says how to get the score", async () => {
  const T = await load();
  const dir = makeFolder();
  let called = 0;
  const rep = await T.run(T.parseArgs(["--dir", dir], {}), { evaluate: async () => { called++; return []; } });
  assert.equal(called, 0); assert.equal(rep.score, null);
  assert.match(T.formatReport(rep), /--score/);
});

test("C9 the guard refuses a file name in the output; the browser step uses the page's own pipeline", async () => {
  const T = await load();
  assert.doesNotThrow(() => T.assertNoLeak("sparse 3/8", ["CROWDA1.png"]));
  assert.throws(() => T.assertNoLeak("x CROWDA1.png y", ["CROWDA1.png"]), /leak/);
  const code = src.replace(/^\s*(\/\/|\*).*$/gm, "");
  assert.match(code, /pagePipeline/, "detector options are read from the page (lensiq-zonecam.js) through crowd-eval, so they cannot drift");
  assert.match(code, /crowd\.html/);
});

test("C10 source rules: no network, no image write or copy, no face / identity / tracking, no phone-shaped digits", () => {
  const code = src.replace(/^\s*(\/\/|\*).*$/gm, "");
  assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket)\b|node:(http|https|net|dgram|tls)|child_process/.test(code.replace(/node:http"/g, "")), "no network call");
  assert.ok(!/\b(copyFile|copyFileSync|renameSync|createWriteStream|appendFileSync|cpSync|writeFileSync)\b/.test(code), "no write or copy");
  assert.ok(!/\b(face|embed|identify|newTracker|updateTracker)\b/i.test(code), "counts only: no face, embedding, identity or tracker");
  assert.ok(/assertFreeSpace\(/.test(code) && /disk-guard\.mjs/.test(code), "the disk guard runs before the browser");
  assert.ok(!/[0-9]{3}[- ]?[0-9]{3}[- ]?[0-9]{4}/.test(src), "no phone-shaped digits");
});
