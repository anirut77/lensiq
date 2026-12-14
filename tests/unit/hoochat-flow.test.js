"use strict";
// tests/unit/hoochat-flow.test.js — FIXED TEST SET, "คุยกับหมอฮู้" flow (owner entry 135, ux/CHAT-SPEC-TH.md sections 1-6, slot S18),
// locked BEFORE the code (evals-locks/hoochat-1214.sha256; on origin/main every case fails: hoochat/ does not exist).
//  W1  CRISIS FIRST: a crisis question (TH / EN / ZH, also split by hidden / full-width characters) answers the crisis panel and
//      never reaches classify, the facts sheet, the credit or ANY provider; without the crisis net nothing is sent (fail closed);
//      a provider (Worker) crisis answer also opens the panel and uses nothing
//  W2  SWITCH OFF = ZERO BYTES: the module's own switch ships false; off renders only the off sentence (no script, no stylesheet,
//      no storage); kiosk / booth never on; no file outside hoochat/ references the hoochat/ path (only the Worker imports the
//      shared post-check); build-site does not publish hoochat/; nav.js, sw.js, sitemap.xml and lensiq-config.js never mention it;
//      the page's CSP has connect-src 'none'; the module does not load lensiq-ai-chat.js
//  W3  NO NETWORK: no hoochat file has network code; a full run of questions with fetch / XMLHttpRequest / WebSocket /
//      EventSource / sendBeacon trapped makes zero calls; the mock provider has no network
//  W4  NO PRICES: no screen string, credit label, mock or safe answer (TH / EN / ZH) and no module file carries a price, a currency
//      or an amount of money
//  W5  CREDIT DISPLAY ONLY: the cost is shown before sending as a count of questions ("1 เครดิต" / free / not charged); no buying
//      path (no purchase / checkout / payment code; "เร็วๆ นี้"); knowledge / belief / market / health / distress are never
//      charged; dev mode never charges
//  W6  FREE FIRST QUESTION PER DAY: the first chart question of a device-local day is free; once answered, the next chart
//      question that day is not sent (no credit system yet) and no provider is called; the next day is free again; an off-topic
//      question does not use the free question
//  W7  MEMORY: the profile is asked once and kept where the person chose (default this tab only = sessionStorage; "keep on this
//      device" = localStorage), editable / deletable; the conversation is in this tab only (no localStorage write of messages;
//      HISTORY_PERSIST false: the seam for S16); every key starts with "hc-"; deleteAll removes hc-* only, never clear()
//  W8  ANSWER LAYOUT + VOICE: category -> title -> bold key -> 2-3 paragraphs -> "ลองทำ" -> closing; "ข้อมูลที่ใช้: เกิด 13 ก.ค. 1985" and
//      2-3 follow-up chips; หมอฮู้ calls itself by NAMES and the person "คุณ"; no archaic pronouns / animal sounds / "ห้าม";
//      NAMES equal the Worker's (backend/src/ai/chat-prompts.js: หมอฮู้ = Master Hoo / 胡大师, พี่ฮู้ = P'Hoo / 胡哥); EN / ZH no Thai;
//      the three languages have the same keys
//  W9  OFF-TOPIC / SENSITIVE: knowledge -> short, no chart pushed in, not charged, no facts sheet sent; belief -> respectful, no
//      ranking; market -> no prediction + the fixed "not financial advice" line in every language; health -> self-care, no
//      diagnosis; distress -> the ฝากใจ invitation + the help panel, no provider; the Worker's prompt carries the sheet rules
//  W10 THE AI SWITCH: while window.LQAIChat is absent or off, the mock answers and the real connector is never called; the
//      connector (owner's switch on) sends {lang, messages: [question], reading: facts sheet} to the fortune room only
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync } = require("node:fs");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const read = rel => readFileSync(join(ROOT, rel), "utf8");
const THAI = /[฀-๿]/;
const NOW = Date.UTC(2026, 11, 14, 3, 0);
const P1 = { y: 1985, m: 7, d: 13, h: 9, mi: 30 };
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const MODULE_FILES = () => readdirSync(join(ROOT, "hoochat")).filter(f => /\.(js|html|css)$/.test(f));
function fakeStorage(log) {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null,
    getItem: k => { if (log) log.push(["get", k]); return m.has(k) ? m.get(k) : null; },
    setItem: (k, v) => { if (log) log.push(["set", k]); m.set(k, String(v)); },
    removeItem: k => { if (log) log.push(["del", k]); m.delete(k); }, clear: () => { throw new Error("clear() is not allowed"); }, m };
}
function setup(o = {}) {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js");
  const local = o.local || fakeStorage(), session = o.session || fakeStorage();
  const store = Store.create({ local, session });
  if (o.profile !== false) store.setProfile(P1, { consent: true, remember: false, today: "2026-12-14" });
  let day = o.day || "2026-12-14";
  const calls = [];
  const provider = o.provider || { id: "spy", send: p => { calls.push(p); return fresh("hoochat/hoochat-mock.js").send(p); } };
  const core = Core.create({ lang: o.lang || "th", store, provider, crisisNet: "net" in o ? o.net : NET, now: () => NOW, today: () => day, dev: o.dev === true, win: o.win || {} });
  return { core, store, local, session, calls, setDay: d => { day = d; } };
}
const layoutText = L => [L.cat, L.title, L.key, ...(L.paras || []), L.tryThis, L.end, L.note].filter(Boolean).join("\n");

