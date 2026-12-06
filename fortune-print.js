/* fortune-print.js — the paper report for every fortune result (owner order 2026-11-16, testers item B "print layout").
 * ONE renderer, used by the print button today and by the paid PDF report later:
 *
 *   LQPrint.render(model, { size: "A4" | "A5" | "80mm" | "auto", paid: false })  ->  HTML string (pure; also runs in Node)
 *   LQPrint.fromDom(rootEl, { lang, page, include })                              ->  model read from a result on screen
 *   LQPrint.mount(model, opts)                                                    ->  #lqPrint in the page (browser)
 *   LQPrint.print({ button, size, include })                                      ->  builds the report and opens the print dialog
 *
 * The model is plain data, so the paid PDF can build one straight from its composer (no screen DOM needed):
 *   { page, lang, title, date, name?, birth?, link, sections: [{ level: 1|2|3, heading, blocks: [...] }] }
 *   blocks: { t: "p", text, caution? } | { t: "list", ordered?, items: [{ label?, text, sw?: [{hex, name}] }] }
 *           | { t: "table", caption?, rows: [[{ text, head?, sw? }]] } | { t: "figure", src | svg, alt?, w? }
 *           | { t: "advice", icons: ["colour"|"worship"|"respect"|"direction"], sw: [{hex, name}], note? }
 *
 * Paper (fortune-print.css): a running header on every page (LENSIQ mark, report title, the person's name only when they
 * typed one AND ticked "include", date), section headings that never end a page (heading + first block kept together,
 * break-after: avoid), list items / table rows never split, short lists in two columns, every icon and colour swatch with a
 * text label (reads in black and white), a footer with the disclaimer line on every page and "หน้า X / Y" (CSS @page margin
 * box). A4 and A5 portrait come from the same rules (narrow paper drops to one column); 80 mm receipt (kiosk) is its own style.
 * No buttons, menus, banners, help controls, forms, the camera photo or the in-page menu ever reach the paper.
 * Crisis: render() / mount() / print() refuse while the crisis flag, the calm session or distress words are on the page
 * (LQShare.allowed = LQFortuneCrisis.allow + distress), and a model marked crisis renders nothing.
 * Loaded lazily by fortune-share.js (with fortune-print.css) once a result is on screen and the page was used; never in the
 * first page load (speed budget unchanged). Tests: tests/unit/fortune-print.test.js, tests/e2e/fortune-print-report-*.e2e.mjs.
 * Docs: docs/FORTUNE-PRINT-REPORT.md. */
