/* lensiq-camera.js — LQCam: one camera factory (the primitive), a multi-camera hub on top of it, and one inference scheduler.
 * Browser: window.LQCam · Node: module.exports (pure helpers + createScheduler; DOM parts are guarded by typeof document).
 * Privacy: nothing here stores or sends images. Persisted keys hold only device ids/labels, names, roles and numbers.
 *
 * PURE HELPERS (Node-testable)
 *   fallbackChain({deviceId, facing, ideal:{width,height}, frameRate}) -> constraint objects (video part of getUserMedia)
 *     [ {deviceId:{exact}, ...ideal}, {facingMode:{ideal:facing}, ...ideal}, {...ideal}, true ]
 *     no deviceId -> no step 1 · no facing -> no step 2 · no ideal/frameRate -> no step 3 (it would equal `true`).
 *     ideal/frameRate are expanded to {width:{ideal}, height:{ideal}, frameRate:{ideal}}.
 *     ideal may be a LADDER [{width,height}, ...] (highest first, e.g. 3840x2160, 1920x1080, 1280x720): with a deviceId,
 *     step 1 is tried at EVERY rung first (the chosen camera is walked down the whole ladder before any other camera
 *     may be opened); then steps 2-3 are repeated per rung in that order, then `true`. One ideal (every other page) gives
 *     exactly the four steps above. "ideal" never fails for being too high (the browser gives the closest mode), so a
 *     lower rung is reached only when a step throws: overconstrained / notfound, or busy (a camera that cannot start at
 *     that size) while a lower rung is left. The page reads what arrived from video.videoWidth.
 *   errorKind(err) -> 'denied'|'insecure'|'busy'|'notfound'|'overconstrained'|'unknown'
 *   errorText(err) -> message in the current language (Thai default; zh via LQI18N keys cam.err.*; also handles CapacityError / DuplicateCamera / NoFreeCamera / Ended)
 *   logError(err) -> console.info for a refused permission (the user's choice, already shown in words), console.error otherwise
 *   parseCams(json|object) -> {v:1, cams:[{slot, deviceId, label, name, role}]}   tolerant: garbage -> {v:1, cams:[]}
 *   serializeCams(state|cams[]) -> string
 *   nextSlot(cams) -> 'c1'..'c4' | null
 *   pickNext(entries:[{key, enabled, vt, weight}]) -> key|null    min virtual time among enabled; ties by key
 *   mapSeatToImage(seatSide, cameraFacesOccupants=true) -> 'imageLeft'|'imageRight'|'largest'   ('right', true) -> 'imageLeft'
 *   readCapacity(storage, now) / writeCapacity(storage, maxLive, now) -> "lq-camcap" = {v:1, maxLive, at} (decrease-only; expires after 7 days)
 *
 * DOM
 *   listCameras() -> Promise<[{deviceId, groupId, label, facing:'user'|'environment'|null}]>
 *     labels/ids may be empty before permission: start() a camera first, then list again.
 *   create(video, opts) -> Cam
 *     opts = {facing='user', ideal=null, frameRate?, mirror='auto' (auto = facing==='user'), torch=false, persistKey=null,
 *             autoPause=true, strictDevice=false, onChange?(cam, ev), onError?(cam, err)}
 *     strictDevice: when a deviceId is requested only that device is tried (ideal, then 640x480@15) — used by the hub so a
 *       missing device is never silently replaced by another (duplicate) camera.
 *     ev.type in 'started'|'stopped'|'paused'|'resumed'|'devices'|'ended'|'muted'|'unmuted'|'error'
 *       |'offline' {since} |'retry' {n, delayMs} |'reconnected' {since, ms}   (round 10, see reconnect below)
 *     opts.reconnect (default true, or a function -> bool asked each time): a track that ENDS by itself (unplugged,
 *       driver crash, OS took the camera) is reopened with exponential backoff 1 s, 2 s, 4 s … capped at 30 s, until it
 *       works or the page stops/destroys the camera. cam.offlineSince (ms) while it is down; cam.offlineLog = last 50
 *       [{from, to}] outages (numbers only). offlineBadge(cam, container) shows "camera offline since HH:MM" in the page.
 *     cam.listen(fn(cam, ev)) -> unsubscribe: extra listeners besides opts.onChange.
 *     Cam = {video, start(deviceId?) -> Promise<MediaStream>, stop(), pause(), resume(), flip(), setTorch(on) -> Promise<boolean>,
 *            attach(container) (flip button + <select>, hidden when <2 devices), refreshDevices(), destroy(),
 *            get active, paused, deviceId, label, facing, mirrored, torchSupported, stream, devices; lastError}
 *     Rules: start() stops the previous stream first; walks fallbackChain on overconstrained/notfound/busy (busy only on a
 *       deviceId step); denied/insecure abort at once. persistKey stores {deviceId,label} (old plain-string ids are read too);
 *       a stored deviceId that no longer exists is re-matched by label. Track 'ended'/'mute' surface as events.
 *       autoPause: visibilitychange/pagehide pause, visible/pageshow resume — only if it was active.
 *       The video element gets muted + playsinline. Mirroring is NOT applied to the element: pages read cam.mirrored.
 *   createHub({ns, max=4, grid, tile?(cam)->HTMLElement, facing='environment', idealOne={1280x720}, idealMany={640x480},
 *              frameRateMany=15, probeMs=800, onChange?(hub, ev)}) -> Hub
 *     Hub = {cams, capacity, add({deviceId?, name?, role?}) -> Promise<HubCam>, remove(slot), restore() -> Promise<HubCam[]>,
 *            cam(slot), rename(slot,name), setRole(slot,role), startAll(), stopAll(), save(), resetCapacity(), destroy()}
 *     HubCam = Cam & {slot, name, role, tile, overlay:<canvas>, status:'idle'|'starting'|'live'|'paused'|'error', settings,
 *                     saveSettings(), lastInferAt, inferMsEma, intervalMsEma, frames, noteInfer(t0, ms)}
 *     Keys: `${ns}-cams` = serializeCams · `${ns}-cam-${slot}` = page settings JSON · 'lq-camcap' = {v:1,maxLive,at} (global).
 *     add(): duplicate deviceId -> Error 'DuplicateCamera'; no unused device -> Error 'NoFreeCamera'; at max or at a known
 *       capacity -> Error 'CapacityError' (.max). Capacity is PROVEN only when an EARLIER live track ends or mutes within
 *       probeMs of opening the new one: the new stream is stopped, earlier cameras are restarted explicitly, lq-camcap is
 *       lowered and 'CapacityError' (.max) is thrown. NotReadable on the new device is a device error (capacity untouched).
 *       With >= 2 cams every cam is re-applied with idealMany@frameRateMany (applyConstraints, restart on failure).
 *   createScheduler({targetHz=10, maxBusy=0.7}) -> {add(key, fn, {weight=1, cam?}), remove, setEnabled, start, stop,
 *              setTargetHz, stats() -> {[key]:{hz, ms, n, err}}}
 *     One setTimeout loop, one busy flag. next delay = max(1000/targetHz - elapsed, elapsed*(1/maxBusy-1)).
 *     Virtual time is turn-based: vt[key] += 1/weight per run, so equal weights get equal turns (per-camera Hz stays
 *     equal even when one camera's frames cost more); weight 2 gets twice the turns. With opts.cam the scheduler
 *     calls cam.noteInfer(t0, ms) to keep lastInferAt / inferMsEma / intervalMsEma / frames current.
 */
