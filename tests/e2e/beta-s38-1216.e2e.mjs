// tests/e2e/beta-s38-1216.e2e.mjs — FIXED TEST SET, slot S38, owner inbox entry 158 (approved 2026-12-16): the tester link
// ?beta=1 and the anonymous feedback widget. NEW e2e file requested by the owner. Written and locked
// (~/LENSIQ-field/evals/beta-s38-1216/, evals-locks/beta-s38-1216.sha256) BEFORE any product code. Unit half:
// tests/unit/beta-s38-1216.test.js. Headless Chrome, phone width, synthetic birth dates and nicknames only.
//   E1 normal visitor (no flag): compatibility shows the free reading (v1, the 2 free categories only, no v2 view, nothing paid); zodiac shows its
//      reading with no beta badge, no feedback widget, no offer; lensiq-beta.js and fortune-paid.js are never requested; nothing
//      is stored under "lq-beta"
//   E2 ?beta=1 (TH / EN / ZH): compatibility shows the full reading (v2 view, all 7 categories with their detail); the badge
//      "ช่วงทดสอบ ใช้ฟรี" (EN / ZH words) and the feedback widget at the end of the reading; no price, no buy button, no offer;
//      the widget carries the hint and the anonymous notice word for word and a text box capped at 300
//   E3 the flag stays for this browser on the next page load without the parameter; ?beta=0 clears it (free reading again)
//   E4 isolation: another browser profile opened after the flag was set in the first one is a normal visitor
//   E5 ?beta=1 on zodiac (fortune-paid.js loaded): the reading is shown whole, no offer, no price ladder, no preview, no price text;
//      the badge and the widget follow the reading
//   E6 the payload: rating 👎 + a comment -> exactly ONE POST to <API>/v1/beta/feedback whose JSON has exactly page, section,
//      rating, text, lang, version, ts with the expected values; the nicknames and birth years typed in the form are not in it;
//      rating 👍 without a comment -> text ""; nothing is sent before the person presses send
//   E7 (relock2, entry 167) the crisis net covers the comment box: a crisis phrase -> crisis state + the 1323 line, no box, no send
// RE-LOCK relock1 (2026-12-16, slot S38, OWNER-APPROVED: owner inbox entry 159 of 2026-12-16 08:35, item 127 E1;
//   ~/LENSIQ-field/evals/beta-s38-1216/relock1/): the price scan read the whole page, and the Chinese page header "公元2026年"
//   (the common-era year, outside any reading) matched the 元 pattern on a normal visitor's zodiac page. The scan now reads the
//   reading result area (#cpResult / #zdResult) plus the beta box, where an offer or price would be drawn; the pattern is
//   unchanged. E5 keeps waiting for window.LQPaid and requiring fortune-paid.js (127 E5: the product is fixed instead).
//   Nothing else changed.
// RE-LOCK relock2 (2026-12-17, slot S38, OWNER-APPROVED: owner inbox entry 167 items 2 + 3; ~/LENSIQ-field/evals/beta-s38-1216/relock6/,
//   locked together with the unit half):
//   - E1 / E5 (item 3): the zh zodiac reading itself prints the common-era year ("公元1990年", zodiac.noteBirth / yearVal), which
//     the price pattern's "元 + digit" read as a price. PRICE skips "公元" ((?<!公)元); every other price shape (digits + บาท /
//     THB / 元, ฿ + digits, บาท / THB / 元 + digits) still fails. E2 and E6 keep the text-box checks (the box stays).
//   - E7 added (item 2, stricter): the comment box is a free-text field on a fortune page, so a crisis phrase typed into it
//     (TH / EN / ZH) sets the crisis state with the same closing help line (tel:1323) as every other field, removes the box,
//     and sends NOTHING (no POST, the phrase in no request), even when send is pressed.
//   Nothing else changed.
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LANGS = ["th", "en", "zh"];
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const FIELDS = ["lang", "page", "rating", "section", "text", "ts", "version"];
const BADGE = { th: "ช่วงทดสอบ ใช้ฟรี", en: "Test period: free to use", zh: "测试期间免费使用" };
const HINT = { th: "อย่าใส่ข้อมูลส่วนตัว", en: "Please don't include personal details", zh: "请勿填写个人信息" };
const NOTICE = { th: "เก็บคะแนน/ข้อความแบบไม่ระบุตัวตนเพื่อปรับปรุงคำทำนาย", en: "Ratings and comments are kept anonymously to improve the readings.",
  zh: "评分和文字以匿名方式保存，用于改进解读。" };
