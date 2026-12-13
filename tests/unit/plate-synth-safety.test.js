// tests/unit/plate-synth-safety.test.js — tool-safety fixes for tools/plate-synth.mjs after the Fable review of
// plate-synth-1213 (2026-12-13): PS-A the output / scene folder checks compare REAL paths (a symlink into the repo,
// ~/LENSIQ-field/intake, plates or plates-train is refused); PS-B the tool only clears an output folder that is empty,
// absent, or an earlier synthetic output (SYNTHETIC-README.txt); any other folder is refused and nothing is deleted.
// New file locked in evals-locks/plate-synth-1213.sha256 (relock1/) BEFORE the fix; tests/unit/plate-synth.test.js is unchanged.
// Every test works in its own scratch folder under the OS temp dir and deletes it.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");

const repo = path.join(__dirname, "..", "..");
const synth = () => import(path.join(repo, "tools", "plate-synth.mjs"));

/** scratch folder deleted after the test @param {any} t */
function scratch(t) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "lq-plate-synth-safety-"));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
}
/** a valid W x H grey PNG (no image library) */
function png(W, H) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => {
    const l = Buffer.alloc(4), c = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 0;
  const raw = Buffer.alloc((W + 1) * H, 128); for (let y = 0; y < H; y++) raw[y * (W + 1)] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const stubRender = calls => async (specFile, dir) => {
  calls.n++;
  const list = JSON.parse(fs.readFileSync(specFile, "utf8"));
  fs.mkdirSync(path.join(dir, "photos"), { recursive: true });
  for (const s of list) fs.writeFileSync(path.join(dir, "photos", s.file), png(s.frame[0], s.frame[1]));
};
const quiet = { log: () => {}, err: () => {} };

test("PS-A1 checkOut: a symlink into the repo is refused (nearest existing parent resolved with realpath)", async t => {
  const S = await synth(), d = scratch(t), home = path.join(d, "home");
  fs.mkdirSync(home);
  fs.symlinkSync(repo, path.join(d, "repo-link"));
  assert.throws(() => S.checkOut(path.join(d, "repo-link", "zz-synth"), { repo, home }), /repo/);
  assert.throws(() => S.checkOut(path.join(d, "repo-link", "zz-synth", "deeper"), { repo, home }), /repo/);
  assert.throws(() => S.checkOut(path.join(d, "repo-link"), { repo, home }), /repo/);
  assert.ok(!fs.existsSync(path.join(repo, "zz-synth")));
});

test("PS-A2 checkOut / findScenes: symlinks into intake, plates or plates-train are refused", async t => {
  const S = await synth(), d = scratch(t), home = path.join(d, "home");
  for (const sub of ["intake", "plates", "plates-train"]) {
    fs.mkdirSync(path.join(home, "LENSIQ-field", sub), { recursive: true });
    fs.symlinkSync(path.join(home, "LENSIQ-field", sub), path.join(d, `link-${sub}`));
    assert.throws(() => S.checkOut(path.join(d, `link-${sub}`, "synth"), { repo, home }), sub === "intake" ? /intake/ : /real|owner/, sub);
    assert.throws(() => S.checkOut(path.join(d, `link-${sub}`), { repo, home }), sub === "intake" ? /intake/ : /real|owner/, sub);
  }
  assert.throws(() => S.findScenes(path.join(d, "link-intake"), { home }), /intake/);
  assert.throws(() => S.findScenes(path.join(d, "link-intake", "sub"), { home }), /intake/);
  // a plain scratch folder is still fine
  assert.equal(S.checkOut(path.join(d, "out", "synth"), { repo, home }), true);
  assert.deepEqual(S.findScenes(path.join(d, "no-scenes"), { home }), []);
});

test("PS-A3 main: --out through a symlink into the repo exits 2 and writes nothing there", async t => {
  const S = await synth(), d = scratch(t), home = path.join(d, "home"), calls = { n: 0 };
  fs.mkdirSync(home);
  fs.symlinkSync(repo, path.join(d, "repo-link"));
  const code = await S.main(["--count", "2", "--out", path.join(d, "repo-link", "zz-synth"), "--scenes", path.join(d, "none")], { render: stubRender(calls), ...quiet, home, repo });
  assert.equal(code, 2);
  assert.equal(calls.n, 0);
  assert.ok(!fs.existsSync(path.join(repo, "zz-synth")));
});

test("PS-B1 main: a non-empty folder that is not a synthetic output is refused and nothing is deleted", async t => {
  const S = await synth(), d = scratch(t), home = path.join(d, "home"), calls = { n: 0 };
  fs.mkdirSync(home);
  const root = path.join(d, "real-root");
  for (const sub of ["photos", "blurred", "gt", "dataset"]) {
    fs.mkdirSync(path.join(root, sub), { recursive: true });
    fs.writeFileSync(path.join(root, sub, "keep.jpg"), "x");
  }
  fs.writeFileSync(path.join(root, "CONSENT.md"), "real set");
  const errs = [];
  const code = await S.main(["--count", "2", "--out", root, "--scenes", path.join(d, "none")], { render: stubRender(calls), log: () => {}, err: m => errs.push(m), home, repo });
  assert.equal(code, 2);
  assert.match(errs.join("\n"), /SYNTHETIC-README\.txt|not empty|synthetic/i);
  assert.equal(calls.n, 0);
  for (const sub of ["photos", "blurred", "gt", "dataset"]) assert.ok(fs.existsSync(path.join(root, sub, "keep.jpg")), `${sub}/keep.jpg kept`);
  assert.ok(!fs.existsSync(path.join(root, "specs.json")), "nothing written");
  // a single stray file is enough to refuse
  const one = path.join(d, "one");
  fs.mkdirSync(one); fs.writeFileSync(path.join(one, "notes.txt"), "x");
  assert.equal(await S.main(["--count", "2", "--out", one, "--scenes", path.join(d, "none")], { render: stubRender(calls), ...quiet, home, repo }), 2);
  assert.deepEqual(fs.readdirSync(one), ["notes.txt"]);
  // a file instead of a folder is refused too
  const file = path.join(d, "afile");
  fs.writeFileSync(file, "x");
  assert.equal(await S.main(["--count", "2", "--out", file, "--scenes", path.join(d, "none")], { render: stubRender(calls), ...quiet, home, repo }), 2);
  assert.equal(fs.readFileSync(file, "utf8"), "x");
});

test("PS-B2 main: absent, empty, or an earlier synthetic output is accepted; a re-run clears the old images", async t => {
  const S = await synth(), d = scratch(t), home = path.join(d, "home"), calls = { n: 0 };
  fs.mkdirSync(home);
  const absent = path.join(d, "new", "synth");
  assert.equal(await S.main(["--count", "3", "--seed", "1", "--out", absent, "--scenes", path.join(d, "none")], { render: stubRender(calls), ...quiet, home, repo }), 0);
  assert.ok(fs.existsSync(path.join(absent, "SYNTHETIC-README.txt")));
  const empty = path.join(d, "empty");
  fs.mkdirSync(empty);
  assert.equal(await S.main(["--count", "2", "--out", empty, "--scenes", path.join(d, "none")], { render: stubRender(calls), ...quiet, home, repo }), 0);
  // re-run on the synthetic output with another seed: old images are gone, new ones present
  const before = fs.readdirSync(path.join(absent, "photos"));
  assert.equal(await S.main(["--count", "2", "--seed", "2", "--out", absent, "--scenes", path.join(d, "none")], { render: stubRender(calls), ...quiet, home, repo }), 0);
  const after = fs.readdirSync(path.join(absent, "photos"));
  assert.equal(after.length, 2);
  assert.ok(before.every(f => !after.includes(f)), "stale images removed");
  assert.equal(calls.n, 3);
});
