/* map.js — branching room map (8 rows per act) and the 14 events.
   Row 0 is a fight, row 6 a breath (rest/shop), row 7 the act's terror.
   Between: fights, elites, rests, shops and strange little rooms. */
'use strict';
window.EK = window.EK || {};

EK.genMap = function (rng, act) {
  var rows = [], id = 0;
  function node(kind) { return { id: id++, kind: kind, done: false }; }
  function pickKind(row) {
    var r = rng();
    if (row === 0) return 'fight';
    if (row === 6) return r < 0.62 ? 'rest' : 'shop';
    if (r < 0.46) return 'fight';
    if (r < 0.60) return 'elite';
    if (r < 0.74) return 'event';
    if (r < 0.87) return 'rest';
    return 'shop';
  }
  for (var row = 0; row < 8; row++) {
    if (row === 7) { rows.push([node('boss')]); continue; }
    var n = row === 0 ? 2 : row === 6 ? 2 : (rng() < 0.55 ? 3 : 2);
    var kinds = [];
    for (var i = 0; i < n; i++) {
      var k = pickKind(row), guard = 0;
      while (kinds.indexOf(k) >= 0 && guard++ < 6) k = pickKind(row);
      kinds.push(k);
    }
    rows.push(kinds.map(node));
  }
  return { act: act, rows: rows };
};

