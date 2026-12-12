/* hud.js — the information frame. One job: top bar, law banner, enemy
   intent panel, Grudge pile, dilemma card, mini-map and combat log.
   Everything the judge must read at a glance lives here. */
(function (g) {
  "use strict";
  var EK = g.EK = g.EK || {};

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  EK.esc = esc;

  EK.topBar = function (run, extra) {
    return '<div id="topbar">' +
      '<div class="title">THE ENEMY <span class="keeps">KEEPS</span></div>' +
      '<div id="lawbanner">PLAY IT NOW = FACE IT LATER' +
      '<small>EVERY CARD YOU PLAY, THE ENEMY KEEPS</small></div>' +
      '<span class="chip hp">❤️ ' + run.hp + "/" + run.maxHp + "</span>" +
      '<span class="chip gold">🪙 ' + run.gold + "</span>" +
      '<span class="chip">🏰 Floor ' + Math.max(1, run.floor) + "</span>" +
      '<span class="chip grudge">📜 Grudge pile: ' + run.grudge.length + "</span>" +
      (extra || "") +
      "</div>";
  };

  /* The intent panel: attack now, damage through your block, next intent.
     This is the panel the strongest field entry wins with — ours adds the
     grudge card's name and what it will cost you. */
  EK.intentPanel = function (c) {
    var html = '<div class="panel"><h3>⚔️ ENEMY INTENT — READ IT BEFORE YOU ACT</h3>';
    c.enemies.filter(function (e) { return e.alive; }).forEach(function (e) {
      var f = EK.intentForecast(c, e);
      var tag = '<span class="intent-tag ' + f.intent.kind + '">' + f.intent.kind.toUpperCase() + "</span>";
      html += '<div class="intent-line">' + tag + esc(e.name) + ": " + esc(f.intent.label);
      if (f.raw > 0) {
        html += ' — <span class="dmg">' + f.raw + " damage</span>";
        if (f.hits > 1) html += " (" + f.hits + " hits)";
        html += f.through > 0
          ? ', <b>' + f.through + " through</b> your " + c.st.block + " Block"
          : ', <span class="blocked">fully blocked</span> by your ' + c.st.block + " Block";
      }
      if (f.intent.kind === "defend") html += " — gains " + f.intent.block + " Block";
      if (f.intent.kind === "buff") html += " — gains " + (f.intent.str || 0) + " Strength";
      if (f.intent.kind === "steal") html += " — takes a card from your discard into the Grudge pile";
      if (f.intent.kind === "debuff") html += " — weakens you before the next hit";
      html += "</div>";
      html += '<div class="intent-next">Next: ' + esc(f.nextLabel) + "</div>";
    });
    return html + "</div>";
  };

  EK.grudgePanel = function (run, c) {
    var counts = {};
    run.grudge.forEach(function (id) { counts[id] = (counts[id] || 0) + 1; });
    var ids = Object.keys(counts).sort(function (a, b) {
      return EK.cardPower(EK.cardById(b)) - EK.cardPower(EK.cardById(a));
    });
    var html = '<div class="panel purple"><h3>📜 THE GRUDGE PILE — YOUR CARDS, THEIR DECK</h3>';
    if (!ids.length) {
      html += '<div class="grudge-note">Empty. For now. Every card you play lands here, ' +
        "and the next room draws from it.</div>";
    } else {
      html += '<div id="grudge-list">';
      ids.slice(0, 9).forEach(function (id) {
        var card = EK.cardById(id);
        html += '<span class="grudge-card">' + card.art + " " + esc(card.name) +
          (counts[id] > 1 ? " ×" + counts[id] : "") +
          (card.fx.dmg ? " <b>" + card.fx.dmg + " dmg</b>" : "") + "</span>";
      });
      if (ids.length > 9) html += '<span class="grudge-card">+' + (ids.length - 9) + " more</span>";
      html += "</div>";
      var inDeck = c ? c.enemies.reduce(function (s, e) { return s + e.grudgeDeck.length; }, 0) : 0;
      html += '<div class="grudge-note">' + run.grudge.length + " cards kept against you" +
        (c ? " · " + inDeck + " shuffled into this room's enemy deck" : "") +
        ". Play trap cards: strong for you, weak for them.</div>";
    }
    return html + "</div>";
  };

  /* The live dilemma: name the strongest playable card and its price. */
  EK.dilemmaPanel = function (c) {
    var best = null;
    c.hand.forEach(function (id) {
      var card = EK.cardById(id);
      if (card.cost <= c.energy && (!best || EK.cardPower(card) > EK.cardPower(best))) best = card;
    });
    var html = '<div class="panel amber" id="dilemma"><h3>⚖️ THE DILEMMA</h3>';
    if (best) {
      var price = best.fx.dmg
        ? "The next room will open with <b>" + best.fx.dmg + " damage</b> aimed at you."
        : "The next room keeps it and plays it back.";
      if (best.trap) price = "It is a <b>trap card</b>: strong in your hand, weak in theirs. Play it freely.";
      html += '<div class="q">Play ' + esc(best.name) + " now?</div>" +
        '<div class="a">' + price + " Or hold it and take the hit this turn?</div>";
    } else {
      html += '<div class="q">Nothing playable.</div><div class="a">End the turn and read the intent you chose to eat.</div>';
    }
    return html + "</div>";
  };

  EK.logPanel = function (c) {
    var lines = c.log.slice(-5).map(function (l) {
      return '<div class="' + l.cls + '">' + esc(l.text) + "</div>";
    }).join("");
    return '<div class="panel"><h3>📖 COMBAT LOG</h3><div id="log">' +
      (lines || '<div>Your move. Remember: they keep what you play.</div>') + "</div></div>";
  };

  var KIND_ICON = { fight: "⚔️", elite: "💀", rest: "🔥", shop: "🛒", event: "❓", boss: "👑", start: "🏠" };
  EK.KIND_ICON = KIND_ICON;
  EK.KIND_LABEL = { fight: "Fight", elite: "Elite", rest: "Rest", shop: "Shop", event: "Event", boss: "BOSS", start: "Start" };

  /* Room map as SVG. Used small in the combat cover frame and large on
     the map screen — the field hides this in thumbnails; we frame it. */
  EK.mapSvg = function (run, opts) {
    opts = opts || {};
    var map = run.map, W = 1000, H = 560;
    var rowY = function (r) { return H - 60 - (r + 1) * ((H - 120) / (map.rows + 1)); };
    var colX = function (col) { return 130 + col * ((W - 260) / (map.cols - 1)); };
    var pos = {};
    map.nodes.forEach(function (n) { pos[n.id] = { x: colX(n.col), y: rowY(n.row) }; });
    var reachable = {};
    if (run.nodeId) EK.mapReachable(map, run.nodeId).forEach(function (n) { reachable[n.id] = true; });
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" xmlns="http://www.w3.org/2000/svg">';
    map.nodes.forEach(function (n) {
      n.next.forEach(function (id) {
        var a = pos[n.id], b = pos[id];
        var hot = n.id === run.nodeId && reachable[id];
        s += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y +
          '" stroke="' + (hot ? "#e4572e" : "#0e6e6b") + '" stroke-width="' + (hot ? 7 : 4) +
          '" stroke-dasharray="' + (hot ? "0" : "2 10") + '" stroke-linecap="round" opacity="' + (hot ? 1 : 0.55) + '"/>';
      });
    });
    map.nodes.forEach(function (n) {
      var p = pos[n.id];
      var isHere = n.id === run.nodeId;
      var canGo = !!reachable[n.id] && opts.interactive;
      var fill = n.done ? "#b8a888" : n.kind === "boss" ? "#c2273a" : n.kind === "elite" ? "#7b3fa0"
        : n.kind === "rest" ? "#f2762e" : n.kind === "shop" ? "#c9920e" : n.kind === "event" ? "#17a398" : "#fffdf4";
      var r = n.kind === "boss" ? 40 : 30;
      s += '<g class="mapnode' + (canGo ? " reachable" : "") + '" data-node="' + n.id + '">' +
        (isHere ? '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (r + 12) + '" fill="none" stroke="#e4572e" stroke-width="6"/>' : "") +
        '<circle class="core" cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" fill="' + fill +
        '" stroke="#21343a" stroke-width="4"/>' +
        '<text x="' + p.x + '" y="' + (p.y + (n.kind === "boss" ? 15 : 12)) + '" text-anchor="middle" font-size="' +
        (n.kind === "boss" ? 42 : 32) + '">' + KIND_ICON[n.kind] + "</text>" +
        (opts.labels && (n.kind === "boss" || n.kind === "start")
          ? '<text x="' + p.x + '" y="' + (p.y + r + 26) + '" text-anchor="middle" font-size="23" font-weight="900" fill="#21343a">' +
            EK.KIND_LABEL[n.kind] + "</text>" : "") +
        (isHere ? '<text x="' + p.x + '" y="' + (p.y - r - 18) + '" text-anchor="middle" font-size="24" font-weight="900" fill="#e4572e">YOU</text>' : "") +
        "</g>";
    });
    return s + "</svg>";
  };

  EK.minimapPanel = function (run) {
    return '<div class="panel"><h3>🗺️ THE ROAD — ' + (mapRoomsLeft(run)) + ' ROOMS TO THE KEEPER</h3>' +
      '<div id="minimap">' + EK.mapSvg(run, {}) + "</div>" +
      '<div class="grudge-note" style="color:#0b4f4c">⚔️ fight · 💀 elite · 🔥 rest · 🛒 shop · ❓ event · 👑 boss</div></div>';
  };
  function mapRoomsLeft(run) {
    var node = run.map.byKey[run.nodeId];
    if (!node) return run.map.rows + 1;
    return Math.max(0, run.map.rows - node.row);
  }
})(typeof window !== "undefined" ? window : globalThis);
