"use strict";
// tests/unit/sec-s20-client.test.js — S20 security triage (owner inbox 130/137/140; Codex security/client.md, advisory),
// browser part. Locked in evals-locks/sec-s20-1214.sha256 BEFORE the code. Synthetic data only; no network.
//   SC1 facevault: LQVault.migrateLegacyAll() moves EVERY known legacy plaintext face record (attendance + shop members)
//       into the encrypted vault in one pass, not only when that page happens to be opened; it reports what it could not
//       migrate (no secure context / key lost) instead of failing silently, and never writes a new plaintext copy
//   SC2 facevault runs that pass by itself on every page that loads it (LQVault.legacyMigration), and pages load the new
//       bytes (one ?v, bumped)
//   SC3 checkout: the product thumbnail kept in IndexedDB is a small icon (THUMB_PX), not the 224 px camera crop
//   SC4 checkout: one "delete all checkout data on this device" action: every co-* localStorage key and the co-checkout
//       IndexedDB (products, samples, thumbnails), nothing else; the button is on the page in TH/EN/ZH (EN/ZH no Thai)
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const read = f => readFileSync(join(ROOT, f), "utf8");
const THAI = /[฀-๿]/;

const V = require("../../lensiq-facevault.js");
const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, _m: m }; };
const keyStore = () => { const m = new Map(); return { get: async id => m.get(id) || null, add: async (id, v) => { if (m.has(id)) throw new Error("ConstraintError"); m.set(id, v); }, del: async id => { m.delete(id); }, clear: async () => m.clear(), m }; };
const D = v => Array.from({ length: 128 }, (_, i) => +(Math.sin(i * v) * 0.1).toFixed(5));
const hasPlainDescriptor = raw => { try { const a = JSON.parse(raw); return Array.isArray(a) && a.some(r => r && Array.isArray(r.descriptor)); } catch { return false; } };

// ---- SC1 ---------------------------------------------------------------------------------------------------------
test("SC1 migrateLegacyAll: every legacy plaintext face record (attendance + members) is encrypted in one pass", async () => {
  assert.equal(typeof V.migrateLegacyAll, "function", "LQVault.migrateLegacyAll exists");
  V._setKeyStore(keyStore()); V._reset();
  const ls = mem();
  ls.setItem("att-people", JSON.stringify([{ id: "p1", name: "ก", code: "01", created: 5, descriptor: D(1) }, { id: "p2", name: "ข", created: 6 }]));
  ls.setItem("cx-members", JSON.stringify([{ id: "m1", name: "แอน", created: 7, descriptor: D(2) }]));
  ls.setItem("unrelated", JSON.stringify([{ id: "z", descriptor: [1, 2, 3] }])); // not a known face store: untouched
  const rep = await V.migrateLegacyAll(ls);
  assert.deepEqual([...rep.migrated].sort(), ["att-people", "cx-members"]);
  assert.deepEqual(rep.failed, []);
  assert.ok(!hasPlainDescriptor(ls.getItem("att-people")), "no plaintext descriptor left in att-people");
  assert.ok(!hasPlainDescriptor(ls.getItem("cx-members")), "no plaintext descriptor left in cx-members");
  assert.ok(V.isEnvelope(JSON.parse(ls.getItem("lqv-att-faces"))) && V.isEnvelope(JSON.parse(ls.getItem("lqv-cx-faces"))));
  assert.ok(!ls.getItem("lqv-att-faces").includes(String(D(1)[1])), "vault holds ciphertext only");
  assert.equal(ls.getItem("unrelated"), JSON.stringify([{ id: "z", descriptor: [1, 2, 3] }]));
  // the pages still read the same faces afterwards
  V._reset();
  const r = await V.splitLoad("att-people", "lqv-att-faces", "descriptor", ls);
  assert.deepEqual(r.records.find(x => x.id === "p1").descriptor, D(1));
  assert.equal(JSON.parse(ls.getItem("att-people")).find(x => x.id === "p1").name, "ก", "readable fields kept");
  // second pass: nothing to do
  const rep2 = await V.migrateLegacyAll(ls);
  assert.deepEqual([rep2.migrated, rep2.failed], [[], []]);
});

