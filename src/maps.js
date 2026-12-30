import { OUTDOOR_COLS, OUTDOOR_ROWS, INDOOR_COLS, INDOOR_ROWS } from './config.js';

export const COTTAGE_RECT = { x: 6, y: 1, w: 4, h: 4 }; // (6..9, 1..4)
export const DOOR_TRIGGER_TILES = [
  { x: 7, y: 4 },
  { x: 8, y: 4 },
  { x: 7, y: 5 },
  { x: 8, y: 5 },
];
export const OUTDOOR_DOORSTEP = { x: 7, y: 5 };

export const WELL_TILE = { x: 4, y: 5 };
export const SHIPPING_BIN_TILE = { x: 10, y: 5 };
export const SIGNPOST_TILE = { x: 11, y: 5 };

export const COOP_TILE = { x: 2, y: 4 };
export const COOP_EGG_TILES = [
  { x: 2, y: 5 },
  { x: 3, y: 5 },
];

export const PIER_TILES = [
  { x: 14, y: 11 },
  { x: 15, y: 11 },
];
export const FISH_SPOT_TILE = { x: 15, y: 11 };
export const BOAT_TILE = { x: 16, y: 6 };
export const BEACH_SPAWN_ROWS = [6, 7, 8, 9, 10, 12, 13, 14, 15, 16];

export function isPierTile(x, y) {
  return PIER_TILES.some((t) => t.x === x && t.y === y);
}

export const INDOOR_EXIT_TILE = { x: 5, y: 8 };
export const INDOOR_SPAWN_TILE = { x: 5, y: 7 };

// Decorative trees & fixed landmarks outdoors (never walkable, never decoratable)
export const OUTDOOR_TREES = [
  { x: 2, y: 2, sprite: 'tree_cherry' },
  { x: 12, y: 2, sprite: 'tree_apple' },
  { x: 1, y: 7, sprite: 'tree_oak' },
  { x: 13, y: 14, sprite: 'tree_cherry' },
  { x: 1, y: 16, sprite: 'tree_apple' },
];

export const OUTDOOR_STATIC_PROPS = [
  { x: 1, y: 11, sprite: 'prop_lily_pond', w: 54, h: 46, solid: true, layer: 'floor' },
  { x: 11, y: 3, sprite: 'prop_sunflowers', w: 48, h: 46, solid: true, layer: 'entity' },
  { x: 5, y: 3, sprite: 'prop_red_rose_bush', w: 36, h: 36, solid: true, layer: 'entity' },
  { x: 12, y: 7, sprite: 'prop_lavender', w: 42, h: 40, solid: true, layer: 'entity' },
  { x: 1, y: 14, sprite: 'prop_flower_wheelbarrow', w: 46, h: 40, solid: true, layer: 'entity' },
];

export const PATH_STONES = [
  { x: 7, y: 5 },
  { x: 8, y: 5 },
  { x: 7, y: 6 },
  { x: 8, y: 6 },
  { x: 7, y: 7 },
  { x: 7, y: 8 },
];

export const INITIAL_TILLED_TILES = [
  { x: 6, y: 9 },
  { x: 7, y: 9 },
  { x: 8, y: 9 },
  { x: 6, y: 10 },
  { x: 7, y: 10 },
  { x: 8, y: 10 },
];

export const INITIAL_WEEDS = [
  { x: 4, y: 10, kind: 'tuft' },
  { x: 5, y: 12, kind: 'clover' },
  { x: 9, y: 11, kind: 'pebbles' },
  { x: 10, y: 12, kind: 'tuft' },
  { x: 3, y: 13, kind: 'pebbles' },
  { x: 8, y: 14, kind: 'tuft' },
  { x: 11, y: 9, kind: 'daisy' },
  { x: 4, y: 15, kind: 'pebbles' },
  { x: 6, y: 14, kind: 'clover' },
  { x: 10, y: 14, kind: 'tuft' },
];

export function isWaterTile(x, y) {
  return x >= 15;
}

export function isSandTile(x, y) {
  return x === 14;
}

