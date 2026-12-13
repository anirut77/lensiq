"use strict";
// tests/unit/fakjai-nonet.test.js — FIXED TEST SET, ฝากใจ "nothing leaves the device" scan (owner entry 115, slot S8), locked
// BEFORE the code (evals-locks/fakjai-1213.sha256).
//  N1  no file of the module (fakjai/*) contains network code: fetch, XMLHttpRequest, sendBeacon, WebSocket, EventSource,
//      RTCPeerConnection, importScripts, dynamic import(), service workers, form posts, or any http(s) / ws(s) address;
//      the shared site files it loads (thai-canon, crisis net, help-line component) have none either
//  N2  the page's CSP forbids every connection (connect-src 'none'), forms (form-action 'none'), workers and other origins
//  N3  only the files the switch lists are loaded: same folder, or the three shared crisis helpers of the site; no inline
//      script, no innerHTML / outerHTML / insertAdjacentHTML / document.write in the module
//  N4  the module has its own storage words only: every storage key written by the module is a "fj-" constant
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const DIR = join(ROOT, "fakjai");
const read = f => readFileSync(f, "utf8");
const NET = [
  ["fetch", /\bfetch\s*\(|\.fetch\b|\bfetch\b\s*[,;)]/], ["XMLHttpRequest", /XMLHttpRequest/], ["sendBeacon", /sendBeacon/], ["WebSocket", /WebSocket/],
  ["EventSource", /EventSource/], ["RTCPeerConnection", /RTCPeerConnection|RTCDataChannel/], ["importScripts", /importScripts/],
  ["dynamic import", /\bimport\s*\(/], ["service worker", /serviceWorker|new\s+Worker|SharedWorker/], ["address", /\b(?:https?|wss?):\/\//i],
  ["form post", /\.submit\s*\(\s*\)|method\s*=\s*["']?post/i], ["image beacon", /new\s+Image\s*\(/], ["open", /window\.open\s*\(/],
];

test("N1 no network code in the module or in the shared helpers it loads", () => {
  const files = readdirSync(DIR).filter(f => /\.(js|html|css)$/.test(f));
  assert.ok(files.length >= 10, "module files: " + files.join(", "));
  const shared = ["lensiq-thai-canon.js", "fortune-crisis-net.js", "lensiq-helpline.js"].map(f => join(ROOT, f));
  for (const p of [...files.map(f => join(DIR, f)), ...shared]) {
    const s = read(p).replace(/http:\/\/www\.w3\.org\/2000\/svg/g, "SVG-NS"); // the SVG namespace name is not a request
    for (const [name, re] of NET) assert.ok(!re.test(s), `${p}: ${name}`);
  }
  // CSS: no url() to anywhere (no image or font request)
  for (const f of files.filter(f => f.endsWith(".css"))) assert.ok(!/url\s*\(/i.test(read(join(DIR, f))), f + ": url()");
});

test("N2 the page's CSP blocks every connection, form and worker", () => {
  const html = read(join(DIR, "fakjai.html"));
  const csp = (html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1];
  assert.ok(csp, "CSP meta");
  const dir = n => ((csp.match(new RegExp("(?:^|;)\\s*" + n + "\\s+([^;]+)")) || [])[1] || "").trim();
  assert.equal(dir("connect-src"), "'none'");
  assert.equal(dir("form-action"), "'none'");
  assert.equal(dir("worker-src"), "'none'");
  assert.equal(dir("default-src"), "'self'");
  assert.equal(dir("script-src"), "'self'");
  assert.ok(!/unsafe-inline|unsafe-eval|https?:|\*/.test(csp), "CSP too wide: " + csp);
  assert.ok(!/<script>(?!<\/script>)|<script\s+(?![^>]*\bsrc=)/.test(html), "inline script");
  assert.ok(!/\son\w+\s*=/.test(html), "inline handler");
});

test("N3 only listed files are loaded; no HTML injection APIs", () => {
  const C = require(join(DIR, "fakjai-config.js"));
  const OK = new Set(["../lensiq-thai-canon.js", "../fortune-crisis-net.js", "../lensiq-helpline.js"]);
  for (const s of C.SCRIPTS) {
    const name = s.split("?")[0];
    assert.ok(OK.has(name) || /^fakjai-[\w-]+\.js$/.test(name), "unexpected script " + s);
    assert.match(s, /\?v=\d+$/, "one ?v per script");
  }
  assert.match(C.STYLE, /^fakjai\.css\?v=\d+$/);
  for (const f of readdirSync(DIR).filter(f => f.endsWith(".js"))) {
    const s = read(join(DIR, f));
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new\s+Function\b/.test(s), f + ": HTML injection / eval");
  }
  // every module script the switch loads exists
  const have = new Set(readdirSync(DIR));
  for (const s of C.SCRIPTS.filter(x => !x.startsWith("../"))) assert.ok(have.has(s.split("?")[0]), "missing " + s);
});

test("N4 the module writes only its own fj- keys", () => {
  for (const f of readdirSync(DIR).filter(f => f.endsWith(".js"))) {
    const s = read(join(DIR, f));
    for (const m of s.matchAll(/(?:setItem|removeItem)\(\s*(["'`])([^"'`]+)\1/g)) assert.ok(m[2].startsWith("fj-"), `${f}: writes ${m[2]}`);
    for (const m of s.matchAll(/(?:local|session)Storage\s*\.\s*(?:setItem|removeItem|clear)\b/g)) assert.fail(`${f}: writes the browser storage directly (${m[0]}); use fakjai-store.js`);
  }
  const St = require(join(DIR, "fakjai-store.js"));
  for (const k of Object.values(St.KEYS)) assert.match(k, /^fj-[a-z]+$/);
});
