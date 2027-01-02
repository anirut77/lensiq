// RE-LOCK relock182 (2027-01-02, lane fix2 integ-train-seo6-0102, owner approval 2 Jan 2027):
//   merge of the SEO train onto stack2 (relock165 nav.js pin + relock177 legal.js ?v=8); value-only, no assertion changed.
// RE-LOCK relock165 (2027-01-02, lane SEO integ-train-seo5-0102, OWNER ORDER: merge train, SEO on top of the golive stack): value-only re-pin caused by the stack combination:
//   nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages in nav.js VISIBILITY, SEO P1, owner-approved 31 Dec); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/legal-draft-0101/relock165/REASON.txt
// RE-LOCK relock150 (2027-01-02, lane h9 integ-golive-h9-0102, owner approval 2 Jan PARKED 251): L9 "H9 stays parked" (legal.js has no H9 code) becomes "H9 acts only behind
//   the literal LENSIQ_FORTUNE_PAID === true": the approved H9 code now lives in legal.js. All other L9 pins unchanged.
//   ~/LENSIQ-field/evals/legal-draft-0101/relock150/REASON.txt
// RE-LOCK relock130 (2027-01-01, lane legal integ-golive-legal-0101, before the first push): scope corrections of the lane's own new test, no existing test touched: the TH draft
//   wording is the allowed banner "ฉบับร่าง — รอทนายความตรวจทาน" (accuracy-removal-223 bans "รอทนาย" elsewhere); help.html keeps its byte budget, so it links to terms 9.3
//   for the channel (no contact span, no owner-values file there); the owner-values template stays unchanged (golive-g2 G4 pins its keys); long lines are wrapped.
//   ~/LENSIQ-field/evals/legal-draft-0101/relock130/REASON.txt
"use strict";
// tests/unit/legal-draft-0101.test.js — FIXED TEST SET, lane legal (owner entry 240 + addendum, 1 Jan 2027): the current terms / help / privacy / refund
// text (H5-H8 of ~/Desktop/LENSIQ-review/qa/launch/customer-copy-qa.md) is replaced by the legal-draft/* versions, kept clearly marked DRAFT pending the lawyer.
// Written and locked (evals-locks/legal-draft-0101.sha256) BEFORE the product change. Fake values only; no network; the seller script is run in a vm.
//   L1 no payment processor: the three pages never name Opn (the text says: transfer in your own banking app, no provider)
//   L2 every replaced block carries its DRAFT marker in TH / EN / ZH (terms 8 and 9, the help refund answer, the privacy payment rows)
//   L3 the refund channel is a placeholder read from owner values: markup data-seller="contact" with the booth-staff wording, never a raw
//      "[ช่องทางติดต่อ]", and no demo / quotation form is named as a refund route
//   L4 legal.js fills it from LENSIQ_OWNER_VALUES (contactText / https contactUrl); empty or bad values keep the wording; other keys still work
//   L5 tools/owner-values.mjs: contactUrl / contactText are accepted, validated, written to the built file, and the template holds them empty
//   L6 wiring: terms + help load lensiq-owner-values.js before legal.js; privacy does not (its request budget); legal.js carries one version
//   L7 terms 9 holds the whole refund policy (principle, cases, how, honour-based revocation, changes); terms 8 says select / read on the device
//   L8 privacy: payment rows replaced (bank statement data, refund contact data), pay-unlock keys listed, "payment providers: none", old rows gone
//   L9 isolation: nav.js, lensiq-config.js, tools/build-site.mjs, CLAUDE.md, .github, the S1 budget file unchanged; legal.js keeps no H9 code
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
// long lines are wrapped at spaces and between tags: compare with runs of white space collapsed
const flat = f => read(f).replace(/\s+/g, " ");
const T = flat("terms.html"), H = flat("help.html"), P = flat("privacy.html");

/** the text from the first `open` to the next `close` @param {string} html @param {string} open @param {string} close */
function block(html, open, close) {
  const i = html.indexOf(open);
  assert.ok(i >= 0, "missing " + open);
  const j = html.indexOf(close, i);
  assert.ok(j > i, "unclosed " + open);
  return html.slice(i, j);
}
const LANGS = ["th", "en", "zh"];
const PFX = { th: "", en: "en-", zh: "zh-" };
const sec = (lang, n) => block(T, `<section id="${PFX[lang]}t${n}"`, "</section>");
const helpCancel = lang => block(H, `<details id="${PFX[lang]}h-cancel"`, "</details>");
const DRAFT = { th: "ฉบับร่าง — รอทนายความตรวจทาน (DRAFT)", en: "DRAFT, pending review by counsel", zh: "草案（待律师审核）" };
const FALLBACK = { th: "ติดต่อพนักงานที่ตู้", en: "ask the booth staff", zh: "请联系展位工作人员" };

