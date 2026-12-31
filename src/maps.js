import { OUTDOOR_COLS, OUTDOOR_ROWS, INDOOR_COLS, INDOOR_ROWS, TOWN_NPCS } from './config.js';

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

// Full 60x52 Open-World Seaside Town Geography
// x=1..24 Farm & South Cherry Park | x=25..49 Town Square & Pine Forest | x=50..52 Beach | x=53..59 Ocean
export const SAND_START_X = 50;
export const WATER_START_X = 53;
export const FARM_BOUNDS = { minX: 2, maxX: 23, minY: 7, maxY: 23 };

export const PIER_TILES = [
  { x: 52, y: 14 },
  { x: 53, y: 14 },
  { x: 54, y: 14 },
  { x: 55, y: 14 },
];
export const FISH_SPOT_TILE = { x: 55, y: 14 };
export const BOAT_TILES = [
  { x: 56, y: 7 },
  { x: 56, y: 23 },
  { x: 56, y: 39 },
];
export const BOAT_TILE = BOAT_TILES[0];

export const BEACH_SPAWN_ROWS = [
  5, 7, 9, 11, 17, 19, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48,
];

export const FOREST_SPAWN_SPOTS = [
  { x: 27, y: 31 },
  { x: 31, y: 33 },
  { x: 29, y: 43 },
  { x: 33, y: 46 },
  { x: 42, y: 32 },
  { x: 44, y: 38 },
  { x: 41, y: 45 },
  { x: 46, y: 44 },
  { x: 18, y: 39 },
  { x: 10, y: 43 },
];

export const CAMPFIRE_TILE = { x: 36, y: 42 };
export const TOWN_WELL_TILE = { x: 37, y: 14 };

export const DISTRICTS = [
  { id: 'farm', name: '我的农场', icon: '🏡', spawn: { x: 7, y: 6 }, color: '#6db342', desc: '木屋、菜地、谷仓与小鸡舍' },
  { id: 'town', name: '星露小镇', icon: '🏘️', spawn: { x: 37, y: 16 }, color: '#d6bc8e', desc: '风车广场、玻璃花房、铁匠铺与蜂屋' },
  { id: 'park', name: '樱花公园', icon: '🌸', spawn: { x: 12, y: 35 }, color: '#e68ab8', desc: '樱花苹果果园、荷花池与野餐草坪' },
  { id: 'forest', name: '翠松森林', icon: '🌲', spawn: { x: 36, y: 36 }, color: '#3f8a4c', desc: '松林露营篝火、神秘草药坊与野蘑菇' },
  { id: 'harbor', name: '海滨码头', icon: '🏖️', spawn: { x: 51, y: 14 }, color: '#45b8cc', desc: '海角灯塔、船屋、金色沙滩与钓鱼栈桥' },
];

export function getDistrictAt(x, y) {
  if (x >= 48) return DISTRICTS[4]; // harbor
  if (x < 25 && y < 26) return DISTRICTS[0]; // farm
  if (x >= 25 && y < 26) return DISTRICTS[1]; // town
  if (x < 25 && y >= 26) return DISTRICTS[2]; // park
  return DISTRICTS[3]; // forest
}

// Grand Town & World Landmarks (solid footprints except open smithy front row)
export const TOWN_BUILDINGS = [
  { id: 'red_barn', name: '牧场红谷仓', x: 2, y: 18, w: 4, h: 4, sprite: 'bldg_red_barn' },
  { id: 'greenhouse', name: '玻璃花房', x: 28, y: 5, w: 4, h: 4, sprite: 'bldg_greenhouse' },
  { id: 'windmill', name: '小镇风车', x: 35, y: 3, w: 4, h: 4, sprite: 'bldg_windmill' },
  { id: 'smithy', name: '铁匠工坊', x: 42, y: 5, w: 4, h: 3, sprite: 'bldg_smithy_roof', drawH: 120, offsetY: 20 },
  { id: 'beekeeper_house', name: '养蜂人小屋', x: 28, y: 19, w: 4, h: 4, sprite: 'cottage' },
  { id: 'town_house', name: '海风民居', x: 42, y: 19, w: 4, h: 4, sprite: 'cottage' },
  { id: 'lighthouse', name: '海角灯塔', x: 49, y: 3, w: 3, h: 4, sprite: 'bldg_lighthouse', drawW: 118, drawH: 136 },
  { id: 'boathouse', name: '海港船屋', x: 47, y: 9, w: 4, h: 4, sprite: 'bldg_boathouse' },
  { id: 'camp_tent', name: '探险帐篷', x: 34, y: 37, w: 4, h: 3, sprite: 'bldg_camp_tent', drawH: 116 },
];

