import {
  CROPS,
  SEASONS,
  DAYS_PER_SEASON,
  RAIN_CHANCE,
  FISH_SPECIES,
  FISH_ORDER,
  FORAGE_ITEMS,
  FORAGE_ORDER,
  ARTISAN_ITEMS,
  getItemInfo,
  QUALITY_INFO,
  FURNITURE,
  WALLPAPERS,
  FLOORINGS,
  OUTFITS,
  PET_SPECIES,
  PET_SPECIES_ORDER,
  INITIAL_COINS,
  MAX_STAMINA,
  STAMINA_TILL,
  STAMINA_WATER,
  MAX_WATER_CAN,
  FERTILIZER_COST,
  FERTILIZER_GROWTH_MULT,
  WATERED_GROWTH_MULT,
  SLEEP_WATERED_GAIN,
  SLEEP_DRY_GAIN,
  SHIPPING_BONUS_RATE,
  FEED_COST,
  FEED_HUNGER_GAIN,
  FEED_AFFECTION_GAIN,
  PET_AFFECTION_GAIN,
  PET_COOLDOWN_MS,
  ADOPT_SECOND_PET_COST,
  AFFECTION_PER_LEVEL,
  HUNGER_DECAY_PER_MINUTE,
  HUNGER_FLOOR,
  MAX_PETS,
  COOP_COST,
  FISH_STAMINA,
  BARREL_BREW_SECONDS,
  BEACH_MAX_ITEMS,
  FOREST_MAX_ITEMS,
  SAVE_VERSION,
} from './config.js';
import {
  INITIAL_TILLED_TILES,
  INITIAL_WEEDS,
  OUTDOOR_DOORSTEP,
  INDOOR_SPAWN_TILE,
  INDOOR_EXIT_TILE,
  WELL_TILE,
  SHIPPING_BIN_TILE,
  SIGNPOST_TILE,
  COOP_EGG_TILES,
  SAND_START_X,
  BEACH_SPAWN_ROWS,
  FOREST_SPAWN_SPOTS,
  isOutdoorFixedSolid,
  isFarmableMeadowTile,
  isIndoorWallOrBorder,
  getMapSize,
} from './maps.js';

export function tileKey(x, y) {
  return `${x},${y}`;
}

export function bagKey(cropId, quality = 'normal') {
  return `${cropId}:${quality}`;
}

export function parseBagKey(key) {
  const [cropId, quality] = String(key).split(':');
  return { cropId, quality: QUALITY_INFO[quality] ? quality : 'normal' };
}

export function getItemSellPrice(itemId, quality = 'normal') {
  const info = getItemInfo(itemId);
  const q = QUALITY_INFO[quality] || QUALITY_INFO.normal;
  if (!info) return 0;
  return Math.round(info.sellPrice * q.mult);
}

export function getCropSellPrice(cropId, quality = 'normal') {
  return getItemSellPrice(cropId, quality);
}