test("SC1b migrateLegacyAll: an old plaintext vault wrapper is re-encrypted too", async () => {
  V._setKeyStore(keyStore()); V._reset();
  const ls = mem();
  ls.setItem("cx-members", JSON.stringify([{ id: "m1", name: "x", created: 1 }]));
  ls.setItem("lqv-cx-faces", JSON.stringify({ plain: "lq1", data: { v: 1, faces: { m1: D(3) } } }));
  const rep = await V.migrateLegacyAll(ls);
  assert.deepEqual(rep.migrated, ["cx-members"]);
  assert.ok(V.isEnvelope(JSON.parse(ls.getItem("lqv-cx-faces"))), "wrapper replaced by an envelope");
});

test("SC1c migrateLegacyAll without a secure context: reported as failed (insecure), no plaintext copy written, data kept", async () => {
  V._setKeyStore(null); V._reset();
  const saved = globalThis.crypto;
  const ls = mem();
  const legacy = JSON.stringify([{ id: "p1", name: "ก", created: 5, descriptor: D(1) }]);
  ls.setItem("att-people", legacy);
  let rep;
  try {
    Object.defineProperty(globalThis, "isSecureContext", { value: false, configurable: true });
    rep = await V.migrateLegacyAll(ls);
  } finally { delete globalThis.isSecureContext; if (saved && !globalThis.crypto) globalThis.crypto = saved; }
  assert.deepEqual(rep.migrated, []);
  assert.deepEqual(rep.failed.map(f => [f.key, f.reason]), [["att-people", "insecure"]]);
  assert.equal(ls.getItem("att-people"), legacy, "nothing lost");
  assert.equal(ls.getItem("lqv-att-faces"), null, "no new (plaintext) vault copy");
});

test("SC1d migrateLegacyAll with the vault key lost: reported as failed (locked), nothing overwritten", async () => {
  const ks = keyStore(); V._setKeyStore(ks); V._reset();
  const ls = mem();
  await V.write("lqv-att-faces", { v: 1, faces: {} }, ls);
  ks.m.clear(); V._reset(); // key gone
  const before = ls.getItem("lqv-att-faces");
  ls.setItem("att-people", JSON.stringify([{ id: "p1", name: "ก", created: 5, descriptor: D(1) }]));
  const rep = await V.migrateLegacyAll(ls);
  assert.deepEqual(rep.failed.map(f => [f.key, f.reason]), [["att-people", "locked"]]);
  assert.equal(ls.getItem("lqv-att-faces"), before);
});

// ---- SC2 ---------------------------------------------------------------------------------------------------------
test("SC2 the pass runs by itself on a page (LQVault.legacyMigration) and every page loads facevault with one bumped ?v", async () => {
  const ls = mem();
  ls.setItem("att-people", JSON.stringify([{ id: "p1", name: "ก", created: 5, descriptor: D(1) }]));
  const win = { document: {}, localStorage: ls, console, setTimeout, TextEncoder, TextDecoder, isSecureContext: false };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(read("lensiq-facevault.js"), win, { filename: "lensiq-facevault.js" });
  assert.ok(win.LQVault.legacyMigration && typeof win.LQVault.legacyMigration.then === "function", "LQVault.legacyMigration is a promise");
  const rep = await win.LQVault.legacyMigration;
  assert.ok(rep && Array.isArray(rep.migrated) && Array.isArray(rep.failed), "it resolves to the report");
  assert.equal(win.LQVault.legacyMigrationReport, rep, "the report stays readable for the page (failures surfaced)");
  // Node (no document): nothing runs by itself
  assert.equal(V.legacyMigration, undefined);
  const pages = readdirSync(ROOT).filter(f => f.endsWith(".html")).filter(f => read(f).includes("lensiq-facevault.js"));
  assert.ok(pages.length >= 6, pages.join(","));
  for (const p of pages) {
    const vs = [...read(p).matchAll(/lensiq-facevault\.js(\?v=\d+)?/g)].map(m => m[1] || "");
    assert.ok(vs.length && vs.every(v => v === "?v=2"), p + ": " + vs.join(","));
  }
});

