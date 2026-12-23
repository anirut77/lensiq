// tests/e2e/omr-s63b-1223.e2e.mjs — S63b (owner entry 202) in the real omr.html: the optional "no answer" field is added by
// omr.js after the cancel field (omr.html keeps its bytes), starts off, is translated in EN / ZH, and an X-sheet exam made
// with it on prints a "ไม่ตอบ" column on its A4 preview; made with it off, the exam has no noAnswer and the preview no column.
// The pen / 2B line is printed on the preview. No console error.
import { assert } from "./cdp.mjs";
import { noErrors } from "./zones-lib.mjs";

export default async function (ctx) {
  const browser = await ctx.launch();
  try {
    const page = await browser.newPage(null, { initScripts: ["window.confirm = () => true;"] });
    await page.goto(`${ctx.base}/omr.html`);
    await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitFor(`!!window.__LQOMRP && !!window.LQOMR`, 5000);

    await ctx.check("omr S63b: the no-answer field sits after the cancel field, starts off, Thai text", async () => {
      const r = await page.evaluate(() => {
        const f = /** @type {HTMLFormElement} */ (document.getElementById("newExam")), s = f.elements.namedItem("noAnswer");
        const lab = s && s.closest("label"), prev = lab && lab.previousElementSibling;
        return { has: !!s, val: s && s.value, opts: s ? Array.from(s.options).map(o => o.value) : [], cls: lab && lab.className,
          prevHasCancel: !!(prev && prev.querySelector("select[name=cancel]")), text: lab && lab.textContent, n: f.querySelectorAll("select[name=noAnswer]").length };
      });
      assert(r.has && r.n === 1, "one noAnswer select " + JSON.stringify(r));
      assert(r.val === "off" && r.opts.join() === "off,on", "off first " + JSON.stringify(r));
      assert(r.cls === "om-field" && r.prevHasCancel, "after the cancel field " + JSON.stringify(r));
      assert(/ไม่ตอบ/.test(r.text || ""), "Thai label " + r.text);
    });

    await ctx.check("omr S63b: EN / ZH translate the field (no Thai left), back to Thai", async () => {
      for (const l of ["en", "zh"]) {
        await page.evaluate(lang => window.LQI18N.setLang(lang), l);
        await page.waitFor(`window.LQI18N.lang === ${JSON.stringify(l)} && !/[\\u0E00-\\u0E7F]/.test(document.querySelector("select[name=noAnswer]").closest("label").textContent)`, 8000);
      }
      await page.evaluate(() => window.LQI18N.setLang("th"));
      await page.waitFor(`/ไม่ตอบ/.test(document.querySelector("select[name=noAnswer]").closest("label").textContent)`, 5000);
    });

    const make = async (title, none) => {
      await page.evaluate(([t, on]) => { const f = /** @type {HTMLFormElement} */ (document.getElementById("newExam")); document.getElementById("newWrap").open = true;
        const k = f.elements.kind; k.value = "box"; k.dispatchEvent(new Event("change", { bubbles: true }));
        f.elements.title.value = t; f.elements.n.value = "20"; f.elements.choices.value = "4"; f.elements.idDigits.value = "0";
        f.elements.noAnswer.value = on ? "on" : "off"; }, [title, none]);
      await page.waitFor(`!!window.LQOMRX && window.LQOMR.boxReady()`, 8000);
      await page.evaluate(() => document.getElementById("newExam").requestSubmit());
      await page.waitFor(`window.__LQOMRP.state.exams.some(e => e.title === ${JSON.stringify(title)}) && document.querySelectorAll("#sheetPreview svg rect").length >= 80`, 8000);
      return page.evaluate(t => { const e = window.__LQOMRP.state.exams.find(x => x.title === t), svg = document.querySelector("#sheetPreview svg");
        return { noAnswer: e.noAnswer, text: svg.textContent, rects: svg.querySelectorAll("rect").length }; }, title);
    };

    await ctx.check("omr S63b: X-sheet exam with the field on has the no-answer column and the pen / 2B line", async () => {
      const r = await make("With none", true);
      assert(r.noAnswer === true, "exam.noAnswer " + JSON.stringify(r.noAnswer));
      assert(/ไม่ตอบ/.test(r.text), "ไม่ตอบ heading on the preview");
      assert(/2B/.test(r.text), "pen / 2B line on the preview");
      const off = await make("Without none", false);
      assert(off.noAnswer === undefined, "off: no noAnswer " + JSON.stringify(off.noAnswer));
      assert(!/ไม่ตอบ/.test(off.text) && /2B/.test(off.text), "off: no column, pen line still printed");
      assert(r.rects - off.rects === 20, "one extra box per row: " + r.rects + " vs " + off.rects);
    });

    await ctx.check("omr S63b: no console error", async () => { noErrors(page); });
    await page.close();
  } finally { await browser.close(); }
}