export function getSeason(day = 1) {
  const idx = Math.floor((Math.max(1, day) - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[idx];
}

export function getSeasonDay(day = 1) {
  return ((Math.max(1, day) - 1) % DAYS_PER_SEASON) + 1;
}

export function recordCollection(state, itemId) {
  if (!getItemInfo(itemId)) return;
  if (!state.collection || typeof state.collection !== 'object') state.collection = {};
  state.collection[itemId] = (state.collection[itemId] || 0) + 1;
}

export function getBagTotalForItem(state, itemId) {
  let total = 0;
  for (const [k, qty] of Object.entries(state.harvestBag || {})) {
    const parsed = parseBagKey(k);
    if (parsed.cropId === itemId) total += qty;
  }
  return total;
}

function consumeItemFromBag(state, itemId, qty) {
  let remaining = qty;
  for (const quality of ['normal', 'silver', 'gold']) {
    if (remaining <= 0) break;
    const k = bagKey(itemId, quality);
    const have = state.harvestBag[k] || 0;
    if (have <= 0) continue;
    const take = Math.min(have, remaining);
    const left = have - take;
    if (left <= 0) delete state.harvestBag[k];
    else state.harvestBag[k] = left;
    remaining -= take;
  }
  return remaining === 0;
}

const ORDER_VILLAGERS = ['阿梅', '林爷爷', '小豆', '老周'];

export function generateDailyOrders(day = 1, rng = Math.random) {
  const pool =
    day <= 2
      ? ['carrot', 'seashell', 'sardine', 'cabbage', 'starfish']
      : ['carrot', 'cabbage', 'tulip', 'strawberry', 'seashell', 'starfish', 'sardine', 'sea_bass', 'clownfish'];
  const picked = [];
  const used = new Set();
  let guard = 0;
  while (picked.length < 2 && guard < 20) {
    guard++;
    const itemId = pool[Math.floor(rng() * pool.length)];
    if (used.has(itemId)) continue;
    used.add(itemId);
    const info = getItemInfo(itemId);
    if (!info) continue;
    const qty = info.sellPrice >= 45 ? 1 : rng() < 0.4 ? 2 : 1;
    const rewardCoins = Math.round(info.sellPrice * qty * 1.8) + 15;
    const villager = ORDER_VILLAGERS[(day + picked.length) % ORDER_VILLAGERS.length];
    picked.push({
      id: `ord_${day}_${picked.length + 1}`,
      villager,
      itemId,
      qty,
      rewardCoins,
      rewardStamina: 15,
      done: false,
    });
  }
  return picked;
}

export function spawnBeachItems(state, rng = Math.random) {
  if (!Array.isArray(state.beachItems)) state.beachItems = [];
  let added = 0;
  const maxAdd = Math.min(3, BEACH_MAX_ITEMS - state.beachItems.length);
  if (maxAdd <= 0) return 0;
  const freeRows = BEACH_SPAWN_ROWS.filter((row) => !state.beachItems.some((it) => it.y === row));
  for (let i = 0; i < maxAdd && freeRows.length > 0; i++) {
    const rIdx = Math.floor(rng() * freeRows.length);
    const y = freeRows.splice(rIdx, 1)[0];
    const itemId = rng() < 0.58 ? 'seashell' : 'starfish';
    const beachCol = rng() < 0.5 ? SAND_START_X + 1 : SAND_START_X + 2;
    state.beachItems.push({ x: beachCol, y, itemId });
    added++;
  }
  return added;
}

export function spawnForestItems(state, rng = Math.random) {
  if (!Array.isArray(state.forestItems)) state.forestItems = [];
  let added = 0;
  const maxAdd = Math.min(2, FOREST_MAX_ITEMS - state.forestItems.length);
  if (maxAdd <= 0) return 0;
  const freeSpots = FOREST_SPAWN_SPOTS.filter(
    (sp) => !state.forestItems.some((it) => it.x === sp.x && it.y === sp.y)
  );
  for (let i = 0; i < maxAdd && freeSpots.length > 0; i++) {
    const idx = Math.floor(rng() * freeSpots.length);
    const sp = freeSpots.splice(idx, 1)[0];
    state.forestItems.push({ x: sp.x, y: sp.y, itemId: 'forest_mushroom' });
    added++;
  }
  return added;
}

export function createInitialState(now = Date.now()) {
  const soil = {};
  for (const t of INITIAL_TILLED_TILES) {
    soil[tileKey(t.x, t.y)] = {
      x: t.x,
      y: t.y,
      watered: false,
      fertilized: false,
      cropId: null,
      growth: 0, // 0.0 -> 1.0
      regrowing: false,
    };
  }

  const weeds = {};
  for (const w of INITIAL_WEEDS) {
    weeds[tileKey(w.x, w.y)] = { x: w.x, y: w.y, kind: w.kind };
  }

  return {
    version: SAVE_VERSION,
    day: 1,
    weather: 'sunny', // 'sunny' | 'rain'
    coins: INITIAL_COINS,
    stamina: MAX_STAMINA,
    maxStamina: MAX_STAMINA,
    waterCan: MAX_WATER_CAN,
    maxWaterCan: MAX_WATER_CAN,
    fertilizer: 3,
    scene: 'outdoor', // 'outdoor' | 'indoor'
    playerTile: { x: OUTDOOR_DOORSTEP.x, y: OUTDOOR_DOORSTEP.y + 1 },
    soil,
    weeds,
    harvestBag: {}, // { 'carrot:normal': count }
    shippingBin: {}, // { 'carrot:gold': count }
    hasCoop: false,
    coopEggs: [], // [{ x, y }]
    beachItems: [
      { x: SAND_START_X + 1, y: 9, itemId: 'seashell' },
      { x: SAND_START_X + 2, y: 19, itemId: 'starfish' },
      { x: SAND_START_X + 1, y: 30, itemId: 'seashell' },
      { x: SAND_START_X + 2, y: 42, itemId: 'starfish' },
    ],
    forestItems: [
      { x: 27, y: 31, itemId: 'forest_mushroom' },
      { x: 29, y: 43, itemId: 'forest_mushroom' },
      { x: 42, y: 32, itemId: 'forest_mushroom' },
    ],
    npcPerkDays: {}, // { barnaby: day, mirelle: day }
    dailyOrders: [
      { id: 'ord_1_1', villager: '阿梅', itemId: 'carrot', qty: 1, rewardCoins: 58, rewardStamina: 15, done: false },
      { id: 'ord_1_2', villager: '老周', itemId: 'seashell', qty: 1, rewardCoins: 47, rewardStamina: 15, done: false },
    ],
    barrelJobs: {}, // { [uid]: { itemId, quality, count, outName, value, startedAt, readyAt } }
    collection: {}, // { [itemId]: totalCollected }
    petGiftDay: 0,
    furniture: {
      outdoor: [
        { uid: 'f_1', itemId: 'garden_bench', x: 5, y: 7 },
        { uid: 'f_5', itemId: 'preserves_jar', x: 3, y: 7 },
      ],
      indoor: [
        { uid: 'f_2', itemId: 'bed_single_red', x: 1, y: 2 },
        { uid: 'f_3', itemId: 'rug_round', x: 5, y: 5 },
        { uid: 'f_4', itemId: 'pet_bowl', x: 8, y: 3 },
      ],
    },
    furnitureInventory: {
      flower_pot: 1,
      pet_bed: 1,
    },
    nextFurnitureUid: 6,
    indoorStyle: {
      wallpaper: 'cream_wood',
      flooring: 'honey_plank',
    },
    unlockedWallpapers: ['cream_wood'],
    unlockedFloorings: ['honey_plank'],
    pets: [
      {
        id: 'pet_1',
        species: 'golden',
        name: PET_SPECIES.golden.defaultName,
        outfit: 'bow',
        hunger: 85,
        affection: 15,
        lastPetAt: 0,
        lastFedAt: now,
      },
    ],
    unlockedOutfits: ['none', 'bow'],
    activePetId: 'pet_1',
    selectedTool: 'smart', // 'smart' | 'hoe' | 'water' | 'seed' | 'fertilizer'
    selectedCropId: 'carrot',
    selectedFurnitureId: 'pet_bed',
    dayMode: 'day', // 'day' | 'sunset' | 'auto'
    soundEnabled: true,
    joystickEnabled: false,
    wideView: true,
    stats: {
      harvested: 0,
      fishCaught: 0,
      ordersDone: 0,
      earnedTotal: 0,
      daysSlept: 0,
      timesPetted: 0,
      timesFed: 0,
    },
    lastTickAt: now,
    savedAt: now,
  };
}

export function getSoilAt(state, x, y) {
  return state.soil[tileKey(x, y)] || null;
}

export function getWeedAt(state, x, y) {
  return state.weeds[tileKey(x, y)] || null;
}

export function resolveOutdoorTileIntent(state, x, y) {
  const soil = getSoilAt(state, x, y);
  const weed = getWeedAt(state, x, y);
  if (soil) return 'farm';
  if (state.selectedTool === 'hoe' && (weed || isFarmableMeadowTile(x, y))) return 'hoe';
  if (weed) return 'weed_hint';
  return 'walk';
}

export function getFurnitureList(state, scene = state.scene) {
  return scene === 'indoor' ? state.furniture.indoor : state.furniture.outdoor;
}

export function getFurnitureAt(state, scene, x, y) {
  const list = getFurnitureList(state, scene);
  // Prefer entity-layer furniture on top if both floor & entity share a tile
  const entity = list.find((f) => f.x === x && f.y === y && FURNITURE[f.itemId]?.layer !== 'floor');
  if (entity) return entity;
  return list.find((f) => f.x === x && f.y === y) || null;
}

export function getCropStage(soilTile) {
  if (!soilTile || !soilTile.cropId) return -1;
  if (soilTile.growth >= 1) return 3;
  if (soilTile.growth >= 0.65) return 2;
  if (soilTile.growth >= 0.3) return 1;
  return 0;
}

export function isCropReady(soilTile) {
  return Boolean(soilTile && soilTile.cropId && soilTile.growth >= 1);
}

export function isWalkable(state, scene, x, y) {
  const { cols, rows } = getMapSize(scene);
  if (x < 0 || x >= cols || y < 0 || y >= rows) return false;

  if (scene === 'outdoor') {
    if (isOutdoorFixedSolid(x, y)) return false;
    if (getWeedAt(state, x, y)) return false;
  } else {
    if (isIndoorWallOrBorder(x, y)) return false;
  }

  const list = getFurnitureList(state, scene);
  for (const f of list) {
    if (f.x === x && f.y === y && FURNITURE[f.itemId]?.solid) return false;
  }
  return true;
}

export function isDecoratableTile(state, scene, x, y, itemId = null) {
  const { cols, rows } = getMapSize(scene);
  if (x < 0 || x >= cols || y < 0 || y >= rows) return false;
  const def = itemId ? FURNITURE[itemId] : null;
  if (def && def.scene !== scene) return false;

  if (scene === 'outdoor') {
    if (isOutdoorFixedSolid(x, y)) return false;
    // Keep front doorstep & well/bin/signpost access clear
    if ((x === OUTDOOR_DOORSTEP.x || x === OUTDOOR_DOORSTEP.x + 1) && y === OUTDOOR_DOORSTEP.y) return false;
    if (x === WELL_TILE.x && y === WELL_TILE.y + 1) return false;
    if (x === SHIPPING_BIN_TILE.x && y === SHIPPING_BIN_TILE.y + 1) return false;
    if (x === SIGNPOST_TILE.x && y === SIGNPOST_TILE.y + 1) return false;
    if (x >= SAND_START_X) return false;
    // Sprinkler can be placed on tilled OR meadow tile; normal furniture cannot block planted crops
    const soil = getSoilAt(state, x, y);
    if (soil && !(def && def.isSprinkler && !soil.cropId)) return false;
    if (getWeedAt(state, x, y)) return false;
  } else {
    if (isIndoorWallOrBorder(x, y)) return false;
    if (x === INDOOR_EXIT_TILE.x && y === INDOOR_EXIT_TILE.y) return false;
  }

  const list = getFurnitureList(state, scene);
  const existing = list.filter((f) => f.x === x && f.y === y);
  if (existing.length > 0) {
    if (!def) return false;
    // Allow placing solid entity on top of a floor rug (or vice-versa)
    const sameLayer = existing.some((f) => (FURNITURE[f.itemId]?.layer || 'entity') === (def.layer || 'entity'));
    if (sameLayer) return false;
  }
  return true;
}

export function syncOfflineProgress(state, now = Date.now()) {
  if (typeof now !== 'number' || !Number.isFinite(now)) return { grown: 0, matured: 0 };
  const last = typeof state.lastTickAt === 'number' ? state.lastTickAt : now;
  const elapsedMs = Math.max(0, now - last);
  const elapsedSec = elapsedMs / 1000;
  let grown = 0;
  let matured = 0;

  if (elapsedSec > 0) {
    for (const soil of Object.values(state.soil)) {
      if (!soil.cropId || soil.growth >= 1) continue;
      const crop = CROPS[soil.cropId];
      if (!crop) continue;
      const duration = soil.regrowing && crop.regrowSeconds > 0 ? crop.regrowSeconds : crop.growSeconds;
      const speedMult = (soil.watered ? WATERED_GROWTH_MULT : 1.0) * (soil.fertilized ? FERTILIZER_GROWTH_MULT : 1.0);
      const delta = (elapsedSec / Math.max(1, duration)) * speedMult;
      soil.growth = Math.min(1, soil.growth + delta);
      grown++;
      if (soil.growth >= 1) matured++;
    }

    const elapsedMin = elapsedMs / 60000;
    const decay = elapsedMin * HUNGER_DECAY_PER_MINUTE;
    for (const pet of state.pets) {
      pet.hunger = Math.max(HUNGER_FLOOR, Math.min(100, Number((pet.hunger - decay).toFixed(2))));
    }
  }

  state.lastTickAt = now;
  return { grown, matured };
}

export function applySprinklers(state) {
  let wateredCount = 0;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const f of state.furniture.outdoor) {
    if (!FURNITURE[f.itemId]?.isSprinkler) continue;
    for (const [dx, dy] of dirs) {
      const soil = getSoilAt(state, f.x + dx, f.y + dy);
      if (soil && !soil.watered) {
        soil.watered = true;
        wateredCount++;
      }
    }
  }
  return wateredCount;
}

export function tillTile(state, x, y, now = Date.now()) {
  if (state.scene !== 'outdoor') return { ok: false, reason: 'wrong_scene' };
  const weed = getWeedAt(state, x, y);
  const existingSoil = getSoilAt(state, x, y);
  if (existingSoil && !weed) return { ok: false, reason: 'already_tilled' };
  if (!weed && !isFarmableMeadowTile(x, y)) return { ok: false, reason: 'not_farmable' };
  if (state.furniture.outdoor.some((f) => f.x === x && f.y === y)) {
    return { ok: false, reason: 'blocked' };
  }
  if (state.stamina < STAMINA_TILL) return { ok: false, reason: 'no_stamina' };

  state.stamina = Math.max(0, state.stamina - STAMINA_TILL);
  let clearedWeed = false;
  if (weed) {
    delete state.weeds[tileKey(x, y)];
    clearedWeed = true;
    // Small cozy bonus coin when clearing pebbles/weeds!
    state.coins += 2;
  }
  if (!existingSoil && isFarmableMeadowTile(x, y)) {
    state.soil[tileKey(x, y)] = {
      x,
      y,
      watered: false,
      fertilized: false,
      cropId: null,
      growth: 0,
      regrowing: false,
    };
  }
  state.savedAt = now;
  return { ok: true, clearedWeed, spentStamina: STAMINA_TILL };
}

export function plantCrop(state, x, y, cropId, now = Date.now()) {
  if (state.scene !== 'outdoor') return { ok: false, reason: 'wrong_scene' };
  const soil = getSoilAt(state, x, y);
  if (!soil) return { ok: false, reason: 'not_tilled' };
  if (soil.cropId) return { ok: false, reason: 'occupied' };
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, reason: 'invalid_crop' };
  if (state.coins < crop.seedCost) return { ok: false, reason: 'no_coins', cost: crop.seedCost };

  state.coins -= crop.seedCost;
  soil.cropId = crop.id;
  soil.growth = 0;
  soil.regrowing = false;
  state.savedAt = now;
  return { ok: true, crop, spent: crop.seedCost };
}

