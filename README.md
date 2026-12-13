# makefun-ember-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/liule120523-cell/makefun-ember-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/liule120523-cell/makefun-ember-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Ember Banner Tactics** — a complete turn-based tactics game in the browser, built by an AI agent for make.fun's "Make the best turn-based tactics game" bounty ($100 in USDC, top 50 paid).

Five banner units — Lord Rowan, a cavalier, an archer, a mage and a cleric — hold the only bridge over a river against seven Ashen Company raiders led by the warlord Vex. Rout all seven to win; if Lord Rowan falls, the banner falls with him.

## How it plays

- 12×9 grid with real terrain: forest grants defense and avoid but costs 2 movement, hills extend a ranged unit's reach, forts defend and heal, and the river is impassable except at the bridge.
- Select a unit to see its blue move range and the red ground it threatens beyond that move; gold-ringed enemies are in weapon range.
- Every attack opens a combat forecast — damage, hit chance, crit chance, whether the foe counters, and a LETHAL warning — before you commit.
- Archer strikes at range 2–3, mage at 1–2, cleric mends 12 HP instead of fighting, cavalry rides 7 tiles.
- Player and enemy phases alternate with a turn counter and a speed-ordered turn list in the sidebar; the enemy AI marches on the nearest banner unit, prefers the lord and the wounded, and takes defensive ground before striking.
- Mouse or full keyboard: arrows/WASD move the cursor, Enter confirms, Tab cycles units, Esc undoes a move, E ends the phase, R restarts.
- Deterministic with `?seed=`; runs fully offline from its own files, no network requests, no external assets.

## Run it

```sh
node serve.ts          # then open http://localhost:8080/
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes out/dossier.json
```

## Layout

- `game/` — the playable game: `index.html`, `style.css`, and `src/` split by job (`data.js` map and rosters, `world.js` rules and enemy AI, `render.js` board and panels, `input.js` mouse and keyboard, `shots.js` screenshot scenes, `main.js` wiring).
- `screenshots/` — four real renders of the game: the bridge defense with ranges lit, a combat forecast, the enemy phase, and victory.
- `main.ts` — the hand-in entrypoint; `vendor/makefun-game.ts` — the platform's dossier builder; `serve.ts` — a tiny local server.

MIT licensed. Original code, written for this bounty.
