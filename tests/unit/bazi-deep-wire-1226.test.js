// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/bazi-deep-wire-1226/relock93/REASON.txt
// RE-LOCK relock91 (2026-12-29, lane SEO integ-seo-1229b on integ-seo-1229 e71e3184, OWNER-APPROVED Tum 29 Dec, PARKED 236): value-only re-pin, no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/bazi-deep-wire-1226/relock91/REASON.txt
"use strict";
// tests/unit/bazi-deep-wire-1226.test.js - lane H (owner inbox 217, 2026-12-26): bazi.html shows the 154 Thai BaZi deep rows behind ?beta=1,
// on main 5468c256. Locked before the code (~/LENSIQ-field/evals/bazi-deep-wire-1226/, evals-locks/bazi-deep-wire-1226.sha256). No row text.
// Why lifecal-ui.js and not the beta block of lensiq-config.js or a new tag in bazi.html: the config page list and bytes are pinned
// (deep-s54 .. s59 T5, golive-214d "must not grow") and bazi.html's script list is pinned (fortune-s2-text-preload). lifecal-ui.js already
// loads flag-gated scripts for the bazi page; one line there adds fortune-deep.js?v=12 under ?beta=1 (LENSIQ_BETA and LENSIQ_FORTUNE_DEEP
// both true), the same file the other pages get from the beta block. bazi.html and every ?v stay byte-identical to main.
//   W1 lifecal-ui.js: main's bytes plus the one line; the line is gated on page bazi + beta + switch + not already loaded; no network call
//   W2 bazi.html (and taksa / lek7 / lifegraph .html) byte-identical to main; no bazi-deep.js
//   W3 the real BaZi facts (lifecal + lifecal-kb) of 40 birth moments all find their Thai rows; Thai draws only bazi/th files; EN / ZH,
//      other languages and the switch off draw and fetch nothing
//   W4 not touched: lensiq-config / fortune-deep / lifecal-ui / nav / sw bytes as on main;
//      no precache of deep/; the build keeps bazi in BETA_PAGES; deep/ rows unchanged (154 bazi)
// RE-LOCK relock4 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/bazi-deep-wire-1226/relock4/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   W4 the Thai bazi row count stays exactly 154 and the Thai behaviour is unchanged; the languages of INDEX.files.bazi are now exactly th, en, zh (owner approval 2026-12-26,
//   BaZi EN+ZH import, inbox 218). Nothing else changed. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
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
const MAIN_UI = "0d8d98afccc53038b969eb5b1c26963d9a9f9a6c798ced91a1d1f6a6655ce78f";
const LINE = new RegExp("^  if \\(page === \"bazi\" && window\\.LENSIQ_BETA === true && window\\.LENSIQ_FORTUNE_DEEP === true && " +
  "!document\\.querySelector\\('script\\[src\\*=\"fortune-deep\\.js\"\\]'\\)\\) \\{ var lqDp = document\\.createElement\\(\"script\"\\); " +
  "lqDp\\.src = \"fortune-deep\\.js\\?v=12\"; document\\.head\\.appendChild\\(lqDp\\); \\} // .*$");

