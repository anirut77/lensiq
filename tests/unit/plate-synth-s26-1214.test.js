// tests/unit/plate-synth-s26-1214.test.js — builder S26 (owner inbox entry 132 item 6, 2026-12-14; parked item 74):
// the LOCAL synthetic Thai plate GENERATOR (training-only data, owner decision 121; tools/plate-synth.mjs +
// tools/plate_synth_render.py) renders with TH Sarabun New (SIPA licence, training-only use, never redistributed: the font
// file is NEVER in the repo, it is found by a configurable path) and can generate the plate types parked item 74 lists as
// missing. Their colours / layouts are NOT confirmed by the owner yet ("when sure of colours"): they are never part of the
// default set and need an explicit opt-in, and every image / label says UNCONFIRMED.
// Locked BEFORE the code (evals-locks/plate-s26-1214.sha256). The earlier locked tests (plate-synth.test.js,
// plate-synth-safety.test.js, test_plate_synth_render.py) stay as they are and must keep passing.
// The tests never need the real font: a stand-in font fixture is a copy of the repo's OFL Prompt subset in a temp folder.
// Synthetic plates are for training / robustness ONLY: accuracy is measured only on the owner's real photos.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const repo = path.join(__dirname, "..", "..");
const synth = () => import(path.join(repo, "tools", "plate-synth.mjs"));
const fieldEval = () => import(path.join(repo, "tools", "plate-field-eval.mjs"));
const LQ = require(path.join(repo, "lensiq-plate.js"));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "lq-plate-s26-"));
const sha = x => crypto.createHash("sha256").update(typeof x === "string" ? x : JSON.stringify(x)).digest("hex");
const STANDIN_SRC = path.join(repo, "vendor", "fonts", "prompt", "prompt-600-thai.woff2");
/** a stand-in font file named like TH Sarabun New (bytes: the repo's OFL Prompt subset), in a temp folder */
function standIn(dir, name = "THSarabunNew Bold.ttf") {
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, name);
  fs.copyFileSync(STANDIN_SRC, f);
  return f;
}
/** every file below dir (relative paths) */
function tree(dir) {
  const out = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else out.push(path.relative(dir, p)); } };
  if (fs.existsSync(dir)) walk(dir);
  return out.sort();
}
/** a tiny valid PNG (1 x 1 grey) for the stub renderer */
const PNG1 = Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010800000000376ef9240000000a49444154789c6368000000820081dd4a2b1d0000000049454e44ae426082", "hex");
const stubRender = calls => async (specFile, dir, opts) => {
  calls.push({ specFile, dir, opts });
  const list = JSON.parse(fs.readFileSync(specFile, "utf8"));
  fs.mkdirSync(path.join(dir, "photos"), { recursive: true });
  for (const s of list) fs.writeFileSync(path.join(dir, "photos", s.file), PNG1);
};

// the plate types parked item 74 lists as "not built yet" that have a known text layout
const EXTRA = {
  red_dealer: { bg: "red", fg: "black", category: "red", layout: "car" },
  green_white: { bg: "green", fg: "white", category: "green", layout: "car" },
  white_red: { bg: "white", fg: "red", category: "red", layout: "car" },
  small_hire: { bg: "yellow", fg: "blue", category: "yellow", layout: "car" },
  tuktuk: { bg: "yellow", fg: "green", category: "yellow", layout: "car" },
  numeric: { bg: "white", fg: "black", category: "white", layout: "numeric" },
  auction: { bg: "white", fg: "black", category: "white", layout: "car" },
  betong: { bg: "white", fg: "black", category: "white", layout: "car" }
};
const CATS = ["white", "yellow", "green", "red", "blue", "moto", "night", "none", "other"];

test("S1 API: TH Sarabun New is the plate font (SIPA, training-only, never in the repo); Prompt stays the in-repo fallback", async () => {
  const S = await synth();
  for (const k of ["findPlateFont", "renderArgs", "makeSpecs", "main"]) assert.equal(typeof S[k], "function", k);
  assert.equal(S.PLATE_FONT.name, "TH Sarabun New");
  assert.match(S.PLATE_FONT.licence, /SIPA/);
  assert.match(S.PLATE_FONT.licence, /training/i);
  assert.ok(Array.isArray(S.PLATE_FONT.files) && S.PLATE_FONT.files.length >= 2, "candidate file names");
  assert.ok(S.PLATE_FONT.files.every(f => /sarabun ?new/i.test(f.replace(/\s+/g, " ")) && /\.(ttf|otf)$/i.test(f)), S.PLATE_FONT.files.join(", "));
  assert.match(S.PLATE_FONT.files[0], /bold/i, "bold weight preferred (plate strokes are heavy)");
  assert.equal(S.PLATE_FONT.env, "LQ_PLATE_FONT");
  assert.equal(S.FONT.name, "Prompt", "the in-repo OFL font remains, only as an explicit fallback");
});