export function isPierTile(x, y) {
  return PIER_TILES.some((t) => t.x === x && t.y === y);
}

export function isTownRoadTile(x, y) {
  // Central cobblestone Town Plaza
  if (x >= 32 && x <= 42 && y >= 11 && y <= 18) return true;
  // Main West-East Town Avenue (connects Farmstead -> Plaza -> Harbor Pier)
  if (y >= 14 && y <= 15 && x >= 24 && x <= 49) return true;
  // North-South Town Avenue (Windmill -> Plaza -> Forest Camp)
  if (x >= 36 && x <= 37 && y >= 8 && y <= 36) return true;
  // South Park-to-Forest Crossroad
  if (y >= 34 && y <= 35 && x >= 12 && x <= 37) return true;
  // South Farm-to-Park Avenue
  if (x >= 12 && x <= 13 && y >= 14 && y <= 35) return true;
  return false;
}

// Spacious 15x12 cottage interior
export const INDOOR_EXIT_TILE = { x: 7, y: 10 };
export const INDOOR_SPAWN_TILE = { x: 7, y: 9 };

// Scenic trees across Farm, Town Square, Cherry Park & Pine Forest
export const OUTDOOR_TREES = [
  // North Farm & Town border
  { x: 2, y: 2, sprite: 'tree_cherry' },
  { x: 12, y: 2, sprite: 'tree_apple' },
  { x: 17, y: 3, sprite: 'tree_oak' },
  { x: 22, y: 2, sprite: 'tree_cherry' },
  { x: 26, y: 2, sprite: 'tree_oak' },
  { x: 33, y: 2, sprite: 'tree_cherry' },
  { x: 41, y: 2, sprite: 'tree_apple' },
  { x: 46, y: 2, sprite: 'tree_oak' },
  // West edge
  { x: 1, y: 7, sprite: 'tree_oak' },
  { x: 1, y: 15, sprite: 'tree_apple' },
  { x: 1, y: 25, sprite: 'tree_cherry' },
  { x: 2, y: 32, sprite: 'tree_oak' },
  { x: 2, y: 41, sprite: 'tree_cherry' },
  { x: 2, y: 48, sprite: 'tree_apple' },
  // Town gardens & promenade accents
  { x: 25, y: 10, sprite: 'tree_cherry' },
  { x: 25, y: 19, sprite: 'tree_apple' },
  { x: 33, y: 23, sprite: 'tree_cherry' },
  { x: 47, y: 18, sprite: 'tree_cherry' },
  { x: 47, y: 25, sprite: 'tree_apple' },
  // South-West Cherry Blossom & Apple Orchard Park
  { x: 6, y: 28, sprite: 'tree_cherry' },
  { x: 10, y: 29, sprite: 'tree_apple' },
  { x: 16, y: 28, sprite: 'tree_cherry' },
  { x: 21, y: 29, sprite: 'tree_apple' },
  { x: 5, y: 38, sprite: 'tree_cherry' },
  { x: 9, y: 45, sprite: 'tree_apple' },
  { x: 15, y: 40, sprite: 'tree_cherry' },
  { x: 19, y: 47, sprite: 'tree_oak' },
  { x: 23, y: 38, sprite: 'tree_cherry' },
  { x: 7, y: 49, sprite: 'tree_cherry' },
  { x: 14, y: 49, sprite: 'tree_apple' },
  // South-Central & South-East Towering Pine Forest
  { x: 26, y: 28, sprite: 'tree_pine' },
  { x: 30, y: 29, sprite: 'tree_pine' },
  { x: 34, y: 28, sprite: 'tree_oak' },
  { x: 40, y: 28, sprite: 'tree_pine' },
  { x: 44, y: 29, sprite: 'tree_pine' },
  { x: 48, y: 31, sprite: 'tree_pine' },
  { x: 26, y: 36, sprite: 'tree_pine' },
  { x: 31, y: 37, sprite: 'tree_pine' },
  { x: 42, y: 35, sprite: 'tree_pine' },
  { x: 47, y: 37, sprite: 'tree_oak' },
  { x: 26, y: 44, sprite: 'tree_pine' },
  { x: 31, y: 48, sprite: 'tree_pine' },
  { x: 36, y: 48, sprite: 'tree_oak' },
  { x: 41, y: 49, sprite: 'tree_pine' },
  { x: 46, y: 48, sprite: 'tree_pine' },
  { x: 48, y: 43, sprite: 'tree_pine' },
];

