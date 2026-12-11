// tests/e2e/exam-dashboard-profiles.e2e.mjs — exam dashboard, two tabs on one room keep the accommodation profiles right (Fable
// follow-up of integ-exam2 87a1c98c, 2026-12-11). Written and locked BEFORE the product change (~/LENSIQ-field/evals/gate-hall-h/relock-1211f/).
// A profile decides which signals are raised for a candidate with an approved accommodation, so a lost or resurrected profile
// changes what the camera reports. Two dashboard tabs (same browser, same localStorage) on one room:
//   P1 tab B misses the page-channel message (relay outage, simulated by dropping "prof" messages in B) while tab A adds a
//      profile for seat 3; B then saves its own change last: a fresh tab still has the seat 3 profile
//   P2 both tabs have the seat 3 profile; tab A removes it; tab B (which still holds the old copy) saves after A: a fresh tab has
//      NO profile for seat 3 (the removal is not undone)
//   P3 the profile set the fresh tab sends to the room's nodes ("prof" message) matches: seat 3 present after P1, absent after P2
import { assert } from "./cdp.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const ROOM = "PROF2";
const T0 = Date.UTC(2026, 11, 11, 4, 0, 0);
const FILE = JSON.stringify({ format: "lensiq-exam", v: 1, msgs: [
  { v: 1, type: "ev", room: ROOM, node: "profnode01", src: "hall", seat: "4", sig: "phone", lvl: "check", t: T0 },
  { v: 1, type: "ev", room: ROOM, node: "profnode01", src: "hall", seat: "2", sig: "lean", lvl: "watch", t: T0 + 9000 },
] });
const TH = `try { localStorage.setItem("lq-lang", "th"); } catch (e) {}`;
// B misses every "prof" message on the page channel (other messages still arrive)
const DROP_PROF = `(() => { const BC = window.BroadcastChannel; if (!BC) return;
  window.BroadcastChannel = function (name) { const bc = new BC(name); let h = null;
    Object.defineProperty(bc, "onmessage", { configurable: true, get: () => h, set: f => { h = f; } });
    BC.prototype.addEventListener.call(bc, "message", e => { if (h && !(e.data && e.data.type === "prof")) h.call(bc, e); });
    return bc; }; window.BroadcastChannel.prototype = BC.prototype; })();`;
// every "prof" message a page posts on the channel is recorded
const SPY = `(() => { const BC = window.BroadcastChannel; if (!BC) return; const post = BC.prototype.postMessage; window.__profSent = [];
  BC.prototype.postMessage = function (m) { try { if (m && m.type === "prof") window.__profSent.push(Object.keys(m.profiles || {}).sort().join(",")); } catch (e) {} return post.call(this, m); }; })();`;