test("S2 font path configuration: --font / env / search folders, preference order, clear errors, never a font inside the repo", async () => {
  const S = await synth();
  const d = tmp(), a = standIn(path.join(d, "a"), "my-plate-font.ttf");
  // explicit path wins over env and folders
  const dirFont = standIn(path.join(d, "fonts"));
  standIn(path.join(d, "fonts"), "THSarabunNew.ttf");
  let r = S.findPlateFont({ font: a, env: { LQ_PLATE_FONT: dirFont }, dirs: [path.join(d, "fonts")], repo });
  assert.equal(r.file, fs.realpathSync(a)); assert.equal(r.source, "--font"); assert.equal(r.name, "TH Sarabun New"); assert.equal(r.fallback, false);
  r = S.findPlateFont({ env: { LQ_PLATE_FONT: a }, dirs: [path.join(d, "fonts")], repo });
  assert.equal(r.file, fs.realpathSync(a)); assert.equal(r.source, "LQ_PLATE_FONT");
  r = S.findPlateFont({ env: {}, dirs: [path.join(d, "empty"), path.join(d, "fonts")], repo });
  assert.equal(path.basename(r.file), "THSarabunNew Bold.ttf", "bold preferred over regular"); assert.equal(r.source, "search");
  fs.rmSync(path.join(d, "fonts", "THSarabunNew Bold.ttf"));
  r = S.findPlateFont({ env: {}, dirs: [path.join(d, "fonts")], repo });
  assert.equal(path.basename(r.file), "THSarabunNew.ttf", "regular when there is no bold");
  // not found: a clear error that says what to do, and that nothing is downloaded
  assert.throws(() => S.findPlateFont({ env: {}, dirs: [path.join(d, "none")], repo }), e => {
    assert.match(e.message, /TH Sarabun New/); assert.match(e.message, /--font/); assert.match(e.message, /LQ_PLATE_FONT/);
    assert.match(e.message, /not download/i); return true;
  });
  // an explicit path that does not exist / is not a font: refused, never silently replaced by a search or the fallback
  assert.throws(() => S.findPlateFont({ font: path.join(d, "missing.ttf"), env: {}, dirs: [path.join(d, "fonts")], repo }), /missing\.ttf/);
  assert.throws(() => S.findPlateFont({ env: { LQ_PLATE_FONT: path.join(d, "gone.ttf") }, dirs: [path.join(d, "fonts")], repo }), /gone\.ttf/);
  const txt = path.join(d, "not-a-font.ttf"); fs.writeFileSync(txt, "hello, this is text");
  assert.throws(() => S.findPlateFont({ font: txt, env: {}, dirs: [], repo }), /not a font/i);
  // a font file inside the repo is refused (SIPA licence: not redistributed; never committed), symlinks judged by real path
  assert.throws(() => S.findPlateFont({ font: path.join(repo, "vendor", "fonts", "prompt", "prompt-600-thai.woff2"), env: {}, dirs: [], repo }), /repo/);
  const link = path.join(d, "link-into-repo.ttf"); fs.symlinkSync(STANDIN_SRC, link);
  assert.throws(() => S.findPlateFont({ font: link, env: {}, dirs: [], repo }), /repo/);
  // the explicit fallback: the repo's OFL Prompt, marked as a fallback
  r = S.findPlateFont({ fallback: "prompt", env: {}, dirs: [path.join(d, "none")], repo });
  assert.equal(r.fallback, true); assert.equal(r.name, "Prompt");
  assert.throws(() => S.findPlateFont({ fallback: "comic", env: {}, dirs: [], repo }), /fallback/);
  // the default search folders are the usual per-user / system font folders, none inside the repo
  const dd = S.PLATE_FONT.defaultDirs(os.homedir());
  assert.ok(dd.includes(path.join(os.homedir(), "Library", "Fonts")), dd.join(", "));
  assert.ok(dd.every(x => path.isAbsolute(x) && path.relative(repo, x).startsWith("..")), "no search folder in the repo");
  fs.rmSync(d, { recursive: true, force: true });
});