export const OUTDOOR_STATIC_PROPS = [
  // Ponds (Farm + Cherry Park + Forest clearing)
  { x: 1, y: 11, sprite: 'prop_lily_pond', w: 54, h: 46, solid: true, layer: 'floor' },
  { x: 6, y: 33, sprite: 'prop_lily_pond', w: 58, h: 50, solid: true, layer: 'floor' },
  { x: 19, y: 32, sprite: 'prop_lily_pond', w: 58, h: 50, solid: true, layer: 'floor' },
  { x: 13, y: 44, sprite: 'prop_lily_pond', w: 56, h: 48, solid: true, layer: 'floor' },

  // Farmstead blooms & ranch props beside Red Barn
  { x: 11, y: 3, sprite: 'prop_sunflowers', w: 48, h: 46, solid: true, layer: 'entity' },
  { x: 5, y: 3, sprite: 'prop_red_rose_bush', w: 36, h: 36, solid: true, layer: 'entity' },
  { x: 12, y: 7, sprite: 'prop_lavender', w: 42, h: 40, solid: true, layer: 'entity' },
  { x: 1, y: 14, sprite: 'prop_flower_wheelbarrow', w: 46, h: 40, solid: true, layer: 'entity' },
  { x: 6, y: 21, sprite: 'prop_hay_bales', w: 46, h: 40, solid: true, layer: 'entity' },
  { x: 2, y: 22, sprite: 'prop_log_pile', w: 46, h: 36, solid: true, layer: 'entity' },

  // Town Plaza streetlights, benches, rose arches & beehives
  { x: 32, y: 11, sprite: 'prop_lantern_post', w: 36, h: 44, solid: true, layer: 'entity', isWarmGlow: true },
  { x: 42, y: 11, sprite: 'prop_lantern_post', w: 36, h: 44, solid: true, layer: 'entity', isWarmGlow: true },
  { x: 32, y: 18, sprite: 'prop_lantern_post', w: 36, h: 44, solid: true, layer: 'entity', isWarmGlow: true },
  { x: 42, y: 18, sprite: 'prop_lantern_post', w: 36, h: 44, solid: true, layer: 'entity', isWarmGlow: true },
  { x: 27, y: 13, sprite: 'prop_lantern_post', w: 36, h: 44, solid: true, layer: 'entity', isWarmGlow: true },
  { x: 46, y: 13, sprite: 'prop_lantern_post', w: 36, h: 44, solid: true, layer: 'entity', isWarmGlow: true },
  { x: 34, y: 12, sprite: 'prop_garden_bench', w: 44, h: 44, solid: true, layer: 'entity' },
  { x: 40, y: 12, sprite: 'prop_garden_bench', w: 44, h: 44, solid: true, layer: 'entity' },
  { x: 34, y: 17, sprite: 'prop_garden_bench', w: 44, h: 44, solid: true, layer: 'entity' },
  { x: 40, y: 17, sprite: 'prop_garden_bench', w: 44, h: 44, solid: true, layer: 'entity' },
  { x: 32, y: 14, sprite: 'prop_rose_arch', w: 50, h: 52, solid: false, layer: 'entity' },
  { x: 42, y: 14, sprite: 'prop_rose_arch', w: 50, h: 52, solid: false, layer: 'entity' },
  { x: 32, y: 9, sprite: 'prop_sunflowers', w: 48, h: 46, solid: true, layer: 'entity' },
  { x: 40, y: 8, sprite: 'prop_lavender', w: 44, h: 42, solid: true, layer: 'entity' },

  // Beekeeper Apiary (colorful beehives!)
  { x: 26, y: 22, sprite: 'prop_beehive_yellow', w: 42, h: 44, solid: true, layer: 'entity' },
  { x: 27, y: 24, sprite: 'prop_beehive_pink', w: 42, h: 44, solid: true, layer: 'entity' },
  { x: 32, y: 22, sprite: 'prop_beehive_blue', w: 42, h: 44, solid: true, layer: 'entity' },
  { x: 44, y: 24, sprite: 'prop_picnic_blanket', w: 46, h: 40, solid: false, layer: 'floor' },
  { x: 46, y: 22, sprite: 'prop_red_rose_bush', w: 38, h: 38, solid: true, layer: 'entity' },

  // Cherry Blossom Park picnic & flowers
  { x: 10, y: 36, sprite: 'prop_picnic_blanket', w: 46, h: 40, solid: false, layer: 'floor' },
  { x: 15, y: 35, sprite: 'prop_garden_bench', w: 44, h: 44, solid: true, layer: 'entity' },
  { x: 12, y: 32, sprite: 'prop_rose_arch', w: 50, h: 52, solid: false, layer: 'entity' },
  { x: 8, y: 39, sprite: 'prop_lavender', w: 44, h: 42, solid: true, layer: 'entity' },
  { x: 17, y: 42, sprite: 'prop_sunflowers', w: 48, h: 46, solid: true, layer: 'entity' },
  { x: 5, y: 44, sprite: 'prop_flower_wheelbarrow', w: 46, h: 40, solid: true, layer: 'entity' },

  // Pine Forest Camp props
  { x: 34, y: 42, sprite: 'prop_log_bench', w: 40, h: 34, solid: true, layer: 'entity' },
  { x: 38, y: 42, sprite: 'prop_log_bench', w: 40, h: 34, solid: true, layer: 'entity' },
  { x: 36, y: 44, sprite: 'prop_cooking_pot', w: 36, h: 36, solid: true, layer: 'entity' },
  { x: 33, y: 40, sprite: 'prop_chopping_stump', w: 28, h: 28, solid: true, layer: 'entity' },
  { x: 29, y: 35, sprite: 'prop_mossy_boulder', w: 42, h: 38, solid: true, layer: 'entity' },
  { x: 43, y: 41, sprite: 'prop_mossy_boulder', w: 42, h: 38, solid: true, layer: 'entity' },
  { x: 35, y: 35, sprite: 'prop_lantern_post', w: 36, h: 44, solid: true, layer: 'entity', isWarmGlow: true },

  // Seaside Beach Resort & Harbor details
  { x: 51, y: 20, sprite: 'prop_beach_umbrella', w: 50, h: 52, solid: true, layer: 'entity' },
  { x: 51, y: 34, sprite: 'prop_beach_umbrella', w: 50, h: 52, solid: true, layer: 'entity' },
  { x: 52, y: 26, sprite: 'prop_rowing_boat', w: 48, h: 42, solid: true, layer: 'entity' },
  { x: 50, y: 42, sprite: 'prop_beach_rock', w: 38, h: 34, solid: true, layer: 'entity' },
  { x: 54, y: 19, sprite: 'prop_sea_buoy', w: 34, h: 40, solid: true, layer: 'entity' },
  { x: 54, y: 33, sprite: 'prop_sea_buoy', w: 34, h: 40, solid: true, layer: 'entity' },
];

