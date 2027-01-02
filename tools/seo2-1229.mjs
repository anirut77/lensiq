#!/usr/bin/env node
// tools/seo2-1229.mjs — entry 230 (SEO2 lane, branch integ-seo2-1229): static blog pages from content/blog/*.md (Codex text).
//
//   node tools/seo2-1229.mjs          write blog-<slug>.html (one per article), blog.html (index) and blog-calendar.html (skeleton)
//   node tools/seo2-1229.mjs --check  exit 1 when any of them is out of date (tests/unit/seo2-1229.test.js does the same)
//
// Source file layout (content/blog/blog-batch1-TH.md): per article three header lines "SEO title:", "Meta description:",
// "Slug:", then "# h1", "##" / "###" headings, paragraphs, "- " lists, a "## คำถามที่พบบ่อย" section ("### question" followed by
// the answer paragraph) and the credit line "โดย ...". After running this tool run `node tools/promo-meta.mjs` (sitemap.xml).
// Article + FAQPage JSON-LD are built from the visible text. No rating, review, price or offer markup. The share image is the
// existing share/og-fortune.png (1200x630). Pages are plain static pages: no image, no page script beyond the shared ones.
// The credit line stands in the footer exactly as written in the source. blog-calendar.html is noindex (a skeleton).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { apply as applyCsp, configuredPolicy } from "./csp-meta.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = f => readFileSync(join(repo, f), "utf8");
const BLOG_DIR = "content/blog";
const IMAGE = "share/og-fortune.png";
const IMAGE_ALT = "LENSIQ · ศาสตร์ดูดวงและฤกษ์มงคล";
const PUBLISHED = "2026-12-29";
const NOTE = "บทความนี้เขียนเพื่อความเพลิดเพลินและให้แนวคิดตามความเชื่อ ไม่รับประกันผลใด ๆ ใช้เป็นเพียงข้อมูลประกอบการตัดสินใจของคุณเอง";
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const norm = s => String(s).replace(/\s+/g, " ").trim();
const fileOf = slug => `blog-${slug}.html`;

/** every blog source file (content/blog/*.md, sorted) parsed into articles */
export function articles() {
  const out = [];
  for (const f of readdirSync(join(repo, BLOG_DIR)).filter(n => n.endsWith(".md")).sort()) {
    for (const part of read(`${BLOG_DIR}/${f}`).split(/^SEO title:/m).slice(1)) {
      const s = "SEO title:" + part, g = k => (new RegExp(`^${k}:\\s*(.+)$`, "m").exec(s) || ["", ""])[1].trim();
      const lines = s.split("\n").slice(3);
      const ci = lines.findIndex(l => /^โดย /.test(l));
      if (ci < 0) throw new Error(`${f}: article ${g("Slug")} has no credit line`);
      out.push({ src: f, title: g("SEO title"), desc: g("Meta description"), slug: g("Slug"), credit: lines[ci].trim(), md: lines.slice(0, ci).join("\n") });
    }
  }
  return out;
}

