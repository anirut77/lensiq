// @ts-check
// backend/src/ai/chat-route.js — POST /v1/ai/fortune_chat | /v1/ai/fakjai_chat (owner entries 116 + 117, slot S9).
// The locks and their order are described in ai/chat.js. This file only wires them: AI_CHAT -> body -> crisis (answered at
// once, nothing else touched) -> shape -> the gateway (aiRoute) with the hard caps from the Worker vars.
import { HttpError, log, readJson, readText } from "../util.js";
import { AI_CHAT_OFF_BODY, CRISIS_BODY, LIMITS, aiChatEnabled, chatCaps, clampCaps, cleanChatInput, crisisIn, isChatFeature } from "./chat.js";
import { aiRoute } from "./gateway.js";

const isObj = /** @param {any} v */ v => v != null && typeof v === "object" && !Array.isArray(v);
const fb = /** @param {string} reason @param {number} status */ (reason, status) => [{ fallback: true, reason, error: reason === "bad_input" ? "invalid input" : "invalid request" }, status];

/**
 * S9-D (item 71): the crisis check BEFORE the request counter and the tester gate (index.js calls this right after the
 * AI_CHAT switch). It reads the body once (a JSON body within LIMITS.bodyBytes) and answers the crisis panel path when the
 * crisis net sees a signal: no D1, no Turnstile, no provider; the log line carries the feature id only. Otherwise it hands
 * back a request with the SAME bytes and headers, and that request goes on through the counter, the tester gate and
 * chatRoute exactly as before (a wrong content type, a declared oversize or a foreign Origin: the request untouched). Only a
 * body that turns out larger than the limit while being read is answered here (413, as chatRoute would). Request.clone()
 * is not used: cancelling one branch of a cloned body never settles until the other branch is cancelled too.
 * @param {any} env @param {Request} request @param {string} featureId @param {boolean} originOk
 * @returns {Promise<{early?: [any, number], request: Request}>}
 */
export async function crisisFirst(env, request, featureId, originOk) {
  const untouched = { request };
  if (!originOk || !aiChatEnabled(env) || !isChatFeature(featureId) || request.method !== "POST") return untouched;
  const ct = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  const cl = request.headers.get("Content-Length");
  if (ct !== "application/json" || (cl != null && !(Number(cl) <= LIMITS.bodyBytes))) return untouched;
  let text;
  try { text = await readText(request, LIMITS.bodyBytes); } catch (e) { return { early: /** @type {[any, number]} */ (fb("bad_request", e instanceof HttpError ? e.status : 400)), request }; }
  let body = null;
  try { body = JSON.parse(text); } catch { /* chatRoute answers it */ }
  if (isObj(body) && crisisIn(body.input)) {
    log("ai.chat.crisis", { feature: featureId }); // a counter only: no text, no caller
    return { early: [CRISIS_BODY, 200], request };
  }
  const headers = new Headers(request.headers);
  headers.delete("Content-Length"); // the runtime sets it for the same bytes
  return { request: new Request(request.url, { method: "POST", headers, body: text }) };
}

/**
 * POST /v1/ai/fortune_chat | /v1/ai/fakjai_chat (index.js: AI_CHAT, crisisFirst, Origin and the tester gate are checked before).
 * Crisis first, then the shape, then the gateway with the hard caps. Returns [body, status].
 * @param {any} env @param {Request} request @param {string} featureId @param {any} [deps] @param {any} [ctx]
 */
export async function chatRoute(env, request, featureId, deps = {}, ctx = {}) {
  if (!aiChatEnabled(env) || !isChatFeature(featureId)) return [AI_CHAT_OFF_BODY, 404];
  let body;
  try { body = await readJson(request, LIMITS.bodyBytes); } catch (e) { return fb("bad_request", e instanceof HttpError ? e.status : 400); }
  if (!isObj(body)) return fb("bad_request", 400);
  if (crisisIn(body.input)) {
    log("ai.chat.crisis", { feature: featureId }); // a counter only: no text, no caller
    return [CRISIS_BODY, 200];
  }
  try { cleanChatInput(featureId, body.input); } catch { return fb("bad_input", 400); }
  // the gateway reads the same bytes again (the body was consumed above); headers kept (Turnstile, Origin, caller)
  const headers = new Headers(request.headers);
  headers.delete("Content-Length"); // the re-serialised body may differ in length; the runtime sets it
  const again = new Request(request.url, { method: "POST", headers, body: JSON.stringify(body) });
  const caps = chatCaps(env, featureId);
  return aiRoute(env, again, featureId, deps, { ...ctx, clamp: (/** @type {any} */ fs) => clampCaps(fs, caps) });
}
