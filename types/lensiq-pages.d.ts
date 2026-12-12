// types/lensiq-pages.d.ts — ambient types for the page scripts in the typecheck gate (converter.js, checkout.js, qc.js …).
// Classic <script> pages read the shared modules as bare globals (window.LQCam → LQCam) and vendor libraries
// (face-api.js, pdf.js, docx.js) that ship without type declarations. Used only by `npm run typecheck`.

/** shared platform modules, as bare globals (each also sets window.<name>) */
declare var LQCam: typeof import("../lensiq-camera.js");
declare var LQHint: typeof import("../lensiq-capture-hint.js");
declare var LQFaceCap: typeof import("../lensiq-facecap.js");
declare var LQDetect: typeof import("../lensiq-detect.js");
declare var LQTrack: typeof import("../lensiq-track.js");
declare var LQVault: typeof import("../lensiq-facevault.js");

/** vendor libraries without bundled types (vendor/face-api.js, vendor/pdf.min.js, vendor/docx.js) */
declare var faceapi: any;
declare var pdfjsLib: any;
declare var docx: any;

/** Shape Detection API (Chromium; not in lib.dom) */
declare var BarcodeDetector: any;

interface Window {
  LQCam?: typeof import("../lensiq-camera.js");
  LQHint?: typeof import("../lensiq-capture-hint.js");
  LQFaceCap?: typeof import("../lensiq-facecap.js");
  LQDetect?: typeof import("../lensiq-detect.js");
  LQTrack?: typeof import("../lensiq-track.js");
  /** Safari < 14.1 */
  webkitAudioContext?: typeof AudioContext;
  /** qc.js test hook (?fakedet on localhost) */
  __QC?: any;
  /** booth.js test hook */
  __booth?: any;
  /** driver.js: drowsiness score hook and test hook (?fakedet on localhost) */
  __DR_SC?: any;
  __LQ_DR?: any;
  /** fortune-read.js S2 gate: fn runs once fortune-ai.js has run or failed (astro / fengshui / horoscope / iching wait on it) */
  LQFortuneAIReady?: (fn: () => void) => void;
  /** fortune pages (palm.js …): knowledge bases, composer and EN/ZH KB dictionaries (i18n/*-kb-*.js) */
  PalmCore?: any;
  PALM_KB?: any;
  FortuneAI?: any;
  FORTUNE_EN?: any;
  FORTUNE_ZH?: any;
  /** palm.js test hook */
  __palm?: any;
  /** faceread-deps.js (S2): faceread.js page code after its files; face-api.js on demand */
  FRDeps?: { after(fn: () => void): void; afterFull(fn: () => void, key?: string): void; faceApi(): Promise<void>; readonly state: string; readonly full: boolean; readonly fullState: string; readonly waiting: boolean };
  /** fortune engines and knowledge bases of horoscope / astro / lifecal pages */
  FortuneKit?: any;
  HSCore?: any;
  HSKB?: any;
  HSKB_ZH?: any;
  Astro?: any;
  ASTRO_KB?: any;
  LifeCal?: any;
  LIFECAL_KB?: any;
  /** horoscope.js / astro.js / lifecal-ui.js test hooks */
  __hs?: any;
  __as?: any;
  __lc?: any;
}

/** lensiq-camhelp.js marks the getUserMedia stub it installs (so it is installed once) */
interface MediaDevices {
  __lqHelpStub?: any;
}
