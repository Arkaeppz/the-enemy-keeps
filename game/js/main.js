/* main.js — boot, run flow, screens (title/map/draft/shop/rest/event/end),
   input, seeded RNG, and deterministic screenshot stagings (?shot=...). */
'use strict';
window.EK = window.EK || {};

function hashSeed(str) {
  var h = 2166136261;
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function params() {
  var p = {};
  location.search.replace(/^\?/, '').split('&').forEach(function (kv) {
    if (!kv) return; var i = kv.indexOf('=');
    p[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1));
  });
  return p;
}
var P = params();
var SHOT = P.shot || null;

function newRun(seedLabel) {
  var G = {
    seedLabel: seedLabel, rng: EK.mulberry(hashSeed(seedLabel)),
    hp: 72, maxhp: 72, gold: 99, act: 1, row: 0, nodeId: -1,
    deck: EK.startingDeck(), relics: [], grudge: [],
    map: null, combat: null, selected: null, targetIdx: null,
    log: [], heroFlash: 0, heroX: 400, seenEvents: [],
    stats: { cardsPlayed: 0, trapsPlayed: 0, shredded: 0, dmgDealt: 0, dmgTaken: 0,
             dmgFromOwn: 0, kills: 0, goldEarned: 0, rooms: 0 }
  };
  G.map = EK.genMap(G.rng, 1);
  EK.G = G;
  return G;
}

function overlay(html) {
  var o = EK.el('overlay');
  if (!html) { o.className = ''; o.innerHTML = ''; return; }
  o.innerHTML = '<div class="sheet">' + html + '</div>';
  o.className = 'show';
}
EK.overlay = overlay;

function countsLine() {
  return EK.CARDS.length + ' cards · ' + EK.ENEMIES.length + ' foes · ' +
         EK.RELICS.length + ' relics · ' + EK.EVENTS.length + ' events · 3 acts';
}

function showTitle(G) {
  G.combat = null; EK.renderHUD(G);
  overlay(
    '<h1>EVERY CARD YOU PLAY,<br><span>THE ENEMY KEEPS</span></h1>' +
    '<p class="lawline">PLAY IT NOW = FACE IT NEXT ROOM</p>' +
    '<p>Every card you play is copied into the enemy <b>Grudge pile</b>. Next room, ' +
    'they play your own cards back at you — at full strength. ' +
    'Executioner hits for 14 now, and 14 comes back.</p>' +
    '<p><b>Trap cards</b> are the exception: strong in your hand, they return weak ' +
    '(a 19-damage Pitfall comes back as 5). <b>Shred</b> cards to edit the pile. ' +
    'Climb 3 acts and face the <b>Keeper of Grudges</b>, who wears your stolen cards as a crown.</p>' +
    '<p>' + countsLine() + ' · seeded runs · keyboard + mouse</p>' +
    '<button class="bigbtn" id="startbtn">ENTER THE ARCHIVE</button>' +
    '<div class="seedline">SEED ' + EK.esc(G.seedLabel) + ' · keys <kbd>1</kbd>–<kbd>9</kbd> cards · ' +
    '<kbd>Space</kbd> end turn · <kbd>M</kbd> mute</div>');
  EK.el('startbtn').addEventListener('click', function () {
    EK.audio.unlock(); EK.audio.play('grudge'); showMap(G);
  });
}

var NODE_LABEL = { fight:'Fight', elite:'Elite — relic reward', rest:'Rest',
                   shop:'Shop', event:'A strange room', boss:'BOSS' };
var NODE_ICON = { fight:'×', elite:'!', rest:'+', shop:'G', event:'?', boss:'K' };

