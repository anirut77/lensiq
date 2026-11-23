// tests/e2e/gate-85-states.e2e.mjs — Gate acceptance sheet (docs/acceptance/gate.md, locked 2026-11-18) must-do 7 (page
// half) and criterion E (error states). FIXED TEST written and locked (evals-locks/gate-85.sha256) BEFORE any product
// change of branch gate-85 (base origin/main 190f0e79). Fake camera (tests/e2e/fake-cams.js) and the ?fakedet plate seam;
// no photo of a person or of a real vehicle. Each state is checked in Thai, English and Chinese on a fresh page load
// (lq-lang); "plain message" = a non-empty text in that language (no Thai letter in English / Chinese outside lang="th"
// plate data) and nothing left busy (no [aria-busy=true]).
//   F7a parking: the guard types a numbers-only plate ("70-1234") and a legacy plate ("ก 1234"): each gets its own
//       "check again" note (warn, not the plain "format ok", the two notes differ), entry is saved under the plate key, the
//       exit pairs with that entry (not a lost ticket).
//   F7b village: a numbers-only resident plate is accepted in the resident list and a typed "70-1234" shows the resident
//       banner for that house; nothing opens by itself.
//   E2  camera that opens but never sends a frame (parking.html, village.html): within 12 s the status says so (warn or
//       err, not "camera on"), "read now" stays disabled, nothing is busy, no uncaught error.
//   E3  crash guard loaded on gate.html, parking.html and village.html (window.LQCrashGuard), and after a crash restart
//       (the marker the dying page leaves in sessionStorage) each page shows the restart note in the page language.
import { assert } from "./cdp.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const THAI = /[ก-ฺเ-๛]/; // Thai letters, not the baht sign U+0E3F
const LANGS = ["th", "en", "zh"];
const lang = l => `try { localStorage.setItem("lq-lang", ${JSON.stringify(l)}); } catch (e) {}`;
const INIT = "window.confirm=()=>true;window.print=()=>{};window.prompt=()=>'test';window.__plate={text:'1กข 2345',conf:0.95,province:'bangkok'};window.__LQ_FAKE_PLATE=()=>window.__plate;" +
  "window.__relay=[];window.__LQ_RELAY_HOOK=async r=>{window.__relay.push(r);return {ok:true,how:'sent'};};";
const ONE_CAM = `window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" };`;
const FROZEN = `window.__LQ_FAKE.freeze("fake-cam-1", true);`;
const CRASHED = `if (window.name !== "lq-restarted") { window.name = "lq-restarted"; try { sessionStorage.setItem("lq-heavy", "1"); } catch (e) {} }`;

/** visible text of a node without lang="th" plate data */
const textOf = sel => `(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null;
  const c = el.cloneNode(true); c.querySelectorAll('[lang="th"]').forEach(x => x.remove()); return c.textContent.trim(); })()`;

async function plain(page, sel, l, label, re) {
  const text = await page.evaluate(textOf(sel));
  const busy = await page.evaluate(() => document.querySelectorAll("[aria-busy=true]").length);
  assert(text && text.length >= (l === "zh" ? 2 : 6), `${label} [${l}]: no message in ${sel}: ${JSON.stringify(text)}`);
  if (l !== "th") assert(!THAI.test(text), `${label} [${l}]: Thai letters in ${sel}: ${text.slice(0, 160)}`);
  if (re && re[l]) assert(re[l].test(text), `${label} [${l}]: ${sel} does not say it: ${text.slice(0, 160)}`);
  assert(busy === 0, `${label} [${l}]: ${busy} control(s) left busy`);
  return text;
}