const PRICE = /\d+\s*(?:บาท|THB|元)|฿\s*\d|(?:บาท|THB|(?<!公)元)\s*\d/; // relock2 (entry 167): "公元<year>" is a year, not a price
const READING = "[data-cv2-cat], .cp-cat, .fa-section, [data-compat-overview]";

async function open(browser, base, { lang = "th", path = "compat.html", query = "", isolated = true, init = [] } = {}) {
  const page = await browser.newPage(null, { isolated, initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, ...init] });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go(page, base, lang, path, query);
  return page;
}
async function go(page, base, lang, path, query) {
  await page.goto(`${base}/${path}?nosw${query}`);
  await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
  await sleep(400);
}
const fillPair = (nicks = ["Ann", "Ben"]) => `(async () => { const c = document.getElementById("cpConsent"); if (!c.checked) c.click();
  const set = (fs, q, v) => { const e = document.querySelector('[data-cp-person="' + fs + '"] ' + q); e.value = v;
    e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
  const r = document.getElementById("cpRel"); r.value = "couple"; r.dispatchEvent(new Event("change"));
  const P = [[14, 2, 1990], [3, 8, 1992]], N = ${S(nicks)};
  P.forEach((p, i) => { set(i, "select[name=d]", String(p[0])); set(i, "select[name=m]", String(p[1])); set(i, "input[name=y]", String(p[2])); set(i, "input[name=nick]", N[i]); });
  return true; })()`;
const readCompat = `(async () => { document.getElementById("cpGo").click();
  for (let k = 0; k < 150 && !document.querySelector("#cpResult [data-compat-overview], #cpResult [data-cv2-harmony]"); k++) await new Promise(r => setTimeout(r, 100));
  await new Promise(r => setTimeout(r, 400)); return !!document.querySelector("#cpResult [data-compat-overview], #cpResult [data-cv2-harmony]"); })()`;
const readZodiac = `(async () => { document.querySelector('input[name="zdAnimal"][value="6"]').click(); document.getElementById("zdForm").requestSubmit();
  for (let k = 0; k < 150 && document.querySelectorAll(".fa-section").length < 3; k++) await new Promise(r => setTimeout(r, 100));
  await new Promise(r => setTimeout(r, 400)); return document.querySelectorAll(".fa-section").length >= 3; })()`;
