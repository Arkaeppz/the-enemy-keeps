/* hud.js — top bar, law stats, Grudge panel, mini-map, plan strip, hand,
   intent chips, footer breadth strip, and floating combat text. */
'use strict';
window.EK = window.EK || {};

function el(id) { return document.getElementById(id); }
EK.el = el;
function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
EK.esc = esc;

EK.cardEl = function (card, opts) {
  opts = opts || {};
  var d = document.createElement('div');
  d.className = 'card' + (card.trap ? ' trap' : '') +
    (opts.unplayable ? ' unplayable' : '') + (opts.selected ? ' selected' : '');
  d.innerHTML =
    '<div class="cost">' + card.cost + '</div>' +
    '<div class="cname">' + esc(card.name) + '</div>' +
    '<canvas class="art" width="272" height="148"></canvas>' +
    '<div class="ctype">' + card.type.toUpperCase() + ' · <span class="' + card.rarity + '">' +
      card.rarity.toUpperCase() + '</span>' + (card.exhaust ? ' · EXHAUST' : '') + '</div>' +
    '<div class="ctext">' + card.text + '</div>' +
    '<div class="returnline">' + EK.returnLine(card) + '</div>';
  EK.drawCardArt(d.querySelector('.art'), card);
  if (opts.onClick) d.addEventListener('click', opts.onClick);
  return d;
};

EK.renderHUD = function (G) {
  var c = G.combat;
  /* top stats */
  el('statbox').innerHTML =
    '<div class="stat hp">HP <b>' + G.hp + '/' + G.maxhp + '</b></div>' +
    '<div class="stat">GOLD <b>' + G.gold + '</b></div>' +
    '<div class="stat">' + EK.actName(G.act).split(' — ')[0] + ' <b>ROW ' + (G.row + 1) + '/8</b></div>' +
    '<div class="stat grudge">GRUDGE PILE <b>' + G.grudge.length + '</b></div>' +
    (c ? '<div class="stat">TURN <b>' + c.turn + '</b></div>' : '') +
    '<div class="stat"><button id="mutebtn" title="Mute (M)">' +
      (EK.audio.isMuted() ? 'SOUND OFF' : 'SOUND ON') + '</button></div>';
  var mb = el('mutebtn');
  if (mb) mb.addEventListener('click', function () { EK.audio.toggle(); EK.renderHUD(G); });

  /* grudge panel: exactly what they keep, priced */
  var gp = el('grudgepanel');
  var rows = G.grudge.slice(-8).map(function (id) {
    var card = EK.cardById(id), r = EK.returnValue(card);
    return '<div class="grudgerow' + (card.trap ? ' trap' : '') + '"><span>' +
      esc(card.name) + '</span><span class="gd">' + r.label + '</span></div>';
  }).join('');
  if (G.grudge.length > 8)
    rows = '<div class="grudgefoot">+ ' + (G.grudge.length - 8) + ' older grudges…</div>' + rows;
  gp.innerHTML = '<h3>THE GRUDGE PILE — THEY KEEP THESE</h3>' +
    (rows || '<div class="grudgefoot">Empty. Play a card and<br>they will keep a copy.</div>') +
    '<div class="grudgefoot">Next room, foes play these back.<br>Traps return weak. Shred to edit.</div>';

  /* mini map */
  EK.renderMiniMap(G);

  /* log */
  el('logpanel').innerHTML = '<h3>THE LEDGER</h3>' + G.log.slice(-6).map(function (l) {
    return '<div class="' + (l.cls || '') + '">' + esc(l.txt) + '</div>';
  }).join('');

  /* footer breadth strip — true counts, computed from data */
  el('footerstrip').innerHTML =
    '<span><b>' + EK.CARDS.length + '</b> CARDS</span><span><b>' + EK.ENEMIES.length + '</b> FOES</span>' +
    '<span><b>' + EK.RELICS.length + '</b> RELICS</span><span><b>' + EK.EVENTS.length + '</b> EVENTS</span>' +
    '<span><b>3</b> ACTS</span><span>SEEDED RUN · <b>' + esc(G.seedLabel) + '</b></span>';

  EK.renderPlan(G);
  EK.renderHand(G);
  EK.renderChips(G);
};

