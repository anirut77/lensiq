/* gate-camera-ui.js — LQGateCameraUI: shows ANPR camera reads on the Gate guard screen (parking.html, village.html). Loaded by
 * parking.js / village.js ONLY when window.LENSIQ_GATE_CAMERA === true (off by default; docs/GATE-CAMERA.md). Needs gate-camera.js.
 *   attach(kit, {mount, url, staleSec=10, pollMs=1000, fetch, now, T, noTimer}) -> {feed(ev), poll(), statusEl, off}
 * The feed address must be a path on this site (same origin, e.g. "/gate-camera/events" served by the LAN site receiver): the
 * pages' CSP (connect-src 'self') is unchanged and nothing is sent anywhere. A camera read only fills the confirm panel
 * (conf 0, source "camera"); the guard confirms or types the plate; manual opening stays available. Stale, unreadable or
 * missing events show a "check by eye" message and fill nothing.
 */
(function (root) {
  "use strict";
  const W = /** @type {any} */ (root);
  const SAME_ORIGIN_PATH = /^\/(?!\/)[^\s\\]*$/;

  function attach(kit, o = {}) {
    const GC = o.GC || W.LQGateCamera;
    const T = o.T || ((k, th, v) => (W.LQI18N ? W.LQI18N.tf(k, th, v) : th.replace(/\{(\w+)\}/g, (m, x) => (v && x in v ? String(v[x]) : m))));
    const now = o.now || (() => Date.now());
    const doFetch = o.fetch || ((u, init) => W.fetch(u, init));
    const cfg = (kit && kit.cfg && kit.cfg().camera) || {};
    const url = String(o.url != null ? o.url : cfg.url || "");
    const staleSec = Math.max(1, +(o.staleSec || cfg.staleSec || 10));
    const statusEl = W.document.createElement("p");
    statusEl.className = "gk-camfeed"; statusEl.id = "gkCamFeed"; statusEl.setAttribute("role", "status"); statusEl.setAttribute("aria-live", "polite");
    if (o.mount && o.mount.prepend) o.mount.prepend(statusEl);
    const say = (kind, text) => { statusEl.textContent = text; statusEl.dataset.kind = kind; };
    const api = { statusEl, off: false, feed, poll, stop() { if (timer) W.clearInterval(timer); timer = 0; } };
    let timer = 0, since = 0;
    const seen = new Set();
    if (!SAME_ORIGIN_PATH.test(url)) {
      api.off = true;
      say("err", T("gc.st.url", "ที่อยู่ข้อมูลกล้องต้องเป็นหน้าในเว็บนี้ (ตัวรับในวง LAN) — อ่านป้ายและพิมพ์เองไปก่อน"));
      return api;
    }
    say("", T("gc.st.wait", "รอข้อมูลจากกล้องทะเบียน — อ่านป้ายและพิมพ์เองได้ตลอด"));

    /** one normalised event -> confirm panel, or a manual-check message. Returns true when the read was offered. */
    function feed(ev) {
      if (!ev || !ev.id || seen.has(ev.id)) return false;
      seen.add(ev.id);
      if (seen.size > 500) seen.delete(seen.values().next().value);
      const read = GC.toLaneRead(ev, { now: now(), staleSec });
      if (!read) { say("warn", T("gc.st.manual", "ข้อมูลจากกล้องเก่าเกินไปหรืออ่านไม่ได้ — ตรวจป้ายด้วยตาและพิมพ์เอง")); return false; }
      const cur = kit.lane && kit.lane.read;
      if (cur && !cur.done) { say("warn", T("gc.st.busy", "มีป้ายที่รอยืนยันอยู่ — จัดการคันนี้ก่อน แล้วกล้องจะเสนอคันถัดไป")); return false; }
      kit.setRead(read);
      say("ok", T("gc.st.read", "กล้องทะเบียนเสนอ {p} — ตรวจกับป้ายจริงแล้วยืนยัน", { p: read.line1 }));
      return true;
    }
    async function poll() {
      try {
        const r = await doFetch(url + (since ? (url.includes("?") ? "&" : "?") + "since=" + since : ""), { cache: "no-store", credentials: "same-origin" });
        if (!r || !r.ok) throw new Error("feed " + (r ? r.status : 0));
        const j = await r.json();
        const list = (j && Array.isArray(j.events) ? j.events : []).slice().sort((a, b) => (a.receivedAt || 0) - (b.receivedAt || 0));
        for (const ev of list) { if (ev && ev.receivedAt > since) since = ev.receivedAt; feed(ev); }
        return true;
      } catch {
        say("err", T("gc.st.down", "ไม่ได้รับข้อมูลจากกล้อง — อ่านป้ายและพิมพ์เอง ปุ่มเปิดไม้กั้นยังใช้ได้ตามปกติ"));
        return false;
      }
    }
    if (!o.noTimer) timer = W.setInterval(() => { poll(); }, Math.max(500, +(o.pollMs || cfg.pollMs || 1000)));
    return api;
  }
  W.LQGateCameraUI = { attach };
})(typeof self !== "undefined" ? self : this);