test("L1 the three pages never name Opn or another payment processor", () => {
  for (const [name, html] of [["terms.html", T], ["help.html", H], ["privacy.html", P]]) {
    assert.ok(!/Opn/.test(html), name + " still names Opn");
    assert.ok(!/webhook/i.test(html), name + " still names a payment webhook");
  }
  for (const lang of LANGS) {
    assert.ok(/PromptPay|พร้อมเพย์|即时转账/.test(sec(lang, 8)), lang + " terms 8 says how the money moves");
    assert.ok(/ไม่ประมวลผลการชำระเงิน|does not process payments|不处理付款/.test(sec(lang, 8)), lang + " terms 8: the site processes no payment");
    assert.ok(!/ใบเสร็จรับเงินอิเล็กทรอนิกส์|electronic receipt|电子收据/.test(sec(lang, 8)), lang + " terms 8 promises no automatic e-receipt");
  }
});

test("L2 every replaced block is marked DRAFT (TH / EN / ZH)", () => {
  for (const lang of LANGS) {
    assert.ok(sec(lang, 8).includes(DRAFT[lang]), lang + " terms 8");
    assert.ok(sec(lang, 9).includes(DRAFT[lang]), lang + " terms 9");
    assert.ok(helpCancel(lang).includes(DRAFT[lang]), lang + " help refund answer");
    assert.ok(P.includes(DRAFT[lang]), lang + " privacy payment note");
  }
  assert.equal((P.match(/ฉบับร่าง — รอทนายความตรวจทาน \(DRAFT\)/g) || []).length, 1, "privacy TH draft note once");
});

