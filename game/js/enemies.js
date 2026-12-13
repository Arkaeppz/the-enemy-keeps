/* enemies.js — 18 foe types across 3 acts, each with a distinct intent kit.
   Intents are honest: what the chip says is what happens. Some foes steal
   a card straight out of your hand and file it into the Grudge pile. */
'use strict';
window.EK = window.EK || {};

function E(id, name, act, hp, art, pal, moves, elite) {
  return { id, name, act, hp, art, pal, moves, elite: !!elite };
}
function M(kind, val, label, hits) { return { kind, val, label, hits: hits || 1 }; }

EK.ENEMIES = [
  /* ---- Act I: The Drowned Archive ---- */
  E('owl','Archivist Owl',1,52,'owl',{body:'#6b4a2a',dark:'#3d2812',light:'#c9a86a',accent:'#ffb042'},
    [M('attack',9,'Talon Ledger'),M('block',10,'Files Itself Away'),M('attack',12,'Stamp of Denial'),M('buff',2,'Sharpens Quills')]),
  E('fox','Ledger Fox',1,44,'fox',{body:'#a8541e',dark:'#5e2c0c',light:'#e8b07a',accent:'#ffd98a'},
    [M('attack',8,'Coin Bite'),M('steal',1,'Steals a Card'),M('multi',4,'Flurry of Receipts',3),M('block',8,'Hides Behind Debt')]),
  E('wraith','Candle Wraith',1,40,'wraith',{body:'#8fb8c9',dark:'#3a5a6b',light:'#e8f4f8',accent:'#ffb042'},
    [M('poison',3,'Waxen Breath'),M('attack',10,'Cold Flame'),M('weak',1,'Dims Your Lantern'),M('attack',13,'Funeral Glow')]),
  E('imp','Ink Imp',1,34,'imp',{body:'#2a2a4a',dark:'#12122a',light:'#6a6ab0',accent:'#e06a4e'},
    [M('multi',3,'Ink Splatter',3),M('attack',7,'Nib Stab'),M('buff',2,'Drinks the Inkwell')]),
  E('moth','Dust Moth',1,36,'moth',{body:'#8a7a5a',dark:'#4a3f2a',light:'#d8c9a0',accent:'#c9e6a8'},
    [M('weak',2,'Dust Cloud'),M('attack',8,'Wing Buffet'),M('poison',2,'Spore Shed')]),
  E('scribe','Marginal Scribe',1,46,'scribe',{body:'#5a6b4a',dark:'#2e3a24',light:'#b8c9a0',accent:'#ffd98a'},
    [M('attack',9,'Footnote Slash'),M('block',9,'Margin Wall'),M('steal',1,'Copies Your Hand'),M('attack',11,'Red Ink Verdict')]),

  /* ---- Act II: The Vault of Debts ---- */
  E('golem','Ink Golem',2,78,'golem',{body:'#23233a',dark:'#0e0e1e',light:'#55557f',accent:'#7fe6c4'},
    [M('attack',14,'Ledger Slam'),M('block',14,'Hardens'),M('attack',18,'Debt Comes Due'),M('buff',2,'Absorbs Ink')]),
  E('knight','Vault Knight',2,70,'knight',{body:'#4a5568',dark:'#232a36',light:'#a8b8cc',accent:'#ffb042'},
    [M('attack',12,'Vault Blade'),M('block',12,'Shield of Seals'),M('multi',6,'Double Entry',2),M('attack',16,'Foreclosure')]),
  E('serpent','Coin Serpent',2,58,'serpent',{body:'#2e6b4a',dark:'#143a26',light:'#7ac99a',accent:'#ffd98a'},
    [M('poison',4,'Gilded Venom'),M('attack',11,'Coil Crush'),M('steal',1,'Swallows a Card'),M('attack',14,'Golden Fang')]),
  E('mirror','Mirror Librarian',2,62,'mirror',{body:'#6b5a8a',dark:'#352a4a',light:'#c9b8e8',accent:'#9fd8ff'},
    [M('attack',10,'Reflected Blow'),M('block',11,'Glass Page'),M('weak',2,'Shows Your Failures'),M('attack',15,'Shatter')]),
  E('hound','Clockwork Hound',2,56,'hound',{body:'#7a5a2e',dark:'#3f2c12',light:'#d8b07a',accent:'#e06a4e'},
    [M('multi',5,'Gear Bites',3),M('attack',12,'Spring Lunge'),M('buff',2,'Winds Itself')]),
  E('jester','Grudge Jester',2,54,'jester',{body:'#8a2a4a',dark:'#47122a',light:'#e88ab0',accent:'#ffd98a'},
    [M('steal',1,'Juggles Your Cards'),M('attack',11,'Punchline'),M('weak',1,'Mocking Bow'),M('multi',4,'Card Trick',3)],true),

  /* ---- Act III: The Observatory of Names ---- */
  E('abbess','Ashen Abbess',3,84,'abbess',{body:'#5a4a42',dark:'#2c221c',light:'#c9b8a8',accent:'#ffb042'},
    [M('attack',15,'Censer Swing'),M('poison',4,'Ashen Psalm'),M('block',14,'Veil of Ash'),M('attack',19,'Final Absolution')],true),
  E('spider','Index Spider',3,72,'spider',{body:'#3a2a4a',dark:'#1a1024',light:'#8a6ab0',accent:'#e06a4e'},
    [M('poison',5,'Index Venom'),M('multi',6,'Eight Bookmarks',3),M('attack',14,'Catalogue Bite')]),
  E('gargoyle','Bell Gargoyle',3,96,'gargoyle',{body:'#4a5a5e',dark:'#222e30',light:'#9ab8bc',accent:'#ffd98a'},
    [M('block',16,'Stone Sleep'),M('attack',17,'Bell Toll'),M('attack',21,'Falling Masonry'),M('buff',3,'Rings Louder')],true),
  E('cartographer','Pale Cartographer',3,76,'scribe',{body:'#7a8a9a',dark:'#3a4652',light:'#e0e8f0',accent:'#9fd8ff'},
    [M('weak',2,'Redraws You Smaller'),M('attack',14,'Compass Point'),M('steal',1,'Maps Your Hand'),M('attack',18,'Edge of the Map')]),
  E('namethief','Thief of Names',3,68,'imp',{body:'#1e3a34',dark:'#0a1c18',light:'#5aa88f',accent:'#ffe9b8'},
    [M('steal',1,'Steals a Name'),M('attack',13,'Anonymous Cut'),M('multi',5,'Borrowed Faces',3),M('block',10,'Not Here')],true),
  E('keeper','Keeper of Grudges',3,190,'keeper',{body:'#2c1a3a',dark:'#12081c',light:'#7a5aa8',accent:'#ffb042'},
    [M('attack',16,'Sentence'),M('block',16,'The Vault Closes'),M('multi',7,'Every Debt',3),
     M('buff',2,'Reads Your File'),M('attack',22,'Final Reckoning')],true),
];