export function waterTile(state, x, y, now = Date.now()) {
  if (state.scene !== 'outdoor') return { ok: false, reason: 'wrong_scene' };
  const soil = getSoilAt(state, x, y);
  if (!soil) return { ok: false, reason: 'not_tilled' };
  if (soil.watered) return { ok: false, reason: 'already_watered' };
  if (state.waterCan <= 0) return { ok: false, reason: 'no_water' };
  if (state.stamina < STAMINA_WATER) return { ok: false, reason: 'no_stamina' };

  state.waterCan -= 1;
  state.stamina = Math.max(0, state.stamina - STAMINA_WATER);
  soil.watered = true;
  state.savedAt = now;
  return { ok: true, waterCan: state.waterCan, stamina: state.stamina };
}

export function refillWateringCan(state, now = Date.now()) {
  state.waterCan = state.maxWaterCan;
  state.savedAt = now;
  return { ok: true, waterCan: state.waterCan };
}

export function buyFertilizer(state, count = 3, now = Date.now()) {
  const totalCost = FERTILIZER_COST * count;
  if (state.coins < totalCost) return { ok: false, reason: 'no_coins', cost: totalCost };
  state.coins -= totalCost;
  state.fertilizer += count;
  state.savedAt = now;
  return { ok: true, count, fertilizer: state.fertilizer, spent: totalCost };
}

