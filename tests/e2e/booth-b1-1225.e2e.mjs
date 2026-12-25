// tests/e2e/booth-b1-1225.e2e.mjs — FIXED TEST SET, slot booth B1 (owner entry 211 backlog: booth operator screen polish). Written and
// locked (evals-locks/booth-b1-1225.sha256) BEFORE pay-booth.js / pay-booth.css exist. Switches are flipped only by init scripts in
// throwaway (isolated) browser contexts; the shipped config keeps them OFF. Owner values are synthetic, built in the page.
//   S1 panel OFF (shipped default) with the pay switch on, and panel ON away from a booth address: no panel, its style not requested
//   S2 booth, both switches on, TH / EN / ZH, 390 / 820 / 1180 px, light + dark: status and next step follow the page: choose -> pay
//      (amount + reading) -> the panel button opens the staff PIN step -> wrong PIN keeps "pin" -> right PIN = done; large status text,
//      buttons at least 48 px high, AA contrast, no overflow, the QR and the PIN box are not covered by the panel
//   S3 a slip unlock shows "check the bank app", never "done"; placeholder values show "stop"
//      (relock1: in "check" the current step is still the confirm step)
//   S4 opened from a booth reading page (referrer ?booth): the panel is there; same-origin GET only
//   S5 (relock1) tools/booth-cards.mjs with the longest content: three PDFs of ONE page each, A5 / A6 / A5, nothing past the page edge
// relock1 also measures the width against the device width (a phone-emulated page that overflows widens innerWidth, which hid it) and
// checks every element of the pay page beside the panel, not only the panel.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { assert } from "./cdp.mjs";
import { sleep } from "./crisis-escape-guard-kit.mjs";

