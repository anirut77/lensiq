// tests/e2e/booth-home-qr-1227.e2e.mjs — FIXED TEST SET, lane R (owner entry 220): the "ดูต่อที่บ้าน" QR on the booth panel's final state.
// Written and locked (evals-locks/booth-home-qr-1227.sha256) BEFORE the code. Switches flipped only by init scripts in isolated contexts;
// the shipped config keeps them OFF. Owner values are synthetic, built in the page; the address is https://example.invalid.
//   H1 booth + both switches + valid homeUrl, TH / EN / ZH, 390 / 820 / 1180 px: after the PIN unlock ("done") a QR canvas and the caption
//      in the page language are shown; the QR text is the address + /?lang=<lang> (no booth / kiosk); it is not shown in choose / pay
//   H2 no homeUrl, an empty one or an invalid one (http, query, credentials, number): "done" shows no QR, no caption, no canvas
//   H3 not at a booth address, or panel switch off: no panel and no home QR, even with a valid value
//   H4 (inside H1 / H2 / H3) no request leaves the page's own origin and every request is a GET: the QR is drawn on the device
import { assert } from "./cdp.mjs";
import { sleep } from "./crisis-escape-guard-kit.mjs";

const S = JSON.stringify;
const LANGS = ["th", "en", "zh"];
const SIZES = [[390, 844, true], [820, 1180, true], [1180, 820, false]];
const SYN = "https://example.invalid";
const SYNTH = `(function(){var b="12345"+"67890"+"12",s=0;for(var i=0;i<12;i++)s+=+b[i]*(13-i);return b+((11-(s%11))%10);})()`;
const PIN = ["pin", "booth", "r1"].join("-");
const PRICES = `prices:{"single-topic":10,"full-system":20,"bundle-3":30,"couple":25,"tourist":15}`;
const owner = home => `window.LENSIQ_OWNER_VALUES={promptpayId:${SYNTH},staffPin:${S(PIN)},${home === undefined ? "" : "homeUrl:" + S(home) + ","}${PRICES}};`;
const READY = `document.readyState === "complete" && !!document.getElementById("payRoot") && document.getElementById("payRoot").children.length > 0`;
const click = sel => `(() => { const e = document.querySelector(${S(sel)}); if (!e) throw new Error("no " + ${S(sel)}); e.click(); return true; })()`;
const state = s => `(document.getElementById("payBooth") || { getAttribute() { return ""; } }).getAttribute("data-state") === ${S(s)}`;
const typePin = v => `(() => { document.getElementById("payPin").value = ${S(v)}; return true; })()`;
const HOME = `!!document.querySelector('#payBooth [data-pb="home-qr"]')`;
const CAP = { th: /ที่บ้าน/, en: /home/i, zh: /家/ };
const MEASURE = `(() => { const c = document.querySelector('#payBooth [data-pb="home-qr"]'), b = document.getElementById("payBooth");
  const q = c.getBoundingClientRect(), x = b.getBoundingClientRect(), cap = document.querySelector('#payBooth [data-pb="home-cap"]');
  return { url: c.getAttribute("data-url"), w: q.width, h: q.height, tag: c.tagName, drawn: c.width > 20, inside: q.right <= innerWidth + 1 && q.left >= -1,
    cap: cap ? cap.textContent : "", panel: x.height, vh: innerHeight, over: Math.max(document.documentElement.scrollWidth, innerWidth) }; })()`;

