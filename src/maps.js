import { OUTDOOR_COLS, OUTDOOR_ROWS, INDOOR_COLS, INDOOR_ROWS } from './config.js';

// Core north-west farmstead coordinates kept identical so existing saves migrate 100% seamlessly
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

// Wide eastern golden coastline & ocean (x=26..27 beach, x=28..33 turquoise sea)
export const SAND_START_X = 26;
export const WATER_START_X = 28;
export const FARM_BOUNDS = { minX: 2, maxX: 24, minY: 7, maxY: 26 };

export const PIER_TILES = [
  { x: 27, y: 14 },
  { x: 28, y: 14 },
  { x: 29, y: 14 },
];
export const FISH_SPOT_TILE = { x: 29, y: 14 };
export const BOAT_TILES = [
  { x: 30, y: 7 },
  { x: 30, y: 23 },
];
export const BOAT_TILE = BOAT_TILES[0];
export const BEACH_SPAWN_ROWS = [5, 7, 9, 11, 16, 18, 20, 22, 25, 28, 30];

export function isPierTile(x, y) {
  return PIER_TILES.some((t) => t.x === x && t.y === y);
}

// Spacious 15x12 cottage interior
export const INDOOR_EXIT_TILE = { x: 7, y: 10 };
export const INDOOR_SPAWN_TILE = { x: 7, y: 9 };

// Scenic trees across north farmstead, east flower meadow, and south orchard
export const OUTDOOR_TREES = [
  // North yard
  { x: 2, y: 2, sprite: 'tree_cherry' },
  { x: 12, y: 2, sprite: 'tree_apple' },
  { x: 17, y: 3, sprite: 'tree_oak' },
  { x: 22, y: 2, sprite: 'tree_cherry' },
  // West edge
  { x: 1, y: 7, sprite: 'tree_oak' },
  { x: 1, y: 16, sprite: 'tree_apple' },
  { x: 1, y: 23, sprite: 'tree_cherry' },
  { x: 2, y: 30, sprite: 'tree_oak' },
  // East meadow & coastal grove
  { x: 24, y: 7, sprite: 'tree_apple' },
  { x: 24, y: 19, sprite: 'tree_cherry' },
  { x: 24, y: 27, sprite: 'tree_oak' },
  // South blooming orchard & park
  { x: 7, y: 29, sprite: 'tree_cherry' },
  { x: 11, y: 31, sprite: 'tree_apple' },
  { x: 16, y: 29, sprite: 'tree_cherry' },
  { x: 21, y: 31, sprite: 'tree_apple' },
  { x: 15, y: 10, sprite: 'tree_oak' },
];

export const OUTDOOR_STATIC_PROPS = [
  // Ponds
  { x: 1, y: 11, sprite: 'prop_lily_pond', w: 54, h: 46, solid: true, layer: 'floor' },
  { x: 4, y: 25, sprite: 'prop_lily_pond', w: 56, h: 48, solid: true, layer: 'floor' },
  { x: 19, y: 27, sprite: 'prop_lily_pond', w: 56, h: 48, solid: true, layer: 'floor' },
  // North yard blooms
  { x: 11, y: 3, sprite: 'prop_sunflowers', w: 48, h: 46, solid: true, layer: 'entity' },
  { x: 5, y: 3, sprite: 'prop_red_rose_bush', w: 36, h: 36, solid: true, layer: 'entity' },
  { x: 12, y: 7, sprite: 'prop_lavender', w: 42, h: 40, solid: true, layer: 'entity' },
  { x: 1, y: 14, sprite: 'prop_flower_wheelbarrow', w: 46, h: 40, solid: true, layer: 'entity' },
  // East meadow & beach walkway landmarks
  { x: 19, y: 5, sprite: 'prop_sunflowers', w: 48, h: 46, solid: true, layer: 'entity' },
  { x: 22, y: 10, sprite: 'prop_lavender', w: 44, h: 42, solid: true, layer: 'entity' },
  { x: 18, y: 13, sprite: 'prop_rose_arch', w: 50, h: 52, solid: false, layer: 'entity' },
  { x: 23, y: 16, sprite: 'prop_red_rose_bush', w: 38, h: 38, solid: true, layer: 'entity' },
  // South orchard garden touches
  { x: 9, y: 28, sprite: 'prop_lavender', w: 44, h: 42, solid: true, layer: 'entity' },
  { x: 14, y: 30, sprite: 'prop_sunflowers', w: 48, h: 46, solid: true, layer: 'entity' },
  { x: 6, y: 27, sprite: 'prop_flower_wheelbarrow', w: 46, h: 40, solid: true, layer: 'entity' },
  { x: 22, y: 24, sprite: 'prop_red_rose_bush', w: 38, h: 38, solid: true, layer: 'entity' },
];

