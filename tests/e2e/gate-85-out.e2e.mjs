// tests/e2e/gate-85-out.e2e.mjs — Gate acceptance sheet (docs/acceptance/gate.md, locked 2026-11-18) criteria L3
// (generated output in the chosen language) and P4 (the main flow in Chrome at 360 px and at 430 px). FIXED TEST written
// and locked (evals-locks/gate-85.sha256) BEFORE any product change of branch gate-85 (base origin/main 190f0e79).
// Synthetic demo plate and the ?fakedet plate seam; no photo of a person or of a real vehicle.
//   L3 parking + village, in Thai, English and Chinese (lq-lang):
//      - every CSV the guard can export (parking log, parking receipts, correction audit, village log): the header row is
//        in the page language (Thai: each label has a Thai letter; English: Latin letters only; Chinese: each label has
//        a Chinese character and no Thai letter); in English / Chinese no generated cell holds a Thai letter (the plate
//        column is plate data and is skipped; names typed by the guard here are Latin);
//      - the printed receipt and the shift-close report hold no Thai letter in English / Chinese outside lang="th" plate data;
//      - the "could not read the plate" error is in the page language.
//   P4 parking (PDPA -> sample plate -> read -> entry -> exit -> pay -> receipt) and village (PDPA -> sample plate -> read ->
//      guard opens) at 360 x 800 and 430 x 932, mobile + touch: at every step no horizontal scroll, controls >= 44 px,
//      text >= 12 px (tests/e2e/camera-mobile.e2e.mjs audit()).
import { assert } from "./cdp.mjs";
import { audit } from "./camera-mobile.e2e.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const THAI = /[ก-ฺเ-๛]/; // Thai letters, not the baht sign U+0E3F
const CJK = /[一-鿿]/;
const LANGS = ["th", "en", "zh"];
const lang = l => `try { localStorage.setItem("lq-lang", ${JSON.stringify(l)}); } catch (e) {}`;
const INIT = "window.confirm=()=>true;window.prompt=()=>'test';window.__plate={text:'1กข 2345',conf:0.95,province:'bangkok'};window.__LQ_FAKE_PLATE=()=>window.__plate;" +
  "window.__relay=[];window.__LQ_RELAY_HOOK=async r=>{window.__relay.push(r);return {ok:true,how:'sent'};};" +
  "window.__dl=[];(()=>{const C=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{const u=C(b);if(b&&b.text)b.text().then(t=>window.__dl.push({u,t}));return u;};})();" +
  "HTMLAnchorElement.prototype.click=function(){window.__dl.push({name:this.download,href:this.href});};" +
  "window.print=()=>{window.__printed=[...document.querySelectorAll('.gk-print-on')].map(e=>{const c=e.cloneNode(true);c.querySelectorAll('[lang=\"th\"]').forEach(x=>x.remove());return c.innerText||c.textContent;});};";

async function ack(page) {
  await page.waitFor(`!!document.querySelector("#gkAck1") && !!window.LQI18N`, 8000);
  await page.evaluate(() => {
    document.querySelector("#gkOp").value = "op1"; const g = document.querySelector("#gkGate"); if (g) g.value = "g1";
    document.querySelector("#gkAck1").click(); document.querySelector("#gkAck2").click(); document.querySelector("#gkAckBtn").click();
  });
}
async function demo(page) {
  await page.evaluate(() => document.querySelector("#gkDemoBtn").click());
  await page.waitFor(`!document.querySelector("#gkReadBtn").disabled`, 8000);
}
async function read(page, ns, text = "1กข 2345") {
  await page.evaluate(t => { window.__plate = { text: t, conf: 0.95, province: "bangkok" }; }, text);
  await page.evaluate(() => document.querySelector("#gkReadBtn").click());
  await page.waitFor(`document.querySelector("#gkPlate").value !== "" && window.${ns}.kit.lane.read && !window.${ns}.kit.lane.busy`, 8000);
  await sleep(50);
}
const act = (page, id) => page.evaluate(id => document.querySelector(`[data-act="${id}"]`).click(), id);

