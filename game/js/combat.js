/* combat.js — turns, energy, intents, and the law in motion.
   At combat start the Grudge pile is snapshotted: foes may spend their
   turns playing YOUR kept cards back at you. Cards you play now join the
   pile for the NEXT room. Traps return weak; everything else, full price. */
'use strict';
window.EK = window.EK || {};

function shuffle(rng, arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
EK.shuffle = shuffle;
function hasRelic(G, hook) {
  return G.relics.some(function (id) { return EK.relicById(id).hook === hook; });
}
EK.hasRelic = hasRelic;

EK.startCombat = function (G, enemyIds, kind) {
  var scale = 0.78 + (G.act - 1) * 0.30 + G.row * 0.04 + (kind === 'boss' && G.act < 3 ? 0.55 : 0)
            + (kind === 'elite' ? 0.18 : 0);
  var enemies = enemyIds.map(function (id) {
    var def = EK.enemyById(id);
    var hp = Math.round(def.hp * (id === 'keeper' ? 1 : scale) * (0.95 + G.rng() * 0.1));
    return { id: id, name: def.name, hp: hp, maxhp: hp, block: 0, poison: 0,
             weak: 0, vuln: 0, str: 0, intent: null, flash: 0, shake: 0,
             elite: def.elite || kind !== 'fight', x: 900, h: 300, enraged: false };
  });
  if (hasRelic(G, 'shred') && G.grudge.length) {
    var shredded = EK.shredGrudge(G, 1);
    EK.log(G, 'Shredder Seal shreds ' + shredded.join(', ') + '.', 'good');
  }
  G.combat = {
    enemies: enemies, kind: kind, turn: 1, busy: false,
    drawPile: shuffle(G.rng, G.deck), hand: [], discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, block: hasRelic(G, 'block') ? 7 : 0,
    str: hasRelic(G, 'str') ? 1 : 0, thorns: hasRelic(G, 'thorns') ? 3 : 0,
    poison: 0, weak: 0, venomEdge: 0, turnBlock: 0,
    planLog: [], grudgeAdded: 0, cardsThisFight: 0,
    grudgeSnapshot: shuffle(G.rng, G.grudge.slice())
  };
  /* The pile is spent THIS room: copies move into enemy hands now, and
     any they never get to play expire when the room ends. What you play
     from here builds the NEXT room's pile. */
  G.grudge = [];
  if (hasRelic(G, 'firstEnergy')) G.combat.energy += 1;
  EK.drawCards(G, 5 + (hasRelic(G, 'draw') ? 1 : 0));
  enemies.forEach(function (e) { EK.rollIntent(G, e, true); });
  EK.log(G, enemies.map(function (e) { return e.name; }).join(' + ') + ' — the room remembers you.', 'gold');
  if (G.combat.grudgeSnapshot.length)
    EK.log(G, 'They hold ' + G.combat.grudgeSnapshot.length + ' of your cards.', 'bad');
};

EK.rollIntent = function (G, e, first) {
  var c = G.combat, def = EK.enemyById(e.id);
  var useGrudge = c.grudgeSnapshot.length > 0 && G.rng() < (first ? 0.6 : 0.35);
  if (useGrudge) {
    var id = c.grudgeSnapshot.pop(); /* spent from the snapshot into their hand */
    e.intent = { grudgeCard: id };
  } else {
    e.intent = { move: def.moves[Math.floor(G.rng() * def.moves.length)] };
  }
};

EK.drawCards = function (G, n) {
  var c = G.combat;
  for (var i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(G.rng, c.discard); c.discard = [];
      EK.log(G, 'Discard shuffled back into the deck.');
    }
    if (c.hand.length >= 10) { c.discard.push(c.drawPile.pop()); continue; }
    c.hand.push(c.drawPile.pop());
  }
};