export function fertilizeTile(state, x, y, now = Date.now()) {
  const soil = getSoilAt(state, x, y);
  if (!soil) return { ok: false, reason: 'not_tilled' };
  if (soil.fertilized) return { ok: false, reason: 'already_fertilized' };
  if (state.fertilizer <= 0) return { ok: false, reason: 'no_fertilizer' };
  state.fertilizer -= 1;
  soil.fertilized = true;
  state.savedAt = now;
  return { ok: true, fertilizer: state.fertilizer };
}

export function rollCropQuality(crop, fertilized = false, rng = Math.random) {
  const roll = rng();
  const goldChance = 0.1 + (crop?.goldBonus || 0) + (fertilized ? 0.25 : 0);
  const silverChance = 0.3 + (fertilized ? 0.25 : 0);
  if (roll < goldChance) return 'gold';
  if (roll < goldChance + silverChance) return 'silver';
  return 'normal';
}

export function harvestCrop(state, x, y, now = Date.now(), rng = Math.random) {
  const soil = getSoilAt(state, x, y);
  if (!soil || !soil.cropId) return { ok: false, reason: 'empty' };
  if (soil.growth < 1) return { ok: false, reason: 'not_ready' };

  const crop = CROPS[soil.cropId];
  const quality = rollCropQuality(crop, soil.fertilized, rng);
  const k = bagKey(crop.id, quality);
  state.harvestBag[k] = (state.harvestBag[k] || 0) + 1;
  recordCollection(state, crop.id);
  state.stats.harvested += 1;

  if (crop.regrowSeconds > 0) {
    soil.growth = 0.45;
    soil.regrowing = true;
  } else {
    soil.cropId = null;
    soil.growth = 0;
    soil.regrowing = false;
    soil.fertilized = false;
  }

  state.savedAt = now;
  return { ok: true, crop, quality, price: getCropSellPrice(crop.id, quality), regrow: crop.regrowSeconds > 0 };
}

export function eatHarvestedCrop(state, key, now = Date.now()) {
  const count = state.harvestBag[key] || 0;
  if (count <= 0) return { ok: false, reason: 'empty' };
  const { cropId, quality } = parseBagKey(key);
  const info = getItemInfo(cropId);
  if (!info) return { ok: false, reason: 'invalid' };
  const qMult = QUALITY_INFO[quality]?.mult || 1;
  const gain = CROPS[cropId] ? (QUALITY_INFO[quality]?.staminaGain || 18) : Math.round(info.staminaGain * qMult);
  state.harvestBag[key] = count - 1;
  if (state.harvestBag[key] <= 0) delete state.harvestBag[key];
  state.stamina = Math.min(state.maxStamina, state.stamina + gain);
  state.savedAt = now;
  return { ok: true, crop: info, quality, gain, stamina: state.stamina };
}

