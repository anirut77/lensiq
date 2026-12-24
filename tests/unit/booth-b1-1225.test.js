"use strict";
// tests/unit/booth-b1-1225.test.js — FIXED TEST SET, slot booth B1 (owner entry 211 backlog: "booth operator screen polish; print-card
// templates for booth"). Written and locked (evals-locks/booth-b1-1225.sha256) BEFORE pay-booth.js / pay-booth.css / tools/booth-cards.mjs
// exist. Synthetic values only, built at run time; no real price, PromptPay ID, PIN or address.
//   N1 switch: LENSIQ_BOOTH_PANEL ships OFF; the panel needs the literal true, the pay switch AND a booth address (own, referrer, shared device)
//   N2 stateOf: choose / stop / pay / pin / check / done; a slip unlock is "check" (money not verified), never "done"
//   N3 texts: the same keys in TH / EN / ZH, no Thai in en / zh, no claim that the money arrived, no guarantee wording
//   N4 source: the panel never touches the unlock store, the PIN value, prices or the network; pay/index.html loads it last; no reading
//      page, nav, sw or lensiq-config.js names it
//   K1 the cards: three cards (price A5, take-home A6, staff A5), TH + EN + ZH on each, page size set, self-contained (no URL loaded)
//   K2 price card: launch prices from the owner values, unset packages left out, disabled keys never shown, static PromptPay QR = the
//      owner's ID with no amount; VAT note only when decided
//   K3 missing values: placeholder text, DRAFT mark, no QR
//   K4 the staff PIN is in no card and in no log line; the full PromptPay ID is in no text and in no log line
//   K5 --sample: SAMPLE mark on every card, the QR is not a payment QR, the owner's file is not read
//   K6 the online address: https only, no user / query / hash; without one a placeholder and no QR
//   K7 the CLI: --out needed; never inside the repo (also through a link) and never a built site; a tracked values file is refused
//   K8 git hygiene: no pii-scan finding, no long digit run, no price number in the new files; nothing new is published but the two pay files
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const B = () => require("../../pay-booth.js");
const tool = () => import("../../tools/booth-cards.mjs");
const PP = require("../../lensiq-promptpay.js");
const LANGS = ["th", "en", "zh"];
const THAI = /[\u0E00-\u0E7F]/, HAN = /[\u4E00-\u9FFF]/;

// synthetic national-ID-shaped target built at run time (never a literal), as in pay-s61-1223
function syntheticId() {
  const body = "12345" + "67890" + "12";
  let s = 0; for (let i = 0; i < 12; i++) s += +body[i] * (13 - i);
  return body + ((11 - (s % 11)) % 10);
}
const synthPin = () => ["pin", "cards", "b1"].join("-");
const values = o => Object.assign({ promptpayId: syntheticId(), staffPin: synthPin(), vatIncluded: null,
  prices: { "single-topic": 11, "full-system": 22.5, "bundle-3": null, couple: 44, tourist: null, membership: null } }, o || {});
