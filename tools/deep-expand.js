/* deep-expand.js - the shared expander for compacted deep/ area files (lane X, deep-compact-1227).
 * A compact file ("v": 2) holds the same rows as the plain file ("v": 1) in a smaller shape: rows are fixed-position arrays,
 * repeated strings are indexes into one dictionary "d", row_id and status are derived when uniform. expand() rebuilds the plain
 * v1 object, key order and values identical, so every reader sees exactly what main serves today. Plain files pass through.
 * Works in a browser (window.LensiqDeepExpand) and in node (module.exports). Not wired into fortune-deep.js yet (post-launch). */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else if (root) root.LensiqDeepExpand = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var ORDER = ["item_th", "item_name", "why", "deep_points", "time_hint", "actions", "question_hooks"];
  /** a dictionary reference (integer) or a literal string @param {any} d @param {any} v */
  function sv(d, v) { return typeof v === "number" ? d[v] : v; }
  /** @param {any} d @param {any} a */
  function sl(d, a) { var o = []; for (var i = 0; i < a.length; i++) o.push(sv(d, a[i])); return o; }
  /** rebuild one row. a = [item_th, item_name|null, why, points, time_hint, actions, hooks] or {x: full plain row} @param {any} f
   *  @param {string} id @param {string} orient @param {any} a */
  function row(f, id, orient, a) {
    if (!Array.isArray(a)) return a.x;
    var d = f.d, o = {};
    o.row_id = f.system + "." + id + "." + f.area + "." + orient + (f.rid ? "." + f.lang : "");
    o.status = f.st;
    o.item_th = sv(d, a[0]);
    if (a[1] !== null) o.item_name = sv(d, a[1]);
    o.why = sv(d, a[2]);
    o.deep_points = sl(d, a[3]);
    o.time_hint = sv(d, a[4]);
    o.actions = sl(d, a[5]);
    o.question_hooks = sl(d, a[6]);
    return o;
  }
  /** the plain v1 file for a compact v2 file; a v1 file is returned as is @param {any} f */
  function expand(f) {
    if (!f || f.v !== 2) return f;
    var items = {}, ids = Object.keys(f.items);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], src = f.items[id], dst = {}, os = Object.keys(src);
      for (var j = 0; j < os.length; j++) dst[os[j]] = row(f, id, os[j], src[os[j]]);
      items[id] = dst;
    }
    return { v: 1, system: f.system, lang: f.lang, area: f.area, rows: f.rows, status: f.status, items: items };
  }
  return { expand: expand, ORDER: ORDER };
});