test("L3 the refund channel is an owner-value placeholder, not a raw bracket and not a demo / quotation form", () => {
  for (const [name, html] of [["terms.html", T], ["help.html", H], ["privacy.html", P]]) assert.ok(!html.includes("[ช่องทางติดต่อ]"), name + " has a raw [ช่องทางติดต่อ]");
  for (const lang of LANGS) {
    for (const [name, b] of [["terms 9", sec(lang, 9)], ["help refund", helpCancel(lang)]]) {
      const spans = b.match(/<span class="ph pend" data-seller="contact">[^<]*<\/span>/g) || [];
      if (name === "terms 9") assert.ok(spans.length >= 2, lang + " " + name + ": the channel appears at the top note and in the how-to (" + spans.length + ")");
      else assert.equal(spans.length, 0, lang + " help: the channel lives in terms 9.3 (help keeps its byte budget); it links there");
      for (const s of spans) assert.ok(s.includes(FALLBACK[lang]), lang + " " + name + ": empty value shows " + FALLBACK[lang]);
      assert.ok(!/index\.html#contact|แบบฟอร์ม|contact form|联系表单|ใบเสนอราคา|quotation|quote form|报价/i.test(b), lang + " " + name + ": no demo / quotation form as a refund route");
    }
    assert.ok(!/index\.html#contact|แบบฟอร์ม|contact form|联系表单/.test(sec(lang, 8)), lang + " terms 8: no contact form");
  }
  const { rawPlaceholders } = importLegalTool();
  for (const html of [T, H, P]) assert.ok(!rawPlaceholders(html).includes("[ช่องทางติดต่อ]"));
});

/** tools/check-legal.mjs (ES module) read as text: only the pure helper rawPlaceholders is needed */
function importLegalTool() {
  const src = read("tools/check-legal.mjs");
  const m = /export function rawPlaceholders\(html\) \{[\s\S]*?\n\}/.exec(src);
  assert.ok(m, "rawPlaceholders not found");
  return { rawPlaceholders: new Function(m[0].replace("export function rawPlaceholders", "function rawPlaceholders") + "; return rawPlaceholders;")() };
}

/** run legal.js with a small fake DOM; the [data-seller] nodes are the given spans @param {any} ownerValues @param {string[]} keys */
function runLegal(ownerValues, keys, seller) {
  const mk = (/** @type {string} */ key) => {
    const el = /** @type {any} */ ({
      attrs: { "data-seller": key }, children: [], text: "wording", filled: false, classes: new Set(["ph", "pend"]),
      getAttribute(n) { return this.attrs[n] === undefined ? null : this.attrs[n]; }, setAttribute(n, v) { this.attrs[n] = v; },
      classList: { remove: c => el.classes.delete(c), contains: c => el.classes.has(c) },
      appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
      set textContent(v) { this.text = v; this.children = []; }, get textContent() { return this.text; }, parentNode: null,
    });
    return el;
  };
  const nodes = keys.map(mk);
  const doc = {
    documentElement: { lang: "th" }, readyState: "complete", addEventListener() {}, getElementById() { return null; },
    createElement(tag) { return { tag, attrs: {}, setAttribute(n, v) { this.attrs[n] = v; }, getAttribute(n) { return this.attrs[n]; }, set href(v) { this.attrs.href = v; }, get href() { return this.attrs.href; }, textContent: "" }; },
    querySelectorAll(sel) { return sel === "[data-seller]" ? nodes : []; },
  };
  const win = /** @type {any} */ ({ addEventListener() {}, LENSIQ_SELLER: seller || {}, LENSIQ_OWNER_VALUES: ownerValues });
  const ctx = vm.createContext({ window: win, document: doc, location: { hash: "" }, history: { replaceState() {} }, setTimeout });
  vm.runInContext(read("legal.js"), ctx);
  return nodes;
}

test("L4 legal.js fills the refund channel from the owner values and only from valid ones", () => {
  const empty = runLegal(null, ["contact"])[0];
  assert.equal(empty.text, "wording", "no owner values: the markup wording stays");
  assert.ok(empty.classes.has("pend"));
  assert.equal(runLegal(Object.freeze({ contactText: "  ", contactUrl: "" }), ["contact"])[0].text, "wording", "blank values: wording stays");

  const txt = runLegal(Object.freeze({ contactText: "LINE @example-test" }), ["contact"])[0];
  assert.equal(txt.text, "LINE @example-test");
  assert.ok(!txt.classes.has("pend") && txt.attrs["data-filled"] === "", "filled: not pending any more");
  assert.equal(txt.children.length, 0, "text only: no link");

  const link = runLegal({ contactText: "ช่องทางทดสอบ", contactUrl: "https://example.test/help" }, ["contact"])[0];
  assert.equal(link.children.length, 1);
  assert.equal(link.children[0].href, "https://example.test/help");
  assert.equal(link.children[0].textContent, "ช่องทางทดสอบ", "the text is the label");
  assert.equal(link.children[0].rel, "noopener");
  const urlOnly = runLegal({ contactUrl: "https://example.test/x" }, ["contact"])[0];
  assert.equal(urlOnly.children[0].textContent, "https://example.test/x");

  for (const bad of ["http://example.test", "javascript:alert(1)", "//example.test", "https://a b", 'https://x"y', "example.test"]) {
    const n = runLegal({ contactUrl: bad }, ["contact"])[0];
    assert.equal(n.children.length, 0, "refused: " + bad);
    assert.equal(n.text, "wording", "refused value keeps the wording: " + bad);
  }
  // other seller keys keep working next to it
  const both = runLegal({ contactText: "x-test" }, ["contact", "email"], { email: "owner@example.test" });
  assert.equal(both[1].children[0].href, "mailto:owner@example.test");
});

test("L5 tools/owner-values.mjs: contactUrl / contactText are validated, written to the built file, and empty in the template", async () => {
  const mod = await import(path.join(ROOT, "tools", "owner-values.mjs"));
  const ok = mod.validate({ contactUrl: "https://example.test/c", contactText: "ติดต่อ LINE ทดสอบ" });
  assert.ok(ok.ok, ok.errors.join("; "));
  assert.ok(ok.summary.includes("contactUrl: set") && ok.summary.includes("contactText: set"));
  assert.ok(!JSON.stringify(ok.summary).includes("example.test"), "the value is never printed");
  assert.ok(mod.validate({ contactUrl: "", contactText: null }).ok, "empty = not set");
  assert.ok(mod.validate({}).ok, "absent = not set");
  for (const bad of [{ contactUrl: "http://example.test" }, { contactUrl: "javascript:alert(1)" }, { contactUrl: "https://a b" }, { contactText: "<b>x</b>" }, { contactText: "x".repeat(121) }, { contactText: 5 }]) {
    assert.ok(!mod.validate(bad).ok, "refused " + JSON.stringify(bad).slice(0, 40));
  }
  const built = mod.render({ contactUrl: "https://example.test/c", contactText: " ช่องทางทดสอบ ", prices: {} });
  const win = /** @type {any} */ ({});
  vm.runInNewContext(built, { window: win });
  assert.equal(win.LENSIQ_OWNER_VALUES.contactUrl, "https://example.test/c");
  assert.equal(win.LENSIQ_OWNER_VALUES.contactText, "ช่องทางทดสอบ");
  const none = /** @type {any} */ ({});
  vm.runInNewContext(mod.render({ contactUrl: "http://no.test", contactText: "", prices: {} }), { window: none });
  assert.ok(!("contactUrl" in none.LENSIQ_OWNER_VALUES) && !("contactText" in none.LENSIQ_OWNER_VALUES), "invalid / empty values write no key");
  const tpl = JSON.parse(read("owner-values.template.json"));
  assert.deepEqual(Object.keys(tpl).sort(), ["_comment", "prices", "promptpayId", "staffPin", "vatIncluded"],
    "the template keeps exactly the table keys (the contact fields are optional, like siteBaseUrl)");
  assert.ok(read("docs/OWNER-VALUES.md").includes("contactUrl") && read("docs/OWNER-VALUES.md").includes("contactText"), "the doc names both keys");
  assert.equal(read("lensiq-owner-values.js").includes("contact"), false, "the committed placeholder file carries no value");
});

test("L6 wiring: terms + help load the owner values before legal.js; privacy does not; one legal.js version everywhere", () => {
  const a = T.indexOf('<script src="lensiq-owner-values.js?v=1"></script>'), b = T.indexOf('<script src="legal.js?v=8"></script>');
  assert.ok(a > 0 && b > a, "terms.html: owner values before legal.js");
  assert.ok(!P.includes("lensiq-owner-values.js"), "privacy.html keeps its request budget (19 of 19)");
  assert.ok(!H.includes("lensiq-owner-values.js"), "help.html keeps its byte budget (400 of 400 KB): no extra file");
  assert.ok(H.length < 59331 + 200, "help.html does not grow (its S1 headroom is about 1 KB)");
  for (const f of ["terms.html", "help.html", "privacy.html", "camera-notice.html"]) {
    assert.equal((read(f).match(/src="legal\.js\?v=\d+"/g) || []).join(), 'src="legal.js?v=8"', f);
  }
});

test("L7 terms 9 is the refund policy; terms 8 selects and reads the slip on the device", () => {
  const cases = { th: ["9.1 หลักการ", "9.2 กรณีที่คืนเงินให้", "9.3 วิธีขอคืนเงิน", "9.4 การปลดล็อกแบบเชื่อใจและการเพิกถอน", "9.5 การเปลี่ยนแปลง", "ชำระซ้ำ", "ยอดผิด", "ปลดล็อกไม่สำเร็จ", "ยังไม่ได้เปิดดู", "ไม่ผ่านระบบของเว็บไซต์"],
    en: ["9.1 Principle.", "9.2 When we refund.", "9.3 How to ask for a refund.", "9.4 Honour-based unlock and revocation.", "9.5 Changes.", "Duplicate payment", "Wrong amount", "Unlock failed", "Not yet opened", "outside the website's systems"],
    zh: ["9.1 原则。", "9.2 何时退款。", "9.3 如何申请退款。", "9.4 基于信任的解锁与撤销。", "9.5 变更。", "重复付款", "金额错误", "解锁失败", "尚未打开", "网站系统之外"] };
  for (const lang of LANGS) {
    const b = sec(lang, 9);
    for (const k of cases[lang]) assert.ok(b.includes(k), lang + " terms 9 lacks " + k);
    assert.ok(!/refund\.(th|en|zh)\.md/.test(b), "terms 9 does not point to a file that is not on the site");
    assert.ok(!/ค่าธรรมเนียม.*Opn|Opn/.test(b));
    const t8 = sec(lang, 8);
    assert.ok(!/อัปโหลด|upload|上传/i.test(t8), lang + " terms 8: the slip is selected and read on the device, nothing is uploaded");
    assert.ok(/ไม่ถูกส่ง|not sent|不会发送/.test(t8), lang + " terms 8 says the slip image is not sent");
  }
  const h = LANGS.map(helpCancel).join("\n");
  assert.ok(!/refund\.(th|en|zh)\.md|นโยบายการคืนเงิน \(|Refund Policy/.test(h), "help points to terms 9, not to a policy file");
  assert.equal((h.match(/terms\.html#(en-|zh-)?t9/g) || []).length >= 6, true, "help links to terms section 9 in every language");
});

test("L8 privacy: payment rows replaced, unlock keys listed, no provider", () => {
  for (const key of ["lq-pay-unlock", "lq-pay-picks", "lq-pay-seen", "lq-pay-used"]) assert.equal((P.match(new RegExp(key, "g")) || []).length, 3, key + " once per language");
  for (const k of ["ผู้ให้บริการชำระเงิน: ไม่มี", "Payment providers: none.", "支付服务商：无。", "ธนาคารของผู้ให้บริการและของคุณ", "The provider's bank and your bank", "提供方的银行与您的银行",
    "ข้อมูลการโอนเงินเข้าบัญชีผู้ให้บริการ", "Incoming-transfer details in the provider's bank account", "提供方银行账户中的入账信息",
    "สลิปและข้อมูลที่คุณส่งให้เราเมื่อขอคืนเงินหรือขอใบเสร็จ", "Slip and details you send us when asking for a refund or receipt", "您在申请退款或收据时发给我们的凭证与资料"]) {
    assert.ok(P.includes(k), "privacy lacks " + k);
  }
  for (const gone of ["<td>ตัวนับโควตาการใช้งาน</td>", "<td>Quota counters</td>", "<td>配额计数</td>", "รหัสรายการของ Opn", "transaction ID", "交易编号", "การชำระเงินและภาษี:</b>", "Payments and tax:</b>", "付款与税务："]) {
    assert.ok(!P.includes(gone), "privacy still has " + gone);
  }
  assert.ok(/ภาพ <b>ไม่ถูกส่งไปยังเซิร์ฟเวอร์ใด ๆ และไม่ถูกเก็บ<\/b>/.test(P) && P.includes("not sent to any server and not stored") && P.includes("不会发送到任何服务器，也不会保存"), "slip image: read in the browser only, in every language");
  assert.ok(P.includes("พนักงานไม่ถ่าย ไม่บันทึก ไม่เก็บภาพสลิปไว้") && P.includes("Staff do not photograph, record or keep slip images") && P.includes("工作人员不拍照、不录制、不保存凭证图片"), "booth staff note");
  });

test("L9 isolation: untouched files, H9 only behind the literal switch, no real value", () => {
  const pin = {
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e",
    "lensiq-config.js": "771ec374a7393da5ce4479d7ee3f6c3d4a0ec423caa9cca2e6278ff1de77b626",
    "tools/build-site.mjs": "2f38193ca3c5a1f5206d49924fc12a01ef1e741a61dff8a62e6dd1374fadd557",
    "CLAUDE.md": "13a8acb91c4752d144725278e96b317f9aa9abbb1cd56d4302e3646cdceb0687",
    "tests/e2e/speed-budget.e2e.mjs": "58b5e2af5d94bfa8946e9e13d9cc190930bc54af50685e34e5ee0378adcbdfa0",
  };
  for (const [f, h] of Object.entries(pin)) assert.equal(sha(f), h, f + " changed (no budget, config, CI or build change is part of this lane)");
  const files = [];
  (function walk(d) { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const p = d + "/" + e.name; if (e.isDirectory()) walk(p); else files.push(p); } })(".github");
  const all = crypto.createHash("sha256").update(files.map(f => sha(f) + "  " + f).join("\n")).digest("hex");
  assert.equal(all, "dc142b70fb72c3b5fbf047367022f90c38be8b1e6531377aa78916016708de69", ".github unchanged");
  // relock150: H9 is applied (owner approval 2 Jan 2027); it may only act behind the literal switch (the sentence swap itself is pinned by copyfix-h9-0102)
  assert.ok(/LENSIQ_FORTUNE_PAID !== true/.test(read("legal.js")), "H9 acts only while LENSIQ_FORTUNE_PAID is a literal true");
  assert.ok(!/LENSIQ_SELLER[\s\S]{0,400}contact/.test(read("lensiq-config.js")), "no owner value in lensiq-config.js");
});
