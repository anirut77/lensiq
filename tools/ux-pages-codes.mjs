#!/usr/bin/env node
// tools/ux-pages-codes.mjs — which pages use which image codes (owner entry 129: "report on the board which pages now use
// which codes"), slot S10g. Built from the REAL wiring, never by hand:
//   - lensiq-ux-art.js tables (WIRED, DECK, APP, SCI, TOPIC, POSE, ZODIAC, LOOK, FACE, BROW, DAY, BUDDHA, SIAMSI), run in a vm
//     with the UX switch absent (pure tables only, no DOM)
//   - the page hooks those placements look for, found in each *.html of the repo root (and the scripts it loads): <html
//     class="lq-ft">, the first <h1>, article.cat-tool > a.sl-go, a.ft-card / a.pd-card, #frElement, #frFeatures,
//     lensiq-look.js, #panelSiamsee, #pn-ov, #pn-th, .zd-an, tarot.js (deck), #trApp / #lcApp[data-page="lek7"] (S2 ritual)
//   - S2 ritual kinds (lensiq-ux-ritual.js KIND table: a kind with card art shows P10, else P11), S3 result pages
//     (lensiq-ux-result.js PAGES: P12 in the "พลังของวันนี้" box), S1 hub topics (lensiq-ux.js TOPICS: sheet links)
// Everything listed shows ONLY with the UX switch on (dev mode); fortune.html only with the preview flag ?art=1.
//   node tools/ux-pages-codes.mjs                 write ~/Desktop/LENSIQ-review/ux/PAGES-USING-CODES-TH.md
//   node tools/ux-pages-codes.mjs --stdout        print it
//   node tools/ux-pages-codes.mjs --out FILE
//   anything else (--help, an unknown flag, a stray word, --out without FILE, two forms at once): usage on stderr, exit 2,
//   nothing written (S24; tests/unit/ux-pages-codes-s24-1214.test.js)
// Exports pagesCodes(root) -> { rows: [{ page, codes, places: [{ th, codes }] }], unplaced, notWired } and renderTH(result).
// Test: tests/unit/ux-s10g-art-1214.test.js (G5).
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import vm from "node:vm";

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REVIEW_UX = join(homedir(), "Desktop", "LENSIQ-review", "ux");
const OUT = join(REVIEW_UX, "PAGES-USING-CODES-TH.md");
const JOBS = ["image-jobs.tsv", "image-jobs-3.tsv", "image-jobs-4.tsv"];
const PREVIEW = "fortune.html";

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** lensiq-ux-art.js tables, switch absent (the file only defines window.LQArt then) */
function artTables(root) {
  const win = { addEventListener() {} };
  const ctx = { window: win, console, location: { pathname: "/x.html", search: "", hostname: "localhost" } };
  win.location = ctx.location;
  vm.createContext(ctx);
  vm.runInContext(readFileSync(join(root, "lensiq-ux-art.js"), "utf8"), ctx);
  return win.LQArt;
}

/** S2 ritual: kind -> uses card art (P10) or not (P11), from the KIND table of lensiq-ux-ritual.js */
function ritualKinds(root) {
  const src = readFileSync(join(root, "lensiq-ux-ritual.js"), "utf8");
  const out = {};
  for (const m of src.matchAll(/^\s+(\w+): \{ overlay: [^\n]*?art: \[([^\]]*)\]/gm)) {
    out[m[1]] = /"cards?"/.test(m[2]);
  }
  return out;
}

/** S3 result frame pages (lensiq-ux-result.js PAGES keys) */
function resultPages(root) {
  const req = createRequire(join(root, "lensiq-ux-result.js"));
  const api = req(join(root, "lensiq-ux-result.js"));
  return Object.keys(api.PAGES || {}).map(p => p + ".html");
}

/** S1 hub sheet links (lensiq-ux.js TOPICS) */
function sheetLinks(root) {
  const src = readFileSync(join(root, "lensiq-ux.js"), "utf8");
  const a = src.indexOf("var TOPICS = ["), b = src.indexOf("];", a);
  if (a < 0 || b < 0) return [];
  return [...new Set([...src.slice(a, b).matchAll(/\["([a-z0-9-]+\.html)"/g)].map(m => m[1]))];
}

/** the scripts a page loads (own files only), joined, for hooks a script builds */
function pageScripts(root, html) {
  let s = "";
  for (const m of html.matchAll(/<script[^>]+src="([a-z0-9._-]+\.js)(?:\?[^"]*)?"/g)) {
    const f = join(root, m[1]);
    if (existsSync(f)) s += readFileSync(f, "utf8") + "\n";
  }
  return s;
}

