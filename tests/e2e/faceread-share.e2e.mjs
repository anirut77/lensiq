// tests/e2e/faceread-share.e2e.mjs — acceptance sheet docs/acceptance/faceread.md row X, "share" item.
// REWRITE 2026-12-03 (phase fortune-print relock3, equal or stricter; reviewer verdict B on fortune-print 2680633d): the page's own
// share card (#frShare / #frPhotoCard / #frCardImg / #frToast) was replaced by the one shared dialog of fortune-share.js
// (button [data-lq-sp="share"] -> #lqShareDlg with its actions native / line / fb / save / close, the switch #lqSpPhoto, the
// preview #lqSpPreview, the toast #lqSpToast). The same contract, now through that dialog. Two visible changes follow: sharing
// takes one more tap (the dialog opens first, then its share-sheet action) and the photo choice is no longer remembered (the
// switch is off every time the dialog opens).
// A reading is made with the test detector (?fakedet on localhost: a scripted face, no model, no person, no photo of anyone:
// the upload is a plain grey picture). Per language TH / EN / ZH:
//  S1 Web Share available: through the dialog's share-sheet action, one PNG card 1080 x 1350 is handed to navigator.share with a
//     title and a text in the chosen language (EN / ZH: no Thai letters in the title, the text or the file name); the card is
//     shown in the dialog;
//  S2 photo OFF by default: the result photo (#frResCanvas) is not drawn on the card (a real drawImage counter, 0); with "put my
//     photo on the card" ticked it is (above 0); closed and opened again, the switch is off and the photo is not drawn again;
//  S3 no Web Share: no share-sheet action; "save image" gives one .png download and a toast in the chosen language;
//  S4 nothing is sent anywhere: no request leaves the page while the card is made, shared and saved;
//  S5 crisis state: no share or print control is visible and LQShare.share() / LQShare.print() refuse (nothing shared, printed).
import { assert } from "./cdp.mjs";

const THAI = /[฀-๿]/;
const INIT = `window.__LQ_FAKE_DET = function () { return [{ x: 0.3, y: 0.2, w: 0.4, h: 0.55, score: 0.97 }]; };
  window.__shared = []; window.__downloads = []; window.__drawsFromResult = 0; window.__printed = 0;
  window.print = function () { window.__printed++; };
  window.__vis = function (e) { if (!e || !e.isConnected) return false; for (var a = e; a; a = a.parentElement) { if (a.hidden) return false;
    var c = getComputedStyle(a); if (c.display === "none" || c.visibility === "hidden") return false; } var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  (function () {
    var d = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (src) { if (src && src.id === "frResCanvas" && this.canvas && this.canvas.width === 1080) window.__drawsFromResult++; return d.apply(this, arguments); };
    var c = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__downloads.push(this.download); return; } return c.apply(this, arguments); };
  })();`;
const SHARE_ON = `navigator.canShare = function () { return true; };
  navigator.share = function (d) { window.__shared.push(d); return Promise.resolve(); };`;
const SHARE_OFF = "navigator.canShare = undefined; navigator.share = undefined;";
const GREY = async () => {
  const cv = document.createElement("canvas"); cv.width = 640; cv.height = 480;
  const g = cv.getContext("2d"); g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, 640, 480);
  const blob = await new Promise(r => cv.toBlob(r, "image/jpeg", 0.9));
  const inp = document.querySelector("#frFile"), dt = new DataTransfer();
  dt.items.add(new File([blob], "grey.jpg", { type: "image/jpeg" })); inp.files = dt.files;
  inp.dispatchEvent(new Event("change", { bubbles: true }));
};
// the dialog is open and its card is drawn (LQShare.last is set after each render)
const DRAWN = "(() => { const d = document.querySelector('#lqShareDlg'), i = document.querySelector('#lqSpPreview'); return !!(d && !d.hidden && window.LQShare.last && i && /^blob:|^data:/.test(i.src)); })()";
const OPEN = () => { const b = [...document.querySelectorAll('[data-lq-sp="share"]')].find(window.__vis); if (!b) return false; b.click(); return true; };
const sentSince = (p, n) => p.requests.slice(n).filter(r => /^(https?|wss?):/i.test(r.url) && !/\/fonts?\/|\.woff2?(\?|$)|fonts\.g(static|oogleapis)\.com/.test(r.url));

