// Ember Banner Tactics — all state and rules, with no DOM in sight.
// Movement is a Dijkstra flood over terrain costs; combat is forecast first
// (damage / hit / crit / counter) and only then rolled; the enemy AI marches
// on the nearest banner unit and strikes when it can. main.js wires this to
// the renderer and input, and shots.js stages scenes from the same state.

import { CLASSES, MAP_HEIGHT, MAP_WIDTH, ROSTER, terrainAt } from './data.js';

export function createBattle(seed = 1) {
  let s = seed >>> 0 || 1;
  const rng = () => { // mulberry32: a seed replays the same battle
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    rng,
    turn: 1,
    phase: 'player', // 'player' | 'enemy' | 'won' | 'lost'
    units: ROSTER.map((u) => ({ ...u, maxHp: u.hp, acted: false, alive: true })),
    selectedId: null,
    cursor: { x: 1, y: 4 },
    // After a unit moves it may still attack/heal/wait: pendingId holds it,
    // and undo restores the pre-move tile if the player backs out.
    pendingId: null,
    undo: null,
    forecast: null, // { attackerId, defenderId } while the popup is open
    banner: null,   // big phase / result announcement text
    log: ['Turn 1 — Player phase. Hold the bridge, break the Ashen Company.'],
    stats: { kills: 0, losses: 0, damageDealt: 0 },
  };
}

export const unitById = (state, id) => state.units.find((u) => u.id === id);
export const livingUnits = (state, side) =>
  state.units.filter((u) => u.alive && (!side || u.side === side));
export const unitAtTile = (state, x, y) =>
  state.units.find((u) => u.alive && u.x === x && u.y === y);
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
const tileKey = (x, y) => `${x},${y}`;

