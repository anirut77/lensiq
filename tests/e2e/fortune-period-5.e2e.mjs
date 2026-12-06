// tests/e2e/fortune-period-5.e2e.mjs — FIXED TEST SET "fortune-period" part 5, page half (OWNER-INBOX-2026-11-21 entry 86 item 6,
// entry 78 d), locked (~/LENSIQ-field/evals/fortune-period/p5/, evals-locks/fortune-period.sha256) before it was first run. Never edit
// to pass. Phone width 360 px, page clock moved, one SYNTHETIC person (12 May 1990, 09:00). The unit half is
// tests/unit/fortune-period-5.test.js.
//   bazi.html: switch off = no block and no period file fetched; on = one separate [data-lq-period] block after the base reading,
//     stating the month ("ช่วงนี้: …") with a year section and a month section; base reading identical on 2026-11-25, 2026-12-05
//     and 2027-01-20 (one solar year, one age); period text identical on the first two (one solar month) and new on the third;
//     no link in the block; calm tab = no remedy line visible in the block
//   report.html (basic report): switch off = no period part and no period file fetched; on = one [data-lq-period] part with its
//     method line; the base parts (bazi, taksa, lek7, deep) identical on the three dates; the period part identical on the first
//     two and new on the third
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ON = "window.LENSIQ_FORTUNE_PERIOD = true;";
const CLOCK = iso => `(() => { const R = Date, off = ${Date.parse(iso)} - R.now();
  class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }
  window.Date = D; })();`;
const DATES = ["2026-11-25T03:00:00Z", "2026-12-05T03:00:00Z", "2027-01-20T03:00:00Z"];
const FETCHED = `[...document.scripts].filter(s => /fortune-period/.test(s.src)).length`;

