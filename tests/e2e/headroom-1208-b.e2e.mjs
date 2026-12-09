// tests/e2e/headroom-1208-b.e2e.mjs — S3 headroom, group B (owner inbox 101): about, cat-hr, exam, privacy, retail and solutions had
// no spare request under their locked S1 budgets on main 9c85623a (about 272 / 300 KB 15 / 15, cat-hr 298 / 350 20 / 20, exam
// 411 / 450 22 / 22, privacy 415 / 440 19 / 19, retail 310 / 340 19 / 19, solutions 428 / 490 20 / 20). Each moves one stylesheet
// inline, verbatim; the seven cat-*.html pages are built by tools/cat-pages.mjs, which now writes solutions.css inline in all of
// them. Checks: tests/e2e/headroom-1208-kit.mjs (H1 spare for the six listed pages, H2 same render).
// Team T2 headroom-1208; locked (evals-locks/headroom-1208.sha256) BEFORE the pages changed.
import { run } from "./headroom-1208-kit.mjs";

const SOL = { css: "solutions.css", link: '<link rel="stylesheet" href="solutions.css?v=5">' };
export const PAGES = [
  { page: "about.html", inline: [{ css: "about.css", link: '<link rel="stylesheet" href="about.css?v=1">' }] },
  { page: "cat-hr.html", inline: [SOL] },
  { page: "exam.html", inline: [{ css: "exam.css", link: '<link rel="stylesheet" href="exam.css?v=4">' }] },
  { page: "privacy.html", inline: [{ css: "legal.css", link: '<link rel="stylesheet" href="legal.css?v=3">' }] },
  { page: "retail.html", inline: [{ css: "products.css", link: '<link rel="stylesheet" href="products.css?v=3">' }] },
  { page: "solutions.html", inline: [SOL] },
];

export default async function (ctx) { await run(ctx, PAGES); }
