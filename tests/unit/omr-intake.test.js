// tests/unit/omr-intake.test.js — tools/omr-intake.mjs helpers (numbers-only measure of the owner's X-sheet photos): the BMP
// decoder used after macOS `sips`, the KEY.csv reader and how one key cell becomes the truth of a row. No photo involved.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const load = () => import(pathToFileURL(path.join(__dirname, "..", "..", "tools", "omr-intake.mjs")).href);

test("decodeBmp: 24-bit bottom-up rows with padding, 32-bit top-down", async () => {
  const { decodeBmp } = await load();
  const bmp = (w, h, bpp, topDown, px) => {
    const stride = Math.ceil(w * bpp / 32) * 4, off = 54, b = Buffer.alloc(off + stride * h);
    b.write("BM", 0, "ascii"); b.writeUInt32LE(b.length, 2); b.writeUInt32LE(off, 10); b.writeUInt32LE(40, 14);
    b.writeInt32LE(w, 18); b.writeInt32LE(topDown ? -h : h, 22); b.writeUInt16LE(1, 26); b.writeUInt16LE(bpp, 28);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, bl] = px(x, y), row = off + (topDown ? y : h - 1 - y) * stride, s = row + x * bpp / 8; b[s] = bl; b[s + 1] = g; b[s + 2] = r; }
    return b;
  };
  for (const [bpp, td] of [[24, false], [32, true]]) {
    const { rgba, w, h } = decodeBmp(bmp(3, 2, bpp, td, (x, y) => [x * 10, y * 20, 7]));
    assert.equal(w, 3); assert.equal(h, 2);
    assert.deepEqual(Array.from(rgba.slice(((1 * 3) + 2) * 4, ((1 * 3) + 2) * 4 + 4)), [20, 20, 7, 255]);
  }
  assert.throws(() => decodeBmp(Buffer.from("PNG.....")), /not a BMP/);
});

test("KEY.csv: quoted cells; truth of a cell per label set", async () => {
  const { parseCsv, truthOf, FORMS } = await load();
  assert.deepEqual(parseCsv('sheet_file,q1,q2\nxs-001.jpg,"ก",\n'), [["sheet_file", "q1", "q2"], ["xs-001.jpg", "ก", ""]]);
  assert.deepEqual(truthOf("ข", "th"), { m: [1], amb: false });
  assert.deepEqual(truthOf("c", "en"), { m: [2], amb: false });
  assert.deepEqual(truthOf("4", "num"), { m: [3], amb: false });
  assert.deepEqual(truthOf("", "th"), { m: [], amb: false });
  assert.deepEqual(truthOf("?", "en"), { m: null, amb: true });
  assert.deepEqual(truthOf("ค/ก", "th"), { m: [0, 2], amb: true });
  assert.equal(truthOf("Z", "en"), null);
  assert.equal(FORMS.length, 5);
});

test("measure(): a synthetic photo of printed form 1 (20 q, ก-ง, blackout, code 0101) against its KEY.csv — counts only", async () => {
  const fs = require("node:fs"), os = require("node:os");
  const { measure } = await load();
  // the locked omr-x generator, loaded unchanged from a temp copy with its drawing functions exported
  const R = path.join(__dirname, "..", ".."), dir = fs.mkdtempSync(path.join(os.tmpdir(), "omr-intake-test-"));
  try {
    const src = fs.readFileSync(path.join(R, "tools", "omr-x-eval-gen.mjs"), "utf8")
      .replace('require("../lensiq-omr.js")', `require(${JSON.stringify(path.join(R, "lensiq-omr.js"))})`)
      .replace(/\nif \(process\.argv\[1\][\s\S]*$/, "\n") + "\nexport { Paper, drawPrinted, clearMark, photograph };\n";
    const gp = path.join(dir, "gen-parts.mjs"); fs.writeFileSync(gp, src);
    const G = await import(pathToFileURL(gp).href); fs.unlinkSync(gp);
    const O = require(path.join(R, "lensiq-omr.js"));
    const rng = G.mulberry32(4242), L = O.layout({ kind: "box", n: 20, choices: 4, idDigits: 5, labels: "th", examCode: 101 });
    const P = new G.Paper(rng); G.drawPrinted(P, L, rng);
    const key = L.q.map((row, q) => { if (q === 6) return ""; const a = (q * 3 + 1) % 4; G.clearMark(P, row[a], "x", rng, L.ring.q); return "กขคง"[a]; });
    key[2] = "?"; // marked like the others, but declared ambiguous: must come back flagged -> here it is not, so 1 silent
    const ph = G.photograph(P, "phone", "even", rng);
    fs.writeFileSync(path.join(dir, "xs-001.png"), G.encodePngRgb(ph.rgb, ph.w, ph.h));
    fs.writeFileSync(path.join(dir, "KEY.csv"), "sheet_file," + key.map((_, i) => "q" + (i + 1)).join(",") + ",ink\nxs-001.png," + key.join(",") + ",pen\n");
    const r = measure(dir);
    assert.equal(r.photos, 1); assert.equal(r.keyed, 1); assert.equal(r.all.refused, 0);
    assert.equal(r.all.rows, 20);
    assert.equal(r.all.empty, 1); assert.equal(r.all.emptyFl, 1, "the empty row is flagged (today's reader)");
    assert.equal(r.all.amb, 1); assert.equal(r.all.silent, 1, "a declared-ambiguous row read clean counts as silent");
    assert.equal(r.all.clearFl - r.all.emptyFl, 0, "no extra flag on the non-empty clear rows");
    assert.ok(r.by.pen && r.by.pen.rows === 20, "per ink");
    fs.writeFileSync(path.join(dir, "xs-002.png"), Buffer.from("not an image"));
    fs.appendFileSync(path.join(dir, "KEY.csv"), "xs-002.png," + key.join(",") + ",pen\n");
    assert.throws(() => measure(dir), "a photo that cannot be read is an error, not a number (exit 3)");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