function showMap(G) {
  G.combat = null; EK.renderHUD(G);
  var html = '<h2>' + EK.actName(G.act) + '</h2>' +
    '<p>Choose your next room. The Grudge pile holds <b>' + G.grudge.length +
    '</b> of your cards — whatever you played last room is waiting in the next.</p>' +
    '<div class="bigmap">';
  for (var r = 7; r >= 0; r--) {
    html += '<div class="maprow">';
    G.map.rows[r].forEach(function (node) {
      var avail = r === G.row && !node.done;
      html += '<div class="mapnode' + (node.kind === 'boss' ? ' boss' : '') +
        (node.done ? ' done' : '') + (avail ? ' avail' : '') + '" data-node="' + node.id +
        '" title="' + NODE_LABEL[node.kind] + '">' + NODE_ICON[node.kind] + '</div>';
    });
    html += '</div>';
  }
  html += '</div><div class="legend">× fight · ! elite (relic) · + rest · G shop · ? event · K boss' +
    ' &nbsp;·&nbsp; HP ' + G.hp + '/' + G.maxhp + ' · Gold ' + G.gold +
    ' · Deck ' + G.deck.length + ' cards</div>' +
    (G.relics.length ? '<div class="relicrow">' + G.relics.map(function (id) {
      var r = EK.relicById(id);
      return '<div class="relic">' + EK.esc(r.name) + '<small>' + EK.esc(r.desc) + '</small></div>';
    }).join('') + '</div>' : '');
  overlay(html);
  Array.prototype.forEach.call(document.querySelectorAll('.mapnode.avail'), function (n) {
    n.addEventListener('click', function () {
      var id = +n.getAttribute('data-node');
      var node = G.map.rows[G.row].filter(function (x) { return x.id === id; })[0];
      EK.audio.unlock(); EK.audio.play('click');
      enterNode(G, node);
    });
  });
}

function enterNode(G, node) {
  G.nodeId = node.id; node.done = true; G.stats.rooms++;
  overlay(null);
  if (node.kind === 'fight' || node.kind === 'elite' || node.kind === 'boss') {
    EK.startCombat(G, EK.encounterFor(G.rng, G.act, G.row, node.kind), node.kind);
    EK.renderHUD(G);
  } else if (node.kind === 'rest') showRest(G);
  else if (node.kind === 'shop') showShop(G);
  else showEvent(G);
  EK.renderHUD(G);
}

function advance(G) {
  G.combat = null; G.selected = null;
  G.row++;
  if (G.row > 7) {
    G.act++; G.row = 0; G.nodeId = -1;
    if (G.act > 3) { showEnd(G, true); return; }
    G.map = EK.genMap(G.rng, G.act);
    EK.log(G, EK.actName(G.act) + '. The pile follows you up.', 'gold');
    G.hp = Math.min(G.maxhp, G.hp + 12);
  }
  showMap(G);
}

EK.onCombatEnd = function (win) {
  var G = EK.G, kind = G.combat ? G.combat.kind : 'fight';
  if (!win) { EK.audio.play('lose'); showEnd(G, false); return; }
  EK.audio.play('win');
  var gold = Math.round((18 + G.rng() * 22 + (kind === 'elite' ? 30 : kind === 'boss' ? 80 : 0)) *
             (EK.hasRelic(G, 'gold') ? 1.3 : 1));
  G.gold += gold; G.stats.goldEarned += gold;
  if (EK.hasRelic(G, 'heal')) G.hp = Math.min(G.maxhp, G.hp + 4);
  EK.log(G, 'Room cleared. +' + gold + ' gold. The pile keeps ' + G.grudge.length + ' cards.', 'gold');
  setTimeout(function () { showDraft(G, kind, gold); }, 650);
};

function draftChoices(G, n, filter) {
  var pool = EK.draftPool().filter(filter || function () { return true; });
  var weighted = [];
  pool.forEach(function (c) {
    var w = c.rarity === 'rare' ? 1 : c.rarity === 'uncommon' ? 3 : 5;
    for (var i = 0; i < w; i++) weighted.push(c.id);
  });
  var out = [];
  while (out.length < n && weighted.length) {
    var id = weighted[Math.floor(G.rng() * weighted.length)];
    if (out.indexOf(id) < 0) out.push(id);
  }
  return out;
}

function showDraft(G, kind, gold) {
  var choices = draftChoices(G, 3);
  overlay('<h2>' + (kind === 'boss' ? 'THE ACT FALLS' : 'ROOM CLEARED') + ' — +' + gold + ' GOLD</h2>' +
    '<p>Choose a card for your deck. Remember the law: whatever you take, ' +
    'you will one day face. Traps return weak.</p><div class="choices" id="draftchoices"></div>' +
    '<button class="ghostbtn" id="skipdraft">Skip — keep the pile lean</button>');
  var box = EK.el('draftchoices');
  choices.forEach(function (id) {
    box.appendChild(EK.cardEl(EK.cardById(id), { onClick: function () {
      G.deck.push(id); EK.audio.play('card');
      EK.log(G, 'Drafted ' + EK.cardById(id).name + '.', 'good');
      afterDraft(G, kind);
    } }));
  });
  EK.el('skipdraft').addEventListener('click', function () { afterDraft(G, kind); });
  EK.renderHUD(G);
}