EK.renderMiniMap = function (G) {
  var mp = el('mappanel');
  if (!G.map) { mp.innerHTML = '<h3>THE ARCHIVE</h3><div class="mapact">' + EK.actName(G.act) + '</div>'; return; }
  var icons = { fight:'×', elite:'!', rest:'+', shop:'G', event:'?', boss:'K' };
  var html = '<h3>THE ARCHIVE</h3>';
  for (var r = 7; r >= 0; r--) {
    html += '<div class="maprow">';
    G.map.rows[r].forEach(function (node) {
      var cls = 'mapnode' + (node.kind === 'boss' ? ' boss' : '') +
        (node.done ? ' done' : '') + (r === G.row && node.id === G.nodeId ? ' here' : '');
      html += '<div class="' + cls + '" title="' + node.kind + '">' + icons[node.kind] + '</div>';
    });
    html += '</div>';
  }
  html += '<div class="mapact">' + EK.actName(G.act).split(' — ')[0] + ' · ROW ' + (G.row+1) + '/8</div>';
  mp.innerHTML = html;
};

/* PLAN strip: prices the current turn live — what you did, what it costs
   you next room, and what ending the turn costs right now. */
EK.renderPlan = function (G) {
  var ps = el('planstrip'), c = G.combat;
  if (!c) {
    ps.innerHTML = '<span><b>THE LAW:</b> every card you play is copied to the Grudge pile — ' +
      'next room they play it back. <b>Traps return weak.</b></span>';
    return;
  }
  var incoming = EK.incomingDamage(G);
  var parts = c.planLog.slice(-3);
  if (G.selected != null && c.hand[G.selected]) {
    var card = EK.cardById(c.hand[G.selected]);
    var tgt = EK.previewTarget(G, card);
    parts = parts.concat(['<b>' + esc(card.name) + '</b>' + (tgt ? ' → ' + esc(tgt) : '')]);
  }
  var grudgeNote = c.grudgeAdded > 0 ? 'Grudge <b>+' + c.grudgeAdded + '</b>' : 'Grudge +0';
  var take = incoming > 0
    ? '<span class="hurt">YOU TAKE ' + incoming + '</span>'
    : '<span class="safe">YOU TAKE 0</span>';
  ps.innerHTML = '<span><b>PLAN:</b> ' +
    (parts.length ? parts.join(' · ') + ' · ' : 'pick a card — every play is kept · ') +
    grudgeNote + ' · ' + take + '</span>';
};

EK.renderHand = function (G) {
  var c = G.combat, hand = el('hand'), piles = el('pilebox'), turn = el('turnbox');
  if (!c) { hand.innerHTML = ''; piles.innerHTML = ''; turn.innerHTML = ''; return; }
  piles.innerHTML =
    '<div class="pile" id="drawpile"><b>' + c.drawPile.length + '</b><span>DRAW</span></div>' +
    '<div class="pile discard" id="discardpile"><b>' + c.discard.length + '</b><span>DISCARD</span></div>';
  el('drawpile').addEventListener('click', function () { EK.showPile(G, 'draw'); });
  el('discardpile').addEventListener('click', function () { EK.showPile(G, 'discard'); });
  hand.innerHTML = '';
  c.hand.forEach(function (id, i) {
    var card = EK.cardById(id);
    hand.appendChild(EK.cardEl(card, {
      unplayable: card.cost > c.energy || c.busy,
      selected: G.selected === i,
      onClick: function () { EK.onCardClick(i); }
    }));
  });
  var incoming = EK.incomingDamage(G);
  turn.innerHTML =
    '<div id="energyorb" title="Energy">' + c.energy + '/' + c.maxEnergy + '</div>' +
    '<button id="endturn">END TURN' +
      (incoming > 0 ? '<small>TAKE ' + incoming + ' DAMAGE</small>' : '<small>TAKE 0 — SAFE</small>') +
    '</button>';
  el('endturn').addEventListener('click', function () { EK.endTurn(); });
};

EK.intentText = function (e) {
  var it = e.intent;
  if (!it) return { small: 'WATCHING', main: '…' };
  if (it.grudgeCard) {
    var card = EK.cardById(it.grudgeCard), r = EK.returnValue(card);
    return { small: 'PLAYS YOUR CARD', main: card.name.toUpperCase() + ' — ' + r.label, calm: r.dmg === 0 };
  }
  var m = it.move;
  switch (m.kind) {
    case 'attack': return { small: m.label.toUpperCase(), main: 'ATTACK ' + EK.moveDamage(EK.G, e) };
    case 'multi': return { small: m.label.toUpperCase(), main: 'ATTACK ' + EK.moveDamage(EK.G, e) + '×' + m.hits };
    case 'block': return { small: m.label.toUpperCase(), main: 'BLOCK ' + m.val, calm: true };
    case 'buff': return { small: m.label.toUpperCase(), main: '+' + m.val + ' STRENGTH', calm: true };
    case 'poison': return { small: m.label.toUpperCase(), main: 'POISON ' + m.val };
    case 'weak': return { small: m.label.toUpperCase(), main: 'WEAK ' + m.val };
    case 'steal': return { small: 'THIEF', main: 'STEALS A CARD' };
    default: return { small: m.label.toUpperCase(), main: m.kind.toUpperCase() };
  }
};

