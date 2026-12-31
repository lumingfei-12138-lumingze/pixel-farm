export const APP_VERSION = 14;

export const TILE_SIZE = 32;
export const VIEW_COLS = 9;
export const VIEW_ROWS = 13;
export const VIEW_W = VIEW_COLS * TILE_SIZE; // 288 (close-up)
export const VIEW_H = VIEW_ROWS * TILE_SIZE; // 416
export const WIDE_VIEW_W = 384; // 12 cols wide (exact 288/416 aspect ratio)
export const WIDE_VIEW_H = 555; // ~17.3 rows tall

export const OUTDOOR_COLS = 60;
export const OUTDOOR_ROWS = 52;
export const INDOOR_COLS = 15;
export const INDOOR_ROWS = 12;

export const SAVE_VERSION = 2;
export const SAVE_KEY = 'stardew_pocket_v2';
export const SAVE_PREFIX = 'SPD2:';

// 8 crops with real Honeybell 32x32 pixel art, single vs multi-harvest & star quality
export const CROPS = {
  carrot: {
    id: 'carrot',
    name: '胡萝卜',
    seedCost: 10,
    sellPrice: 24,
    growSeconds: 25,
    regrowSeconds: 0,
    sprite: 'crop_carrots',
    color: '#f28b30',
    desc: '生长快，新手首选',
    goldBonus: 0,
  },
  cabbage: {
    id: 'cabbage',
    name: '卷心菜',
    seedCost: 20,
    sellPrice: 50,
    growSeconds: 45,
    regrowSeconds: 0,
    sprite: 'crop_cabbage',
    color: '#6ec452',
    desc: '清脆饱满，利润不错',
    goldBonus: 0,
  },
  tulip: {
    id: 'tulip',
    name: '红郁金香',
    seedCost: 25,
    sellPrice: 62,
    growSeconds: 50,
    regrowSeconds: 0,
    sprite: 'crop_red_tulips',
    color: '#e64d5a',
    desc: '装点院子也很美',
    goldBonus: 0.05,
  },
  strawberry: {
    id: 'strawberry',
    name: '草莓',
    seedCost: 40,
    sellPrice: 45,
    growSeconds: 60,
    regrowSeconds: 30,
    sprite: 'crop_strawberries',
    color: '#ea3b58',
    desc: '可反复收获！（每30s）',
    goldBonus: 0.05,
  },
  sunflower: {
    id: 'sunflower',
    name: '向日葵',
    seedCost: 35,
    sellPrice: 85,
    growSeconds: 70,
    regrowSeconds: 0,
    sprite: 'crop_sunflowers',
    color: '#f5bf33',
    desc: '金灿灿的阳光作物',
    goldBonus: 0.05,
  },
  lavender: {
    id: 'lavender',
    name: '薰衣草',
    seedCost: 45,
    sellPrice: 55,
    growSeconds: 75,
    regrowSeconds: 35,
    sprite: 'crop_lavender',
    color: '#8f69e0',
    desc: '可反复收获！（每35s）',
    goldBonus: 0.05,
  },
  gold_tulip: {
    id: 'gold_tulip',
    name: '金郁金香',
    seedCost: 50,
    sellPrice: 135,
    growSeconds: 90,
    regrowSeconds: 0,
    sprite: 'crop_yellow_tulips',
    color: '#ffd845',
    desc: '高金星概率稀有花',
    goldBonus: 0.25,
  },
  pumpkin: {
    id: 'pumpkin',
    name: '大南瓜',
    seedCost: 60,
    sellPrice: 165,
    growSeconds: 110,
    regrowSeconds: 0,
    sprite: 'crop_pumpkin',
    color: '#ee7b22',
    desc: '镇场高价秋日大作',
    goldBonus: 0.1,
  },
};

export const CROP_ORDER = [
  'carrot',
  'cabbage',
  'tulip',
  'strawberry',
  'sunflower',
  'lavender',
  'gold_tulip',
  'pumpkin',
];

export const QUALITY_INFO = {
  normal: { id: 'normal', label: '普通', mult: 1.0, staminaGain: 18, color: '#f7e2b6' },
  silver: { id: 'silver', label: '银星', mult: 1.25, staminaGain: 23, color: '#d8e2ec' },
  gold: { id: 'gold', label: '金星', mult: 1.5, staminaGain: 28, color: '#ffd94a' },
};

