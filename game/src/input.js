// Ember Banner Tactics — mouse and keyboard translated into game intents.
// Clicking walks one small state machine: select a banner unit, click a blue
// tile to move, click a gold-ringed target to open the forecast, confirm.
// The keyboard cursor (arrows/WASD + Enter) drives the exact same machine,
// so the game is fully playable either way. Esc backs out one step.

import { MAP_HEIGHT, MAP_WIDTH } from './data.js';
import {
  finishAction, reachableTiles, resolveCombat, resolveHeal, targetsFrom, unitAtTile, unitById,
} from './world.js';

export function createInput(state, hooks) {
  // hooks: { redraw(), endPlayerTurn(), restart() }
  const selected = () => (state.selectedId ? unitById(state, state.selectedId) : null);

  function selectUnit(unit) {
    state.selectedId = unit.id;
    state.cursor = { x: unit.x, y: unit.y };
    state.banner = null;
  }

  function tryTarget(unit, target) {
    if (unit.cls === 'cleric' && target.side === 'player') {
      resolveHeal(state, unit, target);
      hooks.redraw();
      return true;
    }
    if (target.side === 'enemy') {
      state.forecast = { attackerId: unit.id, defenderId: target.id };
      hooks.redraw();
      return true;
    }
    return false;
  }

  function clickTile(x, y) {
    if (state.phase !== 'player' || state.forecast) return;
    state.cursor = { x, y };
    state.banner = null;
    const clicked = unitAtTile(state, x, y);
    const unit = selected();

    // A moved unit awaiting orders: target, wait (click self), or undo.
    if (unit && state.pendingId === unit.id) {
      if (clicked && targetsFrom(state, unit).some((t) => t.id === clicked.id))
        return tryTarget(unit, clicked);
      if (clicked?.id === unit.id) { finishAction(state, unit); return hooks.redraw(); }
      return hooks.redraw();
    }

    // A fresh unit is selected: attack in place, move, or switch selection.
    if (unit && unit.side === 'player' && !unit.acted) {
      if (clicked && clicked.id !== unit.id
        && targetsFrom(state, unit).some((t) => t.id === clicked.id))
        return tryTarget(unit, clicked);
      if (reachableTiles(state, unit).has(`${x},${y}`) && (x !== unit.x || y !== unit.y)) {
        state.undo = { unitId: unit.id, x: unit.x, y: unit.y };
        unit.x = x; unit.y = y;
        state.pendingId = unit.id;
        // Nothing to hit and nothing to mend: the move is the whole action.
        if (targetsFrom(state, unit).length === 0) finishAction(state, unit);
        return hooks.redraw();
      }
    }

    if (clicked) selectUnit(clicked);
    else state.selectedId = null;
    hooks.redraw();
  }

  function cancel() {
    if (state.forecast) { state.forecast = null; return hooks.redraw(); }
    const unit = selected();
    if (unit && state.pendingId === unit.id && state.undo) {
      unit.x = state.undo.x; unit.y = state.undo.y;
      state.pendingId = null; state.undo = null;
      return hooks.redraw();
    }
    state.selectedId = null;
    hooks.redraw();
  }

  function confirmAttack() {
    if (!state.forecast) return;
    const attacker = unitById(state, state.forecast.attackerId);
    const defender = unitById(state, state.forecast.defenderId);
    state.forecast = null;
    if (attacker?.alive && defender?.alive) resolveCombat(state, attacker, defender);
    hooks.redraw();
  }

  function onClick(event) {
    const button = event.target.closest('[data-action]');
    if (button && !button.disabled) {
      const action = button.dataset.action;
      if (action === 'end-turn') hooks.endPlayerTurn();
      else if (action === 'restart') hooks.restart();
      else if (action === 'confirm-attack') confirmAttack();
      else if (action === 'cancel') cancel();
      else if (action === 'wait') {
        const unit = selected();
        if (unit && state.pendingId === unit.id) { finishAction(state, unit); hooks.redraw(); }
      }
      return;
    }
    const tile = event.target.closest('.tile');
    if (tile) clickTile(Number(tile.dataset.x), Number(tile.dataset.y));
  }

  function onKey(event) {
    const key = event.key.toLowerCase();
    const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    if (moves[key]) {
      event.preventDefault();
      state.cursor.x = Math.max(0, Math.min(MAP_WIDTH - 1, state.cursor.x + moves[key][0]));
      state.cursor.y = Math.max(0, Math.min(MAP_HEIGHT - 1, state.cursor.y + moves[key][1]));
      hooks.redraw();
    } else if (key === 'enter' || key === ' ') {
      event.preventDefault();
      if (state.forecast) confirmAttack();
      else clickTile(state.cursor.x, state.cursor.y);
    } else if (key === 'escape') cancel();
    else if (key === 'e' && state.phase === 'player' && !state.forecast) hooks.endPlayerTurn();
    else if (key === 'r') hooks.restart();
    else if (key === 'tab') {
      event.preventDefault();
      const ready = state.units.filter((u) => u.alive && u.side === 'player' && !u.acted);
      if (ready.length) {
        const next = ready[(ready.findIndex((u) => u.id === state.selectedId) + 1) % ready.length];
        selectUnit(next);
        hooks.redraw();
      }
    }
  }

  return { onClick, onKey, clickTile };
}