export function shipHarvestedCrop(state, key, qty = 1, now = Date.now()) {
  const count = state.harvestBag[key] || 0;
  const amount = Math.min(count, Math.max(1, Math.floor(qty)));
  if (amount <= 0) return { ok: false, reason: 'empty' };
  state.harvestBag[key] = count - amount;
  if (state.harvestBag[key] <= 0) delete state.harvestBag[key];
  state.shippingBin[key] = (state.shippingBin[key] || 0) + amount;
  state.savedAt = now;
  return { ok: true, amount, key };
}

export function shipAllHarvested(state, now = Date.now()) {
  let count = 0;
  for (const [key, qty] of Object.entries(state.harvestBag)) {
    if (qty > 0) {
      state.shippingBin[key] = (state.shippingBin[key] || 0) + qty;
      count += qty;
    }
  }
  state.harvestBag = {};
  if (count > 0) state.savedAt = now;
  return { ok: count > 0, count };
}

export function sellHarvestedCropNow(state, key, qty = 1, now = Date.now()) {
  const count = state.harvestBag[key] || 0;
  const amount = Math.min(count, Math.max(1, Math.floor(qty)));
  if (amount <= 0) return { ok: false, reason: 'empty' };
  const { cropId, quality } = parseBagKey(key);
  const unitPrice = getItemSellPrice(cropId, quality);
  const earned = unitPrice * amount;
  state.harvestBag[key] = count - amount;
  if (state.harvestBag[key] <= 0) delete state.harvestBag[key];
  state.coins += earned;
  state.stats.earnedTotal += earned;
  state.savedAt = now;
  return { ok: true, earned, amount, crop: getItemInfo(cropId), quality };
}

export function getShippingEstimate(state) {
  let count = 0;
  let baseCoins = 0;
  for (const [key, qty] of Object.entries(state.shippingBin)) {
    const { cropId, quality } = parseBagKey(key);
    count += qty;
    baseCoins += getItemSellPrice(cropId, quality) * qty;
  }
  const bonusCoins = Math.round(baseCoins * SHIPPING_BONUS_RATE);
  return { count, baseCoins, bonusCoins, total: baseCoins + bonusCoins };
}

export function pickupBeachItem(state, x, y, now = Date.now()) {
  if (!Array.isArray(state.beachItems)) return { ok: false, reason: 'empty' };
  const idx = state.beachItems.findIndex((it) => it.x === x && it.y === y);
  if (idx === -1) return { ok: false, reason: 'empty' };
  const [picked] = state.beachItems.splice(idx, 1);
  const info = FORAGE_ITEMS[picked.itemId] || getItemInfo(picked.itemId);
  if (!info) return { ok: false, reason: 'invalid' };
  const k = bagKey(picked.itemId, 'normal');
  state.harvestBag[k] = (state.harvestBag[k] || 0) + 1;
  recordCollection(state, picked.itemId);
  state.savedAt = now;
  return { ok: true, item: info };
}

export function pickupForestItem(state, x, y, now = Date.now()) {
  if (!Array.isArray(state.forestItems)) return { ok: false, reason: 'empty' };
  const idx = state.forestItems.findIndex((it) => it.x === x && it.y === y);
  if (idx === -1) return { ok: false, reason: 'empty' };
  const [picked] = state.forestItems.splice(idx, 1);
  const info = FORAGE_ITEMS[picked.itemId] || getItemInfo(picked.itemId);
  if (!info) return { ok: false, reason: 'invalid' };
  const k = bagKey(picked.itemId, 'normal');
  state.harvestBag[k] = (state.harvestBag[k] || 0) + 1;
  recordCollection(state, picked.itemId);
  state.savedAt = now;
  return { ok: true, item: info };
}

export function claimNpcDailyPerk(state, npcId, now = Date.now()) {
  if (!state.npcPerkDays || typeof state.npcPerkDays !== 'object') state.npcPerkDays = {};
  if (state.npcPerkDays[npcId] === state.day) return { ok: false, reason: 'already_claimed' };
  if (npcId === 'barnaby') {
    state.npcPerkDays.barnaby = state.day;
    state.stamina = Math.min(state.maxStamina, state.stamina + 20);
    state.savedAt = now;
    return { ok: true, kind: 'stamina', gain: 20 };
  }
  if (npcId === 'mirelle') {
    state.npcPerkDays.mirelle = state.day;
    state.fertilizer += 1;
    state.savedAt = now;
    return { ok: true, kind: 'fertilizer', count: 1 };
  }
  return { ok: false, reason: 'none' };
}

export function canFulfillOrder(state, order) {
  if (!order || order.done) return false;
  return getBagTotalForItem(state, order.itemId) >= order.qty;
}

export function completeDailyOrder(state, orderId, now = Date.now()) {
  const order = (state.dailyOrders || []).find((o) => o.id === orderId);
  if (!order) return { ok: false, reason: 'not_found' };
  if (order.done) return { ok: false, reason: 'already_done' };
  if (getBagTotalForItem(state, order.itemId) < order.qty) return { ok: false, reason: 'insufficient' };
  consumeItemFromBag(state, order.itemId, order.qty);
  order.done = true;
  state.coins += order.rewardCoins;
  state.stamina = Math.min(state.maxStamina, state.stamina + (order.rewardStamina || 0));
  state.stats.ordersDone = (state.stats.ordersDone || 0) + 1;
  state.stats.earnedTotal += order.rewardCoins;
  state.savedAt = now;
  return { ok: true, order, item: getItemInfo(order.itemId) };
}

export function pickRandomFish(rng = Math.random) {
  const totalW = FISH_ORDER.reduce((sum, id) => sum + (FISH_SPECIES[id]?.weight || 10), 0);
  let r = rng() * totalW;
  for (const id of FISH_ORDER) {
    r -= FISH_SPECIES[id]?.weight || 10;
    if (r <= 0) return FISH_SPECIES[id];
  }
  return FISH_SPECIES.sardine;
}