// Seasons (7 days per season) & Rainy weather
export const DAYS_PER_SEASON = 7;
export const RAIN_CHANCE = 0.3;
export const SEASONS = [
  { id: 'spring', name: '春', icon: '🌸', tint: 'rgba(255, 210, 226, 0.05)' },
  { id: 'summer', name: '夏', icon: '☀️', tint: 'rgba(255, 232, 130, 0.06)' },
  { id: 'autumn', name: '秋', icon: '🍁', tint: 'rgba(235, 136, 52, 0.11)' },
  { id: 'winter', name: '冬', icon: '❄️', tint: 'rgba(180, 220, 255, 0.12)' },
];

// 5 Fishing species (pier / ocean)
export const FISH_SPECIES = {
  sardine: { id: 'sardine', name: '沙丁鱼', sellPrice: 22, staminaGain: 14, sprite: 'icon_fish', color: '#78b8de', speed: 0.9, weight: 35, rarity: '常见' },
  sea_bass: { id: 'sea_bass', name: '海鲈鱼', sellPrice: 40, staminaGain: 18, sprite: 'icon_fish', color: '#589fc4', speed: 1.15, weight: 28, rarity: '常见' },
  clownfish: { id: 'clownfish', name: '小丑鱼', sellPrice: 55, staminaGain: 20, sprite: 'icon_fish', color: '#f58c38', speed: 1.35, weight: 20, rarity: '少见' },
  tuna: { id: 'tuna', name: '金枪鱼', sellPrice: 82, staminaGain: 26, sprite: 'icon_fish', color: '#4576b8', speed: 1.65, weight: 12, rarity: '稀有' },
  gold_koi: { id: 'gold_koi', name: '锦鲤王', sellPrice: 145, staminaGain: 34, sprite: 'icon_fish', color: '#ffd447', speed: 1.9, weight: 5, rarity: '传说' },
};
export const FISH_ORDER = ['sardine', 'sea_bass', 'clownfish', 'tuna', 'gold_koi'];

// Beach & Forest foraging items
export const FORAGE_ITEMS = {
  seashell: { id: 'seashell', name: '贝壳', sellPrice: 18, staminaGain: 10, sprite: 'detail_seashell', color: '#f5d9c6' },
  starfish: { id: 'starfish', name: '海星', sellPrice: 28, staminaGain: 12, sprite: 'detail_starfish', color: '#f58c6c' },
  forest_mushroom: { id: 'forest_mushroom', name: '荧光蘑菇', sellPrice: 34, staminaGain: 24, sprite: 'prop_glowing_mushrooms', color: '#78e6b8' },
};
export const FORAGE_ORDER = ['seashell', 'starfish', 'forest_mushroom'];

// Artisan & animal products
export const ARTISAN_ITEMS = {
  egg: { id: 'egg', name: '土鸡蛋', sellPrice: 32, staminaGain: 22, sprite: 'icon_egg', color: '#fff2d0' },
  jam: { id: 'jam', name: '鲜果酱', sellPrice: 60, staminaGain: 32, sprite: 'ui_honey', color: '#f5b041' },
};
export const ARTISAN_ORDER = ['egg', 'jam'];

// Unified 17-entry collection catalog
export const COLLECTION_ITEMS = [
  ...CROP_ORDER,
  ...FISH_ORDER,
  ...FORAGE_ORDER,
  ...ARTISAN_ORDER,
];

export function getItemInfo(itemId) {
  if (CROPS[itemId]) {
    const c = CROPS[itemId];
    return { id: c.id, category: 'crop', name: c.name, sellPrice: c.sellPrice, staminaGain: 18, sprite: c.sprite, color: c.color };
  }
  if (FISH_SPECIES[itemId]) {
    const f = FISH_SPECIES[itemId];
    return { id: f.id, category: 'fish', name: f.name, sellPrice: f.sellPrice, staminaGain: f.staminaGain, sprite: f.sprite, color: f.color };
  }
  if (FORAGE_ITEMS[itemId]) {
    const g = FORAGE_ITEMS[itemId];
    return { id: g.id, category: 'forage', name: g.name, sellPrice: g.sellPrice, staminaGain: g.staminaGain, sprite: g.sprite, color: g.color };
  }
  if (ARTISAN_ITEMS[itemId]) {
    const a = ARTISAN_ITEMS[itemId];
    return { id: a.id, category: 'artisan', name: a.name, sellPrice: a.sellPrice, staminaGain: a.staminaGain, sprite: a.sprite, color: a.color };
  }
  return null;
}