/** inline markup: **bold** and [text](../page.html) -> page.html (escaped first) */
function inline(s) {
  return esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\[([^\]]+)\]\(\.\.\/([a-z0-9-]+\.html)\)/g, '<a href="$2">$1</a>');
}
/** wrap a long text at spaces so no line is longer than ~150 characters (HTML treats the break as a space) */
function wrap(s, ind = "") {
  const words = s.split(" "), lines = [];
  let cur = "";
  for (const w of words) {
    if (cur && [...(cur + " " + w)].length > 150) { lines.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
  }
  if (cur) lines.push(cur);
  return lines.map(l => ind + l).join("\n");
}

/** pages switched off in the nav.js list (read from the file, so the generator follows the owner's switches) */
const NAV_LIST = readFileSync(new URL("../nav.js", import.meta.url), "utf8").match(/var VISIBILITY = \{[\s\S]*?\};/)[0];
const OFF_PAGES = new Set([...NAV_LIST.matchAll(/(?:"([^"]+)"|\b([a-z0-9]+)):\s*false/g)].map(m => m[1] || m[2]));

/** { h1, bodyHtml, faq: [[q, a]] } from the markdown of one article */
export function render(a) {
  const blocks = a.md.split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
  let h1 = "", html = [], faq = [], inFaq = false, q = null;
  for (const b of blocks) {
    let m;
    if ((m = /^# (.+)$/.exec(b))) { h1 = norm(m[1]); continue; }
    if ((m = /^## (.+)$/.exec(b))) {
      inFaq = /^คำถามที่พบบ่อย/.test(m[1].trim());
      if (inFaq) continue;
      html.push(`<h2>${inline(norm(m[1]))}</h2>`); continue;
    }
    if ((m = /^### (.+)$/.exec(b))) {
      if (inFaq) { q = norm(m[1]); faq.push([q, ""]); continue; }
      html.push(`<h3>${inline(norm(m[1]))}</h3>`); continue;
    }
    if (inFaq) { if (!faq.length) throw new Error(`${a.slug}: FAQ answer before a question`); const l = faq[faq.length - 1]; l[1] = norm((l[1] + " " + b)); continue; }
    if (b.split("\n").every(l => /^- /.test(l))) {
      html.push("<ul>\n" + b.split("\n").map(l => "  <li>" + wrap(inline(norm(l.slice(2))), "").replace(/\n/g, "\n    ") + "</li>").join("\n") + "\n</ul>"); continue;
    }
    // a paragraph that links a switched-off product page (nav.js VISIBILITY false) carries data-lq-off: shown to nobody while it is off
    const ph = wrap(inline(norm(b)), "  "), offLink = [...ph.matchAll(/href="([a-z0-9-]+)\.html/g)].some(x => OFF_PAGES.has(x[1]));
    html.push((offLink ? "<p data-lq-off>\n" : "<p>\n") + ph + "\n</p>");
  }
  if (!h1) throw new Error(`${a.slug}: no h1`);
  return { h1, bodyHtml: html.join("\n"), faq };
}

function ld(doc) { return '<script type="application/ld+json">\n' + JSON.stringify(doc, null, 2).replace(/</g, "\\u003c") + "\n</script>"; }
const authorName = credit => credit.replace(/^โดย\s+/, "").replace(/^ผู้ช่วยศาสตราจารย์\s+/, "").replace(/^ดร\.\s*/, "");

const CSS = `<style>
.post{max-width:760px;margin:0 auto;padding:36px 16px 56px}
.post h1{font-size:clamp(1.55rem,4.2vw,2.2rem);line-height:1.3;color:var(--navy);margin:6px 0 14px}
.post h2{font-size:clamp(1.15rem,3vw,1.4rem);color:var(--navy);margin:30px 0 8px;line-height:1.35}
.post h3{font-size:1.02rem;color:var(--navy);margin:18px 0 6px}
.post p,.post li{max-width:70ch;line-height:1.75}
.post p{margin:0 0 12px}
.post ul{padding-left:1.35em;margin:6px 0 14px}
.post a:not(.btn){color:#3b2fc0;text-decoration:underline;text-underline-offset:3px}
.post .kicker{margin:0 0 4px;font-size:.88rem;color:var(--muted)}
.foot-nb{white-space:nowrap}
html[lang^=zh] .post .kicker{letter-spacing:0;text-transform:none}
.post .note{margin:26px 0 8px;padding:12px 14px;background:var(--alt);border-radius:12px;font-size:.93rem}
.post .related{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0}
.post .related a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px}
.post .tbl-scroll{overflow-x:auto;max-width:100%}
.post table{border-collapse:collapse;width:100%;font-size:.95rem}
.post th,.post td{border:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}
.post ol.list{list-style:none;margin:0;padding:0}
.post ol.list li{margin:0 0 14px}
.post ol.list h2 a{display:inline-block;padding:10px 0;min-height:44px;box-sizing:border-box}
.site-foot .foot-credit{margin:0 0 6px;color:#dfe4f5}
</style>`;

function page({ file, title, desc, canonical, noindex = false, type = "article", extraLd = [], main, credit, base, icon }) {
  const url = base + canonical;
  const shareBlock = noindex ? [] : ["<!--promo-->", `<link rel="canonical" href="${url}">`,
    `<link rel="alternate" hreflang="th" href="${url}">`, `<link rel="alternate" hreflang="en" href="${url}?lang=en">`,
    `<link rel="alternate" hreflang="zh" href="${url}?lang=zh">`, `<link rel="alternate" hreflang="x-default" href="${url}">`,
    `<meta property="og:type" content="${type}">`, '<meta property="og:site_name" content="LENSIQ">', '<meta property="og:locale" content="th_TH">',
    `<meta property="og:title" content="${esc(title)}">`, `<meta property="og:description"\n  content="${esc(desc)}">`,
    `<meta property="og:url" content="${url}">`, `<meta property="og:image" content="${base}${IMAGE}">`,
    '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(IMAGE_ALT)}">`, '<meta name="twitter:card" content="summary_large_image">',
    ...extraLd, "<!--/promo-->"];
  const html = `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${noindex ? '<meta name="robots" content="noindex">\n' : ""}<meta name="theme-color" content="#0e1430">
${icon}
<title>${esc(title)}</title>
<meta name="description"
  content="${esc(desc)}">
${shareBlock.length ? shareBlock.join("\n") + "\n" : ""}<link rel="stylesheet" href="styles.css?v=24">
${CSS}
<!-- ${file} — generated by tools/seo2-1229.mjs from content/blog/*.md (entry 230); do not edit by hand -->
<script src="lensiq-busy.js?v=5"></script>
</head>
<body>
<header class="nav" id="siteNav"></header>
<script src="nav.js?v=47"></script>
<main id="main" class="post" lang="th">
${main}
</main>
<footer class="site-foot about-foot">
${credit ? `  <p class="foot-legal foot-credit" lang="th">${esc(credit)}</p>\n` : ""}  <p class="foot-legal">© 2026 LENSIQ · <a href="index.html" data-i18n="nav.home.short">หน้าแรก</a>
    · <a href="terms.html" data-i18n="foot.terms">ข้อกำหนดการใช้บริการ</a> · <span class="foot-nb"><a href="privacy.html" data-i18n="foot.privacy">ความเป็นส่วนตัว</a>
    · <a href="help.html" data-i18n="foot.help">ช่วยเหลือ</a></span></p>
</footer>
<script src="lensiq-config.js?v=45"></script>
</body>
</html>
`;
  return html;
}

const TOOLS = [["horoscope.html", "ดูดวงจากวันเดือนปีเกิด"], ["astro.html", "ลัคนาและราศี"], ["fengshui.html", "ฮวงจุ้ย"], ["lifegraph.html", "กราฟชีวิต"],
  ["planner.html", "วางแผนฤกษ์มงคล"], ["report.html", "รายงานดวงของฉัน"], ["fortune.html", "ศาสตร์ดูดวงทั้งหมด"]];
const MONTHS = { 1: "ม.ค.", 2: "ก.พ.", 3: "มี.ค.", 4: "เม.ย." };

/** the planned months of the calendar: published articles go to the first month, the rest are empty slots */
const PLAN = [
  { m: 1, theme: "ปีใหม่ 2570 (บทความชุดแรกที่เผยแพร่แล้ว)", state: "published" },
  { m: 2, theme: "ตรุษจีน 2570 (วางแผนเผยแพร่)", state: "planned", cell: "วางแผนไว้ ยังไม่กำหนดวันเผยแพร่" },
  { m: 2, theme: "วาเลนไทน์ 2570 (วางแผนเผยแพร่)", state: "planned", cell: "วางแผนไว้ ยังไม่กำหนดวันเผยแพร่" },
  { m: 3, theme: "หัวข้อว่าง", state: "planned" },
  { m: 3, theme: "หัวข้อว่าง", state: "planned" },
  { m: 4, theme: "สงกรานต์ 2570 (วางแผนเผยแพร่)", state: "planned", cell: "วางแผนไว้ ยังไม่กำหนดวันเผยแพร่" }
];

function calendarMain(arts, rendered) {
  const rows = [];
  for (const a of arts) {
    const h1 = rendered[arts.indexOf(a)].h1;
    rows.push(`    <tr data-state="published"><td>${MONTHS[1]} 2570</td><td>${PLAN[0].theme.replace(/\s*\(.*$/, "")}</td>\n      <td><a href="${fileOf(a.slug)}">${esc(h1)}</a></td></tr>`);
  }
  for (const p of PLAN.filter(x => x.state === "planned")) {
    rows.push(`    <tr data-state="planned"><td>${MONTHS[p.m]} 2570</td><td>${esc(p.theme)}</td><td>${p.cell || "ยังไม่มีบทความ"}</td></tr>`);
  }
  return `<p class="kicker"><a href="blog.html">บทความ</a> · ปฏิทินบทความ</p>
<h1>ปฏิทินบทความฝากดวง</h1>
<p>
  โครงหน้าสำหรับวางแผนบทความรายเดือน แถวที่มีลิงก์คือบทความที่เผยแพร่แล้ว ส่วนแถวที่ยังไม่มีลิงก์คือช่องที่วางแผนไว้หรือยังว่างอยู่
  ยังไม่มีการกำหนดวันเผยแพร่จริง
</p>
<div class="tbl-scroll" tabindex="0">
<table>
  <thead><tr><th>เดือน</th><th>หัวข้อ</th><th>บทความ</th></tr></thead>
  <tbody>
${rows.join("\n")}
  </tbody>
</table>
</div>
<p class="related"><a class="btn ghost" href="blog.html">รวมบทความ</a><a class="btn ghost" href="fortune.html">ศาสตร์ดูดวง</a></p>`;
}

function indexMain(arts, rendered) {
  const items = arts.map((a, i) => `  <li><h2><a href="${fileOf(a.slug)}">${esc(rendered[i].h1)}</a></h2>\n    <p>\n${wrap(esc(a.desc), "      ")}\n    </p></li>`);
  return `<p class="kicker">ฝากดวง · บทความ</p>
<h1>บทความฝากดวง</h1>
<p>
  บทความสั้นสำหรับคนที่อยากอ่านพื้นดวง ลัคนา หรือทิศโต๊ะแบบไม่เครียด เขียนเพื่อความเพลิดเพลินและให้แนวคิดไปลองใช้จริง
  ดูหัวข้อที่กำลังวางแผนได้ที่ <a href="blog-calendar.html">ปฏิทินบทความ</a>
</p>
<ol class="list">
${items.join("\n")}
</ol>
<p class="note">${NOTE}</p>
<p class="related"><a class="btn ghost" href="blog-calendar.html">ปฏิทินบทความ</a><a class="btn ghost" href="fortune.html">ศาสตร์ดูดวง</a>
  <a class="btn ghost" href="horoscope.html">ดูดวงวันเกิด</a></p>`;
}

function articleMain(a, r, all) {
  const faq = r.faq.length ? `<section class="seo-faq" id="seoFaq" aria-labelledby="seoFaqH">
  <h2 id="seoFaqH">คำถามที่พบบ่อย</h2>
${r.faq.map(([q, ans]) => `  <h3>${esc(q)}</h3>\n  <p>\n${wrap(inline(ans), "    ")}\n  </p>`).join("\n")}
</section>` : "";
  const tools = TOOLS.filter(([f]) => r.bodyHtml.includes(`href="${f}"`) || f === "fortune.html" || f === "horoscope.html");
  const others = all.filter(x => x.slug !== a.slug).slice(0, 2);
  const rel = [...tools.map(([f, t]) => `<a class="btn ghost" href="${f}">${t}</a>`), ...others.map(x => `<a class="btn ghost" href="${fileOf(x.slug)}">${esc(x.title.replace(/\s*\|.*$/, ""))}</a>`),
    '<a class="btn ghost" href="blog.html">รวมบทความ</a>', '<a class="btn ghost" href="blog-calendar.html">ปฏิทินบทความ</a>'];
  return `<article>
<p class="kicker"><a href="blog.html">บทความ</a> · ฝากดวง</p>
<h1>${esc(r.h1)}</h1>
${r.bodyHtml}
${faq}
</article>
<p class="note">${NOTE}</p>
<nav class="related" aria-label="อ่านต่อ">
${rel.map(x => "  " + x).join("\n")}
</nav>`;
}

/** every generated file: { relPath: content } */
export function build() {
  const base = JSON.parse(read("deploy/site-url.json")).base;
  const arts = articles(), out = {};
  const rendered = arts.map(render);
  let cfg = ""; try { cfg = read("lensiq-config.js"); } catch { /* none */ }
  const csp = h => applyCsp(h, configuredPolicy(cfg));
  const icon = ((/<link rel="icon" href="[^"]*">/.exec(read("index.html")) || [""])[0]).replace(" rx='9'", "\n rx='9'").replace(" stroke-linecap='round'", "\n stroke-linecap='round'");
  arts.forEach((a, i) => {
    const r = rendered[i], file = fileOf(a.slug);
    const title = /\|/.test(a.title) ? a.title : a.title + " | ฝากดวง";
    const articleLd = { "@context": "https://schema.org", "@type": "Article", headline: r.h1, description: a.desc, inLanguage: "th",
      mainEntityOfPage: base + file, image: base + IMAGE, datePublished: PUBLISHED, author: { "@type": "Person", name: authorName(a.credit) },
      publisher: { "@type": "Organization", name: "LENSIQ" } };
    const lds = [ld(articleLd)];
    const qa = ([q, ans]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: ans.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") } });
    if (r.faq.length) lds.push(ld({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: r.faq.map(qa) }));
    out[file] = csp(page({ file, title, desc: a.desc, canonical: file, extraLd: lds, main: articleMain(a, r, arts), credit: a.credit, base, icon }));
  });
  out["blog.html"] = csp(page({ file: "blog.html", title: "บทความฝากดวง อ่านพื้นดวง ลัคนา และทิศโต๊ะ | LENSIQ", type: "website", canonical: "blog.html", base, icon,
    desc: "รวมบทความฝากดวงสำหรับปีใหม่ อ่านพื้นดวงจากวันเกิด ลัคนา และจัดทิศโต๊ะ เขียนเพื่อความเพลิดเพลินและให้แนวคิดไปลองใช้จริง",
    main: indexMain(arts, rendered), credit: arts[0] ? arts[0].credit : "" }));
  out["blog-calendar.html"] = csp(page({ file: "blog-calendar.html", title: "ปฏิทินบทความฝากดวง | LENSIQ", canonical: "blog-calendar.html", noindex: true, base, icon,
    desc: "โครงปฏิทินบทความฝากดวงรายเดือน แสดงบทความที่เผยแพร่แล้วและช่องที่ยังรอเนื้อหา ยังไม่มีการกำหนดวันเผยแพร่จริง",
    main: calendarMain(arts, rendered), credit: arts[0] ? arts[0].credit : "" }));
  return out;
}

/** paths whose file on disk differs from the generated content */
export function stale(files = build()) {
  return Object.entries(files).filter(([f, text]) => { try { return read(f) !== text; } catch { return true; } }).map(([f]) => f);
}

function main(argv) {
  const files = build(), old = stale(files);
  if (argv.includes("--check")) {
    for (const f of old) console.log(`OUTDATED ${f}`);
    console.log(`${Object.keys(files).length} file(s), ${old.length} out of date${old.length ? " (run: node tools/seo2-1229.mjs)" : ""}`);
    if (old.length) process.exit(1);
    return;
  }
  for (const f of old) { writeFileSync(join(repo, f), files[f]); console.log(`updated ${f}`); }
  console.log(`${Object.keys(files).length} file(s), ${old.length} updated`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main(process.argv);