function afterDraft(G, kind) {
  if (kind === 'elite' || kind === 'boss') { showRelicDraft(G); return; }
  overlay(null); advance(G);
}

function showRelicDraft(G) {
  var pool = EK.RELICS.filter(function (r) { return G.relics.indexOf(r.id) < 0; });
  if (!pool.length) { overlay(null); advance(G); return; }
  var picks = EK.shuffle(G.rng, pool).slice(0, 3);
  overlay('<h2>CHOOSE A RELIC</h2><p>Relics are never copied to the Grudge pile. ' +
    'They are the one thing the Keeper cannot keep.</p><div class="choices" id="relicchoices"></div>');
  var box = EK.el('relicchoices');
  picks.forEach(function (r) {
    var d = document.createElement('div');
    d.className = 'relic'; d.style.cursor = 'pointer'; d.style.fontSize = '19px';
    d.innerHTML = EK.esc(r.name) + '<small>' + EK.esc(r.desc) + '</small>';
    d.addEventListener('click', function () {
      gainRelic(G, r.id); overlay(null); advance(G);
    });
    box.appendChild(d);
  });
  EK.renderHUD(G);
}

function gainRelic(G, id) {
  G.relics.push(id);
  var r = EK.relicById(id);
  if (r.hook === 'maxhp') { G.maxhp += 8; G.hp += 8; }
  EK.log(G, 'Relic gained: ' + r.name + '.', 'gold');
  EK.audio.play('gold');
}

function showRest(G) {
  var healAmt = Math.round(G.maxhp * 0.32);
  overlay('<h2>A QUIET ALCOVE</h2><p>Between the shelves, a cot, a candle, and — ' +
    'for once — nobody holding your cards. The pile waits outside the door.</p>' +
    '<div class="choices">' +
    '<button class="bigbtn" id="restheal">REST — heal ' + healAmt + '</button>' +
    '<button class="bigbtn" id="restshred">SHRED — remove 3 Grudge cards</button>' +
    '<button class="bigbtn" id="restmax">STUDY — +6 Max HP</button></div>' +
    '<p>HP ' + G.hp + '/' + G.maxhp + ' · Grudge pile: ' + G.grudge.length + ' cards</p>');
  EK.el('restheal').addEventListener('click', function () {
    G.hp = Math.min(G.maxhp, G.hp + healAmt); EK.audio.play('heal'); overlay(null); advance(G); });
  EK.el('restshred').addEventListener('click', function () {
    var gone = EK.shredGrudge(G, 3); EK.audio.play('shred');
    EK.log(G, 'Rested and shredded: ' + (gone.join(', ') || 'nothing') + '.', 'good');
    overlay(null); advance(G); });
  EK.el('restmax').addEventListener('click', function () {
    G.maxhp += 6; G.hp += 6; EK.audio.play('gold'); overlay(null); advance(G); });
}

function priceOf(G, card) {
  var base = card.rarity === 'rare' ? 115 : card.rarity === 'uncommon' ? 78 : 52;
  return Math.round(base * (EK.hasRelic(G, 'shop') ? 0.75 : 1));
}