// Tiles a unit can end its move on, with the path cost of each. Enemies block
// passage entirely; allies may be passed through but not stood upon.
export function reachableTiles(state, unit) {
  const budget = CLASSES[unit.cls].move;
  const best = new Map([[tileKey(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(tileKey(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      const terrain = terrainAt(x, y);
      if (!terrain || terrain.cost === Infinity) continue;
      const occupant = unitAtTile(state, x, y);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + terrain.cost;
      if (cost > budget || cost >= (best.get(tileKey(x, y)) ?? Infinity)) continue;
      best.set(tileKey(x, y), cost);
      queue.push({ x, y, cost });
    }
  }
  const tiles = new Map();
  for (const [key, cost] of best) {
    const [x, y] = key.split(',').map(Number);
    const occupant = unitAtTile(state, x, y);
    if (!occupant || occupant.id === unit.id) tiles.set(key, { x, y, cost });
  }
  return tiles;
}

// Weapon reach from a tile; hills stretch maximum range by one.
export function attackRangeAt(unit, x, y) {
  const [min, max] = CLASSES[unit.cls].range;
  return [min, max + (terrainAt(x, y)?.rangeBonus ?? 0)];
}

export function tilesInRange(unit, x, y) {
  const [min, max] = attackRangeAt(unit, x, y);
  const tiles = [];
  for (let ty = 0; ty < MAP_HEIGHT; ty++)
    for (let tx = 0; tx < MAP_WIDTH; tx++) {
      const d = manhattan(x, y, tx, ty);
      if (d >= min && d <= max) tiles.push({ x: tx, y: ty });
    }
  return tiles;
}

// Red danger/threat overlay: every tile the unit could strike this turn,
// from any tile it can reach. Blue is where it can stand, red is what it
// threatens — the two colours the whole game is read by.
export function threatTiles(state, unit) {
  const red = new Map();
  for (const tile of reachableTiles(state, unit).values())
    for (const t of tilesInRange(unit, tile.x, tile.y))
      red.set(tileKey(t.x, t.y), t);
  return red;
}

// Enemies (or, for a cleric, wounded allies) the unit can act on from here.
export function targetsFrom(state, unit, x = unit.x, y = unit.y) {
  const [min, max] = attackRangeAt(unit, x, y);
  const heals = CLASSES[unit.cls].heals;
  return livingUnits(state).filter((other) => {
    if (other.id === unit.id) return false;
    const d = manhattan(x, y, other.x, other.y);
    if (heals && other.side === unit.side) return d === 1 && other.hp < other.maxHp;
    return other.side !== unit.side && d >= min && d <= max;
  });
}

function strikeNumbers(state, attacker, defender) {
  const ground = terrainAt(defender.x, defender.y);
  return {
    damage: Math.max(1, attacker.atk - defender.def - ground.def),
    hit: Math.max(5, Math.min(100, CLASSES[attacker.cls].hit - ground.avoid)),
    crit: CLASSES[attacker.cls].crit,
  };
}

// The forecast popup's numbers, computed before anything is rolled: the
// attack, and the counter if the defender survives and can reach back.
export function forecastCombat(state, attacker, defender) {
  const attack = strikeNumbers(state, attacker, defender);
  const [min, max] = attackRangeAt(defender, defender.x, defender.y);
  const dist = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  const canCounter = !CLASSES[defender.cls].heals && dist >= min && dist <= max;
  return {
    attacker, defender, attack,
    counter: canCounter ? strikeNumbers(state, defender, attacker) : null,
    defenderDies: attack.damage >= defender.hp,
  };
}

function applyStrike(state, attacker, defender, numbers, label) {
  if (state.rng() * 100 >= numbers.hit) {
    pushLog(state, `${attacker.name}'s ${label} misses ${defender.name}!`);
    return;
  }
  const crit = state.rng() * 100 < numbers.crit;
  const damage = numbers.damage * (crit ? 3 : 1);
  defender.hp = Math.max(0, defender.hp - damage);
  if (attacker.side === 'player') state.stats.damageDealt += damage;
  pushLog(state, `${attacker.name} ${label}s ${defender.name} for ${damage}${crit ? ' — CRITICAL!' : ''}` +
    (defender.hp === 0 ? ` ${defender.name} falls!` : ` (${defender.hp}/${defender.maxHp} HP)`));
  if (defender.hp === 0 && defender.alive) {
    defender.alive = false;
    if (defender.side === 'enemy') state.stats.kills++;
    else state.stats.losses++;
  }
}

export function resolveCombat(state, attacker, defender) {
  const forecast = forecastCombat(state, attacker, defender);
  applyStrike(state, attacker, defender, forecast.attack, 'strike');
  if (defender.alive && forecast.counter)
    applyStrike(state, defender, attacker, forecast.counter, 'counter');
  finishAction(state, attacker);
  checkBattleEnd(state);
}

export function resolveHeal(state, cleric, ally) {
  const amount = Math.min(CLASSES[cleric.cls].heals, ally.maxHp - ally.hp);
  ally.hp += amount;
  pushLog(state, `${cleric.name} mends ${ally.name} for ${amount} HP (${ally.hp}/${ally.maxHp}).`);
  finishAction(state, cleric);
}

export function finishAction(state, unit) {
  unit.acted = true;
  state.selectedId = null;
  state.pendingId = null;
  state.undo = null;
  state.forecast = null;
}

export function checkBattleEnd(state) {
  const lord = state.units.find((u) => u.lord);
  if (!lord.alive) {
    state.phase = 'lost';
    state.banner = 'DEFEAT — the Ember Banner has fallen';
    pushLog(state, 'Lord Rowan has fallen. The banner is lost.');
  } else if (livingUnits(state, 'enemy').length === 0) {
    state.phase = 'won';
    state.banner = 'VICTORY — the Ashen Company is routed!';
    pushLog(state, `Victory on turn ${state.turn}! The bridge is ours.`);
  }
  return state.phase === 'won' || state.phase === 'lost';
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

// ---- Phase flow -----------------------------------------------------------

export function beginPhase(state, side) {
  state.phase = side;
  state.selectedId = null;
  state.pendingId = null;
  state.forecast = null;
  state.banner = side === 'player' ? `Turn ${state.turn} — PLAYER PHASE` : `Turn ${state.turn} — ENEMY PHASE`;
  for (const unit of livingUnits(state, side)) {
    unit.acted = false;
    const heal = terrainAt(unit.x, unit.y).heal;
    if (heal && unit.hp < unit.maxHp) {
      unit.hp = Math.min(unit.maxHp, unit.hp + heal);
      pushLog(state, `${unit.name} recovers ${heal} HP in the fort.`);
    }
  }
  pushLog(state, `— Turn ${state.turn}, ${side} phase —`);
}

// One enemy activation: strike the weakest reachable target if possible,
// otherwise march toward the nearest banner unit (lord preferred on ties)
// and strike after moving if the march brings someone into range.
export function planEnemyMove(state, unit) {
  const foes = livingUnits(state, 'player');
  const reachable = reachableTiles(state, unit);
  let best = null;
  for (const tile of reachable.values()) {
    const targets = targetsFrom(state, unit, tile.x, tile.y)
      .filter((t) => t.side === 'player');
    const nearest = Math.min(...foes.map((f) => manhattan(tile.x, tile.y, f.x, f.y)));
    // Prefer a tile that can attack (weakest target, lord first), then the
    // tile that closes the most distance, then defensive ground.
    const prey = targets.sort((a, b) =>
      (b.lord ? 1 : 0) - (a.lord ? 1 : 0) || a.hp - b.hp)[0] ?? null;
    const score = (prey ? 1000 + (prey.lord ? 200 : 0) + (40 - prey.hp) : 0)
      - nearest * 10 + terrainAt(tile.x, tile.y).def * 3 - tile.cost * 0.1;
    if (!best || score > best.score) best = { tile, prey, score };
  }
  return best;
}

export function activateEnemy(state, unit) {
  const plan = planEnemyMove(state, unit);
  if (plan.tile.x !== unit.x || plan.tile.y !== unit.y) {
    unit.x = plan.tile.x;
    unit.y = plan.tile.y;
  }
  state.selectedId = unit.id;
  state.cursor = { x: unit.x, y: unit.y };
  if (plan.prey && plan.prey.alive) resolveCombat(state, unit, plan.prey);
  else finishAction(state, unit);
  state.selectedId = unit.id; // keep the mover lit for the phase display
}
