"use strict";
// tests/unit/plate-pilot-1228.test.js — B2 ผ่านไว (licence-plate gate) pilot kit, lane integ-plate-pilot-1228 (owner entry 222).
// tools/plate-intake.mjs reads the owner's plate-photo folder (~/LENSIQ-field/intake/plates) and prints ONLY aggregate numbers:
// photo counts, counts per capture condition against the target for ~100 photos, image-size bands, and (with --score) the
// score of the shipped auto-read path from tools/plate-field-eval.mjs. It never prints a file name or a plate text, never
// copies or writes an image, never touches the network. Everything here runs on synthetic images made in the OS temp folder
// with the browser step injected. No phone-shaped digits, no real plate.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");

const repo = path.join(__dirname, "..", "..");
const load = () => import(path.join(repo, "tools", "plate-intake.mjs"));
const src = fs.readFileSync(path.join(repo, "tools", "plate-intake.mjs"), "utf8");

/** a valid W x H grey PNG (no image library) */
function png(W, H) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => {
    const l = Buffer.alloc(4), c = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]);
    l.writeUInt32BE(d.length); c.writeUInt32BE(crc(td));
    return Buffer.concat([l, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 0;
  const raw = Buffer.alloc((W + 1) * H, 128);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
/** header-only JPEG: SOI, APP0, SOF0 with the size, EOI (enough for a size read, not for a decoder) */
function jpegHeader(W, H) {
  const app0 = Buffer.from([0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const sof = Buffer.alloc(19); sof[0] = 0xff; sof[1] = 0xc0; sof.writeUInt16BE(17, 2); sof[4] = 8; sof.writeUInt16BE(H, 5); sof.writeUInt16BE(W, 7); sof[9] = 3;
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof, Buffer.from([0xff, 0xd9])]);
}

const HEAD = "file,category,plate,province,x0,y0,x1,y1,split,sure,notes,conditions";
const FILES = ["PHOTOA1.png", "PHOTOA2.png", "PHOTOA3.png", "PHOTOA4.png", "PHOTOA5.png", "PHOTOA6.png"];
const PLATES = ["1กข 2345", "9ขค 8765", "3งจ 4321"]; // synthetic

function makeFolder() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "plate-intake-"));
  FILES.forEach((f, i) => fs.writeFileSync(path.join(dir, f), png(64 + i, 48)));
  fs.writeFileSync(path.join(dir, "PHOTOHEIC1.heic"), Buffer.from("....ftypheic"));
  fs.writeFileSync(path.join(dir, "PHOTOUNLAB.png"), png(32, 32));
  fs.writeFileSync(path.join(dir, "SOURCES.csv"), "file_or_folder,source,licence_or_consent,note\nfolder,own phone,own photos,\nfolder2,own phone,,\n");
  fs.writeFileSync(path.join(dir, "plates-photo-labels.csv"), [HEAD,
    `${FILES[0]},white,${PLATES[0]},กรุงเทพมหานคร,,,,,all,y,,day;3m`,
    `${FILES[1]},night,${PLATES[1]},,,,,,all,y,,night;4m;rain`,
    `${FILES[2]},moto,${PLATES[2]},,,,,,all,y,,day;2m;side-angle`,
    `${FILES[3]},none,,,,,,,all,y,,day`,
    `${FILES[4]},white,${PLATES[0]},,,,,,all,y,,backlight;5m`,
    `MISSINGFILE.png,white,${PLATES[1]},,,,,,all,y,,day`, ""].join("\n"));
  return dir;
}
/** the injected browser step: every photo reads exactly, taps = none */
const fakeEval = async items => ({ results: items.map(ph => ({ file: ph.file, size: [64, 48],
  auto: { trigger: true, cands: [], tried: [{ i: 0, read: { key: ph.plates[0] ? ph.plates[0].key : "", box: { x: 0.1, y: 0.1, w: 0.5, h: 0.2 } }, guard: { ok: true, reasons: [] } }],
    picked: ph.plates[0] ? { i: 0, read: { key: ph.plates[0].key, box: { x: 0.1, y: 0.1, w: 0.5, h: 0.2 } } } : null },
  taps: ph.plates.map(() => null) })), synthetic: null });

