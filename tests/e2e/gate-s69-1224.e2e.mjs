// tests/e2e/gate-s69-1224.e2e.mjs — S69 (owner entry 207): LENSIQ Gate honesty fixes on the pages. FIXED TEST, written and
// locked (evals-locks/gate-s69-1224.sha256) BEFORE the product change. Synthetic demo plate and the ?fakedet plate seam.
//   E1 the box the guard tapped belongs to the car in front of the camera: after that car is saved, cleared, or the next
//      sample car is shown, "read now" looks for the plate again (a tapped box is read without the plate-likeness guard and
//      counts as a "tap needed"); while the same car is being handled the box is kept.
//   E2 the correction log on screen is the stored one: a correction made while confirming shows at once, and the log is
//      still there after a reload.
//   E3 retention removes old corrections without the "changed or deleted afterwards" warning, also after the next correction
//      and after a reload; an entry deleted by hand still raises it.
//   E4 village: a visitor on a pass who was refused raises no overstay alert; one who was let in does.
import { assert } from "./cdp.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const INIT = "window.confirm=()=>true;window.print=()=>{};window.__plate={text:'1กข 2345',conf:0.95,province:'bangkok'};window.__LQ_FAKE_PLATE=()=>window.__plate;" +
  "window.__LQ_RELAY_HOOK=async()=>({ok:true,how:'sent'});";

