"use strict";
// tests/unit/headroom-1208-b.test.js — S3 headroom group B (owner inbox 101): about, exam, privacy, retail and solutions carry one
// stylesheet inline, verbatim; tools/cat-pages.mjs writes solutions.css inline in the seven cat-*.html pages (cat-hr is the one in
// the brief; the generator builds all seven alike). tests/e2e/headroom-1208-b.e2e.mjs measures the spare and the render.
//   G1 tools/cat-pages.mjs writes no solutions.css <link> and reads solutions.css for the inline copy (the pages are its output;
//      tests/unit/cat-pages.test.js checks that they are up to date)
// Team T2 headroom-1208; locked (evals-locks/headroom-1208.sha256) BEFORE the pages changed.
const test = require("node:test");
const assert = require("node:assert/strict");
const { checks, read } = require("./headroom-1208.lib.js");

checks([
  { page: "about.html", css: "about.css", link: '<link rel="stylesheet" href="about.css?v=1">', main: "c304c06b3ef5bc2d8710d6a75ae1da6b70e990b6ed2a164b6e66a2f2dad48189", now: "41867b1a7155886638e9c29c6f1fd0371206636b5dca5f2606ca96c2e8e88ddf" },
  { page: "exam.html", css: "exam.css", link: '<link rel="stylesheet" href="exam.css?v=4">', main: "7d3c3971faa749caf8fd9d5a2469b7d44bb09c6d760e8a8990025f949c173e4f", now: "02ef5e358670c065415889f0f462acc052db21da43606ee29627da243fa64939" },
  { page: "privacy.html", css: "legal.css", link: '<link rel="stylesheet" href="legal.css?v=3">', main: "481c7597f63d511326e1c3055a7c1d24455657a73be9ec1db50071dab8b200e1", now: "a119916e954dd860175d9157fc109699455864bd35d816e9f7e990eed8256576" },
  { page: "retail.html", css: "products.css", link: '<link rel="stylesheet" href="products.css?v=3">', main: "186de79359e939e2fa3405a467d137be42a2e42969c0076380671e2c43e2f7fc", now: "8916bf954612e9e215d464f5667749cfc072842d840891833688d98e3967643e" },
  { page: "solutions.html", css: "solutions.css", link: '<link rel="stylesheet" href="solutions.css?v=5">', main: "8564be4e65300cc286b9b9586b2706cfa0674a0767652f90c1763e7048a1e95d", now: "89772abc7508715ed38010c21da28d1f3c7740915823876c2435ef70852a957d" },
  { page: "cat-hr.html", css: "solutions.css", link: '<link rel="stylesheet" href="solutions.css?v=5">', main: "0fac35e0c776c659d1da6542aa5bf861c993ebf6bb4ab41ba0c302a558c37a24", now: "8b7a33acef75165cf4fdc0acd7e0b9dd829cd26394266e7d05e2ed10832c3a00" },
  { page: "cat-education.html", css: "solutions.css", link: '<link rel="stylesheet" href="solutions.css?v=5">', main: "f385ee9f385b5d8c02cd2d4b243e727edfe83396a8445f1fbd533840db91a294", now: "6daebc8d3077f16c16357eeef74affd9e14d3c51ba8eecaa9c594ee4aeab456d" },
  { page: "cat-fortune.html", css: "solutions.css", link: '<link rel="stylesheet" href="solutions.css?v=5">', main: "37b11eeb6a544b7053bf314faa0abd19e3b55c13197d2f2ba0c50309eddc6acc", now: "19f2569423a043d85a562b5542431a592e1af5fbd3ff33e169aaeb2a8ca96209" },
  { page: "cat-health.html", css: "solutions.css", link: '<link rel="stylesheet" href="solutions.css?v=5">', main: "51b5f73288a3039ac30f2cf98b0f7bc3569d8ef87c037c79ad7d008e4de9ea6c", now: "7b862165542b63dd759543ff31405f4f70e272a0e23897fb6602394a85b3a54f" },
  { page: "cat-marketing.html", css: "solutions.css", link: '<link rel="stylesheet" href="solutions.css?v=5">', main: "0a77d454230413d0c2c76578d7739b26afa541307844360b8ef5b5747eb8baa2", now: "92a2b23091ebfde33b0b451f61a3fad02316e6e8746ddfb3a835a70e3c8daa36" },
  { page: "cat-security.html", css: "solutions.css", link: '<link rel="stylesheet" href="solutions.css?v=5">', main: "834d12e6696011db1fbc064ca0cedf1df490418b61b0e75999d12b593e72e932", now: "3b691f4464047eb487a90d47459ec51f99426429f12b101b8754e90be3761767" },
  { page: "cat-studio.html", css: "solutions.css", link: '<link rel="stylesheet" href="solutions.css?v=5">', main: "65552ce71381ae5080584229fec23e15b1480e9621709370a158a396dbc843d5", now: "bb53f364361e1386a1a2c41957e0b3219dae385a154b4dc5e441cb650e86194e" },
]);

test("G1 tools/cat-pages.mjs writes solutions.css inline, not as a <link>", () => {
  const src = read("tools/cat-pages.mjs");
  assert.ok(!/href="solutions\.css/.test(src), "the generator still writes a solutions.css <link>");
  assert.match(src, /"<style>\\n" \+ readFileSync\(join\(repo, "solutions\.css"\), "utf8"\) \+ "<\/style>"/);
});