EK.EVENTS = [
  { id:'shredder', title:'The Shredder Saint',
    text:'A hooded figure feeds pages into a brass shredder, humming. "Grudges are just paper, child. Paper can be unmade — for a price."',
    choices:[ {label:'Pay 40 gold — shred 3 Grudge cards', fx:{gold:-40, shred:3}},
              {label:'Feed it a memory — lose 6 HP, shred 2', fx:{hp:-6, shred:2}},
              {label:'Walk away', fx:{}} ] },
  { id:'foxstall', title:'The Fox\'s Stall',
    text:'A ledger fox in a waistcoat fans three cards face-down. "One is a treasure. One is a trap. One is… also a trap, but prettier."',
    choices:[ {label:'Buy a mystery card (35 gold)', fx:{gold:-35, card:'random'}},
              {label:'Buy the pretty trap (20 gold)', fx:{gold:-20, card:'trap'}},
              {label:'Decline politely', fx:{}} ] },
  { id:'mirrorpool', title:'Mirror Pool',
    text:'Black water reflects you — a half-second late, and smiling when you are not. It offers to trade.',
    choices:[ {label:'Trade 8 Max HP for a relic', fx:{maxhp:-8, relic:true}},
              {label:'Drink deep — heal 14, gain a Grudge copy of Strike', fx:{heal:14, grudgeAdd:'strike'}},
              {label:'Leave your reflection behind', fx:{}} ] },
  { id:'lostledger', title:'The Lost Ledger',
    text:'Someone\'s entire grudge file, dropped in the dust. Names, debts, one very rude drawing of the Keeper.',
    choices:[ {label:'Read it — gain a rare card, they add Heavy Blow to your pile', fx:{card:'rare', grudgeAdd:'heavy'}},
              {label:'Burn it — shred 2, heal 6', fx:{shred:2, heal:6}},
              {label:'Sell it — gain 55 gold', fx:{gold:55}} ] },
  { id:'candlechapel', title:'Candle Chapel',
    text:'A thousand candles, each labelled with a name. Yours is lit. It is, somehow, already half-melted.',
    choices:[ {label:'Pray — heal 18', fx:{heal:18}},
              {label:'Snuff a stranger\'s candle — gain 70 gold, lose 4 HP', fx:{gold:70, hp:-4}},
              {label:'Relight the dark ones — +5 Max HP', fx:{maxhp:5}} ] },
  { id:'inkwell', title:'The Deep Inkwell',
    text:'The ink is warm. Something at the bottom is writing back, in your handwriting, slightly ahead of you.',
    choices:[ {label:'Dip your blade — gain a poison card', fx:{card:'poison'}},
              {label:'Dip your hand — lose 7 HP, gain a rare card', fx:{hp:-7, card:'rare'}},
              {label:'Cap it and go', fx:{}} ] },
  { id:'nameless', title:'The Nameless Door',
    text:'A door with no nameplate, in a wall with no other doors. Behind it: the sound of cards being shuffled, slowly.',
    choices:[ {label:'Open it — gain a relic, they keep a copy of Executioner', fx:{relic:true, grudgeAdd:'executioner'}},
              {label:'Knock twice — gain 45 gold', fx:{gold:45}},
              {label:'Keep walking', fx:{}} ] },
  { id:'oldduelist', title:'The Old Duelist',
    text:'"Every card you play, they keep. I learned that the hard way." She taps a scar shaped exactly like a card corner. "Traps, child. Play traps."',
    choices:[ {label:'Train with her — gain 2 trap cards', fx:{card:'trap', card2:'trap'}},
              {label:'Ask about the Keeper — heal 10, shred 1', fx:{heal:10, shred:1}},
              {label:'Bow and leave', fx:{}} ] },
  { id:'vaultghost', title:'Vault Ghost',
    text:'A translucent clerk stamps forms that no longer exist. "Your account," it sighs, "is overdrawn in several centuries."',
    choices:[ {label:'Settle up — pay 60 gold, gain a relic', fx:{gold:-60, relic:true}},
              {label:'Forge a receipt — gain 50 gold, they add Cleave to your pile', fx:{gold:50, grudgeAdd:'cleave'}},
              {label:'Apologise and back away', fx:{}} ] },
  { id:'garden', title:'The Paper Garden',
    text:'Origami flowers, each folded from a surrendered grudge. They rustle with other people\'s apologies.',
    choices:[ {label:'Rest among them — heal 22', fx:{heal:22}},
              {label:'Pick a flower — gain a card, shred 1', fx:{card:'random', shred:1}},
              {label:'Leave the garden in peace', fx:{}} ] },
  { id:'clockroom', title:'The Clock Room',
    text:'Every clock shows a different time, and every one of them is the moment you played your strongest card.',
    choices:[ {label:'Wind them all — +6 Max HP, they add Final Chapter to your pile', fx:{maxhp:6, grudgeAdd:'finisher'}},
              {label:'Smash one — gain 40 gold, lose 5 HP', fx:{gold:40, hp:-5}},
              {label:'Leave before the hour strikes', fx:{}} ] },
  { id:'beggar', title:'The Card Beggar',
    text:'"Spare a card?" The beggar\'s hat already contains three of yours. You do not remember giving them.',
    choices:[ {label:'Give 25 gold — shred 2 Grudge cards', fx:{gold:-25, shred:2}},
              {label:'Give blood instead — lose 5 HP, gain a relic', fx:{hp:-5, relic:true}},
              {label:'Keep your cards close', fx:{}} ] },
  { id:'observatory', title:'A Crack in the Ceiling',
    text:'Starlight falls through in a single clean shaft, illuminating one page on the floor. The page is blank. It is waiting.',
    choices:[ {label:'Write your name — gain a rare card', fx:{card:'rare'}},
              {label:'Write nothing — heal 12, shred 1', fx:{heal:12, shred:1}},
              {label:'Step out of the light', fx:{}} ] },
  { id:'keepernote', title:'A Note From the Keeper',
    text:'Pinned to a shelf with a brass tack, in immaculate script: "I HAVE READ YOUR FILE. IT IS… ENTERTAINING. DO CONTINUE."',
    choices:[ {label:'Write back rudely — gain 30 gold, they add Strike to your pile', fx:{gold:30, grudgeAdd:'strike'}},
              {label:'Burn the note — shred 2', fx:{shred:2}},
              { label:'File it under "motivation" — +4 Max HP', fx:{maxhp:4}} ] },
];
