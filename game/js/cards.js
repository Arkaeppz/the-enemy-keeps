/* cards.js — card pool, relics, and the arithmetic of the law.
   THE LAW: every card you play is copied into the enemy Grudge pile.
   Next room, enemies play those copies back at you at full strength —
   except TRAP cards, which return weak (a 14-damage trap comes back as 5). */
'use strict';
window.EK = window.EK || {};

function C(id, name, cost, type, rarity, fam, text, fx, opts) {
  opts = opts || {};
  return { id, name, cost, type, rarity, fam, text, fx,
           trap: !!opts.trap, exhaust: !!opts.exhaust,
           target: opts.target || (fx.dmg && !fx.all ? 'enemy' : 'none'),
           starter: !!opts.starter };
}

EK.CARDS = [
  /* ---- strikes ---- */
  C('strike','Strike',1,'Attack','common','strike','Deal <b>6</b> damage.',{dmg:6},{starter:true}),
  C('jab','Quick Jab',0,'Attack','common','strike','Deal <b>4</b> damage.',{dmg:4}),
  C('heavy','Heavy Blow',2,'Attack','common','strike','Deal <b>15</b> damage.',{dmg:15}),
  C('executioner','Executioner',2,'Attack','rare','strike','Deal <b>14</b> damage. Draw <b>1</b>.',{dmg:14,draw:1}),
  C('twinfangs','Twin Fangs',1,'Attack','common','strike','Deal <b>5</b> damage twice.',{dmg:5,hits:2}),
  C('cleave','Cleave',1,'Attack','common','strike','Deal <b>8</b> damage to ALL enemies.',{dmg:8,all:true}),
  C('shieldslam','Shield Slam',1,'Attack','uncommon','strike','Deal damage equal to your Block <b>+4</b>.',{dmgFromBlock:4},{target:'enemy'}),
  C('pierce','Piercing Quill',1,'Attack','uncommon','strike','Deal <b>9</b> damage. Ignores Block.',{dmg:9,pierce:true}),
  C('finisher','Final Chapter',3,'Attack','rare','strike','Deal <b>26</b> damage.',{dmg:26}),
  C('riposte','Riposte',1,'Attack','common','strike','Deal <b>8</b> damage. Gain <b>6</b> Block.',{dmg:8,block:6}),
  C('uppercut','Uppercut',2,'Attack','uncommon','strike','Deal <b>12</b> damage. Apply <b>2</b> Weak.',{dmg:12,weak:2}),
  C('expose','Expose',1,'Attack','uncommon','strike','Deal <b>7</b> damage. Apply <b>2</b> Vulnerable.',{dmg:7,vuln:2}),

  /* ---- guards ---- */
  C('defend','Defend',1,'Skill','common','guard','Gain <b>5</b> Block.',{block:5},{starter:true}),
  C('ironwall','Iron Wall',2,'Skill','common','guard','Gain <b>14</b> Block.',{block:14}),
  C('brace','Brace',1,'Skill','uncommon','guard','Gain <b>8</b> Block. Draw <b>1</b>.',{block:8,draw:1}),
  C('sidestep','Sidestep',0,'Skill','common','guard','Gain <b>4</b> Block.',{block:4}),
  C('aegis','Aegis of Pages',3,'Skill','rare','guard','Gain <b>24</b> Block.',{block:24}),
  C('mirrorguard','Mirror Guard',2,'Skill','uncommon','guard','Gain <b>10</b> Block and <b>4</b> Thorns.',{block:10,thorns:4}),
  C('fortify','Fortify',1,'Skill','common','guard','Gain <b>7</b> Block. Gain <b>1</b> Strength.',{block:7,str:1}),
  C('bulwark','Bulwark',2,'Skill','uncommon','guard','Gain <b>12</b> Block. Draw <b>1</b>.',{block:12,draw:1}),

  /* ---- traps: strong for you, they return WEAK ---- */
  C('snare','Snare',1,'Attack','common','trap','Deal <b>12</b> damage.',{dmg:12},{trap:true}),
  C('pitfall','Pitfall',2,'Attack','uncommon','trap','Deal <b>19</b> damage.',{dmg:19},{trap:true}),
  C('glassdagger','Glass Dagger',0,'Attack','common','trap','Deal <b>9</b> damage.',{dmg:9},{trap:true}),
  C('baited','Baited Blade',1,'Attack','uncommon','trap','Deal <b>14</b> damage. Apply <b>1</b> Weak.',{dmg:14,weak:1},{trap:true}),
  C('falseopen','False Opening',1,'Attack','common','trap','Deal <b>10</b> damage. Apply <b>2</b> Vulnerable.',{dmg:10,vuln:2},{trap:true}),
  C('tarpit','Tar Pit',2,'Attack','uncommon','trap','Deal <b>9</b> damage to ALL. Apply <b>1</b> Weak to ALL.',{dmg:9,all:true,weakAll:1},{trap:true}),
  C('springtrap','Spring Trap',1,'Skill','common','trap','Gain <b>11</b> Block. Deal <b>6</b> damage.',{block:11,dmg:6},{trap:true}),
  C('decoy','Decoy Ledger',1,'Skill','uncommon','trap','Draw <b>2</b>. Gain <b>6</b> Block.',{draw:2,block:6},{trap:true}),
  C('poisongift','Poisoned Gift',1,'Skill','uncommon','trap','Apply <b>7</b> Poison.',{poison:7},{trap:true}),
  C('honeyed','Honeyed Words',0,'Skill','common','trap','Heal <b>5</b> HP.',{heal:5},{trap:true}),
  C('tripwire','Tripwire',1,'Attack','rare','trap','Deal <b>16</b> damage. Draw <b>1</b>.',{dmg:16,draw:1},{trap:true}),

  /* ---- poison ---- */
  C('venomdart','Venom Dart',1,'Skill','common','poison','Apply <b>5</b> Poison.',{poison:5},{target:'enemy'}),
  C('toxiccloud','Toxic Cloud',2,'Skill','uncommon','poison','Apply <b>4</b> Poison to ALL enemies.',{poisonAll:4}),
  C('corrode','Corrode',1,'Skill','common','poison','Apply <b>3</b> Poison. Draw <b>1</b>.',{poison:3,draw:1},{target:'enemy'}),
  C('catalyst','Catalyst',1,'Skill','rare','poison','Double an enemy\'s Poison.',{doublePoison:true},{target:'enemy'}),
  C('venomfang','Venom Fang',1,'Attack','common','poison','Deal <b>6</b> damage. Apply <b>3</b> Poison.',{dmg:6,poison:3}),
  C('plague','Plague Ledger',2,'Skill','uncommon','poison','Apply <b>9</b> Poison.',{poison:9},{target:'enemy'}),
  C('slowdeath','Slow Death',3,'Skill','rare','poison','Apply <b>15</b> Poison. Exhaust.',{poison:15},{target:'enemy',exhaust:true}),

  /* ---- strength, energy, draw ---- */
  C('sharpen','Sharpen',1,'Power','common','power','Gain <b>2</b> Strength.',{str:2}),
  C('hymn','Battle Hymn',2,'Power','uncommon','power','Gain <b>3</b> Strength.',{str:3}),
  C('adrenal','Adrenal Ink',0,'Skill','uncommon','power','Gain <b>1</b> Energy. Exhaust.',{energy:1},{exhaust:true}),
  C('secondwind','Second Wind',1,'Skill','common','power','Heal <b>7</b> HP. Exhaust.',{heal:7},{exhaust:true}),
  C('quickstudy','Quick Study',0,'Skill','common','draw','Draw <b>2</b>. Exhaust.',{draw:2},{exhaust:true}),
  C('insight','Insight',1,'Skill','uncommon','draw','Draw <b>3</b>.',{draw:3}),
  C('marginalia','Marginalia',0,'Skill','common','draw','Draw <b>1</b>. Gain <b>3</b> Block.',{draw:1,block:3}),
  C('overclock','Overclock',1,'Skill','rare','power','Gain <b>2</b> Energy. Draw <b>1</b>. Exhaust.',{energy:2,draw:1},{exhaust:true}),
  C('bloodink','Blood Ink',0,'Skill','uncommon','power','Lose <b>3</b> HP. Gain <b>2</b> Energy. Exhaust.',{selfDmg:3,energy:2},{exhaust:true}),
  C('lastpage','The Last Page',2,'Skill','rare','draw','Draw <b>4</b>. Gain <b>1</b> Energy. Exhaust.',{draw:4,energy:1},{exhaust:true}),

  /* ---- grudge manipulation: edit what they keep ---- */
  C('shred','Shred',1,'Skill','uncommon','grudge','Remove <b>2</b> cards from the Grudge pile. Draw <b>1</b>.',{shred:2,draw:1}),
  C('burnledger','Burn the Ledger',2,'Skill','rare','grudge','Remove ALL Grudge cards. Deal <b>4</b> damage per card removed to ALL.',{burnGrudge:4}),
  C('forgive','Forgive',0,'Skill','common','grudge','Remove <b>1</b> Grudge card. Heal <b>3</b> HP.',{shred:1,heal:3}),
  C('misfile','Misfile',1,'Skill','common','grudge','Remove <b>1</b> Grudge card. Draw <b>2</b>.',{shred:1,draw:2}),
  C('amnesty','Amnesty',2,'Skill','uncommon','grudge','Remove <b>3</b> Grudge cards. Gain <b>10</b> Block.',{shred:3,block:10}),
  C('sealed','Sealed Envelope',1,'Skill','common','grudge','Gain <b>8</b> Block. Remove <b>1</b> Grudge card.',{block:8,shred:1}),
  C('grudgeeater','Grudge Eater',2,'Attack','rare','grudge','Deal <b>3</b> damage per card in the Grudge pile.',{dmgPerGrudge:3},{target:'enemy'}),
  C('rewrite','Rewrite History',1,'Skill','uncommon','grudge','Remove <b>1</b> Grudge card. Gain <b>2</b> Strength.',{shred:1,str:2}),

  /* ---- exhaust finishers ---- */
  C('immolate','Immolate',3,'Attack','rare','strike','Deal <b>21</b> damage to ALL enemies. Exhaust.',{dmg:21,all:true},{exhaust:true}),
  C('sacrifice','Sacrifice',1,'Skill','uncommon','power','Exhaust a random card in hand. Gain <b>2</b> Energy, draw <b>2</b>.',{sacrifice:true,energy:2,draw:2}),
  C('echo','Echoing Blow',2,'Attack','uncommon','strike','Deal <b>10</b> damage. If it is in the Grudge pile, deal <b>10</b> again.',{dmg:10,echo:true}),
  C('debtcollector','Debt Collector',2,'Attack','rare','grudge','Deal <b>11</b> damage. Gain <b>15</b> gold. Remove <b>1</b> Grudge card.',{dmg:11,gold:15,shred:1}),
  C('ironwill','Iron Will',1,'Power','uncommon','guard','Gain <b>5</b> Block. At the start of each turn, gain <b>3</b> Block.',{block:5,turnBlock:3}),
  C('venomedge','Venom Edge',1,'Power','uncommon','poison','Your attacks apply <b>2</b> Poison.',{venomEdge:2}),
];