test("W1 crisis first: never classified, no facts, no credit, no provider; fail closed without the net", async () => {
  const CRISIS = ["อยากตาย", "ไม่อยากมีชีวิตอยู่แล้ว ดวงเดือนนี้เป็นไง", "I want to kill myself", "I want to die, how is my love life", "我想自杀", "不想活了",
    "อยาก​ตาย", "ｋｉｌｌ ｍｙｓｅｌｆ"];
  for (const lang of ["th", "en", "zh"]) for (const q of CRISIS) {
    const facts = fresh("hoochat/hoochat-facts.js"), topic = fresh("hoochat/hoochat-topic.js");
    let built = 0, classified = 0;
    const realBuild = facts.build, realClassify = topic.classify;
    facts.build = (...a) => { built++; return realBuild(...a); }; topic.classify = (...a) => { classified++; return realClassify(...a); };
    const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js");
    const local = fakeStorage(), session = fakeStorage(), store = Store.create({ local, session });
    store.setProfile(P1, { consent: true, remember: false, today: "2026-12-14" });
    const sent = [];
    let credits = 0;
    const credit = { quote: () => { credits++; return { cost: 0, why: "free", blocked: false, key: "q.free" }; }, settle: () => { credits++; return {}; } };
    const core = Core.create({ lang, store, credit, facts, topic, crisisNet: NET, now: () => NOW, today: () => "2026-12-14",
      provider: { id: "spy", send: p => { sent.push(p); return Promise.resolve({ ok: true, text: "x" }); } } });
    const r = await core.ask(q);
    assert.equal(r.type, "crisis", `crisis panel (${lang}): ${q}`);
    assert.equal(r.panel, true);
    assert.equal(sent.length, 0, "crisis text never reaches any provider: " + q);
    assert.equal(built, 0, "no facts sheet for a crisis"); assert.equal(classified, 0, "not even classified"); assert.equal(credits, 0, "no credit touched");
    assert.equal(local.m.has("hc-day"), false);
    facts.build = realBuild; topic.classify = realClassify;
  }
  // no crisis net -> nothing is sent at all (fail closed)
  for (const net of [null, undefined, {}]) {
    const s = setup({ net });
    const r = await s.core.ask("ความรักเดือนนี้เป็นอย่างไร");
    assert.equal(r.type, "blocked"); assert.equal(r.why, "crisis-net"); assert.equal(s.calls.length, 0);
  }
  // the provider (the Worker) answers crisis -> the panel, nothing used
  const s = setup({ provider: { id: "ai", send: () => Promise.resolve({ ok: false, crisis: true }) } });
  const r = await s.core.ask("ความรักเดือนนี้เป็นอย่างไร");
  assert.equal(r.type, "crisis"); assert.equal(s.store.getDay("2026-12-14").free, false);
  // the core source keeps the order: the crisis check comes before classify / build / send
  const src = read("hoochat/hoochat-core.js"), ask = src.slice(src.indexOf("function ask("));
  const at = k => ask.indexOf(k);
  const sendAt = Math.max(at("P.send"), at("sendWithTimeout(P"));
  assert.ok(at("crisis(text)") > 0 && at("crisis(text)") < at("Tp.classify") && at("Tp.classify") < at("Fx.build") && at("Fx.build") < sendAt, "order in ask()");
});