function showShop(G) {
  if (!G.shopStock) {
    G.shopStock = {
      cards: draftChoices(G, 4),
      relic: EK.shuffle(G.rng, EK.RELICS.filter(function (r) {
        return G.relics.indexOf(r.id) < 0; }))[0]
    };
  }
  var s = G.shopStock;
  overlay('<h2>THE FOX\'S LEDGER SHOP</h2><p>"Everything must go. Especially your grudges." ' +
    'Gold: <b>' + G.gold + '</b></p><div class="choices" id="shopcards"></div>' +
    '<div id="shopservices"></div><button class="bigbtn" id="leaveshop">LEAVE</button>');
  var box = EK.el('shopcards');
  s.cards.forEach(function (id, i) {
    if (!id) return;
    var card = EK.cardById(id), price = priceOf(G, card);
    var wrap = document.createElement('div');
    wrap.appendChild(EK.cardEl(card, { onClick: function () {
      if (G.gold < price) { EK.log(G, 'Not enough gold.', 'bad'); return; }
      G.gold -= price; G.deck.push(id); s.cards[i] = null;
      EK.audio.play('gold'); showShop(G); EK.renderHUD(G);
    } }));
    var p = document.createElement('div');
    p.className = 'price'; p.textContent = price + ' gold';
    wrap.appendChild(p); box.appendChild(wrap);
  });
  var svc = EK.el('shopservices');
  var relicPrice = Math.round(155 * (EK.hasRelic(G, 'shop') ? 0.75 : 1));
  svc.innerHTML =
    (s.relic ? '<button class="ghostbtn" id="buyrelic">Relic: ' + EK.esc(s.relic.name) +
      ' — ' + EK.esc(s.relic.desc) + ' (' + relicPrice + 'g)</button>' : '') +
    '<button class="ghostbtn" id="buyheal">Heal 20 HP (45g)</button>' +
    '<button class="ghostbtn" id="buyshred">Shred 2 Grudge cards (35g)</button>';
  if (s.relic) EK.el('buyrelic').addEventListener('click', function () {
    if (G.gold < relicPrice) return;
    G.gold -= relicPrice; gainRelic(G, s.relic.id); s.relic = null;
    showShop(G); EK.renderHUD(G);
  });
  EK.el('buyheal').addEventListener('click', function () {
    if (G.gold < 45) return; G.gold -= 45;
    G.hp = Math.min(G.maxhp, G.hp + 20); EK.audio.play('heal');
    showShop(G); EK.renderHUD(G);
  });
  EK.el('buyshred').addEventListener('click', function () {
    if (G.gold < 35 || !G.grudge.length) return; G.gold -= 35;
    EK.shredGrudge(G, 2); EK.audio.play('shred');
    showShop(G); EK.renderHUD(G);
  });
  EK.el('leaveshop').addEventListener('click', function () {
    G.shopStock = null; overlay(null); advance(G);
  });
  EK.renderHUD(G);
}

function applyEventFx(G, fx) {
  var notes = [];
  if (fx.gold) { G.gold += fx.gold; if (fx.gold > 0) G.stats.goldEarned += fx.gold;
    notes.push((fx.gold > 0 ? '+' : '') + fx.gold + ' gold'); }
  if (fx.hp) { G.hp += fx.hp; notes.push(fx.hp + ' HP'); }
  if (fx.heal) { G.hp = Math.min(G.maxhp, G.hp + fx.heal); notes.push('healed ' + fx.heal); }
  if (fx.maxhp) { G.maxhp += fx.maxhp; if (fx.maxhp > 0) G.hp += fx.maxhp;
    notes.push((fx.maxhp > 0 ? '+' : '') + fx.maxhp + ' Max HP'); }
  if (fx.shred) { var gone = EK.shredGrudge(G, fx.shred);
    notes.push(gone.length ? 'shredded ' + gone.join(', ') : 'nothing to shred'); }
  if (fx.grudgeAdd) { G.grudge.push(fx.grudgeAdd);
    notes.push('they now keep a copy of ' + EK.cardById(fx.grudgeAdd).name); }
  ['card', 'card2'].forEach(function (k) {
    if (!fx[k]) return;
    var filter = fx[k] === 'trap' ? function (c) { return c.trap; }
      : fx[k] === 'rare' ? function (c) { return c.rarity === 'rare'; }
      : fx[k] === 'poison' ? function (c) { return c.fam === 'poison'; }
      : null;
    var id = draftChoices(G, 1, filter)[0];
    if (id) { G.deck.push(id); notes.push('gained ' + EK.cardById(id).name); }
  });
  if (fx.relic) {
    var pool = EK.RELICS.filter(function (r) { return G.relics.indexOf(r.id) < 0; });
    if (pool.length) { var r = pool[Math.floor(G.rng() * pool.length)];
      gainRelic(G, r.id); notes.push('gained relic ' + r.name); }
    else { G.gold += 60; notes.push('+60 gold (no relics left)'); }
  }
  return notes;
}