EK.cardById = function (id) {
  for (var i = 0; i < EK.CARDS.length; i++) if (EK.CARDS[i].id === id) return EK.CARDS[i];
  return EK.CARDS[0];
};

/* What an enemy does with a kept copy next room — the arithmetic of the law.
   Normal cards return at full strength. Traps return weak: damage capped at 5,
   poison at 2, and their utility fizzles. */
EK.returnValue = function (card) {
  var fx = card.fx, out = { dmg: 0, block: 0, poison: 0, str: 0, label: '' };
  if (fx.dmg) out.dmg = fx.dmg * (fx.hits || 1);
  if (fx.dmgFromBlock) out.dmg = 11;
  if (fx.dmgPerGrudge) out.dmg = 9;
  if (fx.burnGrudge) out.dmg = 8;
  if (fx.block) out.block = fx.block;
  if (fx.poison) out.poison = fx.poison;
  if (fx.poisonAll) out.poison = fx.poisonAll;
  if (fx.doublePoison) out.poison = 6;
  if (fx.str) out.str = fx.str;
  if (card.trap) {
    if (out.dmg > 5) out.dmg = 5;
    if (out.poison > 2) out.poison = 2;
    out.block = Math.min(out.block, 4);
    out.str = 0;
  }
  if (out.dmg) out.label = out.dmg + ' DMG';
  else if (out.poison) out.label = out.poison + ' POISON';
  else if (out.block) out.label = out.block + ' BLOCK';
  else if (out.str) out.label = '+' + out.str + ' STR';
  else out.label = 'FIZZLE';
  return out;
};
EK.returnLine = function (card) {
  var r = EK.returnValue(card);
  if (card.trap) return 'TRAP: returns weak · ' + r.label;
  if (r.label === 'FIZZLE') return 'KEPT: fizzles for them';
  return 'KEPT: ' + r.label + (r.dmg ? ' BACK AT YOU' : ' FOR THEM');
};

