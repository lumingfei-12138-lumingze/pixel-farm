import {
  CROPS,
  QUALITY_INFO,
  FURNITURE,
  WALLPAPERS,
  FLOORINGS,
  OUTFITS,
  PET_SPECIES,
  MAX_PETS,
  SAVE_VERSION,
  SAVE_KEY,
  SAVE_PREFIX,
} from './config.js';
import { createInitialState, syncOfflineProgress, parseBagKey, tileKey } from './state.js';

function clamp(val, min, max, fallback) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToBytes(b64) {
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function sanitizeBagMap(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    const { cropId, quality } = parseBagKey(k);
    if (!CROPS[cropId] || !QUALITY_INFO[quality]) continue;
    const qty = Math.floor(clamp(v, 0, 9999, 0));
    if (qty > 0) out[`${cropId}:${quality}`] = qty;
  }
  return out;
}

export function validateAndSanitizeState(raw, now = Date.now()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: '存档数据格式无效' };
  }
  const base = createInitialState(now);
  const maxStamina = Math.floor(clamp(raw.maxStamina, 50, 500, base.maxStamina));
  const maxWaterCan = Math.floor(clamp(raw.maxWaterCan, 10, 100, base.maxWaterCan));

  // Soil
  const soil = {};
  if (raw.soil && typeof raw.soil === 'object' && !Array.isArray(raw.soil)) {
    for (const s of Object.values(raw.soil)) {
      if (!s || typeof s !== 'object') continue;
      const x = Math.floor(s.x);
      const y = Math.floor(s.y);
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x >= 18 || y < 0 || y >= 20) continue;
      const validCrop = typeof s.cropId === 'string' && CROPS[s.cropId] ? s.cropId : null;
      soil[tileKey(x, y)] = {
        x,
        y,
        watered: Boolean(s.watered),
        fertilized: Boolean(s.fertilized),
        cropId: validCrop,
        growth: validCrop ? clamp(s.growth, 0, 1, 0) : 0,
        regrowing: validCrop ? Boolean(s.regrowing) : false,
      };
    }
  } else {
    Object.assign(soil, base.soil);
  }

  // Weeds
  const weeds = {};
  if (raw.weeds && typeof raw.weeds === 'object' && !Array.isArray(raw.weeds)) {
    for (const w of Object.values(raw.weeds)) {
      if (!w || typeof w !== 'object') continue;
      const x = Math.floor(w.x);
      const y = Math.floor(w.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      weeds[tileKey(x, y)] = { x, y, kind: typeof w.kind === 'string' ? w.kind : 'tuft' };
    }
  }

  // Furniture placed
  const cleanFurnList = (arr, scene) => {
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((f) => f && typeof f === 'object' && FURNITURE[f.itemId] && FURNITURE[f.itemId].scene === scene)
      .map((f, i) => ({
        uid: typeof f.uid === 'string' && f.uid ? f.uid : `f_${scene}_${i + 1}`,
        itemId: f.itemId,
        x: Math.floor(clamp(f.x, 0, 20, 4)),
        y: Math.floor(clamp(f.y, 0, 20, 4)),
      }));
  };

  const outdoorFurn = raw.furniture?.outdoor ? cleanFurnList(raw.furniture.outdoor, 'outdoor') : base.furniture.outdoor;
  const indoorFurn = raw.furniture?.indoor ? cleanFurnList(raw.furniture.indoor, 'indoor') : base.furniture.indoor;
  if (!indoorFurn.some((f) => FURNITURE[f.itemId]?.isBed)) {
    indoorFurn.push({ uid: 'f_bed_safe', itemId: 'bed_single_red', x: 1, y: 2 });
  }

  // Furniture inventory
  const furnitureInventory = {};
  if (raw.furnitureInventory && typeof raw.furnitureInventory === 'object') {
    for (const [id, qty] of Object.entries(raw.furnitureInventory)) {
      if (!FURNITURE[id]) continue;
      const n = Math.floor(clamp(qty, 0, 99, 0));
      if (n > 0) furnitureInventory[id] = n;
    }
  }

  const unlockedOutfits = Array.from(
    new Set(['none', 'bow', ...(Array.isArray(raw.unlockedOutfits) ? raw.unlockedOutfits.filter((o) => OUTFITS[o]) : [])])
  );
  const unlockedWallpapers = Array.from(
    new Set(['cream_wood', ...(Array.isArray(raw.unlockedWallpapers) ? raw.unlockedWallpapers.filter((w) => WALLPAPERS[w]) : [])])
  );
  const unlockedFloorings = Array.from(
    new Set(['honey_plank', ...(Array.isArray(raw.unlockedFloorings) ? raw.unlockedFloorings.filter((f) => FLOORINGS[f]) : [])])
  );

  // Pets
  const pets = [];
  if (Array.isArray(raw.pets)) {
    for (const p of raw.pets) {
      if (!p || typeof p !== 'object') continue;
      if (pets.length >= MAX_PETS) break;
      const species = PET_SPECIES[p.species] ? p.species : 'golden';
      const defaultName = PET_SPECIES[species].defaultName;
      pets.push({
        id: `pet_${pets.length + 1}`,
        species,
        name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 8) : defaultName,
        outfit: typeof p.outfit === 'string' && unlockedOutfits.includes(p.outfit) ? p.outfit : 'none',
        hunger: clamp(p.hunger, 15, 100, 85),
        affection: Math.floor(clamp(p.affection, 0, 99999, 0)),
        lastPetAt: clamp(p.lastPetAt, 0, now + 86400000, 0),
        lastFedAt: clamp(p.lastFedAt, 0, now + 86400000, now),
      });
    }
  }
  if (pets.length === 0) pets.push(...base.pets);

  const scene = raw.scene === 'indoor' ? 'indoor' : 'outdoor';
  const state = {
    version: SAVE_VERSION,
    day: Math.max(1, Math.floor(clamp(raw.day, 1, 99999, 1))),
    coins: Math.floor(clamp(raw.coins, 0, 99999999, base.coins)),
    stamina: clamp(raw.stamina, 0, maxStamina, maxStamina),
    maxStamina,
    waterCan: Math.floor(clamp(raw.waterCan, 0, maxWaterCan, maxWaterCan)),
    maxWaterCan,
    fertilizer: Math.floor(clamp(raw.fertilizer, 0, 999, base.fertilizer)),
    scene,
    playerTile: {
      x: Math.floor(clamp(raw.playerTile?.x, 1, scene === 'indoor' ? 9 : 13, base.playerTile.x)),
      y: Math.floor(clamp(raw.playerTile?.y, 2, scene === 'indoor' ? 8 : 17, base.playerTile.y)),
    },
    soil,
    weeds,
    harvestBag: sanitizeBagMap(raw.harvestBag),
    shippingBin: sanitizeBagMap(raw.shippingBin),
    furniture: { outdoor: outdoorFurn, indoor: indoorFurn },
    furnitureInventory,
    nextFurnitureUid: Math.max(10, Math.floor(clamp(raw.nextFurnitureUid, 1, 999999, 10))),
    indoorStyle: {
      wallpaper: unlockedWallpapers.includes(raw.indoorStyle?.wallpaper) ? raw.indoorStyle.wallpaper : 'cream_wood',
      flooring: unlockedFloorings.includes(raw.indoorStyle?.flooring) ? raw.indoorStyle.flooring : 'honey_plank',
    },
    unlockedWallpapers,
    unlockedFloorings,
    pets,
    unlockedOutfits,
    activePetId: pets.some((p) => p.id === raw.activePetId) ? raw.activePetId : pets[0].id,
    selectedTool: 'smart',
    selectedCropId: CROPS[raw.selectedCropId] ? raw.selectedCropId : 'carrot',
    selectedFurnitureId: FURNITURE[raw.selectedFurnitureId] ? raw.selectedFurnitureId : 'pet_bed',
    dayMode: ['day', 'sunset', 'auto'].includes(raw.dayMode) ? raw.dayMode : 'day',
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : true,
    joystickEnabled: typeof raw.joystickEnabled === 'boolean' ? raw.joystickEnabled : false,
    stats: {
      harvested: Math.floor(clamp(raw.stats?.harvested, 0, 9999999, 0)),
      earnedTotal: Math.floor(clamp(raw.stats?.earnedTotal, 0, 99999999, 0)),
      daysSlept: Math.floor(clamp(raw.stats?.daysSlept, 0, 99999, 0)),
      timesPetted: Math.floor(clamp(raw.stats?.timesPetted, 0, 9999999, 0)),
      timesFed: Math.floor(clamp(raw.stats?.timesFed, 0, 9999999, 0)),
    },
    lastTickAt: clamp(raw.lastTickAt, 0, now + 86400000, now),
    savedAt: clamp(raw.savedAt, 0, now + 86400000, now),
  };

  syncOfflineProgress(state, now);
  return { ok: true, state };
}