export const PIP_SHEET = { cell: 32, cols: 8, frames: 8 };
export const BOAT_SHEET = { cell: 128, cols: 8, frames: 8 };
export const CAMPFIRE_SHEET = { cell: 64, cols: 8, frames: 8 };

// Interactive Town NPCs (verified PNG IHDR dimensions)
export const TOWN_NPCS = [
  {
    id: 'barnaby',
    name: '林爷爷',
    role: '蜂蜜养蜂人',
    x: 30,
    y: 24,
    sheet: 'npc_barnaby',
    cellW: 96,
    cellH: 64,
    row: 0,
    frames: 9,
    drawW: 66,
    drawH: 44,
    greeting: '早安呀孩子！闻闻这股花蜜香，我刚泡好热蜂蜜茶，快喝一口补补体力！',
    perkLabel: '喝热蜂蜜茶 (+20⚡ 每日1次)',
  },
  {
    id: 'borin',
    name: '老周',
    role: '小镇铁匠',
    x: 44,
    y: 8,
    sheet: 'npc_borin',
    cellW: 64,
    cellH: 64,
    row: 0,
    frames: 9,
    drawW: 52,
    drawH: 52,
    greeting: '叮叮当当！欢迎来小镇广场工坊，背包里的收成我都能按市价直接收！',
    perkLabel: '打开背包 / 立即售卖',
  },
  {
    id: 'mirelle',
    name: '米蕾',
    role: '森林草药巫师',
    x: 28,
    y: 39,
    sheet: 'npc_mirelle',
    cellW: 96,
    cellH: 96,
    row: 0,
    frames: 9,
    drawW: 64,
    drawH: 64,
    greeting: '咕嘟咕嘟…森林深处的荧光蘑菇可都是宝贝。拿一袋秘制魔力肥料带回农场吧！',
    perkLabel: '领取秘制肥料 (+1袋 每日1次)',
  },
  {
    id: 'kestrel',
    name: '小豆',
    role: '森林探险家',
    x: 39,
    y: 41,
    sheet: 'npc_kestrel',
    cellW: 64,
    cellH: 64,
    row: 4,
    frames: 6,
    drawW: 50,
    drawH: 50,
    greeting: '松林里的篝火超暖和！往东走能去金色海滨和灯塔，栈桥尽头还能钓到稀有的锦鲤王哦！',
    perkLabel: '打开每日村民订单',
  },
];

