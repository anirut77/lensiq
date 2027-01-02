// RE-LOCK relock160 (2027-01-02, lane SEO integ-train-seo5-0102, OWNER ORDER: merge train, SEO on top of the golive stack): value-only re-pin caused by the stack combination:
//   fortune-paid.js, lensiq-pay.js, lensiq-gate-pack.js back to the copyfix values (relock111) on top of the SEO nav.js/bazi.html pins (relock93); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/bazi-enzh-wire-1226/relock160/REASON.txt
// RE-LOCK relock111 (2027-01-01, lane copyfix integ-golive-copyfix-0101, OWNER ORDER entry 240: customer-copy bug fixes): value-only re-pin: sha256 of
//   fortune-paid.js 61f29fab... -> 8320169d..., lensiq-pay.js 1ef602b8... -> e431a8b1..., lensiq-gate-pack.js 4345e17a... -> 1cd50ba8...; no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/bazi-enzh-wire-1226/relock111/REASON.txt
// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha (PARKED 246 P1) and bazi.html sha (SEO-1229, relock91 value) on top of main's relock92 test; no assertion changed.
//   ~/LENSIQ-field/evals/bazi-enzh-wire-1226/relock93/REASON.txt
// RE-LOCK relock92 (2026-12-31, lane B integ-train-seo-1231, OWNER ORDER Tum 31 Dec: merge train; PARKED 237 or as given): value-only re-pin: sha256 of lensiq-pay-unlock.js a60b1799... -> 358136b9... (one booth-lang.js loader line added); lane B integ-train-booth-1231, PARKED 234 approved; no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/bazi-enzh-wire-1226/relock92/REASON.txt
"use strict";
// tests/unit/bazi-enzh-wire-1226.test.js - lane O (owner inbox 219, 2026-12-26): the BaZi page draws the English / Chinese deep rows behind ?beta=1, like Thai
// (lane H, bazi-deep-wire-1226). Locked before the code (~/LENSIQ-field/evals/bazi-enzh-wire-1226/, evals-locks/bazi-enzh-wire-1226.sha256). No row text.
// The one code change: fortune-deep.js LANGS_OF gains bazi: LANGS (th, en, zh). lifecal-ui.js (the beta-only loader line), bazi.html, nav.js, lensiq-config.js,
// sw.js and the paid / unlock files stay byte-identical to main 207cf28b.
//   E1 fortune-deep.js is main's bytes plus exactly the LANGS_OF change (pinned by value, both hashes); size grows by 13 bytes only
//   E2 the real BaZi facts (lifecal + lifecal-kb) of 40 birth moments find their EN rows and their ZH rows
//   E3 EN draws only bazi/en files, ZH only bazi/zh files, Thai only bazi/th; ja / fr and the switch off draw and fetch nothing; no request leaves the site
//   E4 no Thai and no Han in the English output; no Latin letter in the Chinese output
//   E5 an item without a row, or a language without rows, draws nothing and throws nothing (the page keeps its own content)
//   E6 untouched files by value: lifecal-ui, bazi.html, nav, lensiq-config, sw, fortune-paid, lensiq-pay*, lensiq-gate-pack
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
const DEEP = path.join(ROOT, "deep");
const INDEX = JSON.parse(read("deep/index.json"));
const DP = require(path.join(ROOT, "fortune-deep.js"));
const MAIN_DEEP = "74307f2dd8147d342c0d39895ef9fbcc228add436119a7ce84d6a253130a8fd1";
const OLD = "planner: LANGS, luckycolor: LANGS, lifegraph: LANGS, fengshui: LANGS };";
const NEW = "planner: LANGS, luckycolor: LANGS, lifegraph: LANGS, fengshui: LANGS, bazi: LANGS };";

test("E1 fortune-deep.js equals main plus exactly the LANGS_OF change", () => {
  const s = read("fortune-deep.js");
  assert.equal(s.split(NEW).length, 2, "the new line once");
  assert.equal(s.split(OLD).length, 1, "the old line gone");
  const back = s.replace(NEW, OLD);
  assert.equal(crypto.createHash("sha256").update(back).digest("hex"), MAIN_DEEP, "main's bytes otherwise");
  assert.equal(Buffer.byteLength(s) - Buffer.byteLength(back), 13, "grows by ', bazi: LANGS' only");
  assert.deepEqual(DP.LANGS_OF.bazi, ["th", "en", "zh"]);
  assert.equal(DP.SYSTEM_OF.bazi, "bazi");
  assert.equal(sha("fortune-deep.js"), "beab4ae290213beb282caa5d37dd6420a1ac1d5b77cbaec24d06fe52dcb8992f");
});

