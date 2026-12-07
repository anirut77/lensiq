// tests/e2e/crowd-dense.e2e.mjs — Crowd F6/A4 (owner entry 93): the dense-scene warning on crowd.html. Written and locked
// (evals-locks/crowd-dense-1207.sha256) BEFORE the product change, with its synthetic set (tests/fixtures/crowd-dense/ =
// ~/LENSIQ-field/evals/crowd-dense-1207/, tools/crowd-dense-gen.mjs; simulated person-detector output, no images).
// Every scene of the set plays on the page through the scripted detector (?fakedet), from Stop / Start camera, for 10 frames
// (5 Hz, its 8 frames repeating), as in PROTOCOL.md and tools/crowd-dense-eval.mjs. A full-frame zone is drawn.
//   dense / crowded (16 scenes): the "ภาพหนาแน่นเกินไป ตัวเลขอาจต่ำกว่าจริง" warning (#crDense, role=alert) appears and stays
//     for the rest of the window; while it shows, the live tile is "≥ N" or "—" (never a plain number) and the zone line
//     shows "≥ N" too.
//   sparse / medium (16 scenes): the warning never shows; the live tile is a plain number (or the existing "≈ N" estimate).
//   a dense scene followed by a sparse one without a restart: the warning goes away by itself and the plain number returns.
//   English and Chinese: the same warning in that language, no Thai left in it, the tile "≥ N".
import { readFileSync } from "node:fs";
import { openSeeded, startFake, noErrors, assert, sleep } from "./zones-lib.mjs";

const SET = JSON.parse(readFileSync(new URL("../fixtures/crowd-dense/frames.json", import.meta.url), "utf8"));
const MAN = JSON.parse(readFileSync(new URL("../fixtures/crowd-dense/manifest.json", import.meta.url), "utf8"));
const DENSE = new Map(MAN.scenes.map(s => [s.id, s.dense]));
const PLAY_FRAMES = 10;
const ZONE = { id: "z1", name: "ทั้งภาพ", role: "area", cap: 0, area: 0, poly: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }] };
const TH = "ภาพหนาแน่นเกินไป ตัวเลขอาจต่ำกว่าจริง";

// the scripted detector plays window.__CD.fr (fixture frames) in order, repeating, for `left` frames; then empty frames
const CYCLE = () => {
  window.__LQ_FAKE_DET = key => {
    const c = window.__CD;
    if (key !== "crowd" || !c || c.left <= 0) return [];
    const f = c.fr[c.i++ % c.fr.length]; c.left--;
    return f.map(a => ({ x: a[0] / 1000, y: a[1] / 1000, w: a[2] / 1000, h: a[3] / 1000, score: a[4] / 100 }));
  };
};
const SAMPLE = `(() => { const d = document.getElementById("crDense"), t = document.querySelector("#tiles .tile .v");
  return { dense: !!d && !d.hidden, role: d && d.getAttribute("role"), text: d ? d.textContent : "", tile: t ? t.textContent.trim() : "",
    zones: [...document.querySelectorAll("#zoneState li")].map(li => li.textContent).join(" | "), served: window.__CD ? window.__CD.i : 0 }; })()`;

/** Stop, load the scene, Start; sample the page until the window's frames have been shown @returns {Promise<any[]>} */
async function playScene(page, scene, frames = PLAY_FRAMES) {
  await page.evaluate(() => document.getElementById("stopCam").click());
  await page.waitFor(`!__LQZ.zc.running && document.getElementById("crDense").hidden`, 5000); // Stop clears the warning
  await page.evaluate((fr, n) => { window.__CD = { fr, i: 0, left: n }; }, scene.frames, frames);
  await startFake(page, CYCLE);
  const out = [];
  const t0 = Date.now();
  for (;;) {
    out.push(await page.evaluate(SAMPLE));
    if (out[out.length - 1].served >= frames) { await sleep(120); out.push(await page.evaluate(SAMPLE)); break; }
    if (Date.now() - t0 > 15000) throw new Error(scene.id + ": the scripted detector was not called " + frames + " times in 15 s");
    await sleep(40);
  }
  return out.filter(s => s.served > 0);
}