async function open(browser, base, lang, o) {
  const init = [`try{localStorage.setItem("lq-lang",${S(lang)});}catch(e){}`, "window.LENSIQ_PAY_ON=true;"];
  if (o.panel !== false) init.push("window.LENSIQ_BOOTH_PANEL=true;");
  init.push(owner(o.home));
  const p = await browser.newPage(null, { isolated: true, initScripts: init });
  const [w, h, mobile] = o.size || SIZES[0];
  await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  await p.goto(`${base}/pay/index.html?${o.booth === false ? "" : "booth&"}lang=${lang}&nosw`);
  await p.waitFor(READY, 15000); await sleep(300);
  return p;
}
async function toDone(p) {
  await p.evaluate(click(`[data-pay-plan="full"]`));
  await p.waitFor(`${state("pay")} && !!document.getElementById("payQr")`, 8000);
  await p.evaluate(click(`#payBooth [data-pb="staff"]`));
  await p.waitFor(`${state("pin")} && !!document.getElementById("payPin")`, 5000);
  await p.evaluate(typePin(PIN)); await p.evaluate(click(`[data-pay="staff-ok"]`));
  await p.waitFor(state("done"), 5000);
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

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("H1 done state shows the home QR + caption (TH / EN / ZH, 390 / 820 / 1180 px); not before done; no booth / kiosk in it", async () => {
      const bad = [];
      for (const lang of LANGS) for (const size of SIZES) {
        const label = `H1 ${lang} ${size[0]}`;
        await run(label, bad, async () => {
          const p = await open(browser, base, lang, { home: SYN, size });
          await p.waitFor(state("choose"), 5000);
          if (await p.evaluate(HOME)) bad.push(`[${label}] QR in choose`);
          await toDone(p);
          await p.waitFor(HOME, 8000);
          const r = await p.evaluate(MEASURE);
          if (r.url !== `${SYN}/?lang=${lang}`) bad.push(`[${label}] QR text ${r.url}`);
          if (/booth|kiosk/i.test(r.url || "")) bad.push(`[${label}] QR text has booth / kiosk`);
          if (r.tag !== "CANVAS" || !r.drawn || r.w < 100 || r.h < 100) bad.push(`[${label}] QR not drawn (${r.tag} ${r.w}x${r.h})`);
          if (!r.inside) bad.push(`[${label}] QR off screen`);
          if (!CAP[lang].test(r.cap)) bad.push(`[${label}] caption "${r.cap}"`);
          if (r.over - size[0] > 1) bad.push(`[${label}] overflow ${r.over - size[0]}`);
          if (size[0] < 700 && r.panel > r.vh * 0.7) bad.push(`[${label}] panel takes ${Math.round(r.panel)} of ${r.vh} px`);
          await p.evaluate(click(`[data-pay-plan="single-topic"]`)); await p.waitFor(state("pay"), 5000);
          if (await p.evaluate(HOME)) bad.push(`[${label}] QR left in pay`);
          clean(p, base, bad, label); return p;
        });
      }
      assert(!bad.length, bad.join("\n"));
    });
    await check("H2 no / empty / invalid value: done shows no QR, no caption, no canvas", async () => {
      const bad = [];
      const cases = [["absent", undefined], ["empty", ""], ["http", "http://example.invalid"], ["query", SYN + "/?booth=1"], ["credentials", "https://u:p@example.invalid"], ["number", 5]];
      for (const [name, home] of cases) {
        await run(`H2 ${name}`, bad, async () => {
          const p = await open(browser, base, "en", { home });
          await toDone(p); await sleep(800);
          const any = `!!document.querySelector('#payBooth [data-pb="home-qr"], #payBooth [data-pb="home-cap"], #payBooth canvas, #payBooth .pb-home')`;
          if (await p.evaluate(any)) bad.push(`[H2 ${name}] something is drawn`);
          clean(p, base, bad, `H2 ${name}`); return p;
        });
      }
      assert(!bad.length, bad.join("\n"));
    });
    await check("H3 away from a booth address, or with the panel switch off: no panel, no home QR", async () => {
      const bad = [];
      for (const [name, o] of [["own phone", { home: SYN, booth: false }], ["panel off", { home: SYN, panel: false }]]) await run(`H3 ${name}`, bad, async () => {
        const p = await open(browser, base, "th", o);
        await p.evaluate(click(`[data-pay-plan="full"]`)); await sleep(500);
        if (await p.evaluate(`!!document.getElementById("payBooth") || ${HOME} || !!document.querySelector("canvas[data-url]")`)) bad.push(`[H3 ${name}] panel or QR drawn`);
        clean(p, base, bad, `H3 ${name}`); return p;
      });
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