(function (root) {
  "use strict";
  const NODE = typeof module !== "undefined" && module.exports && typeof require === "function";
  const share = () => (NODE ? require("./fortune-share.js") : root.LQShare) || null;
  const langOf = l => (l === "en" || l === "zh" ? l : "th");

  /* ---------- words (TH / EN / ZH) ---------- */
  const W = {
    th: { report: "รายงานคำทำนาย", paid: "รายงานฉบับเต็ม", forName: "สำหรับ", born: "เกิด", made: "สร้างจาก", page: "หน้า",
      icon: { colour: "สีมงคล", worship: "การบูชา", respect: "การเคารพ", direction: "ทิศมงคล" }, colour: "สี" },
    en: { report: "Reading report", paid: "Full report", forName: "For", born: "Born", made: "Made with", page: "Page",
      icon: { colour: "Colour", worship: "Worship", respect: "Respect", direction: "Direction" }, colour: "Colour" },
    zh: { report: "解读报告", paid: "完整报告", forName: "姓名", born: "出生", made: "生成自", page: "页",
      icon: { colour: "颜色", worship: "供奉", respect: "敬重", direction: "方位" }, colour: "颜色" },
  };
  // "หน้า X / Y" in the page's language (CSS @page margin box; Chrome prints it, other browsers leave it out)
  const PAGE_NO = {
    th: '"หน้า " counter(page) " / " counter(pages)',
    en: '"Page " counter(page) " / " counter(pages)',
    zh: '"第 " counter(page) " / " counter(pages) " 页"',
  };
  const SIZES = {
    A4: { cls: "a4", page: "size:A4 portrait;margin:12mm 14mm 13mm" },
    A5: { cls: "a5", page: "size:A5 portrait;margin:10mm 10mm 11mm" },
    "80mm": { cls: "r80", page: "size:80mm 297mm;margin:4mm 3mm 7mm" },
    auto: { cls: "auto", page: "margin:12mm 13mm 13mm" },
  };
  const FONT = {
    // the device's own Thai UI font with ligatures off: its text stays copyable / searchable in the PDF (decision of the
    // share-print branch, kept); Chinese and English use the system sans
    // Chinese characters inside a Thai or English report (BaZi pillars, I Ching names) use the same simplified-Chinese fonts as
    // a Chinese report, not whatever the system falls back to
    // every report can hold all three scripts (Thai temple names in English, BaZi pillars in Thai): each stack names a Thai and
    // a simplified-Chinese font, so mixed text never falls back to a font whose PDF text reads back differently. Garuda (Linux
    // Thai) comes last: its minus sign shares a glyph with the soft hyphen, so a PDF made with it loses "−" (CI 43990653272)
    th: "Tahoma,'Leelawadee UI',Thonburi,'Noto Sans Thai',Loma,'Helvetica Neue',Arial,'Liberation Sans','PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans CJK SC','Noto Sans SC',Garuda,sans-serif",
    en: "'Helvetica Neue',Helvetica,Arial,'Liberation Sans',Tahoma,'Leelawadee UI',Thonburi,'Noto Sans Thai',Loma,'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans CJK SC','Noto Sans SC',Garuda,sans-serif",
    zh: "'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans CJK SC','Noto Sans SC','Helvetica Neue',Arial,'Liberation Sans',Tahoma,'Leelawadee UI',Thonburi,'Noto Sans Thai',Loma,Garuda,sans-serif",
  };
  // the LENSIQ mark (same drawing as nav.js); dark square + white corners print in black and white as they are
  const MARK = '<svg class="lqp-mark-svg" viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="7" fill="#14182e"/>' +
    '<path d="M8 12V8h4M24 12V8h-4M8 20v4h4M24 20v4h-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="16" cy="16" r="3.6" fill="#8b78ff"/></svg>';
  // icons: the same hand-drawn shapes as fortune-read.js (MIT, own work), stroke = currentColor (black on paper)
  const ICON_PATH = {
    colour: '<path d="M12 3.5c-4.9 0-8.5 3.6-8.5 8.1 0 4.4 3.6 8.4 8.2 8.4 1.2 0 1.8-.7 1.8-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6h1.9c2.7 0 4.5-1.9 4.5-4.4 0-3.7-3.8-6.5-8.5-6.5z"/><circle cx="7.6" cy="11.3" r="1.2"/><circle cx="10.4" cy="7.6" r="1.2"/><circle cx="14.8" cy="7.8" r="1.2"/>',
    worship: '<path d="M12 5c1.9 2.1 2.6 4.5 2 7.6-.4 1.9-1.1 3.2-2 4.4-.9-1.2-1.6-2.5-2-4.4C9.4 9.5 10.1 7.1 12 5z"/><path d="M10 16.8c-2.7-.4-4.9-2.1-6-4.8 2.4-.4 4.4.1 5.8 1.3M14 16.8c2.7-.4 4.9-2.1 6-4.8-2.4-.4-4.4.1-5.8 1.3"/><path d="M5 19.5h14"/>',
    respect: '<path d="M11.2 20V9.6c0-1.5-.6-2.9-1.6-4l-.8-.9c-.5-.5-1.3-.2-1.3.5v6.1L5.4 14c-.6.9-.7 2-.2 3l1.6 3"/><path d="M12.8 20V9.6c0-1.5.6-2.9 1.6-4l.8-.9c.5-.5 1.3-.2 1.3.5v6.1l2.1 2.7c.6.9.7 2 .2 3l-1.6 3"/>',
    direction: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2l-1.9 4.7-3.7 1.9 1.9-4.7z"/><path d="M12 3.5v1.6M12 18.9v1.6M3.5 12h1.6M18.9 12h1.6"/>',
  };
  const icon = k => '<svg class="lqp-ico-svg" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (ICON_PATH[k] || "") + "</svg>";

  /* ---------- the renderer (pure) ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
  const RGB = /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*[\d.]+\s*)?\)$/i;
  const safeColour = c => (HEX.test(String(c || "").trim()) || RGB.test(String(c || "").trim()) ? String(c).trim() : "");
  /** a colour swatch is never colour alone: the chip (outlined, kept in colour where the printer can) + its name */
  function swatch(s, lang) {
    const name = String((s && s.name) || "").trim() || W[lang].colour;
    const col = safeColour(s && s.hex);
    return '<span class="lqp-sw"><i class="lqp-chip" aria-hidden="true"' + (col ? ' style="background-color:' + esc(col) + '"' : "") + "></i>" + esc(name) + "</span>";
  }
  const sws = (list, lang) => (list || []).map(s => swatch(s, lang)).join(" ");
  const lenOf = s => String(s || "").length;
  /** short items read better side by side: two columns when every item is short (A5 keeps them only when very short) */
  function colsClass(items, lang) {
    const n = items.length, max = Math.max(0, ...items.map(it => lenOf(it.label) + lenOf(it.text) + (it.sw || []).reduce((a, s) => a + 3 + lenOf(s.name), 0)));
    const lim = lang === "zh" ? { two: 26, tiny: 12 } : { two: 64, tiny: 30 };
    if (n < 4 || max > lim.two) return "";
    return max <= lim.tiny ? " lqp-cols lqp-cols-tiny" : " lqp-cols";
  }
  function block(b, lang) {
    if (!b || !b.t) return "";
    if (b.t === "p") return '<p class="lqp-p' + (b.caution ? " lqp-caution" : "") + '">' + esc(b.text) + (b.sw && b.sw.length ? " " + sws(b.sw, lang) : "") + "</p>";
    if (b.t === "list") {
      const items = (b.items || []).filter(it => it && (it.text || it.label || (it.sw && it.sw.length)));
      if (!items.length) return "";
      const tag = b.ordered ? "ol" : "ul";
      return "<" + tag + ' class="lqp-list' + colsClass(items, lang) + '">' + items.map(it => "<li>" + (it.label ? "<b>" + esc(it.label) + "</b> " : "") + esc(it.text || "") +
        (it.sw && it.sw.length ? " " + sws(it.sw, lang) : "") + (it.note ? ' <span class="lqp-belief-i">' + esc(it.note) + "</span>" : "") + "</li>").join("") + "</" + tag + ">";
    }
    if (b.t === "table") {
      const rows = (b.rows || []).filter(r => r && r.length);
      if (!rows.length) return "";
      const width = Math.max(...rows.map(r => r.length));
      const cell = c => {
        const tag = c.head ? "th" : "td";
        return "<" + tag + ">" + esc(c.text || "") + (c.sw && c.sw.length ? (c.text ? " " : "") + sws(c.sw, lang) : "") + "</" + tag + ">";
      };
      let head = 0; while (head < rows.length && rows[head].every(c => c.head)) head++;
      const tr = r => "<tr>" + r.map(cell).join("") + "</tr>";
      return '<table class="lqp-tbl' + (width >= 5 ? " lqp-tbl-wide" : "") + '">' + (b.caption ? "<caption>" + esc(b.caption) + "</caption>" : "") +
        (head ? "<thead>" + rows.slice(0, head).map(tr).join("") + "</thead>" : "") + "<tbody>" + rows.slice(head).map(tr).join("") + "</tbody></table>";
    }
    if (b.t === "figure") {
      const src = String(b.src || "");
      const ok = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src) || /^(?:[\w./-]+|https?:\/\/[\w.-]+\/[\w./%-]*)\.(?:png|jpe?g|webp|gif|svg)(?:\?[\w=&.-]*)?$/i.test(src);
      if (ok) return '<figure class="lqp-fig"><img src="' + esc(src) + '" alt="' + esc(b.alt || "") + '"' + (b.w ? ' style="width:' + Math.min(170, Math.max(10, +b.w || 0)) + 'mm"' : "") + ">" +
        (b.alt ? "<figcaption>" + esc(b.alt) + "</figcaption>" : "") + "</figure>";
      return "";
    }
    if (b.t === "photofig") {
      const src = String(b.src || "");
      if (!/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(src)) return "";
      const lg = (b.legend || []).filter(x => x && x.label);
      return '<figure class="lqp-photofig"' + (b.neutral ? ' data-neutral="' + esc(b.neutral) + '"' : "") +
        (b.labelStyle ? ' data-label-style="' + esc(b.labelStyle) + '"' : "") + ">" +
        '<img class="lqp-fig-img" src="' + src + '" alt="' + esc(b.alt || "") + '">' + // size per paper comes from fortune-print.css
        '<figcaption class="lqp-fig-side">' + (b.headline ? '<p class="lqp-fig-head">' + esc(b.headline) + "</p>" : "") +
        (b.caption ? '<p class="lqp-fig-cap">' + esc(b.caption) + "</p>" : "") +
        (lg.length ? '<ul class="lqp-fig-legend">' + lg.map(x => '<li><span class="lqp-lg-cue">' + esc(x.cue || "") + "</span> " +
          '<span class="lqp-lg-label">' + esc(x.label) + "</span></li>").join("") + "</ul>" : "") +
        (b.consent ? '<p class="lqp-fig-consent">' + esc(b.consent) + "</p>" : "") + "</figcaption></figure>";
    }
    if (b.t === "advice") {
      const ic = (b.icons || []).filter(k => ICON_PATH[k]).map(k => '<span class="lqp-ico">' + icon(k) + esc(W[lang].icon[k]) + "</span>").join("");
      const parts = ic + sws(b.sw, lang);
      if (!parts) return "";
      return '<div class="lqp-adv">' + parts + (b.note ? '<span class="lqp-belief">' + esc(b.note) + "</span>" : "") + "</div>";
    }
    return "";
  }
  const HTAG = { 1: ["h2", "lqp-part"], 2: ["h3", "lqp-h"], 3: ["h4", "lqp-subh"] };
  /** the @page rule for a paper size (page numbers in the margin box, in the report's language and font) */
  // Thai text with ligatures / ccmp off keeps its own code points in the PDF (copy, search); used on the page and in the margin
  const TH_FEAT = "font-variant-ligatures:none;font-feature-settings:'ccmp' 0,'liga' 0,'clig' 0,'calt' 0,'locl' 0";
  function pageCSS(size, lang) {
    const S = SIZES[size] || SIZES.auto, small = size === "80mm" ? "6.5pt" : "8pt", feat = ";" + TH_FEAT;
    // the page margin boxes inherit from the root element: while the report is in the page, the root carries the report's
    // font (and Thai features), so "หน้า X / Y" is drawn in the same font as the text and reads back the same from the PDF
    return "@page{" + S.page + ";@bottom-right{content:" + PAGE_NO[lang] + ";font-family:" + FONT[lang] + feat + ";font-size:" + small +
      ";color:#222;vertical-align:top;padding-top:1.5mm}}" + "@media print{html{font-family:" + FONT[lang] + feat + "}}";
  }
  /**
   * The paper report as one HTML string: <div class="lqp lqp--<size>"> with a <style> for @page, a table frame whose header
   * and footer repeat on every printed page, and the sections. Text is escaped; colours are checked; images must be data:
   * images or site files. Returns "" for a crisis model.
   * @param {any} model @param {{size?: string, paid?: boolean}} [opts]
   */
  function render(model, opts) {
    opts = opts || {}; model = model || {};
    if (model.crisis) return "";
    const lang = langOf(model.lang), w = W[lang], S = SHARE_WORDS(lang, model.page);
    const size = SIZES[opts.size] ? opts.size : "auto";
    const title = String(model.title || S.title || "LENSIQ");
    const date = model.date instanceof Date || !model.date ? S.dateText(model.date) : String(model.date);
    const name = String(model.name || "").trim(), birth = String(model.birth || "").trim();
    const who = [name ? w.forName + " " + name : "", birth ? w.born + " " + birth : ""].filter(Boolean).join(" · ");
    const head = '<div class="lqp-head"><span class="lqp-mark">' + MARK + '<span class="lqp-mark-word">LENSIQ</span></span>' +
      '<span class="lqp-hd-title">' + esc(title) + (who ? ' <span class="lqp-hd-name">· ' + esc(who) + "</span>" : "") + "</span>" +
      '<span class="lqp-hd-date">' + esc(date) + "</span></div>";
    // footer: the disclaimer line, then the brand and the date only. No web address on paper (entry 27 item 6: a print made on a
    // test server showed "127.0.0.1"; the brand / domain is not decided), whatever model.link holds
    const foot = '<div class="lqp-foot"><p class="lqp-line">' + esc(S.line) + "</p>" +
      '<p class="lqp-src">' + esc(w.made) + " LENSIQ · " + esc(date) + "</p></div>";
    let body = '<div class="lqp-titleblock"><h1 class="lqp-title">' + esc(title) + '</h1><p class="lqp-kind">' + esc(opts.paid ? w.paid : w.report) +
      (who ? " · " + esc(who) : "") + " · " + esc(date) + "</p></div>";
    let pending = []; // headings waiting for their first block (a heading never stands alone at the end of a page)
    const heads = () => { const h = pending.join(""); pending = []; return h; };
    for (const s of model.sections || []) {
      const blocks = (s.blocks || []).map(b => block(b, lang)).filter(Boolean);
      const lv = HTAG[s.level] ? s.level : 2, [tag, cls] = HTAG[lv];
      if (s.heading) pending.push("<" + tag + ' class="' + cls + '" data-lqp-h>' + esc(s.heading) + "</" + tag + ">");
      if (!blocks.length) continue;
      body += '<section class="lqp-sec lqp-sec-' + lv + '"><div class="lqp-lead">' + heads() + blocks[0] + "</div>" + blocks.slice(1).join("") + "</section>";
    }
    // a heading with nothing under it is left out (never a heading as the last line of the report)
    return '<div class="lqp lqp--' + SIZES[size].cls + (opts.paid ? " lqp--paid" : "") + '" lang="' + (lang === "zh" ? "zh-Hans" : lang) + '" data-lqp-size="' + esc(size) + '"' +
      (opts.paid ? " data-lqp-paid" : "") + ' style="font-family:' + esc(FONT[lang]) + '">' +
      '<style data-lqp-page>' + pageCSS(size, lang) + "</style>" +
      '<table class="lqp-frame" role="presentation"><thead><tr><td>' + head + "</td></tr></thead><tfoot><tr><td>" + foot + "</td></tr></tfoot>" +
      '<tbody><tr><td class="lqp-body">' + body + "</td></tr></tbody></table></div>";
  }
  // words shared with the share card (disclaimer line, page names, date format) come from fortune-share.js
  function SHARE_WORDS(lang, page) {
    const SP = share();
    return {
      // the page's own belief notice: palm / face reading name their school (owner inbox entries 47 item 3 / 54)
      line: SP ? (SP.lineOf ? SP.lineOf(page || SP.page, lang) : SP.LINE[lang]) : "",
      title: "",
      dateText: d => (SP ? SP.dateText(d instanceof Date ? d : new Date(), lang) : new Date().toISOString().slice(0, 10)),
    };
  }

  /* legend of the annotated photo (face / palm reading): each entry names what it marks and the cue that tells it apart without
     colour (line style, marker, box) — the figure is drawn with these cues for paper (owner order 2026-11-17) */
  const LEGEND = {
    faceread: { zones: ["brow", "eye", "nose", "mouth", "contour", "zones", "points"], palaces: ["palTop", "palOther", "palNum"],
      mountains: ["mtLead", "mtOther", "rivers"], ages: ["ageOn", "ageOther", "ageNum"] },
    palm: { default: ["life", "head", "heart", "fate", "mountOn", "mountOther"] },
  };
  const LW = {
    th: { brow: ["คิ้ว", "เส้นทึบ"], eye: ["ตา", "เส้นจุดไข่ปลา"], nose: ["จมูก", "เส้นประยาว"], mouth: ["ปาก", "เส้นประสลับจุด"],
      contour: ["โครงหน้า", "เส้นรอบใบหน้า"], zones: ["สามส่วน", "เส้นนอนคั่น + ป้าย บน / กลาง / ล่าง และ %"], points: ["จุดสำคัญ", "จุดกลม + ป้ายกรอบ"],
      palTop: ["วังเด่น 3 อันดับ", "กรอบหนา + ป้ายเลข"], palOther: ["วังอื่น", "กรอบบาง + ป้ายเลข"], palNum: ["หมายเลขวัง", "ตรงกับรายการสิบสองวัง"],
      mtLead: ["ภูเขาเด่น", "วงกลมเส้นหนา"], mtOther: ["ภูเขาอื่น", "วงกลมเส้นบาง + ป้ายชื่อ"], rivers: ["สายน้ำ", "เส้นรอบตา จมูก และปาก"],
      ageOn: ["ช่วงวัยของคุณ", "กรอบหนา + ป้ายช่วงอายุ"], ageOther: ["ช่วงวัยอื่น", "กรอบบาง"], ageNum: ["ตัวเลข", "อายุเริ่มของแต่ละช่วง"],
      life: ["เส้นชีวิต", "เส้นทึบ"], head: ["เส้นสมอง", "เส้นประยาว"], heart: ["เส้นหัวใจ", "เส้นจุดไข่ปลา"], fate: ["เส้นวาสนา", "เส้นประสลับจุด"],
      mountOn: ["เนินเด่น", "จุดใหญ่ + ป้ายกรอบหนา"], mountOther: ["เนินอื่น", "จุดเล็ก + ป้ายกรอบบาง"] },
    en: { brow: ["Eyebrows", "solid line"], eye: ["Eyes", "dotted line"], nose: ["Nose", "long dashes"], mouth: ["Mouth", "dash-dot line"],
      contour: ["Face outline", "line around the face"], zones: ["Face thirds", "horizontal rules + labels upper / middle / lower and %"], points: ["Key points", "round dot + boxed label"],
      palTop: ["Top 3 palaces", "thick outline + number"], palOther: ["Other palaces", "thin outline + number"], palNum: ["Palace number", "matches the twelve-palace list"],
      mtLead: ["Leading mountain", "thick circle"], mtOther: ["Other mountains", "thin circle + name"], rivers: ["Rivers", "lines around eyes, nose and mouth"],
      ageOn: ["Your age range", "thick outline + age range"], ageOther: ["Other age ranges", "thin outline"], ageNum: ["Numbers", "starting age of each range"],
      life: ["Life line", "solid line"], head: ["Head line", "long dashes"], heart: ["Heart line", "dotted line"], fate: ["Fate line", "dash-dot line"],
      mountOn: ["Prominent mounts", "large dot + thick boxed label"], mountOther: ["Other mounts", "small dot + thin boxed label"] },
    zh: { brow: ["眉", "实线"], eye: ["眼", "点线"], nose: ["鼻", "长虚线"], mouth: ["口", "点划线"],
      contour: ["脸型轮廓", "沿脸部外缘的线"], zones: ["三停", "横线分隔 + 上 / 中 / 下 及百分比标签"], points: ["重点部位", "圆点 + 方框标签"],
      palTop: ["前三宫位", "粗框 + 编号"], palOther: ["其他宫位", "细框 + 编号"], palNum: ["宫位编号", "与十二宫列表对应"],
      mtLead: ["主山", "粗线圆圈"], mtOther: ["其他山", "细线圆圈 + 名称"], rivers: ["四渎", "眼、鼻、口周围的线"],
      ageOn: ["你的年龄段", "粗框 + 年龄段标签"], ageOther: ["其他年龄段", "细框"], ageNum: ["数字", "各年龄段的起始年龄"],
      life: ["生命线", "实线"], head: ["智慧线", "长虚线"], heart: ["感情线", "点线"], fate: ["事业线", "点划线"],
      mountOn: ["突出的丘", "大圆点 + 粗框标签"], mountOther: ["其他丘", "小圆点 + 细框标签"] },
  };
  const legendOf = (page, mode, lang) => { const set = LEGEND[page] ? LEGEND[page][mode] || LEGEND[page].default || LEGEND[page].zones || [] : [];
    return set.filter(k => LW[langOf(lang)][k]).map(k => ({ label: LW[langOf(lang)][k][0], cue: LW[langOf(lang)][k][1] })); };

  /* ---------- birth date with "include" off (owner inbox 2026-11-21 entry 27 item 5) ----------
     The share card's scrub takes out each birth value it knows (month name, year), so a long date lost its middle and printed
     as "เกิดวันพุธที่ 15 พ.ศ.". A whole date phrase that holds a birth value is taken out first, as one piece: with birth data
     off the paper shows no date at all; with it on the date stays whole (nothing is taken out). */
  const TH_MONTHS = "มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม|" +
    "ม\\.ค\\.|ก\\.พ\\.|มี\\.ค\\.|เม\\.ย\\.|พ\\.ค\\.|มิ\\.ย\\.|ก\\.ค\\.|ส\\.ค\\.|ก\\.ย\\.|ต\\.ค\\.|พ\\.ย\\.|ธ\\.ค\\.";
  const EN_MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December|" +
    "Jan\\.?|Feb\\.?|Mar\\.?|Apr\\.?|Jun\\.?|Jul\\.?|Aug\\.?|Sept?\\.?|Oct\\.?|Nov\\.?|Dec\\.?";
  const ERA = "(?:พ\\.\\s?ศ\\.|ค\\.\\s?ศ\\.|B\\.?E\\.?|C\\.?E\\.?|A\\.?D\\.?|公元|佛历)";
  const DATE_PHRASES = [
    // TH: "ที่ 15 สิงหาคม พ.ศ. 2533", "15 ส.ค. 2533", "เดือนสิงหาคม 2533", "สิงหาคม พ.ศ. 2533"
    new RegExp("(?:ที่\\s*)?(?:\\d{1,2}\\s*)?(?:เดือน\\s*)?(?:" + TH_MONTHS + ")(?:\\s*(?:ปี\\s*)?(?:" + ERA + "\\s*)?\\d{4})?", "g"),
    // EN: "15 August 1990", "August 15, 1990", "15th Aug 1990"
    new RegExp("(?:\\b(?:the\\s+)?\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?)?\\b(?:" + EN_MONTHS + ")(?![A-Za-z])(?:\\s+\\d{1,2}(?:st|nd|rd|th)?\\b)?(?:,?\\s*(?:" + ERA + "\\s*)?\\d{4}\\b)?", "gi"),
    // ZH: "1990年8月15日", "8月15日", "公元1990年"
    new RegExp("(?:" + ERA + "\\s*)?\\d{4}\\s*年(?:\\s*\\d{1,2}\\s*月)?(?:\\s*\\d{1,2}\\s*[日号])?|\\d{1,2}\\s*月\\s*\\d{1,2}\\s*[日号]", "g"),
    // numeric: "15/8/2533", "1990-08-15", and an era with its year "พ.ศ. 2533"
    /\d{1,2}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d{2,4}|\b\d{4}-\d{2}-\d{2}\b/g,
    new RegExp(ERA + "\\s*\\d{4}", "g"),
  ];
  /* a fixed date RANGE with no year ("15 ก.ค. – 15 ส.ค.", "15 Jul – 15 Aug", "7月15日 – 8月15日", "7月15日至8月15日"): the sign's
     dates, the same for everyone born under it, never the person's own date. With "include" off it was cut because its day
     equals the birth day, and the ZH paper printed "水象 · 大约日期 –" (reviewer verdict C, 2026-12-03); it is kept whole. */
  /* Each end may carry a year; then it is not a fixed range (reviewer follow-up 2026-12-03: "15 Jul – 15 August 1990" was kept as
     "15 Jul – 15 August" because the month backtracked to "Aug" and the year guard no longer saw the year). An English month or
     day is never followed by a letter, so it cannot stop inside a longer word ("Aug|ust", "Sep|t", "15|th"); the year is taken
     with its dot and comma ("Aug. 1990", "August, 1990"). */
  const YR = "(?:\\.?\\s*(?:,\\s*)?(?:ปี\\s*)?(?:" + ERA + "\\s*)?\\d{4}(?!\\d))";
  const ONE_DAY = "(?:\\d{1,2}\\s*(?:" + TH_MONTHS + ")" + YR + "?|" +
    "(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:" + EN_MONTHS + ")(?![A-Za-z])|(?:" + EN_MONTHS + ")\\s+\\d{1,2}(?:st|nd|rd|th)?(?![A-Za-z\\d]))" + YR + "?|" +
    "(?:(?:" + ERA + "\\s*)?\\d{4}\\s*年\\s*)?\\d{1,2}\\s*月\\s*\\d{1,2}\\s*[日号](?:\\s*\\d{4}(?!\\d))?)";
  const RANGE = new RegExp("(?<![\\d年])" + ONE_DAY + "\\s*(?:[–—~～-]|至|到)\\s*" + ONE_DAY + "(?!\\.?\\s*(?:,\\s*)?(?:" + ERA + "\\s*)?\\d)", "gi");
  /* A range with no year is the sign's (or a period's) fixed dates when a sign / period label sits right beside it
     ("ช่วงโดยประมาณ 15 ก.ค. – 15 ส.ค.", "Leo (Jul 23 – Aug 22)", "7月23日 – 8月22日 · 火象") or when neither end is the
     person's birth day-month; one that starts or ends on the birth day-month with no such label is the person's own date. */
  const SIGN_TH = "ช่วง|โดยประมาณ|ราศี|ธาตุ|เมษ|พฤษภ|เมถุน|กรกฎ|สิงห์|กันย์|ตุลย์|พิจิก|ธนู|มังกร|กุมภ์|มีน";
  const SIGN_EN = "approx\\.?|approximately|dates?|signs?|period|Fire|Earth|Air|Water|Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|" +
    "Sagittarius|Capricorn|Aquarius|Pisces";
  const SIGN_ZH = "大约|大概|日期|期间|星座|[火土风水]象|座";
  const LABEL_BEFORE = new RegExp("(?:(?:" + SIGN_TH + "|" + SIGN_ZH + ")|\\b(?:" + SIGN_EN + "))[\\s:：(（·.]*$", "i");
  const LABEL_AFTER = new RegExp("^\\s*[)）]?\\s*·\\s*(?:(?:" + SIGN_TH + "|" + SIGN_ZH + ")|(?:" + SIGN_EN + ")\\b)", "i");
  const BIRTH_WORD = /เกิด|born|birth|出生|生日/i;
  const BIRTH_SIGN = /ราศี\s*เกิด|birth\s*sign|出生\s*星座|本命\s*星座/gi;
  const TH_FULL = TH_MONTHS.split("|").slice(0, 12), TH_ABBR = TH_MONTHS.split("|").slice(12).map(s => s.replace(/\\/g, ""));
  const ZH_NUM = "一二三四五六七八九";
  const EN3 = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  /** day and month (1-12) of a date text, or null: "15 สิงหาคม", "15 ส.ค.", "Aug 15", "15th August", "8月15日", "15日 8月", "15/8/2533" */
  function dayMonth(s) {
    s = String(s || "");
    const ok = (d, mo) => (d >= 1 && d <= 31 && mo >= 1 && mo <= 12 ? { d, m: mo } : null);
    // ISO "1990-08-15" (reviewer re-review N5)
    let m = /(?<!\d)\d{4}\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})(?!\d)/.exec(s);
    if (m && ok(+m[2], +m[1])) return ok(+m[2], +m[1]);
    // "15/8/2533", "15-8"; with a dot only when a year follows ("10.30" is a time, not a day-month)
    m = /(?<![\d.:])(\d{1,2})\s*(?:([/-])\s*(\d{1,2})(?:\s*[/.-]\s*\d{2,4})?|(\.)\s*(\d{1,2})\s*[/.-]\s*\d{2,4})(?![\d.:])/.exec(s);
    if (m && !/[年月日]/.test(s)) { const r = ok(+m[1], +(m[3] || m[5])); if (r) return r; }
    let mon = 0;
    if ((m = /(\d{1,2})\s*月/.exec(s))) mon = +m[1];
    // the month word as the pages' selects write it (relock14, Fable B3 / B4): EN "Month 5" (bazi / lifegraph / lek7 / taksa), ZH
    // "五月" / "十二月" (report)
    if (!mon && (m = /\bMonth\s*(\d{1,2})(?!\d)/i.exec(s))) mon = +m[1];
    if (!mon && (m = /(十[一二]?|[一二三四五六七八九])\s*月/.exec(s))) mon = m[1][0] === "十" ? 10 + (m[1].length > 1 ? ZH_NUM.indexOf(m[1][1]) + 1 : 0) : ZH_NUM.indexOf(m[1]) + 1;
    if (!mon) { const i = TH_FULL.findIndex(x => s.includes(x)); if (i >= 0) mon = i + 1; }
    if (!mon) { const i = TH_ABBR.findIndex(x => s.includes(x)); if (i >= 0) mon = i + 1; }
    if (!mon) { const w = /\b([A-Za-z]{3})[A-Za-z]*/g; let x; while ((x = w.exec(s))) { const i = EN3.indexOf(x[1].toLowerCase()); if (i >= 0) { mon = i + 1; break; } } }
    if (!mon) return null;
    const day = /(\d{1,2})\s*[日号]/.exec(s) || /(?<![\d年.:])(\d{1,2})(?![\d月.:])/.exec(s);
    return day ? { d: +day[1], m: mon } : null;
  }
  /* ---------- the person's and the partner's day-month in any form (Fable review of 75677701, H1) ----------
     A single date with an abbreviated month or no year ("Partner born 5 Sep", "Sep 5", "คู่ของคุณเกิด 5 ก.ย.", "9 月 5 号"), a range
     with one month for both days ("5 - 9 ก.ย.", "Sep 5–9", "9月20日至25日"), a range with "to" / "ถึง" ("5 Sep to 9 Sep") or a numeric
     "5/9 – 9/9" printed: only "d month – d month" and dates holding the full month word or the year were found, and a 1-digit day
     never. Each form is found whole here, with every day-month it holds; one that holds the person's or the partner's day-month goes
     whole (no "คู่ของคุณ: - 25 ก.ย." / "Partner Sep" / "伴侣 日至25日"). A range holding only the person's own day-month with a sign /
     period label beside it stays (the sign's dates, as in the RANGE rule). */
  const monthNo = s => {
    s = String(s || "").replace(/\s+/g, "");
    let i = TH_FULL.indexOf(s); if (i >= 0) return i + 1;
    i = TH_ABBR.indexOf(s); if (i >= 0) return i + 1;
    i = EN3.indexOf(s.slice(0, 3).toLowerCase()); return i >= 0 ? i + 1 : 0;
  };
  const DSEP = "\\s*(?:[–—~～-]|至|到|ถึง|\\bto\\b|\\buntil\\b|\\bthrough\\b)\\s*";
  const DN = "(\\d{1,2})(?:st|nd|rd|th)?(?![\\d])";
  const EMW = "((?:" + EN_MONTHS + ")(?![A-Za-z]))", THM = "(" + TH_MONTHS + ")";
  // each: a regex and the day-months its match holds ([day, month-text-or-number] pairs; a missing month is the other end's)
  /** @type {[RegExp, (x: any) => any[][]][]} */
  const DAY_MONTH = [
    // TH "5 ก.ย.", "วันที่ 5 กันยายน 2535", "5 - 9 ก.ย.", "5 ก.ย. ถึง 9 ก.ย."
    [new RegExp("(?<![\\d.:/])(?:วันที่\\s*|ที่\\s*)?(\\d{1,2})(?:" + DSEP + "(\\d{1,2}))?\\s*(?:เดือน\\s*)?" + THM + YR + "?(?:" + DSEP + "(\\d{1,2})\\s*(?:เดือน\\s*)?" + THM + YR + "?)?", "g"),
      x => [[x[1], x[3]], [x[2], x[3]], [x[4], x[5] || x[3]]]],
    // ZH "9 月 5 号", "1992年9月5日", "9月20日至25日", "9月5日至9月9日"
    [new RegExp("(?<!\\d)(?:(?:" + ERA + "\\s*)?\\d{4}\\s*年\\s*)?(\\d{1,2})\\s*月\\s*(\\d{1,2})\\s*([日号])?(?:" + DSEP + "(?:(\\d{1,2})\\s*月\\s*)?(\\d{1,2})\\s*[日号])?", "g"),
      x => (x[3] || x[5] ? [[x[2], +x[1]], [x[5], +(x[4] || x[1])]] : [])],
    // EN "5 Sep", "5th of September 1992", "5–9 Sep", "5 Sep to 9 Sep"
    [new RegExp("(?<![\\d.:/])(?:\\bthe\\s+)?" + DN + "(?:" + DSEP + DN + ")?\\s+(?:of\\s+)?" + EMW + YR + "?(?:" + DSEP + DN + "\\s+(?:of\\s+)?" + EMW + YR + "?)?", "gi"),
      x => [[x[1], x[3]], [x[2], x[3]], [x[4], x[5] || x[3]]]],
    // EN "Sep 5", "Sep 5–9", "Sep 5 – Sep 9", "Sep 5, 1992"
    [new RegExp("\\b" + EMW + "\\s+" + DN + "(?![A-Za-z])(?:" + DSEP + "(?:" + EMW + "\\s+)?" + DN + "(?![A-Za-z]))?" + YR + "?", "gi"),
      x => [[x[2], x[1]], [x[4], x[3] || x[1]]]],
    // numeric "5/9", "5/9 – 9/9" (a year after it is a full date: the date rules take it)
    [/(?<![\d/.:])(\d{1,2})\s*\/\s*(\d{1,2})(?![\d/])(?:\s*(?:[–—~～-]|至|到|ถึง|\bto\b)\s*(\d{1,2})\s*\/\s*(\d{1,2})(?![\d/]))?/g,
      x => [[x[1], +x[2]], [x[3], +x[4]]]],
  ];
  /** t with every day-month form that holds `mine` (the person's) or one of `theirs` (the partner's) taken out whole; hit() on each */
  function cutDayMonths(t, mine, theirs, keep, hit) {
    const eq = (a, b) => !!(a && b && a.d === b.d && a.m === b.m);
    for (const [re, pairsOf] of DAY_MONTH) {
      t = t.replace(re, (...a) => {
        const m = a[0], all = a[a.length - 1], at = a[a.length - 2];
        const ends = pairsOf(a).filter(p => p[0] && p[1]).map(p => ({ d: +p[0], m: typeof p[1] === "number" ? p[1] : monthNo(p[1]) }));
        if (theirs.some(q => ends.some(e => eq(e, q)))) { hit(); return " "; }
        if (!ends.some(e => eq(e, mine))) return m;
        if (ends.length > 1) {
          const before0 = all.slice(Math.max(0, at - 40), at), after = all.slice(at + m.length, at + m.length + 40);
          const bornHere = BIRTH_WORD.test(before0.replace(BIRTH_SIGN, " ").split(/[·•()（）。，,;；|\n]/).pop());
          if (!bornHere && (LABEL_BEFORE.test(before0) || LABEL_AFTER.test(after))) return keep(m);
        }
        hit(); return " ";
      });
    }
    return t;
  }
  /* ---------- a month word is a date only as a date (Fable review of 75677701, H2) ----------
     With the birth or partner month "May" every "may" was taken out ("You may find luck" -> "You find luck": a hedged reading read as
     certain). "may", "march", "mar" and "august" are also ordinary words: alone (no day or year beside it) such a word is the month
     only after "in / of / during / since / until / from / born …", or capitalised and, for "May", not a sentence's first word
     ("May you find peace" is the verb). */
  const AMBIG_MONTH = /^(?:may|march|mar\.?|august)$/i;
  function monthMeant(m, at, all) {
    const w = m.trim();
    if (/\d/.test(w) || !AMBIG_MONTH.test(w)) return true;
    const before = all.slice(Math.max(0, at - 30), at);
    if (/\b(?:in|of|during|since|until|till|from|born|early|late|mid|month)\s*[-:]?\s*$/i.test(before)) return true;
    if (!/^[A-Z]/.test(w)) return false;
    if (/^may$/i.test(w)) return !/(?:^|[.!?。！？:;"“(\n])\s*$/.test(before);
    return true;
  }
  const WEEKDAY = /วัน(?:อาทิตย์|จันทร์|อังคาร|พุธ|พฤหัส|ศุกร์|เสาร์)|(?:sun|mon|tues|wednes|thurs|fri|satur)day|周[一二三四五六日天]|星期[一二三四五六日天]/i;
  const EN_MONTH_WORD = new RegExp("^(?:" + EN_MONTHS + ")$", "i");
  /** every form a birth value can take in a date (a BE year also as CE and back) */
  function birthForms(values) {
    const out = new Set();
    for (const v0 of values || []) {
      const v = String(v0 || "").trim(); if (v.length < 2) continue;
      out.add(v.toLowerCase());
      if (/^\d{4}$/.test(v)) { const y = +v; for (const z of [y + 543, y - 543]) if (z > 1800 && z < 2800) out.add(String(z)); }
    }
    return [...out];
  }
  /**
   * Text for paper with "include" off: every date phrase that holds a birth value is taken out whole, then the share card's
   * scrub takes out the rest of what the person entered; a leftover era word or day number with no date is tidied away.
   * include on: the text as it is (the full date). Pure; fromDom uses it for every printed text.
   * @param {string} text @param {{birth?: string, names?: string[], ages?: string[], typed?: string[], partner?: string[]}|null} personal
   * @param {{include?: boolean, scrub?: Function}} [o]
   */
  function scrubText(text, personal, o) {
    o = o || {};
    let t = String(text || "");
    if (o.include || !t) return t;
    const per = personal || {};
    const parts = String(per.birth || "").split(/\s+/).filter(Boolean);
    // the partner's date as a pair ("20 กันยายน 2535", fortune-share.js personalOf; Fable G1): its words and year are dates like the
    // birth date's, and a range with the partner's day-month at an end, or the partner's year, goes whole (privacy wins)
    const partners = [].concat(per.partner || []).map(v => String(v || "").trim()).filter(Boolean);
    const pParts = [].concat(...partners.map(v => v.split(/\s+/))).filter(x => x.length >= 3 || /^\d{4}$/.test(x));
    // an English month word typed (a partner's month select) is a date word like the birth month: it goes only as a date (H2)
    const typedMonths = (per.typed || []).map(v => String(v || "").trim()).filter(v => EN_MONTH_WORD.test(v));
    const forms = birthForms(parts.filter(x => x.length >= 3 || /^\d{4}$/.test(x)).concat(pParts, typedMonths));
    const SP = share(), scrub = o.scrub || (SP && SP.scrub);
    // what the person typed and their names go first, whole, even when they hold a range ("\u0E1C\u0E21\u0E40\u0E01\u0E34\u0E14 15 \u0E2A.\u0E04. - 20 \u0E2A.\u0E04. \u0E08\u0E30\u0E14\u0E35\u0E44\u0E2B\u0E21");
    // a bare number ("15", "8") or a value that is only a piece of a range in the text is a date piece and waits for the date and
    // range rules below (taken first it would leave "8月 日")
    // An own value waits only when it is a PIECE of a date in the text (re-review N1 / Fable F1): some occurrence of it is equal
    // to, inside, or partly overlapped by a birth-date phrase or a range ("สิงหาคม" in "คุณเกิด 15 สิงหาคม 2533", a name "April" /
    // "สิงหา", a typed "15 ส.ค." inside "15 ส.ค. – 20 ส.ค."). Taken first it broke the date and left its day. Every other own value
    // goes first, whole, also when a birth-date word sits inside it ("is August good for my secret surgery?", "… may fire me",
    // name "August Smith"): the date rules are case-insensitive and would cut the word and leave the rest of the typed text.
    const own = [].concat(per.typed || [], per.names || [], per.ages || []).map(v => String(v || "").trim()).filter(v => v && !/^\d+$/.test(v));
    const notMonth = v => !EN_MONTH_WORD.test(String(v || "").trim());
    const bd = dayMonth(per.birth), pdm = partners.map(dayMonth).filter(Boolean);
    if (scrub && own.length) {
      /** @type {number[][]} */ const spans = [];
      for (const re of DATE_PHRASES.concat([RANGE])) {
        re.lastIndex = 0; let x;
        while ((x = re.exec(t))) {
          if (!x[0]) { re.lastIndex++; continue; }
          if (re === RANGE || (forms.some(f => x[0].toLowerCase().includes(f)) && monthMeant(x[0], x.index, t))) spans.push([x.index, x.index + x[0].length]);
        }
        re.lastIndex = 0;
      }
      // a day-month form holding the person's or the partner's day-month is a date too ("9月" in "9月5日", H1)
      for (const [re, pairsOf] of DAY_MONTH) {
        re.lastIndex = 0; let x;
        while ((x = re.exec(t))) {
          if (!x[0]) { re.lastIndex++; continue; }
          const ends = pairsOf(x).filter(p => p[0] && p[1]).map(p => ({ d: +p[0], m: typeof p[1] === "number" ? p[1] : monthNo(p[1]) }));
          if ([bd].concat(pdm).some(q => q && ends.some(e => e.d === q.d && e.m === q.m))) spans.push([x.index, x.index + x[0].length]);
        }
        re.lastIndex = 0;
      }
      const low = t.toLowerCase();
      const piece = v => { // an occurrence of v that a date span equals, contains or partly overlaps
        const w = v.toLowerCase();
        for (let i = low.indexOf(w); i >= 0; i = low.indexOf(w, i + 1)) {
          const a = i, b = i + w.length;
          if (spans.some(([c, d]) => c < b && d > a && !(c >= a && d <= b && d - c < b - a))) return true;
        }
        return false;
      };
      const first = own.filter(notMonth).filter(v => { RANGE.lastIndex = 0; const r = RANGE.test(v); RANGE.lastIndex = 0; return r || !piece(v); });
      if (first.length) t = scrub(t, first, false);
    }
    // own values that mark a range as the person's (F2 / F3), without over-cutting (Fable K1-K4): a value shorter than 2
    // characters, or a bare date piece (a month word / abbreviation, "7日" / "8月") is found inside ranges of anyone ("1月" in
    // "11月", a partner born in "May" in "Apr 20 – May 20"), and a typed year within one of this year (CE or BE) is the
    // period label's own year; neither marks a range as typed. Multi-token values ("15 ส.ค.") and other years still do.
    const DATE_PIECE = new RegExp("^(?:\\d{1,2}\\s*[日号月]|(?:" + TH_MONTHS + "|" + EN_MONTHS + "|May))$", "i");
    const yNow = new Date().getFullYear(), nearYear = y => [yNow - 1, yNow, yNow + 1, yNow + 542, yNow + 543, yNow + 544].includes(+y);
    const ownLow = own.filter(v => v.length >= 2 && !DATE_PIECE.test(v)).map(v => v.toLowerCase());
    const typedYears = (per.typed || []).map(v => String(v || "").trim()).filter(v => /^\d{4}$/.test(v) && !nearYear(v));
    const isBirth = e => { const x = dayMonth(e); return !!(bd && x && x.d === bd.d && x.m === bd.m); };
    const isPartner = e => { const x = dayMonth(e); return !!(x && pdm.some(q => q.d === x.d && q.m === x.m)); };
    let cut = false;
    // fixed ranges are set aside under a mark with no digit or letter in it (nothing below can match it), and put back at the end;
    // a range with a year, or one that starts or ends on the birth day-month with no sign / period label beside it, holds the
    // person's own date and goes whole (never "15 Jul \u2013" or "\u0E04\u0E39\u0E48\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13: \u2013 20 \u0E01\u0E31\u0E19\u0E22\u0E32\u0E22\u0E19" on paper)
    const kept = [];
    const years = forms.filter(f => /^\d{4}$/.test(f));
    const keep = m => { kept.push(m); return "\uE000" + String.fromCharCode(0xE100 + kept.length - 1) + "\uE001"; };
    t = t.replace(RANGE, (m, at, all) => {
      // the ends split on any dash, "-" with or without spaces ("Jul 15-Aug 15", "15 Jul -15 Aug"; N3): inside a range match a
      // hyphen can only be the separator
      const ends = m.split(/\s*(?:[\u2013\u2014~\uFF5E-]|\u81F3|\u5230)\s*/).filter(Boolean);
      // a range with a year: the person's own date only when it holds the birth year, BE or CE (N2: the period label
      // "ช่วงนี้: 7 พ.ย. – 7 ธ.ค. 2569" is today's period and stays whole, even when an end is the birth day-month)
      // a range that holds something the person typed (a partner's date "20 September 1992 – 25 September 1992", a typed
      // "15 ส.ค.") is theirs and goes whole (F2 / F3)
      const ml = m.toLowerCase();
      if (ends.some(isPartner)) { cut = true; return " "; }
      if (ownLow.some(v => ml.includes(v)) || typedYears.some(y => new RegExp("(?<!\\d)" + y + "(?!\\d)").test(m))) { cut = true; return " "; }
      const birthEnd = ends.some(isBirth);
      const before0 = all.slice(Math.max(0, at - 40), at);
      // a birth word in the range's own clause ("Born 15 August – 3 December 2026"); a sign label holding the word is not one
      const bornHere = BIRTH_WORD.test(before0.replace(BIRTH_SIGN, " ").split(/[·•()（）。，,;；|\n]/).pop());
      if (/\d{4}/.test(m)) {
        if (years.some(y => new RegExp("(?<!\\d)" + y + "(?!\\d)").test(m))) { cut = true; return " "; }
        // F2: with the birth day-month at an end and a birth word in its clause it is the person's own date, whatever the year
        if (birthEnd && bornHere) { cut = true; return " "; }
        return keep(m);
      }
      // a birth word right before the range, in its clause ("เกิดช่วง", "born in the period", "出生日期") cancels the label keep (N4); a sign label
      // that holds the word ("ราศีเกิด", "Birth sign", "出生星座") is not a birth word
      const after = all.slice(at + m.length, at + m.length + 40);
      // (only in the same clause: "周三出生 (…) 水象 · 大约日期 7月15日 – 8月15日" keeps its sign range, G1)
      const labelled = !bornHere && (LABEL_BEFORE.test(before0) || LABEL_AFTER.test(after));
      if (labelled || !birthEnd) return keep(m);
      cut = true; return " ";
    });
    // H1: the person's and the partner's day-month in any other form (single, one month for both days, "to" / "ถึง", d/m)
    if (bd || pdm.length) t = cutDayMonths(t, bd, pdm, keep, () => { cut = true; });
    const back = s => (kept.length ? s.replace(/\uE000([\uE100-\uE1FF])\uE001/g, (_, c) => kept[c.charCodeAt(0) - 0xE100] || "") : s);
    if (forms.length) {
      for (const re of DATE_PHRASES) {
        // a bare month word that is not meant as a month ("you may find") stays (H2); one that goes leaves a mark so its
        // preposition goes with it ("born in May," -> "born,")
        t = t.replace(re, (m, at, all) => (!forms.some(f => m.toLowerCase().includes(f)) ? m : !monthMeant(m, at, all) ? m
          : ((cut = true), /\d/.test(m) ? " " : "\uE002")));
      }
    }
    // month words go only as dates (above), never as a plain word anywhere (H2)
    const values = [].concat(per.typed || [], per.names || [], per.ages || [], parts.filter(x => x.length >= 3)).filter(v => notMonth(v) || (per.names || []).includes(v));
    if (scrub) t = scrub(t, values, false);
    if (cut || back(t) !== String(text)) {
      // a date shell left behind ("ที่ 15 พ.ศ.", "15 พ.ศ.", "年8月", "Born on Wednesday · 15"): never a broken date on paper
      t = t.replace(/(?:\b(?:in|of|during|since|until|till|from)\s+)?\uE002/gi, " ")
        // the partner's weekday left alone in the page line's brackets ("(วันเสาร์ · 5 ก.ย. 2535)" -> "(วันเสาร์ ·)"): it goes too
        .replace(/[(（]\s*((?:[^()（）·]|[(（][^()（）]*[)）]){1,40}?)\s*·\s*[)）]/g, (w, inner) => (WEEKDAY.test(inner) ? " " : w.replace(/\s*·\s*(?=[)）]$)/, "")))
        .replace(new RegExp("(?:ที่\\s*)?(?:\\d{1,2}\\s*)?" + ERA + "(?!\\s*\\d)", "g"), " ")
        .replace(/(?:^|(?<=[\s·(（]))(?:ที่\s*)?\d{1,2}(?=\s*(?:$|[·(（,，]|เวลา|\(ไม่))/g, " ")
        .replace(/(?<!\d)年\s*\d{1,2}\s*月(?:\s*\d{1,2}\s*[日号])?|(?<!\d)月\s*\d{1,2}\s*[日号]/g, " ")
        .replace(/\s*·\s*(?=$|[·(（])/g, " ").replace(/^\s*·\s*/, "")
        .replace(/\(\s*\)|（\s*）/g, "").replace(/\s{2,}/g, " ").replace(/\s+([,，、.。:：)）])/g, "$1").trim();
    }
    return back(t);
  }
  /* ---------- "include" OFF: print, do not clean (owner inbox entry 63 item 2, 2026-12-04) ----------
     The paper no longer tries to clean free text. With "include personal details" off:
     (a) the reading prints only what the system built without the person's data: a sentence (Thai: the whole text, it has no
         sentence mark) that holds the person's or the partner's date (day-month in any form, birth / partner year BE or CE, birth
         time, an age, or a birth word with the birth month) is not printed at all; nothing is cut out of it;
     (b) a text that holds anything the person typed (question, names, partner names, notes, a phone number) is not printed; the
         neutral line NEUTRAL is printed in its place;
     (c) no month-word filter runs over generated sentences ("You may find luck" stays with a May birth month).
     scrubText() stays for the share card's rules and as the ON path's second layer; it is no longer the OFF path. Pure. */
  const NEUTRAL = {
    th: "(ข้อมูลที่คุณกรอกไม่ถูกพิมพ์เพื่อความเป็นส่วนตัว)",
    en: "(What you entered is not printed, for your privacy.)",
    zh: "（为保护隐私，你输入的内容不会打印。）",
  };
  const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const EN_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  /** a typed value that is only a date piece (day / month select, a year, a time): the date rules below handle it */
  const datePiece = v => /^\d{1,2}$/.test(v) || /^\d{4}$/.test(v) || /^\d{1,2}\s*[:.]\s*\d{2}(?:\s*(?:น\.|am|pm))?$/i.test(v) ||
    /^\d{1,2}\s*[日号月]$/.test(v) || EN_MONTH_WORD.test(v) || new RegExp("^(?:" + TH_MONTHS + ")$").test(v);
  const ZW = /[\u200B-\u200D\u2060\uFEFF\u00AD]/g;
  /** text for matching: NFKC, zero-width removed, whitespace collapsed, lower case */
  // and SARA AM as one letter (NFKC splits ำ into ํ + า on both sides; folded back so paper and card match alike): the same as
  // fortune-share.js normName (relock17)
  const normT = s => String(s == null ? "" : s).normalize("NFKC").replace(ZW, "").replace(/\u0E4D\u0E32/g, "\u0E33").replace(/\s+/g, " ").trim().toLowerCase();
  /** Chinese-numeral month / day before 月 / 日 / 号 as digits ("八月十五日" -> "8月15日"), for the date rules */
  const ZD = { 〇: 0, 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  const zhNumDate = s => s.replace(/([〇零一二两三四五六七八九十]{1,3})(?=\s*[月日号])/g, w => {
    const i = w.indexOf("十"); if (i < 0) return w.length === 1 ? String(ZD[w]) : w;
    const n = (i === 0 ? 1 : ZD[w[i - 1]]) * 10 + (i === w.length - 1 ? 0 : ZD[w[i + 1]]);
    return isNaN(n) ? w : String(n);
  });
  /** a text that states the lagna / ascendant's sign (owner inbox entry 73: lagna is not printed with OFF); a heading or the
   * "enter your birth time" note names no sign and stays */
  const SIGNS = "เมษ|พฤษภ|เมถุน|มิถุน|กรกฎ|สิงห์|กันย์|ตุลย์|พิจิก|ธนู|มังกร|กุมภ์|มีน|Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces|白羊|金牛|双子|巨蟹|狮子|处女|天秤|天蝎|射手|摩羯|水瓶|双鱼";
  /* relock10 (Fable review of eab2c92d, G3): the BaZi day and hour pillars of the person (and the partner) are worked out here from
     the birth date and time (day pillar by the Julian day number, 2000-01-01 = 戊午; hour stem by 五鼠遁), with the next / previous
     day and the next hour branch when the time is near a boundary (true solar time, the late 子 hour); a text holding one of them
     is not printed with OFF. Three or more pillars in a row ("庚午 辛巳 庚辰 庚辰") are the chart itself and never print with OFF.
     Today's / this month's pillar and the month / year pillar are other values and stay (unless they happen to equal one). */
  const STEMS = "甲乙丙丁戊己庚辛壬癸", BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
  const PILLAR_RUN = new RegExp("(?:[" + STEMS + "][" + BRANCHES + "]\\s*){3,}");
  const jdn = (y, m, d) => { const a = Math.floor((14 - m) / 12), y2 = y + 4800 - a, m2 = m + 12 * a - 3; return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045; };
  const gz = i => STEMS[((i % 10) + 10) % 10] + BRANCHES[((i % 12) + 12) % 12];
  /** the day / hour pillars a birth text ("15 พฤษภาคม 2533 07:30") can give, or [] */
  function ownPillars(birth) {
    const s = String(birth || ""), dm = dayMonth(s), ym = /(?<!\d)(\d{4})(?!\d)/.exec(s);
    if (!dm || !ym) return [];
    const y = +ym[1] > 2300 ? +ym[1] - 543 : +ym[1], tm = /(?<![\d/])(\d{1,2})\s*[:.]\s*(\d{2})(?!\d)/.exec(s);
    const mins = tm ? +tm[1] * 60 + +tm[2] : -1, out = new Set(), offs = [0];
    if (mins >= 22 * 60) offs.push(1);
    if (mins >= 0 && mins < 60) offs.push(-1);
    for (const o of offs) {
      const i = (((jdn(y, dm.m, dm.d) + o - 2451545 + 54) % 60) + 60) % 60;
      out.add(gz(i));
      if (mins < 0) continue;
      const r = (mins + 60) % 120, hb = Math.floor(((mins + 60) % 1440) / 120);
      for (const b of [hb].concat(r < 50 ? [hb - 1] : [], r > 70 ? [hb + 1] : [])) { const bb = ((b % 12) + 12) % 12; out.add(STEMS[((i % 10) % 5 * 2 + bb) % 10] + BRANCHES[bb]); }
    }
    return [...out];
  }
  // an exact age (owner inbox entry 73: exact ages are not printed with OFF; the life-graph age list counts as exact ages, owner call
  // still open): "อายุ 43", "ตอน 43 ปี", "43岁", "3.1 岁", "age 43"; only on a page that holds a birth date (palm / face ages stay)
  const AGE_ANY = /อายุ\s*\d|(?:ตอน|เมื่อ|ราว|ที่|ถึง)\s*\d{1,3}(?:[.,]\d+)?\s*ปี|\d{1,3}(?:[.,]\d+)?\s*(?:岁|歲)|\b(?:ages?|aged)\s+\d/i;
  const LAGNA_VAL = new RegExp("(?:ลัคนา|\\bascendant\\b|\\brising\\s+sign\\b|上升(?:星座)?)[^。.!?\\n()（）]{0,16}?(?:" + SIGNS + ")", "i");
  /** what OFF looks for, from fortune-share.js personal(): { free: tests, dateIn(s) } */
  function offFacts(personal) {
    const per = personal || {};
    // free values: what personal() lists as typed in text fields and names (per.free, any length); without it (older callers) the
    // typed values that are not date pieces. Matched on normalised text (Fable review of aaa96d61): NFKC, zero-width characters
    // removed, whitespace collapsed, case-insensitive; a number as its digits with any separator; Thai / Chinese / mixed values also
    // with all spaces removed (the page may reformat "1กข2345" as "1กข 2345"), and a long value by its first 12 characters (a page
    // may clip it); a 1-character value only as a word
    const own = Array.isArray(per.free) ? [].concat(per.free, per.names || []) :
      [].concat(per.typed || [], per.names || []).map(v => String(v || "").trim()).filter(v => v.length >= 2 && (!datePiece(v) || (per.names || []).includes(v)));
    const free = [];
    // the pages strip < > { } from a name before writing it into the reading (palm.js, faceread.js, fortune-ai.js; Fable G2): that
    // form is matched too
    const forms0 = [];
    for (const v0 of own) { forms0.push(v0); const x = String(v0 || "").replace(/[<>{}]/g, "").trim(); if (x && x !== String(v0 || "").trim()) forms0.push(x); }
    for (const v0 of forms0) {
      const v = normT(v0), sq = v.replace(/\s+/g, ""); if (!sq) continue;
      if (/^[\d\s.\-/()+]+$/.test(v)) { const d = v.replace(/\D+/g, ""); if (d) { const re = new RegExp("(?<!\\d)" + d.split("").join("[\\s.\\-/]?") + "(?!\\d)"); free.push((nt) => re.test(nt)); } continue; }
      // a 1-character value: as a word, or written after คุณ / น้อง / พี่ ("คุณ明", "คุณฮมี": fortune-ai.js writes the nickname as
      // "คุณ" + name; Fable G1), never before a Thai mark ("คุณค่า" with a name "ค")
      if (sq.length === 1) { const re = new RegExp("(?<![\\p{L}\\p{N}\\p{M}])" + escRe(sq) + "(?![\\p{L}\\p{N}\\p{M}])|(?<=คุณ|น้อง|พี่)" + escRe(sq) + "(?!\\p{M})", "u"); free.push((nt) => re.test(nt)); continue; }
      if (/^[a-z\s'.-]+$/.test(v)) { const re = new RegExp("(?<![a-z0-9])" + escRe(v).replace(/\s+/g, "\\s*") + "(?![a-z0-9])"); free.push((nt) => re.test(nt)); }
      else free.push((nt, st) => st.includes(sq));
      if (sq.length > 12) { const pre = sq.slice(0, 12); free.push((nt, st) => st.includes(pre)); }
    }
    const birthParts = String(per.birth || "").split(/\s+/).filter(Boolean);
    const partners = [].concat(per.partner || []).map(v => String(v || "").trim()).filter(Boolean);
    const bd = dayMonth(per.birth), pdm = partners.map(dayMonth).filter(Boolean);
    const yNow = new Date().getFullYear(), near = y => Math.abs(y - yNow) <= 1 || Math.abs(y - 543 - yNow) <= 1;
    const yrs = new Set();
    const addYear = (v, always) => { if (!/^\d{4}$/.test(v)) return; const y = +v; if (!always && near(y)) return; for (const z of [y, y + 543, y - 543]) if (z > 1800 && z < 2800) yrs.add(String(z)); };
    birthParts.forEach(v => addYear(v, true));
    partners.forEach(p => p.split(/\s+/).forEach(v => addYear(v, true)));
    (per.typed || []).forEach(v => addYear(String(v || "").trim(), false));
    const times = birthParts.concat((per.typed || []).map(String)).filter(v => /^\d{1,2}\s*[:.]\s*\d{2}$/.test(v.trim())).map(v => v.trim());
    const ages = (per.ages || []).map(v => String(v || "").trim()).filter(v => /^\d{1,3}$/.test(v));
    // an age worked out from the birth / partner year (this year minus it, or one less) is the person's data too (gap 7a)
    for (const v of birthParts.concat(...partners.map(p => p.split(/\s+/)))) if (/^\d{4}$/.test(v)) {
      const ce = +v > 2300 ? +v - 543 : +v; for (const a of [yNow - ce, yNow - ce - 1]) if (a >= 0 && a < 130) ages.push(String(a));
    }
    const months = [bd].concat(pdm).filter(Boolean).map(x => x.m);
    const yearRe = yrs.size ? new RegExp("(?<!\\d)(?:" + [...yrs].join("|") + ")(?!\\d)") : null;
    const timeRe = times.length ? new RegExp("(?<![\\d:.])(?:" + times.map(t => { const m = /^(\d{1,2})\s*[:.]\s*(\d{2})$/.exec(t); return "0?" + (+m[1]) + "\\s*[:.]\\s*" + m[2]; }).join("|") + ")(?![\\d])") : null;
    const ageRe = ages.length ? new RegExp("(?:อายุ|วัย|周岁|實歲|实岁|\\bage[ds]?|\\baged)\\s*(?:" + ages.join("|") + ")(?!\\d)|(?<!\\d)(?:" + ages.join("|") + ")\\s*(?:ปี|岁|歲|周岁|years?\\s*old|yrs?\\b)", "i") : null;
    // the day of month of the birth / partner date echoed as a number ("จากวันที่ 15", "day 15", "the 15th", "15日" / "15号"),
    // and a calculation line holding the date's day or month ("เดือน 8 → · วัน 15 →", "month 8 + day 15"); a day followed by a
    // month is a date (the day-month rules above decide), and a day after 月 is part of a month-day date (gap 7a)
    const days = [...new Set([bd].concat(pdm).filter(Boolean).map(x => x.d))];
    const D = days.join("|"), DM = [...new Set([bd].concat(pdm).filter(Boolean).flatMap(x => [x.d, x.m]))].join("|");
    const dayRe = days.length ? new RegExp("(?:วันที่|(?<![ก-๛])ที่|วัน|เกิด)\\s*(?:" + D + ")(?!\\d)(?!\\s*(?:" + TH_MONTHS + "))|\\bday\\s*(?:number\\s*)?(?:(?:is|of)\\s+|[:=]\\s*)?(?:" + D + ")\\b|" +
      "\\b(?:" + D + ")(?:st|nd|rd|th)\\b(?!\\s+(?:of\\s+)?(?:" + EN_MONTHS + "))|(?<![\\d月]\\s*)(?<!\\d)(?:" + D + ")\\s*[日号]", "i") : null;
    const calcRe = DM ? new RegExp("(?<![\\d.:])(?:" + DM + ")(?![\\d.:%°])") : null; // "15°" is an angle, not the day
    const monthRe = months.length ? new RegExp([...new Set(months)].map(m => [TH_FULL[m - 1], escRe(TH_ABBR[m - 1]), "(?<![A-Za-z])" + EN_FULL[m - 1] + "(?![A-Za-z])",
      "(?<![A-Za-z])" + EN_FULL[m - 1].slice(0, 3) + "\\.?(?![A-Za-z])", "(?<!\\d)" + m + "\\s*月"].join("|")).join("|")) : null;
    // owner inbox entry 73 / Fable on 92d6f2c8, forms rated low: a month/day pair ("9/5" for 5 Sep), a 2-digit year ("'92", "92年"),
    // Chinese-numeral dates ("九月五日"), "วัย 36" / "虚岁37" / "周岁36", a time with or without its leading zero, "day number is 15"
    const dms = [bd].concat(pdm).filter(Boolean);
    const mdRe = /(?<![\d/.:])(\d{1,2})\s*\/\s*(\d{1,2})(?![\d/])/g;
    const yy = [...new Set([...yrs].filter(v => +v > 1800 && +v < 2200).map(v => v.slice(2)))];
    const yyRe = yy.length ? new RegExp("[''‘’`]\\s?(?:" + yy.join("|") + ")(?!\\d)|(?<![\\d'‘’])(?:" + yy.join("|") + ")\\s*年") : null;
    const xu = [...new Set(ages.flatMap(a => [+a + 1, +a + 2]).map(String))];
    const xuRe = ages.length ? new RegExp("(?:虚岁|虛歲)\\s*(?:" + xu.concat(ages).join("|") + ")(?!\\d)") : null;
    const pills = [...new Set([per.birth].concat(partners).flatMap(ownPillars))];
    const pillRe = pills.length ? new RegExp(pills.join("|")) : null;
    const ageAny = bd || pdm.length || birthParts.some(v => /^\d{4}$/.test(v)) ? AGE_ANY : null;
    function dateIn(s) {
      let hit = false;
      if (PILLAR_RUN.test(s) || (pillRe && pillRe.test(s)) || (ageAny && ageAny.test(s))) return true;
      s = zhNumDate(String(s));
      // a range with the person's own day-month and a sign / period label beside it is the sign's dates; it stays unless it also
      // holds a birth / partner year
      const r = cutDayMonths(s, bd, pdm, m => (yearRe && yearRe.test(m) ? ((hit = true), " ") : ""), () => { hit = true; });
      if (hit) return true;
      if (yearRe && yearRe.test(r)) return true;
      if (timeRe && timeRe.test(r)) return true;
      if (ageRe && ageRe.test(r)) return true;
      if (dayRe && dayRe.test(r)) return true;
      if (calcRe && /[→=+]/.test(r) && calcRe.test(r)) return true;
      if (yyRe && yyRe.test(r)) return true;
      if (xuRe && xuRe.test(r)) return true;
      if (LAGNA_VAL.test(r)) return true;
      if (/[(（]\s*\d+[.,]\d+\s*°\s*[)）]/.test(r)) return true; // a synastry orb "(2.3°)": an exact value from both births
      if (/[(（]\s*(?:\d|10)(?:[.,]\d+)?\s*°\s*[)）]/.test(r)) return true; // and "(2°)" (compat.js rounds it; an aspect angle is 60° or more)
      mdRe.lastIndex = 0; let q;
      while ((q = mdRe.exec(r))) { const a = +q[1], b = +q[2]; if (dms.some(x => x.m === a && x.d === b)) { mdRe.lastIndex = 0; return true; } }
      if (monthRe && BIRTH_WORD.test(r.replace(BIRTH_SIGN, " ")) && monthRe.test(r)) return true;
      // a full numeric / ISO date holding the birth or partner day-month
      for (const re of DATE_PHRASES.slice(3, 4)) {
        re.lastIndex = 0; let x;
        while ((x = re.exec(r))) { const dm = dayMonth(x[0]); if (dm && [bd].concat(pdm).some(q => q && q.d === dm.d && q.m === dm.m)) { re.lastIndex = 0; return true; } }
        re.lastIndex = 0;
      }
      return false;
    }
    return { free, dateIn, any: !!(bd || pdm.length || yearRe || timeRe || ageRe || dayRe || pillRe) };
  }
  /** the sentences of a text: EN at a real sentence end (not an abbreviation dot), ZH after 。！？; Thai has no sentence mark (one) */
  function sentencesOf(s, lang) {
    if (lang === "th") return [s];
    const out = []; let from = 0;
    const re = lang === "zh" ? /[。！？]+/g : /[.!?]+(?=\s)/g;
    let m;
    while ((m = re.exec(s))) {
      if (lang === "en" && !realEnd(s, m.index + m[0].length - 1, lang)) continue;
      out.push(s.slice(from, m.index + m[0].length)); from = m.index + m[0].length;
    }
    if (from < s.length) out.push(s.slice(from));
    return out.map(x => x.trim()).filter(Boolean);
  }
  /**
   * One printed text. include ON: the text as it is. OFF: NEUTRAL[lang] when it holds anything the person typed; otherwise the
   * text without the sentences that hold the person's or the partner's date ("" when none is left). Nothing is cut out of a
   * sentence. @param {string} text @param {any} personal @param {{include?: boolean, lang?: string, facts?: any}} [o]
   */
  function paperText(text, personal, o) {
    o = o || {};
    const t = String(text == null ? "" : text);
    if (o.include || !t.trim()) return t;
    const lang = langOf(o.lang), F = o.facts || offFacts(personal);
    const nt = normT(t), st = nt.replace(/\s+/g, "");
    if (F.free.some(f => f(nt, st))) return NEUTRAL[lang];
    if ((!F.any && !PILLAR_RUN.test(t)) || !F.dateIn(t)) return t;
    const kept = sentencesOf(t.replace(/\s+/g, " ").trim(), lang).filter(s => !F.dateIn(s));
    const out = kept.join(lang === "zh" ? "" : " ").trim();
    return out && !F.dateIn(out) ? out : "";
  }
  /* ---------- the same heading twice (owner inbox 2026-11-21 entry 27 item 7) ----------
     (1) A heading that repeats the heading just above it continues under that heading (its text is kept; only the repeated
     heading line goes). (2) A tab's name becomes a part heading (horoscope: tab "ภาพรวม"), and the reading inside that tab
     has its own group with the same title ("ภาพรวม" under "คำทำนายโดยละเอียด"): the paper showed "ภาพรวม" on page 1 and
     again on page 2. A tab name (section marked tab: true) that a group inside the same part repeats is not printed; the
     group's own heading stays, and the tab's text stays under the heading above it. Headings that are not tab names are
     never dropped. Pure. */
  const normH = s => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
  function mergeHeads(sections) {
    const list = (sections || []).map(s0 => Object.assign({}, s0, { blocks: (s0.blocks || []).slice() }));
    for (let i = 0; i < list.length; i++) {
      const s = list[i], h = normH(s.heading);
      if (!s.tab || !h) continue;
      for (let j = i + 1; j < list.length && !(list[j].level === 1 && list[j].tab); j++) {
        if (normH(list[j].heading) === h) { s.heading = ""; break; }
      }
    }
    const out = [];
    let prev = null;
    for (const s of list) {
      const h = normH(s.heading);
      if (!h && !s.blocks.length) continue;
      if (h && prev && h === normH(prev.heading)) { prev.blocks = prev.blocks.concat(s.blocks); continue; }
      if (!h && prev && s.tab) { prev.blocks = prev.blocks.concat(s.blocks); continue; }
      out.push(s); prev = s;
    }
    return out;
  }

  /* ---------- the short receipt (80 mm; owner inbox 2026-11-21 entry 27, "80 mm palm") ----------
     The full reading on an 80 mm roll was 1.7-3 m long. The receipt keeps: the figure (face / palm marks), a short summary,
     three key lines (the first sentence of the next three groups), the plan (what to do) and the belief notice (the footer's
     disclaimer line, plus one line saying the full report prints on A4). Nothing is written for it: every sentence is the
     reading's own, cut at a sentence end. LQPrint.print({ size: "80mm", full: true }) still prints the whole reading. Pure. */
  const RW = {
    th: { summary: "สรุป", key: "จุดสำคัญ 3 ข้อ", plan: "แนวทาง", more: "ฉบับย่อ · ฉบับเต็มพิมพ์ได้บนกระดาษ A4",
      main: "คำทำนายหลัก", note: "หมายเหตุ", moreA4: "ฉบับย่อ · ฉบับเต็มมีครบทุกหัวข้อ เลือกพิมพ์ได้จากหน้าผลลัพธ์" },
    en: { summary: "Summary", key: "3 key points", plan: "What to do", more: "Short version · the full report prints on A4 paper",
      main: "Main reading", note: "Please note", moreA4: "Short version · the full report, with every section, prints from the result page" },
    zh: { summary: "摘要", key: "三个要点", plan: "建议", more: "简版 · 完整报告可用 A4 纸打印",
      main: "主要解读", note: "说明", moreA4: "简版 · 含全部内容的完整报告可在结果页打印" },
  };
  const PLAN_RE = /แผน|แนวทาง|ควรทำ|สิ่งที่ทำได้|คำแนะนำ|เสริมดวง|\bplan\b|what to do|advice|guidance|next step|建议|计划|行动|宜/i;
  const CAUTION_RE = /ระวัง|mindful|careful|留意|注意/i;
  const SUM_RE = /สรุป|summary|in short|摘要|总结|概要|简述/i;
  const LIMIT = { th: { sum: 320, key: 130, plan: 150 }, en: { sum: 360, key: 150, plan: 170 }, zh: { sum: 120, key: 50, plan: 60 } };
  /** the start of a text, cut at a sentence end (or a word end) at most n characters in */
  function lead(s, n, lang) {
    s = String(s || "").replace(/\s+/g, " ").trim();
    if (s.length <= n) return s;
    const head = s.slice(0, n);
    const ends = lang === "zh" ? /[。！？；]/g : lang === "en" ? /[.!?;](?=\s)/g : /\s{1,}(?=\S)/g;
    let at = -1, m; while ((m = ends.exec(head))) at = m.index + (lang === "th" ? 0 : 1);
    if (at > n * 0.4) return head.slice(0, at).trim();
    const sp = head.lastIndexOf(" ");
    return (sp > n * 0.5 ? head.slice(0, sp) : head).replace(/[\s,，、:：;；]+$/, "") + "…";
  }
  const firstText = (blocks, kind) => {
    for (const b of blocks || []) {
      if (b.t === "p" && b.text && !(kind === "plain" && b.caution)) return b.text;
      if (b.t === "list") { const it = (b.items || []).find(x => x && (x.text || x.label)); if (it) return [it.label, it.text].filter(Boolean).join(" "); }
    }
    return "";
  };
  /** @param {any} model @returns {any} the short receipt model (same shape; render() prints it) */
  function receipt(model) {
    model = model || {};
    if (model.crisis) return { crisis: true };
    const lang = langOf(model.lang), w = RW[lang], lim = LIMIT[lang];
    const secs = (model.sections || []).filter(s => s && (s.blocks || []).length);
    const out = [];
    // the figure (face / palm marks), as on the full report
    for (const s of secs) { const f = s.blocks.find(b => b.t === "photofig"); if (f) { out.push({ level: 2, heading: "", blocks: [f] }); break; } }
    const plain = secs.filter(s => !CAUTION_RE.test(s.heading || "") && firstText(s.blocks, "plain"));
    const planSec = secs.find(s => PLAN_RE.test(s.heading || "") && !CAUTION_RE.test(s.heading || ""));
    let rest = plain.filter(s => s !== planSec);
    // the reading's own short summary when it has one ("สรุปสั้น"); the key lines are the groups that follow it
    const named = rest.findIndex(s => SUM_RE.test(s.heading || ""));
    if (named > 0) rest = rest.slice(named);
    const sum = rest[0];
    if (sum) out.push({ level: 2, heading: sum.heading || w.summary, blocks: [{ t: "p", text: lead(firstText(sum.blocks, "plain"), lim.sum, lang) }] });
    const seen = new Set([normH(sum && sum.heading)]);
    const keys = [];
    for (const s of rest.slice(1)) {
      if (keys.length >= 3) break;
      const h = normH(s.heading); if (!h || seen.has(h)) continue;
      seen.add(h);
      keys.push({ label: s.heading, text: lead(firstText(s.blocks, "plain"), lim.key, lang) });
    }
    if (keys.length) out.push({ level: 2, heading: w.key, blocks: [{ t: "list", items: keys }] });
    if (planSec) {
      const blocks = [];
      const l = planSec.blocks.find(b => b.t === "list");
      if (l) blocks.push({ t: "list", ordered: l.ordered, items: (l.items || []).slice(0, 3).map(it => Object.assign({}, it, { text: lead(it.text, lim.plan, lang) })) });
      else { const t = firstText(planSec.blocks, "plain"); if (t) blocks.push({ t: "p", text: lead(t, lim.plan, lang) }); }
      const adv = planSec.blocks.find(b => b.t === "advice"); if (adv) blocks.push(adv);
      if (blocks.length) out.push({ level: 2, heading: planSec.heading || w.plan, blocks });
    }
    out.push({ level: 3, heading: "", blocks: [{ t: "p", text: w.more }] });
    return Object.assign({}, model, { sections: out, short: true });
  }

  /* ---------- the A4 short version ("ฉบับย่อ", owner channel entry 39 item 3; Design A) ----------
     1-2 A4 pages: the figure (face / palm marks, photo OFF by default as everywhere), the summary, the main reading (one whole
     paragraph of up to five groups), the 3-step plan with its colour / icon advice, and a line saying the full version has every
     section; the belief notice (the disclaimer line) is the footer of every page, not printed again (inbox entry 47 item 4). Every
     sentence is the reading's own. Printed by the new control [data-lq-sp="print-short"]; the print button keeps printing the full
     report. Pure.
     Entry 47 items 1-2 (tests/unit/fortune-print-short-sentences.test.js): a paragraph is never cut mid-sentence and never ends in
     a lead-in. unitA4() takes a group's units (paragraphs, list items) in order: a lead-in clause in front ("… ดังนี้ ", "… as
     follows: ", "…如下：") is left out; a unit that is only a lead-in ("… ดังนี้", "…:", "… สำหรับวันเกิดพุธ", "… and") is skipped; a unit
     that fits is taken whole, or may stop at a sentence mark (. ! ? 。！？) within the limit; Thai text has no sentence mark between
     its sentences (a space also parts phrases), so a Thai unit over the limit without one is skipped (the 80 mm receipt keeps its
     own cut, locked). No unit fits: the group is left out. */
  const LIMIT_A4 = { th: { sum: 600, main: 380, plan: 220 }, en: { sum: 700, main: 440, plan: 260 }, zh: { sum: 220, main: 140, plan: 90 } };
  const LEADIN_A4 = {
    th: { end: [/(?:ดังนี้|ต่อไปนี้|ได้แก่|เช่น|ประกอบด้วย|อาทิ)(?:นะ)?(?:ครับ|ค่ะ|คะ|จ้ะ)?[:：]?$/, /[:：]$/, /(?:^|\s)(?:สำหรับ|เกี่ยวกับ|ในเรื่อง)\S*$/, /(?:และ|แต่|หรือ|กับ|ว่า|คือ|โดย|เพราะ|ซึ่ง)$/],
      front: /^.{0,80}?(?:ดังนี้|ต่อไปนี้)[:：]?\s+(?=\S)/ },
    en: { end: [/(?:as follows|the following|below|including|includes?|such as|for example|namely|e\.g|i\.e)[.:,]?$/i, /[:：]$/, /\b(?:and|but|with|or)[.,]?$/i],
      front: /^.{0,120}?(?:as follows|the following)[:.]?\s+(?=\S)/i },
    zh: { end: [/(?:如下|以下|包括|例如|比如说?|详见下文|分别是|分别为)[。：:，,]?$/, /[：:]$/, /(?:和|但|与|而|对于|关于)[。，,]?$/], front: /^.{0,60}?(?:如下|以下)[：:，,]\s*(?=\S)/ },
  };
  // a sentence mark followed by a space. A dot is not one after an abbreviation or in a number (Fable G2): Thai uses the dot for
  // abbreviations ("พ.ศ.", "ก.ค.", "10.30 น."), so in Thai text a dot ends a sentence only after a Latin word (an English sentence
  // quoted in Thai text); in English a dot after a short abbreviation ("No.", "Dr.", "vs.", "a.m.", "Sep."), a single letter,
  // or before a small letter or a digit is not a sentence end
  const SENT_END = { th: /[.!?](?=\s)/g, en: /[.!?](?=\s)/g, zh: /[。！？]/g };
  const EN_ABBR = /(?:^|[\s(])(?:[A-Za-z]|no|nos|dr|mr|mrs|ms|st|vs|mt|rd|ave|ltd|co|inc|etc|approx|jr|sr|prof|fig|figs|vol|ca|cf|incl|dept|est|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun|[a-z]+\.[a-z]+)$/i;
  const realEnd = (s, i, lang) => {
    if (s[i] !== ".") return true;
    if (lang === "th" && !/[A-Za-z]$/.test(s.slice(0, i))) return false;
    if (EN_ABBR.test(s.slice(Math.max(0, i - 12), i))) return false;
    return !/^\s+[a-z0-9]/.test(s.slice(i + 1, i + 4));
  };
  /** one whole printable text from a unit, or "" (see above) */
  function fitA4(s, n, lang) {
    const L = LEADIN_A4[lang];
    s = String(s || "").replace(/\s+/g, " ").trim();
    const f = L.front.exec(s); if (f && s.length - f[0].length >= 8) s = s.slice(f[0].length).trim();
    if (!s || L.end.some(r => r.test(s))) return "";
    if (s.length <= n) return s;
    const head = s.slice(0, n + 1), re = new RegExp(SENT_END[lang].source, "g");
    let at = -1, m; while ((m = re.exec(head))) if (m.index + 1 <= n && realEnd(s, m.index, lang)) at = m.index + 1;
    const cut = at > 0 ? head.slice(0, at).trim() : "";
    return cut && !L.end.some(r => r.test(cut)) ? cut : "";
  }
  /** a folded screen paragraph's parts joined (as fortune-read.js SEP: no space in Chinese), then cleaned once: a date cut across
   *  two parts is still found (Fable G7) */
  function partsWhole(texts, lang, clean) {
    const j = (texts || []).map(x => String(x || "").replace(/\s+/g, " ").trim()).filter(Boolean).join(lang === "zh" ? "" : " ");
    return String((clean || (x => x))(j) || "").replace(/\s+/g, " ").trim();
  }
  /** consecutive parts of one screen paragraph (fromDom's non-enumerable "part" mark) joined back into the paragraph */
  function joinParts(blocks, lang) {
    // a part's advice box (colour / icon, fortune-read.js adviceBox) may sit between two parts: it does not end the paragraph
    const out = [];
    let at = -1; // index in out of the last paragraph part, while only advice boxes follow it
    for (const b of blocks || []) {
      const last = at >= 0 ? out[at] : null;
      if (b && b.t === "p" && b.part != null && last && last.part === b.part && !last.caution && !b.caution) {
        const j = Object.assign({}, last, { text: last.whole != null ? last.whole : String(last.text || "").replace(/\s+$/, "") + (lang === "zh" ? "" : " ") + String(b.text || "").trim() });
        Object.defineProperty(j, "part", { value: b.part, enumerable: false });
        if (last.whole != null) Object.defineProperty(j, "whole", { value: last.whole, enumerable: false });
        out[at] = j;
        continue;
      }
      out.push(b);
      if (b && b.t === "p" && b.part != null) at = out.length - 1; else if (!b || b.t !== "advice") at = -1;
    }
    return out;
  }
  /** the first unit of a group that prints whole (paragraphs and list items in order; cautions left out) */
  /** a unit without a sentence already printed (the summary), only where that sentence starts and ends on the unit's sentence
   *  boundaries: at the unit's start or end, or between sentence marks (EN / ZH). Thai has no marks: only at the start or the
   *  end. Inside a sentence ("前者显示，<summary>。"): "" (the unit is skipped) */
  function dropSentence(u, d, lang) {
    const i = u.indexOf(d), before = u.slice(0, i).trim(), after = u.slice(i + d.length).trim();
    const mark = /[。！？.!?]$/, lead = /^[。！？.!?]/;
    if (lang === "th" ? before && after : !((!before || mark.test(before)) && (!after || lead.test(after)))) return "";
    return (before + (lang === "zh" ? "" : " ") + after.replace(lead, "").trim()).replace(/\s+/g, " ").trim();
  }
  // o.marked (the page's reading paragraphs carry the fold's "part" mark, Fable G3): only those paragraphs are the reading; an
  // unmarked paragraph (a disclaimer, a pointer to a control, a page note) or a list (a table) is not taken. o.drop: a sentence
  // already printed (the summary) is taken out of a unit first; it starts and ends on the reading's sentence boundaries
  function unitA4(blocks, n, lang, o) {
    o = o || {};
    for (const b of joinParts(blocks, lang)) {
      if (o.marked && !(b.t === "p" && b.part != null)) continue;
      const us = b.t === "p" && b.text && !b.caution ? [{ text: b.text }] : b.t === "list" ? (b.items || []).filter(x => x && x.text) : [];
      for (const it of us) {
        let u = it.text;
        if (o.drop && o.drop.length >= 8 && u.includes(o.drop)) { u = dropSentence(u, o.drop, lang); if (!u) continue; }
        const t = fitA4(u, n, lang); if (t) { if (o.info) o.info.label = it.label || ""; return t; }
      }
    }
    return "";
  }
  /** @param {any} model @returns {any} the short A4 model (same shape; render() prints it) */
  function shortA4(model) {
    model = model || {};
    if (model.crisis) return { crisis: true };
    const lang = langOf(model.lang), w = RW[lang], lim = LIMIT_A4[lang];
    const secs = (model.sections || []).filter(s => s && (s.blocks || []).length);
    const out = [];
    for (const s of secs) { const f = s.blocks.find(b => b.t === "photofig"); if (f) { out.push({ level: 2, heading: "", blocks: [f] }); break; } }
    const plain = secs.filter(s => !CAUTION_RE.test(s.heading || "") && firstText(s.blocks, "plain"));
    const planSec = secs.find(s => PLAN_RE.test(s.heading || "") && !CAUTION_RE.test(s.heading || ""));
    let rest = plain.filter(s => s !== planSec);
    const named = rest.findIndex(s => SUM_RE.test(s.heading || ""));
    if (named > 0) rest = rest.slice(named);
    const marked = secs.some(x => x.blocks.some(b => b && b.part != null));
    // the summary keeps its label as on screen and on the full A4 ("เด่นที่สุด …", owner inbox entry 54)
    const sum = rest[0], sumInfo = {}, sumText = sum ? unitA4(sum.blocks, lim.sum, lang, { info: sumInfo }) : "";
    if (sumText) out.push({ level: 2, heading: sum.heading || w.summary, blocks: [sumInfo.label ? { t: "list", items: [{ label: sumInfo.label, text: sumText }] } : { t: "p", text: sumText }] });
    const seen = new Set([normH(sum && sum.heading)]);
    const main = [];
    for (const s of rest.slice(1)) {
      if (main.length >= 5) break;
      const h = normH(s.heading); if (!h || seen.has(h)) continue;
      seen.add(h);
      const t = unitA4(s.blocks, lim.main, lang, { marked, drop: sumText });
      if (t) main.push({ level: 3, heading: s.heading, blocks: [{ t: "p", text: t }] });
    }
    if (main.length) out.push({ level: 2, heading: w.main, blocks: [] }, ...main);
    if (planSec) {
      const blocks = [];
      const l = planSec.blocks.find(b => b.t === "list");
      // a step is a whole unit: kept whole (never cut), or up to a sentence mark within the limit
      if (l) blocks.push({ t: "list", ordered: l.ordered, items: (l.items || []).slice(0, 3).map(it => Object.assign({}, it, { text: fitA4(it.text, lim.plan, lang) || String(it.text || "") })) });
      else { const t = unitA4(planSec.blocks, lim.plan, lang); if (t) blocks.push({ t: "p", text: t }); }
      const adv = planSec.blocks.find(b => b.t === "advice"); if (adv) blocks.push(adv);
      if (blocks.length) out.push({ level: 2, heading: planSec.heading || w.plan, blocks });
    }
    out.push({ level: 2, heading: w.note, blocks: [{ t: "p", text: w.moreA4 }] }); // the belief notice: the footer of every page
    return Object.assign({}, model, { sections: out, short: true });
  }

  const api = { W, RW, PAGE_NO, SIZES, FONT, ICON_PATH, LEGEND, LW, legendOf, render, pageCSS, langOf, scrubText, paperText, offFacts, NEUTRAL, mergeHeads, receipt, shortA4, partsWhole, CSS_FILE: "fortune-print.css" };

  /* ================================ browser ================================ */
  if (typeof document === "undefined" || (NODE && !root.document)) {
    api.print = () => false;
    if (NODE) module.exports = api;
    return;
  }
  const doc = document;
  const allowed = () => { const SP = share(); return SP && SP.allowed ? SP.allowed(doc) : false; };

  /* ---------- reading a result on screen into the model ---------- */
  const SKIP = "button,select,input,textarea,form,nav,script,style,template,noscript,dialog,video,audio,iframe,label,legend," +
    ".lq-toc,[data-lq-toc],[data-lq-sp-bar],[data-lq-sp-opt],[data-lq-sp],.rp-actions,.no-print,[data-lq-no-print],.lq-sp-dlg,.lq-helpbar," +
    ".lq-camhelp,.lq-disc-mini,.lq-helpline,[role=tablist],[role=tab],[role=toolbar],[role=menu],[role=dialog],[role=banner],.sr-only,.visually-hidden," +
    ".toast,.lq-demo-banner,.banner,.fa-consent,.fa-ai-badge,button.lq-more";
  const SHOW_HIDDEN = ".lq-more-body,.lq-notice-more,details";
  const BLOCK_TAGS = /^(P|DIV|SECTION|ARTICLE|ASIDE|HEADER|FOOTER|MAIN|UL|OL|DL|TABLE|H[1-6]|FIGURE|BLOCKQUOTE|DETAILS|CANVAS|IMG|PRE|HR|FIGCAPTION)$/;
  const txt = s => String(s || "").replace(/\s+/g, " ").trim();
  const isSwatchEl = e => {
    if (!e || e.nodeType !== 1 || e.closest("svg") || txt(e.textContent)) return false;
    if (e.classList.contains("lq-sw-chip")) return true;
    const st = e.getAttribute("style") || "", cls = typeof e.className === "string" ? e.className : "";
    return /background|--c\s*:|--sw\s*:/.test(st) || /(^|[\s_-])(sw|swatch|chip|dot)([\s_-]|$)/.test(cls);
  };
  function hiddenEl(e) {
    if (e.hidden && e.getAttribute("role") !== "tabpanel" && !e.matches(SHOW_HIDDEN)) return true;
    let cs; try { cs = getComputedStyle(e); } catch (x) { return false; }
    if (cs.display === "none" && !e.matches(SHOW_HIDDEN) && !e.closest(SHOW_HIDDEN) && e.getAttribute("role") !== "tabpanel") return true;
    return cs.visibility === "hidden" && !e.closest(SHOW_HIDDEN);
  }
  const skipEl = (e, photo) => e.matches(SKIP) || (photo && e.matches(photo)) || (e.getAttribute("aria-hidden") === "true" && !/^(CANVAS|IMG)$/.test(e.tagName) && !isSwatchEl(e)) || hiddenEl(e);
  const isBlock = e => {
    if (BLOCK_TAGS.test(e.tagName)) return true;
    try { const d = getComputedStyle(e).display; return !!d && !/^inline|^contents$|^none$/.test(d); } catch (x) { return false; }
  };
  /** visible text of an inline run, without skipped parts; swatches found inside come back as {hex, name} */
  function inlineOf(e, ctx) {
    let out = ""; const sw = []; const nodes = Array.isArray(e) ? e : [...e.childNodes];
    const walk = n => {
      if (n.nodeType === 3) { out += n.textContent; return; }
      if (n.nodeType !== 1) return;
      if (isSwatchEl(n)) {
        let c = ""; try { c = getComputedStyle(n).backgroundColor; } catch (x) { /* none */ }
        sw.push({ hex: toHex(c), name: "" }); return;
      }
      if (n.tagName === "BR") { out += " "; return; }
      if (n.tagName === "svg" || n.classList.contains("lq-advice") || skipEl(n, ctx.photo) || (ctx.typedEl && ctx.typedEl(n)) || (ctx.derivedEl && ctx.derivedEl(n))) return; // advice boxes: read on their own
      for (const k of n.childNodes) walk(k);
    };
    for (const k of nodes) walk(k);
    const text = ctx.clean(txt(out));
    // one swatch in a short text: that text is its label (the screen's own); otherwise each swatch gets its colour name
    if (sw.length === 1 && text && text.length <= 40) return { text: "", sw: [{ hex: sw[0].hex, name: text }] };
    return { text, sw: sw.map(s => ({ hex: s.hex, name: colourName(s.hex, ctx.lang) || W[ctx.lang].colour })) };
  }
  function toHex(c) {
    const m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/.exec(c || "");
    if (!m || (m[4] != null && +m[4] < 0.2)) return "";
    return "#" + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, "0")).join("");
  }
  const COLOURS = [
    ["#dc2626", "แดง", "red", "红色"], ["#ea580c", "ส้ม", "orange", "橙色"], ["#eab308", "เหลือง", "yellow", "黄色"], ["#d4af37", "ทอง", "gold", "金色"],
    ["#16a34a", "เขียว", "green", "绿色"], ["#38bdf8", "ฟ้า", "light blue", "浅蓝色"], ["#1d4ed8", "น้ำเงิน", "blue", "蓝色"], ["#7c3aed", "ม่วง", "purple", "紫色"],
    ["#ec4899", "ชมพู", "pink", "粉色"], ["#784824", "น้ำตาล", "brown", "棕色"], ["#111111", "ดำ", "black", "黑色"], ["#fafafa", "ขาว", "white", "白色"],
    ["#8c8c8c", "เทา", "grey", "灰色"], ["#f0e6c8", "ครีม", "cream", "米色"], ["#c0c0c0", "เงิน", "silver", "银色"],
  ];
  function colourName(hex, lang) {
    if (!HEX.test(hex || "")) return "";
    const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), c = v(hex), li = { th: 1, en: 2, zh: 3 }[lang];
    let best = null, bd = Infinity;
    for (const k of COLOURS) { const d = v(k[0]).reduce((a, x, i) => a + (x - c[i]) ** 2, 0); if (d < bd) { bd = d; best = k; } }
    return best ? best[li] : "";
  }
  function canvasSrc(c) {
    try { if (c.width > 40 && c.height > 30) return c.toDataURL("image/png"); } catch (e) { /* tainted */ }
    return "";
  }
  const pxToMm = px => Math.round(px * 25.4 / 96);
  /**
   * Read a result on screen into the model. Every group is taken in full (folded parts, closed tabs, <details>), in screen
   * order; headings start sections (a tab panel takes its tab's name as its heading). Never taken: controls, forms, menus,
   * banners, help controls, the in-page menu, the camera photo. With include off (the default) the names, birth data and
   * anything the person typed are taken out of every text (fortune-share.js scrub, the share card's rule).
   * @param {Element|Element[]} rootEl
   * @param {{lang?: string, page?: string, photo?: string, include?: boolean, personal?: any, figure?: Function|null, link?: string}} [o]
   */
  function fromDom(rootEl, o) {
    o = o || {};
    const SP = share(), lang = langOf(o.lang || String(doc.documentElement.lang || "th").slice(0, 2));
    const per = o.personal || { names: [], birth: "", ages: [], typed: [] };
    // include ON: the text as it is (scrubText's ON path, the second layer). OFF (owner inbox entry 63 item 2): print, do not clean:
    // a text holding anything typed prints as the neutral line, a sentence holding the person's / partner's date is not printed
    // (paperText); a heading, label, caption or colour name holding typed text is left out (no neutral line there)
    const facts = o.include ? null : offFacts(per), NEU = NEUTRAL[lang];
    // data-lq-typed="numbers" (the numbers page's reading, written from the typed number): its texts holding a digit (a pair with
    // its positions, a sum) print as the neutral line; texts without a digit and the headings print as they are
    const scope = { num: 0 };
    const clean = o.include ? (s => (s ? scrubText(s, per, { include: true }) : s)) : (s => {
      const x = s ? paperText(s, per, { include: false, lang, facts }) : s;
      return scope.num > 0 && /\d/.test(x || "") ? NEU : x;
    });
    // headings, labels, captions: the numbers-reading digit rule does not apply (a heading "แผนปรับดวง 3 ข้อ" prints)
    const label = s => { const x = o.include ? clean(s) : s ? paperText(s, per, { include: false, lang, facts }) : s; return x === NEU ? "" : x; };
    // OFF: an element the page marks data-lq-typed (it shows what the person typed, or values made from it: a name spelled letter
    // by letter, a number's digits and pairs, the partner block) is left out whole, with the neutral line in its place (Fable
    // review of aaa96d61: the structural rule; paperText is the second layer)
    const typedEl = e => !o.include && e.nodeType === 1 && e.matches('[data-lq-typed]:not([data-lq-typed="numbers"])');
    // a heading read without its data-lq-typed parts with OFF ("คำอ่านตามตำรา · <nickname>", palm v2; relock12)
    // and without its data-lq-derived parts ("ผังแปดอักษร · เกิด 15/5/2533", lifecal-ui.js; relock16)
    const TYPED_PART = '[data-lq-typed]:not([data-lq-typed="numbers"]), [data-lq-derived]';
    const headTxt = e => {
      if (o.include || !e.querySelector(TYPED_PART)) return txt(e.textContent);
      const c = e.cloneNode(true); c.querySelectorAll(TYPED_PART).forEach(x => x.remove()); return txt(c.textContent);
    };
    // OFF (owner inbox entry 73): an element the page marks data-lq-derived holds a chart value worked out from the birth data that,
    // with the others, can rebuild the birth date (an exact degree, the BaZi day / hour pillar, the lagna / ascendant, a date of the
    // birth year); it is left out silently (no neutral line: nothing typed is missing), a DL value with its label, a table cell alone.
    // The weekday of birth, the sign, the animal year and the element are never marked and print.
    const derivedEl = e => !o.include && !!e && e.nodeType === 1 && e.matches("[data-lq-derived]");
    const ctx = { lang, photo: o.photo || "", clean, label, figure: o.figure || null, figDone: false, capEl: null, skip: new Set(), typedEl, derivedEl };
    const line = SP ? txt(SP.lineOf ? SP.lineOf(o.page || SP.page, lang) : SP.LINE[lang]) : "";
    const sections = [];
    let cur = { level: 2, heading: "", blocks: [] }; sections.push(cur);
    const seen = new Set();
    const start = (level, heading) => { cur = { level, heading, blocks: [] }; sections.push(cur); };
    const add = b => {
      if (b.t === "p") {
        if (!b.text && !(b.sw && b.sw.length)) return;
        if (b.text && (b.text === line || (seen.has(b.text) && b.text.length > 12))) return;
        if (b.text) seen.add(b.text);
      }
      cur.blocks.push(b);
    };
    // a screen paragraph cut into parts for the "read more" fold (fortune-read.js plan(): the overview cut and split() may part a
    // Thai sentence at a space) carries data-lq-para; the short A4 version joins the parts again (entry 47 item 2). Kept as a
    // non-enumerable mark: the model's own fields (and every check that compares them) stay as they were
    const SENT_END = /[.!?。！？…:;：；"”’')）]\s*$/;
    const para = (e, extra) => {
      if (ctx.skip.has(e)) return; // a later part of a paragraph printed whole (OFF) or not at all
      const r = inlineOf(e, ctx), b = Object.assign({ t: "p", text: r.text, sw: r.sw }, extra || {}), k = e.getAttribute && e.getAttribute("data-lq-para");
      if (k != null && k !== "") {
        Object.defineProperty(b, "part", { value: k, enumerable: false });
        // the first part carries the whole paragraph, joined from the raw parts and then cleaned once (Fable G7)
        const prevPart = x => { for (let q = x.previousElementSibling; q; q = q.previousElementSibling) { if (q.getAttribute("data-lq-para") != null) return q; if (!q.matches(".lq-advice")) return null; } return null; };
        const pv = prevPart(e);
        if (!pv || pv.getAttribute("data-lq-para") !== k) {
          const raw = [e.textContent], rest = [];
          for (let q = e.nextElementSibling; q; q = q.nextElementSibling) {
            if (q.getAttribute("data-lq-para") === k) { raw.push(q.textContent); rest.push(q); } else if (!q.matches(".lq-advice")) break;
          }
          if (raw.length > 1) Object.defineProperty(b, "whole", { value: partsWhole(raw, lang, ctx.clean), enumerable: false });
          // the "read more" fold may cut a sentence: the gist part ends mid-sentence and its next part opens the folded body
          // (another parent). EN / ZH (sentence marks): that part is joined back here, so no sentence is cut across two paper
          // paragraphs ("a good chance of" | "going smoothly today."; relock14, Fable B5). Thai is cut at a space and stays.
          if (lang !== "th" && raw.length === 1 && !SENT_END.test(raw[0])) {
            const sc = e.closest(".fa-section") || e.parentElement, all = sc ? [...sc.querySelectorAll('[data-lq-para="' + k + '"]')] : [];
            for (let i = all.indexOf(e) + 1; i > 0 && i < all.length && !SENT_END.test(raw[raw.length - 1]); i++) {
              const q = all[i];
              if (ctx.skip.has(q) || q.contains(e) || e.contains(q)) break;
              raw.push(q.textContent); ctx.skip.add(q);
            }
            if (raw.length > 1) { const w = partsWhole(raw, lang, ctx.clean); Object.defineProperty(b, "whole", { value: w, enumerable: false }); b.text = w; }
          }
          // OFF: the paragraph is judged whole (a date or typed text may sit in any part): when it does not print as it is, it prints
          // once as paperText gives it (the neutral line, the sentences left, or nothing) and its other parts are not read
          if (!o.include && raw.length > 1 && b.whole !== partsWhole(raw, lang)) {
            rest.forEach(q => ctx.skip.add(q));
            b.text = b.whole;
          }
        }
      }
      add(b);
    };
    const listOf = e => {
      const items = [];
      for (const li of e.children) {
        if (li.tagName !== "LI" || skipEl(li, ctx.photo) || derivedEl(li)) continue;
        const first = li.firstElementChild;
        let lead = first && /^(B|STRONG)$/.test(first.tagName) && li.firstChild === first ? ctx.label(txt(first.textContent)) : "";
        // OFF, the numbers reading: a label holding a digit ("คู่ 11", "ผลรวม 30") is made from the typed number; it is left out (G4)
        if (scope.num > 0 && /\d/.test(lead)) lead = "";
        const r = inlineOf(li, ctx);
        let text = r.text; if (lead && text.startsWith(lead)) text = text.slice(lead.length).trim();
        const adv = li.querySelector(".lq-advice");
        const sw = r.sw.concat(adv ? swOf(adv) : []);
        const note = adv && adv.querySelector(".lq-belief") ? txt(adv.querySelector(".lq-belief").textContent) : "";
        // OFF: an item whose text is not printed (it holds the person's date) is left out whole, never its label alone
        if (!text && !o.include && lead && txt(li.textContent).length > txt(first ? first.textContent : "").length + 1) continue;
        const prev = items[items.length - 1];
        if (!lead && !sw.length && text === NEU && prev && !prev.label && prev.text === NEU && !prev.sw.length) continue; // one neutral line
        if (text || lead || sw.length) items.push({ label: lead, text, sw, note });
      }
      return items;
    };
    const swOf = box => [...box.querySelectorAll(".lq-sw")].map(s => ({ hex: toHex(getComputedStyle(s.querySelector(".lq-sw-chip") || s).backgroundColor) || s.getAttribute("data-hex") || "", name: ctx.label(txt(s.textContent)) }));
    const advice = e => {
      const icons = [...e.querySelectorAll("svg[data-icon]")].map(s => s.getAttribute("data-icon"));
      const b = e.querySelector(".lq-belief");
      add({ t: "advice", icons, sw: swOf(e), note: b ? txt(b.textContent) : "" });
    };
    const table = e => {
      const rows = [];
      for (const tr of e.querySelectorAll("tr")) {
        if (skipEl(tr, ctx.photo)) continue;
        const r = [...tr.children].filter(c => /^T[HD]$/.test(c.tagName) && !derivedEl(c)).map(c => { const x = inlineOf(c, ctx); return { text: x.text, head: c.tagName === "TH", sw: x.sw }; });
        if (r.length && r.some(c => c.text || c.sw.length)) rows.push(r);
      }
      const cap = e.querySelector("caption");
      if (rows.length) add({ t: "table", caption: cap ? ctx.label(txt(cap.textContent)) : "", rows });
    };
    const figure = e => {
      let src = "";
      if (e.tagName === "CANVAS") src = canvasSrc(e);
      else if (e.tagName === "IMG") { const s = e.getAttribute("src") || ""; if (/^data:image\//.test(s) || /^[\w./-]+\.(?:png|jpe?g|webp|gif|svg)(?:\?[\w=&.-]*)?$/i.test(s)) src = s; }
      if (!src) return;
      const r = e.getBoundingClientRect();
      if (r.width && r.width < 40) return; // small decorations
      add({ t: "figure", src, alt: ctx.label(txt(e.getAttribute("alt") || e.getAttribute("aria-label") || "")), w: r.width ? Math.min(90, pxToMm(r.width)) : 60 });
    };
    /** "label · value · note" when e is 2-4 short leaf blocks (no heading, list, table, picture, swatch); otherwise "" */
    const DROP = "\u0000drop";
    const compact = e => {
      if (e.nodeType !== 1 || e.matches("p, li, h1, h2, h3, h4, h5, h6, .lq-advice, .lq-sw") || e.querySelector("h1, h2, h3, h4, h5, h6, ul, ol, table, canvas, img, .lq-advice, .lq-sw")) return "";
      if (derivedEl(e)) return DROP;
      const kids = [...e.childNodes].filter(n => n.nodeType === 1 ? !skipEl(n, ctx.photo) && !derivedEl(n) : n.nodeType === 3 && txt(n.textContent));
      if (!o.include && kids.some(n => n.nodeType === 1 && n.querySelector("[data-lq-derived]"))) return ""; // walked part by part
      if (kids.length < 2 || kids.length > 4 || kids.some(n => n.nodeType !== 1 || n.tagName === "P" || n.tagName === "BLOCKQUOTE")) return "";
      if (!o.include && (e.matches("[data-lq-typed]") || e.querySelector("[data-lq-typed]"))) return ""; // walked part by part
      if (!kids.some(n => isBlock(n))) return ""; // plain inline text: an ordinary paragraph
      const parts = [];
      for (const n of kids) {
        if (n.querySelector("*") && [...n.querySelectorAll("*")].some(x => isBlock(x) || isSwatchEl(x))) return "";
        const raw = txt(n.textContent), t = ctx.clean(raw);
        // OFF: a fact whose value is not printed (it holds the person's date) is left out whole, never its label alone
        if (!t) { if (raw && !o.include) return DROP; continue; }
        if (t.length > 48) return "";
        parts.push(t);
      }
      const s = parts.join(" · ");
      return parts.length >= 2 && s.length <= 120 ? s : "";
    };
    const addFigure = e => {
      if (!ctx.figure || ctx.figDone) return;
      const b = ctx.figure(); if (!b) return;
      ctx.figDone = true; add(b);
      const f = e.closest("figure"); ctx.capEl = f ? f.querySelector("figcaption") : null; // its text is in the print figure
    };
    const walk = e => {
      if (o.include || e.nodeType !== 1 || !e.matches('[data-lq-typed="numbers"]')) { walk0(e); return; }
      scope.num++;
      try { walk0(e); } finally { scope.num--; }
    };
    const walk0 = e => {
      if (e.nodeType === 3) { const t = ctx.clean(txt(e.textContent)); if (t) add({ t: "p", text: t }); return; }
      if (e.nodeType === 1 && ctx.photo && e.matches(ctx.photo)) { addFigure(e); return; }
      if (e.nodeType === 1 && ctx.capEl && e === ctx.capEl) return;
      if (e.nodeType !== 1 || skipEl(e, ctx.photo)) return;
      if (typedEl(e)) { if (txt(e.textContent)) add({ t: "p", text: NEU }); return; }
      if (derivedEl(e)) return;
      const tag = e.tagName;
      if (/^H[1-6]$/.test(tag)) { const h = ctx.label(headTxt(e)); if (h) start(+tag[1] <= 2 ? 1 : tag === "H3" ? 2 : 3, h); return; }
      if (e.getAttribute("role") === "tabpanel") {
        const lb = e.getAttribute("aria-labelledby"), t = lb ? doc.getElementById(lb) : null, h = t ? ctx.label(txt(t.textContent)) : "";
        if (h) { start(1, h); cur.tab = true; }
      }
      if (e.classList.contains("lq-advice")) { advice(e); return; }
      if (e.classList.contains("lq-sw")) { add({ t: "p", text: "", sw: swOf({ querySelectorAll: () => [e] }) }); return; }
      if (tag === "UL" || tag === "OL") { const items = listOf(e); if (items.length) add({ t: "list", ordered: tag === "OL", items }); return; }
      if (tag === "DL") {
        const items = []; let k = "";
        for (const c of e.children) { if (derivedEl(c)) { if (c.tagName === "DD") k = ""; continue; } if (c.tagName === "DT") k = ctx.label(txt(c.textContent)); else if (c.tagName === "DD") { const raw = txt(c.textContent), t = !o.include && c.querySelector("[data-lq-derived]") ? inlineOf(c, ctx).text : ctx.clean(raw); if (t || !raw || o.include) items.push({ label: k, text: t }); k = ""; } } // OFF: no label left alone
        if (items.length) add({ t: "list", items }); return;
      }
      if (tag === "TABLE") { table(e); return; }
      if (tag === "CANVAS" || tag === "IMG") { figure(e); return; }
      if (tag === "svg") return; // inline icons on screen; the report draws its own
      if (tag === "SUMMARY") { const h = ctx.label(headTxt(e)); if (h) start(3, h); return; } // a <details> label, printed as a heading
      if (tag === "HR") return;
      const kids = [...e.childNodes].filter(n => n.nodeType === 1 ? !skipEl(n, ctx.figure ? "" : ctx.photo) : n.nodeType === 3 && txt(n.textContent));
      // fact cards (label / value / note in small blocks) read as one line on paper; a row of them becomes a short list
      const els = kids.filter(n => n.nodeType === 1);
      if (els.length >= 3 && els.length === kids.length && els.every(n => compact(n))) {
        const items = els.map(n => compact(n)).filter(x => x !== DROP).map(text => ({ text }));
        if (items.length) add({ t: "list", items }); return;
      }
      const one = compact(e);
      if (one === DROP) return;
      if (one) { add({ t: "p", text: one }); return; }
      const hasBlock = kids.some(n => n.nodeType === 1 && (isBlock(n) || /^(CANVAS|IMG)$/.test(n.tagName) || n.querySelector("canvas, img, h1, h2, h3, h4, ul, ol, table, p, div, section")));
      if (!hasBlock) { if (isBlock(e) || tag === "P" || tag === "SPAN") para(e, e.classList.contains("lq-caution") ? { caution: true } : null); return; }
      // mixed content: each run of inline content between block children is one paragraph, as it reads on screen (bold, spans,
      // Thai word-break spans stay inside it); block children are walked on their own
      let run = [];
      const flushRun = () => { if (!run.length) return; const r = inlineOf(run, ctx); run = []; if (r.text || r.sw.length) add({ t: "p", text: r.text, sw: r.sw }); };
      for (const n of kids) {
        const inlineNode = n.nodeType === 3 || (!isBlock(n) && !/^(CANVAS|IMG|SUMMARY)$/.test(n.tagName) && !n.classList.contains("lq-advice") && !n.classList.contains("lq-sw") &&
          !(ctx.photo && n.matches(ctx.photo)) && !n.querySelector("canvas, img, h1, h2, h3, h4, ul, ol, table, p, div, section"));
        if (inlineNode) { run.push(n); continue; }
        flushRun(); walk(n);
      }
      flushRun();
    };
    const roots = Array.isArray(rootEl) ? rootEl : [rootEl];
    for (const r of roots) if (r) for (const n of r.childNodes) walk(n);
    const out = mergeHeads(sections.filter(s => s.blocks.length || s.heading));
    return {
      page: o.page || (SP && SP.page) || "", lang,
      title: SP ? SP.pageName(o.page || SP.page, lang) : "LENSIQ",
      date: new Date(), link: o.link || "",
      // ON: the name the reading on screen holds and the reading's own birth (fortune-share.js personal().shown; relock18, Fable G5)
      name: !o.include ? "" : per.shown ? per.shown.name || "" : per.names && per.names[0] ? per.names[0] : "",
      birth: !o.include ? "" : per.shown ? per.shown.birth || "" : per.birth || "",
      sections: out,
    };
  }

  /* ---------- the print view in the page ---------- */
  function cssReady() {
    return new Promise(res => {
      const me = [...doc.scripts].find(s => /fortune-print\.js/.test(s.src)), v = me && /\?v=(\d+)/.exec(me.src);
      const href = "fortune-print.css" + (v ? "?v=" + v[1] : "");
      let l = /** @type {HTMLLinkElement|null} */ (doc.getElementById("lqp-css"));
      if (l) { if (l.sheet) res(true); else { l.addEventListener("load", () => res(true), { once: true }); l.addEventListener("error", () => res(false), { once: true }); } return; }
      l = /** @type {HTMLLinkElement} */ (doc.createElement("link")); l.id = "lqp-css"; l.rel = "stylesheet"; l.href = href;
      l.onload = () => res(true); l.onerror = () => res(false);
      doc.head.appendChild(l);
    });
  }
  let cssP = null;
  api.ready = () => (cssP = cssP || cssReady());
  function unmount() {
    const pv = doc.getElementById("lqPrint"); if (pv) pv.remove();
    if (doc.body) doc.body.classList.remove("lq-printing");
  }
  /** put the paper report in the page as #lqPrint (shown only in print media); refuses in the crisis state */
  function mount(model, opts) {
    unmount();
    if (!allowed()) return null;
    const html = render(model, opts);
    if (!html) return null;
    const box = doc.createElement("div"); box.innerHTML = html;
    const pv = /** @type {HTMLElement} */ (box.firstElementChild);
    pv.id = "lqPrint";
    doc.body.appendChild(pv);
    doc.body.classList.add("lq-printing");
    if (opts && opts.size === "80mm") fitReceipt(pv);
    return pv;
  }
  /** the receipt is one long page: its height follows the content (kiosk roll paper) */
  function fitReceipt(pv) {
    const st = pv.querySelector("style[data-lqp-page]"); if (!st) return;
    // laid out off-screen at the roll's printable width (80 mm - 2 x 3 mm), measured, then put back (it is shown only in print)
    const measure = () => {
      const old = pv.getAttribute("style") || "";
      pv.setAttribute("style", old + ";display:block;position:absolute;left:-10000px;top:0;width:74mm;visibility:hidden");
      const h = pv.getBoundingClientRect().height;
      pv.setAttribute("style", old);
      if (!h) return;
      const mm = Math.max(60, Math.ceil(h * 25.4 / 96 * 1.04) + 12);
      st.textContent = st.textContent.replace(/size:80mm [\d.]+mm/, "size:80mm " + mm + "mm");
    };
    measure();
    /** @type {any} */ (pv).__lqpFit = measure;
  }
  api.fitReceipt = () => { const pv = /** @type {any} */ (doc.getElementById("lqPrint")); if (pv && pv.__lqpFit) pv.__lqpFit(); };
  /**
   * A page's annotated photo as a print figure. spec = { page, mode, neutral, alt, draw(canvas, {width, photo, print}),
   * head: [ids of the headline result], cap: id of the caption, consent: [box id, line id] }. Made on this device only.
   */
  api.figure = function (o, spec) {
    o = o || {}; spec = spec || {};
    if (!allowed() || typeof spec.draw !== "function") return null;
    const photo = o.photo !== false, cv = doc.createElement("canvas");
    let src = "";
    try { spec.draw(cv, { width: o.width || 1800, photo, print: true }); src = photo ? cv.toDataURL("image/jpeg", 0.92) : cv.toDataURL("image/png"); } catch (e) { src = ""; }
    cv.width = cv.height = 0;
    if (!src) return null;
    const el = s => (!s ? null : /^[\w-]+$/.test(s) ? doc.getElementById(s) : doc.querySelector(s));
    const tx = s => { const e = el(s); return e ? txt(e.textContent) : ""; };
    const lang = langOf(String(doc.documentElement.lang || "th").slice(0, 2));
    const box = spec.consent ? el(spec.consent[0]) : null, line = spec.consent ? el(spec.consent[1]) : null;
    return { t: "photofig", src, w: o.size === "80mm" ? 70 : o.size === "A5" ? 60 : 88, alt: spec.alt || "",
      headline: (spec.head || []).map(tx).filter(Boolean).join(" · "), caption: tx(spec.cap), legend: legendOf(spec.page, spec.mode, lang),
      consent: box && line && !box.hidden ? txt(line.textContent) : "", neutral: spec.neutral || "", labelStyle: "#0e1430 on #ffffff" };
  };
  api.fromDom = fromDom;
  api.mount = mount;
  api.unmount = unmount;
  /** build the report of the result the button belongs to (or the one on screen) and open the print dialog */
  api.build = function (o) {
    o = o || {};
    const SP = share();
    if (!SP || !allowed()) return null;
    const r = SP.resultFor ? SP.resultFor(o.button || null) : null;
    if (!r) return null;
    const P = SP.config() || {};
    const src = (r.printRoot && doc.querySelector(r.printRoot)) || doc.querySelector(r.root);
    if (!src) return null;
    const include = o.include != null ? !!o.include : SP.includeChecked ? SP.includeChecked(r) : false;
    // the annotated photo (face / palm reading): drawn by the page for paper; "include my photo" OFF by default (OFF = outline)
    const prov = root.LQPrintFig && root.LQPrintFig[r.root], size = o.size || "auto";
    const photoOn = o.photo != null ? !!o.photo : SP.photoChecked ? SP.photoChecked(r) : false;
    const fig = typeof prov === "function" ? () => { try { return prov({ photo: photoOn, width: size === "80mm" ? 900 : 1800, size }); } catch (e) { return null; } } : null;
    const model = fromDom(src, { lang: SP.lang(), page: SP.page, photo: P.photo || "", include, personal: SP.personal ? SP.personal() : null, link: SP.link ? SP.link() : "", figure: fig });
    // 80 mm roll: the short receipt unless the whole reading is asked for ({ full: true }); A4 short version: { short: true }
    const m = size === "80mm" && !o.full ? receipt(model) : model;
    return mount(o.short && m === model ? shortA4(model) : m, { size, paid: false });
  };
  api.print = function (o) {
    o = o || {};
    if (!allowed()) return false;
    if (!api.build(o)) return false;
    try { root.print(); } catch (e) { /* no print dialog */ }
    return true;
  };
  root.addEventListener("beforeprint", () => { api.fitReceipt(); });
  root.LQPrint = api;
})(typeof window !== "undefined" ? window : globalThis);
