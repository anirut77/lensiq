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
