// Local CC0 & custom pixel asset loader (100% offline, zero external URLs)

const IMAGE_MANIFEST = {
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
  tree_oak: './assets/honeybell/buildings/oak-tree.png',
  tree_cherry: './assets/honeybell/buildings/cherry-tree.png',
  tree_apple: './assets/honeybell/buildings/apple-tree.png',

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
  // Icon preview for sprinkler in shop card
  prop_sprinkler: './assets/honeybell/props/watering-can.png',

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

  // UI icons
  ui_hoe: './assets/honeybell/ui/hoe.png',
  ui_watering_can: './assets/honeybell/ui/watering-can.png',
  ui_seeds: './assets/honeybell/ui/seeds.png',
  ui_basket: './assets/honeybell/ui/basket.png',
  ui_coin: './assets/honeybell/ui/coin.png',
  ui_sun: './assets/honeybell/ui/sun.png',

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
  custom_cat_tree: './assets/custom/cat-tree.png',
  custom_pet_bed: './assets/custom/pet-bed.png',
  custom_pet_bowl: './assets/custom/pet-bowl.png',
};

export function getImageUrl(key) {
  return IMAGE_MANIFEST[key] || '';
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generates a moist dark-brown wet-soil Blob47 atlas from dry soil-tiles.png
 * while preserving the crisp bright-green meadow borders untouched!
 */
function buildWetSoilAtlas(dryImg) {
  if (!dryImg) return null;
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
    // Detect warm brown soil pixels (red meaningfully higher than green) and darken them
    if (r > g + 12 && r > b + 20) {
      d[i] = Math.round(r * 0.56);
      d[i + 1] = Math.round(g * 0.5);
      d[i + 2] = Math.round(b * 0.48);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return c;
}

export async function loadAllAssets() {
  const images = {};
  const entries = Object.entries(IMAGE_MANIFEST);
  await Promise.all(
    entries.map(async ([key, src]) => {
      images[key] = await loadImage(src);
    })
  );

  // Build wet soil tinted atlas once
  images.soil_tiles_wet = buildWetSoilAtlas(images.soil_tiles);

  // Pre-build a crisp first-frame thumbnail data URL for sprinkler shop UI
  if (images.prop_sprinkler_sheet) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(images.prop_sprinkler_sheet, 0, 0, 64, 64, 0, 0, 48, 48);
    images.sprinkler_icon_url = c.toDataURL('image/png');
  }

  // Also pre-build clean idle portrait thumbnails for pets in HUD/drawer
  images.pet_thumbs = {};
  const makeThumb = (sheet, cell, sx = 0, sy = 0) => {
    if (!sheet) return '';
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, sx, sy, cell, cell, 0, 0, 48, 48);
    return c.toDataURL('image/png');
  };
  images.pet_thumbs.golden = makeThumb(images.pet_golden, 64, 0, 0);
  images.pet_thumbs.cat = makeThumb(images.pet_cat, 64, 0, 0);
  images.pet_thumbs.corgi = makeThumb(images.pet_corgi, 48, 0, 48);

  return images;
}