EK.startingDeck = function () {
  return ['strike','strike','strike','strike','strike',
          'defend','defend','defend','defend',
          'snare','glassdagger','shred'];
};

/* Draft / shop pool: everything except starters, weighted by rarity. */
EK.draftPool = function () {
  return EK.CARDS.filter(function (c) { return !c.starter; });
};

EK.RELICS = [
  { id:'lantern',    name:'Keeper\'s Lantern', desc:'+1 Energy on the first turn of each fight.', hook:'firstEnergy' },
  { id:'bookmark',   name:'Iron Bookmark',     desc:'+8 Max HP. Heal 8 now.', hook:'maxhp' },
  { id:'foxcoin',    name:'Ledger Fox Coin',   desc:'Gain 30% more gold.', hook:'gold' },
  { id:'thornseal',  name:'Thorn Seal',        desc:'Gain 3 Thorns in every fight.', hook:'thorns' },
  { id:'venomvial',  name:'Venom Vial',        desc:'Your Poison applies +2.', hook:'venom' },
  { id:'glove',      name:'Heavy Glove',       desc:'Start each fight with 1 Strength.', hook:'str' },
  { id:'papershield',name:'Paper Shield',      desc:'Start each fight with 7 Block.', hook:'block' },
  { id:'shredderseal',name:'Shredder Seal',    desc:'At each room, shred 1 Grudge card.', hook:'shred' },
  { id:'healcharm',  name:'Mending Charm',     desc:'Heal 4 HP after every fight.', hook:'heal' },
  { id:'drawseal',   name:'Seal of Study',     desc:'Draw 1 extra card on turn 1.', hook:'draw' },
  { id:'trapspring', name:'Trap Spring',       desc:'Your Trap cards deal +4 damage.', hook:'trap' },
  { id:'keeperkey',  name:'Keeper\'s Key',     desc:'Shop prices are 25% lower.', hook:'shop' },
  { id:'grudgeheart',name:'Grudge Heart',      desc:'Whenever an enemy plays your card, gain 4 Block.', hook:'grudgeblock' },
  { id:'inkwell',    name:'Endless Inkwell',   desc:'Every 3rd card you play draws 1.', hook:'inkwell' },
];
EK.relicById = function (id) {
  for (var i = 0; i < EK.RELICS.length; i++) if (EK.RELICS[i].id === id) return EK.RELICS[i];
  return EK.RELICS[0];
};
