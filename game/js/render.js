/* render.js — drawing the game. One job: turn state into the bright
   storybook frame: fighters, intent bubbles, the hand, the energy orb,
   and every screen around combat. */
(function (g) {
  "use strict";
  var EK = g.EK = g.EK || {};
  var esc = EK.esc;

  EK.cardHtml = function (card, opts) {
    opts = opts || {};
    return '<div class="card ' + card.type + (opts.cls ? " " + opts.cls : "") + '"' +
      (opts.data ? " " + opts.data : "") + ">" +
      '<div class="cost">' + card.cost + "</div>" +
      (opts.key ? '<div class="keyhint">' + opts.key + "</div>" : "") +
      '<div class="band">' + card.type.toUpperCase() + (card.trap ? " · TRAP" : "") + "</div>" +
      '<div class="art">' + card.art + "</div>" +
      '<div class="cname">' + esc(card.name) + "</div>" +
      '<div class="ctext">' + card.text + "</div>" +
      '<div class="kept">📜 THE ENEMY KEEPS THIS</div></div>';
  };

  function statusChips(st, extra) {
    var out = "";
    if (st.block > 0) out += '<span class="status block">🛡️ ' + st.block + " Block</span>";
    if (st.poison > 0) out += '<span class="status poison">🧪 ' + st.poison + " Poison</span>";
    if (st.vuln > 0) out += '<span class="status vuln">🎯 ' + st.vuln + " Vulnerable</span>";
    if (st.weak > 0) out += '<span class="status weak">💫 ' + st.weak + " Weak</span>";
    if (st.str > 0) out += '<span class="status str">💪 +' + st.str + " Strength</span>";
    if (st.thorns > 0) out += '<span class="status power">🌵 ' + st.thorns + " Thorns</span>";
    return out + (extra || "");
  }

  function intentBubble(c, e, idx) {
    var f = EK.intentForecast(c, e), i = f.intent, text;
    if (i.kind === "attack") text = "⚔️ " + i.label + " — " + f.raw + " dmg" + (f.hits > 1 ? " (" + f.hits + " hits)" : "");
    else if (i.kind === "grudge") text = "📜 Plays YOUR " + (f.card ? f.card.name : "card") + (f.raw ? " — " + f.raw + " dmg" : "");
    else if (i.kind === "defend") text = "🛡️ " + i.label + " +" + i.block;
    else if (i.kind === "buff") text = "💪 " + i.label + " +" + (i.str || 0) + " Str";
    else if (i.kind === "steal") text = "🐦‍⬛ Steals a card!";
    else text = "💫 " + i.label;
    return '<div class="intent-bubble ' + i.kind + '" style="top:' + (-52 - (idx || 0) * 46) + 'px">' + esc(text) + "</div>";
  }

  EK.fighterHtml = function (c, e, idx, total, targetable) {
    var left = total === 1 ? 58 : 46 + idx * 27;
    var pct = Math.max(0, Math.round(100 * e.hp / e.maxHp));
    return '<div class="fighter' + (targetable ? " targetable" : "") + '" id="fighter-' + e.uid +
      '" data-uid="' + e.uid + '" style="left:' + left + '%;bottom:13%">' +
      intentBubble(c, e, idx) +
      '<div class="body" style="font-size:148px;line-height:1">' + e.art + "</div>" +
      '<div class="nameplate">' + esc(e.name) + "</div>" +
      '<div class="hpbar"><div class="fill foe" style="width:' + pct + '%"></div>' +
      '<div class="num">❤️ ' + Math.max(0, e.hp) + " / " + e.maxHp + "</div></div>" +
      '<div class="statusrow">' + statusChips(e.st) + "</div></div>";
  };

  EK.playerHtml = function (c) {
    var pct = Math.max(0, Math.round(100 * c.hp / c.maxHp));
    return '<div class="fighter" id="fighter-player" style="left:6%;bottom:13%">' +
      '<div class="body" style="font-size:148px;line-height:1">🧙</div>' +
      '<div class="nameplate">YOU — the Card-Slinger</div>' +
      '<div class="hpbar"><div class="fill" style="width:' + pct + '%"></div>' +
      '<div class="num">❤️ ' + Math.max(0, c.hp) + " / " + c.maxHp + "</div></div>" +
      '<div class="statusrow">' + statusChips(c.st,
        c.retainBlock ? '<span class="status power">🗼 Block retained</span>' : "") + "</div></div>";
  };

  EK.combatHtml = function (run, c, ui) {
    var alive = c.enemies.filter(function (e) { return e.alive; });
    var hand = c.hand.map(function (id, i) {
      var card = EK.cardById(id);
      var playable = EK.canPlay(c, i) && !ui.busy;
      return EK.cardHtml(card, {
        key: i + 1,
        cls: (playable ? "" : "unplayable") + (ui.selected === i ? " selected" : ""),
        data: 'data-hand="' + i + '"'
      });
    }).join("");
    var pips = "";
    for (var i = 0; i < c.maxEnergy; i++) pips += i < c.energy ? "●" : "○";
    return EK.topBar(run, '<span class="chip">🔄 Turn ' + c.turn + "</span>") +
      '<div id="mid">' +
      '<div id="leftcol">' + EK.intentPanel(c) + EK.dilemmaPanel(c) + EK.logPanel(c) + "</div>" +
      '<div id="arena">' + EK.playerHtml(c) +
      alive.map(function (e, idx) { return EK.fighterHtml(c, e, idx, alive.length, ui.selected !== null); }).join("") +
      (ui.banner ? '<div id="turnbanner">' + esc(ui.banner) + "</div>" : "") +
      "</div>" +
      '<div id="rightcol">' + EK.minimapPanel(run) + EK.grudgePanel(run, c) + "</div>" +
      "</div>" +
      '<div id="bottombar">' +
      '<div id="energy-wrap"><div id="energy-orb"><div class="big">' + c.energy + "/" + c.maxEnergy +
      '</div><div class="lbl">ENERGY</div></div><div id="energy-pips">' + pips + "</div></div>" +
      '<div class="pile"><div class="stack">' + c.draw.length + '</div><div class="lbl">DECK</div></div>' +
      '<div id="hand">' + hand + "</div>" +
      '<div class="pile discard"><div class="stack">' + c.discard.length + '</div><div class="lbl">DISCARD</div></div>' +
      '<button id="endturn">END TURN<small>SPACE · THEY ACT ON THEIR INTENT</small></button>' +
      "</div>" +
      '<div id="controls-hint">Click a card (or press 1–' + c.hand.length +
      "), then click a target · Space ends the turn · every card you play joins the Grudge pile</div>";
  };

  /* ---------- screens around combat ---------- */
  EK.titleHtml = function (best) {
    return '<div class="screen">' +
      '<div class="game-title">THE ENEMY<br><span class="keeps">KEEPS</span></div>' +
      '<div class="subtitle">📜 Play it now = face it later. Every card you play, the enemy keeps.</div>' +
      '<div class="howto">' +
      '<div class="panel"><div class="step">🃏</div><b>1 · Play cards.</b> Draw 5, spend 3 Energy, ' +
      "read the enemy intent before you commit. Block what you cannot afford.</div>" +
      '<div class="panel purple"><div class="step">📜</div><b>2 · They keep them.</b> Every card you play ' +
      "is copied into the Grudge pile. Next room, the enemy shuffles it and plays your own cards back at you.</div>" +
      '<div class="panel amber"><div class="step">🪤</div><b>3 · Build traps.</b> Draft cards that are strong ' +
      "in your hand and weak in theirs — Shield Slam, Mirror Guard, Blood Price. Reach the Keeper of Grudges.</div>" +
      "</div>" +
      '<button class="bigbtn coral" id="start-run">▶ START THE RUN</button>' +
      (best ? '<div class="lede">Best run: floor ' + best.floor + " · " + best.kills + " kills · " +
        best.ownCardDamage + " damage taken from your own cards</div>" : "") +
      '<div class="lede">Keyboard + mouse · 8 rooms of branching road · elites, rest, shop, events, one boss who remembers everything</div>' +
      "</div>";
  };

  EK.mapHtml = function (run) {
    var relics = run.relics.length
      ? '<div class="relicrow">' + run.relics.map(function (r) {
          return '<span class="relic">' + r.art + " " + esc(r.name) + "</span>";
        }).join("") + "</div>" : "";
    return EK.topBar(run) +
      '<div class="screen" style="justify-content:flex-start;padding-top:14px">' +
      "<h2>🗺️ Choose your road</h2>" +
      '<div class="lede">The Grudge pile holds <b>' + run.grudge.length + " of your cards</b>. " +
      "Every fight ahead draws from it. Rest and shop rooms do not.</div>" + relics +
      '<div id="mapwrap">' + EK.mapSvg(run, { interactive: true, labels: true }) + "</div>" +
      '<div class="maplegend"><span>⚔️ Fight — card reward</span><span>💀 Elite — relic</span>' +
      "<span>🔥 Rest — heal or upgrade</span><span>🛒 Shop — spend gold</span><span>❓ Event</span>" +
      "<span>👑 The Keeper of Grudges</span></div></div>";
  };

  EK.draftHtml = function (run, choices, heading, lede) {
    return EK.topBar(run) + '<div class="screen">' +
      "<h2>" + heading + "</h2>" + '<div class="lede">' + lede + "</div>" +
      '<div class="draftrow">' + choices.map(function (card, i) {
        var why = card.trap
          ? "🪤 Trap card: strong for you, weak played back."
          : "⚠️ They will keep this. Power " + EK.cardPower(card) + " aimed at you later.";
        return '<div class="choicecol">' + EK.cardHtml(card, { data: 'data-choice="' + i + '"' }) +
          '<div class="why">' + why + "</div></div>";
      }).join("") + "</div>" +
      '<button class="bigbtn" id="skip-draft">Skip — keep the Grudge pile small</button></div>';
  };

  EK.shopHtml = function (run, stock) {
    return EK.topBar(run) + '<div class="screen">' +
      "<h2>🛒 The Toll Shop</h2>" +
      '<div class="lede">You have <b>🪙 ' + run.gold + " gold</b>. Bought cards join your deck — " +
      "and, once played, the Grudge pile. Trap cards are marked.</div>" +
      '<div class="draftrow">' + stock.map(function (item, i) {
        var card = EK.cardById(item.id);
        var afford = run.gold >= item.price && !item.sold;
        return '<div class="choicecol">' +
          EK.cardHtml(card, { cls: afford ? "" : "unplayable", data: 'data-buy="' + i + '"' }) +
          '<div class="price">' + (item.sold ? "SOLD" : "🪙 " + item.price) + "</div></div>";
      }).join("") + "</div>" +
      '<button class="bigbtn" id="leave-shop">Leave shop</button></div>';
  };

  EK.restHtml = function (run) {
    return EK.topBar(run) + '<div class="screen">' +
      "<h2>🔥 A quiet fire</h2>" +
      '<div class="lede">No enemies here, so nothing new joins the Grudge pile. ' +
      "You are at ❤️ " + run.hp + "/" + run.maxHp + ".</div>" +
      '<div class="draftrow">' +
      '<div class="choicecol"><button class="bigbtn" id="rest-heal">❤️ Rest — heal 22</button>' +
      '<div class="why">Patch up before the Keeper reads your deck back to you.</div></div>' +
      '<div class="choicecol"><button class="bigbtn coral" id="rest-upgrade">⬆️ Train — +8 Max HP</button>' +
      '<div class="why">Grow tougher instead. Max HP +8 and heal 8.</div></div>' +
      "</div></div>";
  };

  EK.eventHtml = function (run, ev) {
    return EK.topBar(run) + '<div class="screen">' +
      "<h2>" + ev.art + " " + esc(ev.name) + "</h2>" +
      '<div class="lede">' + ev.text + "</div>" +
      '<div class="draftrow">' + ev.choices.map(function (ch, i) {
        return '<div class="choicecol"><button class="bigbtn' + (i === 0 ? " coral" : "") +
          '" data-event="' + i + '">' + esc(ch.label) + '</button><div class="why">' + esc(ch.why) + "</div></div>";
      }).join("") + "</div></div>";
  };

  EK.endHtml = function (run, won) {
    var s = run.stats;
    return '<div class="screen">' +
      '<div class="game-title" style="font-size:62px">' +
      (won ? "🏆 THE KEEPER<br><span class='keeps'>FORGETS</span>" : "📜 THE GRUDGE<br><span class='keeps'>WINS</span>") +
      "</div>" +
      '<div class="subtitle">' + (won
        ? "You beat your own deck, played back at you. The pile is ash."
        : "Your own cards finished the job. They were good cards.") + "</div>" +
      '<div class="statgrid">' +
      '<div class="panel"><div class="v">' + Math.max(1, run.floor) + '</div><div class="k">FLOOR REACHED</div></div>' +
      '<div class="panel"><div class="v">' + s.kills + '</div><div class="k">ENEMIES FELLED</div></div>' +
      '<div class="panel"><div class="v">' + s.cardsPlayed + '</div><div class="k">CARDS PLAYED</div></div>' +
      '<div class="panel purple"><div class="v purple">' + s.keptByEnemy + '</div><div class="k">CARDS THE ENEMY KEPT</div></div>' +
      '<div class="panel"><div class="v red">' + s.ownCardDamage + '</div><div class="k">DAMAGE FROM YOUR OWN CARDS</div></div>' +
      '<div class="panel"><div class="v">' + s.goldEarned + '</div><div class="k">GOLD EARNED</div></div>' +
      "</div>" +
      '<button class="bigbtn coral" id="again">▶ RUN IT BACK</button></div>';
  };
})(typeof window !== "undefined" ? window : globalThis);