/* Remove the most dangerous kept cards first — shredding is editing. */
EK.shredGrudge = function (G, n) {
  var removed = [];
  for (var i = 0; i < n && G.grudge.length; i++) {
    var best = 0, bestVal = -1;
    G.grudge.forEach(function (id, idx) {
      var r = EK.returnValue(EK.cardById(id));
      var v = r.dmg * 2 + r.poison * 2 + r.block + r.str * 3;
      if (v > bestVal) { bestVal = v; best = idx; }
    });
    removed.push(EK.cardById(G.grudge[best]).name);
    G.grudge.splice(best, 1);
    G.stats.shredded++;
  }
  return removed;
};

EK.shortName = function (name) {
  return name.indexOf(' of ') > 0 ? name.split(' ')[0] : name.split(' ').pop();
};
EK.moveDamage = function (G, e) {
  var f = 0.85 + (G.act - 1) * 0.15;
  return Math.max(1, Math.round((e.intent.move.val + e.str) * f * (e.weak > 0 ? 0.75 : 1)));
};
EK.incomingDamage = function (G) {
  var c = G.combat; if (!c) return 0;
  var total = 0;
  c.enemies.forEach(function (e) {
    if (e.hp <= 0 || !e.intent) return;
    if (e.intent.grudgeCard) total += EK.returnValue(EK.cardById(e.intent.grudgeCard)).dmg;
    else if (e.intent.move.kind === 'attack') total += EK.moveDamage(G, e);
    else if (e.intent.move.kind === 'multi') total += EK.moveDamage(G, e) * e.intent.move.hits;
  });
  return Math.max(0, total - c.block);
};

EK.previewTarget = function (G, card) {
  var c = G.combat; if (!c) return '';
  var alive = c.enemies.filter(function (e) { return e.hp > 0; });
  if (!alive.length) return '';
  var dmg = EK.cardDamage(G, card);
  if (card.fx.all) return 'ALL' + (dmg ? ' ' + dmg : '');
  if (card.target === 'enemy') {
    var t = (G.targetIdx != null && c.enemies[G.targetIdx] && c.enemies[G.targetIdx].hp > 0)
      ? c.enemies[G.targetIdx] : alive[0];
    return EK.shortName(t.name) + (dmg ? ' ' + dmg : '');
  }
  if (card.fx.block) return '+' + card.fx.block + ' Block';
  return '';
};
EK.cardDamage = function (G, card) {
  var c = G.combat, fx = card.fx;
  if (fx.dmgFromBlock) return c.block + fx.dmgFromBlock;
  if (fx.dmgPerGrudge) return fx.dmgPerGrudge * G.grudge.length;
  if (fx.burnGrudge) return fx.burnGrudge * G.grudge.length;
  if (!fx.dmg) return 0;
  var d = fx.dmg + c.str + (card.trap && hasRelic(G, 'trap') ? 4 : 0);
  if (c.weak > 0) d = Math.floor(d * 0.75);
  return d * (fx.hits || 1);
};

function damageEnemy(G, e, amount, opts) {
  opts = opts || {};
  if (e.hp <= 0) return 0;
  var dmg = amount;
  if (e.vuln > 0 && !opts.noVuln) dmg = Math.floor(dmg * 1.5);
  var blocked = 0;
  if (!opts.pierce && e.block > 0) {
    blocked = Math.min(e.block, dmg); e.block -= blocked; dmg -= blocked;
  }
  e.hp -= dmg; e.flash = 1; e.shake = 1;
  G.stats.dmgDealt += dmg;
  EK.fxNumber(e.x || 900, 692 - (e.h || 300) * 0.62,
    blocked && !dmg ? 'BLOCKED' : String(dmg), blocked && !dmg ? 'block' : '');
  EK.audio.play(dmg >= 16 ? 'big' : 'hit');
  if (e.hp <= 0) {
    G.stats.kills++;
    EK.log(G, e.name + ' is filed away. Dead.', 'good');
    EK.audio.play('die');
    if (e.intent && e.intent.grudgeCard)
      EK.log(G, 'Your kept ' + EK.cardById(e.intent.grudgeCard).name + ' dies with them.', 'good');
  } else if (e.id === 'keeper' && !e.enraged && e.hp < e.maxhp / 2) {
    e.enraged = true; e.str += 2;
    EK.log(G, 'The Keeper opens EVERY ledger. +2 Strength!', 'bad');
    EK.audio.play('grudge');
  }
  return dmg;
}
EK.damageEnemy = damageEnemy;

