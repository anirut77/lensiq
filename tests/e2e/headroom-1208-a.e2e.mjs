// tests/e2e/headroom-1208-a.e2e.mjs — S3 headroom, group A (owner inbox 101): admin.html and tryon.html had no spare request under
// their locked S1 budgets (admin 594 / 700 KB, 17 / 17 requests; tryon 521 / 630 KB, 21 / 21 on main 9c85623a). Each moves its own
// stylesheet inline, verbatim (admin.css, tryon.css). Checks: tests/e2e/headroom-1208-kit.mjs (H1 spare, H2 same render).
// Team T2 headroom-1208; locked (evals-locks/headroom-1208.sha256) BEFORE the pages changed.
import { run } from "./headroom-1208-kit.mjs";

export const PAGES = [
  { page: "admin.html", inline: [{ css: "admin.css", link: '<link rel="stylesheet" href="admin.css?v=13">' }] },
  { page: "tryon.html", inline: [{ css: "tryon.css", link: '<link rel="stylesheet" href="tryon.css?v=2">' }] },
];

export default async function (ctx) { await run(ctx, PAGES); }
