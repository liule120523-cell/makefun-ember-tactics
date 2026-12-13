// Ember Banner Tactics — bootstrap and the phase loop.
// Builds the battle, renders it, routes clicks/keys through input.js, and
// runs the enemy phase one activation at a time so the player can watch the
// Ashen Company move. ?seed=N replays a battle; ?shot= stages screenshots.

import { createInput } from './input.js';
import { renderBattle } from './render.js';
import { stageShot } from './shots.js';
import {
  activateEnemy, beginPhase, checkBattleEnd, createBattle, livingUnits,
} from './world.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
const shot = params.get('shot') ?? params.get('scene');

let state = createBattle(seed);
let enemyTimer = null;

function redraw() {
  renderBattle(root, state);
}

function runEnemyPhase() {
  const queue = livingUnits(state, 'enemy').filter((u) => !u.acted);
  if (state.phase !== 'enemy') return;
  if (queue.length === 0 || checkBattleEnd(state)) {
    if (state.phase === 'enemy') {
      state.turn++;
      beginPhase(state, 'player');
    }
    redraw();
    return;
  }
  const unit = queue[0];
  state.selectedId = unit.id; // light the mover and its ranges first…
  state.cursor = { x: unit.x, y: unit.y };
  redraw();
  enemyTimer = setTimeout(() => {
    activateEnemy(state, unit); // …then it marches and strikes
    redraw();
    enemyTimer = setTimeout(runEnemyPhase, checkBattleEnd(state) ? 0 : 650);
  }, 550);
}

function endPlayerTurn() {
  if (state.phase !== 'player' || state.forecast) return;
  beginPhase(state, 'enemy');
  redraw();
  enemyTimer = setTimeout(runEnemyPhase, 900);
}

function restart() {
  clearTimeout(enemyTimer);
  state = createBattle(seed);
  input = createInput(state, hooks);
  redraw();
}

const hooks = { redraw, endPlayerTurn, restart };
let input = createInput(state, hooks);

root.addEventListener('click', (event) => input.onClick(event));
document.addEventListener('keydown', (event) => input.onKey(event));

if (shot && stageShot(state, shot)) {
  // Screenshot scenes are frozen mid-battle: no timers, no phase banner fade.
  redraw();
} else {
  state.banner = 'Turn 1 — PLAYER PHASE';
  redraw();
  setTimeout(() => { if (state.banner) { state.banner = null; redraw(); } }, 1600);
}