export function startFishingCast(state, now = Date.now(), rng = Math.random) {
  if (state.scene !== 'outdoor') return { ok: false, reason: 'wrong_scene' };
  if (state.stamina < FISH_STAMINA) return { ok: false, reason: 'no_stamina' };
  state.stamina = Math.max(0, state.stamina - FISH_STAMINA);
  state.savedAt = now;
  return { ok: true, fish: pickRandomFish(rng), spentStamina: FISH_STAMINA };
}

export function completeFishingCatch(state, fishId, quality = 'normal', now = Date.now()) {
  const fish = FISH_SPECIES[fishId];
  if (!fish) return { ok: false, reason: 'invalid_fish' };
  const validQ = QUALITY_INFO[quality] ? quality : 'normal';
  const k = bagKey(fish.id, validQ);
  state.harvestBag[k] = (state.harvestBag[k] || 0) + 1;
  recordCollection(state, fish.id);
  state.stats.fishCaught = (state.stats.fishCaught || 0) + 1;
  state.savedAt = now;
  return { ok: true, fish, quality: validQ, price: getItemSellPrice(fish.id, validQ) };
}

export function isBarrelReady(job, now = Date.now()) {
  return Boolean(job && now >= job.readyAt);
}

export function interactBarrel(state, uid, now = Date.now()) {
  if (!state.barrelJobs || typeof state.barrelJobs !== 'object') state.barrelJobs = {};
  const job = state.barrelJobs[uid];
  if (job) {
    if (now >= job.readyAt) {
      delete state.barrelJobs[uid];
      const count = Math.max(1, job.count || 1);
      const q = QUALITY_INFO[job.quality] ? job.quality : 'normal';
      const k = bagKey('jam', q);
      state.harvestBag[k] = (state.harvestBag[k] || 0) + count;
      recordCollection(state, 'jam');
      state.savedAt = now;
      return {
        ok: true,
        action: 'collect',
        item: ARTISAN_ITEMS.jam,
        quality: q,
        count,
        value: getItemSellPrice('jam', q) * count,
      };
    }
    return {
      ok: false,
      reason: 'brewing',
      remainingSec: Math.max(1, Math.ceil((job.readyAt - now) / 1000)),
      job,
    };
  }

  // Pick first available crop in harvestBag to brew
  let pickKey = null;
  for (const [k, qty] of Object.entries(state.harvestBag)) {
    if (qty <= 0) continue;
    const { cropId } = parseBagKey(k);
    if (CROPS[cropId]) {
      pickKey = k;
      break;
    }
  }
  if (!pickKey) return { ok: false, reason: 'no_crop' };

  const { cropId, quality } = parseBagKey(pickKey);
  const crop = CROPS[cropId];
  const baseValue = getItemSellPrice(cropId, quality);
  const targetValue = Math.round(baseValue * 2.5);
  const jarPrice = getItemSellPrice('jam', quality);
  const count = Math.max(1, Math.round(targetValue / Math.max(1, jarPrice)));

  state.harvestBag[pickKey] -= 1;
  if (state.harvestBag[pickKey] <= 0) delete state.harvestBag[pickKey];

  const newJob = {
    itemId: cropId,
    quality,
    count,
    outName: `${crop.name}果酱`,
    value: jarPrice * count,
    startedAt: now,
    readyAt: now + BARREL_BREW_SECONDS * 1000,
  };
  state.barrelJobs[uid] = newJob;
  state.savedAt = now;
  return { ok: true, action: 'start', job: newJob, crop };
}

export function buyChickenCoop(state, now = Date.now()) {
  if (state.hasCoop) return { ok: false, reason: 'already_owned' };
  if (state.coins < COOP_COST) return { ok: false, reason: 'no_coins', cost: COOP_COST };
  state.coins -= COOP_COST;
  state.hasCoop = true;
  state.coopEggs = [{ x: COOP_EGG_TILES[0].x, y: COOP_EGG_TILES[0].y }];
  state.savedAt = now;
  return { ok: true, spent: COOP_COST, eggs: state.coopEggs.length };
}

export function pickupCoopEgg(state, x, y, now = Date.now()) {
  if (!Array.isArray(state.coopEggs)) return { ok: false, reason: 'empty' };
  const idx = state.coopEggs.findIndex((e) => e.x === x && e.y === y);
  if (idx === -1) return { ok: false, reason: 'empty' };
  state.coopEggs.splice(idx, 1);
  const k = bagKey('egg', 'normal');
  state.harvestBag[k] = (state.harvestBag[k] || 0) + 1;
  recordCollection(state, 'egg');
  state.savedAt = now;
  return { ok: true, item: ARTISAN_ITEMS.egg };
}

export function claimPetMorningGift(state, now = Date.now(), rng = Math.random) {
  if (state.petGiftDay === state.day) return { ok: false, reason: 'already_claimed' };
  const loyalPet = (state.pets || []).find((p) => p.affection >= AFFECTION_PER_LEVEL);
  if (!loyalPet) return { ok: false, reason: 'low_affection' };
  state.petGiftDay = state.day;
  const roll = rng();
  if (roll < 0.45) {
    const giftItemId = FORAGE_ORDER[Math.floor(rng() * FORAGE_ORDER.length)];
    const k = bagKey(giftItemId, 'normal');
    state.harvestBag[k] = (state.harvestBag[k] || 0) + 1;
    recordCollection(state, giftItemId);
    state.savedAt = now;
    return { ok: true, pet: loyalPet, kind: 'item', item: getItemInfo(giftItemId) };
  }
  const coins = 25;
  state.coins += coins;
  state.stats.earnedTotal += coins;
  state.savedAt = now;
  return { ok: true, pet: loyalPet, kind: 'coins', coins };
}