test("P1 arguments: default folder is the intake plates folder, --score and --json switches, bad input is explicit", async () => {
  const T = await load();
  const a = T.parseArgs([], { HOME: "/home/x" });
  assert.equal(a.dir, path.resolve("/home/x/LENSIQ-field/intake/plates"));
  assert.equal(a.labels, path.join(a.dir, "plates-photo-labels.csv"));
  assert.deepEqual([a.score, a.json, a.synthetic], [false, false, 0]);
  const b = T.parseArgs(["--dir", "/d", "--labels", "/l.csv", "--score", "--json"], {});
  assert.deepEqual([b.dir, b.labels, b.score, b.json], [path.resolve("/d"), path.resolve("/l.csv"), true, true]);
  assert.throws(() => T.parseArgs(["--nope"], {}), /unknown/);
  assert.throws(() => T.parseArgs(["--dir"], {}), /needs a value/);
});

test("P2 photos stay outside the repo (field-data/ only), same rule as plate-field-eval", async () => {
  const T = await load();
  await assert.rejects(() => T.run(T.parseArgs(["--dir", path.join(repo, "docs")], {})), /inside the repo/);
  await assert.rejects(() => T.run(T.parseArgs(["--dir", path.join(os.tmpdir(), "no-such-plate-folder-1228")], {})), /not found/);
});

test("P3 image size from the header only: PNG, JPEG, WebP; junk and HEIC give null", async () => {
  const T = await load();
  assert.deepEqual(T.imageSize(png(321, 123)), { w: 321, h: 123 });
  assert.deepEqual(T.imageSize(jpegHeader(4032, 3024)), { w: 4032, h: 3024 });
  assert.equal(T.imageSize(Buffer.from("hello")), null);
  assert.equal(T.imageSize(Buffer.from("....ftypheic....")), null);
  assert.equal(T.sizeBand({ w: 640, h: 480 }), "small");
  assert.equal(T.sizeBand({ w: 1920, h: 1080 }), "hd");
  assert.equal(T.sizeBand({ w: 4032, h: 3024 }), "large");
  assert.equal(T.sizeBand(null), "unknown");
});

test("P4 capture conditions: tags come from the conditions column and the category; targets for ~100 photos; gaps are numbers", async () => {
  const T = await load();
  assert.ok(T.TARGETS && T.TARGETS.day >= 30 && T.TARGETS.night >= 20 && T.TARGETS.none >= 15 && T.TARGETS.moto >= 10);
  for (const k of ["rain", "backlight", "side-angle", "2m", "3m", "4m", "5m", "dirty", "leading-digit"]) assert.ok(T.TARGETS[k] > 0, k);
  const rows = T.readConditions([HEAD, "a.png,night,,,,,,,all,y,,rain;4m", "a.png,night,,,,,,,all,y,,side-angle", "b.png,moto,,,,,,,all,y,,", "c.png,none,,,,,,,all,y,,BOGUS;day"].join("\n"));
  const a = rows.find(r => r.file === "a.png");
  assert.deepEqual([...a.tags].sort(), ["4m", "night", "rain", "side-angle"], "tags of a photo are the union of its rows plus the category");
  assert.deepEqual([...rows.find(r => r.file === "b.png").tags].sort(), ["moto"]);
  const c = rows.find(r => r.file === "c.png");
  assert.deepEqual([...c.tags].sort(), ["day", "none"]);
  assert.deepEqual(c.unknown, ["bogus"], "unknown tags are counted, never echoed as text beyond the count in the report");
  const cov = T.coverage(rows);
  assert.equal(cov.photos, 3);
  assert.equal(cov.byTag.night, 1); assert.equal(cov.byTag.rain, 1); assert.equal(cov.unknownTags, 1);
  const g = cov.gaps.find(x => x.tag === "night");
  assert.deepEqual([g.have, g.need], [1, T.TARGETS.night]);
  assert.ok(cov.gaps.every(x => Number.isInteger(x.have) && Number.isInteger(x.need) && x.have < x.need));
});