/** sorted unique codes (letter prefix, then number) */
function sortCodes(list) {
  const key = c => { const m = /^([A-Z]+)(\d+)$/.exec(c); return m ? [m[1], Number(m[2])] : [c, 0]; };
  return [...new Set(list)].sort((x, y) => { const a = key(x), b = key(y); return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]; });
}

export function pagesCodes(root = REPO) {
  const A = artTables(root);
  const wired = c => !!c && A.has(c);
  const deck = Object.keys(A.DECK);
  const kinds = ritualKinds(root);
  const results = resultPages(root);
  const sheet = sheetLinks(root);
  const rows = [];
  const pages = readdirSync(root).filter(n => /^[a-z0-9-]+\.html$/.test(n)).sort();
  for (const page of pages) {
    const html = readFileSync(join(root, page), "utf8");
    const scripts = pageScripts(root, html);
    const ft = /<html[^>]*\bclass="[^"]*\blq-ft\b/.test(html);
    const places = [];
    const put = (th, codes) => { const c = sortCodes(codes.filter(wired)); if (c.length) places.push({ th, codes: c }); };
    const putDeck = (th, codes) => { const c = sortCodes(codes.filter(x => own(A.DECK, x))); if (c.length) places.push({ th, codes: c }); };
    const hasH1 = /<h1[\s>]/.test(html);
    // B2B category hero (slot S15, owner entry 132.7): top of section.pd-hero of main.cat[data-cat] (cat-*.html)
    const cat = /<main\b[^>]*\bclass="[^"]*\bcat\b[^"]*"[^>]*\bdata-cat="([\w-]+)"[^>]*>\s*<section\b[^>]*\bclass="pd-hero"/.exec(html);
    if (cat && A.CAT) put("ภาพหน้าหมวดด้านบนสุดของหน้า (ทั้งภาพ ไม่ครอป)", [A.CAT[cat[1]] || ""]);
    if (!ft) {
      if (hasH1) put("ไอคอนแอปข้างหัวข้อหน้า", [A.appCode(page)]);
      const cards = [];
      for (const m of html.matchAll(/<article\b[^>]*\bclass="[^"]*\bcat-tool\b[^"]*"[^>]*>([\s\S]*?)<\/article>/g)) {
        const a = /<a\b[^>]*\bclass="[^"]*\bsl-go\b[^"]*"[^>]*\bhref="([^"]+)"|<a\b[^>]*\bhref="([^"]+)"[^>]*\bclass="[^"]*\bsl-go\b/.exec(m[1]);
        if (a && /class="[^"]*\bcat-top\b/.test(m[1])) cards.push(A.appCode(a[1] || a[2]));
      }
      put("ไอคอนบนการ์ดเครื่องมือในหน้า (ไอคอนของหน้าที่การ์ดพาไป)", cards);
    } else {
      if (hasH1) put("ไอคอนแอปข้างหัวข้อหน้า", [A.appCode(page)]);
      if (page === PREVIEW && /\bft-grid\b/.test(html) && /\bft-card\b/.test(html)) {
        put("กล่องต้อนรับ \"วันนี้อยากรู้เรื่องไหน?\": หมอฮู้ต้อนรับ", [A.POSE.hub]);
        put("กล่องต้อนรับ: ไอคอนหัวข้อ 8 เรื่อง", Object.values(A.TOPIC));
        put("แผ่นเลือกศาสตร์ด้านล่าง (bottom sheet): ไอคอนศาสตร์", sheet.map(h => A.sciCode(h)));
        put("ไพ่วันนี้ (การ์ดวันนี้ของหน้าแรก): หลังไพ่", ["B04"]);
        if (own(kinds, "daily")) {
          put("พิธีเปิดไพ่วันนี้: หมอฮู้", [kinds.daily ? A.POSE.shuffle : A.POSE.think]);
          put("พิธีเปิดไพ่วันนี้: พื้นหลังหน้าต่างพิธี", ["B01"]); // slot S34: B01 = background of every ritual dialog
        }
      }
      const sci = [...html.matchAll(/<a\b[^>]*\bclass="[^"]*\b(?:ft-card|pd-card)\b[^"]*"[^>]*\bhref="([^"]+)"|<a\b[^>]*\bhref="([^"]+)"[^>]*\bclass="[^"]*\b(?:ft-card|pd-card)\b/g)]
        .map(m => A.sciCode(m[1] || m[2]));
      put("ไอคอนบนการ์ดศาสตร์ในหน้า", sci);
      if (/\bzd-an\b/.test(html) || (/\bid="zdApp"/.test(html) && /\bzd-an\b/.test(scripts))) put("ปุ่มเลือกปีนักษัตร", Array.from(A.ZODIAC));
      if (/\bid="frElement"/.test(html)) put("กล่องธาตุ: รูปหน้าห้าธาตุข้างคำอธิบายรูปหน้า", Object.values(A.FACE));
      if (/\bid="frFeatures"/.test(html)) put("ตารางอวัยวะ แถวคิ้ว: ภาพชนิดคิ้วที่วัดได้", Object.values(A.BROW));
      if (/lensiq-look\.js/.test(html)) put("การ์ดคำแนะนำลุค (แทนภาพลายเส้น ถ้าโหลดไม่ได้ใช้ลายเส้นเดิม)", Object.values(A.LOOK));
      if (/\bid="panelSiamsee"/.test(html)) {
        put("แท็บเซียมซี: พื้นหลังเวที (มีชั้นสีเข้มทับ)", [A.SIAMSI.bg]);
        put("แท็บเซียมซี: หมอฮู้เขย่า / ไม้หล่น", [A.SIAMSI.idle, A.SIAMSI.fall]);
        put("แท็บเซียมซี: หัวใบผล", [A.SIAMSI.slip]);
      }
      if (/\bid="pn-ov"/.test(html)) put("กล่องหัว (ภาพรวม): เทวดาประจำวันเกิดแทนวงกลมตัวอักษร", Array.from(A.DAY));
      if (/\bid="pn-th"/.test(html)) put("แท็บดวงไทย: พระประจำวันเกิด ข้างชื่อพระและคำอธิบายเท่านั้น (ไม่อยู่บนการ์ดแชร์ ไม่เป็นพื้นหลัง ไม่ครอป)", Array.from(A.BUDDHA));
      if (/<script[^>]+src="tarot\.js/.test(html)) {
        putDeck("ไพ่ทาโรต์ชุดหมอฮู้: ไพ่ที่เปิด ผลอ่าน หน้าต่างความหมาย ไพ่ประจำวัน การ์ดแชร์ ใบพิมพ์ (ใบที่ไม่มีภาพของเราใช้ภาพเดิม)", deck);
        put("หลังไพ่ทาโรต์ทุกใบ", ["B04"]);
      }
      const rk = [];
      if (/\bid="trApp"/.test(html)) rk.push("tarot", "siamsee", "daily");
      if (/\bid="lcApp"[^>]*data-page="lek7"|data-page="lek7"[^>]*\bid="lcApp"/.test(html)) rk.push("lek7");
      const rkk = rk.filter(k => own(kinds, k));
      if (rkk.length) {
        put("หน้าต่างพิธี (ritual): หมอฮู้", rkk.map(k => (kinds[k] ? A.POSE.shuffle : A.POSE.think)));
        if (rkk.some(k => kinds[k])) put("หน้าต่างพิธี: หลังไพ่ที่สับ", ["B04"]);
        put("หน้าต่างพิธี: พื้นหลัง (มีชั้นสีเข้มทับให้อ่านง่าย)", ["B01"]);
      }
      if (results.includes(page)) put("กล่อง \"พลังของวันนี้\" ท้ายผล: หมอฮู้ดีใจ", [A.POSE.result]);
    }
    if (places.length) rows.push({ page, preview: page === PREVIEW, places, codes: sortCodes(places.flatMap(p => p.codes)) });
  }
  const used = new Set(rows.flatMap(r => r.codes));
  const unplaced = sortCodes(Object.keys(A.WIRED).filter(c => !used.has(c)));
  // codes of the owner's job lists that no page uses (local only: the lists live outside the repo)
  let notWired = null;
  if (JOBS.every(f => existsSync(join(REVIEW_UX, f))) && root === REPO) {
    const all = JOBS.flatMap(f => readFileSync(join(REVIEW_UX, f), "utf8").split("\n").map(l => l.split("\t")[0].trim()).filter(c => /^[A-Z]+\d+$/.test(c)));
    notWired = sortCodes(all.filter(c => !A.has(c) && !own(A.DECK, c)));
  }
  return { rows, unplaced, notWired, deckN: deck.length };
}

