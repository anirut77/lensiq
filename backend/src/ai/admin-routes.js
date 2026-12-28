// @ts-check
// backend/src/ai/admin-routes.js — the owner AI admin API (lane H8, owner entry 227): /admin/api/ai-admin/*, mounted by index.js AFTER the
// owner's admin session is checked (cookie + CSRF or bearer; a reviewer account is default-denied there). Reuses the existing owner
// auth: nothing here has a login of its own.
//   GET    /ai-admin/state                       master key state, provider types (with the country notices), providers, routes
//   GET    /ai-admin/dashboard?days=N            numbers only: requests, failures, fallbacks, tokens, estimated cost, crisis count
//   PUT    /ai-admin/providers/:id               the non-secret fields (re-auth: password + code, or the 5-minute window)
//   DELETE /ai-admin/providers/:id               remove (re-auth)
//   PUT    /ai-admin/providers/:id/secret        {key?, headers?}: needs 2-step ON and the password + a fresh code IN THIS REQUEST
//   DELETE /ai-admin/providers/:id/secret        clear the key and headers (same)
//   POST   /ai-admin/providers/:id/test          one fixed harmless sample to that provider; answers {ok, reason, ms} only; 10 an hour
//   PUT    /ai-admin/routes/:feature             chain, global daily cap, breaker N / minutes (re-auth)
// Answers never carry a key, an extra header value or any text a provider returned. Audit lines carry the provider id and last 4 only.
import { HttpError } from "../util.js";
import { hit } from "../store.js";
import { TEST_SAMPLE, callOne } from "./admin-chain.js";
import { assertId, checkSecretInput, dashboard, deleteProvider, deleteSecret, loadEntry, loadState, masterKeyState, saveProvider, saveRoute, saveSecret } from "./admin-store.js";
import { TYPES } from "./adapters/admin-types.js";
import { buildRequest, validateVerdict } from "./hoochat-classify.js";

export const TEST_PER_HOUR = 10;
/** @param {string} route */
export const isAiAdminRoute = route => route === "/ai-admin" || route.startsWith("/ai-admin/");

/** @typedef {{env: any, m: string, route: string, url: URL, deps: any, act: (a: string, d?: any) => Promise<any>,
 *   reauthed: () => Promise<any>, reauthedOptional: () => Promise<any>, inline: (precheck: (b: any) => void) => Promise<any>}} Ctx */

/** The fixed request of the test button (the feature's own prompt around ONE harmless sentence). */
function testRequest() {
  const r = buildRequest(TEST_SAMPLE, null);
  return { system: r.system, text: r.text, maxOutputTokens: 200, output: { name: "hoochat_classify", schema: r.schema } };
}

/** @param {Ctx} c @returns {Promise<[any, number]|null>} */
export async function aiAdminRoute(c) {
  const { env, m, route } = c;
  if (m === "GET" && route === "/ai-admin/state") return [await loadState(env), 200];
  if (m === "GET" && route === "/ai-admin/dashboard") {
    try { return [await dashboard(env, { days: c.url.searchParams.get("days"), now: c.deps && c.deps.now }), 200]; } catch {
      throw new HttpError(503, "the AI admin tables are missing (migration 0024)", { code: "tables_missing" });
    }
  }
  const pm = /^\/ai-admin\/providers\/([^/]{1,40})(\/secret|\/test)?$/.exec(route);
  if (pm) {
    const id = assertId(pm[1]);
    const sub = pm[2] || "";
    if (!sub && m === "PUT") {
      const b = await c.reauthed();
      const v = await saveProvider(env, id, b);
      await c.act("ai.admin.provider.saved", { id, type: v.type, enabled: v.enabled });
      return [v, 200];
    }
    if (!sub && m === "DELETE") {
      await c.reauthedOptional();
      const r = await deleteProvider(env, id);
      await c.act("ai.admin.provider.deleted", { id });
      return [r, 200];
    }
    if (sub === "/secret" && m === "PUT") {
      const b = await c.inline(raw => {
        checkSecretInput(raw);
        if (masterKeyState(env) !== "ok") throw new HttpError(503, "the server's master key (SECRETS_KEK) is not set", { code: "kek_missing" });
      });
      const v = await saveSecret(env, id, b);
      await c.act("ai.admin.secret.saved", { id, key: b.key !== undefined, headers: b.headers !== undefined, last4: v.last4 });
      return [v, 200];
    }
    if (sub === "/secret" && m === "DELETE") {
      await c.inline(() => {});
      const v = await deleteSecret(env, id);
      await c.act("ai.admin.secret.removed", { id });
      return [v, 200];
    }
    if (sub === "/test" && m === "POST") {
      const e = await loadEntry(env, id);
      if (!e) throw new HttpError(404, "unknown provider", { code: "not_found" });
      const rl = await hit(env.DB, "admin:ai_test", TEST_PER_HOUR, 3600);
      if (!rl.ok) throw new HttpError(429, "test limit reached — try again later", { retryAfter: rl.retryAfter, code: "too_many" });
      const t = TYPES[e.type];
      /** @type {string} */ let reason, ok = false, ms = 0;
      if (!e.master_key) reason = "kek_missing";
      else if (t.keyRequired && !e.has_key) reason = "key_missing";
      else if (t.keyRequired && !e.key) reason = "key_unreadable";
      else {
        const r = await callOne(e, testRequest(), validateVerdict, c.deps || {});
        ok = r.ok; reason = r.reason; ms = r.ms;
      }
      await c.act("ai.admin.provider.tested", { id, ok });
      return [{ ok, reason, ms }, 200];
    }
  }
  const rm = /^\/ai-admin\/routes\/([a-z_]{1,40})$/.exec(route);
  if (rm && m === "PUT") {
    const b = await c.reauthed();
    const r = await saveRoute(env, rm[1], b);
    await c.act("ai.admin.route.saved", { feature: rm[1], n: r.chain.length, cap: r.global_daily_cap });
    return [{ feature: rm[1], ...r }, 200];
  }
  return null;
}