function damagePlayer(G, amount, source) {
  var c = G.combat, dmg = amount;
  var blocked = Math.min(c.block, dmg);
  c.block -= blocked; dmg -= blocked;
  if (dmg > 0) {
    G.hp -= dmg; G.heroFlash = 1;
    G.stats.dmgTaken += dmg;
    if (source === 'own') G.stats.dmgFromOwn += dmg;
    EK.audio.play('hurt');
  } else EK.audio.play('block');
  EK.fxNumber(G.heroX || 400, 692 - 308 * 0.62,
    dmg > 0 ? String(dmg) : 'BLOCKED', dmg > 0 ? 'hurt' : 'block');
  return dmg;
}
EK.damagePlayer = damagePlayer;

EK.playCard = function (G, handIdx, targetIdx) {
  var c = G.combat;
  if (!c || c.busy) return false;
  var id = c.hand[handIdx], card = EK.cardById(id), fx = card.fx;
  if (card.cost > c.energy) { EK.log(G, 'Not enough energy for ' + card.name + '.', 'bad'); return false; }
  var alive = c.enemies.map(function (e, i) { return e.hp > 0 ? i : -1; }).filter(function (i) { return i >= 0; });
  if (!alive.length) return false;
  if (card.target === 'enemy' &&
      (targetIdx == null || !c.enemies[targetIdx] || c.enemies[targetIdx].hp <= 0))
    targetIdx = alive[0];
  var target = targetIdx != null ? c.enemies[targetIdx] : null;

  c.energy -= card.cost;
  c.hand.splice(handIdx, 1);
  c.cardsThisFight++; G.stats.cardsPlayed++;
  if (card.trap) G.stats.trapsPlayed++;
  EK.audio.play(card.trap ? 'trap' : 'card');

  var planBits = [];
  function hit(e, amount, opts) {
    var dealt = damageEnemy(G, e, amount, opts);
    planBits.push(card.name + ' → ' + EK.shortName(e.name) + ' ' + dealt);
    if (c.venomEdge > 0 && e.hp > 0) e.poison += c.venomEdge;
  }
  var baseDmg = EK.cardDamage(G, card);
  if (fx.dmg || fx.dmgFromBlock || fx.dmgPerGrudge) {
    var perHit = fx.hits ? Math.round(baseDmg / fx.hits) : baseDmg;
    var targets = fx.all ? c.enemies.filter(function (e) { return e.hp > 0; }) : [target];
    targets.forEach(function (e) {
      for (var hI = 0; hI < (fx.hits || 1); hI++) hit(e, perHit, { pierce: fx.pierce });
    });
    if (fx.echo && G.grudge.indexOf(id) >= 0 && target.hp > 0) {
      EK.log(G, 'Echo! It was in the Grudge pile — again!', 'gold');
      hit(target, 10, {});
    }
  }
  if (fx.burnGrudge) {
    var n = G.grudge.length;
    G.stats.shredded += n; G.grudge = [];
    EK.audio.play('shred');
    EK.log(G, 'The whole Grudge pile burns (' + n + ' cards).', 'good');
    c.enemies.filter(function (e) { return e.hp > 0; })
      .forEach(function (e) { hit(e, fx.burnGrudge * n, {}); });
  }
  if (fx.block) { c.block += fx.block; EK.audio.play('block');
    EK.fxNumber(G.heroX || 400, 500, '+' + fx.block + ' BLOCK', 'block'); }
  if (fx.poison && target) {
    var pAmt = fx.poison + (hasRelic(G, 'venom') ? 2 : 0);
    target.poison += pAmt; EK.audio.play('poison');
    EK.fxNumber(target.x, 470, '+' + pAmt + ' POISON', 'poison');
    planBits.push(card.name + ' → ' + EK.shortName(target.name) + ' poison ' + pAmt);
  }
  if (fx.poisonAll) c.enemies.forEach(function (e) {
    if (e.hp > 0) e.poison += fx.poisonAll + (hasRelic(G, 'venom') ? 2 : 0);
  });
  if (fx.doublePoison && target) { target.poison *= 2; EK.audio.play('poison');
    EK.log(G, target.name + '\'s poison doubles to ' + target.poison + '.', 'good'); }
  if (fx.weak && target) target.weak += fx.weak;
  if (fx.weakAll) c.enemies.forEach(function (e) { if (e.hp > 0) e.weak += fx.weakAll; });
  if (fx.vuln && target) target.vuln += fx.vuln;
  if (fx.str) c.str += fx.str;
  if (fx.thorns) c.thorns += fx.thorns;
  if (fx.energy) c.energy += fx.energy;
  if (fx.heal) { G.hp = Math.min(G.maxhp, G.hp + fx.heal); EK.audio.play('heal');
    EK.fxNumber(G.heroX || 400, 470, '+' + fx.heal + ' HP', 'heal'); }
  if (fx.selfDmg) { G.hp -= fx.selfDmg; G.stats.dmgTaken += fx.selfDmg; }
  if (fx.gold) { G.gold += fx.gold; G.stats.goldEarned += fx.gold; EK.audio.play('gold'); }
  if (fx.shred) {
    var gone = EK.shredGrudge(G, fx.shred);
    EK.audio.play('shred');
    EK.log(G, gone.length ? 'Shredded from the pile: ' + gone.join(', ') + '.'
                          : 'Nothing in the pile to shred.', 'good');
    planBits.push('Shred ' + gone.length);
  }
  if (fx.sacrifice && c.hand.length) {
    var si = Math.floor(G.rng() * c.hand.length);
    EK.log(G, 'Sacrificed ' + EK.cardById(c.hand[si]).name + '.', 'gold');
    c.exhausted.push(c.hand.splice(si, 1)[0]);
  }
  if (fx.turnBlock) c.turnBlock += fx.turnBlock;
  if (fx.venomEdge) c.venomEdge += fx.venomEdge;
  if (fx.draw) EK.drawCards(G, fx.draw);
  if (hasRelic(G, 'inkwell') && c.cardsThisFight % 3 === 0) EK.drawCards(G, 1);
  if (!planBits.length) planBits.push(card.name);
  c.planLog.push(planBits.join(' · '));

  /* THE LAW: a copy flies to the Grudge pile. */
  G.grudge.push(id);
  c.grudgeAdded++;
  EK.fxGhost(card, 700 + handIdx * 60, 800);
  EK.audio.play('grudge');

  if (card.exhaust) c.exhausted.push(id); else c.discard.push(id);
  G.selected = null;
  EK.renderHUD(G);
  EK.checkCombatEnd(G);
  return true;
};