(function (root) {
  "use strict";
  // camera guard loader (owner entry 161, 2026-12-16): lensiq-camguard.js is loaded on demand only: at load in an in-app browser
  // (LINE / Facebook / Messenger / Instagram / TikTok; also when that webview has no navigator.mediaDevices) and after a
  // "no camera" / "camera in use" failure. Same loader in lensiq-camhelp.js (pages without LQCam).
  const camGuard = (/** @type {string} */ kind) => {
    if (typeof document === "undefined" || (kind && root.LQDemo && root.LQDemo.on)) return;
    const G = root.LQCamGuard;
    if (G) { if (kind) G.showError(kind); return; }
    if (kind) root.__lqCamGuardErr = kind;
    if (root.__lqCamGuardLoading) return;
    root.__lqCamGuardLoading = 1;
    const s = document.createElement("script"); s.src = "lensiq-camguard.js?v=1"; (document.head || document.documentElement).appendChild(s);
  };
  const camGuardOk = () => { root.__lqCamGuardErr = ""; if (root.LQCamGuard) root.LQCamGuard.clearError(); };
  if (typeof navigator !== "undefined" && /\bLine\/\d|FBAN\/|FBAV\/|FB_IAB|FB4A|FBIOS|Instagram|Messenger|Orca-Android|TikTok|musical_ly|BytedanceWebview/i
    .test(navigator.userAgent || "")) camGuard("");
  // camera help stub (owner input 2026-11-16, iPhone): lensiq-camhelp.js (the "how to allow the camera" link) is loaded only after
  // a refused camera, to stay inside the pages' speed budgets; this stub notes the notices on the page before each request
  if (typeof document !== "undefined" && typeof navigator !== "undefined" && navigator.mediaDevices
    && typeof navigator.mediaDevices.getUserMedia === "function" && !(/** @type {any} */ (navigator.mediaDevices)).__lqHelpStub) {
    const md = /** @type {any} */ (navigator.mediaDevices), gum = md.getUserMedia;
    const RX = [[/กล้อง/, /อนุญาต|สิทธิ์|ถูกปฏิเสธ/], [/camera/i, /permission|allow|denied|blocked/i], [/摄像头|相机|镜头/, /权限|允许|拒绝/]];
    const snap = () => { const m = new Map(); if (document.body) for (const el of document.body.querySelectorAll("*")) {
      const t = el.textContent || ""; if (t.length <= 3000 && RX.some(p => p[0].test(t) && p[1].test(t))) m.set(el, t); } return m; };
    md.__lqHelpStub = 1;
    md.getUserMedia = function (c) {
      const H = root.LQCamHelp;
      if (!(H && H.denied())) { const m = snap(); root.__lqCamBefore = m; if (H) H.setBefore(m); }
      return Promise.resolve(gum.call(md, c)).then(s => { if (root.LQCamHelp) root.LQCamHelp.allowed(); camGuardOk(); return s; }, e => {
        const n = (e && e.name) || "";
        if (/^(NotFoundError|DevicesNotFoundError)$/.test(n)) camGuard("notfound");
        else if (/^(NotReadableError|TrackStartError|AbortError)$/.test(n)) camGuard("busy");
        if (/^(NotAllowedError|PermissionDeniedError|SecurityError)$/.test((e && e.name) || "") && !(root.LQDemo && root.LQDemo.on)) {
          if (root.LQCamHelp) root.LQCamHelp.refused();
          else if (!root.__lqCamHelpLoading) {
            root.__lqCamHelpLoading = 1;
            const s = document.createElement("script"); s.src = "lensiq-camhelp.js?v=3"; (document.head || document.documentElement).appendChild(s);
          }
        }
        throw e;
      });
    };
  }
  const hasDOM = typeof document !== "undefined";
  /* crash guard (lensiq-crashguard.js, when the page loads it): a live camera counts as heavy work; after a crash restart
     (LQCrashGuard.lite) every camera is asked for at most 640 px wide */
  const guard = () => (hasDOM && root && /** @type {any} */ (root).LQCrashGuard) || null;
  let camSeq = 0;
  const SLOTS = ["c1", "c2", "c3", "c4"];
  const CAP_KEY = "lq-camcap";
  const BACK = /back|rear|environment|world|หลัง/i, FRONT = /front|user|facetime|face|หน้า/i;

  // ================= pure helpers =================
  function idealC(ideal, frameRate) {
    const c = {};
    if (ideal && ideal.width) c.width = { ideal: ideal.width };
    if (ideal && ideal.height) c.height = { ideal: ideal.height };
    if (frameRate) c.frameRate = { ideal: frameRate };
    return c;
  }
  /** @param {LQCamChainOpts} [o] */
  function fallbackChain({ deviceId, facing, ideal, frameRate } = {}) {
    const steps = [], rungs = idealRungs(ideal);
    // the chosen device at every rung first: a camera that cannot start at 4K is tried at 1080p / 720p before another camera is
    if (deviceId) for (const rung of rungs) steps.push({ deviceId: { exact: deviceId }, ...idealC(rung, frameRate) });
    for (const rung of rungs) {
      const base = idealC(rung, frameRate);
      if (facing) steps.push({ facingMode: { ideal: facing }, ...base });
      if (Object.keys(base).length) steps.push({ ...base });
    }
    steps.push(true);
    return steps;
  }
  /** ideal -> the rungs to try in order: a ladder array (entries without a width and height dropped) or the one ideal
   * @param {any} ideal @returns {any[]} */
  function idealRungs(ideal) {
    if (!Array.isArray(ideal)) return [ideal];
    const r = ideal.filter(x => x && x.width > 0 && x.height > 0);
    return r.length ? r : [null];
  }
  /** is a lower-resolution step left after steps[i]? (a "busy" failure at a high rung then moves down instead of aborting)
   * @param {any[]} steps @param {number} i */
  function lowerRungLeft(steps, i) {
    const w = (/** @type {any} */ s) => (s && typeof s === "object" && s.width && s.width.ideal) || 0;
    return w(steps[i]) > 0 && steps.slice(i + 1).some(s => w(s) > 0 && w(s) < w(steps[i]));
  }
  function errorKind(err) {
    const n = (err && err.name) || "";
    if (/^(NotAllowedError|PermissionDeniedError|SecurityError)$/.test(n)) return "denied";
    if (n === "Insecure") return "insecure";
    if (/^(NotReadableError|TrackStartError|AbortError)$/.test(n)) return "busy";
    if (/^(NotFoundError|DevicesNotFoundError)$/.test(n)) return "notfound";
    if (/^(OverconstrainedError|ConstraintNotSatisfiedError)$/.test(n)) return "overconstrained";
    return "unknown";
  }
  // ข้อความภาษาไทยเป็นค่าเริ่มต้น ; ภาษาจีนผ่าน LQI18N (คีย์ cam.err.*) เมื่อหน้าโหลด lensiq-i18n.js — Node/ไม่มี LQI18N = ไทย
  const ERR_TH = {
    capacity: "อุปกรณ์นี้เปิดกล้องพร้อมกันได้สูงสุด {max} ตัว — มือถือส่วนใหญ่เปิดได้ทีละกล้อง ใช้ 1 เครื่องต่อ 1 จุด",
    duplicate: "กล้องนี้ถูกเพิ่มไว้แล้ว",
    nofree: "ไม่มีกล้องว่างให้เพิ่ม — ทุกกล้องที่พบถูกใช้งานอยู่แล้ว",
    ended: "กล้องหลุดการเชื่อมต่อหรือถูกปิด",
    denied: "ไม่ได้รับอนุญาตให้ใช้กล้อง กรุณาอนุญาตในการตั้งค่าเบราว์เซอร์",
    insecure: "บนมือถือต้องเปิดผ่าน https:// — ดูวิธีในหน้า ระบบทั้งหมด",
    busy: "กล้องนี้ถูกใช้งานอยู่ หรือแบนด์วิธ USB ไม่พอ",
    notfound: "ไม่พบกล้องในเครื่องนี้",
    overconstrained: "กล้องไม่รองรับความละเอียดที่ขอ",
    unknown: "เปิดกล้องไม่สำเร็จ"
  };
  const ERR_ZH = {
    capacity: "此设备最多可同时打开 {max} 个摄像头 — 大多数手机一次只能打开一个摄像头，请每个点位使用 1 台设备",
    duplicate: "此摄像头已添加",
    nofree: "没有可添加的空闲摄像头 — 找到的摄像头都已在使用中",
    ended: "摄像头已断开连接或被关闭",
    denied: "未获得摄像头使用权限，请在浏览器设置中允许",
    insecure: "在手机上必须通过 https:// 打开 — 方法见“全部系统”页面",
    busy: "此摄像头正被占用，或 USB 带宽不足",
    notfound: "本设备上未找到摄像头",
    overconstrained: "摄像头不支持所请求的分辨率",
    unknown: "打开摄像头失败"
  };
  const ERR_EN = {
    capacity: "This device can run up to {max} cameras at once — most phones run one camera at a time, so use 1 device per location",
    duplicate: "This camera has already been added",
    nofree: "No free camera to add — all detected cameras are already in use",
    ended: "Camera disconnected or turned off",
    denied: "Camera permission denied. Please allow it in your browser settings",
    insecure: "On a phone, open the page through https:// — see how on the All systems page",
    busy: "This camera is in use, or the USB bandwidth is not enough",
    notfound: "No camera found on this device",
    overconstrained: "The camera does not support the requested resolution",
    unknown: "Could not start camera"
  };
  /* camera picker of attach() (flip button, <select>, unnamed devices) */
  const UI_TH = { back: "ใช้กล้องหลัง", front: "ใช้กล้องหน้า", pick: "เลือกกล้อง", camN: "กล้อง {n}" };
  const UI_ZH = { back: "使用后置摄像头", front: "使用前置摄像头", pick: "选择摄像头", camN: "摄像头 {n}" };
  const UI_EN = { back: "Use rear camera", front: "Use front camera", pick: "Select camera", camN: "Camera {n}" };
  if (typeof window !== "undefined") {
    const zh = {}, en = {};
    for (const k in ERR_ZH) zh["cam.err." + k] = ERR_ZH[k];
    for (const k in ERR_EN) en["cam.err." + k] = ERR_EN[k];
    for (const k in UI_ZH) zh["cam.ui." + k] = UI_ZH[k];
    for (const k in UI_EN) en["cam.ui." + k] = UI_EN[k];
    (window.LQI18N_Q = window.LQI18N_Q || []).push({ zh, en });
  }
  /* Pages with the run-time translator (lensiq-i18n-rt.js: window.LQI18N_RTX) keep getting exactly what they got before
     these keys existed: Thai picker text and Thai English-mode errors, which that translator turns into zh / en itself.
     Pages without it (the Exam pages) get the text in the current language from the keys above. */
  const txt = (ns, TH, k, vars) => {
    const I = typeof window !== "undefined" && window.LQI18N, rt = typeof window !== "undefined" && !!window.LQI18N_RTX;
    if (I && typeof I.tf === "function" && !(rt && (ns === "cam.ui." || String(I.lang) === "en"))) return I.tf(ns + k, TH[k], vars);
    return TH[k].replace(/\{(\w+)\}/g, (m, x) => (vars && vars[x] != null ? vars[x] : m));
  };
  const errT = (k, vars) => txt("cam.err.", ERR_TH, k, vars);
  const uiT = (k, vars) => txt("cam.ui.", UI_TH, k, vars);
  function errorText(err) {
    const n = (err && err.name) || "";
    if (n === "CapacityError") return errT("capacity", { max: err.max || 1 });
    if (n === "DuplicateCamera") return errT("duplicate");
    if (n === "NoFreeCamera") return errT("nofree");
    if (n === "Ended") return errT("ended");
    return errT(errorKind(err));
  }
  const str = (v, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
  function parseCams(json) {
    let o = json;
    if (typeof json === "string") { try { o = JSON.parse(json); } catch { o = null; } }
    const out = { v: 1, cams: [] };
    const list = Array.isArray(o) ? o : o && typeof o === "object" && Array.isArray(o.cams) ? o.cams : [];
    const used = new Set();
    for (const c of list) {
      if (!c || typeof c !== "object" || !SLOTS.includes(c.slot) || used.has(c.slot)) continue;
      used.add(c.slot);
      out.cams.push({ slot: c.slot, deviceId: str(c.deviceId, 512), label: str(c.label), name: str(c.name, 60), role: str(c.role, 20) || "both" });
    }
    out.cams.sort((a, b) => a.slot.localeCompare(b.slot));
    return out;
  }
  function serializeCams(state) {
    const cams = Array.isArray(state) ? state : (state && state.cams) || [];
    return JSON.stringify(parseCams({ v: 1, cams: cams.map(c => ({ slot: c.slot, deviceId: c.deviceId, label: c.label, name: c.name, role: c.role })) }));
  }
  function nextSlot(cams) {
    const used = new Set((cams || []).map(c => c && c.slot));
    return SLOTS.find(s => !used.has(s)) || null;
  }
  function pickNext(entries) {
    let best = null;
    for (const e of entries || []) {
      if (!e || e.enabled === false) continue;
      if (!best || e.vt < best.vt || (e.vt === best.vt && String(e.key) < String(best.key))) best = e;
    }
    return best ? best.key : null;
  }
  function mapSeatToImage(seatSide, cameraFacesOccupants = true) {
    if (seatSide !== "right" && seatSide !== "left") return "largest";
    const left = seatSide === "right";
    return (cameraFacesOccupants ? left : !left) ? "imageLeft" : "imageRight";
  }
  // a proven limit expires after CAP_TTL_MS (new camera plugged in, browser update...) and is then probed again
  const CAP_TTL_MS = 7 * 864e5;
  function readCapacity(storage, now = Date.now()) {
    try {
      const o = JSON.parse(storage.getItem(CAP_KEY));
      if (!(o && o.v === 1 && Number.isInteger(o.maxLive) && o.maxLive >= 1)) return null;
      if (Number.isFinite(o.at) && now - o.at > CAP_TTL_MS) return null;
      return o.maxLive;
    } catch { return null; }
  }
  function writeCapacity(storage, maxLive, now = Date.now()) {
    const cur = readCapacity(storage, now);
    const v = Math.max(1, cur == null ? maxLive : Math.min(cur, maxLive));
    try { storage.setItem(CAP_KEY, JSON.stringify({ v: 1, maxLive: v, at: now })); } catch { /* storage full */ }
    return v;
  }

  // ================= scheduler (no DOM needed) =================
  function createScheduler({ targetHz = 10, maxBusy = 0.7 } = {}) {
    const E = new Map(); // key -> {key, fn, weight, enabled, vt, n, err, ms, times:[], cam}
    let timer = null, running = false, busy = false, hz = targetHz;
    const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
    const minVt = () => { let m = Infinity; for (const e of E.values()) if (e.enabled && e.vt < m) m = e.vt; return m === Infinity ? 0 : m; };
    function schedule(d) { if (running) { clearTimeout(timer); timer = setTimeout(tick, Math.max(0, d)); } }
    async function tick() {
      timer = null;
      if (!running || busy) return;
      const key = pickNext([...E.values()]);
      if (key == null) return schedule(1000 / hz);
      const e = E.get(key);
      busy = true;
      const t0 = now();
      try { await e.fn(); } catch (err) { e.err++; console.warn("scheduler", key, err); }
      const elapsed = now() - t0;
      busy = false;
      e.vt += 1 / (e.weight > 0 ? e.weight : 1);
      e.n++; e.ms = e.n === 1 ? elapsed : e.ms * 0.8 + elapsed * 0.2;
      const t1 = now(); e.times.push(t1); while (e.times.length && t1 - e.times[0] > 2000) e.times.shift();
      if (e.cam && typeof e.cam.noteInfer === "function") { try { e.cam.noteInfer(t0, elapsed); } catch { /* ignore */ } }
      schedule(Math.max(1000 / hz - elapsed, elapsed * (1 / maxBusy - 1)));
    }
    return {
      add(key, fn, { weight = 1, cam = null } = {}) {
        const prev = E.get(key);
        E.set(key, { key, fn, weight, enabled: prev ? prev.enabled : true, vt: prev ? prev.vt : minVt(), n: prev ? prev.n : 0, err: prev ? prev.err : 0, ms: prev ? prev.ms : 0, times: prev ? prev.times : [], cam });
        if (running && !timer && !busy) schedule(0);
      },
      remove(key) { E.delete(key); },
      setEnabled(key, on) {
        const e = E.get(key); if (!e) return;
        if (on && !e.enabled) { e.enabled = true; e.vt = Math.max(e.vt, minVt()); }
        else if (!on) e.enabled = false;
      },
      start() { if (running) return; running = true; schedule(0); },
      stop() { running = false; clearTimeout(timer); timer = null; },
      setTargetHz(h) { if (h > 0) hz = h; },
      get running() { return running; },
      stats() {
        const o = {}, t = now();
        for (const e of E.values()) {
          const ts = e.times.filter(x => t - x <= 2000);
          const span = ts.length > 1 ? (ts[ts.length - 1] - ts[0]) / 1000 : 0;
          o[e.key] = { hz: span > 0 ? Math.round(((ts.length - 1) / span) * 10) / 10 : 0, ms: Math.round(e.ms * 10) / 10, n: e.n, err: e.err };
        }
        return o;
      }
    };
  }

  // ================= DOM: single camera =================
  const facingOf = (label, fallback = null) => (BACK.test(label || "") ? "environment" : FRONT.test(label || "") ? "user" : fallback);
  async function listCameras() {
    if (!hasDOM || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return [];
    let all = [];
    try { all = await navigator.mediaDevices.enumerateDevices(); } catch { return []; }
    return all.filter(d => d.kind === "videoinput").map(d => ({ deviceId: d.deviceId, groupId: d.groupId, label: d.label, facing: facingOf(d.label) }));
  }
  const named = (name, msg, extra) => Object.assign(new Error(msg || name), { name }, extra || {});
  const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
  const lsDel = k => { try { localStorage.removeItem(k); } catch { /* ignore */ } };
  function readPersist(key) {
    const raw = lsGet(key); if (!raw) return null;
    let v; try { v = JSON.parse(raw); } catch { v = raw; }
    if (typeof v === "string") return v ? { deviceId: v, label: "" } : null;
    if (v && typeof v === "object" && typeof v.deviceId === "string") return { deviceId: v.deviceId, label: str(v.label) };
    return null;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /** @param {LQCamOptions} [o] */
  function create(video, o = {}) {
    const opt = { facing: "user", ideal: null, frameRate: undefined, mirror: "auto", torch: false, persistKey: null, autoPause: true, strictDevice: false, ...o };
    let stream = null, deviceId = "", label = "", facing = opt.facing, devices = [], paused = false, autoResume = false;
    let torchSupported = false, torchOn = false, destroyed = false, gen = 0;
    const uis = [], offs = [], listeners = new Set();
    let offlineSince = null, retryTimer = 0, retryN = 0;
    const offlineLog = [];
    const camId = "cam" + (++camSeq);
    const heavy = on => { const g = guard(); if (g) { try { on ? g.begin(camId) : g.end(camId); } catch { /* guard is optional */ } } };
    const emit = (type, extra) => {
      const ev = { type, ...(extra || {}) };
      try { opt.onChange && opt.onChange(api, ev); } catch (e) { console.error(e); }
      for (const fn of [...listeners]) { try { fn(api, ev); } catch (e) { console.error(e); } }
    };
    const wantReconnect = () => !destroyed && opt.reconnect !== false && (typeof opt.reconnect !== "function" || !!opt.reconnect());
    function clearRetry() { if (retryTimer) clearTimeout(retryTimer); retryTimer = 0; }
    function scheduleReconnect() {
      clearRetry();
      if (!wantReconnect() || offlineSince == null) return;
      const delayMs = Math.min(30000, 1000 * Math.pow(2, Math.min(5, retryN)));
      emit("retry", { n: retryN + 1, delayMs, since: offlineSince });
      retryTimer = setTimeout(async () => {
        retryTimer = 0; retryN++;
        if (!wantReconnect() || offlineSince == null || stream) return;
        try { await start(deviceId || ""); }
        catch { /* still down: try again later */ }
        if (offlineSince != null && !stream) scheduleReconnect();
      }, delayMs);
    }
    function wentOffline() {
      if (offlineSince == null) { offlineSince = Date.now(); retryN = 0; }
      emit("offline", { since: offlineSince });
      scheduleReconnect();
    }
    function backOnline() {
      if (offlineSince == null) return;
      const since = offlineSince, now = Date.now();
      offlineLog.push({ from: since, to: now }); if (offlineLog.length > 50) offlineLog.shift();
      offlineSince = null; retryN = 0; clearRetry();
      emit("reconnected", { since, ms: now - since });
    }
    const fail = err => { api.lastError = err; emit("error", { error: err }); try { opt.onError && opt.onError(api, err); } catch (e) { console.error(e); } };
    const on = (t, ev, fn, o2) => { t.addEventListener(ev, fn, o2); offs.push(() => t.removeEventListener(ev, fn, o2)); };

    function halt() {
      gen++;
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = null;
      heavy(false);
      if (video && video.srcObject) video.srcObject = null;
    }
    function chainFor(id, face) {
      const g = guard();
      const ideal = g && g.lite && typeof g.liteIdeal === "function" ? g.liteIdeal(opt.ideal) : opt.ideal;
      const want = { deviceId: id, facing: face, ideal, frameRate: opt.frameRate };
      if (id && opt.strictDevice) {
        return idealRungs(ideal).map(r => ({ deviceId: { exact: id }, ...idealC(r, opt.frameRate) })).concat([{ deviceId: { exact: id }, ...idealC({ width: 640, height: 480 }, 15) }]);
      }
      return fallbackChain(want);
    }
    async function open(id, face) {
      const steps = /** @type {MediaTrackConstraints[]} */ (chainFor(id, face));
      let last = null;
      for (let i = 0; i < steps.length; i++) {
        const v = steps[i];
        try { return await navigator.mediaDevices.getUserMedia({ video: v, audio: false }); }
        catch (e) {
          last = e;
          const k = errorKind(e), devStep = v && typeof v === "object" && v.deviceId;
          if (k === "denied" || k === "insecure") throw e;
          if (k === "overconstrained" || k === "notfound") continue;
          if (k === "busy" && (devStep || lowerRungLeft(steps, i))) continue;
          throw e;
        }
      }
      throw last || named("NotFoundError");
    }
    async function resolveStored() {
      const p = opt.persistKey ? readPersist(opt.persistKey) : null;
      if (!p) return "";
      const list = await listCameras();
      if (!list.length || list.every(d => !d.deviceId)) return p.deviceId;
      if (list.some(d => d.deviceId === p.deviceId)) return p.deviceId;
      const m = p.label && list.find(d => d.label === p.label);
      return m ? m.deviceId : "";
    }
    /** @param {string} [id] @param {{ face?: string }} [o] */
    async function start(id, { face } = {}) {
      if (destroyed) throw named("InvalidStateError", "camera destroyed");
      if (!hasDOM || !root.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const e = named("Insecure", "insecure context"); api.lastError = e; throw e;
      }
      halt();
      const my = gen;
      paused = false;
      const want = id || (face ? "" : await resolveStored());
      let s;
      try { s = await open(want, face || facing || opt.facing); }
      catch (e) { api.lastError = e; emit("error", { error: e }); throw e; }
      if (my !== gen || destroyed) { s.getTracks().forEach(t => t.stop()); throw named("AbortError", "superseded"); }
      stream = s; api.lastError = null; heavy(true);
      const tr = s.getVideoTracks()[0];
      const st = (tr && tr.getSettings && tr.getSettings()) || {};
      deviceId = st.deviceId || want || "";
      label = (tr && tr.label) || "";
      facing = st.facingMode || facingOf(label) || face || (id ? opt.facing : facing || opt.facing);
      if (tr) {
        const onEnd = () => {
          if (stream !== s) return;
          stream = null; heavy(false); const e = named("Ended", "track ended"); api.lastError = e;
          // offlineSince is set before "ended" is emitted, so listeners can tell "reconnecting" from "gone for good"
          const rc = wantReconnect(); if (rc && offlineSince == null) { offlineSince = Date.now(); retryN = 0; }
          emit("ended", { error: e, reconnecting: rc });
          if (rc) wentOffline();
        };
        tr.addEventListener("ended", onEnd);
        tr.addEventListener("mute", () => { if (stream === s) emit("muted"); });
        tr.addEventListener("unmute", () => { if (stream === s) emit("unmuted"); });
      }
      try {
        const caps = tr && tr.getCapabilities ? tr.getCapabilities() : {};
        torchSupported = !!(caps && caps.torch);
      } catch { torchSupported = false; }
      video.muted = true; video.playsInline = true; video.autoplay = true;
      video.setAttribute("playsinline", ""); video.setAttribute("muted", "");
      video.srcObject = s;
      // play() settles only when a frame arrives: a camera that opens but sends nothing (seen on Linux WebKit; a stalled
      // phone camera) must not hang start() for ever. Wait at most 4 s, like the metadata wait below.
      let playT = 0, noFrame = false;
      try { await Promise.race([video.play(), new Promise(r => { playT = setTimeout(() => { noFrame = true; r(); }, 4000); })]); }
      catch (e) { if (e.name !== "AbortError") throw e; }
      finally { clearTimeout(playT); }
      if (!video.videoWidth && !noFrame) await new Promise(r => { const t = setTimeout(r, 4000); video.addEventListener("loadedmetadata", () => { clearTimeout(t); r(); }, { once: true }); });
      if (my !== gen) throw named("AbortError", "superseded");
      if (opt.persistKey && deviceId) lsSet(opt.persistKey, JSON.stringify({ deviceId, label }));
      if (opt.torch && torchSupported) { torchOn = false; await setTorch(true); }
      emit("started", { deviceId, label });
      backOnline();
      refreshDevices();
      return s;
    }
    async function setTorch(onOff) {
      const tr = stream && stream.getVideoTracks()[0];
      if (!tr || !torchSupported) return false;
      try { await tr.applyConstraints({ advanced: [{ torch: !!onOff }] }); torchOn = !!onOff; return true; } catch { return false; }
    }
    /** picker text in the current language (also on a language switch) */
    function labelUis() {
      for (const ui of uis) {
        ui.hidden = devices.length < 2;
        const [flip, sel] = ui.children;
        flip.textContent = uiT(facing === "environment" ? "front" : "back");
        sel.setAttribute("aria-label", uiT("pick"));
        sel.innerHTML = devices.map((d, i) => `<option value="${esc(d.deviceId)}">${esc((d.label || uiT("camN", { n: i + 1 })).replace(/[<&]/g, ""))}</option>`).join("");
        if (deviceId) sel.value = deviceId;
      }
    }
    async function refreshDevices() {
      devices = await listCameras();
      labelUis();
      emit("devices", { devices });
      return devices;
    }
    async function flip() {
      const target = facing === "environment" ? "user" : "environment";
      if (!devices.length) await refreshDevices();
      const byLabel = devices.find(d => d.facing === target && d.deviceId && d.deviceId !== deviceId);
      const before = deviceId;
      if (byLabel) return start(byLabel.deviceId);
      const s = await start("", { face: target });
      if (deviceId === before && devices.length > 1) {
        const i = devices.findIndex(d => d.deviceId === deviceId);
        const nx = devices[(i + 1) % devices.length];
        if (nx && nx.deviceId && nx.deviceId !== before) return start(nx.deviceId);
      }
      return s;
    }
    function pause() {
      if (!stream) return;
      halt(); paused = true; emit("paused");
    }
    async function resume() {
      if (!paused) return stream;
      paused = false;
      const s = await start(deviceId || "");
      emit("resumed");
      return s;
    }
    function stop() { autoResume = false; const was = !!stream || paused; halt(); paused = false; clearRetry(); offlineSince = null; if (was) emit("stopped"); }

    if (hasDOM && opt.autoPause) {
      on(document, "visibilitychange", () => {
        if (document.hidden) { if (stream) { autoResume = true; pause(); } }
        else if (autoResume) { autoResume = false; resume().catch(fail); }
      });
      on(root, "pagehide", () => { if (stream) { autoResume = true; pause(); } });
      on(root, "pageshow", e => { if (e.persisted && autoResume && !document.hidden) { autoResume = false; resume().catch(fail); } });
    }
    if (hasDOM && navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      on(navigator.mediaDevices, "devicechange", () => { refreshDevices(); });
    }
    if (hasDOM) on(root, "lq-lang", () => { if (uis.length && !root.LQI18N_RTX) labelUis(); });

    const api = {
      video, start: id => start(id), stop, pause, resume, flip, setTorch, refreshDevices,
      attach(el) {
        uis.push(el); el.hidden = true;
        el.innerHTML = `<button class="btn ghost" type="button">${esc(uiT("back"))}</button><select aria-label="${esc(uiT("pick"))}"></select>`;
        el.children[0].onclick = () => flip().catch(fail);
        el.children[1].onchange = e => start(e.target.value).catch(fail);
        refreshDevices();
      },
      listen(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      get offlineSince() { return offlineSince; },
      get offlineLog() { return offlineLog.slice(); },
      destroy() {
        stop(); destroyed = true; clearRetry(); listeners.clear();
        offs.splice(0).forEach(f => f());
        uis.splice(0).forEach(el => { el.innerHTML = ""; el.hidden = true; });
      },
      get active() { return !!stream && stream.active && stream.getVideoTracks().some(t => t.readyState === "live"); },
      get paused() { return paused; },
      get deviceId() { return deviceId; },
      get label() { return label; },
      get facing() { return facing; },
      get mirrored() { return opt.mirror === "auto" ? facing === "user" : !!opt.mirror; },
      get torchSupported() { return torchSupported; },
      get torch() { return torchOn; },
      get stream() { return stream; },
      get devices() { return devices; },
      lastError: null
    };
    return api;
  }

  /**
   * offlineBadge(cam, container) — a status line inside container: "กล้องออฟไลน์ตั้งแต่ HH:MM — กำลังเชื่อมต่อใหม่"
   * while the camera is down, then "กล้องกลับมาออนไลน์ HH:MM (ออฟไลน์ N นาที)" for a minute. Thai text (translated by
   * lensiq-i18n-rt, dictionary in i18n/*-rt-sitecheck.js / *-rt-common.js). Returns the element.
   */
  function offlineBadge(cam, container) {
    if (!hasDOM || !cam || !container || typeof cam.listen !== "function") return null;
    let el = container.querySelector(":scope > .lq-offline");
    if (!el) { el = document.createElement("p"); el.className = "lq-offline"; el.setAttribute("role", "status"); el.hidden = true; container.appendChild(el); }
    const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
    const fill = (t, vars) => t.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    let hideT = 0;
    cam.listen((_, ev) => {
      if (ev.type === "offline" || ev.type === "retry") {
        clearTimeout(hideT); el.hidden = false; el.dataset.s = "offline";
        el.textContent = fill("กล้องออฟไลน์ตั้งแต่ {t} — กำลังเชื่อมต่อใหม่", { t: hm(ev.since || cam.offlineSince || Date.now()) });
      } else if (ev.type === "reconnected") {
        el.hidden = false; el.dataset.s = "back";
        el.textContent = fill("กล้องกลับมาออนไลน์ {t} (ออฟไลน์ {m} นาที)", { t: hm(Date.now()), m: Math.max(1, Math.round(ev.ms / 60000)) });
        clearTimeout(hideT); hideT = setTimeout(() => { el.hidden = true; }, 60000);
      } else if (ev.type === "stopped") { clearTimeout(hideT); el.hidden = true; }
    });
    return el;
  }

  // ================= unattended operation (round 12) =================
  /* Pages that count while nobody watches (store door, booth, signage, attendance, QC line, driver cab) pause their
     cameras when the tab is hidden or the screen locks (autoPause above) — so a hidden tab means NO analysis at all.
     createGapLog() keeps those gaps as numbers ({from, to, ms}) so pages can record them as "offline" seconds in the
     hourly quality flags (LQSite.noteGap) instead of silently under-counting; sampleSec() turns the time between two
     health samples into real seconds (a throttled loop must not be counted as 1 s per sample). */
  function createGapLog({ max = 50, minMs = 1000 } = {}) {
    let open = null; const gaps = [];
    return {
      /** the page became hidden / frozen at t (ignored while a gap is already open) */
      hide(t = Date.now()) { if (open == null) open = t; return open; },
      /** the page is visible again: closes the gap -> {from, to, ms} (null when nothing was open or it was < minMs) */
      show(t = Date.now()) {
        if (open == null) return null;
        const g = { from: open, to: Math.max(open, t), ms: Math.max(0, t - open) }; open = null;
        if (g.ms < minMs) return null;
        gaps.push(g); while (gaps.length > max) gaps.shift();
        return g;
      },
      get open() { return open; },
      get gaps() { return gaps.slice(); },
      totalMs(now = Date.now()) { return gaps.reduce((s, g) => s + g.ms, 0) + (open != null ? Math.max(0, now - open) : 0); },
      clear() { gaps.length = 0; open = null; }
    };
  }
  /** seconds between two health samples: real elapsed time within [min, cap]; a first sample or a longer pause
      (already recorded as a gap) counts as `fallback` */
  function sampleSec(prevAt, now, { cap = 10, min = 0.2, fallback = 1 } = {}) {
    if (!(prevAt > 0) || !(now >= prevAt)) return fallback;
    const s = (now - prevAt) / 1000;
    return s > cap ? fallback : Math.max(min, Math.round(s * 10) / 10);
  }
  /**
   * unattended({container, isRunning() -> bool, onGap?(gap), onHide?(t), wakeLock = true, tag = "หยุดนับ", gapText?}) -> handle
   *   gapText: Thai template with {a} {b} (HH:MM from/to) and {m} (duration) for pages where "counts" is the wrong word
   *   Wake Lock ("screen") while running and visible (re-acquired after every return); a persistent notice in
   *   `container` (.lq-unattended) after the tab was hidden: when and how long analysis stopped and that the time is
   *   recorded as offline; the tab title gets "[tag] " while hidden so it shows in the tab strip; a one-time hint when the
   *   browser has no Wake Lock. Nothing is stored or sent; gaps are numbers only.
   *   handle = {start(), stop(), gaps, log, get wakeLocked, get supported, destroy()}
   */
  function unattended(o = {}) {
    const opt = { container: null, isRunning: () => true, onGap: null, onHide: null, wakeLock: true, tag: "หยุดนับ", gapText: "", ...o };
    const log = createGapLog();
    const supported = !!(hasDOM && typeof navigator !== "undefined" && navigator.wakeLock && navigator.wakeLock.request);
    let lock = null, active = false, baseTitle = null, el = null, hinted = false;
    const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
    const fill = (t, vars) => t.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    function box() {
      if (el || !hasDOM || !opt.container) return el;
      el = opt.container.querySelector(":scope > .lq-unattended");
      if (!el) {
        el = document.createElement("div"); el.className = "lq-unattended"; el.setAttribute("role", "status"); el.hidden = true;
        el.innerHTML = '<p class="lq-ua-text"></p><button type="button" class="btn ghost small lq-ua-ok">รับทราบ</button>';
        el.querySelector(".lq-ua-ok").addEventListener("click", () => { el.hidden = true; });
        opt.container.appendChild(el);
      }
      return el;
    }
    function say(text, kind) { const b = box(); if (!b) return; b.dataset.s = kind; b.querySelector(".lq-ua-text").textContent = text; b.hidden = false; }
    async function acquire() {
      if (!opt.wakeLock || !supported || lock || !active || document.visibilityState !== "visible") return;
      try { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); }
      catch (e) { lock = null; console.warn("wakeLock", e); }
    }
    async function release() { const l = lock; lock = null; if (l) { try { await l.release(); } catch { /* already released */ } } }
    function onHidden() {
      if (!active || !opt.isRunning()) return;
      const t = log.hide(Date.now());
      if (baseTitle == null) { baseTitle = document.title; document.title = "[" + opt.tag + "] " + baseTitle; }
      if (opt.onHide) { try { opt.onHide(t); } catch (e) { console.warn("unattended", e); } }
    }
    function onVisible() {
      if (baseTitle != null) { document.title = baseTitle; baseTitle = null; }
      const g = log.show(Date.now());
      if (g && active) {
        const m = g.ms >= 60000 ? fill("{m} นาที", { m: Math.round(g.ms / 60000) }) : fill("{s} วินาที", { s: Math.round(g.ms / 1000) });
        say(fill(opt.gapText || "แท็บถูกซ่อนหรือจอดับ {a}–{b} ({m}) — ระหว่างนั้นกล้องหยุดวิเคราะห์ ยอดช่วงนี้อาจขาด และถูกบันทึกเป็น \"กล้องออฟไลน์\" ในคุณภาพรายชั่วโมงแล้ว · เปิดแท็บนี้ไว้ด้านหน้าและตั้งจอไม่ให้ดับเอง", { a: hm(g.from), b: hm(g.to), m }), "gap");
        if (opt.onGap) { try { opt.onGap(g); } catch (e) { console.warn("unattended", e); } }
      }
      acquire();
    }
    const vis = () => (document.hidden ? onHidden() : onVisible());
    const frz = () => onHidden(), res = () => { if (!document.hidden) onVisible(); };
    if (hasDOM) {
      document.addEventListener("visibilitychange", vis);
      document.addEventListener("freeze", frz); document.addEventListener("resume", res);
      root.addEventListener("pagehide", frz); root.addEventListener("pageshow", res);
    }
    return {
      start() {
        active = true; acquire();
        if (opt.wakeLock && !supported && hasDOM && !hinted) { hinted = true; say("เบราว์เซอร์นี้กันจอดับให้ไม่ได้ (ไม่รองรับ Wake Lock) — ตั้งค่าเครื่องไม่ให้จอดับ/ล็อกเอง และเปิดแท็บนี้ไว้ด้านหน้าตลอดเวลาที่นับ", "nolock"); }
      },
      stop() { active = false; release(); if (log.open != null) log.show(Date.now()); },
      log, get gaps() { return log.gaps; },
      get wakeLocked() { return !!lock; }, get supported() { return supported; },
      destroy() {
        active = false; release();
        if (hasDOM) {
          document.removeEventListener("visibilitychange", vis);
          document.removeEventListener("freeze", frz); document.removeEventListener("resume", res);
          root.removeEventListener("pagehide", frz); root.removeEventListener("pageshow", res);
        }
      }
    };
  }

  /**
   * ackBox({label, okText, cancelText = "ยกเลิก"}) -> {el, cb, ok, no, at} — round 12: the operator acknowledgement box
   * ("notice posted / consent obtained") shown before booth face recognition and signage age/gender turn on. Built with
   * textContent only (Thai literals stay plain text, translated at run time like every other page string).
   */
  function ackBox({ label = "", okText = "", cancelText = "ยกเลิก" } = {}) {
    if (!hasDOM) return null;
    const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const el = mk("div", "lq-ack"); el.hidden = true;
    const lab = mk("label"), cb = /** @type {HTMLInputElement} */ (mk("input", "lq-ack-cb")); cb.type = "checkbox";
    lab.append(cb, " ", mk("span", null, label));
    const ok = /** @type {HTMLButtonElement} */ (mk("button", "btn primary small lq-ack-ok", okText)), no = /** @type {HTMLButtonElement} */ (mk("button", "btn ghost small lq-ack-no", cancelText));
    ok.type = "button"; no.type = "button"; ok.disabled = true;
    const row = mk("p"); row.append(ok, " ", no);
    const at = mk("small", "lq-ack-at");
    el.append(lab, row, at);
    cb.addEventListener("change", () => { ok.disabled = !cb.checked; });
    no.addEventListener("click", () => { el.hidden = true; cb.checked = false; ok.disabled = true; });
    return { el, cb, ok, no, at };
  }

  // ================= DOM: hub (1..max cameras) =================
  function createHub(o = {}) {
    const opt = { ns: "lq", max: 4, grid: null, tile: null, facing: "environment", idealOne: { width: 1280, height: 720 }, idealMany: { width: 640, height: 480 }, frameRateMany: 15, probeMs: 800, onChange: null, ...o };
    const K = { cams: `${opt.ns}-cams`, set: slot => `${opt.ns}-cam-${slot}` };
    const cams = [];
    const LS = (() => { try { return hasDOM ? localStorage : null; } catch { return null; } })(); // Safari: blocked storage throws on access
    let capacity = LS ? readCapacity(LS) : null, destroyed = false;
    const emit = (type, extra) => { try { opt.onChange && opt.onChange(hub, { type, ...(extra || {}) }); } catch (e) { console.error(e); } };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const liveTrack = c => c.stream && c.stream.getVideoTracks()[0];

    function setStatus(c, s, extra) {
      if (c.status === s && !extra) return;
      c.status = s;
      if (c.tile) c.tile.dataset.status = s;
      emit("status", { slot: c.slot, status: s, ...(extra || {}) });
    }
    function buildTile(c) {
      let tile = opt.tile ? opt.tile(c) : null;
      if (!tile) {
        tile = document.createElement("div");
        tile.className = "lq-tile";
        tile.style.position = "relative";
      }
      if (!tile.contains(c.video)) tile.appendChild(c.video);
      if (!tile.contains(c.overlay)) tile.appendChild(c.overlay);
      tile.dataset.slot = c.slot;
      if (opt.grid && !opt.grid.contains(tile)) opt.grid.appendChild(tile);
      return tile;
    }
    /** @param {any} slot @param {LQCamSlotOpts} [o] */
    function makeCam(slot, { name, role, deviceId, label } = {}) {
      const video = document.createElement("video");
      video.muted = true; video.playsInline = true; video.autoplay = true;
      video.setAttribute("playsinline", ""); video.setAttribute("muted", "");
      video.className = "lq-video";
      const overlay = document.createElement("canvas");
      overlay.className = "lq-overlay";
      const many = cams.length >= 1;
      let c;
      const cam = create(video, {
        facing: opt.facing, mirror: false, strictDevice: true, autoPause: true,
        // a track that ends while the hub probes capacity proves a device limit: the hub restarts it itself
        reconnect: () => !destroyed && !(c && c._probing),
        ideal: many ? opt.idealMany : opt.idealOne, frameRate: many ? opt.frameRateMany : undefined,
        onChange(_, ev) {
          if (!c) return;
          if (ev.type === "started") { setStatus(c, "live"); save(); }
          else if (ev.type === "paused") setStatus(c, "paused");
          else if (ev.type === "stopped") setStatus(c, "idle");
          else if (ev.type === "ended") { if (!c._probing) setStatus(c, "error", { error: ev.error }); }
          else if (ev.type === "muted") { /* reported, status unchanged unless probing proves capacity */ }
          emit(ev.type, { slot: c.slot, ...ev });
        }
      });
      c = cam;
      let settings = {};
      try { const v = JSON.parse(lsGet(K.set(slot))); if (v && typeof v === "object") settings = v; } catch { /* ignore */ }
      Object.assign(c, {
        slot, name: name || `กล้อง ${slot.slice(1)}`, role: role || "both", wantDeviceId: deviceId || "", savedLabel: label || "",
        overlay, status: "idle", settings, lastInferAt: 0, inferMsEma: 0, intervalMsEma: 0, frames: 0, tile: null, _probing: false,
        saveSettings() { lsSet(K.set(slot), JSON.stringify(c.settings || {})); },
        noteInfer(t0, ms) {
          if (c.lastInferAt) { const iv = t0 - c.lastInferAt; c.intervalMsEma = c.intervalMsEma ? c.intervalMsEma * 0.8 + iv * 0.2 : iv; }
          c.lastInferAt = t0; c.frames++;
          c.inferMsEma = c.inferMsEma ? c.inferMsEma * 0.8 + ms * 0.2 : ms;
        }
      });
      c.tile = buildTile(c);
      c.tile.dataset.status = "idle";
      offlineBadge(c, c.tile);
      return c;
    }
    function save() {
      lsSet(K.cams, serializeCams(cams.map(c => ({ slot: c.slot, deviceId: c.deviceId || c.wantDeviceId, label: c.label || c.savedLabel, name: c.name, role: c.role }))));
    }
    async function applyMany() {
      const many = cams.filter(c => c.stream).length >= 2;
      const ideal = many ? opt.idealMany : opt.idealOne;
      const cons = idealC(ideal, many ? opt.frameRateMany : undefined);
      for (const c of cams) {
        const tr = liveTrack(c);
        if (!tr) continue;
        try { await tr.applyConstraints(cons); }
        catch { try { await c.start(c.deviceId); } catch (e) { setStatus(c, "error", { error: e }); } }
      }
    }
    async function freeDevice() {
      const list = await listCameras();
      const used = new Set(cams.map(c => c.deviceId || c.wantDeviceId).filter(Boolean));
      if (!list.length) return "";
      if (list.every(d => !d.deviceId)) return ""; // no permission yet: let the facing chain choose
      const free = list.find(d => d.deviceId && !used.has(d.deviceId));
      if (!free) throw named("NoFreeCamera", "no unused camera");
      return free.deviceId;
    }

    // public add() calls run one at a time: two quick clicks must not both pick the same free device
    /** @type {Promise<unknown>} */
    let addQ = Promise.resolve();
    function add(a) { const r = addQ.then(() => addNow(a)); addQ = r.catch(() => {}); return r; }
    /** @param {LQCamSlotOpts} [o] */
    async function addNow({ deviceId, name, role, slot, label, _restore } = {}) {
      if (destroyed) throw named("InvalidStateError", "hub destroyed");
      if (cams.length >= opt.max) throw named("CapacityError", `max ${opt.max}`, { max: opt.max, reason: "max" });
      const liveBefore = cams.filter(c => c.active);
      if (capacity != null && liveBefore.length >= capacity) throw named("CapacityError", `capacity ${capacity}`, { max: capacity, reason: "known" });
      if (deviceId && cams.some(c => (c.deviceId || c.wantDeviceId) === deviceId)) throw named("DuplicateCamera", "camera already added");
      const id = deviceId || (await freeDevice());
      const s = slot && SLOTS.includes(slot) && !cams.some(c => c.slot === slot) ? slot : nextSlot(cams);
      if (!s) throw named("CapacityError", `max ${opt.max}`, { max: opt.max, reason: "max" });
      const c = makeCam(s, { name, role, deviceId: id, label });
      cams.push(c);
      cams.sort((a, b) => a.slot.localeCompare(b.slot));
      emit("added", { slot: s });

      // capacity probe: only an EARLIER live track ending/muting proves a limit
      let proven = false;
      const watchers = [];
      for (const p of liveBefore) {
        const tr = liveTrack(p); if (!tr) continue;
        p._probing = true;
        // a track that ends/mutes while the page is hidden or the hub is being torn down proves nothing
        const hit = () => { if (!destroyed && !(hasDOM && document.hidden) && p.status !== "paused") proven = true; };
        tr.addEventListener("ended", hit); tr.addEventListener("mute", hit);
        watchers.push(() => { tr.removeEventListener("ended", hit); tr.removeEventListener("mute", hit); p._probing = false; });
      }
      setStatus(c, "starting");
      let err = null;
      try { await c.start(id); }
      catch (e) { err = e; }
      // a saved camera id that no longer exists (camera swapped, Safari site data cleared): fall back to any camera once
      if (err && _restore && id && /Overconstrained|NotFound/.test(err.name || "") && !destroyed) {
        try { err = null; await c.start(""); } catch (e) { err = e; }
      }
      if (destroyed) { c.destroy(); removeTile(c); const i = cams.indexOf(c); if (i >= 0) cams.splice(i, 1); throw named("InvalidStateError", "hub destroyed"); }
      if (liveBefore.length) {
        if (!err) await sleep(opt.probeMs);
        // only a track that still exists and has ended/muted counts (a camera the user stopped or a hidden tab does not)
        if (!(hasDOM && document.hidden)) for (const p of liveBefore) { const tr = liveTrack(p); if (tr && p.status !== "paused" && (tr.readyState === "ended" || tr.muted)) proven = true; }
      }
      watchers.forEach(f => f());
      if (proven) {
        c.destroy(); removeTile(c); { const i = cams.indexOf(c); if (i >= 0) cams.splice(i, 1); }
        emit("removed", { slot: s });
        for (const p of liveBefore) {
          try { await p.start(p.deviceId || p.wantDeviceId); } catch (e) { setStatus(p, "error", { error: e }); }
        }
        capacity = LS ? writeCapacity(LS, liveBefore.length) : liveBefore.length;
        save(); await applyMany();
        const ce = named("CapacityError", `capacity ${capacity}`, { max: capacity, reason: "proven" });
        emit("capacity", { max: capacity });
        throw ce;
      }
      if (err) {
        if (_restore) { setStatus(c, "error", { error: err }); c.lastError = err; save(); return c; }
        c.destroy(); removeTile(c); { const i = cams.indexOf(c); if (i >= 0) cams.splice(i, 1); }
        emit("removed", { slot: s });
        throw err;
      }
      save();
      await applyMany();
      return c;
    }
    function removeTile(c) { if (c.tile && c.tile.parentNode) c.tile.parentNode.removeChild(c.tile); }
    function remove(slot) {
      const i = cams.findIndex(c => c.slot === slot); if (i < 0) return false;
      const c = cams[i];
      c.destroy(); removeTile(c); cams.splice(i, 1);
      lsDel(K.set(slot));
      save(); emit("removed", { slot });
      applyMany();
      return true;
    }
    async function restore() {
      const st = parseCams(lsGet(K.cams));
      const out = [];
      let list = [];
      try { list = await listCameras(); } catch { /* ignore */ }
      for (const e of st.cams) {
        if (cams.some(c => c.slot === e.slot)) continue;
        let id = e.deviceId;
        if (list.length && list.some(d => d.deviceId) && !list.some(d => d.deviceId === id)) {
          const m = e.label && list.find(d => d.label === e.label && !cams.some(c => c.deviceId === d.deviceId));
          if (m) id = m.deviceId;
        }
        try { out.push(await addNow({ deviceId: id, name: e.name, role: e.role, slot: e.slot, label: e.label, _restore: true })); }
        catch (err) {
          if (err.name === "CapacityError") break;
          console.warn("restore", e.slot, err);
        }
      }
      return out;
    }
    async function startAll() {
      for (const c of cams) {
        if (c.active) continue;
        setStatus(c, "starting");
        try { await c.start(c.deviceId || c.wantDeviceId); } catch (e) { setStatus(c, "error", { error: e }); }
      }
      await applyMany();
    }
    function stopAll() { for (const c of cams) c.stop(); }

    const hub = {
      get cams() { return cams; },
      get capacity() { return capacity; },
      add, remove, restore, startAll, stopAll, save,
      cam: slot => cams.find(c => c.slot === slot) || null,
      rename(slot, name) { const c = hub.cam(slot); if (c) { c.name = str(name, 60) || c.name; save(); emit("renamed", { slot }); } },
      setRole(slot, role) { const c = hub.cam(slot); if (c) { c.role = str(role, 20) || "both"; save(); emit("role", { slot, role: c.role }); } },
      resetCapacity() { lsDel(CAP_KEY); capacity = null; emit("capacity", { max: null }); },
      destroy() { destroyed = true; for (const c of cams.splice(0)) { c.destroy(); removeTile(c); } }
    };
    return hub;
  }

  /** a camera start error for the developer console: a refused permission ("Don't Allow" on iOS) is the user's choice and the
   * page already says so in words, so it is logged as info; every other failure stays a console error
   * @param {any} err */
  function logError(err) {
    if (typeof console === "undefined") return;
    if (errorKind(err) === "denied") console.info("camera permission refused by the user", (err && err.name) || "");
    else console.error(err);
  }
  const api = {
    logError, fallbackChain, lowerRungLeft, errorKind, errorText, parseCams, serializeCams, nextSlot, pickNext, mapSeatToImage,
    readCapacity, writeCapacity, createScheduler, listCameras, create, createHub, offlineBadge, SLOTS, CAP_KEY,
    createGapLog, sampleSec, unattended, ackBox
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") root.LQCam = api;
})(typeof window !== "undefined" ? window : globalThis);
