"use strict";
// tests/unit/ai-chat-mock-provider.js — the MOCK provider of the S9 AI chat tests (owner entries 116 + 117). It implements
// the gateway adapter interface (docs/AI-GATEWAY.md §3: {id, capabilities(model), region(model), call(req, entry, ctx)})
// and is injected through deps.aiAdapters only; it is never registered in backend/src/ai/adapters/index.js. It answers
// from a script, records every call, and has no network code at all.

/**
 * @param {string} id the provider id it stands in for (must be a known id, e.g. "anthropic")
 * @param {(n: number, req: any, entry: any) => any} [script] returns an adapter result; default: a short reply
 */
function mockProvider(id = "anthropic", script) {
  const calls = [];
  const def = (n, req) => ({ ok: true, json: req.output && req.output.name === "fakjai_chat" ? { reply: "ฟังดูเหนื่อยมากเลยนะ", exercise: null } : { reply: "ตามตำราเชื่อว่าช่วงนี้ค่อยเป็นค่อยไปได้" },
    model: "mock-model", usage: { inputTokens: 200, outputTokens: 40 }, providerRequestId: "mock-1" });
  return {
    calls,
    adapter: {
      id,
      capabilities: () => ({ vision: false, jsonSchema: "native" }),
      region: () => "mock-region",
      async call(req, entry, ctx) {
        calls.push({ req, entry, keyLen: ctx && typeof ctx.key === "string" ? ctx.key.length : 0 });
        return (script || def)(calls.length, req, entry);
      }
    }
  };
}

module.exports = { mockProvider };
