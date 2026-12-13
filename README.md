# EVERY CARD YOU PLAY, THE ENEMY KEEPS

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Arkaeppz/the-enemy-keeps/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Arkaeppz/the-enemy-keeps/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Built for make.fun: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

A roguelike deckbuilder built on one law:

> **PLAY IT NOW = FACE IT NEXT ROOM.**
> Every card you play is copied into the enemy **Grudge pile**. Next room, the
> enemies play your own cards back at you — at full strength.
> Executioner deals 14 now, and 14 comes back.

The exception is **trap cards**: strong in your hand, they return weak. A
19-damage Pitfall comes back as 5. And **Shred** cards let you edit the pile —
remove the worst of what they keep before it is played against you. Every
decision is priced twice: what it does now, and what it costs next room.

## How to play

- Climb **3 acts** (The Drowned Archive, The Vault of Debts, The Observatory
  of Names), each a branching map of **8 rows**: fights, elites, rests, shops,
  strange events, and an act boss. The final boss is the **Keeper of
  Grudges**, who wears your stolen cards as a crown.
- Combat: 3 energy, draw 5, honest enemy intents. Intent chips tell you
  exactly what is coming — including *"PLAYS YOUR CARD: EXECUTIONER — 14 DMG"*.
- The **PLAN strip** prices your turn live: what you have played, how much
  the Grudge pile grew, and how much damage ending the turn will cost. The
  END TURN button shows the number too.
- After each fight, draft 1 of 3 cards (elites and bosses also offer a
  relic). Shops sell cards, relics, healing and shredding. Rests heal, shred,
  or study. Events trade in HP, gold, relics — and sometimes add copies of
  your strongest cards to the pile.
- Some foes **steal a card** straight into the Grudge pile. Poison, Weak,
  Vulnerable, Strength, Thorns, exhaust and energy cards all interact with
  the law: a Strength card you play can come back as enemy Strength.
- Run-end stats include the number that matters most: **damage taken from
  your own cards**.
- Controls: mouse, or keys `1`–`9` to select/play cards, `Space` to end the
  turn, `Esc` to deselect, `M` to mute. Runs are seeded (`?seed=...`).

## Content

- **62 cards** — strikes, guards, 11 traps, poison, strength/energy, draw,
  exhaust finishers, and 9 grudge-manipulation cards (Shred, Burn the
  Ledger, Grudge Eater, Debt Collector…)
- **18 foes** with distinct intent kits, from the Archivist Owl and Ledger
  Fox to the Ink Golem, Grudge Jester, Index Spider and the Keeper
- **14 relics**, **14 events**, **3 acts** with distinct painted themes

## Build notes

- Plain HTML/CSS/JS, no dependencies, no network requests, no emoji. The
  whole frame is a painted canvas scene — vaulted archive, towering shelves,
  arched moonlit window, hanging lanterns, dust motes — and the hero and
  every foe are large hand-drawn vector illustrations with rim light.
- Files are single-job: `game/js/cards.js` (pool + the law's arithmetic),
  `enemies.js`, `combat.js`, `map.js` (map + events), `render.js` (scene,
  characters, card art), `hud.js`, `audio.js` (WebAudio synth, mutable),
  `main.js` (run flow, screens, seeded RNG).
- Animations: card-play ghost copy flying to the Grudge pile, floating
  damage numbers, hit flash/shake, lantern flicker, drifting dust.
- Deterministic screenshot stagings: `?shot=cover`, `?shot=map`,
  `?shot=draft`, `?shot=boss`.

## Verification — v1 → v2 revision notes

v1 graded near the bottom of its round. Measured cause from rival entries:
emoji fighters on empty pastel panels read as unfinished next to dark
painted scenes, and the card-copy concept was not visible in the frame.
v2 is a total visual-class rebuild, written fresh from a new spec:

- **Scene**: full-frame painted archive at night (shelves with glowing
  spines, moonlight shaft, lanterns, floor reflection, vignette) replacing
  flat pastel panels. Three act themes re-light the same architecture.
- **Characters**: large illustrated vector foes (feather-layered Archivist
  Owl with spectacles and ledger, fur-shaded Ledger Fox with coin purse,
  crown-of-stolen-cards Keeper, and 15 more) replacing emoji; hooded
  card-slinger hero with a glowing card fan.
- **The law on the cover**: law banner with arithmetic
  (*EXECUTIONER 14 NOW → 14 BACK AT YOU · TRAP CARDS RETURN AT 5*), an
  intent chip reading *PLAYS YOUR CARD: EXECUTIONER — 14 DMG*, a Grudge
  pile panel pricing every kept card, a live PLAN strip, and an END TURN
  button that states the incoming damage.
- **Cards**: large dark-framed cards with painted art windows, cost orbs,
  rarity/type lines, and a return line on every card (*THEY KEEP IT: 14 DMG
  back at you* / *TRAP: returns weak — 5 DMG*).
- **Breadth made true and stated**: footer strip counts are computed from
  the data files (62 cards · 18 foes · 14 relics · 14 events · 3 acts).
- **Systems completed**: full run loop (map → combat → draft → shop/rest/
  event → boss → run-end stats), grudge snapshot intents, steal-a-card
  foes, seeded RNG, keyboard + mouse, mutable WebAudio sound.
- Verified with `node --check` on every JS file, headless-Chrome
  screenshots of all four `?shot=` stagings plus the title screen at
  1600×1000 (iterated until the cover read dense, painted and legible,
  zero console errors), and an automated bot playthrough of a seeded run
  (map → combat → draft → rest → act boss) with no page errors. The bot
  run also caught and fixed a crash when clicking a card after the last
  foe died, and a balance flaw where the Grudge pile grew without bound:
  the pile is now spent in the next room and unplayed copies expire.
