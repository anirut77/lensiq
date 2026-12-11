// tests/e2e/exam-dashboard-tabs.e2e.mjs — exam dashboard, two tabs on the same room (Fable review of integ-exam 47416f68, risk
// before merge, 2026-12-11). Written and locked BEFORE the product change (~/LENSIQ-field/evals/gate-hall-h/relock-1211b/).
// Two dashboard tabs (same browser, same localStorage) on one room both receive the room's events (here: the same node event
// file imported in each). Each tab keeps its own board in memory and writes it to localStorage.
//   T1  tab A records a decision and is closed; then tab B (no unsaved change, its board is older) is closed: a fresh tab still
//       shows A's decision
//   T2  tab A and then tab B each record a decision on a DIFFERENT alert (B saves after A): after both are closed, a fresh tab
//       shows both decisions
//   T3  storage full (localStorage.setItem throws QuotaExceededError): recording a decision does not throw, and the page says
//       in its status line that the board could not be saved on this device (page language TH / EN / ZH; no Thai in EN / ZH)
import { assert } from "./cdp.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const ROOM = "TABS2";
const THAI = /[ก-ฺเ-๛]/;
const T0 = Date.UTC(2026, 11, 11, 3, 0, 0);
const FILE = JSON.stringify({ format: "lensiq-exam", v: 1, msgs: [
  { v: 1, type: "ev", room: ROOM, node: "tabsnode01", src: "hall", seat: "4", sig: "phone", lvl: "check", t: T0 },
  { v: 1, type: "ev", room: ROOM, node: "tabsnode01", src: "hall", seat: "3", sig: "extra", lvl: "watch", t: T0 + 5000, dur: 5000 },
  { v: 1, type: "ev", room: ROOM, node: "tabsnode01", src: "hall", seat: "2", sig: "lean", lvl: "watch", t: T0 + 9000 },
] });
const lang = l => `try { localStorage.setItem("lq-lang", ${JSON.stringify(l)}); } catch (e) {}`;

async function tab(browser, base, l = "th", init = []) {
  const p = await browser.newPage(null, { initScripts: [lang(l), ...init] });
  await p.goto(`${base}/exam-dashboard.html?room=${ROOM}`);
  await p.waitFor(`window.__LQ_EXAM_DB && __LQ_EXAM_DB.board && __LQ_EXAM_DB.room === "${ROOM}"`, 8000);
  return p;
}
async function importFile(p) {
  await p.evaluate(text => {
    const dt = new DataTransfer(); dt.items.add(new File([text], "node.json", { type: "application/json" }));
    const inp = document.querySelector("#importFile"); inp.files = dt.files; inp.dispatchEvent(new Event("change", { bubbles: true }));
  }, FILE);
  await p.waitFor("['phone', 'extra', 'lean'].every(s => __LQ_EXAM_DB.board.alerts.some(a => a.sig === s))", 4000);
}
async function decide(p, sig, act, who) {
  await p.evaluate(w => { document.querySelector("#who").value = w; }, who);
  await p.evaluate((s, a) => { const id = __LQ_EXAM_DB.board.alerts.find(x => x.sig === s).id;
    document.querySelector(`#queue .alert[data-id='${id}'] [data-act=${a}]`).click(); }, sig, act);
}
const statusOf = (p, sig) => p.evaluate(s => { const a = __LQ_EXAM_DB.board.alerts.find(x => x.sig === s); return a ? a.status + ":" + a.acts.map(x => x.who).join("+") : null; }, sig);
/** leave the page the way a closed tab does: pagehide runs (navigating away fires it reliably) */
async function leave(p) { await p.goto("about:blank"); await sleep(300); await p.close(); }
async function clearRoom(browser, base) {
  const p = await tab(browser, base);
  await p.evaluate(r => { for (const k of Object.keys(localStorage)) if (k === "lq-exam-board-" + r) localStorage.removeItem(k); }, ROOM);
  await p.goto("about:blank"); await p.close();
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("T1 a stale second tab that closes after the first tab decided and closed does not undo the decision", async () => {
      await clearRoom(browser, base);
      const a = await tab(browser, base), b = await tab(browser, base);
      await importFile(a); await importFile(b);
      await sleep(900); // both tabs have saved their import: B has no unsaved change from here on
      await decide(a, "phone", "going", "A. Nid");
      await sleep(900); // A has saved its decision
      assert((await statusOf(a, "phone")) === "going:A. Nid", "decision recorded in A");
      await leave(a); // A closed first ...
      await leave(b); // ... then the stale tab B
      const c = await tab(browser, base);
      assert((await statusOf(c, "phone")) === "going:A. Nid", "A's decision in a fresh tab after B closed: " + await statusOf(c, "phone"));
      assert(!exceptions(c).length, "exceptions: " + JSON.stringify(exceptions(c).slice(0, 2)));
      await leave(c);
    });

    await check("T2 two tabs deciding different alerts (the second tab saves last): both decisions are kept", async () => {
      await clearRoom(browser, base);
      const a = await tab(browser, base), b = await tab(browser, base);
      await importFile(a); await importFile(b);
      await sleep(900);
      await decide(a, "phone", "going", "A. Nid");
      await sleep(900); // A saved
      await decide(b, "extra", "noissue", "B. Chai");
      await sleep(900); // B saved, after A
      await leave(a); await leave(b);
      const c = await tab(browser, base);
      const st = { phone: await statusOf(c, "phone"), extra: await statusOf(c, "extra"), lean: await statusOf(c, "lean") };
      assert(st.phone === "going:A. Nid" && st.extra === "closed:B. Chai" && st.lean === "open:", "both decisions kept: " + JSON.stringify(st));
      assert(!exceptions(c).length, "exceptions: " + JSON.stringify(exceptions(c).slice(0, 2)));
      await leave(c);
    });

    // RE-LOCK relock-1211f (Fable follow-up of integ-exam2, STRICTER): T3 also in Chinese (the zh string existed but was untested)
    for (const l of ["th", "en", "zh"]) {
      await check(`T3 storage full [${l}]: a decision does not throw and the status line says the board could not be saved`, async () => {
        await clearRoom(browser, base);
        const a = await tab(browser, base, l);
        await importFile(a);
        await sleep(900);
        const before = await a.evaluate(() => document.querySelector("#engine").textContent.trim());
        await a.evaluate(() => { const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function (k, v) { if (/^lq-exam-board-/.test(k)) throw new DOMException("full", "QuotaExceededError"); return set.call(this, k, v); }; });
        await decide(a, "phone", "going", "A. Nid");
        await a.waitFor(`(e => e.classList.contains("warn") || e.classList.contains("err"))(document.querySelector("#engine"))
          && document.querySelector("#engine").textContent.trim() !== ${JSON.stringify(before)}`, 4000);
        const msg = await a.evaluate(() => document.querySelector("#engine").textContent.trim());
        assert(msg.length > 10, "a message: " + msg);
        if (l === "en") assert(!THAI.test(msg) && /sav|stor/i.test(msg), "English message about saving: " + msg);
        else if (l === "zh") assert(!THAI.test(msg) && /保存|存储/.test(msg), "Chinese message about saving: " + msg);
        else assert(/บันทึก|เก็บ/.test(msg), "Thai message about saving: " + msg);
        assert((await statusOf(a, "phone")) === "going:A. Nid", "the decision stays on screen");
        assert(!exceptions(a).length, "exceptions: " + JSON.stringify(exceptions(a).slice(0, 2)));
        await a.close();
      });
    }
  } finally { await browser.close(); }
}
