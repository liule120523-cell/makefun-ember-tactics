// Ember Banner Tactics — deterministic screenshot scenes (?shot=cover|combat|
// enemy|victory, ?scene= works too). Each scene is real world state staged
// mid-battle — units moved, HP spent, a forecast opened — then rendered by
// the same renderer the player sees. Nothing is composited or retouched.

import { beginPhase, pushLog, unitById } from './world.js';

function place(state, id, x, y, hp, acted = false) {
  const unit = unitById(state, id);
  unit.x = x; unit.y = y;
  if (hp !== undefined) unit.hp = hp;
  unit.acted = acted;
  return unit;
}

function midBattle(state) {
  // Turn 3 at the bridge: Mira holds the crossing, Tal snipes from the hill,
  // both armies are bloodied and the Ashen Company is pressing in.
  state.turn = 3;
  place(state, 'rowan', 5, 4, 24);
  place(state, 'mira', 7, 4, 19);          // on the bridge
  place(state, 'tal', 2, 7, 21);           // hill: range stretches to 4
  place(state, 'soren', 4, 6, 16);
  place(state, 'bea', 4, 3, 22);
  place(state, 'vex', 10, 4, 34);
  place(state, 'gar', 8, 3, 18);
  place(state, 'nyx', 10, 1, 15);
  place(state, 'pyre', 9, 6, 20);
  place(state, 'dain', 8, 5, 21);
  place(state, 'oss', 8, 1, 25);
  place(state, 'ruk', 8, 7, 13);
  state.log = [
    'Turn 2 — Mira charges onto the bridge and lances Dain for 6.',
    'Nyx snipes Rowan from the far bank for 5.',
    'Soren\'s cinder bolt scorches Gar for 9 — CRITICAL!',
    'Bea mends Mira for 7 HP (19/26).',
    '— Turn 3, player phase —',
  ];
  state.stats = { kills: 0, losses: 0, damageDealt: 31 };
}

export function stageShot(state, shot) {
  if (shot === 'cover') {
    midBattle(state);
    state.phase = 'player';
    state.banner = null;
    state.selectedId = 'rowan'; // lord's blue move range, red threat reaching the bridge
    state.cursor = { x: 5, y: 4 };
  } else if (shot === 'combat') {
    midBattle(state);
    place(state, 'tal', 6, 6, 17);
    place(state, 'soren', 6, 5, 16, true);
    state.phase = 'player';
    state.banner = null;
    state.selectedId = 'tal';
    state.cursor = { x: 8, y: 5 };
    state.forecast = { attackerId: 'tal', defenderId: 'dain' }; // longbow, no counter
    pushLog(state, 'Tal draws on Dain across the river…');
  } else if (shot === 'enemy') {
    midBattle(state);
    place(state, 'rowan', 6, 4, 18, true);
    place(state, 'mira', 7, 4, 12, true);
    place(state, 'gar', 8, 4, 18);
    state.phase = 'enemy';
    state.banner = 'Turn 3 — ENEMY PHASE';
    state.selectedId = 'gar'; // his move + threat range, about to strike Mira
    state.cursor = { x: 8, y: 4 };
    pushLog(state, '— Turn 3, enemy phase —');
    pushLog(state, 'Gar hefts his war axe and eyes the bridge…');
  } else if (shot === 'victory') {
    state.turn = 6;
    place(state, 'rowan', 9, 4, 14);
    place(state, 'mira', 8, 5, 9);
    place(state, 'tal', 6, 6, 17);
    place(state, 'soren', 7, 4, 11);
    place(state, 'bea', 8, 3, 22);
    for (const id of ['vex', 'gar', 'nyx', 'pyre', 'dain', 'oss', 'ruk']) {
      const enemy = unitById(state, id);
      enemy.hp = 0; enemy.alive = false;
    }
    state.phase = 'won';
    state.selectedId = 'rowan';
    state.cursor = { x: 9, y: 4 };
    state.stats = { kills: 7, losses: 0, damageDealt: 148 };
    state.log = [
      'Mira lances Pyre for 8. Pyre falls!',
      'Tal\'s longbow drops Nyx for 7. Nyx falls!',
      'Rowan strikes Vex for 7 — CRITICAL! Vex falls!',
      'Victory on turn 6! The bridge is ours.',
    ];
  } else {
    return false;
  }
  return true;
}

export { beginPhase };
