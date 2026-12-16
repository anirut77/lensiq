"use strict";
// tests/unit/camguard-s40-1216.test.js — S40 (owner inbox entry 161, 2026-12-16): a tester got "no permission to open the camera".
// Locked (evals-locks/camguard-s40-1216.sha256, field copy ~/LENSIQ-field/evals/camguard-s40-1216/) BEFORE the product code.
// Unit tests only: the "no new e2e file" rule stands and no owner-approved e2e exception exists for this entry.
//   C1 in-app browser detection (LINE / Facebook / Messenger / Instagram / TikTok) from the user agent, pure
//   C2 the LINE "open in the phone's browser" URL: openExternalBrowser=1 added once, query and #hash kept
//   C3 getUserMedia error -> next step kind: NotAllowed -> denied, NotFound -> notfound, NotReadable -> busy
//   C4 the box texts (TH / EN / ZH): owner wording in Thai, real English / Chinese, no raw error code, never read as a refusal
//      notice (so lensiq-camhelp.js and the locked iPhone e2e never take the box for the page's own refusal line)
//   C5 the box model: in-app -> copy-link button (+ the LINE button only in LINE); errors -> one clear next step
//   C6 denied: the "how to allow the camera" steps (lensiq-camhelp.js) also give the Android Chrome path; iPhone steps kept
//   C7 wiring: lensiq-camera.js (every LQCam page) and lensiq-camhelp.js (checkout / petread) load lensiq-camguard.js on demand:
//      at load in an in-app browser (also when the webview has no navigator.mediaDevices), after a NotFound / NotReadable failure;
//      not in a normal browser, not for a refusal (lensiq-camhelp.js covers it), not in demo mode; a later success clears the box
//   C8 the guard file: no network, no storage, the box sits in the page flow (never fixed / absolute over the upload path),
//      it hides nothing of the page; no page loads it directly (no page bytes change)
//   C9 docs/TESTER-LINKS.md: how to make a shared tester link open outside LINE (&openExternalBrowser=1)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const G = require("../../lensiq-camguard.js");

const UA = {
  lineIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.19.0",
  lineAndroid: "Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 Line/14.19.1/IAB",
  fbIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/490.0.0.44.109;FBBV/1;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/18.1;FBSS/3;FBCR/;FBID/phone;FBLC/th_TH;FBOP/5]",
  fbAndroid: "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240805.005; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.44.109;]",
  msgIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/MessengerForiOS;FBAV/480.0.0.40.108;FBBV/1;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/18.1]",
  msgAndroid: "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240805.005; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/480.0.0.40.108;]",
  igIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.23.92 (iPhone15,2; iOS 18_1; th_TH; th; scale=3.00; 1179x2556; 1)",
  igAndroid: "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240805.005; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 Instagram 357.0.0.25.101 Android (34/14; 420dpi; 1080x2400; Google/google; Pixel 8; shiba; shiba; th_TH; 1)",
  tiktokIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_37.5.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/th Region/TH",
  tiktokAndroid: "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240805.005; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 trill_370504 JsSdk/1.0 NetType/WIFI Channel/googleplay AppName/trill app_version/37.5.4 ByteLocale/th ByteFullLocale/th Region/TH BytedanceWebview/d8a21c6 TikTok",
  safari: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  chromeIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.103 Mobile/15E148 Safari/604.1",
  chromeAndroid: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  samsung: "Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36",
  chromeLinux: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  firefoxLinux: "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
  macSafari: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  edgeWin: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  playwrightWebkit: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
};
const APP = { lineIos: "line", lineAndroid: "line", fbIos: "facebook", fbAndroid: "facebook", msgIos: "messenger", msgAndroid: "messenger",
  igIos: "instagram", igAndroid: "instagram", tiktokIos: "tiktok", tiktokAndroid: "tiktok" };
const NORMAL = ["safari", "chromeIos", "chromeAndroid", "samsung", "chromeLinux", "firefoxLinux", "macSafari", "edgeWin", "playwrightWebkit"];

const THAI = /[฀-๿]/, CJK = /[一-鿿]/;
const RAW_CODE = /\b(NotAllowed|NotFound|NotReadable|Overconstrained|Security|Abort|PermissionDenied)Error\b|DOMException/;
// the refusal-notice patterns of lensiq-camhelp.js and tests/e2e/iphone-pages-webkit.e2e.mjs (camera word AND permission word)
const NOTICE = [[/กล้อง/, /อนุญาต|สิทธิ์|ถูกปฏิเสธ/], [/camera/i, /permission|allow|denied|blocked/i], [/摄像头|相机|镜头/, /权限|允许|拒绝/]];
const isNotice = t => NOTICE.some(p => p[0].test(t) && p[1].test(t));
const LANGS = ["th", "en", "zh"];