/** "LK01–LK28" for runs of consecutive codes with the same prefix */
function ranges(codes) {
  const out = [];
  let run = [];
  const flush = () => { if (run.length) out.push(run.length > 2 ? run[0] + "–" + run[run.length - 1] : run.join(" ")); run = []; };
  const parse = c => { const m = /^([A-Z]+)(\d+)$/.exec(c); return m ? { p: m[1], n: Number(m[2]), w: m[2].length } : null; };
  for (const c of codes) {
    const x = parse(c), last = run.length ? parse(run[run.length - 1]) : null;
    if (!(x && last && x.p === last.p && x.w === last.w && x.n === last.n + 1)) flush();
    run.push(c);
  }
  flush();
  return out.join(" ");
}

export function renderTH(r) {
  const L = [];
  L.push("# หน้าไหนใช้ภาพรหัสอะไร (ฝากดวง / หมอฮู้ / หน้าระบบ) — สร้างโดย tools/ux-pages-codes.mjs");
  L.push("");
  L.push("สร้างจากการผูกภาพจริงในโค้ด (ตาราง WIRED / DECK ใน lensiq-ux-art.js + จุดเกี่ยวในหน้า HTML) ไม่ได้เขียนมือ · ไม่มีเวลาในไฟล์ (ผลเหมือนเดิมถ้าโค้ดไม่เปลี่ยน)");
  L.push("ภาพทั้งหมดแสดงเฉพาะเมื่อเปิดสวิตช์ UX (โหมดนักพัฒนา ?dev=1) — ลูกค้าตอนนี้ไม่เห็นและไม่โหลดภาพใดเลย");
  L.push("หน้าแรก fortune.html แสดงภาพเฉพาะแบบพรีวิว: fortune.html?dev=1&art=1");
  L.push("");
  const n = r.rows.length, codes = new Set(r.rows.flatMap(x => x.codes));
  L.push("## สรุป");
  L.push("- หน้าที่ใช้ภาพ: " + n + " หน้า · รหัสที่ใช้บนหน้า: " + codes.size + " รหัส (รวมไพ่ทาโรต์ชุดหมอฮู้ " + r.deckN + "/78 ใบ)");
  const pre = {};
  for (const c of codes) { const p = /^[A-Z]+/.exec(c)[0]; const k = /^T[WCSP]?$/.test(p) ? "T (ไพ่)" : p; pre[k] = (pre[k] || 0) + 1; }
  L.push("- แยกตามกลุ่ม: " + Object.keys(pre).sort().map(k => k + " " + pre[k]).join(" · "));
  L.push("");
  L.push("## ตาราง");
  L.push("");
  L.push("| หน้า | รหัสที่ใช้ | จุดที่แสดง |");
  L.push("|---|---|---|");
  for (const x of r.rows) {
    const where = x.places.map(p => p.th + ": " + ranges(p.codes)).join("<br>");
    L.push("| " + x.page + (x.preview ? " (พรีวิว ?art=1)" : "") + " | " + ranges(x.codes) + " | " + where.replace(/\|/g, "/") + " |");
  }
  L.push("");
  L.push("## ผูกแล้วแต่ยังไม่มีหน้าใดใช้ (" + r.unplaced.length + ")");
  L.push(r.unplaced.length ? "- " + ranges(r.unplaced) + " — ไฟล์พร้อมใช้ รอจุดวางบนหน้า" : "- ไม่มี");
  if (r.notWired) {
    L.push("");
    L.push("## รหัสในรายการสั่งภาพที่ยังไม่มีหน้าใช้ (" + r.notWired.length + ")");
    L.push("- " + ranges(r.notWired));
    L.push("- เหตุผลรายรหัส (ไม่ผ่าน / รอจุดวาง / รอออกแบบ): ~/Desktop/LENSIQ-review/ux/IMAGE-STATUS-TH.md");
  }
  L.push("");
  return L.join("\n");
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const USAGE = "usage: ux-pages-codes.mjs            write ~/Desktop/LENSIQ-review/ux/PAGES-USING-CODES-TH.md\n" +
  "       ux-pages-codes.mjs --stdout   print it\n" +
  "       ux-pages-codes.mjs --out FILE write FILE";
/** the one form the arguments name, or null (unknown) @param {string[]} a */
export function parseArgs(a) {
  if (a.length === 0) return { out: OUT };
  if (a.length === 1 && a[0] === "--stdout") return { stdout: true };
  if (a.length === 2 && a[0] === "--out" && a[1] && !a[1].startsWith("-")) return { out: a[1] };
  return null;
}
if (isMain) {
  const opt = parseArgs(process.argv.slice(2));
  if (!opt) { console.error(USAGE); process.exit(2); }
  const md = renderTH(pagesCodes(REPO));
  if (opt.stdout) process.stdout.write(md);
  else {
    writeFileSync(opt.out, md);
    console.log("ux-pages-codes: -> " + opt.out);
  }
}
