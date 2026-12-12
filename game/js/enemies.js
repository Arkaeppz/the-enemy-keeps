/* enemies.js — the Grudge-Keepers. One job: who you fight and what they
   intend to do. Every enemy also carries a Grudge deck: the cards you
   played in earlier rooms, drawn and played back at you. */
(function (g) {
  "use strict";
  var EK = g.EK = g.EK || {};

  /* intent kinds: attack / defend / buff / debuff / steal / grudge
     `grudge` means: play the top card of the Grudge deck at you. */
  var ENEMIES = [
    { id: "magpie", name: "Magpie Thief", art: "🐦‍⬛", hp: 34, tier: 1, gold: 18,
      blurb: "Collects shiny things. Your cards are shiny.",
      pattern: [
        { kind: "attack", dmg: 7, label: "Peck" },
        { kind: "steal", label: "Steal a card" },
        { kind: "attack", dmg: 9, label: "Swoop" },
        { kind: "grudge", label: "Plays your card" }
      ] },
    { id: "toad", name: "Pond Toad", art: "🐸", hp: 42, tier: 1, gold: 16,
      blurb: "Swallows first, remembers everything.",
      pattern: [
        { kind: "attack", dmg: 6, hits: 2, label: "Tongue lash" },
        { kind: "defend", block: 10, label: "Puff up" },
        { kind: "debuff", weak: 1, label: "Croak" },
        { kind: "grudge", label: "Plays your card" }
      ] },
    { id: "fox", name: "Ledger Fox", art: "🦊", hp: 38, tier: 1, gold: 22,
      blurb: "Writes down every card you play. In ink.",
      pattern: [
        { kind: "attack", dmg: 8, label: "Bite" },
        { kind: "buff", str: 2, label: "Sharpen" },
        { kind: "grudge", label: "Plays your card" },
        { kind: "attack", dmg: 11, label: "Pounce" }
      ] },
    { id: "boar", name: "Bramble Boar", art: "🐗", hp: 56, tier: 2, gold: 26,
      blurb: "Charges through walls and grudges alike.",
      pattern: [
        { kind: "buff", str: 2, label: "Snort" },
        { kind: "attack", dmg: 13, label: "Charge" },
        { kind: "grudge", label: "Plays your card" },
        { kind: "attack", dmg: 8, hits: 2, label: "Tusk rake" }
      ] },
    { id: "owl", name: "Archivist Owl", art: "🦉", hp: 48, tier: 2, gold: 30,
      blurb: "Has read your whole deck. Twice.",
      pattern: [
        { kind: "debuff", vuln: 2, label: "Expose" },
        { kind: "grudge", label: "Plays your card" },
        { kind: "attack", dmg: 12, label: "Talon dive" },
        { kind: "grudge", label: "Plays your card" }
      ] },
    { id: "snail", name: "Vault Snail", art: "🐌", hp: 64, tier: 2, gold: 28,
      blurb: "Slow, armored, and keeping receipts.",
      pattern: [
        { kind: "defend", block: 14, label: "Shell up" },
        { kind: "attack", dmg: 10, label: "Ram" },
        { kind: "defend", block: 10, label: "Shell up" },
        { kind: "grudge", label: "Plays your card" }
      ] },
    { id: "elite_wolf", name: "ELITE: Debt Wolf", art: "🐺", hp: 84, tier: 3, gold: 55, elite: true,
      blurb: "Collects debts in person.",
      pattern: [
        { kind: "attack", dmg: 11, label: "Snap" },
        { kind: "grudge", label: "Plays your card" },
        { kind: "attack", dmg: 7, hits: 3, label: "Maul" },
        { kind: "buff", str: 3, label: "Howl" },
        { kind: "grudge", label: "Plays your card" }
      ] },
    { id: "elite_crab", name: "ELITE: Toll Crab", art: "🦀", hp: 96, tier: 3, gold: 55, elite: true,
      blurb: "Every card you play pays the toll. To him.",
      pattern: [
        { kind: "defend", block: 16, label: "Claw guard" },
        { kind: "attack", dmg: 15, label: "Crush" },
        { kind: "steal", label: "Steal a card" },
        { kind: "grudge", label: "Plays your card" }
      ] },
    { id: "boss", name: "THE KEEPER OF GRUDGES", art: "👑", hp: 150, tier: 4, gold: 120, boss: true,
      blurb: "He has kept every card anyone ever played. Yours are on top.",
      pattern: [
        { kind: "grudge", label: "Plays your card" },
        { kind: "attack", dmg: 14, label: "Verdict" },
        { kind: "debuff", weak: 2, vuln: 1, label: "Sentence" },
        { kind: "grudge", label: "Plays your card" },
        { kind: "attack", dmg: 9, hits: 2, label: "Double verdict" },
        { kind: "buff", str: 3, label: "Remember harder" }
      ] }
  ];

  var byId = {};
  ENEMIES.forEach(function (e) { byId[e.id] = e; });
  EK.ENEMIES = ENEMIES;
  EK.enemyById = function (id) { return byId[id]; };
  EK.enemiesOfTier = function (tier) {
    return ENEMIES.filter(function (e) { return e.tier === tier; });
  };

  if (typeof module !== "undefined" && module.exports) module.exports = EK;
})(typeof window !== "undefined" ? window : globalThis);