EK.renderChips = function (G) {
  var box = el('chips'), c = G.combat;
  box.innerHTML = '';
  if (!c) return;
  var ground = 692;
  /* hero chip */
  var hero = document.createElement('div');
  hero.className = 'chip';
  hero.style.left = (G.heroX || 400) + 'px';
  hero.style.top = (ground - 308 - 104) + 'px';
  hero.innerHTML =
    '<div class="ename">THE CARD-SLINGER</div>' +
    '<div class="hpbar"><i style="width:' + Math.max(0, G.hp / G.maxhp * 100) + '%"></i>' +
    '<span>' + G.hp + ' / ' + G.maxhp + '</span></div>' +
    '<div class="tags">' + EK.heroTags(G) + '</div>';
  box.appendChild(hero);
  /* enemy chips */
  var targeting = G.selected != null && c.hand[G.selected] &&
    EK.cardById(c.hand[G.selected]).target === 'enemy';
  c.enemies.forEach(function (e, i) {
    if (e.hp <= 0) return;
    var it = EK.intentText(e);
    var chip = document.createElement('div');
    chip.className = 'chip' + (targeting ? ' targetable' : '');
    chip.style.left = (e.x || 900) + 'px';
    chip.style.top = Math.max(102, ground - (e.h || 300) - ((e.h || 300) > 400 ? 148 : 118)) + 'px';
    var tags = [];
    if (e.block > 0) tags.push('BLOCK ' + e.block);
    if (e.poison > 0) tags.push('POISON ' + e.poison);
    if (e.weak > 0) tags.push('WEAK ' + e.weak);
    if (e.vuln > 0) tags.push('VULN ' + e.vuln);
    if (e.str > 0) tags.push('STR +' + e.str);
    chip.innerHTML =
      '<div class="intent' + (it.calm ? ' calm' : '') + '"><small>' + esc(it.small) + '</small>' +
        esc(it.main) + '</div>' +
      '<div class="ename">' + esc(e.name.toUpperCase()) + '</div>' +
      '<div class="hpbar"><i style="width:' + Math.max(0, e.hp / e.maxhp * 100) + '%"></i>' +
      '<span>' + e.hp + ' / ' + e.maxhp + '</span></div>' +
      (tags.length ? '<div class="tags">' + tags.join(' · ') + '</div>' : '');
    if (targeting) chip.addEventListener('click', function () { EK.onEnemyClick(i); });
    box.appendChild(chip);
  });
};

EK.heroTags = function (G) {
  var c = G.combat, tags = [];
  if (!c) return '';
  if (c.block > 0) tags.push('BLOCK ' + c.block);
  if (c.str > 0) tags.push('STR +' + c.str);
  if (c.thorns > 0) tags.push('THORNS ' + c.thorns);
  if (c.poison > 0) tags.push('POISON ' + c.poison);
  if (c.weak > 0) tags.push('WEAK ' + c.weak);
  return tags.join(' · ');
};

/* floating damage numbers + the grudge-copy ghost flight */
EK.fxNumber = function (x, y, txt, cls) {
  var d = document.createElement('div');
  d.className = 'dmgnum ' + (cls || '');
  d.textContent = txt;
  d.style.left = x + 'px'; d.style.top = y + 'px';
  el('fxlayer').appendChild(d);
  setTimeout(function () { d.remove(); }, 1100);
};
EK.fxGhost = function (card, fromX, fromY) {
  var d = document.createElement('div');
  d.className = 'ghostcard';
  d.innerHTML = esc(card.name) + '<br><span style="color:#ff9d8a">KEPT</span>';
  d.style.left = fromX + 'px'; d.style.top = fromY + 'px';
  el('fxlayer').appendChild(d);
  requestAnimationFrame(function () {
    d.style.left = '1402px'; d.style.top = '150px';
    d.style.transform = 'rotate(9deg) scale(0.72)';
    d.style.opacity = '0.92';
  });
  setTimeout(function () { d.remove(); }, 900);
};
EK.log = function (G, txt, cls) {
  G.log.push({ txt: txt, cls: cls || '' });
  if (G.log.length > 40) G.log.shift();
};