async function tab(browser, base, init = []) {
  const p = await browser.newPage(null, { initScripts: [TH, ...init] });
  await p.goto(`${base}/exam-dashboard.html?room=${ROOM}`);
  await p.waitFor(`window.__LQ_EXAM_DB && __LQ_EXAM_DB.board && __LQ_EXAM_DB.room === "${ROOM}"`, 8000);
  return p;
}
async function importFile(p) {
  await p.evaluate(text => {
    const dt = new DataTransfer(); dt.items.add(new File([text], "node.json", { type: "application/json" }));
    const inp = document.querySelector("#importFile"); inp.files = dt.files; inp.dispatchEvent(new Event("change", { bubbles: true }));
  }, FILE);
  await p.waitFor("['phone', 'lean'].every(s => __LQ_EXAM_DB.board.alerts.some(a => a.sig === s))", 4000);
}
async function addProfile(p, seat) {
  await p.evaluate(s => { document.querySelector("#accSeat").value = s; document.querySelector("#accBreaks").checked = true; document.querySelector("#accForm").requestSubmit(); }, seat);
  await p.waitFor(`!!__LQ_EXAM_DB.board.profiles["${seat}"]`, 3000);
}
async function decide(p, sig, act, who) {
  await p.evaluate(w => { document.querySelector("#who").value = w; }, who);
  await p.evaluate((s, a) => { const id = __LQ_EXAM_DB.board.alerts.find(x => x.sig === s).id;
    document.querySelector(`#queue .alert[data-id='${id}'] [data-act=${a}]`).click(); }, sig, act);
}
const hasProf = (p, seat) => p.evaluate(s => !!__LQ_EXAM_DB.board.profiles[s], seat);
async function leave(p) { await p.goto("about:blank"); await sleep(300); await p.close(); }
async function clearRoom(browser, base) {
  const p = await tab(browser, base);
  await p.evaluate(r => { localStorage.removeItem("lq-exam-board-" + r); }, ROOM);
  await p.goto("about:blank"); await p.close();
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("P1 a profile added in tab A survives a stale tab B (missed the channel message) that saves last", async () => {
      await clearRoom(browser, base);
      const a = await tab(browser, base), b = await tab(browser, base, [DROP_PROF]);
      await importFile(a); await importFile(b);
      await sleep(900);
      await addProfile(a, "3");
      await sleep(900); // A saved the profile
      assert(!(await hasProf(b, "3")), "B really missed the profile (the simulated outage works)");
      await decide(b, "phone", "going", "B. Chai"); // B's own change, saved after A
      await sleep(900);
      await leave(a); await leave(b);
      const c = await tab(browser, base, [SPY]);
      assert(await hasProf(c, "3"), "the seat 3 profile after B saved last: " + JSON.stringify(await c.evaluate(() => __LQ_EXAM_DB.board.profiles)));
      assert((await c.evaluate(() => (__LQ_EXAM_DB.board.alerts.find(x => x.sig === "phone") || {}).status)) === "going", "B's decision kept too");
      const sent = await c.evaluate(() => window.__profSent || []);
      assert(sent.length >= 1 && sent[sent.length - 1].split(",").includes("3"), "P3: the fresh tab sends seat 3 to the nodes: " + JSON.stringify(sent));
      assert(!exceptions(c).length, "exceptions: " + JSON.stringify(exceptions(c).slice(0, 2)));
      await leave(c);
    });

    await check("P2 a profile removed in tab A stays removed when tab B (old copy) saves after A", async () => {
      await clearRoom(browser, base);
      const a = await tab(browser, base), b = await tab(browser, base);
      await importFile(a); await importFile(b);
      await sleep(900);
      await addProfile(a, "3");
      await b.waitFor('!!__LQ_EXAM_DB.board.profiles["3"]', 3000); // B got it over the page channel
      await sleep(900);
      await a.evaluate(() => document.querySelector('#accList [data-unacc="3"]').click());
      await a.waitFor('!__LQ_EXAM_DB.board.profiles["3"]', 3000);
      await sleep(900); // A saved the removal
      await decide(b, "lean", "noissue", "B. Chai"); // B saves after A
      await sleep(900);
      await leave(a); await leave(b);
      const c = await tab(browser, base, [SPY]);
      assert(!(await hasProf(c, "3")), "the seat 3 profile came back after B saved: " + JSON.stringify(await c.evaluate(() => __LQ_EXAM_DB.board.profiles)));
      assert((await c.evaluate(() => (__LQ_EXAM_DB.board.alerts.find(x => x.sig === "lean") || {}).status)) === "closed", "B's decision kept");
      const sent = await c.evaluate(() => window.__profSent || []);
      assert(sent.length >= 1 && !sent[sent.length - 1].split(",").includes("3"), "P3: the fresh tab does not send seat 3 to the nodes: " + JSON.stringify(sent));
      assert(!exceptions(c).length, "exceptions: " + JSON.stringify(exceptions(c).slice(0, 2)));
      await leave(c);
    });
  } finally { await browser.close(); }
}
