#!/usr/bin/env node
// tools/booth-cards.mjs — printable cards for the fortune booth (owner entry 211 backlog, slot B1): HTML + PDF, Thai with EN / ZH lines.
//   price-qr   A5  launch prices + the shop's reusable PromptPay QR (the payer types the amount)
//   take-home  A6  "ดูต่อที่บ้าน" + QR of the public online address
//   staff      A5  steps, problems and short EN / ZH phrases for the staff
// Prices, VAT and the PromptPay ID come at print time from the owner's git-ignored owner-values.local.json (docs/OWNER-VALUES.md), checked
// by the same code as tools/owner-values.mjs. No value sits in this file, none is printed in the log, and the staff PIN is on no card.
//   node tools/booth-cards.mjs --out DIR [--file F | --from-env NAME] [--online-url https://...] [--no-pdf]
//   node tools/booth-cards.mjs --sample --out DIR     made-up values, every card marked SAMPLE, a QR that is not a payment QR
// DIR must be outside the repo and outside a built site: the cards hold the owner's values and must never be committed or published.
// A missing price list / PromptPay ID / online address gives a card marked DRAFT with a placeholder and no QR.
// Nothing is sent anywhere: the HTML is self-contained and the PDF is made by the local Chrome. Locked test: tests/unit/booth-b1-1225.test.js.
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertFreeSpace } from "./disk-guard.mjs";
import { LOCAL_NAME, OUT_NAME, homeLink, repoStatus, validate } from "./owner-values.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Prices = require("../lensiq-rates.js");
const Pay = require("../lensiq-pay.js");
const PP = require("../lensiq-promptpay.js");
const SAMPLE_URL = "https://sample.example/";
const SAMPLE_QR = "SAMPLE ONLY - NOT A PAYMENT QR";
const LAUNCH = Prices.KEYS.filter(k => Prices.PACKAGES[k].enabled);

/** made-up values for --sample: no usable PromptPay ID, prices that are plainly not real */
export const sampleValues = () => ({ promptpayId: "PROMPTPAY_ID_PLACEHOLDER", staffPin: "STAFF_PIN_PLACEHOLDER", vatIncluded: null,
  prices: Object.fromEntries(LAUNCH.map((k, i) => [k, 111 * (i + 1)])) });
export const sampleOptions = () => ({ sample: true, onlineUrl: SAMPLE_URL });