export function isOutdoorBorder(x, y) {
  return x <= 0 || x >= OUTDOOR_COLS - 1 || y <= 0 || y >= OUTDOOR_ROWS - 1;
}

export function isInsideRect(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function isDoorTrigger(x, y) {
  return DOOR_TRIGGER_TILES.some((t) => t.x === x && t.y === y);
}

export function isOutdoorFixedSolid(x, y) {
  if (x < 0 || x >= OUTDOOR_COLS || y < 0 || y >= OUTDOOR_ROWS) return true;
  if (isOutdoorBorder(x, y)) return true;
  if (isWaterTile(x, y) && !isPierTile(x, y)) return true;
  // Upper cliff/forest margin above yard (y <= 1) except cottage front
  if (y === 0) return true;
  // Cottage footprint
  if (isInsideRect(COTTAGE_RECT, x, y)) return true;
  // Well, shipping bin, signpost & coop spot
  if (x === WELL_TILE.x && y === WELL_TILE.y) return true;
  if (x === SHIPPING_BIN_TILE.x && y === SHIPPING_BIN_TILE.y) return true;
  if (x === SIGNPOST_TILE.x && y === SIGNPOST_TILE.y) return true;
  if (x === COOP_TILE.x && y === COOP_TILE.y) return true;
  // Tree trunks
  if (OUTDOOR_TREES.some((t) => t.x === x && t.y === y)) return true;
  // Static props
  if (OUTDOOR_STATIC_PROPS.some((p) => p.solid && p.x === x && p.y === y)) return true;
  return false;
}

export function isFarmableMeadowTile(x, y) {
  if (x < 2 || x > 13 || y < 7 || y > 16) return false;
  if (isOutdoorFixedSolid(x, y)) return false;
  if (PATH_STONES.some((p) => p.x === x && p.y === y)) return false;
  return true;
}

export function isIndoorWallOrBorder(x, y) {
  if (x <= 0 || x >= INDOOR_COLS - 1) return true;
  if (y <= 1) return true; // wallpaper rows 0..1
  if (y >= INDOOR_ROWS - 1) return true; // bottom trim row 9
  return false;
}

export function getMapSize(scene) {
  return scene === 'indoor'
    ? { cols: INDOOR_COLS, rows: INDOOR_ROWS }
    : { cols: OUTDOOR_COLS, rows: OUTDOOR_ROWS };
}

/**
 * Computes the normalised Blob47 bitmask (N=1 NE=2 E=4 SE=8 S=16 SW=32 W=64 NW=128)
 * matching honeybell tiles/soil-tiles.json!
 */
export function computeBlob47Mask(hasAt, x, y) {
  const n = hasAt(x, y - 1);
  const e = hasAt(x + 1, y);
  const s = hasAt(x, y + 1);
  const w = hasAt(x - 1, y);
  const ne = n && e && hasAt(x + 1, y - 1);
  const se = s && e && hasAt(x + 1, y + 1);
  const sw = s && w && hasAt(x - 1, y + 1);
  const nw = n && w && hasAt(x - 1, y - 1);
  return (n ? 1 : 0) | (ne ? 2 : 0) | (e ? 4 : 0) | (se ? 8 : 0) | (s ? 16 : 0) | (sw ? 32 : 0) | (w ? 64 : 0) | (nw ? 128 : 0);
}

// Canonical Blob47 mask list matching honeybell soil-tiles.json (indices 0..46; 47 = plain grass)
export const BLOB47_MASKS = [
  0, 1, 4, 5, 7, 16, 17, 20, 21, 23, 28, 29, 31,
  64, 65, 68, 69, 71, 80, 81, 84, 85, 87, 92, 93, 95,
  112, 113, 116, 117, 119, 124, 125, 127,
  193, 197, 199, 209, 213, 215, 221, 223, 241, 245, 247, 253, 255,
];

const BLOB47_LOOKUP = new Map(BLOB47_MASKS.map((mask, idx) => [mask, idx]));

export function blob47MaskToIndex(mask) {
  return BLOB47_LOOKUP.has(mask) ? BLOB47_LOOKUP.get(mask) : 0;
}