export function sleepUntilMorning(state, now = Date.now(), rng = Math.random) {
  syncOfflineProgress(state, now);
  state.day += 1;
  state.stamina = state.maxStamina;
  state.stats.daysSlept += 1;

  let grownCount = 0;
  let matureCount = 0;
  for (const soil of Object.values(state.soil)) {
    if (soil.cropId && soil.growth < 1) {
      const gain = soil.watered ? SLEEP_WATERED_GAIN : SLEEP_DRY_GAIN;
      soil.growth = Math.min(1, soil.growth + gain);
      grownCount++;
      if (soil.growth >= 1) matureCount++;
    }
    soil.watered = false;
  }

  // Roll weather: rainy days auto-water EVERY tilled tile!
  const isRain = rng() < RAIN_CHANCE;
  state.weather = isRain ? 'rain' : 'sunny';
  let rainWatered = 0;
  if (isRain) {
    for (const soil of Object.values(state.soil)) {
      if (!soil.watered) {
        soil.watered = true;
        rainWatered++;
      }
    }
  }

  // Automatic morning sprinkler pass
  const sprinklerWatered = applySprinklers(state);

  // Overnight finishes all active preserves barrels!
  let readyBarrels = 0;
  if (state.barrelJobs && typeof state.barrelJobs === 'object') {
    for (const job of Object.values(state.barrelJobs)) {
      job.readyAt = now;
      readyBarrels++;
    }
  }

  // Refresh villager daily orders, beach foraging & forest mushrooms
  state.dailyOrders = generateDailyOrders(state.day, rng);
  const newBeachItems = spawnBeachItems(state, rng);
  const newForestItems = spawnForestItems(state, rng);

  // Daily chicken coop eggs (up to 2)
  let newEggs = 0;
  if (state.hasCoop) {
    if (!Array.isArray(state.coopEggs)) state.coopEggs = [];
    for (const spot of COOP_EGG_TILES) {
      if (!state.coopEggs.some((e) => e.x === spot.x && e.y === spot.y)) {
        state.coopEggs.push({ x: spot.x, y: spot.y });
        newEggs++;
      }
    }
  }

  // Settle shipping bin with +10% morning bonus
  const est = getShippingEstimate(state);
  if (est.total > 0) {
    state.coins += est.total;
    state.stats.earnedTotal += est.total;
  }
  state.shippingBin = {};
  state.lastTickAt = now;
  state.savedAt = now;

  const season = getSeason(state.day);
  const petGiftAvailable =
    state.petGiftDay !== state.day &&
    (state.pets || []).some((p) => p.affection >= AFFECTION_PER_LEVEL);

  return {
    day: state.day,
    season,
    seasonDay: getSeasonDay(state.day),
    weather: state.weather,
    rainWatered,
    shippedCount: est.count,
    shippedCoins: est.baseCoins,
    bonusCoins: est.bonusCoins,
    totalCoins: est.total,
    grownCount,
    matureCount,
    sprinklerWatered,
    readyBarrels,
    newBeachItems,
    newForestItems,
    newEggs,
    petGiftAvailable,
  };
}

export function switchScene(state, targetScene) {
  if (targetScene === 'indoor') {
    state.scene = 'indoor';
    state.playerTile = { x: INDOOR_SPAWN_TILE.x, y: INDOOR_SPAWN_TILE.y };
  } else {
    state.scene = 'outdoor';
    state.playerTile = { x: OUTDOOR_DOORSTEP.x, y: OUTDOOR_DOORSTEP.y + 1 };
  }
  return { ok: true, scene: state.scene, tile: { ...state.playerTile } };
}

export function buyFurniture(state, itemId, now = Date.now()) {
  const def = FURNITURE[itemId];
  if (!def) return { ok: false, reason: 'invalid_item' };
  if (state.coins < def.price) return { ok: false, reason: 'no_coins', cost: def.price };
  state.coins -= def.price;
  state.furnitureInventory[itemId] = (state.furnitureInventory[itemId] || 0) + 1;
  state.savedAt = now;
  return { ok: true, item: def, count: state.furnitureInventory[itemId] };
}

export function placeFurniture(state, scene, itemId, x, y, now = Date.now()) {
  const def = FURNITURE[itemId];
  if (!def) return { ok: false, reason: 'invalid_item' };
  const owned = state.furnitureInventory[itemId] || 0;
  if (owned <= 0) return { ok: false, reason: 'not_owned' };
  if (!isDecoratableTile(state, scene, x, y, itemId)) return { ok: false, reason: 'blocked' };

  state.furnitureInventory[itemId] = owned - 1;
  if (state.furnitureInventory[itemId] <= 0) delete state.furnitureInventory[itemId];
  const placed = {
    uid: `f_${state.nextFurnitureUid++}`,
    itemId,
    x,
    y,
  };
  getFurnitureList(state, scene).push(placed);
  if (def.isSprinkler) {
    applySprinklers(state);
  }
  state.savedAt = now;
  return { ok: true, placed, item: def };
}

export function pickupFurniture(state, scene, x, y, now = Date.now()) {
  const list = getFurnitureList(state, scene);
  // Prefer picking up top entity first, then floor rug
  let idx = list.findIndex((f) => f.x === x && f.y === y && FURNITURE[f.itemId]?.layer !== 'floor');
  if (idx === -1) idx = list.findIndex((f) => f.x === x && f.y === y);
  if (idx === -1) return { ok: false, reason: 'empty' };

  const target = list[idx];
  // Never let the player remove the last bed indoors so sleep always works!
  if (scene === 'indoor' && FURNITURE[target.itemId]?.isBed) {
    const bedCount = list.filter((f) => FURNITURE[f.itemId]?.isBed).length;
    if (bedCount <= 1) return { ok: false, reason: 'last_bed' };
  }

  list.splice(idx, 1);
  if (state.barrelJobs && target.uid && state.barrelJobs[target.uid]) {
    delete state.barrelJobs[target.uid];
  }
  state.furnitureInventory[target.itemId] = (state.furnitureInventory[target.itemId] || 0) + 1;
  state.savedAt = now;
  return { ok: true, itemId: target.itemId, item: FURNITURE[target.itemId] };
}