EK.checkCombatEnd = function (G) {
  var c = G.combat; if (!c) return false;
  if (G.hp <= 0) { G.hp = 0; EK.onCombatEnd(false); return true; }
  if (c.enemies.every(function (e) { return e.hp <= 0; })) { EK.onCombatEnd(true); return true; }
  return false;
};

EK.endTurn = function () {
  var G = EK.G, c = G.combat;
  if (!c || c.busy) return;
  c.busy = true; G.selected = null;
  EK.audio.play('turn');
  c.discard = c.discard.concat(c.hand); c.hand = [];
  EK.renderHUD(G);
  var queue = c.enemies.filter(function (e) { return e.hp > 0; });
  var step = 0;
  function next() {
    if (EK.checkCombatEnd(G)) return;
    if (step >= queue.length) { startPlayerTurn(G); return; }
    var e = queue[step++];
    if (e.hp <= 0) { next(); return; }
    e.block = 0; /* last turn's block expires as they act */
    if (e.poison > 0) {
      e.hp -= e.poison; e.flash = 1;
      EK.fxNumber(e.x, 692 - e.h * 0.7, String(e.poison), 'poison');
      EK.log(G, e.name + ' takes ' + e.poison + ' poison.', 'good');
      e.poison = Math.max(0, e.poison - 1);
      EK.renderHUD(G);
      if (e.hp <= 0) { G.stats.kills++; EK.audio.play('die');
        EK.log(G, e.name + ' dissolves in poison.', 'good');
        setTimeout(next, 420); return; }
    }
    enemyAct(G, e);
    EK.renderHUD(G);
    setTimeout(next, 640);
  }
  setTimeout(next, 380);
};