function showEvent(G) {
  var pool = EK.EVENTS.filter(function (e) { return G.seenEvents.indexOf(e.id) < 0; });
  if (!pool.length) pool = EK.EVENTS;
  var ev = pool[Math.floor(G.rng() * pool.length)];
  G.seenEvents.push(ev.id);
  var html = '<h2>' + EK.esc(ev.title.toUpperCase()) + '</h2><p>' + EK.esc(ev.text) + '</p>' +
    '<div class="choices" style="flex-direction:column;align-items:center;gap:4px">';
  ev.choices.forEach(function (ch, i) {
    var afford = !(ch.fx.gold && ch.fx.gold < 0 && G.gold < -ch.fx.gold);
    html += '<button class="bigbtn" data-choice="' + i + '"' +
      (afford ? '' : ' disabled style="opacity:.45"') + '>' + EK.esc(ch.label) + '</button>';
  });
  html += '</div><p>HP ' + G.hp + '/' + G.maxhp + ' · Gold ' + G.gold +
    ' · Grudge pile: ' + G.grudge.length + '</p>';
  overlay(html);
  Array.prototype.forEach.call(document.querySelectorAll('[data-choice]'), function (b) {
    b.addEventListener('click', function () {
      var ch = ev.choices[+b.getAttribute('data-choice')];
      var notes = applyEventFx(G, ch.fx);
      EK.audio.play('gold');
      if (G.hp <= 0) { G.hp = 0; showEnd(G, false); return; }
      overlay('<h2>' + EK.esc(ev.title.toUpperCase()) + '</h2><p>' +
        (notes.length ? EK.esc(notes.join(' · ')) + '.' : 'Nothing changes. The archive watches.') +
        '</p><button class="bigbtn" id="evcontinue">CONTINUE</button>');
      EK.el('evcontinue').addEventListener('click', function () { overlay(null); advance(G); });
      EK.renderHUD(G);
    });
  });
}

function showEnd(G, win) {
  G.combat = null;
  var s = G.stats;
  overlay('<h1>' + (win ? 'THE LEDGER <span>CLOSES</span>' : 'FILED <span>AWAY</span>') + '</h1>' +
    '<p>' + (win
      ? 'The Keeper of Grudges bows, removes the crown of your stolen cards one by one, ' +
        'and hands them back. "A fine file," it says. "Do come again."'
      : 'Your cards outlive you. Somewhere in the archive, a shelf is being labelled with your name.') + '</p>' +
    '<div class="statgrid">' +
    '<div class="cell"><b>' + s.rooms + '</b><span>ROOMS</span></div>' +
    '<div class="cell"><b>' + s.cardsPlayed + '</b><span>CARDS PLAYED</span></div>' +
    '<div class="cell"><b>' + s.trapsPlayed + '</b><span>TRAPS SET</span></div>' +
    '<div class="cell"><b>' + s.shredded + '</b><span>GRUDGES SHREDDED</span></div>' +
    '<div class="cell"><b>' + s.dmgDealt + '</b><span>DAMAGE DEALT</span></div>' +
    '<div class="cell"><b>' + s.dmgTaken + '</b><span>DAMAGE TAKEN</span></div>' +
    '<div class="cell"><b>' + s.dmgFromOwn + '</b><span>FROM YOUR OWN CARDS</span></div>' +
    '<div class="cell"><b>' + s.kills + '</b><span>FOES FILED</span></div>' +
    '<div class="cell"><b>' + G.grudge.length + '</b><span>STILL KEPT</span></div>' +
    '</div>' +
    (G.relics.length ? '<div class="relicrow">' + G.relics.map(function (id) {
      var r = EK.relicById(id);
      return '<div class="relic">' + EK.esc(r.name) + '<small>' + EK.esc(r.desc) + '</small></div>';
    }).join('') + '</div>' : '') +
    '<button class="bigbtn" id="againbtn">NEW RUN</button>' +
    '<div class="seedline">SEED ' + EK.esc(G.seedLabel) + ' · ' + countsLine() + '</div>');
  EK.el('againbtn').addEventListener('click', function () {
    var seed = 'run-' + Math.floor(Math.random() * 1e9).toString(36);
    showTitle(newRun(seed));
  });
  EK.renderHUD(G);
}

