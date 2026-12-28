// @ts-check
// backend/src/ai/adapters/admin-types.js — the provider TYPES the owner can add in the AI admin page (lane H8, owner entry 227):
// OpenAI, Anthropic, Google Gemini, xAI Grok, DeepSeek, Alibaba Qwen (DashScope), Moonshot Kimi, Zhipu GLM, OpenRouter and
// "Custom / Local AI" (any OpenAI-compatible HTTPS endpoint). This file (with its siblings) is the only place that names providers;
// the admin store / chain / routes only read the flags below (needsBaseUrl, needsWorkspace, keyRequired), so they stay provider-neutral.
// The model id, timeout, prices and region note are typed by the owner per entry (nothing is hard-coded here).
//
// PDPA: every type carries the text the owner reads before turning it on: the customer's message goes to that provider's country.
// FOR LAWYER (owner accepted the cross-border note, inbox 227 addendum): wording and the country of each processor must be checked
// against the provider's current terms by the lawyer before go-live.
import { adapter as anthropic } from "./anthropic.js";
import { adapter as custom } from "./custom.js";
import { adapter as dashscope, validWorkspaceId } from "./dashscope.js";
import { adapter as deepseek } from "./deepseek.js";
import { adapter as gemini } from "./gemini.js";
import { adapter as kimi } from "./kimi.js";
import { adapter as openai } from "./openai.js";
import { adapter as openrouter } from "./openrouter.js";
import { adapter as xai } from "./xai.js";
import { adapter as zai } from "./zai.js";

export const NOTICE_FOR_LAWYER = true;

/** @typedef {{th: string, en: string, zh: string}} L3 */
/** @typedef {{id: string, label: string, adapter: any, country: string, notice: L3, noticeForLawyer: boolean, needsBaseUrl: boolean,
 *   needsWorkspace: boolean, keyRequired: boolean, checkWorkspace?: (v: any) => boolean}} AdminType */

/** @param {string} th @param {string} en @param {string} zh @returns {L3} */
const L = (th, en, zh) => ({ th, en, zh });
const base = { noticeForLawyer: true, needsBaseUrl: false, needsWorkspace: false, keyRequired: true };