EK.enemyById = function (id) {
  for (var i = 0; i < EK.ENEMIES.length; i++) if (EK.ENEMIES[i].id === id) return EK.ENEMIES[i];
  return EK.ENEMIES[0];
};
EK.actName = function (act) {
  return ['','ACT I — THE DROWNED ARCHIVE','ACT II — THE VAULT OF DEBTS','ACT III — THE OBSERVATORY OF NAMES'][act];
};
/* Encounter table: 1-3 foes, scaled by act and row. Boss nodes get the act's
   signature terror; the final boss is always the Keeper of Grudges. */
EK.encounterFor = function (rng, act, row, kind) {
  var pool = EK.ENEMIES.filter(function (e) { return e.act === act && e.id !== 'keeper'; });
  var normals = pool.filter(function (e) { return !e.elite; });
  var elites = pool.filter(function (e) { return e.elite; });
  function pick(arr) { return arr[Math.floor(rng() * arr.length)]; }
  if (kind === 'boss') {
    if (act === 3) return ['keeper'];
    if (act === 1) return ['wraith','owl'];
    return ['knight','jester'];
  }
  if (kind === 'elite') {
    var e = elites.length ? pick(elites) : pick(pool);
    return row > 4 && rng() < 0.6 ? [e.id, pick(normals).id] : [e.id];
  }
  var n = row === 0 ? 1 : row === 1 ? (rng() < 0.5 ? 2 : 1)
        : (rng() < 0.45 ? 2 : (rng() < 0.25 ? 3 : 1));
  var out = [];
  for (var i = 0; i < n; i++) out.push(pick(normals).id);
  return out;
};