test("C1 in-app browser detection from the user agent (pure)", () => {
  for (const [k, app] of Object.entries(APP)) assert.equal(G.inApp(UA[k]), app, k);
  for (const k of NORMAL) assert.equal(G.inApp(UA[k]), null, k + " is a normal browser");
  for (const x of ["", undefined, null, 42, "Linux/5.0", "Online/1.0", "Lineage OS"]) assert.equal(G.inApp(/** @type {any} */ (x)), null, String(x));
  assert.equal(G.platformOf(UA.lineIos), "ios");
  assert.equal(G.platformOf(UA.fbAndroid), "android");
  assert.equal(G.platformOf(UA.edgeWin), "other");
  assert.equal(G.platformOf(""), "other");
});

test("C2 LINE: openExternalBrowser=1 added once, query and #hash kept", () => {
  const P = "https://anirut77.github.io/lensiq/faceread.html";
  assert.equal(G.withExternal(P), P + "?openExternalBrowser=1");
  assert.equal(G.withExternal(P + "?lang=en"), P + "?lang=en&openExternalBrowser=1");
  assert.equal(G.withExternal(P + "?lang=en#cam"), P + "?lang=en&openExternalBrowser=1#cam");
  assert.equal(G.withExternal(P + "#cam"), P + "?openExternalBrowser=1#cam");
  assert.equal(G.withExternal(P + "?"), P + "?openExternalBrowser=1");
  for (const u of [P + "?openExternalBrowser=1", P + "?lang=zh&openExternalBrowser=1#x"]) assert.equal(G.withExternal(u), u, "already there: unchanged");
  assert.equal(G.withExternal(P + "?openExternalBrowser=0"), P + "?openExternalBrowser=1", "a 0 value is replaced by 1");
  assert.equal(G.withExternal(P + "?a=1&openExternalBrowser=0#h"), P + "?a=1&openExternalBrowser=1#h");
  assert.equal(G.withExternal(G.withExternal(P + "?a=1")), P + "?a=1&openExternalBrowser=1", "idempotent");
});

test("C3 getUserMedia error -> next-step kind", () => {
  const e = n => Object.assign(new Error("x"), { name: n });
  for (const n of ["NotAllowedError", "PermissionDeniedError", "SecurityError"]) assert.equal(G.errorKind(e(n)), "denied", n);
  for (const n of ["NotFoundError", "DevicesNotFoundError"]) assert.equal(G.errorKind(e(n)), "notfound", n);
  for (const n of ["NotReadableError", "TrackStartError", "AbortError"]) assert.equal(G.errorKind(e(n)), "busy", n);
  for (const n of ["OverconstrainedError", "TypeError", "Error", ""]) assert.equal(G.errorKind(e(n)), "", n + ": not mapped");
  assert.equal(G.errorKind("NotFoundError"), "notfound", "a bare name works too");
  assert.equal(G.errorKind(null), "");
  assert.equal(G.errorKind(undefined), "");
});

test("C4 box texts: TH owner wording, proper EN / ZH, no raw code, never a refusal notice", () => {
  const T = G.TEXT;
  assert.deepEqual(Object.keys(T).sort(), LANGS.slice().sort());
  const keys = ["inapp", "inappMore", "copy", "copied", "copyManual", "line", "close", "notfound", "busy"];
  for (const l of LANGS) for (const k of keys) assert.ok(typeof T[l][k] === "string" && T[l][k].trim().length >= 2, `${l}.${k}`);
  assert.match(T.th.inapp, /เปิดในแอปนี้ใช้กล้องไม่ได้/, "owner wording (TH)");
  assert.match(T.th.inapp, /⋯/);
  assert.match(T.th.inapp, /เปิดใน Safari\/Chrome/);
  assert.match(T.en.inapp, /⋯/); assert.match(T.zh.inapp, /⋯/);
  assert.match(T.en.inapp, /Safari/); assert.match(T.en.inapp, /Chrome/);
  assert.match(T.zh.inapp, /Safari/); assert.match(T.zh.inapp, /Chrome/);
  assert.match(T.en.busy, /close/i); assert.match(T.en.busy, /other app/i);
  assert.match(T.en.notfound, /no camera/i);
  assert.match(T.th.busy, /ปิด/); assert.match(T.th.notfound, /ไม่พบกล้อง/);
  assert.match(T.zh.busy, /关闭/); assert.match(T.zh.notfound, /没有找到|未找到/);
  assert.match(T.en.line, /browser/i); assert.match(T.zh.line, /浏览器/); assert.match(T.th.line, /เบราว์เซอร์/);
  for (const l of LANGS) for (const k of keys) {
    const t = T[l][k];
    assert.doesNotMatch(t, RAW_CODE, `${l}.${k}: no raw error code`);
    assert.ok(!isNotice(t), `${l}.${k} reads as a refusal notice: "${t}"`);
    assert.doesNotMatch(t, /\d{3}[- ]?\d{3}[- ]?\d{3,4}/, `${l}.${k}: no phone-shaped digits`);
    if (l !== "th") assert.doesNotMatch(t, THAI, `${l}.${k}: no Thai`);
    if (l === "zh" && t.length > 6) assert.match(t, CJK, `zh.${k} is Chinese`);
    if (l === "th" && k !== "close" && t.length > 6) assert.match(t, THAI, `th.${k} is Thai`);
    if (l === "en") assert.doesNotMatch(t, CJK, `en.${k}`);
  }
  for (const l of LANGS) {
    assert.ok(!isNotice(T[l].inapp + " " + T[l].inappMore), `${l}: whole in-app box is not a refusal notice`);
    for (const k of ["notfound", "busy"]) assert.ok(!isNotice(T[l][k]), `${l}.${k}`);
  }
});