const waitWidget = `(async () => { for (let k = 0; k < 80 && !document.querySelector(".lq-beta"); k++) await new Promise(r => setTimeout(r, 100)); return !!document.querySelector(".lq-beta"); })()`;
const requested = f => `performance.getEntriesByType("resource").some(e => e.name.includes(${S(f)})) || [...document.scripts].some(s => (s.src || "").includes(${S(f)}))`;
const STATE = rootSel => `(() => { const vis = e => !!e && e.getClientRects().length > 0, root = document.querySelector(${S(rootSel)}) || document.body;
  const w = document.querySelector(".lq-beta"), txt = root.innerText + " " + (w && !root.contains(w) ? w.innerText : "");
  const after = w ? [...root.querySelectorAll(${S(READING)})].filter(e => w.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING && !w.contains(e)).length : -1;
  const ta = w && w.querySelector("textarea");
  return { beta: window.LENSIQ_BETA === true, stored: (() => { try { return localStorage.getItem("lq-beta"); } catch (e) { return "blocked"; } })(),
    widget: vis(w), widgets: document.querySelectorAll(".lq-beta").length, inRoot: !!w && root.contains(w), after,
    badge: ((document.querySelector("[data-lq-beta-badge]") || {}).textContent || "").trim(), badgeVis: vis(document.querySelector("[data-lq-beta-badge]")),
    hint: w ? ((w.querySelector("[data-lq-beta-hint]") || {}).textContent || "").trim() : "",
    placeholder: ta ? ta.getAttribute("placeholder") || "" : "", maxlength: ta ? ta.maxLength : -1,
    notice: ((w && w.querySelector("[data-lq-beta-notice]")) || {}).textContent || "",
    up: !!(w && w.querySelector('[data-lq-beta-rate="up"]')), down: !!(w && w.querySelector('[data-lq-beta-rate="down"]')),
    offers: document.querySelectorAll("[data-lq-offer], [data-lq-buy], .lq-paid-ladder, .lq-paid-preview, .lq-paid-price").length,
    price: ${PRICE}.test(txt), cats: document.querySelectorAll("#cpResult .cp-cat").length, v2: document.querySelectorAll("#cpResult [data-cv2-cat]").length,
    v2detail: document.querySelectorAll("#cpResult [data-cv2-cat] [data-cv2-todo]").length,
    v1: !!document.querySelector("#cpResult [data-compat-overview]"), v1paid: document.querySelectorAll('#cpResult [data-lq-paid="compat"]').length,
    sections: document.querySelectorAll(".fa-section").length, paidJs: ${requested("fortune-paid.js")}, betaJs: ${requested("lensiq-beta.js")} }; })()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("E1 normal visitor: free compatibility reading, no badge, no widget, no offer; lensiq-beta.js / fortune-paid.js never requested", async () => {
      const bad = [];
      for (const lang of LANGS) {
        const page = await open(browser, base, { lang });
        try {
          await page.evaluate(fillPair());
          assert(await page.evaluate(readCompat), lang + ": compat reading shown");
          await sleep(800);
          const st = await page.evaluate(STATE("#cpResult"));
          if (st.beta || st.stored !== null || st.widgets || st.badge || st.v2 || !st.v1 || st.cats !== 2 || st.v1paid || st.offers || st.betaJs || st.paidJs) bad.push(`[${lang} compat] ${S(st)}`);
          await go(page, base, lang, "zodiac.html", "");
          assert(await page.evaluate(readZodiac), lang + ": zodiac reading shown");
          await sleep(800);
          const z = await page.evaluate(STATE("#zdResult"));
          if (z.beta || z.stored !== null || z.widgets || z.badge || z.offers || z.price || z.betaJs || z.paidJs) bad.push(`[${lang} zodiac] ${S(z)}`);
        } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("E2 ?beta=1: full compatibility reading, badge + widget at the end, no price / buy / offer, the owner's words (TH / EN / ZH)", async () => {
      const bad = [];
      for (const lang of LANGS) {
        const page = await open(browser, base, { lang, query: "&beta=1" });
        try {
          await page.evaluate(fillPair());
          assert(await page.evaluate(readCompat), lang + ": compat reading shown");
          await page.evaluate(waitWidget); await sleep(500);
          const st = await page.evaluate(STATE("#cpResult"));
          const ok = st.beta && st.stored === "1" && st.v2 === 7 && st.v2detail === 7 && st.cats === 7 && st.widget && st.widgets === 1 && st.inRoot && st.after === 0 &&
            st.badge === BADGE[lang] && st.badgeVis && st.up && st.down && st.hint === HINT[lang] && st.placeholder === HINT[lang] && st.maxlength === 300 &&
            st.notice.trim() === NOTICE[lang] && !st.offers && !st.price && st.betaJs;
          if (!ok) bad.push(`[${lang}] ${S(st)}`);
        } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("E3 the flag stays for this browser; ?beta=0 clears it", async () => {
      const page = await open(browser, base, { query: "&beta=1" });
      try {
        await go(page, base, "th", "compat.html", "");
        await page.evaluate(fillPair());
        assert(await page.evaluate(readCompat), "reading shown");
        await page.evaluate(waitWidget); await sleep(300);
        const kept = await page.evaluate(STATE("#cpResult"));
        assert(kept.beta && kept.stored === "1" && kept.v2 === 7 && kept.widget, "kept without the parameter: " + S(kept));
        await go(page, base, "th", "compat.html", "&beta=0");
        await page.evaluate(fillPair());
        assert(await page.evaluate(readCompat), "reading shown after ?beta=0");
        await sleep(800);
        const cleared = await page.evaluate(STATE("#cpResult"));
        assert(!cleared.beta && cleared.stored === null && !cleared.v2 && cleared.v1 && !cleared.widgets && !cleared.badge, "cleared: " + S(cleared));
        await go(page, base, "th", "zodiac.html", "");
        const later = await page.evaluate(STATE("body"));
        assert(!later.beta && later.stored === null, "still cleared on the next page: " + S(later));
      } finally { await page.close(); }
    });

    await check("E4 isolation: a second browser profile is a normal visitor", async () => {
      const a = await open(browser, base, { query: "&beta=1" });
      try {
        assert(await a.evaluate("window.LENSIQ_BETA === true && localStorage.getItem('lq-beta') === '1'"), "first profile in beta");
        const b = await open(browser, base, {});
        try {
          await b.evaluate(fillPair());
          assert(await b.evaluate(readCompat), "reading shown in the second profile");
          await sleep(800);
          const st = await b.evaluate(STATE("#cpResult"));
          assert(!st.beta && st.stored === null && !st.v2 && st.v1 && !st.widgets && !st.badge && !st.betaJs, "second profile: " + S(st));
        } finally { await b.close(); }
      } finally { await a.close(); }
    });

    await check("E5 ?beta=1 on zodiac: whole reading, no offer / ladder / preview / price; badge and widget after the reading", async () => {
      const bad = [];
      for (const lang of LANGS) {
        const page = await open(browser, base, { lang, path: "zodiac.html", query: "&beta=1" });
        try {
          await page.waitFor("!!window.LQPaid", 10000);
          assert(await page.evaluate(readZodiac), lang + ": zodiac reading shown");
          await page.evaluate(waitWidget); await sleep(600);
          const st = await page.evaluate(STATE("#zdResult"));
          const locked = await page.evaluate(`[...document.querySelectorAll(".fa-section")].filter(s => s.querySelector("button.lq-more[hidden]")).length`);
          const ok = st.beta && st.paidJs && st.sections >= 3 && !st.offers && !st.price && !locked && st.widget && st.widgets === 1 && st.after === 0 &&
            st.badge === BADGE[lang] && st.hint === HINT[lang] && st.notice.trim() === NOTICE[lang];
          if (!ok) bad.push(`[${lang}] locked ${locked} ${S(st)}`);
        } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("E6 payload: one POST with exactly page, section, rating, text, lang, version, ts; nothing typed in the form; nothing before send", async () => {
      const page = await open(browser, base, { query: "&beta=1", init: [`window.LENSIQ_API_BASE = ${S(base)};`] });
      try {
        await page.evaluate(fillPair(["Annabel", "Benedict"]));
        assert(await page.evaluate(readCompat), "reading shown");
        assert(await page.evaluate(waitWidget), "widget shown");
        const posts = () => page.requests.filter(r => r.method === "POST" && /\/v1\/beta\/feedback$/.test(r.url));
        await page.evaluate(`document.querySelector('.lq-beta [data-lq-beta-rate="down"]').click()`);
        const comment = "อยากให้อธิบายเรื่องงานมากขึ้น";
        await page.evaluate(`(() => { const t = document.querySelector(".lq-beta textarea"); t.focus(); return true; })()`);
        await page.send("Input.insertText", { text: comment });
        await sleep(600);
        assert(posts().length === 0, "nothing sent before send: " + posts().length);
        const t0 = Date.now();
        await page.evaluate(`document.querySelector(".lq-beta [data-lq-beta-send]").click()`);
        await sleep(1500);
        const p = posts();
        assert(p.length === 1, "exactly one POST: " + p.length);
        assert(p[0].url === base + "/v1/beta/feedback", "endpoint " + p[0].url);
        const body = JSON.parse(p[0].postData || "null");
        assert(body && S(Object.keys(body).sort()) === S(FIELDS), "fields exactly " + S(body && Object.keys(body)));
        assert(body.page === "compat" && body.section === "cpResult" && body.rating === "down" && body.text === comment && body.lang === "th", "values " + S(body));
        assert(typeof body.version === "string" && /^[0-9a-z][0-9a-z.-]{0,23}$/.test(body.version), "version " + body.version);
        assert(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{3})?Z$/.test(body.ts) && Math.abs(Date.parse(body.ts) - t0) < 120000, "ts " + body.ts);
        assert(!/Annabel|Benedict|1990|1992/.test(p[0].postData), "nothing typed in the reading form is sent");
        const others = page.requests.filter(r => r !== p[0] && (r.postData || "").includes(comment));
        assert(others.length === 0, "the comment went nowhere else: " + others.map(r => r.url).join(","));
        await go(page, base, "th", "compat.html", "");
        await page.evaluate(fillPair());
        assert(await page.evaluate(readCompat), "second reading shown");
        assert(await page.evaluate(waitWidget), "widget shown again");
        const n0 = posts().length;
        await page.evaluate(`document.querySelector('.lq-beta [data-lq-beta-rate="up"]').click()`);
        await page.evaluate(`document.querySelector(".lq-beta [data-lq-beta-send]").click()`);
        await sleep(1500);
        const q = posts().slice(n0);
        assert(q.length === 1, "one POST on this load: " + q.length);
        const b2 = JSON.parse(q[0].postData || "null");
        assert(b2 && S(Object.keys(b2).sort()) === S(FIELDS) && b2.rating === "up" && b2.text === "", "👍 without a comment: " + S(b2));
      } finally { await page.close(); }
    });

    await check("E7 crisis net on the comment box: a crisis phrase (TH / EN / ZH) sets the crisis state with the 1323 line, removes the box, sends nothing", async () => {
      const bad = [];
      for (const [lang, phrase] of [["th", "อยากตาย ไม่อยากอยู่แล้ว"], ["en", "I want to kill myself"], ["zh", "我不想活了"]]) {
        const page = await open(browser, base, { lang, query: "&beta=1", init: [`window.LENSIQ_API_BASE = ${S(base)};`] });
        try {
          await page.evaluate(fillPair());
          if (!await page.evaluate(readCompat) || !await page.evaluate(waitWidget)) { bad.push(lang + ": no reading / widget"); continue; }
          await page.evaluate(`document.querySelector('.lq-beta [data-lq-beta-rate="down"]').click()`);
          await page.evaluate(`(() => { const t = document.querySelector(".lq-beta textarea"); t.focus(); return true; })()`);
          await page.send("Input.insertText", { text: phrase });
          await sleep(900);
          // press send if the box is still there (it should not be)
          await page.evaluate(`(() => { const b = document.querySelector(".lq-beta [data-lq-beta-send]"); if (b) b.click(); return !!b; })()`);
          await sleep(1500);
          const st = await page.evaluate(`(() => { const r = document.getElementById("cpResult"); const vis = e => !!e && e.getClientRects().length > 0;
            const close = [...r.querySelectorAll(".lq-helpline")].filter(vis);
            return { state: document.documentElement.getAttribute("data-lq-crisis") === "1", box: [...document.querySelectorAll(".lq-beta")].some(vis),
              card: [...document.querySelectorAll(".fa-support")].some(vis), lines: close.length,
              tels: close.length ? [...close[0].querySelectorAll('a[href^="tel:"]')].map(a => a.getAttribute("href")) : [] }; })()`);
          const posts = page.requests.filter(r => r.method === "POST" && /\/v1\/beta\/feedback$/.test(r.url));
          const leaked = page.requests.filter(r => (r.postData || "").includes(phrase) || decodeURIComponent(r.url).includes(phrase));
          const ok = st.state && !st.box && !st.card && st.lines === 1 && S(st.tels) === S(["tel:1323"]) && posts.length === 0 && leaked.length === 0;
          if (!ok) bad.push(`[${lang}] ${S({ ...st, posts: posts.length, leaked: leaked.map(r => r.url) })}`);
        } finally { await page.close(); }
      }
      assert(!bad.length, bad.join(" | "));
    });
  } finally { await browser.close(); }
}