test("W1 lifecal-ui.js: main's bytes plus one beta-only line that adds fortune-deep.js?v=12 on the bazi page", () => {
  const lines = read("lifecal-ui.js").split("\n"), at = lines.filter(l => LINE.test(l));
  assert.equal(at.length, 1);
  assert.equal(lines.filter(l => /fortune-deep/.test(l)).length, 1, "one mention");
  const i = lines.findIndex(l => LINE.test(l));
  assert.match(lines[i + 1], /^ {2}window\.__lc = \{ state: st/, "just before the page's export line");
  const without = lines.filter(l => !LINE.test(l)).join("\n");
  assert.equal(crypto.createHash("sha256").update(without).digest("hex"), MAIN_UI, "main's lifecal-ui.js");
  assert.doesNotMatch(at[0], /fetch\s*\(|XMLHttpRequest|sendBeacon|innerHTML|https?:\/\//, "no network call, no markup, no absolute url");
  assert.doesNotMatch(at[0], /paid|unlock|LQPay|price|checkout|gate/i, "no paid / unlock logic");
  assert.ok(at[0].length <= 400, "one short line");
  // run the line itself on stand-ins: it adds the one tag only with page bazi + beta + switch
  const code = at[0].replace(/\/\/ .*$/, "");
  const run = (page, win, existing) => {
    const added = [], document = { head: { appendChild: e => added.push(e) }, createElement: () => ({}), querySelector: () => (existing ? {} : null) };
    vm.runInNewContext(code, { page, window: win, document });
    return added;
  };
  const on = run("bazi", { LENSIQ_BETA: true, LENSIQ_FORTUNE_DEEP: true });
  assert.equal(on.length, 1); assert.equal(on[0].src, "fortune-deep.js?v=12");
  assert.equal(run("taksa", { LENSIQ_BETA: true, LENSIQ_FORTUNE_DEEP: true }).length, 0, "other pages of the file: nothing");
  assert.equal(run("bazi", { LENSIQ_BETA: false, LENSIQ_FORTUNE_DEEP: true }).length, 0, "no beta");
  assert.equal(run("bazi", { LENSIQ_FORTUNE_DEEP: true }).length, 0, "beta unset");
  assert.equal(run("bazi", { LENSIQ_BETA: true, LENSIQ_FORTUNE_DEEP: false }).length, 0, "switch off");
  assert.equal(run("bazi", { LENSIQ_BETA: "1", LENSIQ_FORTUNE_DEEP: true }).length, 0, "strict true only");
  assert.equal(run("bazi", { LENSIQ_BETA: true, LENSIQ_FORTUNE_DEEP: true }, true).length, 0, "already loaded: not twice");
});

test("W2 the pages are byte-identical to main; no bazi-deep.js", () => {
  assert.equal(sha("bazi.html"), "e86e3b485f4bec655d4109ad3863facf6a3ceb7072873a731f73279ba592f857", "bazi.html as on main");
  assert.equal((read("bazi.html").match(/<script\b/g) || []).length, 20);
  assert.doesNotMatch(read("bazi.html"), /fortune-deep|bazi-deep/);
  assert.equal(fs.existsSync(path.join(ROOT, "bazi-deep.js")), false);
  for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith(".html"))) assert.doesNotMatch(read(f), /bazi-deep/, f);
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

test("W3 real BaZi facts find their Thai rows; Thai draws only bazi/th; EN / ZH draw their own rows (relock5); other languages / switch off draw and fetch nothing", async () => {
  const LC = require(path.join(ROOT, "lifecal.js")), KB = require(path.join(ROOT, "lifecal-kb.js"));
  const have = new Set();
  for (const f of Object.values(INDEX.files.bazi.th)) for (const id of Object.keys(deepFile(f).items)) have.add(id);
  assert.equal(DP.SYSTEM_OF.bazi, "bazi"); assert.deepEqual(DP.LANGS_OF.bazi, ["th", "en", "zh"], "relock5 (lane O): th, en, zh");
  const seen = new Set(); let n = 0;
  for (let i = 0; i < 40; i++) {
    const B = LC.bazi({ y: 1950 + i * 1.7 | 0, m: 1 + (i * 5) % 12, d: 1 + (i * 7) % 28, h: (i * 3) % 24, mi: 0, tz: 7 }), F = KB.baziFacts(B, "overall", { age: 20 + i });
    assert.equal(F.domain, "bazi");
    for (const it of F.items) { assert.ok(have.has(it.id), "a row for " + it.id); seen.add(it.id); n++; }
  }
  assert.ok(n >= 150 && seen.size >= 20, "a spread of facts: " + n + " / " + seen.size);
  const B = LC.bazi({ y: 1990, m: 5, d: 17, h: 9, mi: 30, tz: 7 }), F = KB.baziFacts(B, "overall", { age: 36 });
  const first = F.items.map(it => ({ id: it.id, label: "", strength: it.strength }));
  for (const topic of ["overall", "love", "work"]) {
    const p = page();
    await p.reading({ domain: "bazi", topic, items: first });
    assert.equal(block(p.container).length, 1, topic + ": drawn");
    assert.equal(p.paths()[0], "index.json");
    assert.ok(p.paths().slice(1).length >= 1 && p.paths().slice(1).every(x => /^bazi\/th\/[a-z]+\.json$/.test(x)), topic + ": own Thai files only");
    assert.ok(block(p.container)[0].textContent.length > 20, topic + ": text");
  }
  for (const lang of ["en", "zh"]) { // relock5 (lane O): EN / ZH draw their own rows only (full check: bazi-enzh-wire-1226.test.js)
    const p = page({ lang });
    await p.reading({ domain: "bazi", topic: "overall", items: first });
    assert.equal(block(p.container).length, 1, lang + ": drawn");
    assert.ok(p.paths().slice(1).length >= 1 && p.paths().slice(1).every(x => new RegExp("^bazi/" + lang + "/[a-z]+\\.json$").test(x)), lang + ": own files only");
  }
  for (const lang of ["ja", "fr"]) {
    const p = page({ lang });
    await p.reading({ domain: "bazi", topic: "overall", items: first });
    assert.equal(block(p.container).length, 0, lang); assert.equal(p.requests.length, 0, lang + ": no request");
  }
  const off = page({ on: false });
  await off.reading({ domain: "bazi", topic: "overall", items: first });
  assert.equal(block(off.container).length, 0, "switch off"); assert.equal(off.requests.length, 0, "switch off: no request");
});

test("W4 untouched files; no precache; bazi stays a beta page; deep rows unchanged", () => {
  const want = {
    "lensiq-config.js": "771ec374a7393da5ce4479d7ee3f6c3d4a0ec423caa9cca2e6278ff1de77b626", "fortune-deep.js": "beab4ae290213beb282caa5d37dd6420a1ac1d5b77cbaec24d06fe52dcb8992f",
    "lifecal-ui.js": "4e2d335d74eed03c545da1e8856bde15032c0d1f90f69b17cbe177b4d4974f5f", "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e",
    "sw.js": "595bdcf4e45d8ba894ebccbddbdc23b4374866356bef69400f8786da1efb61b6" };
  for (const [f, h] of Object.entries(want)) assert.equal(sha(f), h, f);
  for (const f of ["nav.js", "sw.js"]) assert.doesNotMatch(read(f), /fortune-deep|deep\/|bazi-deep/, f + ": no precache");
  assert.match(read("tools/build-site.mjs"), /BETA_PAGES = Object\.freeze\(\["faceread", "palm", "horoscope", "tarot", "iching", "bazi",/);
  const rows = Object.values(INDEX.files.bazi.th).reduce((s, f) => s + Object.values(deepFile(f).items).reduce((a, o) => a + Object.keys(o).length, 0), 0);
  assert.equal(rows, 154); assert.deepEqual(Object.keys(INDEX.files.bazi), ["th", "en", "zh"]);
});