/** @type {Readonly<Record<string, AdminType>>} */
export const TYPES = Object.freeze({
  openai: { ...base, id: "openai", label: "OpenAI", adapter: openai, country: "US", notice: L(
    "ข้อความของลูกค้าถูกส่งไปประมวลผลที่ OpenAI ในประเทศสหรัฐอเมริกา",
    "The customer's message is sent to OpenAI, processed in the United States.",
    "客户的消息将发送到美国的 OpenAI 处理。") },
  anthropic: { ...base, id: "anthropic", label: "Anthropic (Claude)", adapter: anthropic, country: "US", notice: L(
    "ข้อความของลูกค้าถูกส่งไปประมวลผลที่ Anthropic (Claude) ซึ่งประมวลผลในประเทศสหรัฐอเมริกาและอาจรวมถึงประเทศอื่น",
    "The customer's message is sent to Anthropic (Claude), processed in the United States and possibly other countries.",
    "客户的消息将发送到 Anthropic（Claude），在美国及可能的其他国家处理。") },
  gemini: { ...base, id: "gemini", label: "Google Gemini", adapter: gemini, country: "any", notice: L(
    "ข้อความของลูกค้าถูกส่งไปประมวลผลที่ Google (Gemini) ซึ่งอาจประมวลผลในประเทศใดก็ได้ รวมถึงสหรัฐอเมริกา (ใช้บัญชีแบบชำระเงินเท่านั้น)",
    "The customer's message is sent to Google (Gemini), which may process it in any country, including the United States (paid tier only).",
    "客户的消息将发送到 Google（Gemini），可能在包括美国在内的任何国家处理（仅限付费版）。") },
  xai: { ...base, id: "xai", label: "xAI Grok", adapter: xai, country: "US", notice: L(
    "ข้อความของลูกค้าถูกส่งไปประมวลผลที่ xAI (Grok) ในประเทศสหรัฐอเมริกา",
    "The customer's message is sent to xAI (Grok), processed in the United States.",
    "客户的消息将发送到美国的 xAI（Grok）处理。") },
  deepseek: { ...base, id: "deepseek", label: "DeepSeek", adapter: deepseek, country: "CN", notice: L(
    "ข้อความของลูกค้าถูกส่งไปประมวลผลที่ DeepSeek ซึ่งเป็นบริษัทในประเทศจีน ข้อมูลอาจถูกประมวลผลในประเทศจีน",
    "The customer's message is sent to DeepSeek, a company in China; it may be processed in China.",
    "客户的消息将发送到中国公司 DeepSeek，可能在中国境内处理。") },
  dashscope: { ...base, id: "dashscope", label: "Alibaba Qwen (DashScope)", adapter: dashscope, country: "SG/CN", needsWorkspace: true, checkWorkspace: validWorkspaceId, notice: L(
    "ข้อความของลูกค้าถูกส่งไปประมวลผลที่ Alibaba Cloud (Qwen) เซิร์ฟเวอร์สิงคโปร์ ผู้ให้บริการเป็นบริษัทจีน",
    "The customer's message is sent to Alibaba Cloud (Qwen), Singapore servers; the provider is a Chinese company.",
    "客户的消息将发送到阿里云（通义千问）新加坡服务器处理，服务商为中国公司。") },
  kimi: { ...base, id: "kimi", label: "Moonshot Kimi", adapter: kimi, country: "SG/CN", notice: L(
    "ข้อความของลูกค้าถูกส่งไปประมวลผลที่ Moonshot (Kimi) เซิร์ฟเวอร์สิงคโปร์ ผู้ให้บริการเป็นบริษัทจีน",
    "The customer's message is sent to Moonshot (Kimi), Singapore servers; the provider is a Chinese company.",
    "客户的消息将发送到月之暗面（Kimi）新加坡服务器处理，服务商为中国公司。") },
  zai: { ...base, id: "zai", label: "Zhipu GLM (z.ai)", adapter: zai, country: "SG/CN", notice: L(
    "ข้อความของลูกค้าถูกส่งไปประมวลผลที่ Zhipu (GLM) เซิร์ฟเวอร์สิงคโปร์ ผู้ให้บริการเป็นบริษัทจีน",
    "The customer's message is sent to Zhipu (GLM), Singapore servers; the provider is a Chinese company.",
    "客户的消息将发送到智谱（GLM）新加坡服务器处理，服务商为中国公司。") },
  openrouter: { ...base, id: "openrouter", label: "OpenRouter", adapter: openrouter, country: "US+", notice: L(
    "ข้อความของลูกค้าถูกส่งผ่าน OpenRouter (สหรัฐอเมริกา) ไปยังผู้ให้บริการโมเดลรายอื่นตามโมเดลที่เลือก ซึ่งอาจอยู่ในหลายประเทศ",
    "The customer's message goes through OpenRouter (United States) to the model provider behind the model you choose, which may be in several countries.",
    "客户的消息将经由 OpenRouter（美国）转发给所选模型背后的模型服务商，可能位于多个国家。") },
  custom: { ...base, id: "custom", label: "Custom / Local AI", adapter: custom, country: "owner", needsBaseUrl: true, keyRequired: false, notice: L(
    "ข้อความของลูกค้าถูกส่งไปยังเซิร์ฟเวอร์ AI ของคุณเอง (ต้องเป็น HTTPS) ประเทศที่ประมวลผลขึ้นอยู่กับที่ตั้งเซิร์ฟเวอร์ของคุณ",
    "The customer's message is sent to your own AI server (HTTPS only); the country depends on where your own server is.",
    "客户的消息将发送到您自己的 AI 服务器（仅限 HTTPS），处理所在国家取决于您服务器的位置。") }
});

export const TYPE_IDS = Object.freeze(Object.keys(TYPES));

/** Public, secret-free view of every type for the admin page. */
export const publicTypes = () => TYPE_IDS.map(id => {
  const t = TYPES[id];
  return { id, label: t.label, country: t.country, notice: t.notice, needs_base_url: t.needsBaseUrl, needs_workspace: t.needsWorkspace, key_required: t.keyRequired };
});