/** visible text of a card (tags, style and script content out) */
const words = h => h.replace(/<(style|script|title)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const win = (o, search, ref) => Object.assign({ location: { search: search || "", origin: "https://x.test" }, document: { referrer: ref || "" } }, o);

test("N1 the panel ships OFF and needs its own switch, the pay switch and a booth address", () => {
  const P = B(), on = { LENSIQ_BOOTH_PANEL: true, LENSIQ_PAY_ON: true };
  assert.equal(P.active(win({ LENSIQ_PAY_ON: true }, "?booth")), false, "shipped default: off");
  assert.equal(P.active(win(on, "?booth")), true);
  assert.equal(P.active(win(on, "?lang=en&kiosk=1")), true);
  assert.equal(P.active(win({ LENSIQ_BOOTH_PANEL: true }, "?booth")), false, "pay switch off: nothing");
  for (const v of [1, "true", "on", {}, null]) {
    assert.equal(P.active(win({ LENSIQ_BOOTH_PANEL: v, LENSIQ_PAY_ON: true }, "?booth")), false, "panel " + String(v));
    assert.equal(P.active(win({ LENSIQ_BOOTH_PANEL: true, LENSIQ_PAY_ON: v }, "?booth")), false, "pay " + String(v));
  }
  assert.equal(P.active(win(on, "?lang=th")), false, "a customer's own phone never shows the staff panel");
  assert.equal(P.active(win(on, "?boothless=1")), false);
  assert.equal(P.active(win(on, "", "https://x.test/tarot.html?booth&lang=th")), true, "opened from a booth reading page");
  assert.equal(P.active(win(on, "", "https://x.test/tarot.html?lang=th")), false);
  assert.equal(P.active(win(on, "", "https://other.test/a.html?booth")), false, "another site's address does not count");
  assert.equal(P.active(win(Object.assign({ LENSIQ_SHARED_DEVICE: true }, on), "")), true);
  assert.equal(P.active(null), false); assert.equal(P.active({}), false);
});

test("N2 stateOf: what the page shows -> one status", () => {
  const S = B().stateOf;
  assert.equal(S({}), "choose");
  assert.equal(S({ plan: "full", notReady: true }), "stop");
  assert.equal(S({ plan: "full", noPath: true }), "stop");
  assert.equal(S({ plan: "full" }), "pay");
  assert.equal(S({ plan: "full", staff: true }), "pay");
  assert.equal(S({ plan: "full", staff: true, pin: true }), "pin");
  assert.equal(S({ plan: "full", unlocked: true }), "done");
  assert.equal(S({ plan: "full", unlocked: true, slip: true }), "check", "a slip is not a bank check");
  assert.equal(S({ unlocked: true }), "choose", "no reading chosen");
});

test("N3 texts: same keys, clean languages, honest wording", () => {
  const T = B().TEXT, keys = Object.keys(T.th).sort();
  assert.deepEqual(Object.keys(T).sort(), ["en", "th", "zh"]);
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(T[l]).sort(), keys, l);
    for (const k of keys) assert.ok(String(T[l][k]).trim().length > 0, l + "." + k);
  }
  for (const s of ["choose", "stop", "pay", "pin", "check", "done"]) for (const p of ["s_", "n_"]) assert.ok(keys.includes(p + s), p + s);
  for (const k of keys) {
    assert.ok(THAI.test(T.th[k]), "Thai: " + k); assert.ok(HAN.test(T.zh[k]), "zh: " + k);
    assert.ok(!THAI.test(T.en[k] + T.zh[k]), "no Thai in en / zh: " + k);
  }
  const all = LANGS.map(l => Object.values(T[l]).join(" ")).join(" ");
  assert.ok(!/รับประกัน|guarantee|保证|payment received|เงินเข้าแล้ว|已到账/i.test(all), "never says the money arrived");
  assert.match(T.en.n_check, /bank app/i); assert.match(T.en.n_pay, /bank app/i);
  assert.match(T.th.n_check, /แอปธนาคาร/); assert.match(T.zh.n_check, /银行/);
});