export const PATH_STONES = [
  // Cottage doorstep down to starter garden
  { x: 7, y: 5 },
  { x: 8, y: 5 },
  { x: 7, y: 6 },
  { x: 8, y: 6 },
  { x: 7, y: 7 },
  { x: 7, y: 8 },
  // South trail toward central crossroads & orchard
  { x: 7, y: 11 },
  { x: 7, y: 12 },
  { x: 7, y: 13 },
  { x: 7, y: 14 },
  { x: 12, y: 14 },
  // Scenic east promenade leading right to the beach fishing pier!
  { x: 13, y: 14 },
  { x: 14, y: 14 },
  { x: 15, y: 14 },
  { x: 16, y: 14 },
  { x: 17, y: 14 },
  { x: 18, y: 14 },
  { x: 19, y: 14 },
  { x: 20, y: 14 },
  { x: 21, y: 14 },
  { x: 22, y: 14 },
  { x: 23, y: 14 },
  { x: 24, y: 14 },
  { x: 25, y: 14 },
  // South garden fork down toward the cherry orchard
  { x: 12, y: 15 },
  { x: 12, y: 16 },
  { x: 12, y: 18 },
  { x: 12, y: 20 },
  { x: 12, y: 22 },
  { x: 12, y: 24 },
  { x: 12, y: 26 },
  { x: 12, y: 27 },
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
  { x: 8, y: 16, kind: 'tuft' },
  { x: 11, y: 9, kind: 'daisy' },
  { x: 4, y: 15, kind: 'pebbles' },
  { x: 6, y: 16, kind: 'clover' },
  { x: 10, y: 17, kind: 'tuft' },
  // Expanded east & south meadow weeds/pebbles
  { x: 15, y: 7, kind: 'pebbles' },
  { x: 18, y: 9, kind: 'tuft' },
  { x: 20, y: 12, kind: 'clover' },
  { x: 16, y: 17, kind: 'pebbles' },
  { x: 21, y: 18, kind: 'tuft' },
  { x: 14, y: 21, kind: 'daisy' },
  { x: 8, y: 21, kind: 'pebbles' },
  { x: 5, y: 20, kind: 'tuft' },
  { x: 18, y: 22, kind: 'clover' },
  { x: 22, y: 21, kind: 'pebbles' },
  { x: 10, y: 24, kind: 'tuft' },
  { x: 15, y: 25, kind: 'pebbles' },
];

export function isWaterTile(x, y) {
  return x >= WATER_START_X;
}

export function isSandTile(x, y) {
  return x >= SAND_START_X && x < WATER_START_X;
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
  if (y === 0) return true;
  if (isInsideRect(COTTAGE_RECT, x, y)) return true;
  if (x === WELL_TILE.x && y === WELL_TILE.y) return true;
  if (x === SHIPPING_BIN_TILE.x && y === SHIPPING_BIN_TILE.y) return true;
  if (x === SIGNPOST_TILE.x && y === SIGNPOST_TILE.y) return true;
  if (x === COOP_TILE.x && y === COOP_TILE.y) return true;
  if (OUTDOOR_TREES.some((t) => t.x === x && t.y === y)) return true;
  if (OUTDOOR_STATIC_PROPS.some((p) => p.solid && p.x === x && p.y === y)) return true;
  return false;
}

export function isFarmableMeadowTile(x, y) {
  if (x < FARM_BOUNDS.minX || x > FARM_BOUNDS.maxX || y < FARM_BOUNDS.minY || y > FARM_BOUNDS.maxY) {
    return false;
  }
  if (isOutdoorFixedSolid(x, y)) return false;
  if (PATH_STONES.some((p) => p.x === x && p.y === y)) return false;
  return true;
}

export function isIndoorWallOrBorder(x, y) {
  if (x <= 0 || x >= INDOOR_COLS - 1) return true;
  if (y <= 1) return true; // wallpaper rows 0..1
  if (y >= INDOOR_ROWS - 1) return true; // bottom trim row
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