test("S3 generator: renders with TH Sarabun New by default, clear error (exit 2, nothing written) when the font is missing", async () => {
  const S = await synth();
  const home = tmp(), fonts = path.join(home, "fonts-x");
  // no font anywhere, real renderer (no hook) -> exit 2 before anything is written
  let errs = [];
  let code = await S.main(["--count", "3", "--out", path.join(home, "out1"), "--scenes", path.join(home, "none")],
    { log: () => {}, err: m => errs.push(m), home, repo, env: {}, fontDirs: [path.join(home, "no-fonts")] });
  assert.equal(code, 2);
  assert.match(errs.join("\n"), /TH Sarabun New/); assert.match(errs.join("\n"), /--font/);
  assert.ok(!fs.existsSync(path.join(home, "out1")), "nothing written when the font is missing");
  // an explicit --font that is missing is always an error, also with an injected renderer
  errs = [];
  code = await S.main(["--count", "3", "--out", path.join(home, "out2"), "--font", path.join(home, "nope.ttf")],
    { render: stubRender([]), log: () => {}, err: m => errs.push(m), home, repo, env: {}, fontDirs: [] });
  assert.equal(code, 2); assert.match(errs.join("\n"), /nope\.ttf/);
  assert.ok(!fs.existsSync(path.join(home, "out2")));
  // found in a search folder -> the renderer gets the font, gt says TH Sarabun New
  const f = standIn(fonts), calls = [];
  code = await S.main(["--count", "4", "--seed", "9", "--out", path.join(home, "out3"), "--scenes", path.join(home, "none")],
    { render: stubRender(calls), log: () => {}, err: m => errs.push(m), home, repo, env: {}, fontDirs: [fonts] });
  assert.equal(code, 0, errs.join("\n"));
  assert.equal(calls.length, 1); assert.equal(calls[0].opts.font.file, fs.realpathSync(f)); assert.equal(calls[0].opts.font.fallback, false);
  for (const g of fs.readdirSync(path.join(home, "out3", "gt"))) {
    const j = JSON.parse(fs.readFileSync(path.join(home, "out3", "gt", g), "utf8"));
    assert.match(j.font, /TH Sarabun New/); assert.match(j.font, /SIPA/); assert.doesNotMatch(j.font, /Prompt/);
    assert.equal(j.fontFile, path.basename(f), "only the file name, never the full path");
  }
  assert.match(fs.readFileSync(path.join(home, "out3", "SYNTHETIC-README.txt"), "utf8"), /TH Sarabun New/);
  // env path
  const calls2 = [];
  code = await S.main(["--count", "2", "--out", path.join(home, "out4"), "--scenes", path.join(home, "none")],
    { render: stubRender(calls2), log: () => {}, err: () => {}, home, repo, env: { LQ_PLATE_FONT: f }, fontDirs: [] });
  assert.equal(code, 0); assert.equal(calls2[0].opts.font.source, "LQ_PLATE_FONT");
  // explicit fallback: Prompt, and the ground truth says so
  const calls3 = [];
  code = await S.main(["--count", "2", "--out", path.join(home, "out5"), "--font-fallback", "prompt", "--scenes", path.join(home, "none")],
    { render: stubRender(calls3), log: () => {}, err: () => {}, home, repo, env: {}, fontDirs: [] });
  assert.equal(code, 0); assert.equal(calls3[0].opts.font.fallback, true);
  const g5 = fs.readdirSync(path.join(home, "out5", "gt"))[0];
  assert.match(JSON.parse(fs.readFileSync(path.join(home, "out5", "gt", g5), "utf8")).font, /Prompt/);
  // the Python renderer is called with the font path
  const args = S.renderArgs("/x/specs.json", "/x", { repo, font: { file: f, fallback: false } });
  assert.ok(args.includes("--font") && args[args.indexOf("--font") + 1] === f, args.join(" "));
  const fb = S.renderArgs("/x/specs.json", "/x", { repo, font: { file: "", fallback: true, name: "Prompt" } });
  assert.ok(fb.includes("--font-fallback") && !fb.includes("--font"), fb.join(" "));
  fs.rmSync(home, { recursive: true, force: true });
});