export function encodeSave(state) {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  return SAVE_PREFIX + bytesToBase64(bytes);
}

export function decodeSave(code, now = Date.now()) {
  if (typeof code !== 'string') return { ok: false, error: '请输入有效的存档码' };
  const trimmed = code.trim();
  if (!trimmed.startsWith(SAVE_PREFIX)) {
    return { ok: false, error: '存档码应以 SPD2: 开头' };
  }
  try {
    const b64 = trimmed.slice(SAVE_PREFIX.length);
    if (!b64) return { ok: false, error: '存档码内容为空' };
    const jsonStr = new TextDecoder('utf-8', { fatal: true }).decode(base64ToBytes(b64));
    return validateAndSanitizeState(JSON.parse(jsonStr), now);
  } catch {
    return { ok: false, error: '存档码损坏或复制不完整' };
  }
}

export function saveToLocalStorage(state, storage = typeof globalThis !== 'undefined' ? globalThis.localStorage : null) {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, encodeSave(state));
    return true;
  } catch {
    return false;
  }
}

export function loadFromLocalStorage(now = Date.now(), storage = typeof globalThis !== 'undefined' ? globalThis.localStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return null;
    const res = decodeSave(raw, now);
    return res.ok ? res.state : null;
  } catch {
    return null;
  }
}

export function clearLocalStorage(storage = typeof globalThis !== 'undefined' ? globalThis.localStorage : null) {
  if (!storage) return false;
  try {
    storage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}
