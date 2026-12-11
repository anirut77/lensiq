// tests/e2e/exam-dashboard-clock.e2e.mjs — a profile change from a device whose clock runs fast is not applied (its time does not
// count: lensiq-exam.js okTime) and the invigilator is told (Fable note on c5413616, slot exam-1212, 2026-12-12). Written and
// locked BEFORE the product change (~/LENSIQ-field/evals/gate-hall-h/relock-1212a/).
// Two dashboard tabs on one room: A (this device's clock) and B (clock 10 minutes fast, simulated by Date.now in B).
//   C1 both tabs hold a profile for seat 3 (set in A); B removes it and then sends two more changes within a few seconds: A keeps
//      the seat 3 profile (the removal's time does not count) and A's status line says, in the page language, that a change from
//      another device was ignored and its clock should be checked; the message appears ONCE for that burst, not per message
//   C2 the same in English and Chinese (no Thai letter)
//   C3 (relock-1213, Fable finding A, 2026-12-12) the line says the two devices' clocks disagree and asks to check BOTH clocks; it
//      does not blame only the other device (the device showing it may be the one whose clock is wrong)
import { assert } from "./cdp.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const ROOM = "SKEW1"; // no "clock" in the room name (the joined line shows it)
const THAI = /[ก-ฺเ-๛]/;
const lang = l => `try { localStorage.setItem("lq-lang", ${JSON.stringify(l)}); } catch (e) {}`;
const FAST = `(() => { const real = Date.now.bind(Date); Date.now = () => real() + 10 * 60000; })();`;
// every text the status line shows is recorded (a MutationObserver on #engine)
const WATCH = `document.addEventListener("DOMContentLoaded", () => { window.__eng = []; const e = document.querySelector("#engine");
  new MutationObserver(() => window.__eng.push(e.className + " | " + e.textContent.trim())).observe(e, { childList: true, characterData: true, subtree: true, attributes: true }); });`;

async function tab(browser, base, l, init = []) {
  const p = await browser.newPage(null, { initScripts: [lang(l), ...init] });
  await p.goto(`${base}/exam-dashboard.html?room=${ROOM}`);
  await p.waitFor(`window.__LQ_EXAM_DB && __LQ_EXAM_DB.board && __LQ_EXAM_DB.room === "${ROOM}"`, 8000);
  return p;
}
const acc = (p, seat) => p.evaluate(s => { document.querySelector("#accSeat").value = s; document.querySelector("#accBreaks").checked = true; document.querySelector("#accForm").requestSubmit(); }, seat);

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const l of ["th", "en", "zh"]) {
      await check(`C1/C2 [${l}] a removal from a fast-clock tab is not applied and the invigilator is told once per burst`, async () => {
        const clear = await tab(browser, base, l);
        await clear.evaluate(r => localStorage.removeItem("lq-exam-board-" + r), ROOM); await clear.goto("about:blank"); await clear.close();
        const a = await tab(browser, base, l, [WATCH]), b = await tab(browser, base, l, [FAST]);
        try {
          await acc(a, "3");
          await b.waitFor('!!__LQ_EXAM_DB.board.profiles["3"]', 3000); // B got A's profile
          await sleep(500);
          await b.evaluate(() => document.querySelector('#accList [data-unacc="3"]').click()); // removal, time 10 min ahead
          await sleep(300); await acc(b, "6"); await sleep(300); await acc(b, "7"); // two more changes in the same burst
          await sleep(1200);
          assert(await a.evaluate(() => !!__LQ_EXAM_DB.board.profiles["3"]), "A must keep the seat 3 profile: the removal's time does not count");
          const eng = await a.evaluate(() => window.__eng || []);

          const re = { th: /นาฬิกา/, en: /clock/i, zh: /时钟|时间/ }[l];
          const hits = [...new Set(eng.filter(x => re.test(x)).map(x => x.split(" | ")[1]))];
          assert(hits.length >= 1, `the status line never said a change was ignored (clock): ${JSON.stringify(eng.slice(-6))}`);
          assert(/warn|err/.test(eng.find(x => re.test(x)) || ""), "shown as a warning: " + JSON.stringify(eng.slice(-6)));
          if (l !== "th") assert(!THAI.test(hits[0]), "no Thai in " + l + ": " + hits[0]);
          // relock-1213 (Fable finding A): either device may be the one with the wrong clock, so the line says the two devices' clocks
          // disagree and asks to check BOTH, and no longer blames only the other device
          const both = { th: /ทั้งสองเครื่อง/, en: /\bboth\b/i, zh: /两台/ }[l];
          const blame = { th: /เวลาของเครื่องนั้นไม่ตรง|ตรวจนาฬิกาของเครื่องนั้น/, en: /that device(’|')s (time|clock)/i, zh: /该设备的时间不对|检查该设备的时钟/ }[l];
          assert(both.test(hits[0]), "the line must ask to check both devices' clocks: " + hits[0]);
          assert(!blame.test(hits[0]), "the line must not blame only the other device: " + hits[0]);
          const shows = eng.reduce((n, x, i) => n + (re.test(x) && !(i && re.test(eng[i - 1])) ? 1 : 0), 0);
          assert(shows === 1, `shown once for the burst, not per message: ${shows} times (${JSON.stringify(eng.slice(-8))})`);
          assert(!exceptions(a).length && !exceptions(b).length, "exceptions");
        } finally { await a.close(); await b.close(); }
      });
    }
  } finally { await browser.close(); }
}