test("S4 missing plate types (parked 74): colours, layout, character set; unconfirmed -> never default, explicit opt-in only", async () => {
  const S = await synth(), F = await fieldEval();
  assert.deepEqual(Object.keys(S.EXTRA_STYLES).sort(), Object.keys(EXTRA).sort());
  for (const id of Object.keys(EXTRA)) assert.ok(!(id in S.STYLES), `${id} is not a default style`);
  const provs = new Map(LQ.PROVINCES.map(p => [p.id, p]));
  for (const [id, w] of Object.entries(EXTRA)) {
    const st = S.EXTRA_STYLES[id];
    assert.equal(st.kind, "car", id); assert.equal(st.bgName, w.bg, id); assert.equal(st.fgName, w.fg, id); assert.equal(st.category, w.category, id);
    assert.equal(st.layout, w.layout, id); assert.equal(st.confirmed, false, `${id}: not confirmed by the owner yet`);
    assert.ok(CATS.includes(st.category)); assert.match(st.bg, /^#[0-9a-f]{6}$/); assert.match(st.fg, /^#[0-9a-f]{6}$/);
    assert.match(st.rule, /[ก-๙]/, `${id}: Thai rule text`); assert.match(st.source, /74/, `${id}: source = parked 74`);
    // never generated without the opt-in
    assert.throws(() => S.makeSpecs({ seed: 1, count: 3, styles: [id] }), /unconfirmed/i, id);
    const specs = S.makeSpecs({ seed: 26, count: 60, styles: [id], allowUnconfirmed: true });
    assert.equal(specs.length, 60);
    for (const s of specs) {
      assert.equal(s.style, id); assert.equal(s.kind, "car"); assert.equal(s.bg, st.bg); assert.equal(s.fg, st.fg);
      assert.equal(s.colourConfirmed, false); assert.equal(s.synthetic, true);
      assert.equal(s.category, s.aug.night ? "night" : st.category);
      const r = LQ.parse(s.plate);
      assert.ok(r.ok && !r.legacy, `${id}: ${s.plate} parses`); assert.equal(r.key, s.key);
      assert.equal(s.line1, s.plate); assert.equal(s.line3, "");
      assert.ok(provs.has(s.province)); assert.equal(s.line2, provs.get(s.province).th);
      assert.deepEqual(s.plateSize, [340, 150]);
      if (w.layout === "numeric") {
        assert.ok(r.numeric, `${s.plate} is a numbers-only plate`);
        assert.match(s.plate, /^[1-9][0-9]-[0-9]{4}$/); assert.notEqual(s.plate.slice(3), "0000");
      } else {
        assert.ok(!r.numeric); assert.match(s.plate, /^[1-9]?[ก-ฮ]{2} [1-9][0-9]{0,3}$/);
        for (const c of r.letters) assert.ok("ฃฅ".indexOf(c) < 0);
      }
      if (id === "betong") { assert.equal(s.province, "betong"); assert.equal(s.line2, "เบตง"); }
      else assert.notEqual(s.province, "betong", "Betong only on its own plate type");
      if (id === "auction") {
        assert.ok(s.graphic && Array.isArray(s.graphic.stops) && s.graphic.stops.length >= 2, "auction plates carry a graphic background");
        for (const c of s.graphic.stops) assert.match(c, /^#[0-9a-f]{6}$/);
      } else assert.equal(s.graphic, undefined);
      const g = S.groundTruth(s);
      assert.equal(g.colourConfirmed, false); assert.equal(g.style, id); assert.equal(g.plate, s.plate);
    }
    if (w.layout === "numeric") assert.ok(new Set(specs.map(s => s.plate.slice(0, 2))).size > 5, "several numeric groups");
    const lab = F.parseLabels(S.labelsCsv(specs));
    assert.deepEqual(lab.errors, [], id);
    assert.ok(S.labelsCsv(specs).split("\n").slice(1).filter(Boolean).every(l => /UNCONFIRMED/.test(l) && /SYNTHETIC/.test(l)), `${id}: rows say UNCONFIRMED`);
  }
  // all types in one set, mixed with the default ones
  const mix = S.makeSpecs({ seed: 74, count: 400, styles: [...Object.keys(S.STYLES), ...Object.keys(EXTRA)], allowUnconfirmed: true });
  assert.deepEqual([...new Set(mix.map(s => s.style))].sort(), [...Object.keys(S.STYLES), ...Object.keys(EXTRA)].sort(), "every type appears in 400");
  for (const s of mix) if (s.style in S.STYLES) assert.equal(s.colourConfirmed, undefined, "default styles unchanged");
  assert.throws(() => S.makeSpecs({ seed: 1, count: 1, styles: ["diplomatic"], allowUnconfirmed: true }), /style/, "no guessed diplomatic / government layout");
});

test("S5 character-set options (letters the DLT skips, taxi letter series): configurable, default unchanged", async () => {
  const S = await synth();
  const skip = ["ฬ", "ฮ", "ฆ", "ฌ"];
  const a = S.makeSpecs({ seed: 3, count: 300, skipLetters: skip, styles: ["private_car", "moto", "red_dealer"], allowUnconfirmed: true });
  for (const s of a) for (const c of s.key) assert.ok(!skip.includes(c), `${s.plate}: skipped letter ${c}`);
  const series = ["ทก", "ทข", "มค"];
  const t = S.makeSpecs({ seed: 3, count: 80, styles: ["taxi"], taxiSeries: series });
  for (const s of t) assert.ok(series.includes(LQ.parse(s.plate).letters), `${s.plate}: taxi letters from the series`);
  assert.throws(() => S.makeSpecs({ seed: 3, count: 2, styles: ["taxi"], taxiSeries: ["ทA"] }), /series/);
  assert.throws(() => S.makeSpecs({ seed: 3, count: 2, skipLetters: ["x"] }), /letter/);
  // defaults: no option = exactly the earlier stream
  assert.equal(JSON.stringify(S.makeSpecs({ seed: 3, count: 50 })), JSON.stringify(S.makeSpecs({ seed: 3, count: 50, skipLetters: [], taxiSeries: [] })));
});

test("S6 deterministic seeds: the earlier default stream is byte-identical; the new types are seeded too", async () => {
  const S = await synth();
  // hashes of the plate-synth-v1 default output on origin/main eb85f8e6 (before S26): the existing synthetic set is reproducible
  assert.equal(sha(S.makeSpecs({ seed: 1213, count: 60 })), "44d7816e852f19ca5f842c3b94ab9e2982a2f6b756dd448d81c0e0a061d59dfc");
  assert.equal(sha(S.makeSpecs({ seed: 20261213, count: 200 })), "6c24b7bef2771445e50bc0af55cdb3649bd0ad2f75ed26cd17d1a9b87ae2463c");
  // relock1: sha256 of the raw CSV text (the lock had sha256 of its JSON-quoted form, a slip in deriving the constant)
  assert.equal(sha(S.labelsCsv(S.makeSpecs({ seed: 5, count: 30 }))), "b20c9597b3788ea4eaf4008ce138d25bf2755066ab5499de369ee2491b752aa5");
  const o = { count: 40, styles: Object.keys(EXTRA), allowUnconfirmed: true };
  const x = S.makeSpecs({ seed: 1214, ...o }), y = S.makeSpecs({ seed: 1214, ...o }), z = S.makeSpecs({ seed: 1215, ...o });
  assert.equal(JSON.stringify(x), JSON.stringify(y)); assert.notEqual(JSON.stringify(x), JSON.stringify(z));
  assert.equal(new Set(x.map(s => s.file)).size, 40);
  // the font name is recorded per spec when given, and does not change the random stream
  const f = S.makeSpecs({ seed: 1213, count: 20, font: "TH Sarabun New" });
  assert.ok(f.every(s => s.font === "TH Sarabun New"));
  assert.deepEqual(f.map(s => s.plate), S.makeSpecs({ seed: 1213, count: 20 }).map(s => s.plate));
});

test("S7 CLI: --styles with new types needs --allow-unconfirmed; labels next to the images; nothing written outside the output folder", async () => {
  const S = await synth();
  const home = tmp(), fonts = path.join(home, "fonts"), f = standIn(fonts), out = path.join(home, "Desktop", "LENSIQ-review", "plates", "synth-s26");
  const io = calls => ({ render: stubRender(calls), log: () => {}, err: m => errs.push(m), home, repo, env: {}, fontDirs: [fonts] });
  let errs = [];
  let code = await S.main(["--count", "5", "--out", out, "--styles", "red_dealer,auction"], io([]));
  assert.equal(code, 2); assert.match(errs.join("\n"), /unconfirmed/i); assert.match(errs.join("\n"), /--allow-unconfirmed/);
  assert.ok(!fs.existsSync(out), "nothing written");
  errs = [];
  const before = tree(home), fontBytes = sha(fs.readFileSync(f).toString("hex")), calls = [];
  code = await S.main(["--count", "16", "--seed", "26", "--out", out, "--scenes", path.join(home, "none"), "--styles", Object.keys(EXTRA).join(","),
    "--allow-unconfirmed", "--skip-letters", "ฬฮ", "--taxi-series", "ทก,ทข"], io(calls));
  assert.equal(code, 0, errs.join("\n"));
  const after = tree(home);
  const outRel = path.relative(home, out);
  for (const p of after) if (!before.includes(p)) assert.ok(p.startsWith(outRel + path.sep), `written outside the output folder: ${p}`);
  assert.deepEqual(before.filter(p => !after.includes(p)), [], "nothing outside removed");
  assert.equal(sha(fs.readFileSync(f).toString("hex")), fontBytes, "the font file is only read");
  // labels next to the images: one gt json per photo (same base name) + one CSV row per photo
  const photos = fs.readdirSync(path.join(out, "photos")).sort();
  assert.equal(photos.length, 16);
  assert.deepEqual(fs.readdirSync(path.join(out, "gt")).sort(), photos.map(p => p.replace(/\.png$/, ".json")));
  const csv = fs.readFileSync(path.join(out, "labels", "plates-photo-labels.csv"), "utf8").split("\n").slice(1).filter(Boolean);
  assert.equal(csv.length, 16);
  for (const p of photos) {
    const g = JSON.parse(fs.readFileSync(path.join(out, "gt", p.replace(/\.png$/, ".json")), "utf8"));
    assert.equal(g.file, p); assert.equal(g.colourConfirmed, false); assert.ok(g.style in EXTRA);
    assert.ok(![...g.key].some(c => "ฬฮ".includes(c)));
    assert.ok(csv.some(l => l.startsWith(p + ",")));
  }
  assert.ok(!fs.existsSync(path.join(out, "dataset", "test2017")) || fs.readdirSync(path.join(out, "dataset", "test2017")).filter(x => x.endsWith(".png")).length === 0, "never test");
  // an output folder inside the repo is still refused, also with the new options
  const bad = await S.main(["--out", path.join(repo, "field-data", "synth-s26"), "--allow-unconfirmed", "--styles", "numeric"], io([]));
  assert.equal(bad, 2); assert.ok(!fs.existsSync(path.join(repo, "field-data", "synth-s26")));
  fs.rmSync(home, { recursive: true, force: true });
});

test("S8 no network code, no download, no font binary of TH Sarabun in the repo", async () => {
  for (const f of ["tools/plate-synth.mjs", "tools/plate_synth_render.py"]) {
    const src = fs.readFileSync(path.join(repo, f), "utf8");
    assert.doesNotMatch(src, /https?:\/\/|\bftp:\/\//, `${f}: no URL`);
    assert.doesNotMatch(src, /\bfetch\(|node:https?\b|node:net\b|node:dgram\b|node:tls\b|\burllib\b|\brequests\b|\bsocket\b|\bhttp\.client\b|XMLHttpRequest|WebSocket|\bcurl\b|\bwget\b/, `${f}: no network API`);
    assert.match(src, /TH Sarabun New/, `${f}: names the plate font`);
    assert.match(src, /SIPA/, `${f}: names the font licence`);
  }
  const tracked = execFileSync("git", ["ls-files"], { cwd: repo, encoding: "utf8" }).split("\n");
  const fontsInRepo = tracked.filter(p => /sarabun/i.test(p) && /\.(ttf|otf|ttc|woff2?)$/i.test(p));
  assert.deepEqual(fontsInRepo, [], "TH Sarabun New is never committed (SIPA licence, training-only use)");
  const gi = fs.readFileSync(path.join(repo, ".gitignore"), "utf8");
  assert.match(gi, /sarabun/i, ".gitignore keeps a TH Sarabun file out of the repo");
});
