// tests/e2e/fortune-print-paper-en.e2e.mjs — A5 + 80 mm paper checks (fortune-print relock22), Chrome, English. Checks: tests/e2e/fortune-print-paper-kit.mjs.
import { run } from "./fortune-print-paper-kit.mjs";
export default async function (ctx) { await run(ctx, "en"); }