function checkDense(id, ss, phrase) {
  const first = ss.findIndex(s => s.dense);
  assert(first >= 0, `${id}: dense scene, the warning never showed: ${JSON.stringify(ss.slice(-2))}`);
  const after = ss.slice(first);
  assert(after.every(s => s.dense), `${id}: the warning went away within the dense window`);
  for (const s of after) {
    assert(s.role === "alert" && s.text.includes(phrase), `${id}: warning role / text ${JSON.stringify(s)}`);
    assert(/^(≥ \d+|—)$/.test(s.tile), `${id}: while the warning shows the tile must be "≥ N" or "—", got ${JSON.stringify(s.tile)}`);
  }
  assert(/≥ \d+/.test(after[after.length - 1].zones), `${id}: the zone line shows a lower bound: ${after[after.length - 1].zones}`);
}
function checkSparse(id, ss) {
  for (const s of ss) {
    assert(!s.dense, `${id}: sparse / medium scene raised the dense warning: ${JSON.stringify(s)}`);
    assert(/^(≈ )?\d+$/.test(s.tile), `${id}: tile must be a plain number here, got ${JSON.stringify(s.tile)}`);
    assert(!/≥/.test(s.zones), `${id}: zone line shows a lower bound: ${s.zones}`);
  }
}

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  try {
    for (const set of ["sparse", "medium", "dense", "crowded"]) {
      const scenes = SET.scenes.filter(s => s.set === set);
      await check(`${set}: ${scenes.length} scenes, ${set === "dense" || set === "crowded" ? "every one warns (≥ N / —)" : "none warns (plain number)"}`, async () => {
        assert(scenes.length === 8, set + ": 8 scenes in the locked set");
        const page = await openSeeded(browser, base, fakeCams, "crowd.html", "lqcr", { zones: [ZONE], settings: { siteName: "Hall", sound: false } });
        for (const sc of scenes) {
          const ss = await playScene(page, sc);
          if (DENSE.get(sc.id)) checkDense(sc.id, ss, TH); else checkSparse(sc.id, ss);
        }
        await page.evaluate(() => document.getElementById("stopCam").click());
        noErrors(page);
        await page.close();
      });
    }

    await check("dense then sparse without a restart: the warning clears by itself and the plain number returns", async () => {
      const page = await openSeeded(browser, base, fakeCams, "crowd.html", "lqcr", { zones: [ZONE], settings: { siteName: "Hall", sound: false } });
      const crowded = SET.scenes.find(s => s.set === "crowded"), sparse = SET.scenes.find(s => s.set === "sparse" && s.frames[0].length >= 3);
      const ss = await playScene(page, crowded, 15);
      checkDense(crowded.id, ss, TH);
      await page.evaluate(fr => { window.__CD = { fr, i: 0, left: 1e9 }; }, sparse.frames);
      await page.waitFor(`document.getElementById("crDense").hidden && /^\\d+$/.test(document.querySelector("#tiles .tile .v").textContent.trim())`, 8000);
      await page.evaluate(() => document.getElementById("stopCam").click());
      noErrors(page);
      await page.close();
    });

    for (const [lang, re] of [["en", /Scene too crowded: the number may be lower than the real count/], ["zh", /画面过于拥挤，数字可能低于实际人数/]]) {
      await check(`${lang}: the dense warning and the "≥ N" tile in ${lang === "en" ? "English" : "Chinese"}, no Thai`, async () => {
        const page = await openSeeded(browser, base, fakeCams, "crowd.html", "lqcr", { zones: [{ ...ZONE, name: "All" }], settings: { siteName: "Hall", sound: false }, query: "&lang=" + lang });
        const sc = SET.scenes.find(s => s.set === "crowded");
        const ss = await playScene(page, sc);
        const first = ss.findIndex(s => s.dense);
        assert(first >= 0, lang + ": the warning never showed");
        const s = ss[ss.length - 1];
        assert(s.dense && re.test(s.text) && !/[฀-๿]/.test(s.text), `${lang}: warning text ${JSON.stringify(s.text)}`);
        assert(/^(≥ \d+|—)$/.test(s.tile), `${lang}: tile ${s.tile}`);
        const sub = await page.evaluate(() => document.querySelector("#tiles .tile .s").textContent);
        assert(!/[฀-๿]/.test(sub) && re.test(sub), `${lang}: tile note ${JSON.stringify(sub)}`);
        await page.evaluate(() => document.getElementById("stopCam").click());
        noErrors(page);
        await page.close();
      });
    }
  } finally { await browser.close(); }
}
