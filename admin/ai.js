/* admin/ai.js — owner AI admin page (lane H8, owner entry 227). Talks only to this Worker's own /admin/api (same origin, session cookie + CSRF
 * token). Everything from the server is shown with textContent (never parsed as HTML). Nothing is written to browser storage and nothing is
 * logged. Key, password and code fields are cleared after every use. No external script, font or image. Thai first, short English labels. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var csrf = "";
  var state = null;
  var secretFor = null;

  var ERR = {
    kek_missing: "ยังไม่ได้ตั้งกุญแจหลักของเซิร์ฟเวอร์ (SECRETS_KEK) จึงบันทึกกุญแจไม่ได้",
    reauth_required: "กรุณายืนยันตัวตน (รหัสผ่าน + รหัส 6 หลัก) ก่อน",
    reauth_inline_required: "ต้องกรอกรหัสผ่านและรหัส 6 หลักในคำขอนี้",
    reauth_failed: "รหัสผ่านหรือรหัส 6 หลักไม่ถูกต้อง",
    owner_totp_required: "ต้องเปิดการยืนยัน 2 ขั้นตอนของบัญชีเจ้าของก่อนจัดการกุญแจ",
    not_https: "URL ต้องเป็น HTTPS",
    private_host: "โฮสต์นี้เป็นเครือข่ายภายใน/localhost ซึ่ง Worker เข้าไม่ได้ (และไม่ควรเข้า)",
    bad_url: "URL ไม่ถูกต้อง",
    base_url_required: "ชนิดนี้ต้องกรอก URL",
    workspace_required: "ชนิดนี้ต้องกรอก workspace id ที่ถูกต้อง",
    bad_model: "model id ใช้ได้เฉพาะตัวอักษร ตัวเลข และ . _ : / @ + - (ไม่มีช่องว่าง)",
    bad_number: "ตัวเลขอยู่นอกช่วงที่กำหนด",
    bad_chain: "ลำดับสำรองไม่ถูกต้อง (ไม่ซ้ำ ไม่เกิน 6 ราย และต้องมีอยู่จริง)",
    bad_headers: "Header ไม่ถูกต้อง (ชื่อ/ค่า/ชื่อที่ห้ามใช้/เกิน 8)",
    invalid_key_format: "รูปแบบกุญแจไม่ถูกต้อง",
    too_many: "ทดสอบบ่อยเกินไป ลองใหม่ภายหลัง",
    too_many_providers: "มีผู้ให้บริการมากเกินไป",
    tables_missing: "ยังไม่ได้รัน migration 0024_ai_admin"
  };
  var REASON = {
    ok: "ใช้งานได้ (OK)", key_missing: "ยังไม่มีกุญแจ", key_unreadable: "อ่านกุญแจไม่ได้ (กุญแจหลักเปลี่ยน?)", kek_missing: "ยังไม่ได้ตั้งกุญแจหลัก",
    timeout: "หมดเวลา (timeout)", bad_output: "คำตอบรูปแบบไม่ถูกต้อง", auth: "กุญแจถูกปฏิเสธ/เครดิตหมด", rate_limited: "ถูกจำกัดอัตรา", blocked_url: "URL ถูกบล็อก"
  };

  function h(tag, attrs) {
    var el = document.createElement(tag);
    var a = attrs || {};
    for (var k in a) {
      if (k === "text") el.textContent = a[k];
      else if (k === "class") el.className = a[k];
      else if (a[k] !== false && a[k] != null) el.setAttribute(k, a[k] === true ? "" : String(a[k]));
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null) continue;
      el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    }
    return el;
  }
  function say(text, bad) { var s = $("aiStatus"); s.textContent = text || ""; s.className = bad ? "bad" : "ok"; }
  function fail(e) {
    if (e && e.offline) return say("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ (ออฟไลน์?) ลองใหม่เมื่อมีอินเทอร์เน็ต", true);
    var code = e && e.code;
    say(ERR[code] || ("ไม่สำเร็จ (" + (code || (e && e.status) || "error") + ")"), true);
  }

  /** @param {string} path a full /admin/api path  @param {{method?: string, body?: any}} [o] */
  function call(path, o) {
    var opt = o || {};
    var method = opt.method || "GET";
    var headers = {};
    if (opt.body !== undefined) headers["Content-Type"] = "application/json";
    if (method !== "GET" && csrf) headers["X-CSRF-Token"] = csrf;
    return fetch(path, { method: method, headers: headers, credentials: "same-origin", body: opt.body !== undefined ? JSON.stringify(opt.body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) {
          if (r.ok) return j;
          var err = new Error("http");
          err.status = r.status; err.code = j && j.code;
          throw err;
        });
      }, function () { var err = new Error("offline"); err.offline = true; throw err; });
  }
  /** a write needs the session's CSRF token: GET /me gives (and rotates) it, once per page load */
  function withCsrf() {
    if (csrf) return Promise.resolve();
    return call("/admin/api/me").then(function (m) { csrf = (m && m.csrf) || ""; });
  }
  function write(path, method, body) { return withCsrf().then(function () { return call(path, { method: method, body: body }); }); }
  var API = "/admin/api/ai-admin/";

  function num(el) { var v = String(el.value).trim(); return v === "" ? 0 : Number(v); }
  function field(label, input) { return h("div", null, h("label", { text: label }), input); }
  function input(type, value, extra) {
    var el = h("input", Object.assign({ type: type, autocomplete: "off" }, extra || {}));
    el.value = value == null ? "" : String(value);
    return el;
  }
  function typeOf(id) { var ts = (state && state.types) || []; for (var i = 0; i < ts.length; i++) if (ts[i].id === id) return ts[i]; return null; }

  function providerCard(p) {
    var t = typeOf(p.type) || { notice: { th: "", en: "", zh: "" } };
    var en = h("input", { type: "checkbox" }); en.checked = !!p.enabled;
    var label = input("text", p.label, { maxlength: 60 });
    var model = input("text", p.model, { maxlength: 100 });
    var timeout = input("number", p.timeout_ms, { min: 500, max: 30000, step: 1 });
    var pin = input("number", p.price_in, { min: 0, step: "any" });
    var pout = input("number", p.price_out, { min: 0, step: "any" });
    var cap = input("number", p.daily_cap, { min: 0, step: 1 });
    var note = input("text", p.region_note, { maxlength: 300 });
    var url = t.needs_base_url ? input("text", p.base_url, { maxlength: 300 }) : null;
    var ws = t.needs_workspace ? input("text", p.workspace_id, { maxlength: 64 }) : null;
    var names = p.header_names && p.header_names.length ? " · headers: " + p.header_names.join(", ") : "";
    var keyLine = p.has_key ? "กุญแจ: ••••" + p.last4 + names : (t.key_required ? "กุญแจ: ยังไม่ได้ตั้ง" : "กุญแจ: ไม่มี (ไม่บังคับ)");
    var result = h("span", { class: "muted" });
    var fields = [field("ชื่อเรียก (Label)", label), field("โมเดล (Model id, พิมพ์เอง)", model), field("Timeout ms", timeout),
      field("ราคาเข้า USD / 1M tokens (Price in)", pin), field("ราคาออก USD / 1M tokens (Price out)", pout),
      field("วงเงินต่อวัน (Daily cap, 0 = ไม่เรียก)", cap), field("ภูมิภาคข้อมูล (Data region note)", note)];
    if (url) fields.push(field("Base URL (HTTPS, สาธารณะ)", url));
    if (ws) fields.push(field("Workspace id", ws));
    var save = h("button", { type: "button", class: "primary", text: "บันทึก (Save)" });
    var key = h("button", { type: "button", text: "ตั้งกุญแจ (Set key)" });
    var rm = h("button", { type: "button", class: "danger", text: "ลบกุญแจ (Remove key)" });
    var test = h("button", { type: "button", text: "ทดสอบ (Test)" });
    var del = h("button", { type: "button", class: "danger", text: "ลบรายนี้ (Delete)" });
    save.addEventListener("click", function () {
      var body = { type: p.type, label: label.value, enabled: en.checked, model: model.value.trim(), timeout_ms: num(timeout), price_in: num(pin), price_out: num(pout),
        daily_cap: num(cap), region_note: note.value };
      if (url) body.base_url = url.value.trim();
      if (ws) body.workspace_id = ws.value.trim();
      write(API + "providers/" + p.id, "PUT", body).then(function () { say("บันทึกแล้ว (Saved)"); return load(); }).catch(fail);
    });
    key.addEventListener("click", function () { openSecret(p, t); });
    rm.addEventListener("click", function () {
      openSecret(p, t, true);
    });
    test.addEventListener("click", function () {
      result.textContent = "…";
      write(API + "providers/" + p.id + "/test", "POST").then(function (r) {
        result.textContent = (REASON[r.reason] || r.reason) + (r.ms ? " · " + r.ms + " ms" : "");
        result.className = r.ok ? "ok" : "bad";
      }).catch(function (e) { result.textContent = ""; fail(e); });
    });
    del.addEventListener("click", function () {
      write(API + "providers/" + p.id, "DELETE").then(function () { say("ลบแล้ว (Deleted)"); return load(); }).catch(fail);
    });
    return h("div", { class: "card" },
      h("h2", { text: p.id + " · " + p.type_label }),
      h("p", { class: "note", text: "ข้อความลูกค้าจะไปที่: " + t.notice.th }),
      h("p", { class: "muted", text: t.notice.en }),
      h("label", null, en, " เปิดใช้ (Enabled)"),
      h("div", { class: "grid" }, fields),
      h("p", { class: "muted", text: keyLine }),
      save, key, rm, test, del, result);
  }

  function openSecret(p, t, removeOnly) {
    secretFor = { id: p.id, remove: !!removeOnly };
    $("aiSecretTitle").textContent = (removeOnly ? "ลบกุญแจ (Remove key): " : "ตั้งกุญแจ (Set key): ") + p.id;
    $("aiKey").hidden = !!removeOnly;
    $("aiHeadersBox").hidden = !(t && t.needs_base_url) || !!removeOnly;
    $("aiSecret").hidden = false;
  }
  function clearSecret() {
    $("aiKey").value = ""; $("aiHeaders").value = ""; $("aiPw").value = ""; $("aiTotp").value = "";
  }
  function closeSecret() { clearSecret(); secretFor = null; $("aiSecret").hidden = true; $("aiKey").hidden = false; }
  function parseHeaders(text) {
    var out = {}, lines = String(text || "").split("\n");
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (!l) continue;
      var k = l.indexOf(":");
      if (k < 1) return null;
      out[l.slice(0, k).trim()] = l.slice(k + 1).trim();
    }
    return out;
  }
  function saveSecret() {
    if (!secretFor) return;
    var f = secretFor;
    var body = { password: $("aiPw").value, totp: $("aiTotp").value.trim() };
    var path = API + "providers/" + f.id + "/secret";
    if (!f.remove) {
      var k = $("aiKey").value;
      var hd = parseHeaders($("aiHeaders").value);
      if (hd === null) { say(ERR.bad_headers, true); return; }
      if (k) body.key = k;
      if (Object.keys(hd).length) body.headers = hd;
    }
    clearSecret();
    write(path, f.remove ? "DELETE" : "PUT", body).then(function () { closeSecret(); say("บันทึกแล้ว (Saved)"); return load(); }).catch(function (e) { clearSecret(); fail(e); });
  }

  function render() {
    var s = state;
    $("aiAuth").hidden = true; $("aiMaster").hidden = false; $("aiMain").hidden = false;
    var mk = s.master_key === "ok";
    $("aiMasterText").textContent = mk ? "ตั้งกุญแจหลักแล้ว (Master key: OK) — บันทึกกุญแจ AI ได้" :
      "ยังไม่ได้ตั้งกุญแจหลัก SECRETS_KEK บน Worker — ระบบ AI ปิดอยู่ และบันทึกกุญแจไม่ได้ (Master key missing: feature is OFF)";
    $("aiMasterText").className = mk ? "ok" : "bad";
    if (!s.tables_ok) say(ERR.tables_missing, true);
    var list = $("aiProviders");
    list.replaceChildren.apply(list, s.providers.map(providerCard));
    var ty = $("aiAddType");
    ty.replaceChildren.apply(ty, s.types.map(function (t) { var o = h("option", { value: t.id, text: t.label }); return o; }));
    syncAdd();
    var r = s.routes.hoochat_classify;
    var box = $("aiChain");
    var sels = [];
    for (var i = 0; i < 6; i++) {
      var sel = h("select", { "aria-label": "ลำดับที่ " + (i + 1) });
      sel.appendChild(h("option", { value: "", text: "— (ว่าง)" }));
      s.providers.forEach(function (p) { sel.appendChild(h("option", { value: p.id, text: p.id + " · " + p.type_label })); });
      sel.value = r.chain[i] || "";
      sels.push(sel);
    }
    box.replaceChildren.apply(box, sels.map(function (sel, i) { return field("ลำดับที่ " + (i + 1) + (i === 0 ? " (ตอบก่อน)" : ""), sel); }));
    $("aiGlobalCap").value = r.global_daily_cap; $("aiBreakerN").value = r.breaker_n; $("aiBreakerMin").value = r.breaker_minutes;
    $("aiRouteBtn").onclick = function () {
      var chain = sels.map(function (s2) { return s2.value; }).filter(Boolean);
      write(API + "routes/hoochat_classify", "PUT", { chain: chain, global_daily_cap: num($("aiGlobalCap")), breaker_n: num($("aiBreakerN")), breaker_minutes: num($("aiBreakerMin")) })
        .then(function () { say("บันทึกลำดับแล้ว (Saved)"); return load(); }).catch(fail);
    };
  }

  function dash() {
    var days = $("aiDays").value || "7";
    return call(API + "dashboard?days=" + encodeURIComponent(days)).then(function (d) {
      var box = $("aiDash");
      var heads = ["Provider", "เรียก", "ล้มเหลว", "ใช้สำรอง", "Tokens เข้า/ออก", "ประมาณค่าใช้จ่าย USD"].map(function (x) { return h("th", { text: x }); });
      var rows = [h("tr", null)];
      rows[0].append.apply(rows[0], heads);
      d.providers.forEach(function (p) {
        rows.push(h("tr", null, h("td", { text: p.id }), h("td", { text: p.requests }), h("td", { text: p.failures }), h("td", { text: p.fallbacks }),
          h("td", { text: p.in_tokens + " / " + p.out_tokens }), h("td", { text: p.cost_usd.toFixed(4) })));
      });
      rows.push(h("tr", null, h("td", { text: "รวม (Total)" }), h("td", { text: d.totals.requests }), h("td", { text: d.totals.failures }), h("td", { text: d.totals.fallbacks }),
        h("td", { text: "" }), h("td", { text: d.totals.cost_usd.toFixed(4) })));
      var tbl = h("table", null);
      tbl.append.apply(tbl, rows);
      var line = "จำนวนครั้งที่ AI ตอบว่าวิกฤต (Crisis count): " + d.totals.crisis + " · ใช้กฎของเว็บอย่างเดียว (Rules only): " + d.totals.rules_only;
      var sum = h("p", { class: "muted", text: line + " · ช่วง " + d.from + " ถึง " + d.to });
      box.replaceChildren(sum, tbl);
    });
  }

  function load() {
    return call(API + "state").then(function (s) { state = s; render(); return dash(); }).then(function () { if ($("aiStatus").className !== "bad") say("พร้อมใช้งาน (Ready)"); });
  }

  /** the add form shows the URL / workspace field only for the types that need one */
  function syncAdd() {
    var t = typeOf($("aiAddType").value);
    $("aiAddUrlBox").hidden = !(t && t.needs_base_url);
    $("aiAddWsBox").hidden = !(t && t.needs_workspace);
  }

  function init() {
    var days = $("aiDays");
    ["1", "7", "14", "31"].forEach(function (d) { days.appendChild(h("option", { value: d, text: d + " วัน" })); });
    days.value = "7";
    days.addEventListener("change", function () { dash().catch(fail); });
    $("aiSecretSave").addEventListener("click", saveSecret);
    $("aiSecretCancel").addEventListener("click", closeSecret);
    $("aiAddType").addEventListener("change", syncAdd);
    $("aiAddBtn").addEventListener("click", function () {
      var id = $("aiAddId").value.trim().toLowerCase();
      var type = $("aiAddType").value;
      var t = typeOf(type);
      if (!id || !t) return say("กรอกรหัสเรียกและเลือกชนิด", true);
      var body = { type: type, enabled: false, model: "set-model-id", timeout_ms: 2000, price_in: 0, price_out: 0, daily_cap: 0, region_note: "" };
      if (t.needs_base_url) body.base_url = $("aiAddUrl").value.trim();
      if (t.needs_workspace) body.workspace_id = $("aiAddWs").value.trim();
      write(API + "providers/" + id, "PUT", body).then(function () {
        $("aiAddId").value = ""; $("aiAddUrl").value = ""; $("aiAddWs").value = "";
        say("เพิ่มแล้ว: ใส่โมเดล ราคา แล้วตั้งกุญแจ");
        return load();
      }).catch(fail);
    });
    $("aiReauthBtn").addEventListener("click", function () {
      var body = { password: $("aiReauthPw").value, totp: $("aiReauthTotp").value.trim() };
      $("aiReauthPw").value = ""; $("aiReauthTotp").value = "";
      write("/admin/api/reauth", "POST", body).then(function () { say("ยืนยันแล้ว แก้ค่าได้ 5 นาที"); }).catch(fail);
    });
    load().catch(function (e) {
      if (e && e.status === 401) { $("aiAuth").hidden = false; say("ยังไม่ได้เข้าสู่ระบบ (Not signed in)", true); return; }
      fail(e);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
