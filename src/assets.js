// Local CC0 & custom pixel asset loader (non-blocking, priority queue, timeout + retry)

export const IMAGE_MANIFEST = {
  // Farmer & pets
  poppy: './assets/honeybell/poppy.png',
  pet_golden: './assets/custom/golden-retriever.png',
  pet_cat: './assets/honeybell/ginger-cat.png',
  pet_corgi: './assets/honeybell/corgi.png',
  outfit_bow: './assets/custom/outfit-bow.png',
  outfit_hat: './assets/custom/outfit-hat.png',
  outfit_scarf: './assets/custom/outfit-scarf.png',

  // Tilesets
  soil_tiles: './assets/honeybell/tiles/soil-tiles.png',
  soil_variants: './assets/honeybell/tiles/soil-variants.png',
  sea_tiles: './assets/honeybell/tiles/sea-tiles.png',
  sand_tiles: './assets/honeybell/tiles/sand-tiles.png',
  cabin_floor: './assets/interior/cabin-floor.png',

  // Buildings & trees
  cottage: './assets/honeybell/buildings/beehive-cottage.png',
  bldg_red_barn: './assets/honeybell/buildings/red-barn.png',
  bldg_windmill: './assets/honeybell/buildings/windmill.png',
  bldg_greenhouse: './assets/honeybell/buildings/greenhouse.png',
  bldg_boathouse: './assets/honeybell/buildings/boathouse.png',
  bldg_lighthouse: './assets/honeybell/buildings/lighthouse.png',
  bldg_smithy_roof: './assets/town/smithy-roof.png',
  bldg_camp_tent: './assets/town/camp-tent.png',
  tree_oak: './assets/honeybell/buildings/oak-tree.png',
  tree_cherry: './assets/honeybell/buildings/cherry-tree.png',
  tree_apple: './assets/honeybell/buildings/apple-tree.png',
  tree_pine: './assets/town/pine-tree.png',

  // Town NPCs & animated campfire
  npc_barnaby: './assets/honeybell/npc-barnaby.png',
  npc_borin: './assets/town/npc-borin.png',
  npc_mirelle: './assets/town/npc-mirelle.png',
  npc_kestrel: './assets/town/npc-kestrel.png',
  prop_campfire: './assets/town/campfire.png',

  // Outdoor props & static decor
  prop_garden_bench: './assets/honeybell/props/garden-bench.png',
  prop_stone_well: './assets/honeybell/props/stone-well.png',
  prop_picnic_blanket: './assets/honeybell/props/picnic-blanket.png',
  prop_lily_pond: './assets/honeybell/props/lily-pond.png',
  prop_scarecrow: './assets/honeybell/props/scarecrow.png',
  prop_sunflowers: './assets/honeybell/props/sunflowers.png',
  prop_lavender: './assets/honeybell/props/lavender.png',
  prop_honey_crate: './assets/honeybell/props/honey-crate.png',
  prop_stepping_stones: './assets/honeybell/props/stepping-stones.png',
  prop_flower_wheelbarrow: './assets/honeybell/props/flower-wheelbarrow.png',
  prop_rose_arch: './assets/honeybell/props/rose-arch.png',
  prop_picket_fence: './assets/honeybell/props/picket-fence.png',
  prop_flower_pot: './assets/honeybell/props/flower-pot.png',
  prop_red_rose_bush: './assets/honeybell/props/red-rose-bush.png',
  prop_sprinkler_sheet: './assets/honeybell/sprinkler.png',
  prop_sprinkler: './assets/honeybell/props/watering-can.png',
  prop_pier: './assets/honeybell/props/pier.png',
  prop_chicken_coop: './assets/honeybell/props/chicken-coop.png',
  prop_signpost: './assets/honeybell/props/signpost.png',
  pip_hen: './assets/honeybell/pip-hen.png',
  sailboat: './assets/honeybell/sailboat.png',
  prop_beach_umbrella: './assets/honeybell/props/beach-umbrella.png',
  prop_beehive_yellow: './assets/honeybell/props/beehive-yellow.png',
  prop_beehive_pink: './assets/honeybell/props/beehive-pink.png',
  prop_beehive_blue: './assets/honeybell/props/beehive-blue.png',
  prop_hay_bales: './assets/honeybell/props/hay-bales.png',
  prop_log_pile: './assets/honeybell/props/log-pile.png',
  prop_rowing_boat: './assets/honeybell/props/rowing-boat.png',
  prop_sea_buoy: './assets/honeybell/props/sea-buoy.png',
  prop_beach_rock: './assets/honeybell/props/beach-rock.png',
  prop_lantern_post: './assets/town/lantern-post.png',
  prop_log_bench: './assets/town/log-bench.png',
  prop_mossy_boulder: './assets/town/mossy-boulder.png',
  prop_cooking_pot: './assets/town/cooking-pot.png',
  prop_anvil: './assets/town/anvil.png',
  prop_chopping_stump: './assets/town/chopping-stump.png',
  prop_glowing_mushrooms: './assets/town/glowing-mushrooms.png',
  detail_crab: './assets/honeybell/crops/crab.png',

  // Crops & tiny details
  crop_seedling: './assets/honeybell/crops/seedling.png',
  crop_carrots: './assets/honeybell/crops/carrots.png',
  crop_cabbage: './assets/honeybell/crops/cabbage.png',
  crop_strawberries: './assets/honeybell/crops/strawberries.png',
  crop_pumpkin: './assets/honeybell/crops/pumpkin.png',
  crop_red_tulips: './assets/honeybell/crops/red-tulips.png',
  crop_yellow_tulips: './assets/honeybell/crops/yellow-tulips.png',
  crop_sunflowers: './assets/honeybell/props/sunflowers.png',
  crop_lavender: './assets/honeybell/props/lavender.png',
  grass_tuft: './assets/honeybell/crops/grass-tuft.png',
  butterfly_blue: './assets/honeybell/crops/butterfly-blue.png',
  butterfly_orange: './assets/honeybell/crops/butterfly-orange.png',
  detail_clover: './assets/honeybell/crops/clover.png',
  detail_daisy: './assets/honeybell/crops/daisy.png',
  detail_buttercup: './assets/honeybell/crops/buttercup.png',
  detail_pebbles: './assets/honeybell/crops/pebbles.png',
  detail_seashell: './assets/honeybell/crops/seashell.png',
  detail_starfish: './assets/honeybell/crops/starfish.png',

  // UI icons
  ui_hoe: './assets/honeybell/ui/hoe.png',
  ui_watering_can: './assets/honeybell/ui/watering-can.png',
  ui_seeds: './assets/honeybell/ui/seeds.png',
  ui_basket: './assets/honeybell/ui/basket.png',
  ui_coin: './assets/honeybell/ui/coin.png',
  ui_sun: './assets/honeybell/ui/sun.png',
  ui_honey: './assets/honeybell/ui/honey.png',
  icon_fish: './assets/custom/icon-fish.png',
  icon_egg: './assets/custom/icon-egg.png',

  // Indoor furniture (CC0 JaiGod + custom pet furniture)
  int_bed_single_red: './assets/interior/bed_single_red.png',
  int_bed_double: './assets/interior/bed_double.png',
  int_couch_red: './assets/interior/couch_red.png',
  int_couch_blue: './assets/interior/couch_blue.png',
  int_chair_wood: './assets/interior/chair_wood.png',
  int_table_wood: './assets/interior/table_wood.png',
  int_shelf_books: './assets/interior/shelf_books.png',
  int_rug_round: './assets/interior/rug_round.png',
  int_rug_red: './assets/interior/rug_red.png',
  int_rug_fur: './assets/interior/rug_fur.png',
  int_fireplace: './assets/interior/fireplace.png',
  int_floor_lamp: './assets/interior/floor_lamp.png',
  int_plant_flowers: './assets/interior/plant_flowers.png',
  int_plant_fern: './assets/interior/plant_fern.png',
  int_wall_window: './assets/interior/wall_window.png',
  int_wall_clock: './assets/interior/wall_clock.png',
  int_painting: './assets/interior/painting_landscape.png',
  int_barrel_keg: './assets/interior/barrel_keg.png',
  custom_cat_tree: './assets/custom/cat-tree.png',
  custom_pet_bed: './assets/custom/pet-bed.png',
  custom_pet_bowl: './assets/custom/pet-bowl.png',
};