// Furniture catalog across Outdoor and Indoor scenes
export const FURNITURE = {
  // Outdoor
  garden_bench: {
    id: 'garden_bench',
    scene: 'outdoor',
    name: '花园长椅',
    price: 35,
    sprite: 'prop_garden_bench',
    w: 44,
    h: 44,
    solid: true,
    layer: 'entity',
    desc: '院里歇脚的木长椅',
  },
  picnic_blanket: {
    id: 'picnic_blanket',
    scene: 'outdoor',
    name: '野餐格毯',
    price: 30,
    sprite: 'prop_picnic_blanket',
    w: 44,
    h: 40,
    solid: false,
    layer: 'floor',
    desc: '铺在草地上的格子毯',
  },
  flower_pot: {
    id: 'flower_pot',
    scene: 'outdoor',
    name: '橘花陶盆',
    price: 20,
    sprite: 'prop_flower_pot',
    w: 32,
    h: 36,
    solid: true,
    layer: 'entity',
    desc: '温暖的小盆栽',
  },
  scarecrow: {
    id: 'scarecrow',
    scene: 'outdoor',
    name: '稻草人',
    price: 55,
    sprite: 'prop_scarecrow',
    w: 40,
    h: 46,
    solid: true,
    layer: 'entity',
    desc: '守护田野的小帮手',
  },
  sprinkler: {
    id: 'sprinkler',
    scene: 'outdoor',
    name: '自动洒水器',
    price: 90,
    sprite: 'prop_sprinkler',
    w: 32,
    h: 32,
    solid: true,
    layer: 'entity',
    isSprinkler: true,
    desc: '每天自动浇湿十字 4 格',
  },
  rose_arch: {
    id: 'rose_arch',
    scene: 'outdoor',
    name: '玫瑰花拱',
    price: 75,
    sprite: 'prop_rose_arch',
    w: 50,
    h: 52,
    solid: false,
    layer: 'entity',
    desc: '浪漫的花园装饰拱门',
  },
  preserves_jar: {
    id: 'preserves_jar',
    scene: 'outdoor',
    name: '果酱木桶',
    price: 65,
    sprite: 'int_barrel_keg',
    w: 32,
    h: 36,
    solid: true,
    layer: 'entity',
    isBarrel: true,
    desc: '投入作物酿出2.5倍价鲜果酱',
  },

  // Indoor
  bed_single_red: {
    id: 'bed_single_red',
    scene: 'indoor',
    name: '单人红木床',
    price: 60,
    sprite: 'int_bed_single_red',
    w: 34,
    h: 52,
    solid: true,
    layer: 'entity',
    isBed: true,
    desc: '点击睡觉回满体力推进生长',
  },
  bed_double: {
    id: 'bed_double',
    scene: 'indoor',
    name: '双人豪华床',
    price: 160,
    sprite: 'int_bed_double',
    w: 50,
    h: 52,
    solid: true,
    layer: 'entity',
    isBed: true,
    desc: '宽敞软糯的大床',
  },
  couch_red: {
    id: 'couch_red',
    scene: 'indoor',
    name: '复古红沙发',
    price: 70,
    sprite: 'int_couch_red',
    w: 52,
    h: 34,
    solid: true,
    layer: 'entity',
    desc: '温暖的客厅主沙发',
  },
  couch_blue: {
    id: 'couch_blue',
    scene: 'indoor',
    name: '海风蓝沙发',
    price: 70,
    sprite: 'int_couch_blue',
    w: 52,
    h: 34,
    solid: true,
    layer: 'entity',
    desc: '清新的蓝调布艺沙发',
  },
  rug_round: {
    id: 'rug_round',
    scene: 'indoor',
    name: '森林圆地毯',
    price: 30,
    sprite: 'int_rug_round',
    w: 44,
    h: 34,
    solid: false,
    layer: 'floor',
    isPetSpot: true,
    desc: '毛孩子最爱趴这晒太阳',
  },
  rug_red: {
    id: 'rug_red',
    scene: 'indoor',
    name: '暖红长地毯',
    price: 35,
    sprite: 'int_rug_red',
    w: 48,
    h: 34,
    solid: false,
    layer: 'floor',
    isPetSpot: true,
    desc: '铺在沙发前的绒毯',
  },
  rug_fur: {
    id: 'rug_fur',
    scene: 'indoor',
    name: '编织毛绒毯',
    price: 40,
    sprite: 'int_rug_fur',
    w: 46,
    h: 34,
    solid: false,
    layer: 'floor',
    isPetSpot: true,
    desc: '软软的温暖地板毯',
  },
  cat_tree: {
    id: 'cat_tree',
    scene: 'indoor',
    name: '多层猫爬架',
    price: 85,
    sprite: 'custom_cat_tree',
    w: 42,
    h: 54,
    solid: false,
    layer: 'entity',
    isPetSpot: true,
    desc: '剑麻柱配奶油猫窝',
  },
  pet_bed: {
    id: 'pet_bed',
    scene: 'indoor',
    name: '藤编宠物窝',
    price: 45,
    sprite: 'custom_pet_bed',
    w: 34,
    h: 32,
    solid: false,
    layer: 'floor',
    isPetSpot: true,
    desc: '金毛和猫猫都爱睡里面',
  },
  pet_bowl: {
    id: 'pet_bowl',
    scene: 'indoor',
    name: '双格食水盆',
    price: 25,
    sprite: 'custom_pet_bowl',
    w: 32,
    h: 28,
    solid: false,
    layer: 'floor',
    isPetSpot: true,
    desc: '满满狗粮猫粮与清水',
  },
  shelf_books: {
    id: 'shelf_books',
    scene: 'indoor',
    name: '满架书柜',
    price: 55,
    sprite: 'int_shelf_books',
    w: 34,
    h: 52,
    solid: true,
    layer: 'entity',
    desc: '装满田园图鉴的小书架',
  },
  fireplace: {
    id: 'fireplace',
    scene: 'indoor',
    name: '砖石壁炉',
    price: 110,
    sprite: 'int_fireplace',
    w: 48,
    h: 50,
    solid: true,
    layer: 'entity',
    isWarmGlow: true,
    desc: '噼啪作响的温暖炉火',
  },
  floor_lamp: {
    id: 'floor_lamp',
    scene: 'indoor',
    name: '暖光落地灯',
    price: 40,
    sprite: 'int_floor_lamp',
    w: 28,
    h: 48,
    solid: true,
    layer: 'entity',
    isWarmGlow: true,
    desc: '晚上亮起柔和黄光',
  },
  table_wood: {
    id: 'table_wood',
    scene: 'indoor',
    name: '原木餐桌',
    price: 45,
    sprite: 'int_table_wood',
    w: 40,
    h: 36,
    solid: true,
    layer: 'entity',
    desc: '结实的乡村木桌',
  },
  chair_wood: {
    id: 'chair_wood',
    scene: 'indoor',
    name: '实木靠椅',
    price: 20,
    sprite: 'int_chair_wood',
    w: 28,
    h: 34,
    solid: true,
    layer: 'entity',
    desc: '小巧可爱的餐椅',
  },
  plant_flowers: {
    id: 'plant_flowers',
    scene: 'indoor',
    name: '窗台花盆',
    price: 25,
    sprite: 'int_plant_flowers',
    w: 28,
    h: 34,
    solid: true,
    layer: 'entity',
    desc: '点亮室内的鲜花',
  },
  plant_fern: {
    id: 'plant_fern',
    scene: 'indoor',
    name: '蕨类绿植',
    price: 25,
    sprite: 'int_plant_fern',
    w: 30,
    h: 36,
    solid: true,
    layer: 'entity',
    desc: '生机勃勃的大叶绿植',
  },
};

