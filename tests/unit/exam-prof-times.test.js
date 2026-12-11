// tests/unit/exam-prof-times.test.js — accommodation profile change times between dashboards are bounded (Fable blocker on
// integ-exam3 94ae9660, 2026-12-11). Written and locked BEFORE the fix (~/LENSIQ-field/evals/gate-hall-h/relock-1211g/).
// A per-seat change time ("pt" in the "prof" message, "profT" in a saved board) decides which change wins. A time far in the
// future (a bad message, or a device whose clock runs fast) would win over every later real change, and a removal with such a
// time would keep removing a candidate's accommodation after it is set again. Rule: a change time counts only when it is a
// finite number >= 0 and at most 5 minutes ahead of this device's clock (the same small skew a message's own time may have);
// any other time does not count (that copy can then only ADD a profile this board has never had, never remove one).
//   B1 cleanMsg: negative, NaN-like, 1e300 and 10-years-ahead pt values do not come out as change times; valid ones do
//   B2 a "prof" message that removes seat 3 with a future time does not remove the profile set on this board
//   B3 merge() of a saved copy whose tombstone for seat 3 is future-dated does not remove it; load() drops such times
//   B4 after a future-dated removal arrived, the invigilator sets the profile again and a merge with a copy that saw the
//      message keeps it
//   B5 valid times still work both ways: a newer removal (within the skew) removes, an older one does not (the P1 / P2 rule)
//   B6 the 400-entry cap on pt: a message with more entries is refused (and the 8192-byte message limit applies first); 300 pass
const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../../lensiq-exam.js");

const ROOM = "PT1";
const P = { breaks: true };
const msg = (profiles, pt) => ({ v: 1, type: "prof", room: ROOM, t: Date.now(), profiles, pt });
const board = () => E.createBoard({ room: ROOM });

test("B1 cleanMsg: only finite, non-negative, at most 5 minutes ahead change times come out", () => {
  const now = Date.now();
  const out = E.cleanMsg(msg({ 3: P }, { 1: -5, 2: 1e300, 3: now + 10 * 365 * 864e5, 4: now - 1000, 5: now + 60000 }));
  const pt = out.ok ? out.msg.pt || {} : {};
  for (const s of ["1", "2", "3"]) assert.ok(!(s in pt) || pt[s] <= now + 5 * 60000 && pt[s] >= 0, `seat ${s}: ${pt[s]} still a change time`);
  assert.ok(!(out.ok && out.msg.pt && (out.msg.pt["1"] != null && out.msg.pt["1"] < 0)), "negative time");
  if (out.ok) { assert.equal(out.msg.pt["4"], now - 1000, "a valid past time kept"); assert.equal(out.msg.pt["5"], now + 60000, "a time within the skew kept"); }
  assert.ok(out.ok, "a message with valid profiles still passes (the bad times do not count): " + JSON.stringify(out));
});

test("B2 a future-dated removal in a message does not remove a profile set on this board", () => {
  const b = board();
  b.setProfile("3", P);
  const r = b.ingest(msg({}, { 3: Date.now() + 10 * 365 * 864e5 }), Date.now());
  assert.ok(r.ok);
  assert.ok(b.profiles["3"], "profile removed by a future-dated message");
  b.ingest(msg({}, { 3: 1e300 }), Date.now());
  assert.ok(b.profiles["3"], "profile removed by a 1e300 message");
});

test("B3 merge / load: a future-dated tombstone in a saved copy does not count", () => {
  const b = board();
  b.setProfile("3", P);
  const other = board().toJSON();
  other.profT = { 3: Date.now() + 10 * 365 * 864e5 }; other.profiles = {};
  b.merge(other);
  assert.ok(b.profiles["3"], "merge removed the profile with a future-dated tombstone");
  const c = board(); c.load(other);
  assert.ok(!c.profT["3"] || c.profT["3"] <= Date.now() + 5 * 60000, "load kept a future time: " + c.profT["3"]);
});

test("B4 a future-dated removal arrives, the profile is set again, a merge with a copy that saw the message keeps it", () => {
  const seen = board(); seen.setProfile("3", P);
  seen.ingest(msg({}, { 3: Date.now() + 10 * 365 * 864e5 }), Date.now());
  const b = board(); b.setProfile("3", P);
  b.merge(seen.toJSON());
  assert.ok(b.profiles["3"], "profile lost after merging a copy that saw the future-dated removal");
  const c = board(); c.load(seen.toJSON()); c.setProfile("3", P); c.merge(seen.toJSON());
  assert.ok(c.profiles["3"], "a profile set again is removed again by the stored tombstone");
});

test("B5 valid times still decide: a newer removal removes, an older one does not", () => {
  const b = board(); b.setProfile("3", P, Date.now() - 10000);
  b.ingest(msg({}, { 3: Date.now() - 20000 }), Date.now());
  assert.ok(b.profiles["3"], "an older removal must not win");
  b.ingest(msg({}, { 3: Date.now() + 1000 }), Date.now());
  assert.ok(!b.profiles["3"], "a newer removal (within the skew) must win");
  const c = board();
  c.merge(Object.assign(board().toJSON(), { profiles: { 4: P }, profT: { 4: Date.now() - 5000 } }));
  assert.ok(c.profiles["4"], "a profile with a valid time is added");
});

test("B6 more than 400 change times in one message are refused", () => {
  const pt = {}; for (let i = 0; i < 401; i++) pt["s" + i] = Date.now() - 1000;
  assert.equal(E.cleanMsg(msg({}, pt)).ok, false);
  // 300 entries stay under the 8192-byte message limit and pass (400 do not fit in 8192 bytes either)
  const ok = {}; for (let i = 0; i < 300; i++) ok[String(i)] = Date.now() - 1000;
  assert.equal(E.cleanMsg(msg({}, ok)).ok, true);
});