// Priority sprites needed for the very first outdoor screen (character & pet FIRST!)
export const CORE_ASSET_KEYS = [
  'poppy',
  'pet_golden',
  'outfit_bow',
  'cottage',
  'soil_tiles',
  'tree_cherry',
  'tree_oak',
  'tree_apple',
  'prop_stone_well',
  'prop_honey_crate',
  'prop_signpost',
  'int_barrel_keg',
  'prop_stepping_stones',
  'prop_picket_fence',
  'prop_garden_bench',
  'prop_sunflowers',
  'prop_red_rose_bush',
  'prop_lavender',
  'prop_lily_pond',
  'prop_flower_wheelbarrow',
  'crop_seedling',
  'crop_carrots',
  'grass_tuft',
  'ui_honey',
  'sand_tiles',
  'sea_tiles',
  'prop_pier',
  'detail_seashell',
  'detail_starfish',
];

const CORE_SET = new Set(CORE_ASSET_KEYS);

export function getImageUrl(key) {
  return IMAGE_MANIFEST[key] || '';
}

export function createAssetStore() {
  const total = Object.keys(IMAGE_MANIFEST).length;
  return {
    pet_thumbs: {},
    _coreDone: 0,
    _coreTotal: CORE_ASSET_KEYS.length,
    _done: 0,
    _total: total,
    _coreReady: false,
    _failed: new Set(),
    _retrying: false,
  };
}