export const OUTDOOR_FURNITURE_ORDER = [
  'garden_bench',
  'picnic_blanket',
  'flower_pot',
  'scarecrow',
  'sprinkler',
  'preserves_jar',
  'rose_arch',
];

export const INDOOR_FURNITURE_ORDER = [
  'couch_red',
  'couch_blue',
  'cat_tree',
  'pet_bed',
  'pet_bowl',
  'rug_round',
  'rug_red',
  'rug_fur',
  'shelf_books',
  'fireplace',
  'floor_lamp',
  'table_wood',
  'chair_wood',
  'plant_flowers',
  'plant_fern',
  'bed_double',
];

export const WALLPAPERS = {
  cream_wood: { id: 'cream_wood', name: '奶油木纹', price: 0, top: '#e6c999', mid: '#d8b279', stripe: '#c99f62', wainscot: '#8f5a30' },
  sage_floral: { id: 'sage_floral', name: '鼠尾草绿', price: 35, top: '#a8c79d', mid: '#8eb183', stripe: '#7c9f72', wainscot: '#6b4728' },
  warm_brick: { id: 'warm_brick', name: '复古暖砖', price: 45, top: '#c46c52', mid: '#ab553e', stripe: '#8e3f2d', wainscot: '#5c341d' },
  sky_stripe: { id: 'sky_stripe', name: '海风蓝纹', price: 40, top: '#a3c8df', mid: '#86b2ce', stripe: '#74a2bf', wainscot: '#7c5332' },
};

export const WALLPAPER_ORDER = ['cream_wood', 'sage_floral', 'warm_brick', 'sky_stripe'];

export const FLOORINGS = {
  honey_plank: { id: 'honey_plank', name: '蜂蜜木板', price: 0, useCabinFloor: true, base: '#c48342', alt: '#b37134', line: '#7d4b20' },
  cozy_carpet: { id: 'cozy_carpet', name: '暖杏绒毯', price: 35, useCabinFloor: false, base: '#e2cba2', alt: '#d6bc8f', line: '#c4a673' },
  cottage_tile: { id: 'cottage_tile', name: '奶油格砖', price: 40, useCabinFloor: false, base: '#efe4cf', alt: '#c9b595', line: '#9e8868' },
  sakura_wood: { id: 'sakura_wood', name: '樱粉原木', price: 45, useCabinFloor: false, base: '#d9a494', alt: '#c98e7e', line: '#996254' },
};

export const FLOORING_ORDER = ['honey_plank', 'cozy_carpet', 'cottage_tile', 'sakura_wood'];