async function ready(page, ns) {
  await page.waitFor(`!!document.querySelector("#gkAck1") && !!window.${ns}`, 8000);
  await page.evaluate(() => {
    if (!document.querySelector("#gkSetup, .gk-setup").closest("[hidden]")) {
      document.querySelector("#gkAck1").click(); document.querySelector("#gkAck2").click(); document.querySelector("#gkAckBtn").click();
    }
    document.querySelector("#gkDemoBtn").click();
  });
  await page.waitFor(`!document.querySelector("#gkReadBtn").disabled`, 8000);
}
const settled = (page, ns) => page.waitFor(`document.querySelector("#gkPlate").value !== "" && !!window.${ns}.kit.lane.read && !window.${ns}.kit.lane.busy`, 8000);
/** the guard taps the picture (a real pointer sequence on the overlay) */
async function tap(page, ns) {
  await page.evaluate(() => {
    const ov = document.querySelector("#gkOverlay"), r = ov.getBoundingClientRect();
    ov.setPointerCapture = () => {}; // a synthetic pointer id cannot be captured
    for (const t of ["pointerdown", "pointerup"]) {
      ov.dispatchEvent(new PointerEvent(t, { pointerId: 1, bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.6 }));
    }
  });
  await settled(page, ns);
}
async function read(page, ns) {
  await page.evaluate(() => document.querySelector("#gkReadBtn").click());
  await sleep(50);
  await settled(page, ns);
  return page.evaluate(n => window[n].kit.lane.read.tapped, ns);
}
const auditView = page => page.evaluate(() => {
  const el = document.querySelector("#pkAudit");
  return { kind: el.querySelector(".gk-valid").dataset.kind, rows: el.querySelectorAll("tbody tr td:nth-child(6)").length, stored: window.__LQ_PK.kit.audit().length };
});

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const open = async url => { const p = await browser.newPage(null, { initScripts: [INIT], isolated: true }); await p.goto(url); return p; };
  try {
    await check("E1 a tapped box is dropped when the car is saved, cleared or replaced, and kept while it is handled", async () => {
      const page = await open(`${base}/parking.html?cpu&fakedet`), ns = "__LQ_PK";
      await ready(page, ns);
      await tap(page, ns);
      assert(await page.evaluate(() => window.__LQ_PK.kit.lane.read.tapped === true), "control: a tapped read is flagged");
      assert((await read(page, ns)) === true, "same car, read again: the box is kept");
      await page.evaluate(() => document.querySelector('[data-act="in"]').click());
      await page.waitFor(`!window.__LQ_PK.kit.lane.read`, 4000);
      assert((await read(page, ns)) === false, "after saving, the next car is not read with the old box");
      await tap(page, ns);
      await page.evaluate(() => document.querySelector("#gkClear").click());
      assert((await read(page, ns)) === false, "after clear");
      await tap(page, ns);
      await page.evaluate(() => document.querySelector("#gkNextBtn").click());
      assert((await read(page, ns)) === false, "after the next sample car");
      await page.close();
    });

    await check("E2 the correction log shows a confirm-time correction at once and is still there after a reload", async () => {
      const page = await open(`${base}/parking.html?cpu&fakedet`), ns = "__LQ_PK";
      await ready(page, ns);
      await read(page, ns);
      await page.evaluate(() => {
        const p = document.querySelector("#gkPlate"); p.value = "1กข 2346"; p.dispatchEvent(new Event("input", { bubbles: true }));
        document.querySelector('[data-act="in"]').click();
      });
      await page.waitFor(`window.__LQ_PK.kit.audit().length === 1`, 4000);
      await sleep(100);
      let v = await auditView(page);
      assert(v.kind === "ok" && v.rows === 1, "on screen at once " + JSON.stringify(v));
      await sleep(300);
      await page.goto(`${base}/parking.html?cpu&fakedet&again=1`);
      await page.waitFor(`!!window.__LQ_PK && window.__LQ_PK.kit.audit().length === 1`, 8000);
      await sleep(200);
      v = await auditView(page);
      assert(v.stored === 1 && v.kind === "ok" && v.rows === 1, "after a reload " + JSON.stringify(v));
      await page.close();
    });

    await check("E3 retention does not raise the tamper warning; a deleted entry still does", async () => {
      const page = await open(`${base}/parking.html?cpu&fakedet`);
      await page.waitFor(`!!window.__LQ_PK`, 8000);
      await page.evaluate(() => window.__LQ_PK.store.ready.then(() => {
        const s = window.__LQ_PK.store, now = Date.now(), DAY = 86400000;
        let c = [];
        for (const days of [120, 100, 3, 2, 1]) {
          const e = window.LQPlate.auditAppend(c, { ref: "ev", field: "plate", from: "a" + days, to: "b", by: "op", at: now - days * DAY });
          c = c.concat(e); s.put({ id: "au-" + String(e.seq).padStart(7, "0"), kind: "au", ...e });
        }
        window.__LQ_PK.kit.purge(); window.__LQ_PK.kit.renderAudit();
      }));
      let v = await auditView(page);
      assert(v.stored === 3 && v.kind === "ok", "two old entries removed, no warning " + JSON.stringify(v));
      await page.evaluate(() => {
        const s = window.__LQ_PK.store;
        s.put({ id: "ev-x", kind: "ev", at: Date.now(), dir: "in", key: "กข1", province: "" });
        window.__LQ_PK.kit.correct(s.get("ev-x"), "key", "กข2", "test"); window.__LQ_PK.kit.renderAudit();
      });
      v = await auditView(page);
      assert(v.stored === 4 && v.kind === "ok", "next correction joins the same chain " + JSON.stringify(v));
      await sleep(300);
      await page.goto(`${base}/parking.html?cpu&fakedet&again=1`);
      await page.waitFor(`!!window.__LQ_PK && window.__LQ_PK.kit.audit().length === 4`, 8000);
      await sleep(200);
      v = await auditView(page);
      assert(v.kind === "ok" && v.rows === 4, "after a reload " + JSON.stringify(v));
      await page.evaluate(() => { const a = window.__LQ_PK.kit.audit(); window.__LQ_PK.store.del(a[1].id); window.__LQ_PK.kit.renderAudit(); });
      v = await auditView(page);
      assert(v.kind === "err", "control: an entry deleted by hand is reported " + JSON.stringify(v));
      await page.close();
    });

    await check("E4 village: no overstay alert for a refused visitor, one for a visitor who was let in", async () => {
      const page = await open(`${base}/village.html?cpu&fakedet`), ns = "__LQ_VG";
      await ready(page, ns);
      const alerts = async (plate, action) => {
        await page.evaluate(t => {
          document.querySelector("#vgVisHouse").value = "88"; document.querySelector("#vgVisPlate").value = t; document.querySelector("#vgVisMake").click();
          window.__plate = { text: t, conf: 0.95, province: "bangkok" };
        }, plate);
        await read(page, ns);
        const n = await page.evaluate(() => window.__LQ_VG.store.list("ev").length);
        await page.evaluate(a => document.querySelector(`[data-act="${a}"]`).click(), action);
        await page.waitFor(`window.__LQ_VG.store.list("ev").length === ${n + 1}`, 4000);
        await page.evaluate(() => {
          const s = window.__LQ_VG.store, p = s.get("pass-" + window.__LQ_VG.lastPass.code);
          p.to = Date.now() - 40 * 60000; s.put(p); window.dispatchEvent(new CustomEvent("lq-lang", { detail: { lang: "th" } }));
        });
        return page.evaluate(() => [...document.querySelectorAll("#vgAlerts [data-over]")].filter(e => e.dataset.over === window.__LQ_VG.lastPass.code).length);
      };
      assert((await alerts("กท 4567", "refuse")) === 0, "refused visitor: no overstay alert");
      assert((await alerts("ขค 789", "open")) === 1, "control: a visitor who was let in and stayed");
      await page.close();
    });
  } finally { await browser.close(); }
}