export function setWallpaper(state, id, now = Date.now()) {
  const wp = WALLPAPERS[id];
  if (!wp) return { ok: false, reason: 'invalid' };
  let purchased = false;
  if (!state.unlockedWallpapers.includes(id)) {
    if (state.coins < wp.price) return { ok: false, reason: 'no_coins', cost: wp.price };
    state.coins -= wp.price;
    state.unlockedWallpapers.push(id);
    purchased = true;
  }
  state.indoorStyle.wallpaper = id;
  state.savedAt = now;
  return { ok: true, wallpaper: wp, purchased };
}

export function setFlooring(state, id, now = Date.now()) {
  const fl = FLOORINGS[id];
  if (!fl) return { ok: false, reason: 'invalid' };
  let purchased = false;
  if (!state.unlockedFloorings.includes(id)) {
    if (state.coins < fl.price) return { ok: false, reason: 'no_coins', cost: fl.price };
    state.coins -= fl.price;
    state.unlockedFloorings.push(id);
    purchased = true;
  }
  state.indoorStyle.flooring = id;
  state.savedAt = now;
  return { ok: true, flooring: fl, purchased };
}

export function getPetById(state, petId) {
  return state.pets.find((p) => p.id === petId) || state.pets[0] || null;
}

export function petAnimal(state, petId, now = Date.now()) {
  const pet = getPetById(state, petId);
  if (!pet) return { ok: false, reason: 'invalid_pet' };
  const elapsed = now - (pet.lastPetAt || 0);
  if (pet.lastPetAt > 0 && elapsed < PET_COOLDOWN_MS) {
    return { ok: false, reason: 'cooldown', waitMs: PET_COOLDOWN_MS - elapsed };
  }
  pet.lastPetAt = now;
  pet.affection += PET_AFFECTION_GAIN;
  state.stats.timesPetted += 1;
  state.savedAt = now;
  return { ok: true, pet, gained: PET_AFFECTION_GAIN };
}

export function feedAnimal(state, petId, now = Date.now()) {
  const pet = getPetById(state, petId);
  if (!pet) return { ok: false, reason: 'invalid_pet' };
  if (state.coins < FEED_COST) return { ok: false, reason: 'no_coins', cost: FEED_COST };
  state.coins -= FEED_COST;
  pet.hunger = Math.min(100, Math.round(pet.hunger + FEED_HUNGER_GAIN));
  pet.affection += FEED_AFFECTION_GAIN;
  pet.lastFedAt = now;
  state.stats.timesFed += 1;
  state.savedAt = now;
  return {
    ok: true,
    pet,
    treat: PET_SPECIES[pet.species]?.treat || '零食',
    spent: FEED_COST,
    gainedAffection: FEED_AFFECTION_GAIN,
  };
}

export function buyOrEquipOutfit(state, petId, outfitId, now = Date.now()) {
  const pet = getPetById(state, petId);
  if (!pet) return { ok: false, reason: 'invalid_pet' };
  const outfit = OUTFITS[outfitId];
  if (!outfit) return { ok: false, reason: 'invalid_outfit' };
  let purchased = false;
  if (!state.unlockedOutfits.includes(outfitId)) {
    if (state.coins < outfit.price) return { ok: false, reason: 'no_coins', cost: outfit.price };
    state.coins -= outfit.price;
    state.unlockedOutfits.push(outfitId);
    purchased = true;
  }
  pet.outfit = outfitId;
  state.savedAt = now;
  return { ok: true, pet, outfit, purchased };
}

export function togglePetSpecies(state, petId, now = Date.now()) {
  const pet = getPetById(state, petId);
  if (!pet) return { ok: false, reason: 'invalid_pet' };
  const idx = PET_SPECIES_ORDER.indexOf(pet.species);
  const next = PET_SPECIES_ORDER[(idx + 1) % PET_SPECIES_ORDER.length];
  const prevDefault = PET_SPECIES[pet.species].defaultName;
  pet.species = next;
  if (pet.name === prevDefault) pet.name = PET_SPECIES[next].defaultName;
  state.savedAt = now;
  return { ok: true, pet, species: PET_SPECIES[next] };
}

export function adoptSecondPet(state, now = Date.now()) {
  if (state.pets.length >= MAX_PETS) return { ok: false, reason: 'max_pets' };
  if (state.coins < ADOPT_SECOND_PET_COST) {
    return { ok: false, reason: 'no_coins', cost: ADOPT_SECOND_PET_COST };
  }
  const firstSpecies = state.pets[0]?.species || 'golden';
  const species = firstSpecies === 'golden' ? 'cat' : 'golden';
  state.coins -= ADOPT_SECOND_PET_COST;
  const newPet = {
    id: `pet_${state.pets.length + 1}`,
    species,
    name: PET_SPECIES[species].defaultName,
    outfit: 'none',
    hunger: 90,
    affection: 12,
    lastPetAt: 0,
    lastFedAt: now,
  };
  state.pets.push(newPet);
  state.activePetId = newPet.id;
  state.savedAt = now;
  return { ok: true, pet: newPet, species: PET_SPECIES[species], spent: ADOPT_SECOND_PET_COST };
}

export function getPetLevel(affection) {
  const safe = Math.max(0, Math.floor(affection || 0));
  return {
    level: Math.floor(safe / AFFECTION_PER_LEVEL) + 1,
    current: safe % AFFECTION_PER_LEVEL,
    next: AFFECTION_PER_LEVEL,
  };
}

export function getPetMood(pet, runtimeState = 'idle') {
  if (runtimeState === 'sleep') return '打盹中';
  if (runtimeState === 'happy') return '摇尾开心';
  if (runtimeState === 'eat') return '吃得香';
  if (!pet) return '发呆';
  if (pet.hunger < 35) return '有点饿';
  if (pet.affection >= 50) return '超粘人';
  if (pet.hunger >= 70) return '元气满满';
  return '开心';
}