test("C5 box model: in-app -> copy link (+ LINE button only in LINE); errors -> one next step", () => {
  for (const l of LANGS) {
    for (const k of Object.keys(APP)) {
      const m = G.model("inapp", l, UA[k]);
      assert.equal(m.kind, "inapp");
      assert.equal(m.title, G.TEXT[l].inapp, `${l} ${k} title`);
      assert.deepEqual(m.lines, [G.TEXT[l].inappMore]);
      assert.deepEqual(m.buttons.map(b => b.act), APP[k] === "line" ? ["copy", "line"] : ["copy"], `${l} ${k} buttons`);
      for (const b of m.buttons) assert.equal(b.label, G.TEXT[l][b.act]);
      assert.equal(m.close, G.TEXT[l].close);
    }
    for (const kind of ["notfound", "busy"]) {
      const m = G.model(kind, l, UA.safari);
      assert.equal(m.kind, kind); assert.equal(m.title, G.TEXT[l][kind]); assert.deepEqual(m.buttons, []); assert.deepEqual(m.lines, []);
    }
    assert.equal(G.model("denied", l, UA.safari), null, "denied: lensiq-camhelp.js gives the steps in the page's own notice");
    assert.equal(G.model("", l, UA.safari), null);
  }
  assert.equal(G.model("busy", "en-US", UA.safari).title, G.TEXT.en.busy, "en-US -> en");
  assert.equal(G.model("busy", "zh-CN", UA.safari).title, G.TEXT.zh.busy, "zh-CN -> zh");
  assert.equal(G.model("busy", "fr", UA.safari).title, G.TEXT.th.busy, "unknown -> Thai (site default)");
});

/** a bare browser-like global for running a page script in node:vm */
function env(ua, gum, extra) {
  const added = [];
  const el = () => ({ style: {}, setAttribute() {}, appendChild() {}, addEventListener() {} });
  const head = { appendChild: s => { added.push(s.src); return s; } };
  const document = { head, documentElement: head, body: null, readyState: "complete", createElement: el,
    querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, getElementById: () => null };
  const navigator = { userAgent: ua };
  if (gum) navigator.mediaDevices = { getUserMedia: gum };
  const win = Object.assign({ document, navigator, console: { info() {}, error() {}, warn() {}, log() {} }, setTimeout, clearTimeout,
    Promise, Error, Map, Set, location: { href: "https://example.test/x.html", search: "" } }, extra || {});
  win.window = win; win.globalThis = win;
  return { win, added };
}
const run = (f, e) => vm.runInNewContext(read(f), e.win, { filename: f });
const reject = n => () => Promise.reject(Object.assign(new Error("x"), { name: n }));
const GUARD = /^lensiq-camguard\.js(\?v=\d+)?$/, HELP = /^lensiq-camhelp\.js(\?v=\d+)?$/;
const tick = () => new Promise(r => setTimeout(r, 20));

