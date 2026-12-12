/* main.js — run flow and input. One job: screens, clicks, keys, and
   turning combat events into motion and sound. */
(function (g) {
  "use strict";
  var EK = g.EK;
  var app = document.getElementById("app");
  var run = null, combat = null, ui = { selected: null, busy: false, banner: null };
  var screen = "title", draftChoices = [], shopStock = [], currentEvent = null;
  var params = new URLSearchParams(location.search);
  var SHOT = params.get("shot");

  var RELICS = [
    { id: "kettle", name: "Iron Kettle", art: "🫖", text: "Start each fight with 6 Block." },
    { id: "ledger", name: "Blank Ledger", art: "📒", text: "+20 Max HP." },
    { id: "feather", name: "Magpie Feather", art: "🪶", text: "Draw 6 cards on turn 1." },
    { id: "purse", name: "Toll Purse", art: "👛", text: "Gain 80 gold now." }
  ];
  var EVENTS = [
    { name: "The Forgetful Shrine", art: "⛩️",
      text: "A shrine that eats memories. Offer it your Grudge pile and it will burn " +
        "<b>half the cards the enemy kept</b> — for 10 HP of yours.",
      choices: [
        { label: "🔥 Burn half the pile (−10 HP)", why: "The next rooms draw from a smaller deck of your mistakes." },
        { label: "🚶 Walk away", why: "Keep your HP. Keep your grudges." }
      ],
      apply: function (i) {
        if (i === 0) {
          run.hp = Math.max(1, run.hp - 10);
          run.grudge = run.grudge.filter(function (_, idx) { return idx % 2 === 0; });
        }
      } },
    { name: "A Generous Stranger", art: "🎩",
      text: "“Fine cards you play,” says the stranger. “Shame everyone keeps them. " +
        "Take this <b>trap card</b> — it only bites the hand that copies it.”",
      choices: [
        { label: "🪤 Take Blood Price", why: "Lose 3 HP, deal 17. Whoever plays it back bleeds too." },
        { label: "🪙 Take 45 gold instead", why: "Safe money. No new grudges." }
      ],
      apply: function (i) {
        if (i === 0) run.deck.push("bloodprice"); else run.gold += 45;
      } }
  ];

  function best() {
    try { return JSON.parse(localStorage.getItem("enemy-keeps-best") || "null"); } catch (e) { return null; }
  }
  function saveBest() {
    var b = best();
    var mine = { floor: Math.max(1, run.floor), kills: run.stats.kills, ownCardDamage: run.stats.ownCardDamage };
    if (!b || mine.floor > b.floor) {
      try { localStorage.setItem("enemy-keeps-best", JSON.stringify(mine)); } catch (e) {}
    }
  }

  function render() {
    if (screen === "title") app.innerHTML = EK.titleHtml(best());
    else if (screen === "map") app.innerHTML = EK.mapHtml(run);
    else if (screen === "combat") app.innerHTML = EK.combatHtml(run, combat, ui);
    else if (screen === "draft") {
      app.innerHTML = EK.draftHtml(run, draftChoices, "🃏 Choose a card",
        "It joins your deck — and the Grudge pile the first time you play it. Choose like the enemy is watching. They are.");
    } else if (screen === "shop") app.innerHTML = EK.shopHtml(run, shopStock);
    else if (screen === "rest") app.innerHTML = EK.restHtml(run);
    else if (screen === "event") app.innerHTML = EK.eventHtml(run, currentEvent);
    else if (screen === "end") app.innerHTML = EK.endHtml(run, combat && combat.won);
    bind();
  }

  function newRun(seed) {
    run = EK.newRun(seed || (Date.now() % 1000000000));
    run.nodeId = run.map.start;
    run.floor = 0;
    combat = null;
    screen = "map";
    render();
  }

  function tierFor(node) {
    if (node.kind === "boss") return ["boss"];
    if (node.kind === "elite") return [run.rng() < 0.5 ? "elite_wolf" : "elite_crab"];
    var t = node.row < 2 ? 1 : node.row < 5 ? (run.rng() < 0.6 ? 1 : 2) : 2;
    var pool = EK.enemiesOfTier(t);
    var first = pool[Math.floor(run.rng() * pool.length)].id;
    if (node.row >= 3 && run.rng() < 0.45) {
      var second = pool[Math.floor(run.rng() * pool.length)].id;
      return [first, second];
    }
    return [first];
  }

  function enterNode(node) {
    run.nodeId = node.id;
    run.floor = node.row + 2;
    run.stats.rooms++;
    node.done = true;
    if (node.kind === "fight" || node.kind === "elite" || node.kind === "boss") {
      combat = EK.startCombat(run, tierFor(node));
      run.relics.forEach(function (r) {
        if (r.id === "kettle") combat.st.block += 6;
        if (r.id === "feather") EK.drawCards(combat, 1);
      });
      combat.events = [];
      ui = { selected: null, busy: false, banner: node.kind === "boss" ? "👑 THE KEEPER OF GRUDGES" : null };
      screen = "combat";
      render();
      if (ui.banner) setTimeout(function () { ui.banner = null; if (screen === "combat") render(); }, 1600);
    } else if (node.kind === "rest") { screen = "rest"; render(); }
    else if (node.kind === "shop") {
      var pool = EK.shuffle(EK.rewardPool(), run.rng).slice(0, 3);
      shopStock = pool.map(function (c) { return { id: c.id, price: EK.cardPrice(c), sold: false }; });
      screen = "shop"; render();
    } else if (node.kind === "event") {
      currentEvent = EVENTS[Math.floor(run.rng() * EVENTS.length)];
      screen = "event"; render();
    }
  }

  function afterCombat() {
    EK.finishCombat(run, combat);
    if (!combat.won) { saveBest(); screen = "end"; render(); EK.sfx.lose(); return; }
    EK.sfx.win();
    var node = run.map.byKey[run.nodeId];
    if (node.kind === "boss") { saveBest(); screen = "end"; render(); return; }
    if (node.kind === "elite") {
      var relic = RELICS.filter(function (r) {
        return !run.relics.some(function (x) { return x.id === r.id; });
      })[0];
      if (relic) {
        run.relics.push(relic);
        if (relic.id === "ledger") { run.maxHp += 20; run.hp += 20; }
        if (relic.id === "purse") run.gold += 80;
      }
    }
    var pool = EK.rewardPool();
    draftChoices = EK.shuffle(pool, run.rng).slice(0, 3);
    screen = "draft";
    render();
  }

  /* ---- combat fx: events -> numbers, shakes, particles, sound ---- */
  function fx(events) {
    events.forEach(function (ev, i) {
      setTimeout(function () {
        var el = document.getElementById("fighter-" + (ev.who || "player"));
        if (ev.t === "damage" && el) {
          el.classList.add("hit");
          spawnNumber(el, "−" + ev.amount + (ev.blocked ? " (" + ev.blocked + " blocked)" : ""),
            ev.source === "own-card" ? "grudgen" : "");
          burst(el, ev.source === "poison" ? "#4c9a2a" : "#e4572e");
          EK.sfx.hit();
        } else if (ev.t === "block" && el) {
          spawnNumber(el, "🛡️ +" + ev.amount, "blockn"); EK.sfx.block();
        } else if (ev.t === "heal" && el) {
          spawnNumber(el, "❤️ +" + ev.amount, "heal"); EK.sfx.heal();
        } else if (ev.t === "kept") {
          var p = document.getElementById("fighter-player");
          if (p) spawnNumber(p, "📜 KEPT!", "grudgen");
          EK.sfx.kept();
        } else if (ev.t === "kill" && el) {
          burst(el, "#f5b81e"); EK.sfx.coin();
        } else if (ev.t === "play" && ev.grudge) {
          ui.banner = "📜 THEY PLAY YOUR " + EK.cardById(ev.cardId).name + "!";
          render();
          setTimeout(function () { ui.banner = null; if (screen === "combat") render(); }, 1300);
        }
      }, i * 190);
    });
    return events.length * 190 + 350;
  }
  function spawnNumber(anchor, text, cls) {
    var arena = document.getElementById("arena");
    if (!arena || !anchor) return;
    var a = anchor.getBoundingClientRect(), b = arena.getBoundingClientRect();
    var d = document.createElement("div");
    d.className = "dmgnum " + (cls || "");
    d.textContent = text;
    d.style.left = (a.left - b.left + a.width / 2 - 40) + "px";
    d.style.top = (a.top - b.top + 30) + "px";
    arena.appendChild(d);
    setTimeout(function () { d.remove(); }, 1050);
  }
  function burst(anchor, color) {
    var arena = document.getElementById("arena");
    if (!arena || !anchor) return;
    var a = anchor.getBoundingClientRect(), b = arena.getBoundingClientRect();
    for (var i = 0; i < 14; i++) {
      var p = document.createElement("div");
      p.className = "particle";
      var size = 6 + Math.random() * 9;
      p.style.width = p.style.height = size + "px";
      p.style.background = color;
      p.style.left = (a.left - b.left + a.width / 2) + "px";
      p.style.top = (a.top - b.top + a.height / 3) + "px";
      p.style.setProperty("--dx", (Math.random() * 220 - 110) + "px");
      p.style.setProperty("--dy", (Math.random() * 180 - 130) + "px");
      arena.appendChild(p);
      (function (el) { setTimeout(function () { el.remove(); }, 750); })(p);
    }
  }

  function doPlay(handIdx, targetUid) {
    if (ui.busy || !combat || combat.over) return;
    var before = combat.events.length;
    if (!EK.playCard(combat, handIdx, targetUid)) return;
    ui.selected = null;
    EK.sfx.play();
    var evs = combat.events.slice(before);
    combat.events = [];
    render();
    ui.busy = true;
    setTimeout(function () {
      ui.busy = false;
      if (combat.over) afterCombat(); else render();
    }, fx(evs));
  }

  function doEndTurn() {
    if (ui.busy || !combat || combat.over) return;
    ui.selected = null;
    ui.busy = true;
    EK.sfx.turn();
    var before = combat.events.length;
    EK.endTurn(combat);
    var evs = combat.events.slice(before);
    combat.events = [];
    render();
    setTimeout(function () {
      ui.busy = false;
      if (combat.over) afterCombat(); else render();
    }, fx(evs) + 250);
  }

  function bind() {
    var on = function (id, fn) { var el = document.getElementById(id); if (el) el.onclick = fn; };
    on("start-run", function () { EK.sfx.play(); newRun(); });
    on("again", function () { newRun(); });
    on("endturn", doEndTurn);
    on("skip-draft", function () { screen = "map"; render(); });
    on("leave-shop", function () { screen = "map"; render(); });
    on("rest-heal", function () {
      run.hp = Math.min(run.maxHp, run.hp + 22); EK.sfx.heal(); screen = "map"; render();
    });
    on("rest-upgrade", function () {
      run.maxHp += 8; run.hp += 8; EK.sfx.heal(); screen = "map"; render();
    });
    app.querySelectorAll(".mapnode.reachable").forEach(function (el) {
      el.onclick = function () { enterNode(run.map.byKey[el.getAttribute("data-node")]); };
    });
    app.querySelectorAll("[data-choice]").forEach(function (el) {
      el.onclick = function () {
        run.deck.push(draftChoices[+el.getAttribute("data-choice")].id);
        EK.sfx.coin(); screen = "map"; render();
      };
    });
    app.querySelectorAll("[data-buy]").forEach(function (el) {
      el.onclick = function () {
        var item = shopStock[+el.getAttribute("data-buy")];
        if (item.sold || run.gold < item.price) return;
        run.gold -= item.price; item.sold = true;
        run.deck.push(item.id); EK.sfx.coin(); render();
      };
    });
    app.querySelectorAll("[data-event]").forEach(function (el) {
      el.onclick = function () {
        currentEvent.apply(+el.getAttribute("data-event"));
        screen = "map"; render();
      };
    });
    app.querySelectorAll("[data-hand]").forEach(function (el) {
      el.onclick = function () {
        var i = +el.getAttribute("data-hand");
        if (ui.busy || !EK.canPlay(combat, i)) return;
        var card = EK.cardById(combat.hand[i]);
        var alive = combat.enemies.filter(function (e) { return e.alive; });
        if (EK.cardNeedsTarget(card) && alive.length > 1 && ui.selected !== i) {
          ui.selected = i; render();
        } else {
          doPlay(i, alive[0] && alive[0].uid);
        }
      };
    });
    app.querySelectorAll(".fighter.targetable").forEach(function (el) {
      el.onclick = function () {
        if (ui.selected !== null) doPlay(ui.selected, el.getAttribute("data-uid"));
      };
    });
  }

  document.addEventListener("keydown", function (ev) {
    if (screen === "title" && (ev.key === "Enter" || ev.key === " ")) { newRun(); return; }
    if (screen !== "combat" || !combat) return;
    if (ev.key === " ") { ev.preventDefault(); doEndTurn(); }
    var n = parseInt(ev.key, 10);
    if (n >= 1 && n <= combat.hand.length) {
      var card = EK.cardById(combat.hand[n - 1]);
      var alive = combat.enemies.filter(function (e) { return e.alive; });
      if (EK.canPlay(combat, n - 1)) {
        if (EK.cardNeedsTarget(card) && alive.length > 1 && ui.selected !== n - 1) {
          ui.selected = n - 1; render();
        } else doPlay(n - 1, alive[0] && alive[0].uid);
      }
    }
    if (ev.key === "Escape") { ui.selected = null; render(); }
  });

  /* ---- screenshot staging: exact states, real renders ---- */
  function stageShot(name) {
    run = EK.newRun(20261213);
    run.nodeId = run.map.start;
    if (name === "cover" || name === "grudge") {
      /* Mid-run: floor 4, a Grudge pile with teeth, two enemies reading
         intents, one about to play your EXECUTIONER back at you. */
      run.floor = 4; run.hp = 54; run.gold = 118;
      run.deck = EK.starterDeck().concat(["shieldslam", "flurry", "venomtips", "mirror", "bloodprice", "ironwill"]);
      run.grudge = ["jab", "guard", "executioner", "jab", "twinfang", "executioner", "guard", "venomtips", "cleave"];
      run.stats.keptByEnemy = 9; run.stats.cardsPlayed = 9;
      var node = run.map.nodes.filter(function (n) { return n.row === 3; })[0];
      run.nodeId = node.id; node.done = true;
      combat = EK.startCombat(run, ["owl", "fox"]);
      combat.hp = 54; combat.st.block = 11; combat.energy = 2; combat.turn = 3;
      combat.hand = ["executioner", "shieldslam", "mirror", "flurry", "guard"];
      combat.draw = ["jab", "jab", "venomtips", "sidestep", "ironwill", "twinfang", "guard"];
      combat.discard = ["jab", "guard", "cleave", "bloodprice"];
      combat.enemies[0].hp = 31; combat.enemies[0].st.poison = 3;
      combat.enemies[0].grudgeDeck = ["jab", "guard", "executioner"];
      combat.enemies[0].intent = { kind: "grudge", label: "Plays your EXECUTIONER", cardId: "executioner" };
      combat.enemies[0].patternIdx = 2;
      combat.enemies[1].hp = 38; combat.enemies[1].st.str = 2;
      combat.enemies[1].intent = { kind: "attack", dmg: 11, label: "Pounce" };
      combat.enemies[1].patternIdx = 3;
      combat.log = [
        { cls: "you", text: "Shield Slam hits Archivist Owl for 16." },
        { cls: "grudge", text: "You play Shield Slam. The enemy keeps it." },
        { cls: "foe", text: "Ledger Fox gains 2 Strength." },
        { cls: "grudge", text: "Archivist Owl is holding your EXECUTIONER." }
      ];
      ui = { selected: null, busy: false, banner: name === "grudge" ? "📜 THEY PLAY YOUR EXECUTIONER!" : null };
      screen = "combat";
    } else if (name === "map") {
      run.floor = 3; run.hp = 61; run.gold = 96;
      run.grudge = ["jab", "guard", "executioner", "twinfang", "jab", "guard"];
      var n2 = run.map.nodes.filter(function (n) { return n.row === 1; })[0];
      run.map.nodes.forEach(function (n) { if (n.row < 1) n.done = true; });
      run.nodeId = n2.id; n2.done = true;
      screen = "map";
    } else if (name === "draft") {
      run.floor = 5; run.hp = 47; run.gold = 132;
      run.grudge = ["jab", "executioner", "guard", "cleave", "jab", "twinfang", "guard", "venomtips", "executioner", "jab", "guard", "flurry"];
      draftChoices = [EK.cardById("bloodprice"), EK.cardById("avalanche"), EK.cardById("mirror")];
      screen = "draft";
    } else if (name === "boss") {
      run.floor = 9; run.hp = 38; run.gold = 210;
      run.deck = EK.starterDeck().concat(["shieldslam", "mirror", "bloodprice", "fortress", "grandfinale", "ironwill", "flurry", "rage"]);
      run.grudge = ["executioner", "jab", "cleave", "guard", "twinfang", "executioner", "venomtips", "jab", "guard", "heavyblow", "jab", "cleave", "guard", "executioner", "flurry", "jab"];
      run.stats.keptByEnemy = 16; run.stats.cardsPlayed = 16; run.stats.ownCardDamage = 23;
      run.nodeId = run.map.boss;
      combat = EK.startCombat(run, ["boss"]);
      combat.hp = 38; combat.st.block = 14; combat.st.str = 2; combat.energy = 3; combat.turn = 6;
      combat.hand = ["grandfinale", "mirror", "shieldslam", "bloodprice", "guard"];
      combat.draw = ["jab", "fortress", "ironwill", "flurry", "rage", "guard"];
      combat.discard = ["jab", "executioner", "cleave", "venomtips", "guard", "twinfang"];
      combat.enemies[0].hp = 87; combat.enemies[0].st.poison = 5; combat.enemies[0].st.vuln = 2;
      combat.enemies[0].grudgeDeck = ["jab", "cleave", "executioner"];
      combat.enemies[0].intent = { kind: "grudge", label: "Plays your EXECUTIONER", cardId: "executioner" };
      combat.enemies[0].patternIdx = 4;
      combat.log = [
        { cls: "grudge", text: "THE KEEPER plays YOUR Cleave back at you!" },
        { cls: "you", text: "Mirror Guard doubles your Block to 14." },
        { cls: "grudge", text: "You play Mirror Guard. The enemy keeps it." }
      ];
      ui = { selected: null, busy: false, banner: null };
      screen = "combat";
    } else if (name === "end") {
      run.floor = 9; run.stats = { cardsPlayed: 41, keptByEnemy: 41, ownCardDamage: 38, kills: 11, rooms: 9, goldEarned: 342 };
      combat = { won: true };
      screen = "end";
    }
    render();
  }

  if (SHOT) stageShot(SHOT);
  else render();
})(window);
