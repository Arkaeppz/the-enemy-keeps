# THE ENEMY KEEPS

![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Arkaeppz/the-enemy-keeps/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Arkaeppz/the-enemy-keeps/reward.svg)

**Play it now = face it later. Every card you play, the enemy keeps.**

A roguelike deckbuilder built for the [make.fun best roguelike deckbuilder bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

## The law

In every other deckbuilder, a played card is spent. Here it is **kept**:
each card you play is copied into the Grudge pile, and the next room's
enemy shuffles that pile into its own deck and plays your cards back at
you — intent panel first, so you read your own EXECUTIONER coming.

So deckbuilding is judged twice: a card must be strong in your hand and
weak in theirs. The pool is built around **trap cards** — Shield Slam
(damage from your Block, which enemies rarely have), Mirror Guard
(doubles a Block they never built), Flurry and Grand Finale (scale with
cards played this turn; enemies play one), Blood Price (bites whoever
holds it), Living Fortress (your Block stops expiring; theirs still does).

## The run

- 8 rows of branching road: fights, elites (relics), rest, shop, events,
  and the Keeper of Grudges at the top.
- Combat: draw 5, 3 Energy, explicit enemy intents (attack now, damage
  through your Block, next intent), poison / vulnerable / weak /
  strength / thorns.
- 29 cards, card rewards 1-of-3 with the grudge price spelled out,
  a shop, rest sites, and events that burn the Grudge pile — for a price.
- Run-end stats include the only number that matters: **damage taken
  from your own cards**.

## Controls

Click a card (or press 1–5), then click a target. Space ends the turn.
Keyboard + mouse, desktop browser, no network requests, no libraries.

## Layout

- `game/index.html` + `game/style.css` — the bright storybook frame
- `game/js/cards.js` — the card pool and trap-card design
- `game/js/enemies.js` — the Grudge-Keepers and their intent patterns
- `game/js/map.js` — branching room map that always reaches the boss
- `game/js/combat.js` — turns, energy, statuses, and the Grudge law
- `game/js/hud.js` — law banner, intent panel, Grudge pile, dilemma, mini-map
- `game/js/render.js` — fighters, hand, energy orb, screens
- `game/js/audio.js` — WebAudio sound, zero external files
- `game/js/main.js` — run flow, input, screenshot staging
- `main.ts` + `vendor/makefun-game.ts` — hands the entry in, writes the dossier

## Run it

Open `game/index.html` in a desktop browser, or serve the folder with any
static server. To build the dossier: `MAKEFUN_OUTPUT_DIR=out node main.ts`.
