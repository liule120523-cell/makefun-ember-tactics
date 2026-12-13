// Ember Banner Tactics — static data: the map, terrain rules, and both rosters.
// Everything the rules and the renderer need to agree on lives here, so a
// balance tweak is a one-line edit and no other file hard-codes a stat.

export const MAP_WIDTH = 12;
export const MAP_HEIGHT = 9;

// One character per tile. The river (~~) splits the field; the only crossing
// is the bridge (B) on the middle road, which is where the battle is decided.
export const MAP_ROWS = [
  '....F....F..',
  '.F.....~~.H.',
  '..H..F.~~...',
  '....F..~~.F.',
  '.T.....B..T.',
  '....F..~~...',
  '.F....F~~.H.',
  '..H....~~.F.',
  '....F...F...',
];

// cost: movement points to enter (Infinity = impassable).
// def / avoid: bonuses for a unit standing there. heal: HP restored each turn.
// rangeBonus: extra maximum weapon range (the hill archer's friend).
export const TERRAIN = {
  '.': { name: 'Plain',  cost: 1,        def: 0, avoid: 0,  heal: 0, rangeBonus: 0, glyph: '' },
  'F': { name: 'Forest', cost: 2,        def: 1, avoid: 20, heal: 0, rangeBonus: 0, glyph: '♣' },
  'H': { name: 'Hill',   cost: 2,        def: 1, avoid: 10, heal: 0, rangeBonus: 1, glyph: '▲' },
  '~': { name: 'River',  cost: Infinity, def: 0, avoid: 0,  heal: 0, rangeBonus: 0, glyph: '≈' },
  'B': { name: 'Bridge', cost: 1,        def: 0, avoid: 0,  heal: 0, rangeBonus: 0, glyph: '═' },
  'T': { name: 'Fort',   cost: 1,        def: 2, avoid: 20, heal: 4, rangeBonus: 0, glyph: '♜' },
};

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return null;
  return TERRAIN[MAP_ROWS[y][x]];
}

// Unit classes: move = movement points, range = [min, max] attack distance,
// hit = base accuracy %, crit = critical chance % (triple damage).
export const CLASSES = {
  lord:    { title: 'Lord',    glyph: '⚔', move: 5, range: [1, 1], hit: 92, crit: 10, weapon: 'Ember Blade' },
  cavalry: { title: 'Cavalry', glyph: '♞', move: 7, range: [1, 1], hit: 88, crit: 5,  weapon: 'Lance' },
  archer:  { title: 'Archer',  glyph: '➶', move: 5, range: [2, 3], hit: 90, crit: 8,  weapon: 'Longbow' },
  mage:    { title: 'Mage',    glyph: '✦', move: 5, range: [1, 2], hit: 86, crit: 12, weapon: 'Cinder Tome' },
  cleric:  { title: 'Cleric',  glyph: '✚', move: 5, range: [1, 1], hit: 80, crit: 0,  weapon: 'Mend Staff', heals: 12 },
  soldier: { title: 'Soldier', glyph: '♟', move: 5, range: [1, 1], hit: 85, crit: 3,  weapon: 'Iron Spear' },
  brigand: { title: 'Brigand', glyph: '⚒', move: 5, range: [1, 1], hit: 78, crit: 8,  weapon: 'War Axe' },
  warlord: { title: 'Warlord', glyph: '♜', move: 5, range: [1, 2], hit: 90, crit: 10, weapon: 'Ashen Brand' },
};

// The Ember Banner (player, west bank) against the Ashen Company (east bank).
// spd only orders the turn-order sidebar; phases still alternate by army.
export const ROSTER = [
  { id: 'rowan', side: 'player', cls: 'lord',    name: 'Rowan',  x: 1, y: 4, hp: 30, atk: 11, def: 6, spd: 9,  lord: true },
  { id: 'mira',  side: 'player', cls: 'cavalry', name: 'Mira',   x: 1, y: 2, hp: 26, atk: 10, def: 5, spd: 11 },
  { id: 'tal',   side: 'player', cls: 'archer',  name: 'Tal',    x: 2, y: 5, hp: 21, atk: 10, def: 3, spd: 10 },
  { id: 'soren', side: 'player', cls: 'mage',    name: 'Soren',  x: 1, y: 6, hp: 20, atk: 12, def: 2, spd: 8 },
  { id: 'bea',   side: 'player', cls: 'cleric',  name: 'Bea',    x: 2, y: 3, hp: 22, atk: 6,  def: 3, spd: 7 },

  { id: 'vex',   side: 'enemy', cls: 'warlord', name: 'Vex',    x: 10, y: 4, hp: 34, atk: 12, def: 6, spd: 9, boss: true },
  { id: 'gar',   side: 'enemy', cls: 'brigand', name: 'Gar',    x: 9,  y: 2, hp: 27, atk: 11, def: 4, spd: 6 },
  { id: 'nyx',   side: 'enemy', cls: 'archer',  name: 'Nyx',    x: 10, y: 1, hp: 21, atk: 10, def: 3, spd: 10 },
  { id: 'pyre',  side: 'enemy', cls: 'mage',    name: 'Pyre',   x: 9,  y: 6, hp: 20, atk: 12, def: 2, spd: 8 },
  { id: 'dain',  side: 'enemy', cls: 'cavalry', name: 'Dain',   x: 9,  y: 4, hp: 26, atk: 10, def: 5, spd: 11 },
  { id: 'oss',   side: 'enemy', cls: 'soldier', name: 'Oss',    x: 8,  y: 0, hp: 25, atk: 9,  def: 5, spd: 5 },
  { id: 'ruk',   side: 'enemy', cls: 'soldier', name: 'Ruk',    x: 8,  y: 8, hp: 25, atk: 9,  def: 5, spd: 5 },
];

export const OBJECTIVE = 'Rout the Ashen Company — defeat all 7 enemies east of the river. If Lord Rowan falls, the banner falls.';