const S = JSON.stringify;
const LANGS = ["th", "en", "zh"];
const SIZES = [[390, 844, true], [820, 1180, true], [1180, 820, false]];
const SYNTH = `(function(){var b="12345"+"67890"+"12",s=0;for(var i=0;i<12;i++)s+=+b[i]*(13-i);return b+((11-(s%11))%10);})()`;
const PIN = ["pin", "booth", "b1"].join("-");
const OWNER = `window.LENSIQ_OWNER_VALUES={promptpayId:${SYNTH},staffPin:${S(PIN)},prices:{"single-topic":10,"full-system":20,"bundle-3":30,"couple":25,"tourist":15}};`;
const READY = `document.readyState === "complete" && !!document.getElementById("payRoot") && document.getElementById("payRoot").children.length > 0`;
const click = sel => `(() => { const e = document.querySelector(${S(sel)}); if (!e) throw new Error("no " + ${S(sel)}); e.click(); return true; })()`;
const state = s => `(document.getElementById("payBooth") || { getAttribute() { return ""; } }).getAttribute("data-state") === ${S(s)}`;
const typePin = v => `(() => { document.getElementById("payPin").value = ${S(v)}; return true; })()`;
const attach = `(async () => {
  const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), c => c.charCodeAt(0));
  const f = new File([png, new TextEncoder().encode("B1")], "slip.png", { type: "image/png" }), dt = new DataTransfer(); dt.items.add(f);
  const i = document.getElementById("paySlip"); i.files = dt.files; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;

const LAYOUT = W => `(() => {
  const box = document.getElementById("payBooth"), bad = [];
  if (!box) return ["no panel"];
  const over = Math.max(document.documentElement.scrollWidth, innerWidth) - ${W}; if (over > 1) bad.push("overflow " + over);
  for (const e of document.querySelectorAll("#payRoot, #payRoot *")) { const r = e.getBoundingClientRect();
    if (r.width > 0 && r.right > ${W} + 1) { bad.push("page off screen " + e.tagName + "." + e.className); break; } }
  const parse = s => { const m = /rgba?\\(([^)]+)\\)/.exec(s || ""); if (!m) return null; const a = m[1].split(/[ ,\\/]+/).map(Number); return a.length > 3 ? a : a.concat(1); };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const back = el => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c[3] === 1) return c; } return [255, 255, 255, 1]; };
  for (const e of box.querySelectorAll("*")) {
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    if (r.right > ${W} + 1 || r.left < -1) bad.push("off screen " + e.className);
    if (e.tagName === "BUTTON" && r.height < 47.5) bad.push("button " + Math.round(r.height) + " px");
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const a = lum(parse(getComputedStyle(e).color)), b = lum(back(e)), q = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (q < 4.5) bad.push("contrast " + q.toFixed(2) + " " + e.className);
    if (parseFloat(getComputedStyle(e).fontSize) < 14) bad.push("small text " + e.className);
  }
  const st = box.querySelector('[data-pb="status"]');
  if (!st || parseFloat(getComputedStyle(st).fontSize) < 26) bad.push("status text under 26 px");
  if (box.getBoundingClientRect().height > innerHeight * 0.45 && innerWidth < 700) bad.push("panel takes over 45 % of the phone screen");
  return bad;
})()`;
const covered = id => `(() => { const e = document.getElementById(${S(id)}), b = document.getElementById("payBooth"); if (!e || !b) return "missing";
  const r = e.getBoundingClientRect(), q = b.getBoundingClientRect(); if (r.top < -1 || r.bottom > innerHeight + 1) return "out of view " + Math.round(r.top) + ".." + Math.round(r.bottom);
  return r.left < q.right && r.right > q.left && r.top < q.bottom - 1 && r.bottom > q.top + 1 ? "covered" : ""; })()`;

async function open(browser, base, lang, o) {
  const init = [`try{localStorage.setItem("lq-lang",${S(lang)});}catch(e){}`, "window.LENSIQ_PAY_ON=true;"];
  if (o.panel) init.push("window.LENSIQ_BOOTH_PANEL=true;");
  if (o.owner) init.push(OWNER);
  const p = await browser.newPage(null, { isolated: true, initScripts: init });
  const [w, h, mobile] = o.size || SIZES[0];
  await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: o.theme || "light" }] });
  await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  await p.goto(`${base}/${o.url || `pay/index.html?${o.booth === false ? "" : "booth&"}lang=${lang}&nosw`}`);
  await p.waitFor(READY, 15000); await sleep(300);
  p.deviceWidth = w;
  return p;
}
function clean(p, base, bad, label) {
  for (const r of p.requests) {
    if (/^(data|blob|about):/.test(r.url)) continue;
    if (new URL(r.url).origin !== new URL(base).origin || r.method !== "GET") bad.push(`[${label}] request ${r.method} ${r.url}`);
  }
  for (const e of p.consoleErrors.slice(0, 3)) bad.push(`[${label}] console ${String(e.text || "").slice(0, 140)}`);
}
async function run(label, bad, fn) {
  let p; try { p = await fn(); } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 220)}`); } finally { if (p) await p.close(); }
}
/** the synthetic ID, built in a page */
const p13 = async browser => { const p = await browser.newPage(null, { isolated: true }); try { return await p.evaluate(SYNTH); } finally { await p.close(); } };
const layout = async (p, bad, label) => { for (const x of (await p.evaluate(LAYOUT(p.deviceWidth))).slice(0, 5)) bad.push(`[${label}] ${x}`); };

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("S1 panel OFF by default and off away from a booth address: no panel, no style request", async () => {
      const bad = [];
      for (const [label, o] of [["default", { owner: true }], ["own phone", { owner: true, panel: true, booth: false }]]) await run(label, bad, async () => {
        const p = await open(browser, base, "th", o);
        if (await p.evaluate(`!!document.getElementById("payBooth")`)) bad.push(`[${label}] panel drawn`);
        if (p.requests.some(r => /pay-booth\.css/.test(r.url))) bad.push(`[${label}] style requested`);
        clean(p, base, bad, label); return p;
      });
      assert(!bad.length, bad.join("\n"));
    });
    await check("S2 booth panel follows choose -> pay -> PIN -> done; TH / EN / ZH, 390 / 820 / 1180 px, light + dark; readable, nothing covered", async () => {
      const bad = [];
      for (const [i, lang] of LANGS.entries()) for (const [k, size] of SIZES.entries()) {
        const theme = (i + k) % 2 ? "dark" : "light", label = `S2 ${lang} ${size[0]} ${theme}`;
        await run(label, bad, async () => {
          const p = await open(browser, base, lang, { owner: true, panel: true, size, theme });
          await p.waitFor(state("choose"), 5000); await layout(p, bad, label + " choose");
          await p.evaluate(click(`[data-pay-plan="full"]`));
          await p.waitFor(`${state("pay")} && !!document.getElementById("payQr")`, 8000); await layout(p, bad, label + " pay");
          const t = await p.evaluate(`document.getElementById("payBooth").textContent`);
          if (!/20/.test(t)) bad.push(`[${label}] no amount in the panel`);
          if (lang !== "th" && !(await p.evaluate(`!!document.querySelector('#payBooth [lang="th"]')`))) bad.push(`[${label}] no Thai line for the staff`);
          if (lang === "th" && (await p.evaluate(`!!document.querySelector('#payBooth [lang="th"]')`))) bad.push(`[${label}] Thai line twice`);
          await p.evaluate(click(`#payBooth [data-pb="qr"]`)); await sleep(300);
          const q = await p.evaluate(covered("payQr")); if (q) bad.push(`[${label}] QR ${q}`);
          await p.evaluate(click(`#payBooth [data-pb="staff"]`));
          await p.waitFor(`${state("pin")} && !!document.getElementById("payPin")`, 5000); await sleep(300); await layout(p, bad, label + " pin");
          const c = await p.evaluate(covered("payPin")); if (c) bad.push(`[${label}] PIN box ${c}`);
          if (!(await p.evaluate(`document.activeElement === document.getElementById("payPin")`))) bad.push(`[${label}] PIN box not focused`);
          await p.evaluate(typePin("nope")); await p.evaluate(click(`[data-pay="staff-ok"]`)); await sleep(200);
          if (!(await p.evaluate(state("pin")))) bad.push(`[${label}] a wrong PIN left the pin state`);
          if (await p.evaluate(`window.LQPay.isUnlocked("full")`)) bad.push(`[${label}] a wrong PIN unlocked`);
          await p.evaluate(typePin(PIN)); await p.evaluate(click(`[data-pay="staff-ok"]`));
          await p.waitFor(state("done"), 5000); await layout(p, bad, label + " done");
          if (!(await p.evaluate(`window.LQPay.isUnlocked("full") && !window.LQPay.isUnlocked("single-topic")`))) bad.push(`[${label}] unlock state wrong`);
          await p.evaluate(click(`[data-pay-plan="single-topic"]`)); await p.waitFor(state("pay"), 5000);
          clean(p, base, bad, label); return p;
        });
      }
      assert(!bad.length, bad.join("\n"));
    });
    await check("S3 a slip unlock = check the bank app; placeholder values = stop", async () => {
      const bad = [];
      for (const lang of LANGS) await run(`S3 ${lang}`, bad, async () => {
        const p = await open(browser, base, lang, { owner: true, panel: true });
        await p.evaluate(click(`[data-pay-plan="full"]`)); await p.waitFor(`!!document.getElementById("paySlip")`, 8000);
        await p.evaluate(attach); await p.waitFor(state("check"), 5000); await layout(p, bad, `S3 ${lang} check`);
        const at = await p.evaluate(`[...document.querySelectorAll("#payBooth ol li")].findIndex(e => e.getAttribute("aria-current") === "step")`);
        if (at !== 2) bad.push(`[S3 ${lang}] current step ${at}, not the confirm step`);
        // relock2 (owner entry 214): a package with no price is not listed, so "nothing to pay" is reached with the placeholder ID (the shop's account not set)
        await p.evaluate(`window.LENSIQ_PROMPTPAY_ID = "PROMPTPAY_ID_PLACEHOLDER"; 1`);
        await p.evaluate(click(`[data-pay-plan="couple"]`)); await p.waitFor(state("stop"), 5000); await layout(p, bad, `S3 ${lang} stop`);
        if (await p.evaluate(`!!document.querySelector('#payBooth [data-pb="staff"]')`)) bad.push(`[S3 ${lang}] staff button with nothing to pay`);
        clean(p, base, bad, `S3 ${lang}`); return p;
      });
      assert(!bad.length, bad.join("\n"));
    });
    await check("S4 opened from a booth reading page: the panel is there", async () => {
      const bad = [];
      await run("S4", bad, async () => {
        const p = await open(browser, base, "th", { owner: true, panel: true, booth: false });
        await p.goto(`${base}/404.html?booth&nosw`);
        await p.evaluate(`(() => { const a = document.createElement("a"); a.href = "/pay/index.html?nosw"; document.body.appendChild(a); a.click(); return true; })()`);
        await p.waitFor(`/\\/pay\\//.test(location.pathname) && ${READY}`, 15000);
        await p.waitFor(state("choose"), 5000);
        return p;
      });
      assert(!bad.length, bad.join("\n"));
    });
    await check("S5 booth cards: one page each, A5 / A6 / A5, the longest content stays on the page", async () => {
      const bad = [], dir = mkdtempSync(join(tmpdir(), "lq-b1-cards-"));
      try {
        const { buildCards } = await import("../../tools/booth-cards.mjs");
        const v = { promptpayId: await p13(browser), vatIncluded: false, prices: Object.fromEntries(["single-topic", "full-system", "bundle-3", "couple", "tourist"].map(k => [k, 9999.5])) };
        const sets = { full: buildCards(v, { onlineUrl: "https://a-rather-long-name.example/fortune/tarot.html" }), draft: buildCards({ vatIncluded: false, prices: v.prices }, {}) };
        for (const [set, cards] of Object.entries(sets)) for (const c of cards) await run(`S5 ${set} ${c.name}`, bad, async () => {
          const f = join(dir, `${set}-${c.name}.html`); writeFileSync(f, c.html);
          const [w, h] = c.size === "A5" ? [148, 210] : [105, 148], px = mm => Math.round(mm * 96 / 25.4), p = await browser.newPage(null, { isolated: true });
          await p.send("Emulation.setDeviceMetricsOverride", { width: px(w), height: px(h), deviceScaleFactor: 1, mobile: false });
          await p.goto(pathToFileURL(f).href); await p.evaluate("document.fonts.ready.then(() => true)");
          const out = await p.evaluate(`[...document.body.querySelectorAll("*")].filter(e => { const r = e.getBoundingClientRect();
            return r.right > ${px(w)} - 15 || r.bottom > ${px(h)} - 15 || r.left < 15 || r.top < 15; }).map(e => e.tagName + " " + e.textContent.slice(0, 30))`);
          if (out.length) bad.push(`[${set} ${c.name}] outside the 4 mm margin: ${out[0]}`);
          const pdf = Buffer.from((await p.send("Page.printToPDF", { preferCSSPageSize: true, printBackground: true })).data, "base64").toString("latin1");
          const n = (pdf.match(/\/Type\s*\/Page\b/g) || []).length, box = (/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/.exec(pdf) || []).slice(1).map(Number);
          if (n !== 1) bad.push(`[${set} ${c.name}] ${n} pages`);
          if (Math.abs(box[0] - w * 72 / 25.4) > 2 || Math.abs(box[1] - h * 72 / 25.4) > 2) bad.push(`[${set} ${c.name}] page ${box} pt, not ${c.size}`);
          return p;
        });
        if (/PLACEHOLDER/.test(readFileSync(join(dir, "full-price-qr.html"), "utf8"))) bad.push("the full price card has a placeholder");
      } finally { rmSync(dir, { recursive: true, force: true }); }
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