/* ---------------- fortune-deep.js on a stand-in bazi page ---------------- */
function makeDom() {
  class El {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.nodeType = 1; this.children = []; this.attrs = {}; this._t = ""; this.className = ""; this.parentElement = null; }
    set innerHTML(v) { throw new Error("innerHTML used"); }
    get innerHTML() { throw new Error("innerHTML read"); }
    insertAdjacentHTML() { throw new Error("insertAdjacentHTML used"); }
    set textContent(v) { for (const c of this.children) c.parentElement = null; this.children = []; this._t = String(v); }
    get textContent() { return this._t + this.children.map(c => c.textContent).join(""); }
    appendChild(c) { if (c.parentElement) c.remove(); c.parentElement = this; this.children.push(c); return c; }
    insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentElement) c.remove(); c.parentElement = this; this.children.splice(this.children.indexOf(ref), 0, c); return c; }
    remove() { const p = this.parentElement; if (p) { p.children = p.children.filter(x => x !== this); this.parentElement = null; } }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    hasAttribute(k) { return k in this.attrs; }
    addEventListener() {}
    get isConnected() { let e = this; while (e.parentElement) e = e.parentElement; return e === docEl; }
    matches(sel) { return sel.split(",").map(s => s.trim()).some(s => (s[0] === "." ? (" " + this.className + " ").includes(" " + s.slice(1) + " ") : this.tagName === s.toUpperCase())); }
    querySelectorAll(sel) { const out = []; const walk = e => { for (const c of e.children) { if (c.matches(sel)) out.push(c); walk(c); } }; walk(this); return out; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }
  const docEl = new El("html"), head = docEl.appendChild(new El("head")), body = docEl.appendChild(new El("body"));
  const doc = { documentElement: docEl, head, body, readyState: "complete", currentScript: { src: "https://site.example/lq/fortune-deep.js?v=12" },
    createElement: t => new El(t), getElementById: id => docEl.querySelectorAll("style").find(e => e.id === id) || null,
    querySelectorAll: s => docEl.querySelectorAll(s), addEventListener() {} };
  docEl.attrs.lang = "th";
  return doc;
}
const flush = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
function page({ lang = "th", on = true } = {}) {
  const doc = makeDom();
  doc.documentElement.lang = lang; doc.documentElement.attrs.lang = lang;
  const requests = [], hooks = [];
  const fetch = url => {
    requests.push(String(url));
    const u = new URL(url), rel = u.pathname.replace(/^\/lq\/deep\//, "");
    const ok = u.origin === "https://site.example" && u.pathname.startsWith("/lq/deep/") && fs.existsSync(path.join(DEEP, rel));
    return Promise.resolve(ok ? { ok: true, json: () => Promise.resolve(JSON.parse(read("deep/" + rel))) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  const FA = { interpret: facts => Promise.resolve({ lang, sections: [{ id: "overview", paragraphs: ["x"] }], domain: facts.domain }),
    registerHooks: h => { hooks.push(h); return () => {}; }, safety: { isSafe: () => true }, straight: { hardLimit: () => false }, crisis: { allow: () => true } };
  const win = { document: doc, location: { href: "https://site.example/lq/bazi.html", origin: "https://site.example", pathname: "/lq/bazi.html" },
    fetch, FortuneAI: FA, LENSIQ_FORTUNE_DEEP: on, LENSIQ_BETA: true, addEventListener() {} };
  vm.runInNewContext(read("fortune-deep.js"), { window: win, URL, Promise, WeakMap, setInterval, clearInterval, setTimeout, clearTimeout, console });
  const container = doc.body.appendChild(doc.createElement("div"));
  const reading = async f => { const res = await FA.interpret(f); for (const h of hooks) h.decorate(container, res, res, {}); await flush(); };
  const paths = () => requests.map(r => new URL(r).pathname.replace(/^\/lq\/deep\//, ""));
  return { container, reading, requests, paths };
}
const block = c => c.querySelectorAll(".lq-deep");
const deepFile = rel => JSON.parse(read("deep/" + rel.replace(/\?.*$/, "")));

const idsOf = lang => { const s = new Set(); for (const f of Object.values(INDEX.files.bazi[lang])) for (const id of Object.keys(deepFile(f).items)) s.add(id); return s; };
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/, THAI = /[\u0e00-\u0e7f]/, LATIN = /[A-Za-z]/;
const LC = require(path.join(ROOT, "lifecal.js")), KB = require(path.join(ROOT, "lifecal-kb.js"));
const factsOf = i => KB.baziFacts(LC.bazi({ y: 1950 + i * 1.7 | 0, m: 1 + (i * 5) % 12, d: 1 + (i * 7) % 28, h: (i * 3) % 24, mi: 0, tz: 7 }), "overall", { age: 20 + i });
const itemsOf = F => F.items.map(it => ({ id: it.id, label: "", strength: it.strength }));

test("E2 real BaZi facts of 40 birth moments find their English and Chinese rows", () => {
  for (const lang of ["en", "zh"]) {
    const have = idsOf(lang), seen = new Set(); let n = 0;
    assert.equal(have.size, 38, lang + ": 38 item ids, as Thai");
    for (let i = 0; i < 40; i++) {
      const F = factsOf(i); assert.equal(F.domain, "bazi");
      for (const it of F.items) { assert.ok(have.has(it.id), lang + ": a row for " + it.id); seen.add(it.id); n++; }
    }
    assert.ok(n >= 150 && seen.size >= 20, lang + ": a spread of facts: " + n + " / " + seen.size);
  }
});

test("E3 EN draws only bazi/en, ZH only bazi/zh, Thai only bazi/th; ja / fr / switch off nothing; same-site only", async () => {
  const first = itemsOf(factsOf(7));
  for (const lang of ["th", "en", "zh"]) for (const topic of ["overall", "love", "work"]) {
    const p = page({ lang });
    await p.reading({ domain: "bazi", topic, items: first });
    assert.equal(block(p.container).length, 1, lang + " " + topic + ": drawn");
    assert.equal(p.paths()[0], "index.json");
    assert.ok(p.paths().slice(1).length >= 1 && p.paths().slice(1).every(x => new RegExp("^bazi/" + lang + "/[a-z]+\\.json$").test(x)), lang + " " + topic + ": own files only");
    assert.ok(p.requests.every(r => r.indexOf("https://site.example/lq/deep/") === 0), "same-site deep JSON only");
    assert.ok(block(p.container)[0].textContent.length > 20, lang + " " + topic + ": text");
  }
  for (const lang of ["ja", "fr", "", "xx"]) {
    const p = page({ lang });
    await p.reading({ domain: "bazi", topic: "overall", items: first });
    assert.equal(block(p.container).length, 0, "[" + lang + "]"); assert.equal(p.requests.length, 0, "[" + lang + "]: no request");
  }
  for (const lang of ["th", "en", "zh"]) {
    const off = page({ lang, on: false });
    await off.reading({ domain: "bazi", topic: "overall", items: first });
    assert.equal(block(off.container).length, 0, lang + " switch off"); assert.equal(off.requests.length, 0, lang + " switch off: no request");
  }
});

test("E4 no Thai or Han in the English output; no Latin letter in the Chinese output (40 birth moments)", async () => {
  let drawn = 0;
  for (let i = 0; i < 40; i += 1) {
    const items = itemsOf(factsOf(i));
    const en = page({ lang: "en" }); await en.reading({ domain: "bazi", topic: "overall", items });
    const zh = page({ lang: "zh" }); await zh.reading({ domain: "bazi", topic: "overall", items });
    assert.equal(block(en.container).length, 1, "en " + i); assert.equal(block(zh.container).length, 1, "zh " + i);
    const te = block(en.container)[0].textContent, tz = block(zh.container)[0].textContent;
    assert.ok(te.length > 20 && tz.length > 8, "text " + i);
    assert.doesNotMatch(te, THAI, "en " + i + ": no Thai"); assert.doesNotMatch(te, HAN, "en " + i + ": no Han");
    assert.doesNotMatch(tz, LATIN, "zh " + i + ": no Latin"); assert.doesNotMatch(tz, THAI, "zh " + i + ": no Thai");
    drawn++;
  }
  assert.equal(drawn, 40);
});

test("E5 an item without a row draws nothing and throws nothing", async () => {
  for (const lang of ["en", "zh"]) {
    const p = page({ lang });
    await p.reading({ domain: "bazi", topic: "overall", items: [{ id: "no.such.item.1226", label: "", strength: 1 }] });
    assert.equal(block(p.container).length, 0, lang + ": nothing drawn");
    assert.ok(p.paths().slice(1).every(x => new RegExp("^bazi/" + lang + "/").test(x)), lang + ": only own files fetched");
  }
});

test("E6 the other files stay byte-identical to main (by value)", () => {
  const want = {
    "lifecal-ui.js": "4e2d335d74eed03c545da1e8856bde15032c0d1f90f69b17cbe177b4d4974f5f", "bazi.html": "e86e3b485f4bec655d4109ad3863facf6a3ceb7072873a731f73279ba592f857",
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e", "lensiq-config.js": "771ec374a7393da5ce4479d7ee3f6c3d4a0ec423caa9cca2e6278ff1de77b626",
    "sw.js": "595bdcf4e45d8ba894ebccbddbdc23b4374866356bef69400f8786da1efb61b6", "fortune-paid.js": "8320169d16b19e8f3842eedc2ef4152500541b90e9341db59bf019c74f8fa56b",
    "lensiq-pay.js": "e431a8b1c285e1f5d448a3bfb6f894249c6e56d2aab08c02c1e82962dc6030f5", "lensiq-pay-config.js": "15fe40ac77f2ffc662c9d8cd209bdc885398398b0413f91ad01744b3f1a84a2e",
    "lensiq-pay-unlock.js": "358136b936174fda00726ef07ec0ba84f7ed83cc4236c2570839cc980dcf6866", "lensiq-gate-pack.js": "1cd50ba8fb43eb9b9bc2f846c9898682a5c4bbe7dabf93f6f0fe0588866db44f" };
  for (const [f, h] of Object.entries(want)) assert.equal(sha(f), h, f);
  assert.doesNotMatch(read("fortune-deep.js"), /\bbazi\b.*\bfetch\s*\(/, "no new network call tied to bazi");
});
