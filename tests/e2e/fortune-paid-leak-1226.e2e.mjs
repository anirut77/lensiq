// tests/e2e/fortune-paid-leak-1226.e2e.mjs — NEW locked test (lane A, owner inbox 216, dry run 2026-12-25 PARKED 202).
// Locked (evals-locks/fortune-paid-leak-1226.sha256, ~/LENSIQ-field/evals/fortune-paid-leak-1226/) BEFORE any product code.
// Problem: astro.html draws two readings (birth chart + today) from the same sign sentences. With FORTUNE_PAID on and nothing bought,
// a sentence that one reading locks (paid) was shown whole, free, in the other reading (or the other way round), so a locked
// paragraph was readable on the page (and in print / the report dialog) anyway. The rule: a locked paragraph is NOT anywhere on
// the page; a part that the page shows free somewhere else is not sold (it is shown, and no offer is drawn for it).
//   a  astro, TH / EN / ZH, several birth dates, switch on, nothing bought: no paid part of any reading (LQPaid.split of the
//      reading) is missing as a paragraph and still found inside the page text; the group offers and the full offer match what
//      is really locked; the checks ran on readings that do have locked text
//   b  astro with ?beta=1 (tester link) in TH / EN / ZH: nothing locked, no offer, no price; every paid part is on the page
// Switch: window.LENSIQ_FORTUNE_PAID = true by an init script in this test only (shipped: false). Pages: the 14 reading pages are
// not repeated here (only astro draws two readings from shared sentences); tests/e2e/fortune-paid.e2e.mjs covers the others.
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LANGS = ["th", "en", "zh"];
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const DATES = [["15", "5", "2533"], ["3", "11", "2540"], ["28", "2", "2525"], ["9", "8", "2550"], ["21", "12", "2535"], ["7", "3", "2545"]];
const OWNER = `window.LENSIQ_OWNER_VALUES = ${S({ prices: { "single-topic": 49, "full-system": 99, "full-year": 199, membership: 149 } })};`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;

/** open astro.html, record every reading the page decorates, read it for one birth date, and report what is on the page */
async function read(browser, base, lang, [d, m, y], beta) {
  const init = [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, "window.LENSIQ_FORTUNE_PAID = true;", OWNER];
  const page = await browser.newPage(null, { initScripts: init });
  try {
    await page.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 1, mobile: true });
    await page.goto(`${base}/astro.html?nosw${beta ? "&beta=1" : ""}`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])} && !!window.LQPaid && !!window.FortuneAI`, 15000);
    await page.evaluate(`(() => { window.__rd = []; window.FortuneAI.registerHooks({ decorate(c, orig, shown) { const r = shown || orig; window.__rd.push([c, r]); } }); })()`);
    await page.evaluate(setSel("asDay", d)); await page.evaluate(setSel("asMonth", m)); await page.evaluate(setSel("asYear", y));
    await page.evaluate(`document.getElementById("asForm").requestSubmit()`);
    await page.waitFor(`window.__rd.length >= 1 && document.querySelectorAll(".fa-section").length >= 3`, 20000);
    await sleep(2500); // the second reading (today) and the page's own settling
    return await page.evaluate(`(() => {
      const body = document.body.textContent, own = [...document.querySelectorAll("p")].map(p => p.textContent);
      const rows = window.__rd.map(([c, r]) => {
        const sp = window.LQPaid.split(r, { lang: r.lang });
        const groups = sp ? sp.groups.map(g => {
          const lockedNow = g.paid.filter(t => !own.includes(t));
          return { id: g.id, paid: g.paid.length, locked: lockedNow.length, leaked: lockedNow.filter(t => body.includes(t)).map(t => t.slice(0, 80)),
            groupOffer: !![...c.querySelectorAll('.fa-section[data-section="' + g.id + '"] [data-lq-offer="group"]')].length };
        }) : [];
        return { lang: r.lang, groups };
      });
      return { rows, offers: document.querySelectorAll("[data-lq-offer]").length, full: document.querySelectorAll('[data-lq-offer="full"]').length,
        price: /(?:49|99|199)\\s*(?:บาท|THB|泰铢)/.test(body), nodes: document.querySelectorAll("[data-lq-paid]").length };
    })()`);
  } finally { await page.close(); }
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("a: astro, switch on, nothing bought: no locked paragraph is anywhere on the page; offers match what is locked (TH / EN / ZH)", async () => {
      const bad = [], ran = { th: 0, en: 0, zh: 0 };
      for (const lang of LANGS) for (const date of DATES) {
        const r = await read(browser, base, lang, date, false);
        const tag = `${lang} ${date.join("/")}`;
        if (!r.rows.length) { bad.push(`${tag}: no reading was decorated`); continue; }
        let lockedAny = 0;
        for (const row of r.rows) for (const g of row.groups) {
          lockedAny += g.locked;
          if (g.leaked.length) bad.push(`${tag} ${row.lang}/${g.id}: locked text is on the page: ${S(g.leaked)}`);
          if (g.groupOffer && !g.locked) bad.push(`${tag} ${row.lang}/${g.id}: a group offer with nothing locked in the group`);
          if (!g.groupOffer && g.locked && r.offers === 0) bad.push(`${tag} ${row.lang}/${g.id}: locked but no offer on the page`);
        }
        if (lockedAny) { ran[lang]++; if (!r.full || !r.price) bad.push(`${tag}: ${lockedAny} locked part(s) but full offer ${r.full}, price shown ${r.price}`); }
        else if (r.offers || r.price) bad.push(`${tag}: nothing locked but ${r.offers} offer(s) / a price on the page`);
      }
      for (const l of LANGS) if (ran[l] < 3) bad.push(`${l}: only ${ran[l]} of ${DATES.length} readings had locked text (the leak check was not exercised)`);
      assert(!bad.length, bad.join("\n"));
    });

    await check("b: astro with ?beta=1 (tester link): nothing locked, no offer, no price; every paid part is on the page (TH / EN / ZH)", async () => {
      const bad = [];
      for (const lang of LANGS) for (const date of DATES.slice(0, 2)) {
        const r = await read(browser, base, lang, date, true);
        const tag = `${lang} ${date.join("/")}`;
        if (!r.rows.length) { bad.push(`${tag}: no reading was decorated`); continue; }
        if (r.offers || r.nodes || r.price) bad.push(`${tag}: beta shows ${r.offers} offer(s) / ${r.nodes} paid node(s) / price ${r.price}`);
        for (const row of r.rows) for (const g of row.groups) if (g.locked) bad.push(`${tag} ${row.lang}/${g.id}: ${g.locked} part(s) not on the page in beta`);
      }
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