/** a plain https address (no user, query or hash: nothing personal, no ?booth), or null @param {any} s @returns {string|null} */
export function onlineUrl(s) {
  if (typeof s !== "string" || /[?#]/.test(s)) return null;
  let u; try { u = new URL(s.trim()); } catch { return null; }
  return u.protocol === "https:" && !u.username && !u.password ? u.href : null;
}

/** the text of the price card's QR: a reusable PromptPay payload with no amount; null without a usable ID @param {any} v @param {any} [o] */
export function priceQrText(v, o) {
  if (o && o.sample) return SAMPLE_QR;
  const id = v && typeof v.promptpayId === "string" ? v.promptpayId.trim() : "";
  return Pay.idState(id) === "ok" ? PP.payload(id) : null;
}

const esc = (/** @type {any} */ s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/** Thai line, then the EN and ZH lines @param {string} th @param {string} en @param {string} zh @param {string} [tag] */
const tri = (th, en, zh, tag = "p") => `<${tag}>${esc(th)}<span class="s" lang="en">${esc(en)}</span><span class="s" lang="zh-Hans">${esc(zh)}</span></${tag}>`;

/** the same with EN and ZH on one small line @param {string} th @param {string} en @param {string} zh @param {string} [tag] */
const duo = (th, en, zh, tag = "p") => `<${tag}>${esc(th)}<span class="s"><span lang="en">${esc(en)}</span> · <span lang="zh-Hans">${esc(zh)}</span></span></${tag}>`;

/** @param {string} text @param {string} label */
function qrSvg(text, label) {
  const m = PP.matrix(text), n = m.size + 8; let d = "";
  for (let r = 0; r < m.size; r++) for (let c = 0; c < m.size; c++) if (m.get(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
  return `<svg class="qr" data-qr role="img" aria-label="${esc(label)}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${d}"/></svg>`;
}
const noQr = (/** @type {string} */ name) => `<div class="qr none">${esc(name)}</div>`;

let fontCss = "";
/** the site's own Thai + Latin font (OFL), inlined so the file needs nothing else */
function fonts() {
  if (fontCss) return fontCss;
  for (const [w, range] of [["400", "100 499"], ["600", "500 900"]]) for (const [set, uni] of [["thai", "U+0E01-0E5B,U+200C-200D,U+25CC"], ["latin", "U+0000-00FF,U+2000-206F,U+20AC"]]) {
    const b = readFileSync(join(repo, "vendor", "fonts", "prompt", `prompt-${w}-${set}.woff2`)).toString("base64");
    fontCss += `@font-face{font-family:Card;font-weight:${range};src:url(data:font/woff2;base64,${b}) format("woff2");unicode-range:${uni}}`;
  }
  return fontCss;
}

// millimetres, not a paper name: CSS has no "A6", and Chrome then prints on Letter
const DIM = { A5: [148, 210], A6: [105, 148] };
/** @param {"A5"|"A6"} size @param {string} title @param {string} body @param {string} mark */
function page(size, title, body, mark) {
  const [w, h] = DIM[size];
  return `<!doctype html>
<html lang="th"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${fonts()}
@page{size:${w}mm ${h}mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{width:${w}mm;height:${h}mm;overflow:hidden;position:relative;padding:${size === "A5" ? 9 : 7}mm;background:#fff;color:#14213d;
  font:${size === "A5" ? 11 : 9.5}pt/1.4 Card,"Noto Sans SC","PingFang SC",sans-serif;display:flex;flex-direction:column;gap:${size === "A5" ? 3 : 2.5}mm}
h1{font-size:${size === "A5" ? 21 : 19}pt;line-height:1.25}
h2{font-size:12pt;border-bottom:.4mm solid #14213d}
.s{display:block;font-size:.76em;font-weight:400;color:#36415c;line-height:1.35}
h1 .s{font-size:.5em}
table{width:100%;border-collapse:collapse}
td{padding:1.4mm 0;border-bottom:.2mm solid #9aa5bd;font-weight:600;vertical-align:top}
td:last-child{text-align:right;white-space:nowrap;font-size:1.25em;padding-left:4mm}
.pay{display:flex;gap:5mm;align-items:center}
.pay>div:last-child{flex:1}.pay p{margin-bottom:1.5mm}
.qr{display:block;width:50mm;height:50mm;flex:none}
.none{border:.5mm dashed #9b1c1c;color:#9b1c1c;font-size:7.5pt;display:flex;align-items:center;justify-content:center;text-align:center;overflow-wrap:anywhere;padding:3mm}
.mid{align-self:center}
.url{text-align:center;font-weight:600;overflow-wrap:anywhere}
.foot{margin-top:auto;font-size:.85em}
.mark{border:.6mm solid #9b1c1c;color:#9b1c1c;text-align:center;font-weight:600;padding:.6mm}
ol,ul{padding-left:6mm}li{margin-bottom:1mm}
.staff{font-size:10.4pt;gap:2.4mm;line-height:1.4}
</style></head><body${title === "staff" ? ' class="staff"' : ""}>
${mark ? `<p class="mark">${mark}</p>\n` : ""}${body}
</body></html>
`;
}
const SAMPLE = "ตัวอย่าง ห้ามใช้จริง · SAMPLE";
const DRAFT = "ร่าง ยังตั้งค่าไม่ครบ · DRAFT";

/** the launch packages that have a price @param {any} v */
const priced = v => { const w = { LENSIQ_OWNER_VALUES: v }; return LAUNCH.filter(k => Prices.price(k, w) !== null); };

/** @param {any} v owner values (validated) @param {any} o */
function priceCard(v, o) {
  const w = { LENSIQ_OWNER_VALUES: v }, set = priced(v), qr = priceQrText(v, o), N = Prices.NAMES;
  const thb = set.length ? '<span class="s" lang="en">THB</span>' : "";
  const rows = (set.length ? set : LAUNCH).map(k => `<tr>${duo(N.th[k], N.en[k], N.zh[k], "td")}<td>${esc(Prices.label(k, "th", w))}${thb}</td></tr>`).join("\n");
  const vat = Prices.vatIncluded(w) === null ? "" : duo(Prices.vatNote("th", w), Prices.vatNote("en", w), Prices.vatNote("zh", w));
  const id = String(v.promptpayId || "").trim();
  return page("A5", "price-qr", `${duo("ราคาดูดวง", "Reading prices", "解读价格", "h1")}
<table>${rows}</table>
${vat}
<div class="pay">${qr ? qrSvg(qr, "PromptPay QR") : noQr("PROMPTPAY_ID_PLACEHOLDER")}<div>
${duo("สแกนจ่ายด้วยพร้อมเพย์", "Scan to pay with PromptPay", "扫码使用 PromptPay 付款", "h2")}
${duo("ใส่ยอดตามรายการที่เลือก", "Type the amount of your reading", "请输入所选项目的金额")}
${duo("ตรวจชื่อบัญชีก่อนยืนยัน", "Check the account name before you confirm", "付款前请核对账户名称")}
${qr && !o.sample ? `<p>พร้อมเพย์ลงท้าย ${esc(id.slice(-3))}</p>` : ""}
${duo("ชื่อบัญชี ____________________", "Account name", "账户名称")}</div></div>
<div class="foot">${duo("จ่ายแล้วแสดงหน้าจอให้พนักงานดู · ดูเพื่อความบันเทิงและข้อคิด", "Show the staff your screen after paying · For entertainment and reflection",
    "付款后请向工作人员出示屏幕 · 仅供娱乐与参考")}</div>`, o.sample ? SAMPLE : !qr || !set.length ? DRAFT : "");
}

/** @param {any} o */
function homeCard(o, v) {
  const url = onlineUrl(o.onlineUrl) || homeLink(v && v.siteBaseUrl); // owner value siteBaseUrl; none = no QR
  return page("A6", "take-home", `${tri("ดูต่อที่บ้าน", "Continue at home", "回家继续看", "h1")}
${tri("สแกนเพื่อเปิดหน้าดูดวงบนมือถือของคุณ", "Scan to open the reading site on your phone", "扫码在手机上打开解读网站")}
${url ? qrSvg(url, "ดูต่อที่บ้าน").replace('class="qr"', 'class="qr mid"') : noQr("ONLINE_URL_PLACEHOLDER").replace('class="qr none"', 'class="qr none mid"')}
${url ? `<p class="url">${esc(url.replace(/^https:\/\//, "").replace(/\/$/, ""))}</p>` : ""}
${tri("ที่บ้านเริ่มใหม่ทั้งหมด ข้อมูลที่กรอกและรายการที่ซื้อที่ตู้ไม่ตามไปด้วย", "It starts fresh: what you typed or bought at the booth is not carried over.", "在家将重新开始：摊位上填写的资料和购买的项目不会带过去。")}
<div class="foot">${duo("ดูเพื่อความบันเทิงและข้อคิด", "For entertainment and reflection", "仅供娱乐与参考")}</div>`, o.sample ? SAMPLE : url ? "" : DRAFT);
}

/** @param {any} o */
function staffCard(o) {
  const T = Pay.TEXT.th;
  return page("A5", "staff", `${tri("การ์ดพนักงานหน้าตู้", "Booth staff card", "摊位工作人员卡", "h1")}
<h2>ทุกครั้งที่ขาย</h2>
<ol>
<li>ให้ลูกค้าแตะรายการบนจอ แล้วรอ QR พร้อมยอดขึ้น</li>
<li>ลูกค้าสแกนจ่าย ขอดูหน้าจอว่ายอดตรงกับรายการ</li>
<li><b>เปิดแอปธนาคารของร้าน ดูว่ามียอดเข้า ตรงทั้งยอดและเวลา</b> สลิปอย่างเดียวไม่พอ</li>
<li>แตะ “${esc(T.staffBtn)}” ใส่รหัสพนักงาน แล้วแตะ “${esc(T.pinOk)}”</li>
<li>จอขึ้นว่าปลดล็อกแล้ว ให้ลูกค้ากลับไปอ่านต่อ แล้วแจกการ์ดดูต่อที่บ้าน</li>
</ol>
<h2>ถ้าติดปัญหา</h2>
<ul>
<li>ไม่ขึ้น QR: ราคาหรือพร้อมเพย์ยังไม่ได้ตั้งค่า แจ้งผู้ดูแลร้าน</li>
<li>ใส่รหัสผิด 5 ครั้ง: รอ 1 นาที แล้วลองใหม่</li>
<li>ไม่เห็นยอดเข้า: อย่าเพิ่งยืนยัน ขอให้ลูกค้ารอ แล้วแจ้งผู้ดูแลร้าน</li>
<li>ปลดล็อกจากสลิป หรือขึ้นว่าสลิปเคยใช้แล้ว: ดูยอดในแอปธนาคารทุกครั้ง</li>
</ul>
<h2>ประโยคช่วยพูด</h2>
${tri("เลือกรายการที่อยากดูได้เลย", "Please choose a reading.", "请选择想看的项目。")}
${tri("สแกน QR นี้เพื่อจ่าย", "Please scan this QR to pay.", "请扫描此二维码付款。")}
${tri("รอสักครู่ ขอดูยอดก่อน", "One moment, I am checking the payment.", "请稍等，我正在核对付款。")}
<div class="foot"><b>อย่าเขียนรหัสพนักงานบนการ์ดนี้</b> · ไม่ถ่ายรูปสลิปหรือข้อมูลลูกค้า · ไม่พูดฟันธงผลคำทำนาย</div>`, o.sample ? SAMPLE : "");
}

/** the three cards for a VALID owner-values object @param {any} v @param {{sample?: boolean, onlineUrl?: any}} o
 *  @returns {{name: string, size: "A5"|"A6", html: string}[]} */
export function buildCards(v, o) {
  return [{ name: "price-qr", size: "A5", html: priceCard(v, o) }, { name: "take-home", size: "A6", html: homeCard(o, v) }, { name: "staff", size: "A5", html: staffCard(o) }];
}

/** why this folder must not receive the cards, or "" @param {string} dir */
function outProblem(dir) {
  let at = resolve(dir); const rest = [];
  while (!existsSync(at)) { rest.unshift(basename(at)); at = dirname(at); }
  const real = join(realpathSync(at), ...rest), root = realpathSync(repo);
  if (real === root || real.startsWith(root + sep)) return "--out is inside the repo (the cards hold the owner's values)";
  for (let d = real; ; d = dirname(d)) {
    if (existsSync(join(d, OUT_NAME))) return "--out is inside a built site (the cards must not be published)";
    if (dirname(d) === d) return "";
  }
}

/** one PDF per HTML file, with the local Chrome @param {string[]} files */
async function pdfs(files) {
  assertFreeSpace({ label: "tools/booth-cards.mjs" }); // stops with exit 75 when free disk space is under 5 GB, before Chrome (the HTML is there)
  const { launch } = await import("../tests/e2e/cdp.mjs"), browser = await launch();
  try {
    for (const f of files) {
      const p = await browser.newPage(pathToFileURL(f).href);
      await p.evaluate("document.fonts.ready.then(() => true)");
      const r = await p.send("Page.printToPDF", { preferCSSPageSize: true, printBackground: true });
      writeFileSync(f.replace(/\.html$/, ".pdf"), Buffer.from(r.data, "base64")); await p.close();
    }
  } finally { await browser.close(); }
}

/** @param {string[]} argv @param {{log?: (s: string) => void, env?: any}} [io] @returns {Promise<number>} exit code */
export async function main(argv, io = {}) {
  const log = io.log || (s => process.stdout.write(s + "\n")), env = io.env || process.env;
  /** @type {any} */
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--sample" || k === "--no-pdf") a[k] = true;
    else if (["--out", "--file", "--from-env", "--online-url"].includes(k) && argv[i + 1] && !argv[i + 1].startsWith("--")) a[k] = argv[++i];
    else { log("unknown or incomplete option " + k); return 2; }
  }
  if (!a["--out"]) { log("usage: booth-cards.mjs --out DIR [--file F | --from-env NAME] [--online-url https://...] [--no-pdf] | --sample --out DIR"); return 2; }
  if (a["--sample"] && (a["--file"] || a["--from-env"] || a["--online-url"])) { log("refused: --sample uses made-up values only"); return 2; }
  const no = (/** @type {string} */ s) => { log("refused: " + s); return 1; };
  const why = outProblem(a["--out"]); if (why) return no(why);
  let v = sampleValues(), o = sampleOptions();
  if (!a["--sample"]) {
    let text;
    if (a["--from-env"]) { text = env[a["--from-env"]]; if (!text) return no("environment " + a["--from-env"] + " is empty"); }
    else {
      const file = resolve(a["--file"] || join(repo, LOCAL_NAME));
      if (!existsSync(file)) return no("no values file " + file + " (copy owner-values.template.json to " + LOCAL_NAME + ")");
      const st = repoStatus(file);
      if (st.inside && (st.tracked || !st.ignored)) return no(relative(repo, file) + " is inside the repo but " + (st.tracked ? "tracked by git" : "not git-ignored"));
      text = readFileSync(file, "utf8");
    }
    try { v = JSON.parse(text); } catch { return no("the values are not valid JSON"); }
    const r = validate(v); if (!r.ok) return no(r.errors.join("; "));
    const url = a["--online-url"] ? onlineUrl(a["--online-url"]) : null;
    if (a["--online-url"] && !url) return no("--online-url must be a plain https address (no user, ? or #)");
    o = { sample: false, onlineUrl: url || "" };
    const set = priced(v);
    log("price card: " + (set.length ? set.join(", ") : "no price set (DRAFT)") + (Pay.idState(v.promptpayId) === "ok" ? "" : "; no PromptPay ID (DRAFT)"));
    if (set.length && set.length < LAUNCH.length) log("left out, no price: " + LAUNCH.filter(k => !set.includes(k)).join(", "));
    if (!url && !homeLink(v.siteBaseUrl)) log("take-home card: no --online-url and no siteBaseUrl (DRAFT, no QR)");
  }
  const out = resolve(a["--out"]); mkdirSync(out, { recursive: true });
  const files = buildCards(v, o).map(c => { const f = join(out, c.name + "-" + c.size + ".html"); writeFileSync(f, c.html); return f; });
  if (!a["--no-pdf"]) await pdfs(files);
  log("ok: " + files.length + " cards" + (a["--no-pdf"] ? " (HTML)" : " (HTML + PDF)") + " in " + out + (a["--sample"] ? " (SAMPLE)" : "; values not printed here; keep the folder private"));
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