test("N4 source: a view only; loaded last by the pay page and by nothing else", () => {
  const js = strip(read("pay-booth.js"));
  for (const re of [/localStorage|sessionStorage|document\.cookie/, /lq-pay/, /\bunlock\s*\(|slipUnlock\s*\(|revoke\s*\(|makeStore/, /STAFF_PIN|LENSIQ_PRICES|PROMPTPAY_ID/,
    /\.value\b/, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|https?:\/\/|new Image\b|\.src\s*=/, /innerHTML|insertAdjacentHTML/])
    assert.ok(!re.test(js), "pay-booth.js must not match " + re);
  assert.match(js, /LENSIQ_BOOTH_PANEL\s*===\s*true/);
  assert.ok(!/LENSIQ_BOOTH_PANEL\s*=\s*true/.test(js), "never turns itself on");
  const html = read("pay/index.html"), order = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  assert.match(order[order.length - 1], /^\.\.\/pay-booth\.js\?v=\d+$/, "last script");
  assert.match(order[order.length - 2], /^\.\.\/pay\.js\?v=\d+$/);
  assert.ok(!/pay-booth\.css/.test(html), "the style loads only with the panel on");
  assert.ok(!THAI.test(html));
  const rest = fs.readdirSync(ROOT).filter(f => /\.(html|js)$/.test(f) && f !== "pay-booth.js");
  for (const f of rest) assert.ok(!/pay-booth|LENSIQ_BOOTH_PANEL/.test(read(f)), f + " does not name the panel");
  assert.ok(!/@import|url\(/.test(read("pay-booth.css")), "the style loads nothing");
});

test("K1 three cards, three languages, page size, self-contained", async () => {
  const { buildCards } = await tool();
  const cards = buildCards(values(), { onlineUrl: "https://home.example/" });
  assert.deepEqual(cards.map(c => [c.name, c.size]), [["price-qr", "A5"], ["take-home", "A6"], ["staff", "A5"]]);
  for (const c of cards) {
    const w = words(c.html);
    assert.match(c.html, /^<!doctype html>/i); assert.match(c.html, /<html lang="th">/); assert.match(c.html, /<meta charset="utf-8">/);
    // relock1: millimetres (CSS has no paper name "A6": Chrome then prints on Letter); the PDF size itself is checked in e2e S5
    assert.ok(c.html.includes(`@page{size:${{ A5: "148mm 210mm", A6: "105mm 148mm" }[c.size]};margin:0}`), c.name + " page size");
    assert.ok(THAI.test(w) && HAN.test(w) && /[A-Za-z]{4}/.test(w), c.name + ": TH + EN + ZH");
    assert.match(c.html, /lang="en"/); assert.match(c.html, /lang="zh-Hans"/);
    for (const m of c.html.matchAll(/(?:src|href)=["']([^"']*)|url\(([^)]*)\)/g)) assert.match(m[1] || m[2] || "", /^data:/, c.name + " loads nothing");
    assert.ok(!/<script|@import/i.test(c.html), c.name + ": no script");
    assert.ok(!/รับประกัน|guarantee|保证|แม่นยำ|100\s*%/i.test(w), c.name + ": no claim");
    assert.ok(!/ตัวอย่าง|SAMPLE|DRAFT|PLACEHOLDER/.test(w), c.name + ": complete values, no mark");
  }
  assert.ok(words(cards[1].html).includes("ดูต่อที่บ้าน"));
});

test("K2 price card: owner prices, unset left out, disabled never shown, static QR", async () => {
  const { buildCards, priceQrText } = await tool();
  const id = syntheticId(), card = o => words(buildCards(values(o), {})[0].html);
  const w = card();
  assert.match(w, /(?<![\d.])11 บาท/); assert.match(w, /22\.50 บาท/); assert.match(w, /(?<![\d.])44 บาท/);
  for (const n of ["ดูเชิงลึก 1 หัวข้อ", "One topic in depth", "单一主题深入解读", "ดูครบทั้งศาสตร์", "ดูคู่"]) assert.ok(w.includes(n), n);
  for (const n of ["ชุด 3 ศาสตร์", "Visitor reading", "สมาชิกรายเดือน", "Monthly membership", "ราคายังไม่กำหนด"]) assert.ok(!w.includes(n), "not on the card: " + n);
  const p = PP.parse(priceQrText(values()));
  assert.equal(p.ok, true); assert.equal(p.crcOk, true); assert.equal(p.amount, null, "the payer types the amount"); assert.equal(p.target, id);
  assert.equal(p.tags["01"], "11", "a reusable QR");
  assert.ok(buildCards(values(), {})[0].html.includes("<svg"), "QR drawn");
  assert.ok(!/VAT/.test(w), "VAT not decided: nothing said");
  assert.match(card({ vatIncluded: true }), /รวม VAT แล้ว/); assert.match(card({ vatIncluded: false }), /ยังไม่รวม VAT/);
  assert.match(w, /ตรวจชื่อบัญชี/); assert.match(w, /[Cc]heck the account name/);
});

test("K3 missing values: placeholder text, DRAFT mark, no QR", async () => {
  const { buildCards, priceQrText } = await tool();
  const tpl = JSON.parse(read("owner-values.template.json"));
  const c = buildCards(tpl, {}), w = words(c[0].html);
  assert.equal(priceQrText(tpl), null);
  assert.ok(w.includes("ราคายังไม่กำหนด") && w.includes("DRAFT") && w.includes("PROMPTPAY_ID_PLACEHOLDER"));
  assert.ok(!/data-qr/.test(c[0].html), "no QR from a placeholder");
  assert.ok(!/\d+(\.\d+)? บาท/.test(w), "no invented price");
  assert.match(words(buildCards(values({ promptpayId: "PROMPTPAY_ID_PLACEHOLDER" }), {})[0].html), /DRAFT/);
  assert.match(words(buildCards(values({ prices: {} }), {})[0].html), /DRAFT/);
});

test("K4 the PIN and the full ID never appear in a card's text or in the log", async () => {
  const { buildCards, main } = await tool(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lq-b1-"));
  try {
    for (const c of buildCards(values(), { onlineUrl: "https://home.example/" })) {
      assert.ok(!c.html.includes(synthPin()), c.name + ": no PIN"); assert.ok(!c.html.includes(syntheticId()), c.name + ": no full ID in the text");
    }
    const f = path.join(tmp, "values.json"), out = path.join(tmp, "out"), log = [];
    fs.writeFileSync(f, JSON.stringify(values()));
    assert.equal(await main(["--file", f, "--out", out, "--no-pdf"], { log: s => log.push(s), env: {} }), 0, log.join("\n"));
    assert.deepEqual(fs.readdirSync(out).sort(), ["price-qr-A5.html", "staff-A5.html", "take-home-A6.html"]);
    const t = log.join("\n");
    for (const v of [synthPin(), syntheticId(), "22.5"]) assert.ok(!t.includes(v), "a value was printed");
    assert.match(t, /bundle-3/, "says which packages were left out");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("K5 --sample: marked on every card, not a payment QR, never reads the owner's values", async () => {
  const { buildCards, sampleValues, sampleOptions, priceQrText, main } = await tool();
  const cards = buildCards(sampleValues(), sampleOptions());
  for (const c of cards) assert.match(words(c.html), /ตัวอย่าง.*SAMPLE/, c.name + " is marked");
  assert.equal(PP.parse(priceQrText(sampleValues(), sampleOptions())).ok, false, "a sample QR can never take a payment");
  assert.equal(PP.validTarget(String(sampleValues().promptpayId)), false);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lq-b1-"));
  try {
    const log = [], o = { log: s => log.push(s), env: {} };
    assert.equal(await main(["--sample", "--no-pdf", "--out", path.join(tmp, "s")], o), 0, log.join("\n"));
    assert.equal(fs.readdirSync(path.join(tmp, "s")).length, 3);
    assert.notEqual(await main(["--sample", "--file", path.join(tmp, "v.json"), "--no-pdf", "--out", path.join(tmp, "t")], o), 0, "--sample with a values file is refused");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("K6 the online address: https only, nothing personal in it; none = placeholder and no QR", async () => {
  const { buildCards, onlineUrl } = await tool();
  assert.equal(onlineUrl("https://home.example"), "https://home.example/");
  assert.equal(onlineUrl("https://home.example/a/tarot.html"), "https://home.example/a/tarot.html");
  for (const bad of ["http://home.example/", "home.example", "javascript:alert(1)", "https://u:p@home.example/", "https://home.example/?booth", "https://home.example/#x", "", null, undefined])
    assert.equal(onlineUrl(bad), null, String(bad));
  const none = buildCards(values(), {})[1].html;
  assert.ok(!/data-qr/.test(none)); assert.match(words(none), /ONLINE_URL_PLACEHOLDER/); assert.match(words(none), /DRAFT/);
  const yes = buildCards(values(), { onlineUrl: "https://home.example/" })[1].html;
  assert.match(yes, /data-qr/); assert.match(words(yes), /home\.example/);
  assert.match(words(yes), /เริ่มใหม่/, "says that nothing is carried over from the booth");
});

test("K7 the CLI: --out needed, never the repo or a built site, a tracked values file refused", async () => {
  const { main } = await tool(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lq-b1-"));
  try {
    const run = async a => { const log = []; return { code: await main(a, { log: s => log.push(s), env: {} }), log: log.join("\n") }; };
    const f = path.join(tmp, "values.json"); fs.writeFileSync(f, JSON.stringify(values()));
    assert.notEqual((await run(["--file", f, "--no-pdf"])).code, 0, "--out needed");
    for (const d of [ROOT, path.join(ROOT, "_site"), path.join(ROOT, "booth-cards-out"), path.join(ROOT, "docs", "x", "y")]) {
      assert.equal((await run(["--file", f, "--no-pdf", "--out", d])).code, 1, d);
      if (!/^docs$|_site$/.test(path.basename(d)) && d !== ROOT) assert.equal(fs.existsSync(d), false, "nothing made in the repo");
    }
    const link = path.join(tmp, "link"); fs.symlinkSync(ROOT, link);
    assert.equal((await run(["--file", f, "--no-pdf", "--out", path.join(link, "cards")])).code, 1, "through a link");
    const site = path.join(tmp, "site"); fs.mkdirSync(site); fs.writeFileSync(path.join(site, "lensiq-owner-values.js"), "");
    assert.equal((await run(["--file", f, "--no-pdf", "--out", site])).code, 1, "a built site");
    assert.equal((await run(["--file", f, "--no-pdf", "--out", path.join(site, "cards")])).code, 1, "a folder in a built site");
    assert.equal((await run(["--file", path.join(ROOT, "owner-values.template.json"), "--no-pdf", "--out", path.join(tmp, "o")])).code, 1, "tracked values file");
    fs.writeFileSync(f, JSON.stringify({ prices: { membership: 9 } }));
    assert.equal((await run(["--file", f, "--no-pdf", "--out", path.join(tmp, "o")])).code, 1, "invalid values");
    fs.writeFileSync(f, "{bad"); assert.equal((await run(["--file", f, "--no-pdf", "--out", path.join(tmp, "o")])).code, 1);
    assert.equal((await run(["--file", path.join(tmp, "none.json"), "--no-pdf", "--out", path.join(tmp, "o")])).code, 1);
    fs.writeFileSync(f, JSON.stringify(values()));
    assert.equal((await run(["--file", f, "--no-pdf", "--online-url", "http://home.example/", "--out", path.join(tmp, "o")])).code, 1, "bad address");
    assert.equal((await run(["--nope", "--no-pdf", "--out", path.join(tmp, "o")])).code, 2, "unknown option");
    assert.equal(fs.existsSync(path.join(tmp, "o")), false, "a refused run writes nothing");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("K8 git hygiene: no finding, no long digit run; only the two pay files are published", async () => {
  const { scanText } = await import("../../tools/pii-scan.mjs");
  for (const f of ["pay-booth.js", "pay-booth.css", "tools/booth-cards.mjs", "tests/unit/booth-b1-1225.test.js", "tests/e2e/booth-b1-1225.e2e.mjs"]) {
    const s = read(f);
    assert.deepEqual(scanText(s, f).map(h => h.type + " line " + h.line), [], f);
    assert.ok(!/\d{9,}/.test(s), f + ": no long digit run");
  }
  const { ALLOW } = await import("../../tools/build-site.mjs"), pub = f => ALLOW.some(re => re.test(f));
  assert.equal(pub("pay-booth.js"), true); assert.equal(pub("pay-booth.css"), true); assert.equal(pub("tools/booth-cards.mjs"), false);
  assert.match(read("docs/OWNER-VALUES.md"), /tools\/booth-cards\.mjs/); assert.match(read("docs/CONFIG-NOTES.md"), /LENSIQ_BOOTH_PANEL/);
});