async function open(browser, base, p, iso, on) {
  const pg = await browser.newPage(null, { initScripts: [CLOCK(iso)].concat(on ? [ON] : []), isolated: true });
  await pg.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 2, mobile: true });
  await pg.goto(`${base}/${p}.html`); await sleep(400);
  assert(await pg.evaluate(`new Date().toISOString().slice(0, 13)`) === iso.slice(0, 13), `${p} ${iso}: the page clock was not moved`);
  return pg;
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("bazi: off = no block, no period file; on = one separate block (year + month sections); base constant; period constant inside one month and new in the next", async () => {
      const BLOCK = `(() => { const b = [...document.querySelectorAll("[data-lq-period]")]; if (b.length !== 1) return { n: b.length };
        const e = b[0], body = e.querySelector(".lq-period-body");
        return { n: 1, label: (e.querySelector(".lq-period-label") || {}).textContent || "", text: body ? body.textContent.trim() : "",
          secs: body ? [...body.querySelectorAll("[data-section]")].map(s => s.getAttribute("data-section")) : [],
          method: (e.querySelector(".lq-period-method") || {}).textContent || "",
          shown: e.getClientRects().length > 0 && !e.closest("[hidden]"), links: e.querySelectorAll("a[href]").length,
          remedy: [...e.querySelectorAll("[data-lq-remedy]")].filter(x => x.getClientRects().length > 0).length }; })()`;
      const run = async (iso, on) => {
        const pg = await open(browser, base, "bazi", iso, on);
        await pg.waitFor("!!document.getElementById('lcDay') && document.getElementById('lcDay').options.length > 1", 8000);
        assert(await pg.evaluate(`(() => { document.getElementById("lcDay").value = "12"; document.getElementById("lcMonth").value = "5";
          document.getElementById("lcYear").value = "2533"; const be = document.querySelector('input[name="lcEra"][value="be"]'); if (be) be.checked = true;
          document.getElementById("lcTime").value = "09:00"; document.getElementById("lcNoTime").checked = false;
          document.getElementById("lcForm").requestSubmit(); return 1; })()`) === 1, "bazi form filled");
        await pg.waitFor(`(() => { const b = document.getElementById("lcRd-body"); return !!b && b.textContent.trim().length > 40 && !b.closest("[aria-busy=true]"); })()`, 15000);
        await sleep(600);
        return pg;
      };
      const off = await run(DATES[0], false);
      try {
        assert((await off.evaluate(BLOCK)).n === 0, "bazi: switch off shows a period block");
        assert(await off.evaluate(FETCHED) === 0, "bazi: switch off fetched a period file");
      } finally { await off.close(); }
      const rows = [];
      for (const iso of DATES) {
        const pg = await run(iso, true);
        try {
          await pg.waitFor(`(() => { const e = document.querySelector("[data-lq-period] .lq-period-body"); return !!e && e.textContent.trim().length > 40; })()`, 15000);
          const b = await pg.evaluate(BLOCK);
          assert(b.n === 1 && b.shown, `bazi ${iso}: one visible period block`);
          assert(/^ช่วงนี้: \d{1,2} /.test(b.label.trim()), `bazi ${iso}: the period is stated (${b.label})`);
          assert(b.secs[0] === "year" && b.secs[1] === "month", `bazi ${iso}: year then month section (${b.secs})`);
          assert(/เสาปี/.test(b.method) && /เสาเดือน/.test(b.method), `bazi ${iso}: both pillars in the method line (${b.method})`);
          assert(b.links === 0, `bazi ${iso}: no link in the block`);
          assert(!(await pg.evaluate(`!!document.getElementById("lcRd").querySelector("[data-lq-period]")`)), `bazi ${iso}: separate from the base reading`);
          rows.push({ base: await pg.evaluate(`document.getElementById("lcRd-body").textContent.trim()`), text: b.text, label: b.label });
          await pg.evaluate("window.LQFortuneCrisis && window.LQFortuneCrisis.setCalm(document)"); await sleep(400);
          assert((await pg.evaluate(BLOCK)).remedy === 0, `bazi ${iso}: calm tab shows a remedy line in the block`);
        } finally { await pg.close(); }
      }
      assert(rows[0].base === rows[1].base && rows[1].base === rows[2].base, "bazi: base reading changed across dates");
      assert(rows[0].text === rows[1].text && rows[0].label === rows[1].label, "bazi: the period changed inside one solar month");
      assert(rows[2].text !== rows[0].text && rows[2].label !== rows[0].label, "bazi: the next solar month reads the same");
      console.log(`    bazi: ${rows.map(r => r.label.trim() + " (" + r.text.length + ")").join(" | ")}`);
    });

    await check("report (basic): off = no period part, no period file; on = one [data-lq-period] part with its method line; base parts constant; period part constant inside one month and new in the next", async () => {
      const PARTS = `(() => { const o = document.getElementById("rpOut"); if (!o || o.hidden) return null; const t = id => { const e = o.querySelector('[data-part="' + id + '"]'); return e ? e.textContent.trim() : null; };
        const per = [...o.querySelectorAll("[data-lq-period]")];
        return { base: ["bazi", "taksa", "lek7", "deep"].map(t), n: per.length, period: per[0] ? per[0].textContent.trim() : "",
          method: per[0] ? ((per[0].querySelector(".lq-period-method") || {}).textContent || "") : "", links: per[0] ? per[0].querySelectorAll("a[href]").length : 0 }; })()`;
      const run = async (iso, on) => {
        const pg = await open(browser, base, "report", iso, on);
        await pg.waitFor("!!document.getElementById('rpADay') && document.getElementById('rpADay').options.length > 1", 8000);
        assert(await pg.evaluate(`(() => { const b = document.querySelector('[data-rp-type="report_basic"]'); if (b) b.click();
          document.getElementById("rpADay").value = "12"; document.getElementById("rpAMonth").value = "5"; document.getElementById("rpAYear").value = "2533";
          const be = document.querySelector('input[name="rpAEra"][value="be"]'); if (be) be.checked = true;
          document.getElementById("rpATime").value = "09:00"; document.getElementById("rpANoTime").checked = false;
          document.getElementById("rpForm").requestSubmit(); return 1; })()`) === 1, "report form filled");
        await pg.waitFor(`(() => { const o = document.getElementById("rpOut"); return !!o && !o.hidden && !!o.querySelector('[data-part="lek7"]'); })()`, 20000);
        await sleep(600);
        return pg;
      };
      const off = await run(DATES[0], false);
      try {
        const r = await off.evaluate(PARTS);
        assert(r && r.n === 0, "report: switch off shows a period part");
        assert(await off.evaluate(FETCHED) === 0, "report: switch off fetched a period file");
      } finally { await off.close(); }
      const rows = [];
      for (const iso of DATES) {
        const pg = await run(iso, true);
        try {
          const r = await pg.evaluate(PARTS);
          assert(r && r.n === 1, `report ${iso}: one period part (${r && r.n})`);
          assert(r.base.every(x => x && x.length > 40), `report ${iso}: base parts present`);
          assert(/เสาปี/.test(r.method) && /เสาเดือน/.test(r.method) && /ความเชื่อ/.test(r.method), `report ${iso}: method line (${r.method})`);
          assert(r.links === 0, `report ${iso}: no link in the period part`);
          rows.push(r);
        } finally { await pg.close(); }
      }
      assert(S(rows[0].base) === S(rows[1].base) && S(rows[1].base) === S(rows[2].base), "report: base parts changed across dates");
      assert(rows[0].period === rows[1].period, "report: the period part changed inside one solar month");
      assert(rows[2].period !== rows[0].period, "report: the next solar month reads the same");
    });
  } finally { await browser.close(); }
}
