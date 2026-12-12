/* map.js — the road of rooms. One job: generate a branching map that
   always reaches the boss, and answer "where can I go from here". */
(function (g) {
  "use strict";
  var EK = g.EK = g.EK || {};

  /* Seeded RNG so a run (and a screenshot) is reproducible. */
  EK.makeRng = function (seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  };
  EK.shuffle = function (arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  var ROWS = 8;      /* rows 0..7 of rooms, then the boss */
  var COLS = 4;

  /* Node kinds: fight / elite / rest / shop / event / boss / start */
  EK.generateMap = function (rng) {
    var nodes = [], byKey = {};
    function key(r, c) { return r + ":" + c; }
    function add(r, c, kind) {
      var n = { id: key(r, c), row: r, col: c, kind: kind, next: [], done: false };
      nodes.push(n); byKey[n.id] = n; return n;
    }
    var start = add(-1, 1.5, "start");
    var rows = [];
    for (var r = 0; r < ROWS; r++) {
      var row = [];
      var cols = EK.shuffle([0, 1, 2, 3], rng).slice(0, r === 0 ? 3 : 3 + (rng() < 0.5 ? 1 : 0)).sort();
      cols.forEach(function (c) { row.push(add(r, c, "fight")); });
      rows.push(row);
    }
    var boss = add(ROWS, 1.5, "boss");

    function link(from, to) {
      if (from.next.indexOf(to.id) < 0) from.next.push(to.id);
    }
    /* start -> every first-row room; each room -> 1-2 rooms above;
       guarantee every room above has an incoming edge. */
    rows[0].forEach(function (n) { link(start, n); });
    for (var r2 = 0; r2 < ROWS - 1; r2++) {
      rows[r2].forEach(function (n) {
        var above = rows[r2 + 1].slice().sort(function (a, b) {
          return Math.abs(a.col - n.col) - Math.abs(b.col - n.col);
        });
        link(n, above[0]);
        if (above[1] && rng() < 0.55) link(n, above[1]);
      });
      rows[r2 + 1].forEach(function (n) {
        var hasIn = rows[r2].some(function (m) { return m.next.indexOf(n.id) >= 0; });
        if (!hasIn) {
          var below = rows[r2].slice().sort(function (a, b) {
            return Math.abs(a.col - n.col) - Math.abs(b.col - n.col);
          })[0];
          link(below, n);
        }
      });
    }
    rows[ROWS - 1].forEach(function (n) { link(n, boss); });

    /* Room kinds: early rows are fights; specials sprinkled deeper. */
    nodes.forEach(function (n) {
      if (n.kind !== "fight") return;
      var roll = rng();
      if (n.row >= 2 && roll < 0.14) n.kind = "elite";
      else if (n.row >= 1 && roll < 0.26) n.kind = "rest";
      else if (n.row >= 1 && roll < 0.36) n.kind = "shop";
      else if (n.row >= 1 && roll < 0.48) n.kind = "event";
    });
    /* Guarantee at least one rest and one shop before the boss. */
    function ensure(kind, minRow) {
      if (nodes.some(function (n) { return n.kind === kind; })) return;
      var cands = nodes.filter(function (n) { return n.kind === "fight" && n.row >= minRow && n.row < ROWS - 1; });
      if (cands.length) cands[Math.floor(rng() * cands.length)].kind = kind;
    }
    ensure("rest", 3); ensure("shop", 2); ensure("elite", 3);

    return { nodes: nodes, byKey: byKey, start: start.id, boss: boss.id, rows: ROWS, cols: COLS };
  };

  EK.mapReachable = function (map, fromId) {
    var from = map.byKey[fromId];
    return from ? from.next.map(function (id) { return map.byKey[id]; }) : [];
  };
  /* Every node can reach the boss? (used by tests and map sanity) */
  EK.mapAllReachBoss = function (map) {
    var seen = {}, stack = [map.boss];
    var reverse = {};
    map.nodes.forEach(function (n) {
      n.next.forEach(function (id) { (reverse[id] = reverse[id] || []).push(n.id); });
    });
    while (stack.length) {
      var id = stack.pop();
      if (seen[id]) continue;
      seen[id] = true;
      (reverse[id] || []).forEach(function (p) { stack.push(p); });
    }
    return map.nodes.every(function (n) { return seen[n.id]; });
  };

  if (typeof module !== "undefined" && module.exports) module.exports = EK;
})(typeof window !== "undefined" ? window : globalThis);
