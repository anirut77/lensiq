// tests/e2e/exam-dashboard-clock-hold.e2e.mjs — the clock warning is not wiped at once by the next ordinary status line (Fable
// finding B on ba717db8, slot exam-1213, 2026-12-12). Written and locked BEFORE the product change
// (~/LENSIQ-field/evals/gate-hall-h/relock-1213/).
// Two dashboard tabs on one room: A (this device's clock) and B (clock 10 minutes fast, simulated by Date.now in B).
//   H1 B sends a change whose time does not count; A's status line shows the clock warning; 1 s later the invigilator on A saves an
//      accommodation (an ordinary "saved" line): the clock warning stays on A's status line for at least 8 s after it appeared
//   H2 the "saved" line is not lost: it shows on A's status line within 11 s of the warning
//   H3 a warning that needs the invigilator now (empty name on a decision) still shows at once over the clock warning
import { assert } from "./cdp.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const ROOM = "SKEW2";
const lang = `try { localStorage.setItem("lq-lang", "en"); } catch (e) {}`;
const FAST = `(() => { const real = Date.now.bind(Date); Date.now = () => real() + 10 * 60000; })();`;
const WATCH = `document.addEventListener("DOMContentLoaded", () => { window.__eng = []; const e = document.querySelector("#engine");
  new MutationObserver(() => window.__eng.push([performance.now(), e.className + " | " + e.textContent.trim()])).observe(e, { childList: true, characterData: true, subtree: true, attributes: true }); });`;
const CLOCK = /clock/i;

async function tab(browser, base, init = []) {
  const p = await browser.newPage(null, { initScripts: [lang, ...init] });
  await p.goto(`${base}/exam-dashboard.html?room=${ROOM}`);
  await p.waitFor(`window.__LQ_EXAM_DB && __LQ_EXAM_DB.board && __LQ_EXAM_DB.room === "${ROOM}"`, 8000);
  return p;
}
const acc = (p, seat) => p.evaluate(s => { document.querySelector("#accSeat").value = s; document.querySelector("#accBreaks").checked = true; document.querySelector("#accForm").requestSubmit(); }, seat);

export default async function ({ base, launch, check }) {
  const browser = await launch();
  let a = null, b = null;
  try {
    await check("H1/H2 the clock warning stays at least 8 s over an ordinary status line, which then still shows", async () => {
      const clear = await tab(browser, base);
      await clear.evaluate(r => localStorage.removeItem("lq-exam-board-" + r), ROOM); await clear.goto("about:blank"); await clear.close();
      a = await tab(browser, base, [WATCH]); b = await tab(browser, base, [FAST]);
      await acc(b, "4"); // time 10 min ahead: not counted on A
      await a.waitFor(`${CLOCK}.test(document.querySelector("#engine").textContent)`, 5000);
      const t0 = await a.evaluate(() => (window.__eng.find(x => /clock/i.test(x[1])) || [0])[0]);
      await sleep(1000);
      await acc(a, "5"); // an ordinary "saved" status
      await sleep(5500);
      const mid = await a.evaluate(() => document.querySelector("#engine").textContent.trim());
      assert(CLOCK.test(mid), "the clock warning was replaced within 8 s: " + mid);
      await a.waitFor(`/seat 5/i.test(document.querySelector("#engine").textContent)`, 6000);
      const eng = await a.evaluate(() => window.__eng);
      const firstOther = eng.find(x => x[0] > t0 && !CLOCK.test(x[1]));
      assert(firstOther && firstOther[0] - t0 >= 7900, "replaced after " + (firstOther ? Math.round(firstOther[0] - t0) : "?") + " ms: " + JSON.stringify(eng.slice(-4)));
      assert(firstOther[0] - t0 <= 11000, "the saved line came too late: " + Math.round(firstOther[0] - t0) + " ms");
      assert(/seat 5/i.test(firstOther[1]), "the next line is the saved one: " + firstOther[1]);
    });

    await check("H3 a warning for the invigilator still shows at once over the clock warning", async () => {
      assert(a && b, "no tabs (H1 failed)");
      await a.goto("about:blank"); await a.close(); // a fresh page: its first ignored change is shown again
      a = await tab(browser, base, [WATCH]);
      await acc(b, "10");
      await a.waitFor(`${CLOCK}.test(document.querySelector("#engine").textContent)`, 5000);
      await a.evaluate(() => { document.querySelector("#room").value = ""; document.querySelector("#joinForm").requestSubmit(); }); // empty room code
      await sleep(600);
      const now = await a.evaluate(() => { const e = document.querySelector("#engine"); return e.className + " | " + e.textContent.trim(); });
      assert(/warn/.test(now) && /room code/i.test(now) && !CLOCK.test(now), "the room-code warning must show at once: " + now);
      assert(!exceptions(a).length && !exceptions(b).length, "exceptions");
    });
  } finally {
    if (a) await a.close().catch(() => {});
    if (b) await b.close().catch(() => {});
    await browser.close();
  }
}
