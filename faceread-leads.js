/* faceread-leads.js — the element-based suggestions box (KB.recommend) and the opt-in customer form (KB.leads) of faceread.html.
   S2 split (docs/acceptance/faceread.md row S, owner inbox 86 item 2 / 87 T2): moved unchanged out of faceread.js (at its size
   cap). It is a <script type="text/lq-lazy"> tag after faceread.js, which loads it in deps() after DOMContentLoaded together with
   faceread-kb.js and fortune-ai.js; the first control does not wait for it. The two switches in the settings panel stay in
   faceread.js. Behaviour, texts and storage keys are the same as before the move. */
(function (root) {
  "use strict";
  /**
   * @param {any} c page context from faceread.js: { $, T, esc, isZh, lsGet, lsSet, prefs, FR, touch, kb(), current() }
   */
  root.FRLeads = function (c) {
    var $ = c.$, T = c.T, esc = c.esc, lsGet = c.lsGet, lsSet = c.lsSet, prefs = c.prefs, FR = c.FR;
    /* ---------- ของแนะนำตามธาตุ (ตั้งค่าได้ใน KB.recommend และแผงตั้งค่า) ---------- */
    function renderReco(R) {
      var KB = c.kb(), RC = KB.recommend, box = $("#frReco");
      if (!RC || !prefs.reco || !R) { box.hidden = true; return; }
      var E = KB.elements[R.el.top.id], items = (RC.items && RC.items[R.el.top.id]) || [];
      box.hidden = !items.length;
      box.style.setProperty("--el", E.color);
      $("#frRecoTitle").textContent = T("faceread.reco.title", "{title} · ธาตุ{el}{brand}", { title: RC.title, el: E.th, brand: RC.brand ? " — " + RC.brand : "" });
      $("#frRecoList").innerHTML = items.map(function (it) {
        return '<li><span class="reco-tag">' + esc(it.tag || "") + "</span><b>" + esc(it.name) + "</b><small>" + esc(it.desc || "") + "</small></li>";
      }).join("");
      $("#frRecoPromo").textContent = RC.promo || "";
      $("#frRecoPromo").hidden = !RC.promo;
      $("#frRecoNote").textContent = RC.note || "";
    }

    /* ---------- ฟอร์มรับข้อมูล (ปิดเป็นค่าเริ่มต้น ต้องติ๊กยินยอม) ---------- */
    var LEADS_KEY = "fr-leads", LD = c.kb().leads || {};
    function renderLeadTexts() {
      LD = c.kb().leads || {};
      $("#frLeadTitle").textContent = LD.title || "";
      $("#frLeadLead").textContent = LD.lead || "";
      $("#frLeadNickL").textContent = LD.nick || "ชื่อเล่น";
      $("#frLeadContactL").textContent = LD.contact || "ช่องทางติดต่อ";
      $("#frLeadConsentT").textContent = LD.consent || "";
    }
    renderLeadTexts();
    var LEAD_ERR = { "กรอกชื่อเล่นและช่องทางติดต่อ": "faceread.lead.err.empty", "กรุณาติ๊กยินยอมก่อนส่ง": "faceread.lead.err.consent" };
    function renderLeadForm() {
      $("#frLead").hidden = !prefs.leads || !c.current();
      $("#frLeadMsg").textContent = ""; $("#frLeadMsg").className = "fr-lead-msg";
    }
    $("#frLeadForm").addEventListener("submit", function (e) {
      e.preventDefault(); c.touch();
      var current = c.current();
      var r = FR.addLead(lsGet(LEADS_KEY, []), { nick: $("#frLeadNick").value, contact: $("#frLeadContact").value, consent: $("#frLeadConsent").checked, consentText: LD.consent, element: current ? c.kb().elements[current.R.el.top.id].th : "" });
      var msg = $("#frLeadMsg");
      if (!r.ok) { msg.textContent = LEAD_ERR[r.error] ? T(LEAD_ERR[r.error], r.error) : r.error; msg.className = "fr-lead-msg err"; return; }
      lsSet(LEADS_KEY, r.list);
      /** @type {HTMLFormElement} */ (e.currentTarget).reset(); msg.textContent = LD.thanks || T("faceread.lead.saved", "บันทึกแล้ว"); msg.className = "fr-lead-msg ok";
      renderLeadCount();
    });
    function renderLeadCount() { var n = lsGet(LEADS_KEY, []).length; $("#frLeadCount").textContent = T("faceread.lead.count", "ข้อมูลลูกค้าในเครื่องนี้: {n} รายการ", { n: n }); $("#frLeadsCsv").disabled = !n; }
    $("#frLeadsCsv").addEventListener("click", function () {
      var csv = FR.leadsToCsv(lsGet(LEADS_KEY, []));
      if (c.isZh()) { var nl = csv.indexOf("\r\n"), head = T("faceread.csv.head", "").split(","); // หัวตารางภาษาจีน (ข้อมูลแต่ละแถวไม่เปลี่ยน)
        if (head.length === 5) csv = "﻿" + head.map(function (h) { return '"' + h + '"'; }).join(",") + (nl >= 0 ? csv.slice(nl) : ""); }
      var blob = new Blob([csv], { type: "text/csv;charset=utf-8" }), u = URL.createObjectURL(blob);
      var a = document.createElement("a"); a.href = u; a.download = "lensiq-faceread-leads.csv"; document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
    });
    $("#frLeadsClear").addEventListener("click", function () { if (confirm(T("faceread.lead.clearQ", "ลบข้อมูลลูกค้าทั้งหมดในเครื่องนี้?"))) { try { localStorage.removeItem(LEADS_KEY); } catch (e) { /* ไม่เป็นไร */ } renderLeadCount(); } });
    renderLeadCount();
    return { renderReco: renderReco, renderLeadTexts: renderLeadTexts, renderLeadForm: renderLeadForm, renderLeadCount: renderLeadCount };
  };
})(typeof window !== "undefined" ? window : globalThis);