// ---- SC3 / SC4 ---------------------------------------------------------------------------------------------------
const C = require("../../checkout.js");

test("SC3 checkout thumbnail: a small icon (THUMB_PX <= 112) drawn from the crop, never the full camera crop", () => {
  assert.ok(Number.isInteger(C.THUMB_PX) && C.THUMB_PX >= 48 && C.THUMB_PX <= 112, String(C.THUMB_PX));
  const src = read("checkout.js");
  assert.doesNotMatch(src, /thumb\s*=\s*crop\.toDataURL/, "the 224 px crop is not stored as the thumbnail");
  assert.match(src, /THUMB_PX/);
});

test("SC4 checkout clearLocalData: removes every co-* key and the co-checkout database, nothing else", async () => {
  assert.equal(typeof C.clearLocalData, "function");
  const ls = mem();
  for (const k of ["co-cart", "co-stock", "co-settings", "co-sales", "co-seq"]) ls.setItem(k, "1");
  ls.setItem("att-people", "[]"); ls.setItem("lq-dev", "1"); ls.setItem("cox", "keep");
  const deleted = [];
  const idb = { deleteDatabase(name) { deleted.push(name); const r = {}; setTimeout(() => r.onsuccess && r.onsuccess(), 0); return r; } };
  const r = await C.clearLocalData(ls, idb);
  assert.deepEqual(deleted, ["co-checkout"]);
  assert.deepEqual([...ls._m.keys()].sort(), ["att-people", "cox", "lq-dev"]);
  assert.deepEqual([...r.keys].sort(), ["co-cart", "co-sales", "co-seq", "co-settings", "co-stock"]);
  assert.equal(r.db, true);
  // a blocked / failing delete is reported, not thrown
  const blocked = { deleteDatabase() { const q = {}; setTimeout(() => q.onblocked && q.onblocked(), 0); return q; } };
  assert.equal((await C.clearLocalData(mem(), blocked)).db, false);
  assert.equal((await C.clearLocalData(mem(), null)).db, false);
});

test("SC4b checkout page: the delete-all button exists, translated (EN/ZH without Thai); its messages are in the run-time maps", () => {
  const html = read("checkout.html");
  const m = /<button[^>]*id="clearAllLocal"[^>]*data-i18n="(checkout\.s\d+)"[^>]*>([^<]+)<\/button>/.exec(html);
  assert.ok(m, "button #clearAllLocal with a data-i18n key");
  assert.match(m[0], /class="btn [^"]*danger/, "shared button class, marked as dangerous");
  const key = m[1];
  const dict = f => { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(read(f), w); return w; };
  for (const l of ["en", "zh"]) {
    const q = dict(`i18n/${l}-checkout.js`).LQI18N_Q;
    const val = Object.assign({}, ...q.map(o => o[l] || {}))[key];
    assert.ok(typeof val === "string" && val && !THAI.test(val), `${l}: ${key} translated without Thai`);
    const rt = dict(`i18n/${l}-rt-checkout.js`).LQI18N_RT;
    const map = Object.assign({}, ...rt);
    for (const s of Object.values(C.CLEAR_ALL_TEXT)) {
      assert.ok(typeof map[s] === "string" && !THAI.test(map[s]), `${l} run-time map has "${s}"`);
    }
  }
  assert.ok(C.CLEAR_ALL_TEXT && Object.keys(C.CLEAR_ALL_TEXT).length >= 2, "confirm + done messages exported");
  for (const s of Object.values(C.CLEAR_ALL_TEXT)) assert.ok(THAI.test(s), "Thai source text (translated at run time)");
  // the page loads the new bytes
  assert.match(html, /checkout\.js\?v=14"/);
  assert.match(html, /i18n\/zh-checkout\.js\?v=3"/);
  assert.match(html, /i18n\/zh-rt-checkout\.js\?v=5"/);
});