function loadImageOnce(src, timeoutMs) {
  return new Promise((resolve) => {
    let settled = false;
    const img = new Image();
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      img.onload = null;
      img.onerror = null;
      img.src = '';
      resolve({ img: null, timedOut: true });
    }, timeoutMs);

    img.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ img, timedOut: false });
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ img: null, timedOut: false });
    };
    img.src = src;
  });
}

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadImageSafe(src, timeoutMs = 15000, retries = 2) {
  let lastTimedOut = false;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) {
      await sleepMs(700 * attempt);
    }
    // Keep clean src on attempt 0 and timeout retries so SW/HTTP cache hits cleanly;
    // append cache-buster only after an actual error or on the final attempt.
    const useBust = attempt > 0 && (!lastTimedOut || attempt === retries);
    const url = useBust ? `${src}${src.includes('?') ? '&' : '?'}r=${attempt}` : src;
    const { img, timedOut } = await loadImageOnce(url, timeoutMs);
    if (img) return img;
    lastTimedOut = timedOut;
  }
  return null;
}

/**
 * Generates a moist dark-brown wet-soil Blob47 atlas from dry soil-tiles.png
 * while preserving the crisp bright-green meadow borders untouched!
 */
function buildWetSoilAtlas(dryImg) {
  if (!dryImg) return null;
  try {
    const c = document.createElement('canvas');
    c.width = dryImg.width;
    c.height = dryImg.height;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(dryImg, 0, 0);
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const a = d[i + 3];
      if (a < 10) continue;
      if (r > g + 12 && r > b + 20) {
        d[i] = Math.round(r * 0.56);
        d[i + 1] = Math.round(g * 0.5);
        d[i + 2] = Math.round(b * 0.48);
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return c;
  } catch {
    return null;
  }
}

function makeThumb(sheet, cell, sx = 0, sy = 0) {
  if (!sheet) return '';
  try {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, sx, sy, cell, cell, 0, 0, 48, 48);
    return c.toDataURL('image/png');
  } catch {
    return '';
  }
}

