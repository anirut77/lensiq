#!/usr/bin/env node
// tools/omr-x-templates.mjs — the printable X-sheet PDFs of the OMR pilot (S68, owner entry 207 item 1): the five pilot forms of
// tools/omr-intake.mjs (FORMS_PILOT: "ใช้ปากกาหรือดินสอ 2B" on every sheet, the "ไม่ตอบ" box wherever it fits, own exam codes).
// Each form is put into omr.html as an exam and printed with the page's own print button, so the PDF is exactly what a teacher
// prints: A4, 100 %, black and white. Local only (a server on 127.0.0.1 and headless Chrome); no photo, no person's data.
//   node tools/omr-x-templates.mjs [outDir]     default ~/Desktop/LENSIQ-review/omr/x-sheet-pilot
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "../tests/e2e/cdp.mjs";
import { assertFreeSpace } from "./disk-guard.mjs";
import { FORMS_PILOT } from "./omr-intake.mjs";
import { servePy } from "./serve-py.mjs";

assertFreeSpace({ label: "tools/omr-x-templates.mjs" });
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(process.argv[2] || join(homedir(), "Desktop", "LENSIQ-review", "omr", "x-sheet-pilot"));
const pad = v => String(v).padStart(4, "0");
const exams = FORMS_PILOT.map(f => ({ id: "t" + f.examCode, title: "LENSIQ", n: f.n, choices: f.choices, labels: f.labels, idDigits: 5, kind: "box",
  examCode: f.examCode, cancel: f.cancel, noAnswer: f.noAnswer || undefined, key: Array.from({ length: f.n }, () => []), sheets: [], created: 0 }));

mkdirSync(OUT, { recursive: true });
const srv = await servePy(REPO), browser = await launch();
try {
  const page = await browser.newPage(null, { initScripts: ["window.print = () => {};"] });
  await page.goto(`${srv.base}/omr.html`);
  for (const e of exams) {
    await page.evaluate(s => localStorage.setItem("lqomr-v1", s), JSON.stringify({ v: 1, cur: e.id, exams: [e] }));
    await page.reload();
    await page.waitFor(`!!window.__LQOMRP && !!window.LQOMRX && document.querySelectorAll("#sheetPreview svg rect").length >= ${e.n * e.choices}`, 15000);
    const t = await page.evaluate(async () => {
      window.__LQOMRP.noPrintCleanup = true; // the sheet stays in #printArea until the PDF is made
      document.getElementById("printBtn").click(); await document.fonts.ready;
      return document.querySelector("#printArea svg").textContent;
    });
    if (!/2B/.test(t) || /ไม่ตอบ/.test(t) !== !!e.noAnswer) throw new Error(`form ${pad(e.examCode)}: pen line / no-answer box not as planned`);
    const { data } = await page.send("Page.printToPDF", { preferCSSPageSize: true, printBackground: true });
    const pdf = Buffer.from(data, "base64"), pages = (pdf.toString("latin1").match(/\/Type\s*\/Page(?![a-z])/g) || []).length;
    if (pages !== 1) throw new Error(`form ${pad(e.examCode)}: ${pages} pages, expected 1`);
    const name = `x-sheet-${e.n}q-${e.choices}ch-${e.labels}-${e.cancel}${e.noAnswer ? "-noanswer" : ""}-code${pad(e.examCode)}.pdf`;
    writeFileSync(join(OUT, name), pdf);
    console.log(`${name}  ${Math.round(pdf.length / 1024)} KB, 1 page`);
  }
} finally { await browser.close(); await srv.stop(); }