EK.showPile = function (G, kind) {
  var c = G.combat; if (!c) return;
  var ids = kind === 'draw' ? c.drawPile : c.discard;
  var counts = {};
  ids.forEach(function (id) { counts[id] = (counts[id] || 0) + 1; });
  var rows = Object.keys(counts).sort().map(function (id) {
    var card = EK.cardById(id);
    return '<div class="grudgerow' + (card.trap ? ' trap' : '') +
      '" style="max-width:420px;margin:4px auto"><span>' + EK.esc(card.name) +
      ' ×' + counts[id] + '</span><span class="gd">' + EK.returnValue(card).label + '</span></div>';
  }).join('');
  overlay('<h2>' + (kind === 'draw' ? 'DRAW PILE' : 'DISCARD PILE') + ' — ' + ids.length + ' CARDS</h2>' +
    (rows || '<p>Empty.</p>') + '<button class="bigbtn" id="closepile">CLOSE</button>');
  EK.el('closepile').addEventListener('click', function () { overlay(null); });
};

/* ---------------- input ---------------- */
EK.onCardClick = function (i) {
  var G = EK.G, c = G.combat;
  if (!c || c.busy) return;
  EK.audio.unlock();
  var card = EK.cardById(c.hand[i]);
  if (card.cost > c.energy) { EK.log(G, 'Not enough energy for ' + card.name + '.', 'bad'); EK.renderHUD(G); return; }
  if (card.target === 'enemy') {
    G.selected = G.selected === i ? null : i;
    G.targetIdx = null;
    EK.audio.play('click');
    EK.renderHUD(G);
  } else {
    EK.playCard(G, i, null);
  }
};
EK.onEnemyClick = function (enemyIdx) {
  var G = EK.G;
  if (G.selected == null) return;
  EK.playCard(G, G.selected, enemyIdx);
};
document.addEventListener('keydown', function (ev) {
  var G = EK.G; if (!G) return;
  if (ev.key === 'm' || ev.key === 'M') { EK.audio.toggle(); EK.renderHUD(G); return; }
  if (!G.combat) return;
  if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); EK.endTurn(); }
  else if (ev.key === 'Escape') { G.selected = null; EK.renderHUD(G); }
  else if (/^[1-9]$/.test(ev.key)) {
    var i = +ev.key - 1;
    if (i < G.combat.hand.length) EK.onCardClick(i);
  }
});