function buildDerivedAsset(assets, key, img) {
  if (!img) return;
  if (key === 'soil_tiles') {
    assets.soil_tiles_wet = buildWetSoilAtlas(img);
  } else if (key === 'prop_sprinkler_sheet') {
    assets.sprinkler_icon_url = makeThumb(img, 64, 0, 0);
  } else if (key === 'pet_golden') {
    assets.pet_thumbs.golden = makeThumb(img, 64, 0, 0);
  } else if (key === 'pet_cat') {
    assets.pet_thumbs.cat = makeThumb(img, 64, 0, 0);
  } else if (key === 'pet_corgi') {
    assets.pet_thumbs.corgi = makeThumb(img, 48, 0, 48);
  }
}

/**
 * Retries any assets recorded in assets._failed (CORE_SET keys prioritized first).
 */
export async function retryFailedAssets(assets, onProgress = null) {
  if (!assets || assets._retrying || !assets._failed || assets._failed.size === 0) return assets;
  assets._retrying = true;
  try {
    const failedKeys = Array.from(assets._failed);
    failedKeys.sort((a, b) => (CORE_SET.has(a) ? 0 : 1) - (CORE_SET.has(b) ? 0 : 1));
    const queue = [...failedKeys];

    async function worker() {
      while (queue.length > 0) {
        const key = queue.shift();
        const src = IMAGE_MANIFEST[key];
        if (!src || assets[key]) {
          assets._failed.delete(key);
          continue;
        }
        const img = await loadImageSafe(src, 15000, 1);
        if (img) {
          assets[key] = img;
          assets._failed.delete(key);
          buildDerivedAsset(assets, key, img);
          if (onProgress) {
            onProgress({
              key,
              coreDone: assets._coreDone,
              coreTotal: assets._coreTotal,
              done: assets._done,
              total: assets._total,
              coreReady: assets._coreReady,
            });
          }
        }
      }
    }

    await Promise.all(Array.from({ length: 2 }, () => worker()));
  } finally {
    assets._retrying = false;
  }
  return assets;
}

/**
 * Progressively loads CORE_ASSET_KEYS first, then streams remaining sprites in the background.
 * Concurrency 4 + 15s timeout/retry + automatic background recovery keeps slow mobile WebViews reliable.
 */
export function startAssetLoading(assets, onProgress = null, concurrency = 4) {
  const restKeys = Object.keys(IMAGE_MANIFEST).filter((k) => !CORE_SET.has(k));
  const queue = [...CORE_ASSET_KEYS, ...restKeys];

  async function worker() {
    while (queue.length > 0) {
      const key = queue.shift();
      const src = IMAGE_MANIFEST[key];
      const img = await loadImageSafe(src, 15000, 2);
      if (img) {
        assets[key] = img;
        assets._failed.delete(key);
        buildDerivedAsset(assets, key, img);
      } else {
        assets._failed.add(key);
      }
      assets._done += 1;
      if (CORE_SET.has(key)) {
        assets._coreDone += 1;
        if (assets._coreDone >= assets._coreTotal) {
          assets._coreReady = true;
        }
      }
      if (onProgress) {
        onProgress({
          key,
          coreDone: assets._coreDone,
          coreTotal: assets._coreTotal,
          done: assets._done,
          total: assets._total,
          coreReady: assets._coreReady,
        });
      }
    }
  }

  const workers = Array.from({ length: Math.max(1, concurrency) }, () => worker());
  return Promise.all(workers).then(() => {
    assets._coreReady = true;
    // Schedule automatic background retry rounds (4s, 8s, 12s) if any sprites failed on flaky mobile links
    if (assets._failed.size > 0 && typeof setTimeout === 'function') {
      const delays = [4000, 8000, 12000];
      delays.forEach((delayMs) => {
        setTimeout(() => {
          if (assets._failed.size > 0) {
            retryFailedAssets(assets, onProgress).catch(() => {});
          }
        }, delayMs);
      });
    }
    return assets;
  });
}
