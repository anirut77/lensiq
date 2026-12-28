// @ts-check
// backend/src/ai/adapters/xai.js — xAI Grok (lane H8, owner entry 227), plain fetch, no SDK. OpenAI-compatible chat completions.
//   POST https://api.x.ai/v1/chat/completions   Authorization: Bearer <key set by the owner in the AI admin page>
//   JSON: response_format json_schema (strict). The model id is whatever the owner types (free text).
//   Used only through the owner AI admin (admin-types.js); not in the gateway's provider table. Data goes to the United States
//   (provider terms: owner / lawyer to confirm; see docs/ADMIN-AI.md).
import { makeAdapter } from "./oaicompat.js";

export const ENDPOINT = "https://api.x.ai/v1/chat/completions";

export const adapter = makeAdapter({
  id: "xai",
  region: "us",
  endpoint: () => ENDPOINT,
  jsonMode: () => "json_schema",
  tokenParam: "max_tokens",
  vision: () => false
});