export const OUTFITS = {
  none: { id: 'none', name: '无配饰', price: 0, sprite: null },
  bow: { id: 'bow', name: '红蝴蝶结', price: 0, sprite: 'outfit_bow' },
  straw_hat: { id: 'straw_hat', name: '小草帽', price: 35, sprite: 'outfit_hat' },
  scarf: { id: 'scarf', name: '小红围巾', price: 45, sprite: 'outfit_scarf' },
};

export const OUTFIT_ORDER = ['none', 'bow', 'straw_hat', 'scarf'];

export const POPPY_SHEET = {
  cellW: 96,
  cellH: 64,
  cols: 9,
  rows: 7,
  walkRows: { s: 0, e: 1, n: 2, w: 3 },
  walkFrames: 8,
  idleRows: { s: 4, e: 5 },
  idleFrames: 6,
  hoeRow: 6,
  hoeFrames: 9,
};

export const PET_SPECIES = {
  golden: {
    id: 'golden',
    label: '金毛',
    defaultName: '阳光',
    treat: '肉干棒',
    sound: 'petDog',
    sheet: 'pet_golden',
    idleFrames: 4,
    walkFrames: 4,
    cols: 4,
    cell: 64,
    drawSize: 44,
    headOffsetY: -6,
  },
  cat: {
    id: 'cat',
    label: '橘猫',
    defaultName: '团子',
    treat: '小鱼干',
    sound: 'petCat',
    sheet: 'pet_cat',
    idleFrames: 6,
    walkFrames: 8,
    cols: 8,
    cell: 64,
    drawSize: 40,
    headOffsetY: -5,
  },
  corgi: {
    id: 'corgi',
    label: '柯基',
    defaultName: '布丁',
    treat: '小饼干',
    sound: 'petDog',
    sheet: 'pet_corgi',
    idleFrames: 8,
    walkFrames: 8,
    cols: 8,
    cell: 48,
    drawSize: 38,
    headOffsetY: -5,
    walkRow: 0,
    idleRow: 1,
  },
};

export const PET_SPECIES_ORDER = ['golden', 'cat', 'corgi'];

// Gameplay tuning
export const INITIAL_COINS = 120;
export const MAX_STAMINA = 100;
export const STAMINA_TILL = 4;
export const STAMINA_WATER = 2;
export const MAX_WATER_CAN = 20;

export const FERTILIZER_COST = 15;
export const FERTILIZER_GROWTH_MULT = 1.4;
export const WATERED_GROWTH_MULT = 1.35;
export const SLEEP_WATERED_GAIN = 0.55;
export const SLEEP_DRY_GAIN = 0.15;
export const SHIPPING_BONUS_RATE = 0.1; // +10% morning shipping bonus

export const FEED_COST = 10;
export const FEED_HUNGER_GAIN = 35;
export const FEED_AFFECTION_GAIN = 10;
export const PET_AFFECTION_GAIN = 6;
export const PET_COOLDOWN_MS = 2000;
export const ADOPT_SECOND_PET_COST = 80;
export const AFFECTION_PER_LEVEL = 25;
export const HUNGER_DECAY_PER_MINUTE = 0.25;
export const HUNGER_FLOOR = 15;
export const MAX_PETS = 2;

export const COOP_COST = 120;
export const FISH_STAMINA = 3;
export const BARREL_BREW_SECONDS = 25;
export const BEACH_MAX_ITEMS = 10;
export const FOREST_MAX_ITEMS = 5;
export const PLAYER_WALK_SPEED = 5.4;
export const PLAYER_JOY_SPEED = 4.8;

export const CREDITS_LIST = [
  { name: 'Honeybell Seaside Farm、Christmas Village & Emberforge Outpost (CC0)', desc: '草帽农夫、Blob47 耕地/海边、风车/谷仓/花房/船屋/灯塔/铁匠铺、森林帐篷篝火、4位小镇村民、鸡舍与木纹 UI' },
  { name: 'RPG Pixel Pack (CC0 美术)', desc: '室内床、沙发、书架、壁炉、地毯、灯具、绿植、果酱木桶与门窗家具' },
  { name: '金毛 & 宠物家具定制素材', desc: '金毛巡回犬精灵表、猫爬架、藤编宠物窝、双格食水盆、配饰与小鱼/鸡蛋图标' },
];