async function reading(browser, base, lang, extra) {
  const p = await browser.newPage(null, { initScripts: [INIT, extra], isolated: true, timeout: 30000 });
  await p.goto(`${base}/faceread.html?lang=${lang}&fakedet`);
  await p.waitFor("!!window.FRCore && !!document.querySelector('#frFile') && !!window.LQI18N", 20000);
  await p.evaluate(GREY);
  await p.waitFor("(() => { const f = document.querySelector('#frForce'); if (f && !f.hidden) f.click(); return !document.querySelector('#frResult').hidden && document.querySelector('#frNarr').textContent.trim().length > 20 && document.querySelector('#frNarr').getAttribute('aria-busy') !== 'true'; })()", 30000);
  await p.waitFor("!!window.LQShare && !!window.LQShare.ready", 20000);
  await p.evaluate(() => window.LQShare.ready());
  return p;
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const lang of ["th", "en", "zh"]) {
      await check(`faceread share ${lang}: S1 card handed to Web Share in ${lang} through the dialog, S2 photo off by default / on when ticked / off on reopen, S4 nothing sent`, async () => {
        const p = await reading(browser, base, lang, SHARE_ON);
        const before = p.requests.length;
        assert(await p.evaluate(OPEN), "a visible share button with the result");
        await p.waitFor(DRAWN, 15000);
        const d0 = await p.evaluate(() => { const ph = document.querySelector("#lqSpPhoto"), nat = document.querySelector('#lqShareDlg [data-lq-sp-act="native"]');
          return { photoVis: window.__vis(ph), photoOn: ph.checked, native: window.__vis(nat), last: window.LQShare.last.photo, draws: window.__drawsFromResult, shared: window.__shared.length }; });
        assert(d0.photoVis && d0.photoOn === false && d0.last === false, "S2: the photo switch is shown and off by default: " + JSON.stringify(d0));
        assert(d0.draws === 0, "S2: the photo is not on the card by default (draws from the result photo: " + d0.draws + ")");
        assert(d0.native && d0.shared === 0, "S1: the share-sheet action is offered and nothing is shared before it is tapped: " + JSON.stringify(d0));
        await p.evaluate(() => document.querySelector('#lqShareDlg [data-lq-sp-act="native"]').click());
        await p.waitFor("window.__shared.length === 1", 15000);
        const s = await p.evaluate(async () => {
          const d = window.__shared[0], f = d.files && d.files[0], bm = f ? await createImageBitmap(f) : null;
          return { n: d.files ? d.files.length : 0, type: f && f.type, name: f && f.name, w: bm && bm.width, h: bm && bm.height, title: d.title, text: d.text,
            shown: window.__vis(document.querySelector("#lqSpPreview")), draws: window.__drawsFromResult };
        });
        assert(s.n === 1 && s.type === "image/png" && /\.png$/.test(s.name) && s.w === 1080 && s.h === 1350, "one PNG card 1080x1350: " + JSON.stringify(s));
        assert(s.title && s.title.length > 3 && s.text && s.text.length > 3, "title and text: " + JSON.stringify(s));
        if (lang !== "th") assert(!THAI.test(s.title + " " + s.text + " " + s.name), `${lang}: no Thai in the shared title / text / file name: ` + JSON.stringify(s));
        assert(s.shown, "the card is shown in the dialog");
        assert(s.draws === 0, "S2: the shared card has no photo by default (draws: " + s.draws + ")");
        // the user's own choice: tick "put my photo on the card", then share again
        await p.evaluate(() => { const c = document.querySelector("#lqSpPhoto"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
        await p.waitFor("window.__drawsFromResult > 0 && !!window.LQShare.last && window.LQShare.last.photo === true", 15000);
        await p.evaluate(() => document.querySelector('#lqShareDlg [data-lq-sp-act="native"]').click());
        await p.waitFor("window.__shared.length === 2", 15000);
        assert(await p.evaluate(() => window.__drawsFromResult > 0), "S2: with the box ticked the photo is on the card");
        // closed and opened again: the switch is off and the photo is not drawn again
        await p.evaluate(() => document.querySelector('#lqShareDlg [data-lq-sp-act="close"]').click());
        const n1 = await p.evaluate(() => window.__drawsFromResult);
        assert(await p.evaluate(OPEN), "the share button again");
        await p.waitFor(DRAWN, 15000);
        const r = await p.evaluate(() => ({ on: document.querySelector("#lqSpPhoto").checked, last: window.LQShare.last.photo, draws: window.__drawsFromResult }));
        assert(r.on === false && r.last === false && r.draws === n1, "S2: off again on reopen: " + JSON.stringify({ ...r, before: n1 }));
        const sent = sentSince(p, before);
        assert(!sent.length, "S4: requests while sharing: " + sent.map(x => x.method + " " + x.url).join(", "));
        await p.close();
      });
      await check(`faceread share ${lang}: S3 no Web Share -> save image gives a PNG download and a toast in ${lang}, S4 nothing sent`, async () => {
        const p = await reading(browser, base, lang, SHARE_OFF);
        const before = p.requests.length;
        assert(await p.evaluate(OPEN), "a visible share button with the result");
        await p.waitFor(DRAWN, 15000);
        assert(!(await p.evaluate(() => window.__vis(document.querySelector('#lqShareDlg [data-lq-sp-act="native"]')))), "S3: no share-sheet action without Web Share");
        await p.evaluate(() => document.querySelector('#lqShareDlg [data-lq-sp-act="save"]').click());
        await p.waitFor("window.__downloads.length === 1", 15000);
        const r = await p.evaluate(() => { const t = document.querySelector("#lqSpToast");
          return { file: window.__downloads[0], toast: t ? t.textContent : "", shown: !!t && t.classList.contains("show"), n: window.__downloads.length }; });
        assert(r.n === 1 && /\.png$/.test(r.file), "one PNG download: " + JSON.stringify(r));
        assert(r.shown && r.toast.trim().length > 2, "toast shown: " + JSON.stringify(r));
        if (lang === "th") assert(THAI.test(r.toast), "th: the toast is in Thai: " + JSON.stringify(r));
        else assert(!THAI.test(r.toast + r.file), `${lang}: no Thai in the toast / file name: ` + JSON.stringify(r));
        if (lang === "zh") assert(/[一-鿿]/.test(r.toast), "zh: the toast is in Chinese: " + JSON.stringify(r));
        const sent = sentSince(p, before);
        assert(!sent.length, "S4: requests while saving: " + sent.map(x => x.method + " " + x.url).join(", "));
        await p.close();
      });
      await check(`faceread share ${lang}: S5 crisis state: no share or print control, share() and print() refuse`, async () => {
        const p = await reading(browser, base, lang, SHARE_ON);
        assert(await p.evaluate(() => [...document.querySelectorAll('[data-lq-sp="share"]')].some(window.__vis)), "a share button before the crisis state");
        await p.evaluate(() => window.LQFortuneCrisis.setActive(document));
        await p.waitFor("document.documentElement.getAttribute('data-lq-crisis') === '1'", 5000);
        await p.evaluate(() => new Promise(r => setTimeout(r, 300)));
        const r = await p.evaluate(async () => {
          const vis = s => [...document.querySelectorAll(s)].filter(window.__vis).length;
          const ctl = { share: vis('[data-lq-sp="share"]'), print: vis('[data-lq-sp="print"]'), opts: vis("[data-lq-sp-opt], [data-lq-sp-photo], [data-lq-sp-bar]"),
            dlg: vis("#lqShareDlg") };
          const s = await window.LQShare.share(), pr = window.LQShare.print();
          await new Promise(res => setTimeout(res, 500));
          return { ...ctl, s, pr, shared: window.__shared.length, printed: window.__printed, dlgAfter: vis("#lqShareDlg") };
        });
        assert(!r.share && !r.print && !r.opts && !r.dlg, "no share or print control in the crisis state: " + JSON.stringify(r));
        assert(r.s === false && r.pr === false && r.shared === 0 && r.printed === 0 && !r.dlgAfter, "share() / print() refuse: " + JSON.stringify(r));
        await p.close();
      });
    }
  } finally { await browser.close(); }
}