/** the CSV texts captured since the last call (blob contents, in the order the files were made) */
async function csvs(page) {
  await sleep(300);
  return page.evaluate(() => { const out = window.__dl.filter(d => typeof d.t === "string").map(d => d.t); window.__dl = []; return out; });
}
function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  row.push(cell); rows.push(row);
  return rows.filter(r => r.some(c => c !== ""));
}
/** header in the page language; no Thai in generated cells (EN / ZH), plate columns skipped */
function checkCsv(text, l, label, plateCols) {
  const rows = parseCsv(text);
  assert(rows.length >= 2, `${label} [${l}]: header + at least one row, got ${rows.length}`);
  const head = rows[0];
  for (const h of head) {
    if (l === "th") assert(THAI.test(h), `${label} [th]: header "${h}" is not Thai: ${head.join(",")}`);
    if (l === "en") assert(/^[A-Za-z][A-Za-z0-9 ()/.%#&'-]*$/.test(h), `${label} [en]: header "${h}" is not English: ${head.join(",")}`);
    if (l === "zh") assert(CJK.test(h) && !THAI.test(h), `${label} [zh]: header "${h}" is not Chinese: ${head.join(",")}`);
  }
  if (l === "th") return;
  const skip = new Set(plateCols.map(i => i < 0 ? head.length + i : i));
  for (const r of rows.slice(1)) r.forEach((c, i) => {
    if (!skip.has(i)) assert(!THAI.test(c), `${label} [${l}]: Thai in column "${head[i]}": ${c}`);
  });
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const open = async (url, l) => {
    const page = await browser.newPage(null, { initScripts: [lang(l), INIT], isolated: true });
    await page.goto(url);
    return page;
  };
  try {
    for (const l of LANGS) {
      await check(`L3 parking output [${l}]: CSV headers + cells, printed receipt, shift report, read error in the page language`, async () => {
        const page = await open(`${base}/parking.html?cpu&fakedet`, l);
        try {
          await ack(page);
          await page.evaluate(() => { document.querySelector("#t-shift").click(); document.querySelector("#pkFloat").value = "100"; document.querySelector("#pkShiftOpen").click(); document.querySelector("#t-lane").click(); });
          await demo(page);
          // the read error: the fake finder sees no plate
          await page.evaluate(() => { window.__plate = null; document.querySelector("#gkReadBtn").click(); });
          await page.waitFor(`document.querySelector("#gkStatus").dataset.kind === "err" && !window.__LQ_PK.kit.lane.busy`, 8000);
          const err = await page.evaluate(() => document.querySelector("#gkStatus").textContent.trim());
          assert(err.length >= (l === "zh" ? 2 : 6), "read error shown: " + err);
          if (l !== "th") assert(!THAI.test(err), `read error [${l}] has Thai: ${err}`); else assert(THAI.test(err), "read error [th] is Thai: " + err);
          await read(page, "__LQ_PK");
          await act(page, "in");
          await page.evaluate(() => { const s = window.__LQ_PK.store, e = s.list("ev")[0]; e.at = Date.now() - 90 * 60000; s.put(e); });
          await read(page, "__LQ_PK");
          await act(page, "out");
          await page.waitFor(`!document.querySelector("#pkPay").hidden`, 4000);
          await page.evaluate(() => document.querySelector('[data-pay="cash"]').click());
          await page.waitFor(`!document.querySelector("#pkReceipt").hidden`, 4000);
          await page.evaluate(() => document.querySelector("#pkRcPrint").click());
          const rc = await page.evaluate(() => window.__printed || []);
          assert(rc.length === 1 && rc[0].trim().length > 10, "receipt printed " + JSON.stringify(rc));
          if (l !== "th") assert(!THAI.test(rc[0]), `printed receipt [${l}] has Thai: ${rc[0].slice(0, 200)}`);
          // a correction, so the audit CSV has a row
          await page.evaluate(() => { document.querySelector("#t-log").click(); document.querySelector("[data-edit]").click(); document.querySelector("#pkEditPlate").value = "1กข 2346"; document.querySelector("#pkEditWhy").value = "dirty"; document.querySelector("#pkEditSave").click(); });
          await sleep(200);
          await csvs(page);
          await page.evaluate(() => document.querySelector("#pkCsv").click());
          let c = await csvs(page); assert(c.length === 1, "parking log CSV made");
          checkCsv(c[0], l, "parking log CSV", [2]);
          await page.evaluate(() => document.querySelector("#pkRcCsv").click());
          c = await csvs(page); assert(c.length === 1, "receipts CSV made");
          checkCsv(c[0], l, "receipts CSV", [2]);
          await page.evaluate(() => document.querySelector("#gkAuCsv").click());
          c = await csvs(page); assert(c.length === 1, "audit CSV made");
          checkCsv(c[0], l, "audit CSV", [4, 5]);
          // shift-close report
          await page.evaluate(() => { document.querySelector("#t-shift").click(); const x = document.querySelector("#pkCounted"); x.value = "100"; x.dispatchEvent(new Event("input")); });
          const rep = await page.evaluate(() => { const e = document.querySelector("#pkRecon").cloneNode(true); e.querySelectorAll('[lang="th"]').forEach(x => x.remove()); return e.innerText || e.textContent; });
          assert(rep.trim().length > 10, "shift report shown");
          if (l !== "th") assert(!THAI.test(rep), `shift report [${l}] has Thai: ${rep.slice(0, 200)}`);
          assert(!exceptions(page).length, "exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
        } finally { await page.close(); }
      });

      await check(`L3 village output [${l}]: log CSV header + cells in the page language`, async () => {
        const page = await open(`${base}/village.html?cpu&fakedet`, l);
        try {
          await ack(page);
          await demo(page);
          await read(page, "__LQ_VG");
          await act(page, "open");
          await sleep(200);
          await page.evaluate(() => document.querySelector("#t-log").click());
          await csvs(page);
          await page.evaluate(() => document.querySelector("#vgCsv").click());
          const c = await csvs(page); assert(c.length === 1, "village log CSV made");
          checkCsv(c[0], l, "village log CSV", [2]);
          assert(!exceptions(page).length, "exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
        } finally { await page.close(); }
      });
    }

    for (const [w, h] of [[360, 800], [430, 932]]) {
      await check(`P4 main flow at ${w} px: parking PDPA -> read -> entry -> exit -> pay -> receipt; village read -> open`, async () => {
        const bad = [];
        const look = async (page, step) => {
          await sleep(250);
          const r = await page.evaluate(audit);
          if (r.sw > r.cw) bad.push(`${step}: overflow ${r.sw}>${r.cw}`);
          if (r.bad.length) bad.push(`${step}: small targets ${r.bad.slice(0, 6).join(" | ")}`);
          if (r.tiny.length) bad.push(`${step}: tiny text ${r.tiny.slice(0, 6).join(" | ")}`);
        };
        const mobile = async page => {
          await page.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: true });
          await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
        };
        let page = await browser.newPage(null, { initScripts: [lang("th"), INIT], isolated: true });
        try {
          await mobile(page);
          await page.goto(`${base}/parking.html?cpu&fakedet`);
          await page.waitFor(`!!document.querySelector("#gkAck1") && !!window.LQI18N`, 8000);
          await look(page, "parking setup");
          await ack(page); await look(page, "parking after PDPA");
          await demo(page); await look(page, "parking sample plate");
          await read(page, "__LQ_PK"); await look(page, "parking read shown");
          await act(page, "in"); await look(page, "parking entry");
          await page.evaluate(() => { const s = window.__LQ_PK.store, e = s.list("ev")[0]; e.at = Date.now() - 90 * 60000; s.put(e); });
          await read(page, "__LQ_PK");
          await act(page, "out");
          await page.waitFor(`!document.querySelector("#pkPay").hidden`, 4000);
          await look(page, "parking pay");
          await page.evaluate(() => document.querySelector('[data-pay="cash"]').click());
          await page.waitFor(`!document.querySelector("#pkReceipt").hidden`, 4000);
          await look(page, "parking receipt");
          assert(!exceptions(page).length, "parking exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
        } finally { await page.close(); }
        page = await browser.newPage(null, { initScripts: [lang("th"), INIT], isolated: true });
        try {
          await mobile(page);
          await page.goto(`${base}/village.html?cpu&fakedet`);
          await page.waitFor(`!!document.querySelector("#gkAck1") && !!window.LQI18N`, 8000);
          await look(page, "village setup");
          await ack(page); await look(page, "village after PDPA");
          await demo(page);
          await read(page, "__LQ_VG"); await look(page, "village read shown");
          await act(page, "open"); await look(page, "village opened");
          assert(!exceptions(page).length, "village exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
        } finally { await page.close(); }
        assert(!bad.length, `${w} px: ` + bad.join(" || "));
      });
    }
  } finally { await browser.close(); }
}
