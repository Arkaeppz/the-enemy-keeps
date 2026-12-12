/* combat.js — the fight itself. One job: turns, energy, damage, statuses,
   and the law of the game: every card you play is copied into the Grudge
   deck, and enemies draw from it and play your cards back at you.
   Pure logic + an event list; render.js turns events into motion. */
(function (g) {
  "use strict";
  var EK = g.EK = g.EK || {};

  function freshStatuses() {
    return { block: 0, poison: 0, vuln: 0, weak: 0, str: 0, thorns: 0 };
  }

  EK.newRun = function (seed) {
    var rng = EK.makeRng(seed);
    return {
      seed: seed, rng: rng,
      hp: 72, maxHp: 72, gold: 60,
      deck: EK.starterDeck(), relics: [],
      map: EK.generateMap(rng), nodeId: null, floor: 0,
      grudge: [], /* card ids the enemy has kept, oldest first */
      stats: { cardsPlayed: 0, keptByEnemy: 0, ownCardDamage: 0, kills: 0, rooms: 0, goldEarned: 0 }
    };
  };

  EK.startCombat = function (run, enemyIds) {
    var enemies = enemyIds.map(function (id, i) {
      var def = EK.enemyById(id);
      return {
        uid: "e" + i, def: def, name: def.name, art: def.art,
        hp: def.hp, maxHp: def.hp, st: freshStatuses(),
        patternIdx: Math.floor(run.rng() * def.pattern.length),
        /* The Grudge deck: copies of what you played in earlier rooms,
           shuffled — the freshest grudges on top of the pile. This is
           the law made physical. */
        grudgeDeck: EK.shuffle(run.grudge.slice(-16), run.rng),
        alive: true
      };
    });
    var c = {
      run: run, enemies: enemies,
      hp: run.hp, maxHp: run.maxHp, st: freshStatuses(),
      energy: 3, maxEnergy: 3, turn: 1,
      draw: EK.shuffle(run.deck, run.rng), hand: [], discard: [], exhaust: [],
      playedThisTurn: 0, retainBlock: false, over: false, won: false,
      stolen: [], events: [], log: []
    };
    enemies.forEach(function (e) { e.intent = EK.nextIntent(c, e); });
    EK.drawCards(c, 5);
    return c;
  };

  EK.nextIntent = function (c, e) {
    var intent = e.def.pattern[e.patternIdx % e.def.pattern.length];
    /* A grudge intent with an empty Grudge deck becomes a plain attack:
       early rooms have nothing of yours to play yet. */
    if (intent.kind === "grudge" && e.grudgeDeck.length === 0) {
      return { kind: "attack", dmg: 8, label: "Lash out", fallback: true };
    }
    if (intent.kind === "grudge") {
      var card = EK.cardById(e.grudgeDeck[e.grudgeDeck.length - 1]);
      return { kind: "grudge", label: "Plays your " + card.name, cardId: card.id };
    }
    return intent;
  };

  EK.drawCards = function (c, n) {
    for (var i = 0; i < n; i++) {
      if (c.draw.length === 0) {
        if (c.discard.length === 0) break;
        c.draw = EK.shuffle(c.discard, c.run.rng);
        c.discard = [];
        c.events.push({ t: "reshuffle" });
      }
      c.hand.push(c.draw.pop());
    }
  };

  function damageCalc(base, attackerSt, defenderSt) {
    var dmg = base + (attackerSt.str || 0);
    if (attackerSt.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (defenderSt.vuln > 0) dmg = Math.floor(dmg * 1.5);
    return Math.max(0, dmg);
  }

  /* Apply damage through block. Returns HP actually lost. */
  function applyDamage(c, target, amount, source) {
    var blocked = Math.min(target.st.block, amount);
    target.st.block -= blocked;
    var lost = amount - blocked;
    target.hp -= lost;
    c.events.push({
      t: "damage", who: target.uid || "player", amount: lost, blocked: blocked, source: source
    });
    if (source === "own-card" && !target.uid) c.run.stats.ownCardDamage += lost;
    return lost;
  }

  function checkDeaths(c) {
    c.enemies.forEach(function (e) {
      if (e.alive && e.hp <= 0) {
        e.alive = false;
        c.run.stats.kills++;
        c.run.gold += e.def.gold;
        c.run.stats.goldEarned += e.def.gold;
        c.events.push({ t: "kill", who: e.uid, gold: e.def.gold });
        c.log.push({ cls: "you", text: e.name + " falls. +" + e.def.gold + " gold." });
      }
    });
    if (c.enemies.every(function (e) { return !e.alive; })) { c.over = true; c.won = true; }
    if (c.hp <= 0) { c.hp = 0; c.over = true; c.won = false; }
  }

  /* Resolve a card's effects. `side` is "player" or an enemy object:
     the same card text, read from whoever holds it. Trap cards are
     built to read badly from the enemy's side. */
  function resolveCard(c, card, side, target) {
    var f = card.fx;
    var isPlayer = side === "player";
    var self = isPlayer ? c : side;
    var foe = isPlayer ? target : c; /* the other side's body */
    var comboCount = isPlayer ? c.playedThisTurn : 1;

    if (f.selfDmg) {
      self.hp -= f.selfDmg;
      c.events.push({ t: "damage", who: self.uid || "player", amount: f.selfDmg, blocked: 0, source: "self" });
    }
    if (f.block) { self.st.block += f.block; c.events.push({ t: "block", who: self.uid || "player", amount: f.block }); }
    if (f.mirror) {
      var gained = self.st.block;
      self.st.block += gained;
      c.events.push({ t: "block", who: self.uid || "player", amount: gained });
    }
    if (f.str) self.st.str += f.str;
    if (f.thorns) self.st.thorns += f.thorns;
    if (f.retain && isPlayer) c.retainBlock = true;
    if (f.heal) {
      self.hp = Math.min(self.maxHp, self.hp + f.heal);
      c.events.push({ t: "heal", who: self.uid || "player", amount: f.heal });
    }
    if (isPlayer && f.draw) EK.drawCards(c, f.draw);
    if (isPlayer && f.energy) c.energy += f.energy;
    if (f.selfWeak) self.st.weak += f.selfWeak;

    var targets = [];
    if (f.all && isPlayer) targets = c.enemies.filter(function (e) { return e.alive; });
    else if (foe) targets = [foe];

    targets.forEach(function (t) {
      if (f.dmg) {
        var base = f.dmg + (f.combo ? f.combo * comboCount : 0) + (f.scaleBlock ? self.st.block : 0);
        var hits = f.hits || 1;
        for (var h = 0; h < hits; h++) {
          if (t.hp <= 0 && t.uid) break;
          var amount = damageCalc(base, self.st, t.st);
          applyDamage(c, t, amount, isPlayer ? "card" : "own-card");
          if (t.st.thorns > 0 && self.hp > 0) {
            applyDamage(c, self, t.st.thorns, "thorns");
          }
        }
      }
      if (f.poison) t.st.poison += f.poison;
      if (f.vuln) t.st.vuln += f.vuln;
      if (f.weak) t.st.weak += f.weak;
      if (f.gold && isPlayer && t.hp <= 0) {
        c.run.gold += f.gold; c.run.stats.goldEarned += f.gold;
      }
    });
    checkDeaths(c);
  }

  EK.canPlay = function (c, handIdx) {
    if (c.over) return false;
    var card = EK.cardById(c.hand[handIdx]);
    return card && card.cost <= c.energy;
  };
  EK.cardNeedsTarget = function (card) {
    return !card.fx.all && (card.fx.dmg || card.fx.poison || card.fx.vuln || card.fx.weak);
  };

  /* THE LAW: playing a card copies it into the Grudge pile. It will be
     shuffled into the next room's enemy deck. */
  EK.playCard = function (c, handIdx, targetUid) {
    if (!EK.canPlay(c, handIdx)) return false;
    var cardId = c.hand.splice(handIdx, 1)[0];
    var card = EK.cardById(cardId);
    c.energy -= card.cost;
    var target = c.enemies.filter(function (e) { return e.alive; })[0];
    if (targetUid) {
      var chosen = c.enemies.filter(function (e) { return e.uid === targetUid && e.alive; })[0];
      if (chosen) target = chosen;
    }
    c.events.push({ t: "play", cardId: cardId, who: "player" });
    resolveCard(c, card, "player", target);
    c.playedThisTurn++;
    c.run.stats.cardsPlayed++;
    if (card.fx.exhaust) c.exhaust.push(cardId); else c.discard.push(cardId);

    c.run.grudge.push(cardId);
    c.run.stats.keptByEnemy++;
    c.events.push({ t: "kept", cardId: cardId });
    c.log.push({ cls: "grudge", text: "You play " + card.name + ". The enemy keeps it." });
    return true;
  };

  function enemyAct(c, e) {
    var intent = e.intent;
    e.patternIdx++;
    if (intent.kind === "attack") {
      var hits = intent.hits || 1;
      for (var h = 0; h < hits; h++) {
        applyDamage(c, c, damageCalc(intent.dmg, e.st, c.st), "enemy");
        if (c.st.thorns > 0 && e.hp > 0) applyDamage(c, e, c.st.thorns, "thorns");
        if (c.hp <= 0) break;
      }
      c.log.push({ cls: "foe", text: e.name + " uses " + intent.label + "." });
    } else if (intent.kind === "defend") {
      e.st.block += intent.block;
      c.events.push({ t: "block", who: e.uid, amount: intent.block });
      c.log.push({ cls: "foe", text: e.name + " gains " + intent.block + " Block." });
    } else if (intent.kind === "buff") {
      e.st.str += intent.str || 0;
      c.log.push({ cls: "foe", text: e.name + " gains " + (intent.str || 0) + " Strength." });
    } else if (intent.kind === "debuff") {
      if (intent.weak) c.st.weak += intent.weak;
      if (intent.vuln) c.st.vuln += intent.vuln;
      c.log.push({ cls: "foe", text: e.name + " uses " + intent.label + " on you." });
    } else if (intent.kind === "steal") {
      var pool = c.discard.length ? c.discard : c.draw;
      if (pool.length) {
        var stolenId = pool.splice(Math.floor(c.run.rng() * pool.length), 1)[0];
        c.stolen.push(stolenId);
        e.grudgeDeck.push(stolenId);
        c.run.grudge.push(stolenId);
        c.run.stats.keptByEnemy++;
        c.events.push({ t: "steal", cardId: stolenId, who: e.uid });
        c.log.push({ cls: "grudge", text: e.name + " steals your " + EK.cardById(stolenId).name + "!" });
      }
    } else if (intent.kind === "grudge") {
      var cardId = e.grudgeDeck.pop();
      if (cardId) {
        var card = EK.cardById(cardId);
        c.events.push({ t: "play", cardId: cardId, who: e.uid, grudge: true });
        c.log.push({ cls: "grudge", text: e.name + " plays YOUR " + card.name + " back at you!" });
        resolveCard(c, card, e, c);
        /* Played grudge cards stay kept: they return to the pile. */
        e.grudgeDeck.unshift(cardId);
      }
    }
    checkDeaths(c);
  }

  function tickStatuses(c, body) {
    if (body.st.poison > 0 && body.hp > 0) {
      body.hp -= body.st.poison;
      c.events.push({ t: "damage", who: body.uid || "player", amount: body.st.poison, blocked: 0, source: "poison" });
      body.st.poison = Math.max(0, body.st.poison - 1);
    }
    if (body.st.vuln > 0) body.st.vuln--;
    if (body.st.weak > 0) body.st.weak--;
  }

  EK.endTurn = function (c) {
    if (c.over) return;
    c.discard = c.discard.concat(c.hand);
    c.hand = [];
    /* Enemies act on the intents you read. */
    c.enemies.forEach(function (e) {
      if (e.alive && !c.over) {
        e.st.block = 0;
        enemyAct(c, e);
      }
    });
    if (!c.over) {
      tickStatuses(c, c);
      c.enemies.forEach(function (e) { if (e.alive) tickStatuses(c, e); });
      checkDeaths(c);
    }
    if (c.over) return;
    c.turn++;
    c.playedThisTurn = 0;
    if (!c.retainBlock) c.st.block = 0;
    c.energy = c.maxEnergy;
    c.enemies.forEach(function (e) { if (e.alive) e.intent = EK.nextIntent(c, e); });
    EK.drawCards(c, 5);
    c.events.push({ t: "newturn", turn: c.turn });
  };

  /* Intent forecast for the panel: what lands on you if you end turn now. */
  EK.intentForecast = function (c, e) {
    var intent = e.intent, out = { intent: intent, raw: 0, through: 0, hits: 1 };
    if (intent.kind === "attack") {
      out.hits = intent.hits || 1;
      out.raw = damageCalc(intent.dmg, e.st, c.st) * out.hits;
    } else if (intent.kind === "grudge" && intent.cardId) {
      var card = EK.cardById(intent.cardId), f = card.fx;
      if (f.dmg) {
        var base = f.dmg + (f.combo ? f.combo : 0) + (f.scaleBlock ? e.st.block : 0);
        out.hits = f.hits || 1;
        out.raw = damageCalc(base, e.st, c.st) * out.hits;
      }
      out.card = card;
    }
    out.through = Math.max(0, out.raw - c.st.block);
    var next = e.def.pattern[(e.patternIdx + 1) % e.def.pattern.length];
    out.nextLabel = next.kind === "grudge" ? "Plays another of your cards" : next.label;
    return out;
  };

  EK.finishCombat = function (run, c) {
    run.hp = Math.max(0, c.hp);
    return c.won;
  };

  if (typeof module !== "undefined" && module.exports) module.exports = EK;
})(typeof window !== "undefined" ? window : globalThis);
