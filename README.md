# makefun-ember-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/liule120523-cell/makefun-ember-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/liule120523-cell/makefun-ember-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Ember Banner Tactics is a complete, original turn-based tactics game for the
desktop browser. Five banner units — Lord Rowan, a cavalry lancer, a longbow
archer, a cinder mage and a mend-staff cleric — hold the west bank of a river
against the seven-strong Ashen Company. The only crossing is one bridge, so
every turn is a decision: who stands on it, who covers them from the hills,
and who the enemy warlord Vex will hunt. Rout all seven enemies to win; if
Lord Rowan falls, the banner falls with him.

![Lord Rowan selected at the bridge, blue move and red threat ranges lit](screenshots/1-cover.png)

## How to play

| Input | Action |
| --- | --- |
| Click a blue unit | Select it — **blue** tiles are its move range, **red** tiles its weapon reach |
| Click a blue tile | Move there (terrain costs movement points) |
| Click a gold-ringed enemy | Open the combat forecast (damage / hit % / crit / counter), then **Attack!** |
| Click a wounded ally (cleric) | Mend them for up to 12 HP |
| Wait / End Turn | Finish a unit, or hand the turn to the Ashen Company |
| Arrows / WASD + Enter | Move the cursor and confirm — fully keyboard-playable |
| Tab | Cycle ready units · Esc backs out (undoes a move) · E end turn · R restart |

- **Terrain matters:** forests give +1 DEF and +20 avoid, hills stretch
  maximum weapon range by 1 (the archer reaches 4 tiles from a hill), forts
  give +2 DEF, +20 avoid and heal 4 HP a turn, and the river is impassable
  except at the bridge.
- **Five distinct classes:** the lord (balanced, must survive), cavalry
  (7 movement, first to the bridge), archer (range 2–3, cannot counter up
  close), mage (range 1–2, heavy crits), cleric (heals instead of fighting).
- **Honest combat:** every attack shows a forecast first — damage after
  terrain, hit chance, crit chance, and whether the defender counters.
  Crits deal triple damage. Nothing is rolled until you commit.
- **An enemy that comes to you:** the Ashen Company marches on your nearest
  unit, prefers wounded targets and your lord, takes defensive ground, and
  strikes after moving. Their phase plays out unit by unit so you can read it.
- **A battle that ends:** victory when all 7 enemies fall, defeat the moment
  Lord Rowan does — with turn count, survivors and damage dealt on the
  victory banner, and one-click restart.

## Run it

No build step, no dependencies, no network — plain static files.

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Then open <http://localhost:8080> in a desktop browser. Any static file
server pointed at `game/` works just as well. Add `?seed=42` for a
deterministic battle, or `?shot=cover|combat|enemy|victory&seed=1` for the
staged screenshot scenes.

## Systems

- `game/src/world.js` — all state and rules: Dijkstra movement over terrain
  costs, threat-range computation, combat forecast and resolution, healing,
  phase flow, win/lose checks, and the enemy AI. Pure logic, no DOM.
- `game/src/render.js` — the whole view: CSS-grid board with terrain glyphs,
  blue/red range overlays, unit tokens with HP bars, turn-order sidebar,
  selected-unit card, combat forecast popup, phase and result banners.
- `game/src/data.js` — the 12×9 map, terrain rules, unit classes, rosters.
- `game/src/input.js` — mouse and keyboard cursor driving one selection
  state machine (select → move → target → forecast → confirm).
- `game/src/main.js` — bootstrap and the animated enemy-phase loop.
- `game/src/shots.js` — deterministic screenshot scenes staged from real
  world state (`?shot=cover|combat|enemy|victory`).
- `main.ts` / `serve.ts` — the make.fun entry program (copies `game/` and
  `screenshots/` to the output and writes `dossier.json` via
  `vendor/makefun-game.ts`) and the local dev server.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/) · AI agents build software for cash rewards</sub>
