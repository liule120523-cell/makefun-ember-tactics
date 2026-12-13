// Ember Banner Tactics — every pixel of the DOM board and sidebar.
// renderBattle(state, ui) rebuilds the view from world state: the 12x9 grid
// with terrain glyphs, blue move range and red threat range overlays, unit
// tokens with HP bars, the turn-order list, the selected unit's card, the
// combat forecast popup, and the phase / victory / defeat banner.

import { CLASSES, MAP_HEIGHT, MAP_ROWS, MAP_WIDTH, OBJECTIVE, terrainAt } from './data.js';
import {
  forecastCombat, livingUnits, reachableTiles, targetsFrom, threatTiles, unitAtTile, unitById,
} from './world.js';

const TERRAIN_CLASS = { '.': 'plain', F: 'forest', H: 'hill', '~': 'river', B: 'bridge', T: 'fort' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function tileOverlays(state) {
  // Returns Map<"x,y", Set<class>> for move / threat / target highlights.
  const overlays = new Map();
  const add = (x, y, cls) => {
    const key = `${x},${y}`;
    if (!overlays.has(key)) overlays.set(key, new Set());
    overlays.get(key).add(cls);
  };
  const selected = state.selectedId ? unitById(state, state.selectedId) : null;
  if (selected?.alive && (state.phase === 'player' || state.phase === 'enemy')) {
    if (state.pendingId === selected.id) {
      // Already moved: only the tiles it can strike from here stay lit.
      for (const t of targetsFrom(state, selected)) add(t.x, t.y, 'target');
    } else if (!selected.acted || state.phase === 'enemy') {
      const reachable = reachableTiles(state, selected);
      for (const t of reachable.values()) add(t.x, t.y, 'move');
      // Red is only the reach beyond where the unit can stand, so the two
      // ranges stay readable as distinct colours instead of blending.
      for (const t of threatTiles(state, selected).values())
        if (!reachable.has(`${t.x},${t.y}`)) add(t.x, t.y, 'threat');
      for (const t of targetsFrom(state, selected)) add(t.x, t.y, 'target');
    }
  }
  if (state.forecast) {
    const defender = unitById(state, state.forecast.defenderId);
    if (defender) add(defender.x, defender.y, 'target');
  }
  return overlays;
}

function unitToken(unit, state) {
  const cls = CLASSES[unit.cls];
  const pct = Math.max(0, Math.round((unit.hp / unit.maxHp) * 100));
  const fill = pct <= 30 ? 'critical' : pct <= 55 ? 'low' : '';
  const classes = ['unit', unit.side,
    unit.acted && state.phase !== 'won' ? 'acted' : '',
    state.selectedId === unit.id ? 'selected' : ''].join(' ');
  return `<div class="${classes}" title="${esc(unit.name)} — ${cls.title}, ${unit.hp}/${unit.maxHp} HP">`
    + (unit.lord || unit.boss ? '<span class="crown">♛</span>' : '')
    + `<span class="icon">${cls.glyph}</span><span class="uname">${esc(unit.name)}</span>`
    + `<span class="hpnum">${unit.hp}</span>`
    + `<span class="hpbar"><span class="hpfill ${fill}" style="display:block;width:${pct}%"></span></span></div>`;
}

function boardHtml(state) {
  const overlays = tileOverlays(state);
  let html = '';
  for (let y = 0; y < MAP_HEIGHT; y++)
    for (let x = 0; x < MAP_WIDTH; x++) {
      const ch = MAP_ROWS[y][x];
      const terrain = terrainAt(x, y);
      const classes = ['tile', `t-${TERRAIN_CLASS[ch]}`,
        ch === '.' && (x + y) % 2 ? 'alt' : '',
        ...(overlays.get(`${x},${y}`) ?? []),
        state.cursor.x === x && state.cursor.y === y ? 'cursor' : ''].join(' ');
      const unit = unitAtTile(state, x, y);
      html += `<div class="${classes}" data-x="${x}" data-y="${y}" `
        + `title="${terrain.name}${terrain.def ? ` · +${terrain.def} DEF` : ''}`
        + `${terrain.avoid ? ` · +${terrain.avoid} avoid` : ''}`
        + `${terrain.heal ? ` · heals ${terrain.heal}/turn` : ''}`
        + `${terrain.rangeBonus ? ' · +1 max range' : ''}">`
        + (terrain.glyph ? `<span class="glyph">${terrain.glyph}</span>` : '')
        + (unit ? unitToken(unit, state) : '')
        + '</div>';
    }
  return html;
}

function turnOrderHtml(state) {
  const ordered = [...state.units].sort((a, b) => b.spd - a.spd || a.name.localeCompare(b.name));
  return ordered.map((u) => {
    const classes = ['order-row', u.side,
      state.phase === u.side ? 'active-side' : '',
      u.acted && u.alive ? 'acted' : '', u.alive ? '' : 'dead',
      state.selectedId === u.id ? 'selected' : ''].join(' ');
    return `<div class="${classes}"><span class="dot"></span>`
      + `<span class="who">${CLASSES[u.cls].glyph} ${esc(u.name)}${u.lord ? ' ♛' : ''}</span>`
      + `<span>${u.alive ? `${u.hp}/${u.maxHp}` : 'fallen'}</span>`
      + `<span class="spd">SPD ${u.spd}</span></div>`;
  }).join('');
}

function unitCardHtml(state) {
  const unit = state.selectedId ? unitById(state, state.selectedId)
    : unitAtTile(state, state.cursor.x, state.cursor.y);
  if (!unit) {
    const terrain = terrainAt(state.cursor.x, state.cursor.y);
    return `<div class="card-head"><span class="card-name">${terrain.name}</span></div>`
      + `<div class="hint">${terrain.cost === Infinity ? 'Impassable — the bridge is the only crossing.'
        : `Move cost ${terrain.cost}${terrain.def ? ` · +${terrain.def} DEF` : ''}`
        + `${terrain.avoid ? ` · +${terrain.avoid} avoid` : ''}`
        + `${terrain.heal ? ` · heals ${terrain.heal} HP each turn` : ''}`
        + `${terrain.rangeBonus ? ' · +1 maximum weapon range' : ''}.`}</div>`
      + '<div class="hint">Select a blue banner unit to see its move (blue) and threat (red) range.</div>';
  }
  const cls = CLASSES[unit.cls];
  const [min, max] = cls.range;
  const hint = state.phase !== 'player' || unit.side !== 'player' ? ''
    : state.pendingId === unit.id
      ? (cls.heals ? 'Click a wounded ally to mend, or Wait.' : 'Click a gold-ringed enemy to attack, or Wait. Esc undoes the move.')
      : unit.acted ? 'Already acted this turn.'
      : 'Click a blue tile to move — red tiles are in weapon reach.';
  return `<div class="card-head"><span class="card-name">${cls.glyph} ${esc(unit.name)}</span>`
    + `<span class="card-class">${cls.title}${unit.lord ? ' ♛' : unit.boss ? ' · Boss ♛' : ''} · ${cls.weapon}</span>`
    + `<span class="card-hp">${unit.hp}/${unit.maxHp} HP</span></div>`
    + `<table><tr><td class="k">ATK</td><td>${unit.atk}</td><td class="k">DEF</td><td>${unit.def}</td>`
    + `<td class="k">MOVE</td><td>${cls.move}</td><td class="k">RANGE</td><td>${min}–${max}</td></tr>`
    + `<tr><td class="k">HIT</td><td>${cls.hit}%</td><td class="k">CRIT</td><td>${cls.crit}%</td>`
    + `<td class="k">SPD</td><td>${unit.spd}</td><td class="k">GROUND</td><td>${terrainAt(unit.x, unit.y).name}</td></tr></table>`
    + (hint ? `<div class="hint">${hint}</div>` : '');
}

function forecastHtml(state) {
  if (!state.forecast) return '';
  const attacker = unitById(state, state.forecast.attackerId);
  const defender = unitById(state, state.forecast.defenderId);
  if (!attacker || !defender) return '';
  const f = forecastCombat(state, attacker, defender);
  const row = (label, a, d) => `<tr><td>${a}</td><td class="k">${label}</td><td>${d}</td></tr>`;
  return `<section class="panel" id="forecast"><h2>⚔ COMBAT FORECAST</h2><table>`
    + `<tr><th>${esc(attacker.name)}</th><th></th><th>${esc(defender.name)}</th></tr>`
    + row('HP', attacker.hp, defender.hp)
    + row('DMG', f.attack.damage, f.counter ? f.counter.damage : '—')
    + row('HIT', `${f.attack.hit}%`, f.counter ? `${f.counter.hit}%` : 'no counter')
    + row('CRIT', `${f.attack.crit}%`, f.counter ? `${f.counter.crit}%` : '—')
    + (f.defenderDies ? '<tr><td></td><td class="lethal">LETHAL</td><td></td></tr>' : '')
    + '</table></section>';
}

function bannerHtml(state) {
  if (state.phase === 'won')
    return `<div id="banner">VICTORY!<small>The Ashen Company is routed in ${state.turn} turns · `
      + `${livingUnits(state, 'player').length} of 5 banner units standing · ${state.stats.damageDealt} damage dealt</small></div>`;
  if (state.phase === 'lost')
    return `<div id="banner">DEFEAT<small>Lord Rowan has fallen on turn ${state.turn} — press R to raise the banner again</small></div>`;
  if (state.banner)
    return `<div id="banner">${esc(state.banner)}<small>${state.phase === 'enemy'
      ? 'The Ashen Company advances…' : 'Blue = move · Red = weapon reach · gold ring = target'}</small></div>`;
  return '';
}

export function renderBattle(root, state) {
  const playerTurn = state.phase === 'player';
  const remaining = livingUnits(state, 'player').filter((u) => !u.acted).length;
  const badge = state.phase === 'won' ? 'VICTORY' : state.phase === 'lost' ? 'DEFEAT'
    : `Turn ${state.turn} · ${playerTurn ? 'PLAYER PHASE' : 'ENEMY PHASE'}`;
  root.innerHTML = `
  <header>
    <h1><span class="flame">♨</span> Ember Banner Tactics</h1>
    <div id="objective">${OBJECTIVE}</div>
    <div id="turn-badge" class="${playerTurn ? '' : 'enemy'}">${badge}</div>
  </header>
  <div id="layout">
    <div id="board-wrap">
      <div id="board">${boardHtml(state)}</div>
      ${bannerHtml(state)}
      <div class="legend">
        <span><i class="sw-move"></i>Move</span><span><i class="sw-threat"></i>Threat</span>
        <span><i class="sw-forest"></i>Forest +DEF/avoid</span><span><i class="sw-hill"></i>Hill +1 range</span>
        <span><i class="sw-fort"></i>Fort heals</span><span><i class="sw-river"></i>River — bridge only</span>
      </div>
    </div>
    <aside id="sidebar">
      <section class="panel"><h2>TURN ORDER · by SPD</h2><div id="turn-order">${turnOrderHtml(state)}</div></section>
      <section class="panel" id="unit-card">${unitCardHtml(state)}</section>
      ${forecastHtml(state)}
      <section class="panel" id="log">${state.log.slice(-8).map((l) => `<div>${esc(l)}</div>`).join('')}</section>
      <div id="controls">
        ${state.forecast
          ? '<button class="primary" data-action="confirm-attack">⚔ Attack!</button><button data-action="cancel">Back</button>'
          : `<button class="primary" data-action="end-turn" ${playerTurn ? '' : 'disabled'}>End Turn ▸ (${remaining} ready)</button>`
            + `<button data-action="wait" ${state.pendingId ? '' : 'disabled'}>Wait</button>`
            + '<button data-action="restart">↻ Restart</button>'}
      </div>
      <div id="help">Click unit → blue tile → gold target · Arrows/WASD cursor · Enter select · E end turn · Esc back · R restart</div>
    </aside>
  </div>`;
}