/* ---------------- screenshot stagings ---------------- */
function stageCover(G) {
  G.act = 1; G.row = 2; G.hp = 54; G.maxhp = 72; G.gold = 137;
  G.map = EK.genMap(G.rng, 1);
  G.map.rows[0][0].done = true; G.map.rows[1][1].done = true;
  G.nodeId = G.map.rows[2][0].id; G.map.rows[2][0].done = true;
  G.deck = EK.startingDeck().concat(['executioner','shieldslam','insight','ironwall','pitfall']);
  G.relics = ['lantern','trapspring'];
  EK.startCombat(G, ['owl','fox'], 'fight');
  var c = G.combat;
  c.enemies[0].hp = 38;               /* Executioner already landed: 52-14 */
  c.enemies[0].intent = { grudgeCard: 'executioner' };
  c.enemies[1].intent = { move: { kind:'steal', val:1, label:'Steals a Card', hits:1 } };
  c.hand = ['shieldslam','snare','shred','defend','insight'];
  c.drawPile = ['strike','defend','strike','glassdagger','strike','defend'];
  c.discard = ['executioner','strike'];
  c.energy = 1; c.block = 7; c.turn = 3;
  c.planLog = ['Executioner → Owl 14'];
  c.grudgeAdded = 1;
  G.grudge = ['heavy','cleave','snare','strike','ironwall','executioner'];
  G.selected = 0; G.targetIdx = 1;    /* Shield Slam priced at the Fox: 7+4=11 */
  G.log = [];
  EK.log(G, 'Archivist Owl + Ledger Fox — the room remembers you.', 'gold');
  EK.log(G, 'They hold your Executioner. It comes back at 14.', 'bad');
  EK.log(G, 'Shield Slam: your 7 Block becomes 11 damage.', 'good');
  EK.renderHUD(G);
}
function stageBoss(G) {
  G.act = 3; G.row = 7; G.hp = 61; G.maxhp = 84; G.gold = 212;
  G.map = EK.genMap(G.rng, 3);
  for (var r = 0; r < 7; r++) G.map.rows[r][0].done = true;
  G.nodeId = G.map.rows[7][0].id; G.map.rows[7][0].done = true;
  G.deck = EK.startingDeck().concat(['executioner','pitfall','aegis','catalyst','burnledger','tripwire']);
  G.relics = ['lantern','grudgeheart','venomvial','papershield'];
  EK.startCombat(G, ['keeper'], 'boss');
  var c = G.combat;
  c.enemies[0].hp = 132;
  c.enemies[0].intent = { grudgeCard: 'finisher' };
  c.hand = ['pitfall','shred','aegis','executioner','catalyst'];
  c.drawPile = ['strike','snare','defend','insight','strike'];
  c.discard = ['finisher','heavy','defend'];
  c.energy = 3; c.block = 10; c.turn = 4; c.str = 0;
  c.planLog = ['Tripwire → Keeper 16'];
  c.grudgeAdded = 1;
  G.grudge = ['executioner','heavy','cleave','snare','ironwall','finisher','strike'];
  G.selected = 0; G.targetIdx = 0;
  G.log = [];
  EK.log(G, 'The Keeper of Grudges wears your cards as a crown.', 'bad');
  EK.log(G, 'It will play YOUR Final Chapter back: 26 damage.', 'bad');
  EK.log(G, 'Pitfall is a trap: 19 now, only 5 back.', 'good');
  EK.renderHUD(G);
}
function stageMap(G) {
  G.act = 2; G.row = 3; G.hp = 48; G.maxhp = 72; G.gold = 164;
  G.map = EK.genMap(G.rng, 2);
  for (var r = 0; r < 3; r++) G.map.rows[r][0].done = true;
  G.grudge = ['executioner','snare','heavy','strike'];
  G.relics = ['lantern','foxcoin'];
  EK.log(G, 'Act II. The vault knows your handwriting.', 'gold');
  showMap(G);
}
function stageDraft(G) {
  stageCover(G);
  var c = G.combat;
  c.enemies.forEach(function (e) { e.hp = 0; });
  G.grudge = ['executioner','snare','heavy','strike','shieldslam'];
  overlay('<h2>ROOM CLEARED — +34 GOLD</h2>' +
    '<p>Choose a card for your deck. Remember the law: whatever you take, ' +
    'you will one day face. Traps return weak.</p><div class="choices" id="draftchoices"></div>' +
    '<button class="ghostbtn">Skip — keep the pile lean</button>');
  var box = EK.el('draftchoices');
  ['pitfall','burnledger','decoy'].forEach(function (id) {
    box.appendChild(EK.cardEl(EK.cardById(id), {}));
  });
  EK.renderHUD(G);
}

/* ---------------- boot + render loop ---------------- */
function fit() {
  var s = Math.min(window.innerWidth / 1600, window.innerHeight / 1000);
  EK.el('stage').style.transform = 'scale(' + s + ')';
}
window.addEventListener('resize', fit);

(function boot() {
  var seed = P.seed || (SHOT ? 'shot-20261213' : 'run-' + Math.floor(Math.random() * 1e9).toString(36));
  var G = newRun(seed);
  fit();
  if (SHOT === 'cover') stageCover(G);
  else if (SHOT === 'boss') stageBoss(G);
  else if (SHOT === 'map') stageMap(G);
  else if (SHOT === 'draft') stageDraft(G);
  else showTitle(G);

  var cv = EK.el('scene'), ctx = cv.getContext('2d');
  var t0 = performance.now(), chipsFixed = false;
  function frame(now) {
    var t = SHOT ? 2.4 : (now - t0) / 1000;
    EK.drawScene(ctx, G.act, t);
    EK.drawCharacters(ctx, G, t);
    EK.drawVignette(ctx);
    if (!SHOT) {
      if (G.heroFlash > 0) G.heroFlash = Math.max(0, G.heroFlash - 0.06);
      if (G.combat) G.combat.enemies.forEach(function (e) {
        if (e.flash > 0) e.flash = Math.max(0, e.flash - 0.06);
        if (e.shake > 0) e.shake = Math.max(0, e.shake - 0.08);
      });
    }
    if (!chipsFixed) { chipsFixed = true; EK.renderChips(G); }
    if (!SHOT) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (SHOT) { /* draw synchronously too, so a screenshot never catches a blank */
    EK.drawScene(ctx, G.act, 2.4);
    EK.drawCharacters(ctx, G, 2.4);
    EK.drawVignette(ctx);
    EK.renderChips(G);
  }
})();