async function ack(page) {
  await page.waitFor(`!!document.querySelector("#gkAck1") && !!window.LQI18N`, 8000);
  await page.evaluate(() => {
    document.querySelector("#gkOp").value = "op1"; const g = document.querySelector("#gkGate"); if (g) g.value = "g1";
    document.querySelector("#gkAck1").click(); document.querySelector("#gkAck2").click(); document.querySelector("#gkAckBtn").click();
  });
}
async function typePlate(page, text) {
  await page.evaluate(t => { const p = document.querySelector("#gkPlate"); p.value = t; p.dispatchEvent(new Event("input", { bubbles: true })); }, text);
  await sleep(100);
  return page.evaluate(() => { const v = document.querySelector("#gkValid"); return { kind: v.dataset.kind, text: v.textContent.trim() }; });
}
const act = (page, id) => page.evaluate(id => document.querySelector(`[data-act="${id}"]`).click(), id);

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  const open = async (url, l, init = []) => {
    const page = await browser.newPage(null, { initScripts: [lang(l), INIT, ...init], isolated: true });
    await page.goto(url);
    return page;
  };
  try {
    for (const l of LANGS) {
      await check(`F7a parking numbers-only + legacy plates typed by the guard [${l}]: own warn notes, entry saved, exit pairs`, async () => {
        const page = await open(`${base}/parking.html?cpu&fakedet`, l);
        try {
          await ack(page);
          const ok = await typePlate(page, "1กข 2345");
          assert(ok.kind === "ok", "a normal plate is plain ok " + JSON.stringify(ok));
          const seen = [];
          for (const [typed, key] of [["70-1234", "701234"], ["ก 1234", "ก1234"]]) {
            const v = await typePlate(page, typed);
            assert(v.kind === "warn", `${typed}: a check-again note, got ${JSON.stringify(v)}`);
            assert(v.text && v.text !== ok.text, `${typed}: not the plain 'format ok' text`);
            if (l !== "th") assert(!THAI.test(v.text), `${typed} [${l}]: Thai in the note: ${v.text}`);
            seen.push(v.text);
            assert(await page.evaluate(() => !document.querySelector('[data-act="in"]').disabled), `${typed}: entry button enabled`);
            await act(page, "in");
            await sleep(150);
            const inside = await page.evaluate(() => window.LQGateRules.occupancy(window.__LQ_PK.store.list("ev")).map(e => e.key));
            assert(inside.includes(key), `${typed}: entry saved under ${key}: ${inside}`);
          }
          assert(seen[0] !== seen[1], "numbers-only and legacy notes differ: " + JSON.stringify(seen));
          await page.evaluate(() => { const s = window.__LQ_PK.store; for (const e of s.list("ev")) { e.at = Date.now() - 30 * 60000; s.put(e); } });
          await typePlate(page, "70-1234");
          await act(page, "out");
          await page.waitFor(`!document.querySelector("#pkPay").hidden`, 4000);
          const r = await page.evaluate(() => window.__LQ_PK.pay.result);
          assert(r && r.rule !== "lost", "numbers-only exit pairs with its entry " + JSON.stringify(r));
          await plain(page, "#gkValid", l, "numbers-only note");
          assert(!exceptions(page).length, "exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
        } finally { await page.close(); }
      });
    }

    await check("F7b village: numbers-only resident plate accepted; typed 70-1234 shows the resident banner; nothing opens", async () => {
      const page = await open(`${base}/village.html?cpu&fakedet`, "th");
      try {
        await ack(page);
        await page.evaluate(() => {
          document.querySelector("#t-res").click();
          document.querySelector("#vgResHouse").value = "5/1"; document.querySelector("#vgResPlate").value = "70-1234"; document.querySelector("#vgResProv").value = "bangkok";
          document.querySelector("#vgResAdd").click(); document.querySelector("#t-gate").click();
        });
        const res = await page.evaluate(() => window.__LQ_VG.residents());
        assert(res.some(h => h.house === "5/1" && h.plates.some(p => p.key === "701234")), "resident saved " + JSON.stringify(res));
        await typePlate(page, "70-1234");
        await sleep(200);
        const b = await page.evaluate(() => { const x = document.querySelector("#gkExtra .gk-banner"); return x ? { s: x.dataset.s, t: x.innerText } : null; });
        assert(b && b.s === "resident" && /5\/1/.test(b.t), "resident banner " + JSON.stringify(b));
        assert(await page.evaluate(() => window.__relay.length === 0 && window.__LQ_VG.store.list("ev").length === 0), "nothing opened by itself");
        assert(!exceptions(page).length, "exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
      } finally { await page.close(); }
    });

    for (const l of LANGS) {
      for (const pg of ["parking.html", "village.html"]) {
        await check(`E2 ${pg} camera with no frames [${l}]: said within 12 s, read stays off, nothing busy`, async () => {
          const page = await open(`${base}/${pg}?cpu&fakedet`, l, [fakeCams, ONE_CAM, FROZEN]);
          try {
            await ack(page);
            const camOn = await page.evaluate(() => window.LQI18N.tf("gk.st.camon", "กล้องเปิดแล้ว"));
            await page.evaluate(() => document.querySelector("#gkCamBtn").click());
            await page.waitFor(`(() => { const s = document.querySelector("#gkStatus"); return (s.dataset.kind === "warn" || s.dataset.kind === "err")
              && s.textContent.trim().length > 1 && s.textContent.trim() !== ${JSON.stringify(camOn)}; })()`, 12000);
            assert(await page.evaluate(() => document.querySelector("#gkVideo").videoWidth === 0), "the camera really delivered no frame");
            await plain(page, "#gkStatus", l, "no frames", { en: /picture|image|video|frame/i, zh: /画面|图像|影像|视频/ });
            assert(await page.evaluate(() => document.querySelector("#gkReadBtn").disabled), "read now stays disabled without a picture");
            await sleep(2000);
            await plain(page, "#gkStatus", l, "no frames after 2 s", { en: /picture|image|video|frame/i, zh: /画面|图像|影像|视频/ });
            assert(!exceptions(page).length, "exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
          } finally { await page.close(); }
        });
      }

      await check(`E3 crash guard on gate.html, parking.html, village.html [${l}]: loaded; restart note after a crash`, async () => {
        const fails = []; // every page is checked; the failures are reported together
        for (const p of ["gate.html", "parking.html?cpu&fakedet", "village.html?cpu&fakedet"]) {
          const page = await open(`${base}/${p}`, l, [CRASHED]);
          try {
            await page.waitFor("!!window.LQI18N && document.readyState === 'complete'", 10000);
            await sleep(600);
            const g = await page.evaluate(() => ({ g: !!window.LQCrashGuard, rec: !!(window.LQCrashGuard && window.LQCrashGuard.recovered),
              note: !!document.querySelector(".lq-crash-note") }));
            assert(g.g, `${p}: lensiq-crashguard.js is not loaded`);
            assert(g.rec && g.note, `${p}: no restart note after a crash ${JSON.stringify(g)}`);
            await plain(page, ".lq-crash-note p", l, p + " restart note", { en: /restart/i, zh: /重新/ });
            assert(!exceptions(page).length, `${p} exceptions: ` + JSON.stringify(exceptions(page).slice(0, 2)));
          } catch (e) { fails.push(String(e && e.message || e)); } finally { await page.close(); }
        }
        assert(!fails.length, fails.join(" || "));
      });
    }
  } finally { await browser.close(); }
}
