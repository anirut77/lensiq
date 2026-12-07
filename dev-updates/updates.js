/* dev-updates/updates.js — /dev-updates/, the owner's dev index of the "updated" dots (owner inbox entries 91 + 92, 2026-12-07).
 * Opening this page turns dev mode on for this device (localStorage lq-dev = "1"; the off button removes it). Lists every page
 * of dev-updates/updates.json (tools/dev-updates.mjs) with its status on THIS device (ใหม่ never opened / อัปเดต an older version was
 * opened / เปิดแล้ว this version was opened), date, what changed and a link; not-yet-seen first, newest first. "ล้างทั้งหมด"
 * marks every page seen (all dots go); "ยังไม่ได้ทดสอบ" on a row brings that page's dot back. TH / EN / ZH (own strings:
 * this page loads no site script). Node: module.exports (tests/unit/dev-updates.test.js). */
(function (root) {
  "use strict";
  var STR = {
    th: {
      title: "หน้าที่อัปเดต (โหมดทดสอบ)", intro: "จุดสีฟ้าบนการ์ดและข้างชื่อหน้า = หน้านั้นเปลี่ยนตั้งแต่คุณเปิดครั้งล่าสุด เปิดหน้าแล้วจุดจะหายไป",
      perDevice: "สถานะ \"เปิดแล้ว\" เก็บแยกในแต่ละเครื่องและแต่ละเบราว์เซอร์ (มือถือกับ Mac แยกกัน) ไม่มีการส่งข้อมูลออกจากเครื่อง",
      clear: "ล้างทั้งหมด", clearHint: "ทำเครื่องหมายว่าเปิดแล้วทุกหน้า (จุดหายทั้งหมด)", notTested: "ยังไม่ได้ทดสอบ",
      off: "ปิดโหมดทดสอบ", offDone: "ปิดโหมดทดสอบแล้วในเครื่องนี้ เปิดหน้านี้อีกครั้งเพื่อเปิดใหม่",
      colStatus: "สถานะ", colPage: "หน้า", colDate: "วันที่", colWhat: "เปลี่ยนอะไร", colAct: "ทำเครื่องหมาย",
      new: "ใหม่", updated: "อัปเดต", seen: "เปิดแล้ว", summary: "ยังไม่ได้เปิด {n} จาก {t} หน้า", noDate: "-",
      noManifest: "ยังไม่มีไฟล์ dev-updates/updates.json (สร้างตอน build เว็บ; ในเครื่อง: node tools/dev-updates.mjs --out dev-updates/updates.json)",
      noHistory: "ไฟล์นี้สร้างจากสำเนาที่ไม่มีประวัติ commit จึงไม่มีวันที่และคำอธิบาย (สถานะยังใช้ได้)"
    },
    en: {
      title: "Updated pages (test mode)", intro: "A blue dot on a card or next to a page title = that page changed since you last opened it. Opening the page clears it.",
      perDevice: "\"Opened\" is stored separately on each device and browser (phone and Mac are separate). Nothing leaves the device.",
      clear: "Clear all", clearHint: "Mark every page as opened (all dots go)", notTested: "Not tested yet",
      off: "Turn test mode off", offDone: "Test mode is off on this device. Open this page again to turn it on.",
      colStatus: "Status", colPage: "Page", colDate: "Date", colWhat: "What changed", colAct: "Mark",
      new: "New", updated: "Updated", seen: "Opened", summary: "{n} of {t} pages not opened yet", noDate: "-",
      noManifest: "No dev-updates/updates.json yet (made by the site build; locally: node tools/dev-updates.mjs --out dev-updates/updates.json)",
      noHistory: "This file was made from a copy without commit history, so dates and descriptions are empty (status still works)."
    },
    zh: {
      title: "已更新的页面（测试模式）", intro: "卡片上或页面标题旁的蓝点 = 该页面自您上次打开后有变化。打开页面后蓝点消失。",
      perDevice: "“已打开”状态分别保存在每台设备和每个浏览器中（手机和 Mac 互不相通），数据不会离开设备。",
      clear: "全部清除", clearHint: "将所有页面标记为已打开（蓝点全部消失）", notTested: "尚未测试",
      off: "关闭测试模式", offDone: "本设备已关闭测试模式。再次打开此页即可重新开启。",
      colStatus: "状态", colPage: "页面", colDate: "日期", colWhat: "变更内容", colAct: "标记",
      new: "新", updated: "已更新", seen: "已打开", summary: "{t} 个页面中有 {n} 个尚未打开", noDate: "-",
      noManifest: "尚无 dev-updates/updates.json（网站构建时生成；本地：node tools/dev-updates.mjs --out dev-updates/updates.json）",
      noHistory: "此文件由没有提交历史的副本生成，因此没有日期和说明（状态仍然有效）。"
    }
  };
  var ORDER = { new: 0, updated: 0, seen: 1 };
  function status(e, seen, p) { var s = seen && seen[p]; return !s ? "new" : s === e.v ? "seen" : "updated"; }
  /** every page with its status on this device: not yet seen first, then newest first (no date last), then by name */
  function rows(m, seen) {
    var P = (m && m.pages) || {};
    return Object.keys(P).map(function (p) {
      var e = P[p];
      return { page: p, status: status(e, seen, p), date: e.date || null, th: e.th || null, subject: e.subject || null, commit: e.commit || null };
    }).sort(function (a, b) {
      return ORDER[a.status] - ORDER[b.status] || (b.date ? Date.parse(b.date) : -Infinity) - (a.date ? Date.parse(a.date) : -Infinity) ||
        (a.page < b.page ? -1 : 1);
    });
  }
  var api = { STR: STR, rows: rows, status: status };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  root.LQDevIndex = api;

  var D = document, LS = null, FLAG = "lq-dev", SEEN = "lq-dev-seen", M = null;
  try { LS = root.localStorage; LS.setItem(FLAG, "1"); } catch (e) { LS = null; }
  var lang = (/[?&]lang=(th|en|zh)\b/.exec(location.search) || [])[1] || (LS && LS.getItem("lq-lang")) || "th";
  if (!STR[lang]) lang = "th";
  var T = function (k) { return STR[lang][k]; };
  function readSeen() { try { var o = JSON.parse((LS && LS.getItem(SEEN)) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function writeSeen(o) { try { if (LS) LS.setItem(SEEN, JSON.stringify(o)); } catch (e) { /* blocked */ } }
  function el(tag, attrs, text) {
    var e = D.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function fmt(d) {
    if (!d) return T("noDate");
    try { return new Date(d).toLocaleString(lang === "zh" ? "zh-CN" : lang === "en" ? "en-GB" : "th-TH", { dateStyle: "medium", timeStyle: "short" }); }
    catch (e) { return String(d).slice(0, 16); }
  }
  function render() {
    D.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
    D.getElementById("dvTitle").textContent = T("title");
    D.getElementById("dvIntro").textContent = T("intro");
    D.getElementById("dvNote").textContent = T("perDevice");
    var clear = D.getElementById("lqDevClear"); clear.textContent = T("clear"); clear.title = T("clearHint");
    D.getElementById("lqDevOff").textContent = T("off");
    [].forEach.call(D.querySelectorAll("[data-lang]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    var body = D.getElementById("dvRows"), sum = D.getElementById("dvSummary"), hist = D.getElementById("dvHistory");
    body.textContent = "";
    var head = D.getElementById("dvHead"); head.textContent = "";
    ["colStatus", "colPage", "colDate", "colWhat", "colAct"].forEach(function (k) { head.appendChild(el("th", { scope: "col" }, T(k))); });
    if (!M) { sum.textContent = T("noManifest"); hist.hidden = true; return; }
    hist.hidden = M.history === "full"; hist.textContent = T("noHistory");
    var seen = readSeen(), list = rows(M, seen);
    sum.textContent = T("summary").replace("{n}", String(list.filter(function (r) { return r.status !== "seen"; }).length)).replace("{t}", String(list.length));
    list.forEach(function (r) {
      var tr = el("tr", { "data-page": r.page, "data-status": r.status, "class": "dv-" + r.status });
      tr.appendChild(el("td", { "class": "dv-st" }, T(r.status)));
      var td = el("td"); td.appendChild(el("a", { href: "../" + r.page }, r.page)); tr.appendChild(td);
      tr.appendChild(el("td", {}, fmt(r.date)));
      var w = lang === "th" ? r.th || r.subject : r.subject;
      tr.appendChild(el("td", lang === "th" && r.th ? { "data-th-line": "" } : {}, w || "-"));
      var act = el("td"), b = el("button", { type: "button" }, T("notTested"));
      if (r.status !== "seen") b.disabled = true;
      b.addEventListener("click", function () { var s = readSeen(); delete s[r.page]; writeSeen(s); render(); });
      act.appendChild(b); tr.appendChild(act);
      body.appendChild(tr);
    });
  }
  function start() {
    D.getElementById("lqDevClear").addEventListener("click", function () {
      if (!M) return;
      var s = readSeen();
      Object.keys(M.pages).forEach(function (p) { s[p] = M.pages[p].v; });
      writeSeen(s); render();
    });
    D.getElementById("lqDevOff").addEventListener("click", function () {
      try { if (LS) LS.removeItem(FLAG); } catch (e) { /* blocked */ }
      D.getElementById("dvSummary").textContent = T("offDone");
    });
    [].forEach.call(D.querySelectorAll("[data-lang]"), function (b) {
      b.addEventListener("click", function () {
        lang = b.getAttribute("data-lang");
        try { if (LS) LS.setItem("lq-lang", lang); } catch (e) { /* blocked */ }
        render();
      });
    });
    render();
    fetch("updates.json", { cache: "no-cache", credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (m) { M = m && m.pages ? m : null; render(); })
      .catch(function () { M = null; render(); });
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", start); else start();
})(typeof window !== "undefined" ? window : this);
