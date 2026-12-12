// tests/e2e/exam-dashboard-clock-hold.e2e.mjs — the clock warning is not wiped at once by the next ordinary status line (Fable
// finding B on ba717db8, slot exam-1213, 2026-12-12). Written and locked BEFORE the product change
// (~/LENSIQ-field/evals/gate-hall-h/relock-1213/).
// Two dashboard tabs on one room: A (this device's clock) and B (clock 10 minutes fast, simulated by Date.now in B).
//   H1 B sends a change whose time does not count; A's status line shows the clock warning; 1 s later the invigilator on A saves an
//      accommodation (an ordinary "saved" line): the clock warning stays on A's status line for at least 8 s after it appeared
//   H2 the "saved" line is not lost: it shows on A's status line within 11 s of the warning
//   H3 a warning that needs the invigilator now (empty name on a decision) still shows at once over the clock warning
// RE-LOCK relock-1214s (2026-12-13, branch small-1214, owner entry 112 / parked 60 C D E; H1-H3 unchanged), each on a fresh room:
//   H4 (C) the device whose change was not used is told: B (clock fast) saves; A shows the clock warning and B's status line shows
//      that another device did not use the change made on B (within 6 s); A, whose clock is right, never shows that line
//   H5 (E) joining another room while the clock warning holds the status line shows the new room's "dashboard is open" line at
//      once (within 1.5 s), not up to 8 s later
//   H6 (D) importing an event file whose profile change times do not count says so in the status line (a warning)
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

    // RE-LOCK relock-1214s: H4-H6
    const fresh = async (room, init) => {
      const p = await browser.newPage(null, { initScripts: [lang, ...init] });
      await p.goto(`${base}/exam-dashboard.html?room=${room}`);
      await p.waitFor(`window.__LQ_EXAM_DB && __LQ_EXAM_DB.board && __LQ_EXAM_DB.room === "${room}"`, 8000);
      return p;
    };
    const engText = p => p.evaluate(() => { const e = document.querySelector("#engine"); return e.className + " | " + e.textContent.trim(); });
    const NOT_USED = /did not use/i;
    const extra = [];
    await check("H4 the device whose change was not used is told so; the device with the right clock is not", async () => {
      const a4 = await fresh("SKEW14", [WATCH]), b4 = await fresh("SKEW14", [FAST, WATCH]); extra.push(a4, b4);
      await acc(b4, "4");
      await a4.waitFor(`${CLOCK}.test(document.querySelector("#engine").textContent)`, 5000);
      await b4.waitFor(`${NOT_USED}.test(document.querySelector("#engine").textContent)`, 6000);
      const bt = await engText(b4);
      assert(/warn/.test(bt) && CLOCK.test(bt), "B's line is a clock warning: " + bt);
      await acc(a4, "5"); await sleep(1500);
      const ah = await a4.evaluate(() => window.__eng.map(x => x[1]));
      assert(!ah.some(x => NOT_USED.test(x)), "A (right clock) was told its change was not used: " + JSON.stringify(ah.slice(-4)));
      assert(!exceptions(a4).length && !exceptions(b4).length, "exceptions");
    });

    await check("H5 joining another room during the clock warning hold shows the new room's line at once", async () => {
      const a5 = await fresh("SKEW15", [WATCH]), b5 = await fresh("SKEW15", [FAST]); extra.push(a5, b5);
      await acc(b5, "4");
      await a5.waitFor(`${CLOCK}.test(document.querySelector("#engine").textContent)`, 5000);
      await a5.evaluate(() => { document.querySelector("#room").value = "SKEW16"; document.querySelector("#joinForm").requestSubmit(); });
      await a5.waitFor(`__LQ_EXAM_DB.room === "SKEW16"`, 3000);
      await sleep(1500);
      const t = await engText(a5);
      assert(/SKEW16/.test(t) && !CLOCK.test(t), "the new room's line must show within 1.5 s: " + t);
      assert(!exceptions(a5).length, "exceptions");
    });

    await check("H6 importing a file whose profile change times do not count says so", async () => {
      const a6 = await fresh("SKEW17", [WATCH]); extra.push(a6);
      await sleep(500);
      await a6.evaluate(() => {
        const now = Date.now(), msgs = [{ v: 1, type: "prof", room: "SKEW17", t: now, profiles: { 7: { breaks: true } }, pt: { 7: now + 3600000 } }];
        const dt = new DataTransfer(); dt.items.add(new File([JSON.stringify({ format: "lensiq-exam", v: 1, msgs })], "ev.json", { type: "application/json" }));
        const inp = document.querySelector("#importFile"); inp.files = dt.files; inp.dispatchEvent(new Event("change", { bubbles: true }));
      });
      await a6.waitFor(`/imported file/i.test(document.querySelector("#engine").textContent)`, 4000);
      const t = await engText(a6);
      assert(/warn/.test(t) && CLOCK.test(t), "a clock warning about the imported file: " + t);
      assert(!exceptions(a6).length, "exceptions");
    });
    for (const p of extra) await p.close().catch(() => {});
  } finally {
    if (a) await a.close().catch(() => {});
    if (b) await b.close().catch(() => {});
    await browser.close();
  }
}