function enemyAct(G, e) {
  var c = G.combat, it = e.intent;
  if (it && it.grudgeCard) {
    var card = EK.cardById(it.grudgeCard), r = EK.returnValue(card);
    EK.log(G, e.name + ' plays YOUR ' + card.name + ' back at you!', 'bad');
    EK.audio.play('grudge');
    if (hasRelic(G, 'grudgeblock')) c.block += 4;
    if (r.dmg > 0) damagePlayer(G, r.dmg, 'own');
    if (r.poison > 0) { c.poison += r.poison;
      EK.fxNumber(G.heroX || 400, 470, '+' + r.poison + ' POISON', 'poison'); }
    if (r.block > 0) e.block += r.block;
    if (r.str > 0) e.str += r.str;
    if (!r.dmg && !r.poison && !r.block && !r.str)
      EK.log(G, 'It fizzles in their hands. Traps return weak.', 'good');
  } else if (it) {
    var m = it.move;
    if (m.kind === 'attack' || m.kind === 'multi') {
      var per = EK.moveDamage(G, e);
      for (var i = 0; i < m.hits; i++) {
        damagePlayer(G, per, 'enemy');
        if (c.thorns > 0 && e.hp > 0) damageEnemy(G, e, c.thorns, { noVuln: true });
      }
      EK.log(G, e.name + ': ' + m.label + ' for ' + per + (m.hits > 1 ? '×' + m.hits : '') + '.', 'bad');
    } else if (m.kind === 'block') { e.block += m.val; EK.audio.play('block');
      EK.log(G, e.name + ' gains ' + m.val + ' Block.'); }
    else if (m.kind === 'buff') { e.str += m.val;
      EK.log(G, e.name + ' gains ' + m.val + ' Strength.', 'bad'); }
    else if (m.kind === 'poison') { c.poison += m.val; EK.audio.play('poison');
      EK.fxNumber(G.heroX || 400, 470, '+' + m.val + ' POISON', 'poison');
      EK.log(G, e.name + ' poisons you (' + m.val + ').', 'bad'); }
    else if (m.kind === 'weak') { c.weak += m.val;
      EK.log(G, e.name + ' weakens you.', 'bad'); }
    else if (m.kind === 'steal') {
      if (c.hand.length) { /* hand is empty during enemy phase; steal from draw pile top */
        var stolen = c.hand.splice(Math.floor(G.rng() * c.hand.length), 1)[0];
        G.grudge.push(stolen);
        EK.log(G, e.name + ' steals ' + EK.cardById(stolen).name + ' into the Grudge pile!', 'bad');
      } else if (c.drawPile.length) {
        var st2 = c.drawPile.pop();
        G.grudge.push(st2);
        EK.log(G, e.name + ' steals ' + EK.cardById(st2).name + ' off your deck into the Grudge pile!', 'bad');
        EK.audio.play('grudge');
      } else damagePlayer(G, 6, 'enemy');
    }
  }
  if (e.weak > 0) e.weak--;
  if (e.vuln > 0) e.vuln--;
  EK.rollIntent(G, e, false);
}

function startPlayerTurn(G) {
  var c = G.combat;
  c.turn++;
  c.block = c.turnBlock;
  c.energy = c.maxEnergy;
  c.planLog = []; c.grudgeAdded = 0;
  if (c.poison > 0) {
    G.hp -= c.poison; G.stats.dmgTaken += c.poison;
    EK.fxNumber(G.heroX || 400, 470, String(c.poison), 'poison');
    EK.log(G, 'Poison ticks for ' + c.poison + '.', 'bad');
    c.poison = Math.max(0, c.poison - 1);
  }
  if (c.weak > 0) c.weak--;
  EK.drawCards(G, 5);
  c.busy = false;
  EK.log(G, 'Turn ' + c.turn + '. They are still holding your cards.');
  EK.renderHUD(G);
  EK.checkCombatEnd(G);
}