test("C7 wiring: the guard is loaded on demand by lensiq-camera.js and lensiq-camhelp.js", async () => {
  for (const f of ["lensiq-camera.js", "lensiq-camhelp.js"]) {
    for (const k of Object.keys(APP)) {
      const e = env(UA[k], () => Promise.resolve({}));
      run(f, e);
      assert.equal(e.added.filter(s => GUARD.test(s)).length, 1, `${f} ${k}: guard loaded once at load`);
    }
    for (const k of NORMAL) {
      const e = env(UA[k], () => Promise.resolve({}));
      run(f, e);
      assert.deepEqual(e.added, [], `${f} ${k}: nothing loaded in a normal browser`);
    }
    for (const n of ["NotFoundError", "NotReadableError"]) {
      const e = env(UA.safari, reject(n));
      run(f, e);
      await e.win.navigator.mediaDevices.getUserMedia({ video: true }).then(() => assert.fail("must reject"), x => assert.equal(x.name, n, "error passed on"));
      await tick();
      assert.equal(e.added.filter(s => GUARD.test(s)).length, 1, `${f} ${n}: guard loaded`);
      assert.equal(e.win.__lqCamGuardErr, n === "NotFoundError" ? "notfound" : "busy", `${f} ${n}: kind handed over`);
      await e.win.navigator.mediaDevices.getUserMedia({ video: true }).catch(() => {});
      await tick();
      assert.equal(e.added.filter(s => GUARD.test(s)).length, 1, `${f} ${n}: loaded once only`);
    }
    {
      const e = env(UA.safari, reject("NotAllowedError"));
      run(f, e);
      await e.win.navigator.mediaDevices.getUserMedia({ video: true }).catch(() => {});
      await tick();
      assert.equal(e.added.filter(s => GUARD.test(s)).length, 0, `${f}: a refusal does not load the guard (lensiq-camhelp.js covers it)`);
      if (f === "lensiq-camera.js") assert.equal(e.added.filter(s => HELP.test(s)).length, 1, "a refusal still loads lensiq-camhelp.js");
    }
    {
      const e = env(UA.safari, reject("NotFoundError"), { LQDemo: { on: true } });
      run(f, e);
      await e.win.navigator.mediaDevices.getUserMedia({ video: true }).catch(() => {});
      await tick();
      assert.equal(e.added.filter(s => GUARD.test(s)).length, 0, `${f}: demo mode gets no box`);
    }
    {
      // guard already there: errors and a later success go straight to it
      const calls = [];
      let fail = true;
      const e = env(UA.safari, () => fail ? Promise.reject(Object.assign(new Error("x"), { name: "NotReadableError" })) : Promise.resolve({ id: 1 }),
        { LQCamGuard: { showError: k => calls.push("show:" + k), clearError: () => calls.push("clear"), showInApp() {} } });
      run(f, e);
      await e.win.navigator.mediaDevices.getUserMedia({ video: true }).catch(() => {});
      fail = false;
      const s = await e.win.navigator.mediaDevices.getUserMedia({ video: true });
      assert.deepEqual(s, { id: 1 }, "stream passed on");
      assert.deepEqual(calls, ["show:busy", "clear"], `${f}: show then clear`);
      assert.deepEqual(e.added.filter(x => GUARD.test(x)), [], `${f}: not loaded twice`);
    }
    {
      // success before the guard finished loading: nothing left to show
      let fail = true;
      const e = env(UA.safari, () => fail ? Promise.reject(Object.assign(new Error("x"), { name: "NotFoundError" })) : Promise.resolve({}));
      run(f, e);
      await e.win.navigator.mediaDevices.getUserMedia({ video: true }).catch(() => {});
      await tick();
      assert.equal(e.win.__lqCamGuardErr, "notfound");
      fail = false;
      await e.win.navigator.mediaDevices.getUserMedia({ video: true });
      assert.equal(e.win.__lqCamGuardErr, "", `${f}: a later success clears the pending kind`);
    }
  }
  {
    // an in-app webview without navigator.mediaDevices still gets the box (lensiq-camera.js)
    const e = env(UA.lineIos, null);
    run("lensiq-camera.js", e);
    assert.equal(e.added.filter(s => GUARD.test(s)).length, 1, "no mediaDevices + LINE: guard loaded");
  }
  {
    // lensiq-camera.js and lensiq-camhelp.js on one page (exam-hall): still one load
    const e = env(UA.fbIos, () => Promise.resolve({}));
    run("lensiq-camera.js", e); run("lensiq-camhelp.js", e);
    assert.equal(e.added.filter(s => GUARD.test(s)).length, 1, "one guard load per page");
  }
  // one guard version everywhere it is named
  const vers = new Set();
  for (const f of ["lensiq-camera.js", "lensiq-camhelp.js"]) for (const m of read(f).matchAll(/lensiq-camguard\.js\?v=(\d+)/g)) vers.add(m[1]);
  assert.equal(vers.size, 1, "one lensiq-camguard.js ?v= in the loaders: " + [...vers]);
});