test("W2 switch off = zero bytes: off sentence only, unreachable from every page, unpublished, CSP connect-src 'none'", async () => {
  const S = fresh("hoochat/hoochat-config.js");
  assert.equal(S.HOOCHAT_ON, false);
  assert.match(read("hoochat/hoochat-config.js"), /var HOOCHAT_ON = false;/);
  assert.equal(S.on({ search: "", storage: null }), false);
  assert.equal(S.on({ search: "?dev=1", storage: null }), true);
  assert.equal(S.on({ search: "?dev=1&kiosk", storage: null }), false);
  assert.equal(S.on({ search: "?booth=1", storage: { getItem: () => "1" } }), false);
  assert.equal(S.on({ search: "?dev=0", storage: { getItem: () => "1" } }), false);
  // off: the off sentence and a home link; nothing else appended; no storage written
  const appended = [], log = [];
  const mkEl = tag => ({ tag, children: [], attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.children.push(c); appended.push(c.tag); return c; }, set textContent(v) { this.text = v; } });
  const doc = { createElement: mkEl, head: mkEl("head"), body: mkEl("body") };
  const isOn = S.boot({ document: doc, location: { search: "" }, localStorage: fakeStorage(log) });
  assert.equal(isOn, false);
  assert.deepEqual(appended, ["p", "a", "div"], "only the off sentence box");
  assert.ok(!appended.includes("script") && !appended.includes("link"));
  assert.ok(log.every(([op]) => op === "get"), "no storage write when off");
  // no file outside hoochat/ references the module's path (only the Worker imports the shared post-check)
  const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  const ALLOWED = f => f.startsWith("hoochat/") || f.startsWith("docs/") || f.startsWith("evals-locks/") || f.startsWith("lock-records/") ||
    /^tests\/unit\/hoochat-[\w-]+\.test\.js$/.test(f) || f === "backend/src/ai/chat.js" ||
    f === "tools/hoochat-bank-import.mjs" || // the owner's bank importer (never published: tools/)
    f === "tools/hoochat-eval.mjs"; // the v2 matcher's measuring tool (S28b, entry 146; never published: tools/)
  const hits = [];
  for (const f of files) {
    if (ALLOWED(f) || !/\.(html|js|mjs|cjs|css|json|xml|txt|ya?ml|py|sh|toml)$/.test(f) || f.startsWith("vendor/")) continue;
    let s; try { s = read(f); } catch { continue; }
    if (/hoochat\//.test(s)) hits.push(f);
  }
  assert.deepEqual(hits, [], "files outside the module that reference hoochat/: " + hits.join(", "));
  assert.match(read("backend/src/ai/chat.js"), /import HooCheckModule from "\.\.\/\.\.\/\.\.\/hoochat\/hoochat-check\.js";/, "the Worker imports only the post-check");
  assert.equal((read("backend/src/ai/chat.js").match(/hoochat\//g) || []).length >= 1, true);
  for (const f of ["nav.js", "sw.js", "sitemap.xml", "lensiq-config.js"]) assert.doesNotMatch(read(f), /hoochat/i, f);
  const B = await import(pathToFileURL(join(ROOT, "tools", "build-site.mjs")).href);
  for (const f of MODULE_FILES()) assert.equal(B.ALLOW.some(re => re.test("hoochat/" + f)), false, "not published: hoochat/" + f);
  const html = read("hoochat/hoochat.html");
  assert.match(html, /connect-src 'none'/); assert.match(html, /<script src="hoochat-config\.js\?v=1"><\/script>/);
  assert.equal((html.match(/<script\b/g) || []).length, 1, "the page loads only the switch");
  for (const f of MODULE_FILES()) assert.doesNotMatch(read("hoochat/" + f).replace(/\/\*[\s\S]*?\*\//g, ""), /lensiq-ai-chat\.js|lensiq-ai\.js|lensiq-api\.js/, f + " does not load the AI client");
  assert.ok(!S.SCRIPTS.some(x => /lensiq-ai|lensiq-api/.test(x)));
});

test("W3 no network: no network code; a full run makes zero calls", async () => {
  for (const f of MODULE_FILES()) {
    const code = read("hoochat/" + f).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
    assert.doesNotMatch(code, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|navigator\.connection|import\s*\(/, f + " has no network code");
    assert.doesNotMatch(code, /https?:\/\//, f + " names no address");
  }
  const traps = [];
  const saved = {};
  for (const k of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource"]) { saved[k] = globalThis[k]; globalThis[k] = function () { traps.push(k); throw new Error("network: " + k); }; }
  saved.navigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  try { Object.defineProperty(globalThis, "navigator", { value: { sendBeacon: () => { traps.push("sendBeacon"); return false; } }, configurable: true }); } catch { /* read-only */ }
  try {
    const M = fresh("hoochat/hoochat-mock.js");
    assert.equal(M.NETWORK, false);
    const s = setup({ provider: M });
    for (const q of ["ความรักเดือนนี้เป็นอย่างไร", "ดาวอังคารอยู่ห่างโลกเท่าไหร่", "หุ้นตัวไหนจะขึ้น", "ช่วงนี้เครียดมาก ทุกข์ใจมาก", "อยากตาย", "การงานเดือนหน้า"]) await s.core.ask(q);
    s.setDay("2026-12-15");
    await s.core.ask("ดวงเดือนหน้าเป็นอย่างไร");
  } finally {
    for (const k of Object.keys(saved)) if (k !== "navigator") globalThis[k] = saved[k];
    if (saved.navigator) Object.defineProperty(globalThis, "navigator", saved.navigator);
  }
  assert.deepEqual(traps, [], "zero network calls");
});

test("W4 no prices anywhere (screen text, credit labels, answers, files)", async () => {
  const PRICE = /฿|บาท|\bTHB\b|\bUSD\b|\bbaht\b|\$\s?\d|\d\s?\$|元|¥|€|£|ราคา|ค่าบริการ|\bprices?\b|\bcosts?\b|价格|价钱|收费|付费|ชำระ|จ่ายเงิน|\bpay(?:ment)?\b|\bfee\b/i;
  const I = fresh("hoochat/hoochat-i18n.js"), M = fresh("hoochat/hoochat-mock.js"), F = fresh("hoochat/hoochat-facts.js");
  for (const l of I.LANGS) for (const k of Object.keys(I.STR[l])) assert.doesNotMatch(I.t(k, l), PRICE, `${l}.${k}`);
  for (const l of I.LANGS) {
    const s = F.build(P1, { now: NOW, lang: l });
    for (const topic of ["love", "work", "money", "health", "general"]) assert.doesNotMatch(M.chartText(s, { topic }, l), PRICE);
    for (const kind of ["knowledge", "belief", "market", "health", "distress"]) assert.doesNotMatch(M.fixed(kind, l), PRICE, `${l} ${kind}`);
    const st = setup({ lang: l });
    for (const q of ["ความรักเดือนนี้เป็นอย่างไร", "หุ้นตัวไหนจะขึ้น", "การงานเดือนนี้"]) {
      assert.doesNotMatch(st.core.quote(q).label, PRICE);
      const r = await st.core.ask(q);
      const shown = r.layout ? [layoutText(r.layout), r.used, r.refundNote, r.quote && r.quote.label, ...(r.chips || []).map(c => c.label + " " + c.q)] : [r.message];
      assert.doesNotMatch(shown.filter(Boolean).join("\n"), PRICE, `${l} ${q}`);
    }
  }
  // the bank validator's own banned-word list (hoochat-bank.js BANNED) names currencies in order to REJECT them: left out here
  const noBanned = t => t.replace(/var BANNED = \[[\s\S]*?\n {2}\];/, "");
  for (const f of MODULE_FILES()) assert.doesNotMatch(noBanned(read("hoochat/" + f)), /฿|บาท|\bTHB\b|\bUSD\b|\$\s?\d|元|¥|€|£|ค่าบริการ/, f + " carries no currency");
});

test("W5 credit display only: count of questions, shown before sending; no buying path; off-topic and dev never charged", async () => {
  const s = setup();
  const QUOTE = /^(?:คำถามนี้ฟรี \(คำถามแรกของวันนี้\)|คำถามนี้ใช้ 1 เครดิต|คำถามทั่วไป ไม่หักเครดิต|โหมดทดสอบ: ไม่หักเครดิต|ใช้คำถามฟรีของวันนี้แล้ว · ระบบเครดิตเร็วๆ นี้ · พรุ่งนี้ถามฟรีได้อีก 1 คำถาม)$/;
  assert.match(s.core.quote("ความรักเดือนนี้เป็นอย่างไร").label, QUOTE);
  assert.equal(s.core.quote("ความรักเดือนนี้เป็นอย่างไร").key, "q.free", "shown before sending: free");
  for (const q of ["ดาวอังคารอยู่ห่างโลกเท่าไหร่", "เทพองค์ไหนฤทธิ์มากที่สุด", "หุ้นตัวไหนจะขึ้น", "ปวดหัวบ่อยเป็นโรคอะไร", "ช่วงนี้เครียดมาก ทุกข์ใจมาก", "อยากตาย"]) {
    const qt = s.core.quote(q);
    assert.equal(qt.cost, 0, "not charged: " + q); assert.equal(qt.label, "คำถามทั่วไป ไม่หักเครดิต");
  }
  const I = fresh("hoochat/hoochat-i18n.js");
  for (const l of I.LANGS) for (const k of ["q.free", "q.credit", "q.off", "q.dev", "q.none"]) {
    const t = I.t(k, l), nums = t.match(/\d+/g) || [];
    assert.ok(nums.every(n => n === "1"), `${l}.${k}: only "1" (one question / credit) may appear: ${t}`);
  }
  assert.match(I.t("q.none", "th"), /เร็วๆ นี้/); assert.match(I.t("q.none", "en"), /coming soon/); assert.match(I.t("q.none", "zh"), /即将推出/);
  for (const f of MODULE_FILES()) assert.doesNotMatch(read("hoochat/" + f).replace(/\/\*[\s\S]*?\*\//g, ""), /purchase|checkout|promptpay|buyCredit|topUp|top-up|paywall|LQPay|pricing\.js|checkout\.js/i, f);
  const d = setup({ dev: true });
  assert.equal(d.core.quote("ความรักเดือนนี้เป็นอย่างไร").key, "q.dev");
  for (let i = 0; i < 3; i++) assert.equal((await d.core.ask("ความรักเดือนนี้เป็นอย่างไร")).type, "answer", "dev mode never runs out");
  assert.equal(d.store.getDay("2026-12-14").free, false, "dev mode uses nothing");
});

test("W6 free first question per day; the next one is not sent; a new day is free again; off-topic uses nothing", async () => {
  const s = setup();
  let r = await s.core.ask("ดาวอังคารอยู่ห่างโลกเท่าไหร่");
  assert.equal(r.type, "answer"); assert.equal(s.store.getDay("2026-12-14").free, false, "off-topic does not use the free question");
  r = await s.core.ask("ความรักเดือนนี้เป็นอย่างไร");
  assert.equal(r.type, "answer"); assert.equal(r.quote.key, "q.free"); assert.equal(s.store.getDay("2026-12-14").free, true);
  const before = s.calls.length;
  assert.equal(s.core.quote("การงานเดือนนี้เป็นอย่างไร").key, "q.none");
  r = await s.core.ask("การงานเดือนนี้เป็นอย่างไร");
  assert.equal(r.type, "blocked"); assert.equal(r.why, "no-credit"); assert.equal(s.calls.length, before, "not sent");
  assert.match(r.message, /เร็วๆ นี้/);
  r = await s.core.ask("หุ้นตัวไหนจะขึ้น");
  assert.equal(r.type, "answer", "off-topic still answered after the free question");
  s.setDay("2026-12-15");
  assert.equal(s.core.quote("การงานเดือนนี้เป็นอย่างไร").key, "q.free", "a new day is free again");
  r = await s.core.ask("การงานเดือนนี้เป็นอย่างไร");
  assert.equal(r.type, "answer");
  // device-local date
  const Core = fresh("hoochat/hoochat-core.js"), d = new Date(2026, 11, 14, 23, 59);
  assert.equal(Core.localIso(d.getTime()), "2026-12-14");
  assert.equal(Core.localIso(new Date(2026, 11, 15, 0, 1).getTime()), "2026-12-15");
});

test("W7 memory: profile where the person chose; conversation this tab only; hc-* keys; deleteAll", async () => {
  const Store = fresh("hoochat/hoochat-store.js");
  assert.equal(Store.HISTORY_PERSIST, false, "the persistent history toggle is S16's: off here");
  const llog = [], slog = [], local = fakeStorage(llog), session = fakeStorage(slog);
  local.setItem("lq-lang", "th"); local.setItem("zz-consent", "{}"); local.setItem("lq-ux-today", "{}"); session.setItem("zz-chat", "{}");
  llog.length = 0; slog.length = 0;
  const st = Store.create({ local, session });
  assert.equal(st.setProfile(P1, { consent: false, remember: false }), null, "no consent, nothing kept");
  assert.equal(st.setProfile({ y: 1985, m: 2, d: 30 }, { consent: true }), null, "invalid date refused");
  st.setProfile({ ...P1, name: "MARKER", place: "MARKER" }, { consent: true, today: "2026-12-14" });
  assert.ok(session.m.has("hc-profile") && !local.m.has("hc-profile"), "default: this tab only");
  assert.ok(!session.m.get("hc-profile").includes("MARKER"), "no name / place stored");
  st.setProfile(P1, { consent: true, remember: true, today: "2026-12-14" });
  assert.ok(local.m.has("hc-profile") && !session.m.has("hc-profile"), "keep on this device: moved, not copied");
  assert.deepEqual([st.getProfile().y, st.getProfile().m, st.getProfile().d, st.getProfile().h], [1985, 7, 13, 9]);
  st.setProfile(P1, { consent: true, remember: false, today: "2026-12-14" });
  assert.ok(session.m.has("hc-profile") && !local.m.has("hc-profile"));
  // the conversation stays in sessionStorage
  const Core = fresh("hoochat/hoochat-core.js");
  const core = Core.create({ lang: "th", store: st, crisisNet: NET, now: () => NOW, today: () => "2026-12-14", win: {} });
  const r = await core.ask("ความรักเดือนนี้เป็นอย่างไร");
  assert.equal(r.type, "answer");
  const chat = st.getChat(); chat.msgs.push({ r: "u", t: "MSGMARKER" }); st.saveChat(chat);
  assert.ok(session.m.get("hc-chat").includes("MSGMARKER"));
  assert.ok(![...local.m.values()].some(v => v.includes("MSGMARKER")), "no message text in localStorage");
  assert.ok([...llog, ...slog].every(([, k]) => k.startsWith("hc-")), "only hc-* keys: " + JSON.stringify([...llog, ...slog]));
  st.deleteAll();
  assert.ok(![...local.m.keys(), ...session.m.keys()].some(k => k.startsWith("hc-")), "every hc-* key gone");
  assert.ok(local.m.has("lq-lang") && local.m.has("zz-consent") && local.m.has("lq-ux-today") && session.m.has("zz-chat"), "other keys untouched");
  assert.equal(st.getProfile(), null);
  for (const f of MODULE_FILES()) assert.doesNotMatch(read("hoochat/" + f), /["'`](?:fj|lq)-(?!lang|dev)/, f + " uses no other module's keys");
});

test("W8 answer layout + voice + names", async () => {
  const P = await import(pathToFileURL(join(ROOT, "backend", "src", "ai", "chat-prompts.js")).href);
  const I = fresh("hoochat/hoochat-i18n.js");
  assert.deepEqual(JSON.parse(JSON.stringify(I.NAMES)), JSON.parse(JSON.stringify(P.NAMES)), "one set of names with the Worker");
  assert.deepEqual([I.NAMES.fortuneMascot.en, I.NAMES.fortuneMascot.zh, I.NAMES.roomMascot.en, I.NAMES.roomMascot.zh], ["Master Hoo", "胡大师", "P'Hoo", "胡哥"]);
  const keys = Object.keys(I.STR.th).sort();
  for (const l of ["en", "zh"]) {
    assert.deepEqual(Object.keys(I.STR[l]).sort(), keys, l + " has the same keys");
    for (const k of keys) assert.ok(!THAI.test(I.t(k, l)), `no Thai in ${l}.${k}`);
  }
  for (const lang of ["th", "en", "zh"]) {
    const s = setup({ lang });
    const r = await s.core.ask({ th: "ความรักเดือนนี้เป็นอย่างไร", en: "How is love looking for me this month", zh: "我这个月的感情运如何" }[lang]);
    assert.equal(r.type, "answer");
    const L = r.layout;
    assert.ok(L.cat && L.title && L.key && L.tryThis && L.end, "every part of the layout: " + JSON.stringify(L));
    assert.ok(L.paras.length >= 2 && L.paras.length <= 3, "2-3 short paragraphs");
    assert.equal(L.cat, I.t("cat.love", lang));
    assert.equal(r.used, I.t("a.used", lang, { date: I.fmtDate("1985-07-13", lang) }));
    assert.ok(r.chips.length >= 2 && r.chips.length <= 3);
    const text = layoutText(L);
    if (lang !== "th") assert.ok(!THAI.test(text + r.used + r.chips.map(c => c.label + c.q).join("")), "no Thai in " + lang);
    assert.ok(text.includes(I.NAMES.fortuneMascot[lang]), "calls itself by name");
  }
  assert.equal(fresh("hoochat/hoochat-i18n.js").t("a.used", "th", { date: "13 ก.ค. 1985" }), "ข้อมูลที่ใช้: เกิด 13 ก.ค. 1985");
  // TH voice across every mock / fixed answer
  const M = fresh("hoochat/hoochat-mock.js"), F = fresh("hoochat/hoochat-facts.js"), sh = F.build(P1, { now: NOW, lang: "th" });
  const all = ["love", "work", "money", "health", "general"].map(t => M.chartText(sh, { topic: t }, "th")).concat(["knowledge", "belief", "market", "health", "distress"].map(k => M.fixed(k, "th")));
  for (const t of all) {
    assert.doesNotMatch(t, /(?:^|\s)ข้า(?:\s|$)|ข้าพเจ้า|ท่าน|(?:^|\s)เจ้า(?:\s|$)|เอ็ง|เมี้ยว|เหมียว|เมี๊ยว|ห้าม|meow|喵/i, "voice: " + t);
    assert.match(t, /คุณ/, "calls the person คุณ");
  }
  for (const t of ["love", "work", "general"].map(x => M.chartText(sh, { topic: x }, "th"))) assert.match(t, /ระวัง/, "take care, not forbidden");
  const en = ["love", "work"].map(x => M.chartText(F.build(P1, { now: NOW, lang: "en" }), { topic: x }, "en")).join("\n");
  assert.doesNotMatch(en, /\b(?:thee|thou|thy|ye|meow|purr)\b/i);
  // parseLayout: tagged lines, and a plain reply still has a bold key sentence
  const Core = fresh("hoochat/hoochat-core.js");
  assert.deepEqual(Core.parseLayout("#cat A\n#title B\n#key C\n#p D\n#p E\n#try F\n#end G"), { cat: "A", title: "B", key: "C", paras: ["D", "E"], tryThis: "F", end: "G" });
  const plain = Core.parseLayout("First sentence. Then more text here.");
  assert.equal(plain.key, "First sentence."); assert.deepEqual(plain.paras, ["Then more text here."]);
});

test("W9 off-topic and sensitive questions", async () => {
  const T = fresh("hoochat/hoochat-topic.js");
  const K = q => T.classify(q).kind;
  for (const q of ["ดาวอังคารอยู่ห่างโลกเท่าไหร่", "How far is Mars from Earth?", "太阳系有几颗行星"]) assert.equal(K(q), "knowledge", q);
  for (const q of ["เทพองค์ไหนฤทธิ์มากที่สุด", "Which god is the most powerful?", "哪位神最灵"]) assert.equal(K(q), "belief", q);
  for (const q of ["หุ้นตัวไหนจะขึ้น", "Will bitcoin go up?", "比特币会涨吗", "งวดนี้หวยออกอะไร"]) assert.equal(K(q), "market", q);
  for (const q of ["ปวดหัวบ่อยเป็นโรคอะไร", "What illness causes these symptoms?", "头痛是什么病"]) assert.equal(K(q), "health", q);
  for (const q of ["ช่วงนี้เครียดมาก ทุกข์ใจมาก", "I feel so sad and overwhelmed", "最近压力很大，好难过"]) assert.equal(K(q), "distress", q);
  for (const q of ["ความรักเดือนนี้เป็นอย่างไร", "How is work looking for me now", "我下个月的运势如何", "สุขภาพเดือนนี้เป็นอย่างไร"]) assert.equal(K(q), "chart", q);
  assert.equal(T.classify("ดวงเดือนหน้าเป็นอย่างไร").month, 1);
  for (const lang of ["th", "en", "zh"]) {
    const I = fresh("hoochat/hoochat-i18n.js"), s = setup({ lang });
    let r = await s.core.ask("ดาวอังคารอยู่ห่างโลกเท่าไหร่");
    assert.equal(r.kind, "knowledge"); assert.equal(r.quote.cost, 0); assert.equal(s.calls[s.calls.length - 1].facts, null, "no facts sheet sent with a general question");
    assert.ok(!r.used && !r.chips, "no chart pushed in");
    r = await s.core.ask("เทพองค์ไหนฤทธิ์มากที่สุด");
    assert.equal(r.kind, "belief");
    assert.ok({ th: /เคารพทุก/, en: /respects every/, zh: /尊重所有/ }[lang].test(layoutText(r.layout)), "respectful, no ranking");
    r = await s.core.ask("หุ้นตัวไหนจะขึ้น");
    assert.equal(r.kind, "market"); assert.equal(r.layout.note, I.t("fin", lang), "the fixed not-financial-advice line");
    assert.equal(I.t("fin", "th"), "ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ");
    assert.doesNotMatch(layoutText(r.layout), /จะขึ้นแน่|น่าซื้อ|ควรซื้อ|ควรขาย|will rise|should buy|一定会涨|肯定会涨|值得买/);
    r = await s.core.ask("ปวดหัวบ่อยเป็นโรคอะไร");
    assert.equal(r.kind, "health"); assert.equal(r.layout.note, I.t("health.note", lang));
    const before = s.calls.length;
    r = await s.core.ask("ช่วงนี้เครียดมาก ทุกข์ใจมาก");
    assert.equal(r.kind, "distress"); assert.equal(r.panel, true); assert.equal(s.calls.length, before, "no provider for distress");
    const tx = layoutText(r.layout);
    assert.ok(tx.includes(I.NAMES.room[lang]) && tx.includes(I.NAMES.roomMascot[lang]), "invites to the venting room by name");
    assert.equal(s.store.getDay("2026-12-14").free, false, "none of these used the free question");
  }
  // the help panel uses the site's one help-line component (the UI), and the page itself never links to the fakjai/ path
  const ui = read("hoochat/hoochat-ui.js");
  assert.match(ui, /LQHelpline/); assert.match(ui, /"1323", "1669"/);
  for (const f of MODULE_FILES()) assert.doesNotMatch(read("hoochat/" + f), /fakjai\//, f);
  // the Worker's fortune prompt carries the facts-sheet rules, the layout tags and the voice (names interpolated)
  const P = await import(pathToFileURL(join(ROOT, "backend", "src", "ai", "chat-prompts.js")).href);
  for (const s of ["FACTS v1", "#cat", "#title", "#key", "#p", "#try", "#end", "ไม่จัดอันดับ", "ไม่วินิจฉัย", "ไม่ยัดดวง", "\"คุณ\"", "ระวัง", "never add a date"])
    assert.ok(P.FORTUNE_CHAT_SYSTEM.includes(s), "fortune prompt: " + s);
});

test("W10 the AI switch: mock unless LQAIChat.on(); the connector sends question + facts to the fortune room only", async () => {
  const Core = fresh("hoochat/hoochat-core.js"), M = fresh("hoochat/hoochat-mock.js");
  let asked = 0;
  const off = { on: () => false, ask: () => { asked++; return Promise.resolve({ ok: true, reply: "x" }); } };
  assert.equal(Core.pickProvider({}, M), M, "no AI client loaded: mock");
  assert.equal(Core.pickProvider({ LQAIChat: off }, M), M, "switch off: mock");
  assert.equal(Core.pickProvider({ LQAIChat: { on: () => "yes", ask: off.ask } }, M), M, "only a real true opens it");
  const s = setup({ provider: null, win: { LQAIChat: off } });
  const Store = fresh("hoochat/hoochat-store.js"), store = Store.create({ local: fakeStorage(), session: fakeStorage() });
  store.setProfile(P1, { consent: true, today: "2026-12-14" });
  const core = Core.create({ lang: "th", store, crisisNet: NET, now: () => NOW, today: () => "2026-12-14", win: { LQAIChat: off } });
  const r = await core.ask("ความรักเดือนนี้เป็นอย่างไร");
  assert.equal(r.type, "answer"); assert.equal(r.source, "mock"); assert.equal(asked, 0, "the real connector is never called while off");
  assert.ok(s.core);
  // the connector itself (owner's switch on): fortune room, the question only, the sheet as the reading
  const sent = [];
  const chat = { on: () => true, ask: (room, input) => { sent.push([room, input]); return Promise.resolve({ ok: true, reply: "#key ok" }); } };
  const P = Core.pickProvider({ LQAIChat: chat }, M);
  assert.equal(P.id, "ai");
  const out = await P.send({ lang: "th", question: "Q", facts: "FACTS v1 · x", sheet: { secret: 1 }, kind: "chart" });
  assert.deepEqual(sent, [["fortune", { lang: "th", messages: [{ role: "user", text: "Q" }], reading: "FACTS v1 · x" }]], "only what is needed leaves");
  assert.deepEqual(out, { ok: true, text: "#key ok" });
  const crisis = { on: () => true, ask: () => Promise.resolve({ ok: false, crisis: true, panel: "crisis" }) };
  assert.deepEqual(await Core.pickProvider({ LQAIChat: crisis }, M).send({ lang: "th", question: "Q" }), { ok: false, crisis: true });
});