export const PATH_STONES = [
  // Cottage doorstep down to starter garden & main road junction
  { x: 7, y: 5 },
  { x: 8, y: 5 },
  { x: 7, y: 6 },
  { x: 8, y: 6 },
  { x: 7, y: 7 },
  { x: 7, y: 8 },
  { x: 7, y: 11 },
  { x: 7, y: 12 },
  { x: 7, y: 13 },
  { x: 7, y: 14 },
  { x: 8, y: 14 },
  { x: 9, y: 14 },
  { x: 10, y: 14 },
  { x: 11, y: 14 },
  // Farm east connector into the Town Cobblestone Avenue (x=14..23, y=14)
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
  { x: 15, y: 8, kind: 'pebbles' },
  { x: 18, y: 10, kind: 'tuft' },
  { x: 20, y: 12, kind: 'clover' },
  { x: 16, y: 17, kind: 'pebbles' },
  { x: 21, y: 18, kind: 'tuft' },
  { x: 15, y: 21, kind: 'daisy' },
  { x: 9, y: 21, kind: 'pebbles' },
  { x: 19, y: 21, kind: 'clover' },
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
  for (const b of TOWN_BUILDINGS) {
    if (isInsideRect(b, x, y)) return true;
  }
  if (x === WELL_TILE.x && y === WELL_TILE.y) return true;
  if (x === SHIPPING_BIN_TILE.x && y === SHIPPING_BIN_TILE.y) return true;
  if (x === SIGNPOST_TILE.x && y === SIGNPOST_TILE.y) return true;
  if (x === COOP_TILE.x && y === COOP_TILE.y) return true;
  if (x === TOWN_WELL_TILE.x && y === TOWN_WELL_TILE.y) return true;
  if (x === CAMPFIRE_TILE.x && y === CAMPFIRE_TILE.y) return true;
  if (TOWN_NPCS.some((n) => n.x === x && n.y === y)) return true;
  if (OUTDOOR_TREES.some((t) => t.x === x && t.y === y)) return true;
  if (OUTDOOR_STATIC_PROPS.some((p) => p.solid && p.x === x && p.y === y)) return true;
  return false;
}

export function isFarmableMeadowTile(x, y) {
  if (x < FARM_BOUNDS.minX || x > FARM_BOUNDS.maxX || y < FARM_BOUNDS.minY || y > FARM_BOUNDS.maxY) {
    return false;
  }
  if (isOutdoorFixedSolid(x, y)) return false;
  if (isTownRoadTile(x, y)) return false;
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