test("P5 report on a synthetic folder: counts only, no file name, no plate text, no province, nothing written or copied", async () => {
  const T = await load();
  const dir = makeFolder();
  const before = fs.readdirSync(dir).sort();
  const a = T.parseArgs(["--dir", dir, "--score"], {});
  const rep = await T.run(a, { evaluate: fakeEval });
  assert.equal(rep.photos, 7, "6 labelled + 1 unlabelled decodable photos");
  assert.equal(rep.heic, 1);
  assert.equal(rep.labelledRows, 5, "5 labelled photos exist in the folder");
  assert.equal(rep.labelledMissingFile, 1);
  assert.equal(rep.unlabelled, 2);
  assert.deepEqual(rep.sources, { rows: 2, withLicence: 1 });
  assert.equal(rep.coverage.byTag.night, 1); assert.equal(rep.coverage.byTag.rain, 1); assert.equal(rep.coverage.byTag["side-angle"], 1);
  assert.equal(rep.coverage.byTag.none, 1);
  assert.ok(rep.score && rep.score.photos === 5);
  assert.equal(rep.score.all.exact.x, rep.score.all.exact.n, "the injected reads are exact");
  const text = T.formatReport(rep), json = JSON.stringify(rep);
  for (const out of [text, json]) {
    for (const f of [...FILES, "PHOTOHEIC1", "PHOTOUNLAB", "MISSINGFILE", "SOURCES", ...PLATES, "กรุงเทพ", "own phone"]) assert.ok(!out.includes(f), `output must not contain "${f}"`);
    assert.ok(!out.includes(dir), "the folder path is not printed either");
  }
  assert.match(text, /night/);
  assert.deepEqual(fs.readdirSync(dir).sort(), before, "the folder is untouched (no image or sheet written)");
});

test("P6 without --score no browser step runs and the report has no score block", async () => {
  const T = await load();
  const dir = makeFolder();
  let called = 0;
  const rep = await T.run(T.parseArgs(["--dir", dir], {}), { evaluate: async () => { called++; return { results: [], synthetic: null }; } });
  assert.equal(called, 0); assert.equal(rep.score, null);
  assert.match(T.formatReport(rep), /--score/, "the report says how to get the score");
});

test("P7 the guard: a leak of a file name or a plate text into the output is refused", async () => {
  const T = await load();
  assert.doesNotThrow(() => T.assertNoLeak("night 3/40", ["PHOTOA1.png"], ["1กข2345"]));
  assert.throws(() => T.assertNoLeak("x PHOTOA1.png y", ["PHOTOA1.png"], []), /leak/);
  assert.throws(() => T.assertNoLeak("x 1กข 2345 y", [], ["1กข2345"]), /leak/);
  assert.throws(() => T.assertNoLeak("x 1กข-2345 y", [], ["1กข2345"]), /leak/, "the plate is found whatever the spacing or dash");
});

test("P8 source rules: no network, no image write or copy, no spawn, no secret", () => {
  const code = src.replace(/^\s*(\/\/|\*).*$/gm, "");
  assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket)\b|node:(http|https|net|dgram|tls)|child_process/.test(code), "no network, no child process");
  assert.ok(!/\b(copyFile|copyFileSync|renameSync|createWriteStream|appendFileSync|cpSync)\b/.test(code), "no copy");
  assert.ok(!/writeFileSync\s*\(/.test(code), "this tool writes no file");
  assert.ok(/plate-field-eval\.mjs/.test(code), "scores through the shipped plate-field-eval path");
  assert.ok(!/[0-9]{3}[- ]?[0-9]{3}[- ]?[0-9]{4}/.test(src), "no phone-shaped digits");
});
