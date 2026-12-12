/* cards.js — the card pool. One job: define every card and what it does.
   Design rule of THE ENEMY KEEPS: a card is judged twice — once in your
   hand, once in the enemy's. Cards marked `trap` are strong for you and
   weak (or harmful) for whoever plays them back at you. */
(function (g) {
  "use strict";
  var EK = g.EK = g.EK || {};

  /* fx fields, read by combat.js:
     dmg/hits   damage per hit / number of hits
     block      gain block            draw     draw cards
     energy     gain energy           poison   apply poison to target
     vuln/weak  apply statuses        str      gain strength
     selfDmg    lose HP to play       heal     heal HP
     scaleBlock damage += your block  combo    +dmg per card played this turn
     mirror     gain block = your current block (doubles it)
     exhaust    card leaves the run's combat after use
     all        hits every enemy      gold     gain gold on kill
     thorns     reflect damage        retain   keep block next turn (power) */
  var CARDS = [
    /* ---- starter deck ---- */
    { id: "jab", name: "Jab", cost: 1, type: "attack", rarity: "starter", art: "👊",
      text: "Deal <b>6</b> damage.", fx: { dmg: 6 } },
    { id: "guard", name: "Guard", cost: 1, type: "skill", rarity: "starter", art: "🛡️",
      text: "Gain <span class='blk'>6 Block</span>.", fx: { block: 6 } },
    { id: "executioner", name: "EXECUTIONER", cost: 2, type: "attack", rarity: "starter", art: "🪓",
      text: "Deal <b>14</b> damage. The next room opens with it.", fx: { dmg: 14 } },

    /* ---- commons ---- */
    { id: "twinfang", name: "Twin Fang", cost: 1, type: "attack", rarity: "common", art: "🐺",
      text: "Deal <b>4</b> damage twice.", fx: { dmg: 4, hits: 2 } },
    { id: "venomtips", name: "Venom Tips", cost: 1, type: "attack", rarity: "common", art: "🧪",
      text: "Deal <b>4</b> damage. Apply <b>3 Poison</b>.", fx: { dmg: 4, poison: 3 } },
    { id: "buckler", name: "Buckler Wall", cost: 1, type: "skill", rarity: "common", art: "🧱",
      text: "Gain <span class='blk'>8 Block</span>.", fx: { block: 8 } },
    { id: "sidestep", name: "Sidestep", cost: 0, type: "skill", rarity: "common", art: "💨",
      text: "Gain <span class='blk'>4 Block</span>. Draw <b>1</b>.", fx: { block: 4, draw: 1 } },
    { id: "markprey", name: "Mark Prey", cost: 1, type: "skill", rarity: "common", art: "🎯",
      text: "Apply <b>2 Vulnerable</b>. Draw <b>1</b>.", fx: { vuln: 2, draw: 1 } },
    { id: "sandthrow", name: "Sand Throw", cost: 1, type: "skill", rarity: "common", art: "🏜️",
      text: "Apply <b>2 Weak</b>. Gain <span class='blk'>5 Block</span>.", fx: { weak: 2, block: 5 } },
    { id: "cleave", name: "Cleave", cost: 2, type: "attack", rarity: "common", art: "⚔️",
      text: "Deal <b>9</b> damage to ALL enemies.", fx: { dmg: 9, all: true } },
    { id: "secondwind", name: "Second Wind", cost: 1, type: "skill", rarity: "common", art: "🌬️",
      text: "Draw <b>2</b> cards.", fx: { draw: 2 } },
    { id: "coinpurse", name: "Coin Purse", cost: 0, type: "skill", rarity: "common", art: "🪙",
      text: "Gain <b>1 Energy</b>. Exhaust.", fx: { energy: 1, exhaust: true } },

    /* ---- uncommons: plans and combos ---- */
    { id: "shieldslam", name: "Shield Slam", cost: 1, type: "attack", rarity: "uncommon", art: "💥", trap: true,
      text: "Deal <b>5</b> + your <span class='blk'>Block</span> as damage. Useless without a wall.",
      fx: { dmg: 5, scaleBlock: true } },
    { id: "mirror", name: "Mirror Guard", cost: 1, type: "skill", rarity: "uncommon", art: "🪞", trap: true,
      text: "<span class='blk'>Double</span> your Block. Nothing to double, nothing gained.",
      fx: { mirror: true } },
    { id: "flurry", name: "Flurry", cost: 1, type: "attack", rarity: "uncommon", art: "🌪️", trap: true,
      text: "Deal <b>3</b> damage, <b>+3</b> per card played this turn.",
      fx: { dmg: 3, combo: 3 } },
    { id: "bloodprice", name: "Blood Price", cost: 1, type: "attack", rarity: "uncommon", art: "🩸", trap: true,
      text: "Lose <b>3 HP</b>. Deal <b>17</b> damage. It bites whoever holds it.",
      fx: { dmg: 17, selfDmg: 3 } },
    { id: "toxiccloud", name: "Toxic Cloud", cost: 2, type: "skill", rarity: "uncommon", art: "☁️",
      text: "Apply <b>5 Poison</b> to ALL enemies.", fx: { poison: 5, all: true } },
    { id: "ironwill", name: "Iron Will", cost: 2, type: "skill", rarity: "uncommon", art: "🏰",
      text: "Gain <span class='blk'>14 Block</span>.", fx: { block: 14 } },
    { id: "rage", name: "Rage", cost: 1, type: "power", rarity: "uncommon", art: "🔥",
      text: "Gain <b>2 Strength</b> for this fight.", fx: { str: 2 } },
    { id: "thornmail", name: "Thornmail", cost: 1, type: "power", rarity: "uncommon", art: "🌵",
      text: "Gain <b>3 Thorns</b>: attackers take 3.", fx: { thorns: 3 } },
    { id: "pickpocket", name: "Pickpocket", cost: 1, type: "attack", rarity: "uncommon", art: "🦝",
      text: "Deal <b>7</b> damage. Steal <b>12 gold</b> on kill.", fx: { dmg: 7, gold: 12 } },
    { id: "meditate", name: "Meditate", cost: 1, type: "skill", rarity: "uncommon", art: "🧘",
      text: "Heal <b>6 HP</b>. Draw <b>1</b>. Exhaust.", fx: { heal: 6, draw: 1, exhaust: true } },
    { id: "heavyblow", name: "Heavy Blow", cost: 2, type: "attack", rarity: "uncommon", art: "🔨",
      text: "Deal <b>16</b> damage. Apply <b>1 Weak</b> to yourself.",
      fx: { dmg: 16, selfWeak: 1 } },

    /* ---- rares ---- */
    { id: "avalanche", name: "Avalanche", cost: 3, type: "attack", rarity: "rare", art: "🏔️",
      text: "Deal <b>11</b> damage to ALL enemies, twice.", fx: { dmg: 11, hits: 2, all: true } },
    { id: "fortress", name: "Living Fortress", cost: 2, type: "power", rarity: "rare", art: "🗼", trap: true,
      text: "Your Block no longer expires. Theirs still does.",
      fx: { retain: true } },
    { id: "souldrain", name: "Soul Drain", cost: 2, type: "attack", rarity: "rare", art: "👻",
      text: "Deal <b>12</b> damage. Heal <b>6 HP</b>.", fx: { dmg: 12, heal: 6 } },
    { id: "grandfinale", name: "Grand Finale", cost: 3, type: "attack", rarity: "rare", art: "🎆", trap: true,
      text: "Deal <b>8</b> damage, <b>+4</b> per card played this turn.",
      fx: { dmg: 8, combo: 4 } },
    { id: "adrenaline", name: "Adrenaline", cost: 0, type: "skill", rarity: "rare", art: "⚡",
      text: "Gain <b>2 Energy</b>. Draw <b>2</b>. Exhaust.",
      fx: { energy: 2, draw: 2, exhaust: true } },
    { id: "doombrand", name: "Doom Brand", cost: 2, type: "attack", rarity: "rare", art: "☠️",
      text: "Deal <b>8</b> damage. Apply <b>6 Poison</b> and <b>2 Vulnerable</b>.",
      fx: { dmg: 8, poison: 6, vuln: 2 } }
  ];

  var byId = {};
  CARDS.forEach(function (c) { byId[c.id] = c; });

  EK.CARDS = CARDS;
  EK.cardById = function (id) { return byId[id]; };
  EK.starterDeck = function () {
    return ["jab", "jab", "jab", "jab", "guard", "guard", "guard", "guard", "executioner", "sidestep"];
  };
  EK.rewardPool = function () {
    return CARDS.filter(function (c) { return c.rarity !== "starter"; });
  };
  /* Rough power score, used for shop prices and the dilemma warning. */
  EK.cardPower = function (c) {
    var f = c.fx, p = 0;
    if (f.dmg) p += f.dmg * (f.hits || 1) * (f.all ? 1.6 : 1);
    if (f.block) p += f.block * 0.8;
    if (f.poison) p += f.poison * 1.4 * (f.all ? 1.6 : 1);
    if (f.draw) p += f.draw * 3;
    if (f.energy) p += f.energy * 5;
    if (f.heal) p += f.heal * 0.9;
    if (f.str) p += f.str * 4;
    if (f.combo) p += f.combo * 2.2;
    if (f.scaleBlock) p += 7;
    if (f.mirror) p += 7;
    if (f.retain) p += 9;
    if (f.thorns) p += f.thorns * 2.4;
    if (f.vuln) p += f.vuln * 2.4;
    if (f.weak) p += f.weak * 2.2;
    if (f.selfDmg) p -= f.selfDmg;
    return Math.round(p);
  };
  EK.cardPrice = function (c) {
    var base = { common: 45, uncommon: 75, rare: 130 }[c.rarity] || 60;
    return base + EK.cardPower(c);
  };

  if (typeof module !== "undefined" && module.exports) module.exports = EK;
})(typeof window !== "undefined" ? window : globalThis);