test("C6 denied: the help steps also give the Android Chrome path; iPhone steps kept", () => {
  const e = env(UA.safari, () => Promise.resolve({}));
  run("lensiq-camhelp.js", e);
  const H = e.win.LQCamHelp.HELP;
  const ANDROID = { th: [/Android/, /Chrome/, /แม่กุญแจ/, /สิทธิ์/, /กล้อง/], en: [/Android/, /Chrome/, /lock/i, /Permissions/, /Camera/], zh: [/Android/, /Chrome/, /锁/, /权限/, /相机/] };
  const IOS_FALLBACK = { th: /การตั้งค่า\s*>\s*แอป\s*>\s*Safari\s*>\s*กล้อง\s*>\s*อนุญาต/, en: /Settings\s*>\s*Apps\s*>\s*Safari\s*>\s*Camera\s*>\s*Allow/i,
    zh: /设置\s*>\s*(?:App|应用)\s*>\s*Safari\s*>\s*相机\s*>\s*允许/ };
  const FIRST = { th: /^แตะชื่อหน้าด้านบนสุด/, en: /^Tap the page title at the very top/i, zh: /^点按最上方的页面标题/ };
  const LABEL = { th: "วิธีเปิดสิทธิ์กล้อง", en: "How to allow the camera", zh: "如何允许使用相机" };
  for (const l of LANGS) {
    assert.equal(H[l].link, LABEL[l]);
    assert.match(H[l].steps[0], FIRST[l], l + " step 1 unchanged");
    assert.ok(H[l].steps.some(s => IOS_FALLBACK[l].test(s)), l + " iPhone Settings fallback kept");
    assert.ok(H[l].steps.some(s => /Website Settings|การตั้งค่าเว็บไซต์|网站设置/.test(s)), l + " aA > Website Settings kept");
    const a = H[l].steps.filter(s => ANDROID[l].every(r => r.test(s)));
    assert.equal(a.length, 1, l + ": one Android Chrome step");
    assert.ok(H[l].steps.indexOf(a[0]) > H[l].steps.findIndex(s => IOS_FALLBACK[l].test(s)), l + ": after the iPhone steps");
    for (const s of H[l].steps) {
      assert.doesNotMatch(s, RAW_CODE);
      if (l !== "th") assert.doesNotMatch(s, THAI, l + ": " + s);
    }
  }
});

test("C8 the guard file: no network, no storage, in the page flow, hides nothing; no page loads it directly", () => {
  const src = read("lensiq-camguard.js");
  for (const re of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /\bimport\s*\(/, /localStorage/, /sessionStorage/,
    /indexedDB/, /document\.cookie/, /https?:\/\/(?!www\.w3\.org)/]) assert.doesNotMatch(src, re, "no network / storage: " + re);
  assert.doesNotMatch(src, /position\s*[:=]\s*["']?(fixed|absolute|sticky)/, "the box is in the page flow, never over the upload path");
  assert.doesNotMatch(src, /\.hidden\s*=\s*true|setAttribute\(\s*["']hidden|display\s*=\s*["']none/, "hides nothing of the page");
  assert.doesNotMatch(src, /getUserMedia/, "never asks for the camera itself");
  assert.match(src, /lq-camguard/, "own class");
  assert.doesNotMatch(src, /class(Name)?\s*=\s*["'][^"']*lq-camhelp/, "not .lq-camhelp (lensiq-camhelp.js removes those)");
  for (const f of fs.readdirSync(ROOT).filter(n => n.endsWith(".html"))) assert.doesNotMatch(read(f), /lensiq-camguard/, f + ": loaded on demand only");
  // node: pure helpers only, nothing touched
  const e = { module: { exports: {} } }; e.globalThis = e;
  vm.runInNewContext(src, e);
  assert.equal(typeof e.module.exports.inApp, "function");
});

test("C9 docs/TESTER-LINKS.md: shared tester links open outside LINE", () => {
  const d = read("docs/TESTER-LINKS.md");
  assert.match(d, /openExternalBrowser=1/);
  assert.match(d, /&openExternalBrowser=1/, "the & form for a link that already has a query");
  assert.match(d, /\?openExternalBrowser=1/, "the ? form for a link without one");
  assert.match(d, /LINE/);
  assert.match(d, /Facebook|Messenger|Instagram/);
  assert.match(d, /Safari/); assert.match(d, /Chrome/);
  assert.doesNotMatch(d, /\d{3}[- ]?\d{3}[- ]?\d{4}/, "no phone-shaped digits");
});
