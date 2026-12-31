import {
  APP_VERSION,
  TILE_SIZE,
  CROPS,
  CROP_ORDER,
  COLLECTION_ITEMS,
  getItemInfo,
  QUALITY_INFO,
  FURNITURE,
  OUTDOOR_FURNITURE_ORDER,
  INDOOR_FURNITURE_ORDER,
  WALLPAPERS,
  WALLPAPER_ORDER,
  FLOORINGS,
  FLOORING_ORDER,
  OUTFITS,
  OUTFIT_ORDER,
  PET_SPECIES,
  FERTILIZER_COST,
  FEED_COST,
  ADOPT_SECOND_PET_COST,
  COOP_COST,
  TOWN_NPCS,
  CREDITS_LIST,
} from './config.js';
import {
  WELL_TILE,
  TOWN_WELL_TILE,
  SHIPPING_BIN_TILE,
  SIGNPOST_TILE,
  FISH_SPOT_TILE,
  DISTRICTS,
  getDistrictAt,
  isPierTile,
  isWaterTile,
  INDOOR_EXIT_TILE,
  isDoorTrigger,
  isFarmableMeadowTile,
} from './maps.js';
import {
  createInitialState,
  getSeason,
  getSeasonDay,
  getSoilAt,
  getWeedAt,
  resolveOutdoorTileIntent,
  getFurnitureList,
  getFurnitureAt,
  getItemSellPrice,
  getBagTotalForItem,
  isCropReady,
  parseBagKey,
  syncOfflineProgress,
  tillTile,
  plantCrop,
  waterTile,
  refillWateringCan,
  buyFertilizer,
  fertilizeTile,
  harvestCrop,
  eatHarvestedCrop,
  shipHarvestedCrop,
  shipAllHarvested,
  sellHarvestedCropNow,
  getShippingEstimate,
  pickupBeachItem,
  pickupForestItem,
  claimNpcDailyPerk,
  canFulfillOrder,
  completeDailyOrder,
  startFishingCast,
  completeFishingCatch,
  interactBarrel,
  buyChickenCoop,
  pickupCoopEgg,
  claimPetMorningGift,
  sleepUntilMorning,
  switchScene,
  buyFurniture,
  placeFurniture,
  pickupFurniture,
  setWallpaper,
  setFlooring,
  getPetById,
  petAnimal,
  feedAnimal,
  buyOrEquipOutfit,
  togglePetSpecies,
  adoptSecondPet,
  getPetLevel,
  getPetMood,
  isDecoratableTile,
} from './state.js';
import {
  createPlayerRuntime,
  setPlayerDestination,
  updatePlayerRuntime,
  triggerPlayerSwing,
  createPetRuntime,
  updatePetRuntime,
  triggerPetReaction,
  callPetNearPlayer,
} from './entities.js';
import {
  encodeSave,
  decodeSave,
  saveToLocalStorage,
  loadFromLocalStorage,
  clearLocalStorage,
} from './storage.js';
import { createAssetStore, startAssetLoading, retryFailedAssets, getImageUrl } from './assets.js';
import { createRenderer } from './renderer.js';
import { createAudio } from './audio.js';

// ---- Boot state (synchronous, zero top-level await so mobile WebViews never hang!) ----
const canvas = document.getElementById('game-canvas');
const assets = createAssetStore();
const renderer = createRenderer(canvas, assets);
const audio = createAudio();

let state = loadFromLocalStorage(Date.now()) || createInitialState(Date.now());
audio.setEnabled(state.soundEnabled);

let player = createPlayerRuntime(state);
renderer.setWideView(state.wideView !== false);
renderer.snapCamera(player, state.scene);

const petRuntimes = new Map();
function syncPetRuntimes() {
  const ids = new Set(state.pets.map((p) => p.id));
  for (const id of petRuntimes.keys()) {
    if (!ids.has(id)) petRuntimes.delete(id);
  }
  state.pets.forEach((p, idx) => {
    if (!petRuntimes.has(p.id)) {
      petRuntimes.set(p.id, createPetRuntime(p, idx, state));
    }
  });
}
syncPetRuntimes();

// UI State
let activeTab = 'farm'; // 'farm' | 'decor' | 'pet' | 'bag'
let decorSubTab = 'furn'; // 'furn' | 'wall' | 'floor'
let seedPickerOpen = false;
let modalMode = null; // null | 'bag' | 'orders' | 'fishing' | 'world_map' | 'npc' | 'sleep_confirm' | 'morning'
let activeNpc = null;
let currentDistrictId = getDistrictAt(player.wx, player.wy).id;
let lastMorningReport = null;
let resetArmed = false;
let sceneTransitioning = false;
let fishingGame = null; // { fish, barY, barVel, fishY, fishTarget, fishTimer, progress, holding }

// Virtual joystick state
let joyVec = { x: 0, y: 0 };
let joyActiveId = null;

// DOM refs
const elDay = document.getElementById('hud-day');
const elCoins = document.getElementById('hud-coins');
const elCoinChip = document.getElementById('hud-coin-chip');
const elStaminaFill = document.getElementById('hud-stamina-fill');
const elStaminaText = document.getElementById('hud-stamina-text');
const elWater = document.getElementById('hud-water');
const elBtnSound = document.getElementById('btn-sound');
const elBtnScene = document.getElementById('btn-scene-switch');
const elBtnOrders = document.getElementById('btn-orders');
const elBtnMap = document.getElementById('btn-map');
const elBtnZoom = document.getElementById('btn-zoom');
const elBtnJoy = document.getElementById('btn-joy-toggle');
const elJoy = document.getElementById('virtual-joy');
const elJoyKnob = document.getElementById('joy-knob');
const elHint = document.getElementById('context-hint');
const elLoadingBadge = document.getElementById('loading-badge');
const elToast = document.getElementById('toast');
const elFarmTray = document.getElementById('tray-farm');
const elSeedPicker = document.getElementById('picker-seeds');
const elDecorDrawer = document.getElementById('drawer-decor');
const elPetDrawer = document.getElementById('drawer-pet');
const elModalBackdrop = document.getElementById('modal-backdrop');
const elModalPanel = document.getElementById('modal-panel');
const elDockBtns = Array.from(document.querySelectorAll('[data-tab]'));

let toastTimer = null;
function showToast(msg, tone = 'normal') {
  elToast.textContent = msg;
  elToast.dataset.tone = tone;
  elToast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.remove('show'), 2200);
}

function pulseCoins() {
  elCoinChip.classList.remove('pulse');
  void elCoinChip.offsetWidth;
  elCoinChip.classList.add('pulse');
}

function persist() {
  state.savedAt = Date.now();
  saveToLocalStorage(state);
}

function getActivePet() {
  return getPetById(state, state.activePetId);
}

function getFurnThumbUrl(itemId) {
  if (itemId === 'sprinkler' && assets.sprinkler_icon_url) return assets.sprinkler_icon_url;
  const def = FURNITURE[itemId];
  return def ? getImageUrl(def.sprite) : '';
}

function updateHud() {
  const season = getSeason(state.day);
  const sDay = getSeasonDay(state.day);
  const wIcon = state.weather === 'rain' ? '🌧️' : '☀️';
  elDay.textContent = `${season.name}·${sDay}天${wIcon}`;
  elCoins.textContent = `${state.coins}G`;
  const pct = Math.max(0, Math.min(100, Math.round((state.stamina / state.maxStamina) * 100)));
  elStaminaFill.style.width = `${pct}%`;
  elStaminaFill.style.background =
    pct > 50
      ? 'linear-gradient(90deg, #58c247, #b2ea54)'
      : pct > 22
      ? 'linear-gradient(90deg, #f2a93b, #ffe066)'
      : 'linear-gradient(90deg, #e04646, #ff867c)';
  elStaminaText.textContent = `${Math.round(state.stamina)}`;
  elWater.textContent = `${state.waterCan}`;
  elBtnSound.textContent = state.soundEnabled ? '🔊' : '🔇';
  elBtnScene.textContent = state.scene === 'outdoor' ? '🏠 进屋' : '🌾 出门';
  if (elBtnOrders) {
    const readyOrder = (state.dailyOrders || []).some((o) => canFulfillOrder(state, o));
    elBtnOrders.classList.toggle('has-ready', readyOrder);
    elBtnOrders.textContent = readyOrder ? '📋 交付!' : '📋 订单';
  }
  if (elBtnMap) {
    if (state.scene === 'indoor') {
      elBtnMap.textContent = '🗺️ 地图';
    } else {
      const dist = getDistrictAt(player.wx, player.wy);
      elBtnMap.textContent = `🗺️ ${dist.name.slice(-2)}`;
    }
  }
  if (elBtnZoom) {
    const isWide = state.wideView !== false;
    elBtnZoom.textContent = isWide ? '🔍 近景' : '🔍 广角';
    elBtnZoom.classList.toggle('active', isWide);
  }
  elBtnJoy.classList.toggle('active', state.joystickEnabled);
  elJoy.classList.toggle('hidden', !state.joystickEnabled);
}

function updateHint() {
  if (activeTab === 'farm') {
    if (state.scene === 'indoor') {
      elHint.textContent = '点红木床睡觉推进生长 · 点门口地毯出门';
    } else if (state.selectedTool === 'smart') {
      elHint.textContent = '漫步：点草地只走路 · 点耕地/设施互动 · 挖地切「锄头」';
    } else if (state.selectedTool === 'hoe') {
      elHint.textContent = '⛏️ 开垦模式 (-4⚡)：点亮框草地或杂草挖地 · 再点「锄头」退回漫步';
    } else if (state.selectedTool === 'water') {
      elHint.textContent = '水壶 (-2⚡)：点耕地浇水 · 点石井补满 · 再点「水壶」退回漫步';
    } else if (state.selectedTool === 'seed') {
      const c = CROPS[state.selectedCropId];
      elHint.textContent = `已选 ${c.name} (${c.seedCost}G)：点空耕地播种 · 点草地只走路`;
    } else if (state.selectedTool === 'fertilizer') {
      elHint.textContent = `肥料 (剩${state.fertilizer})：点耕地加速+40%并提金星率 · 再点退回漫步`;
    }
  } else if (activeTab === 'decor') {
    const label = state.scene === 'indoor' ? '小屋' : '院子';
    elHint.textContent = `点亮绿格子摆放【${label}】家具 · 点已摆家具收回`;
  } else if (activeTab === 'pet') {
    elHint.textContent = '摸摸、喂食、换装，毛孩子会跟着你进出小屋';
  } else {
    elHint.textContent = '收获作物、出货箱晨间+10%结算与离线存档备份';
  }
}

function renderFarmTray() {
  const curCrop = CROPS[state.selectedCropId];
  const items = [
    { id: 'smart', label: '漫步', sub: '走/互动', img: getImageUrl('ui_sun') },
    { id: 'hoe', label: '锄头', sub: '-4⚡', img: getImageUrl('ui_hoe') },
    { id: 'water', label: '水壶', sub: `${state.waterCan}💧`, img: getImageUrl('ui_watering_can') },
    { id: 'seed', label: curCrop.name, sub: `${curCrop.seedCost}G`, img: getImageUrl(curCrop.sprite) },
    { id: 'fertilizer', label: '肥料', sub: `×${state.fertilizer}`, img: getImageUrl('ui_seeds') },
  ];

  elFarmTray.innerHTML = '';
  for (const it of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn' + (state.selectedTool === it.id ? ' active' : '');
    btn.innerHTML = `
      <img src="${it.img}" class="pixel-img" alt="${it.label}" />
      <span class="tool-label">${it.label}</span>
      <span class="tool-sub">${it.sub}</span>
    `;
    btn.addEventListener('click', () => {
      audio.play('click');
      if (it.id === 'seed') {
        if (state.selectedTool === 'seed') {
          seedPickerOpen = !seedPickerOpen;
        } else {
          state.selectedTool = 'seed';
          seedPickerOpen = true;
        }
      } else if (it.id !== 'smart' && state.selectedTool === it.id) {
        // Re-tap active hoe/water/fertilizer to return cleanly to walk mode
        state.selectedTool = 'smart';
        seedPickerOpen = false;
      } else {
        state.selectedTool = it.id;
        seedPickerOpen = false;
      }
      if (it.id === 'fertilizer' && state.fertilizer <= 0) {
        const buy = buyFertilizer(state, 3);
        if (buy.ok) {
          audio.play('buy');
          pulseCoins();
          showToast(`已购买 3 袋肥料 (-${buy.spent}G)`);
          persist();
          updateHud();
        } else {
          showToast(`买3袋肥料需要 ${FERTILIZER_COST * 3}G`, 'warn');
        }
      }
      renderFarmTray();
      renderSeedPicker();
      updateHint();
    });
    elFarmTray.appendChild(btn);
  }
}

function renderSeedPicker() {
  elSeedPicker.classList.toggle('hidden', !seedPickerOpen || activeTab !== 'farm');
  if (!seedPickerOpen) return;
  elSeedPicker.innerHTML = '';
  for (const cid of CROP_ORDER) {
    const c = CROPS[cid];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'seed-card' + (state.selectedCropId === cid ? ' active' : '');
    card.innerHTML = `
      <img src="${getImageUrl(c.sprite)}" class="pixel-img" alt="${c.name}" />
      <span class="seed-name">${c.name}</span>
      <span class="seed-meta">${c.seedCost}G·${c.regrowSeconds > 0 ? '连收' : `${c.growSeconds}s`}</span>
    `;
    card.addEventListener('click', () => {
      audio.play('click');
      state.selectedCropId = cid;
      state.selectedTool = 'seed';
      seedPickerOpen = false;
      renderFarmTray();
      renderSeedPicker();
      updateHint();
    });
    elSeedPicker.appendChild(card);
  }
}

function renderDecorDrawer() {
  const isIndoor = state.scene === 'indoor';
  if (!isIndoor) decorSubTab = 'furn';

  let html = '';
  if (isIndoor) {
    html += `<div class="decor-subtabs">
      <button type="button" class="subtab-btn ${decorSubTab === 'furn' ? 'active' : ''}" data-dsub="furn">室内家具</button>
      <button type="button" class="subtab-btn ${decorSubTab === 'wall' ? 'active' : ''}" data-dsub="wall">壁纸</button>
      <button type="button" class="subtab-btn ${decorSubTab === 'floor' ? 'active' : ''}" data-dsub="floor">地板</button>
    </div>`;
  } else {
    html += `<div class="coop-banner">
      <img src="${getImageUrl('prop_chicken_coop')}" class="pixel-img" alt="小鸡舍" />
      <div class="coop-banner-info">
        <strong>${state.hasCoop ? '小鸡舍已建成 🐔' : '海边小鸡舍'}</strong>
        <span>${state.hasCoop ? '每天清晨鸡舍前自动产蛋' : '两只母鸡每日产新鲜土鸡蛋'}</span>
      </div>
      ${
        state.hasCoop
          ? '<span style="font-weight:800;color:#3c7328;padding:0 6px">已拥有</span>'
          : `<button type="button" class="furn-buy" id="btn-buy-coop" style="padding:5px 10px">建造 ${COOP_COST}G</button>`
      }
    </div>`;
  }

  html += '<div class="decor-grid">';
  if (decorSubTab === 'furn') {
    const order = isIndoor ? INDOOR_FURNITURE_ORDER : OUTDOOR_FURNITURE_ORDER;
    for (const id of order) {
      const def = FURNITURE[id];
      const owned = state.furnitureInventory[id] || 0;
      const active = state.selectedFurnitureId === id;
      html += `<div class="furn-card ${active ? 'active' : ''}">
        <button type="button" class="furn-pick" data-fpick="${id}" title="${def.desc}">
          <span class="furn-badge">×${owned}</span>
          <img src="${getFurnThumbUrl(id)}" class="pixel-img" alt="${def.name}" />
          <span class="furn-name">${def.name}</span>
        </button>
        <button type="button" class="furn-buy" data-fbuy="${id}">买 ${def.price}G</button>
      </div>`;
    }
  } else if (decorSubTab === 'wall') {
    for (const id of WALLPAPER_ORDER) {
      const wp = WALLPAPERS[id];
      const unlocked = state.unlockedWallpapers.includes(id);
      const active = state.indoorStyle.wallpaper === id;
      html += `<div class="furn-card ${active ? 'active' : ''}">
        <div class="style-swatch" style="background:linear-gradient(180deg, ${wp.top} 0 65%, ${wp.wainscot} 65%)"></div>
        <span class="furn-name" style="text-align:center">${wp.name}</span>
        <button type="button" class="furn-buy" data-wall="${id}">${active ? '使用中' : unlocked ? '换上' : `${wp.price}G`}</button>
      </div>`;
    }
  } else {
    for (const id of FLOORING_ORDER) {
      const fl = FLOORINGS[id];
      const unlocked = state.unlockedFloorings.includes(id);
      const active = state.indoorStyle.flooring === id;
      html += `<div class="furn-card ${active ? 'active' : ''}">
        <div class="style-swatch" style="background:repeating-linear-gradient(90deg, ${fl.base} 0 10px, ${fl.alt} 10px 20px)"></div>
        <span class="furn-name" style="text-align:center">${fl.name}</span>
        <button type="button" class="furn-buy" data-floor="${id}">${active ? '使用中' : unlocked ? '铺上' : `${fl.price}G`}</button>
      </div>`;
    }
  }
  html += '</div>';
  elDecorDrawer.innerHTML = html;

  const btnBuyCoop = elDecorDrawer.querySelector('#btn-buy-coop');
  if (btnBuyCoop) {
    btnBuyCoop.addEventListener('click', () => {
      const res = buyChickenCoop(state, Date.now());
      if (!res.ok) {
        audio.play('error');
        showToast(res.reason === 'no_coins' ? `建造小鸡舍需要 ${res.cost}G` : '小鸡舍已经建好了', 'warn');
        return;
      }
      audio.play('morning');
      pulseCoins();
      showToast('小鸡舍建成！门口送了你 1 枚新鲜土鸡蛋 🥚');
      persist();
      updateHud();
      renderDecorDrawer();
    });
  }

  elDecorDrawer.querySelectorAll('[data-dsub]').forEach((b) => {
    b.addEventListener('click', () => {
      audio.play('click');
      decorSubTab = b.dataset.dsub;
      renderDecorDrawer();
    });
  });

  elDecorDrawer.querySelectorAll('[data-fpick]').forEach((b) => {
    b.addEventListener('click', () => {
      audio.play('click');
      state.selectedFurnitureId = b.dataset.fpick;
      renderDecorDrawer();
    });
  });

  elDecorDrawer.querySelectorAll('[data-fbuy]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.fbuy;
      const res = buyFurniture(state, id);
      if (!res.ok) {
        audio.play('error');
        showToast(`金币不足，需要 ${res.cost}G`, 'warn');
        return;
      }
      state.selectedFurnitureId = id;
      audio.play('buy');
      pulseCoins();
      showToast(`购入【${res.item.name}】，点绿格摆放`);
      persist();
      updateHud();
      renderDecorDrawer();
    });
  });

  elDecorDrawer.querySelectorAll('[data-wall]').forEach((b) => {
    b.addEventListener('click', () => {
      const res = setWallpaper(state, b.dataset.wall);
      if (!res.ok) {
        audio.play('error');
        showToast(`金币不足，需要 ${res.cost}G`, 'warn');
        return;
      }
      audio.play(res.purchased ? 'buy' : 'click');
      if (res.purchased) pulseCoins();
      showToast(`已换上壁纸【${res.wallpaper.name}】`);
      persist();
      updateHud();
      renderDecorDrawer();
    });
  });

  elDecorDrawer.querySelectorAll('[data-floor]').forEach((b) => {
    b.addEventListener('click', () => {
      const res = setFlooring(state, b.dataset.floor);
      if (!res.ok) {
        audio.play('error');
        showToast(`金币不足，需要 ${res.cost}G`, 'warn');
        return;
      }
      audio.play(res.purchased ? 'buy' : 'click');
      if (res.purchased) pulseCoins();
      showToast(`已铺上地板【${res.flooring.name}】`);
      persist();
      updateHud();
      renderDecorDrawer();
    });
  });
}

function renderPetDrawer() {
  const pet = getActivePet();
  if (!pet) return;
  const rt = petRuntimes.get(pet.id);
  const sp = PET_SPECIES[pet.species];
  const lv = getPetLevel(pet.affection);
  const mood = getPetMood(pet, rt?.state);
  const thumb = assets.pet_thumbs[pet.species] || '';

  const switchPetsHtml =
    state.pets.length > 1
      ? `<div class="pet-switch-row">${state.pets
          .map(
            (p) =>
              `<button type="button" class="btn small ${p.id === pet.id ? 'active' : ''}" data-ppick="${p.id}">
                ${PET_SPECIES[p.species].label}·${p.name}
              </button>`
          )
          .join('')}</div>`
      : '';

  const outfitsHtml = OUTFIT_ORDER.map((oid) => {
    const o = OUTFITS[oid];
    const unlocked = state.unlockedOutfits.includes(oid);
    const eq = pet.outfit === oid;
    const icon = o.sprite
      ? `<img src="${getImageUrl(o.sprite)}" class="pixel-img" alt="${o.name}" />`
      : '<span style="font-size:18px;line-height:26px">○</span>';
    return `<button type="button" class="outfit-chip ${eq ? 'active' : ''}" data-outfit="${oid}">
      ${icon}
      <span>${unlocked ? o.name : `${o.name} ${o.price}G`}</span>
    </button>`;
  }).join('');

  elPetDrawer.innerHTML = `
    <div class="pet-head">
      <img src="${thumb}" class="pixel-img pet-avatar" alt="${pet.name}" />
      <div style="flex:1;min-width:0">
        <div class="pet-title">${pet.name} <span class="pet-tag">${sp.label} · ${mood}</span></div>
        <div class="pet-bars">
          <span>饱食 ${Math.round(pet.hunger)}</span>
          <div class="bar"><div class="bar-fill hunger" style="width:${Math.round(pet.hunger)}%"></div></div>
          <span>亲密 Lv.${lv.level}</span>
          <div class="bar"><div class="bar-fill love" style="width:${Math.round((lv.current / lv.next) * 100)}%"></div></div>
        </div>
      </div>
    </div>
    ${switchPetsHtml}
    <div class="pet-actions">
      <button type="button" class="btn primary" id="btn-pet-touch">摸摸 (+6♥)</button>
      <button type="button" class="btn accent" id="btn-pet-feed">喂${sp.treat} (${FEED_COST}G)</button>
    </div>
    <div class="outfit-row">${outfitsHtml}</div>
    <div class="pet-footer">
      <button type="button" class="btn small" id="btn-pet-call">呼唤过来</button>
      <button type="button" class="btn small" id="btn-pet-species">换品种</button>
      ${
        state.pets.length < 2
          ? `<button type="button" class="btn small green" id="btn-pet-adopt">+领养橘猫(${ADOPT_SECOND_PET_COST}G)</button>`
          : ''
      }
    </div>
  `;

  elPetDrawer.querySelectorAll('[data-ppick]').forEach((b) => {
    b.addEventListener('click', () => {
      audio.play('click');
      state.activePetId = b.dataset.ppick;
      renderPetDrawer();
    });
  });

  elPetDrawer.querySelector('#btn-pet-touch').addEventListener('click', () => handlePetTouch(pet));
  elPetDrawer.querySelector('#btn-pet-feed').addEventListener('click', () => handlePetFeed(pet));
  elPetDrawer.querySelector('#btn-pet-call').addEventListener('click', () => {
    const pRt = petRuntimes.get(pet.id);
    if (pRt) {
      const ok = callPetNearPlayer(pRt, player, state);
      audio.play(sp.sound);
      showToast(ok ? `${pet.name} 正欢快地朝你跑来~` : `${pet.name} 就在你身边呢`);
    }
  });
  elPetDrawer.querySelector('#btn-pet-species').addEventListener('click', () => {
    const res = togglePetSpecies(state, pet.id);
    if (!res.ok) return;
    audio.play(res.species.sound);
    showToast(`已切换为【${res.species.label}·${res.pet.name}】`);
    persist();
    renderPetDrawer();
  });
  const btnAdopt = elPetDrawer.querySelector('#btn-pet-adopt');
  if (btnAdopt) {
    btnAdopt.addEventListener('click', () => {
      const res = adoptSecondPet(state);
      if (!res.ok) {
        audio.play('error');
        showToast(`金币不足，领养需要 ${ADOPT_SECOND_PET_COST}G`, 'warn');
        return;
      }
      syncPetRuntimes();
      audio.play('morning');
      pulseCoins();
      showToast(`欢迎新伙伴【${res.species.label}·${res.pet.name}】回家！`);
      persist();
      updateHud();
      renderPetDrawer();
    });
  }
  elPetDrawer.querySelectorAll('[data-outfit]').forEach((b) => {
    b.addEventListener('click', () => {
      const res = buyOrEquipOutfit(state, pet.id, b.dataset.outfit);
      if (!res.ok) {
        audio.play('error');
        showToast(`金币不足，需要 ${res.cost}G`, 'warn');
        return;
      }
      audio.play(res.purchased ? 'buy' : 'click');
      if (res.purchased) pulseCoins();
      showToast(`${pet.name} 戴上了【${res.outfit.name}】`);
      const pRt = petRuntimes.get(pet.id);
      if (pRt) triggerPetReaction(pRt, 'happy', 1.4);
      persist();
      updateHud();
      renderPetDrawer();
    });
  });
}

function renderModal() {
  const show = Boolean(modalMode);
  elModalBackdrop.classList.toggle('hidden', !show);
  elModalPanel.classList.toggle('hidden', !show);
  if (!show) return;

  if (modalMode === 'world_map') {
    const cur = getDistrictAt(player.wx, player.wy);
    const zoneBtn = (d, extraClass = '') => {
      const isHere = state.scene === 'outdoor' && cur.id === d.id;
      return `<button type="button" class="wm-zone ${extraClass} ${isHere ? 'current' : ''}" data-tp="${d.id}" style="background:${d.color}">
        <span>${d.icon} ${d.name}</span>
        <small>${isHere ? '你在这里' : '点此直达'}</small>
      </button>`;
    };
    elModalPanel.innerHTML = `
      <div class="modal-head">
        <h3>🗺️ 星露海滨小镇地图（60×52）</h3>
        <button type="button" class="close-btn" id="m-close">✕</button>
      </div>
      <div class="world-map-diagram">
        ${zoneBtn(DISTRICTS[0])}
        ${zoneBtn(DISTRICTS[1])}
        ${zoneBtn(DISTRICTS[4], 'wm-harbor')}
        ${zoneBtn(DISTRICTS[2])}
        ${zoneBtn(DISTRICTS[3])}
      </div>
      <div style="font-size:11.5px;color:#6e4526;line-height:1.55">
        ${DISTRICTS.map((d) => `<div><strong>${d.icon} ${d.name}</strong>：${d.desc}</div>`).join('')}
      </div>
    `;
    elModalPanel.querySelector('#m-close').addEventListener('click', closeModal);
    elModalPanel.querySelectorAll('[data-tp]').forEach((b) => {
      b.addEventListener('click', () => {
        const target = DISTRICTS.find((d) => d.id === b.dataset.tp);
        if (target) fastTravelToDistrict(target);
      });
    });
    return;
  }

  if (modalMode === 'npc' && activeNpc) {
    const npc = activeNpc;
    const claimed = state.npcPerkDays && state.npcPerkDays[npc.id] === state.day;
    const isDaily = npc.id === 'barnaby' || npc.id === 'mirelle';
    elModalPanel.innerHTML = `
      <div class="modal-head">
        <h3>💬 ${npc.name} · ${npc.role}</h3>
        <button type="button" class="close-btn" id="m-close">✕</button>
      </div>
      <div class="npc-dialogue-box">“${npc.greeting}”</div>
      <div class="pet-actions">
        <button type="button" class="btn green" id="btn-npc-perk" ${isDaily && claimed ? 'disabled' : ''}>
          ${isDaily && claimed ? '今日已领取，明天再来吧' : npc.perkLabel}
        </button>
      </div>
    `;
    elModalPanel.querySelector('#m-close').addEventListener('click', closeModal);
    elModalPanel.querySelector('#btn-npc-perk').addEventListener('click', () => {
      if (npc.id === 'borin') {
        modalMode = 'bag';
        activeNpc = null;
        renderModal();
        return;
      }
      if (npc.id === 'kestrel') {
        modalMode = 'orders';
        activeNpc = null;
        renderModal();
        return;
      }
      const res = claimNpcDailyPerk(state, npc.id, Date.now());
      if (res.ok) {
        audio.play('morning');
        if (res.kind === 'stamina') {
          showToast(`喝了林爷爷的热蜂蜜茶，恢复 +${res.gain}⚡！`);
        } else if (res.kind === 'fertilizer') {
          showToast(`米蕾送了你 ${res.count} 袋秘制魔力肥料！`);
        }
        persist();
        updateHud();
        renderFarmTray();
        renderModal();
      } else {
        showToast('今天已经领过啦，睡一觉明天再来~');
      }
    });
    return;
  }

  if (modalMode === 'fishing' && fishingGame) {
    const f = fishingGame.fish;
    elModalPanel.innerHTML = `
      <div class="modal-head">
        <h3>🎣 海边垂钓 · ${f.rarity}鱼影</h3>
        <button type="button" class="close-btn" id="m-close">✕</button>
      </div>
      <div style="font-size:12px;color:#6e4526;text-align:center">按住下方按钮让<strong>绿色浮条</strong>跟着鱼儿游，右侧集满就上钩！</div>
      <div class="fishing-arena">
        <div class="fishing-track" id="fish-track">
          <div class="fishing-bar" id="fish-bar" style="top:110px"></div>
          <img src="${getImageUrl(f.sprite)}" class="pixel-img fishing-fish" id="fish-icon" style="top:100px" alt="鱼" />
        </div>
        <div class="fishing-prog-track">
          <div class="fishing-prog-fill" id="fish-prog" style="height:35%"></div>
        </div>
      </div>
      <button type="button" class="fishing-hold-btn" id="btn-fish-hold">按住收线 · 松开下沉</button>
    `;
    elModalPanel.querySelector('#m-close').addEventListener('click', closeModal);
    const btnHold = elModalPanel.querySelector('#btn-fish-hold');
    const setHold = (val, ev) => {
      if (ev) ev.preventDefault();
      if (!fishingGame) return;
      fishingGame.holding = val;
      btnHold.classList.toggle('holding', val);
    };
    btnHold.addEventListener('pointerdown', (e) => {
      audio.unlock();
      setHold(true, e);
    });
    btnHold.addEventListener('pointerup', (e) => setHold(false, e));
    btnHold.addEventListener('pointercancel', (e) => setHold(false, e));
    btnHold.addEventListener('pointerleave', () => setHold(false));
    return;
  }

  if (modalMode === 'orders') {
    const orders = state.dailyOrders || [];
    const loyalPet = state.pets.find((p) => p.affection >= 25);
    const giftReady = Boolean(loyalPet && state.petGiftDay !== state.day);
    const giftHtml = giftReady
      ? `<div class="order-card" style="background:#ffeef2;border-color:#d95d7a">
          <span style="font-size:24px">🎁</span>
          <div class="order-info">
            <strong>${loyalPet.name}的晨间小礼物</strong>
            <span>亲密度已满 Lv.2，毛孩子给你叼来了惊喜！</span>
          </div>
          <button type="button" class="btn small primary" id="btn-claim-gift" style="flex:0 0 auto">领取</button>
        </div>`
      : '';

    const listHtml = orders
      .map((o) => {
        const info = getItemInfo(o.itemId);
        const have = getBagTotalForItem(state, o.itemId);
        const ready = canFulfillOrder(state, o);
        return `<div class="order-card ${o.done ? 'done' : ''}">
          <img src="${getImageUrl(info?.sprite || 'ui_basket')}" class="pixel-img" alt="${info?.name || o.itemId}" />
          <div class="order-info">
            <strong>${o.villager} 需要 ${info?.name || o.itemId} ×${o.qty}</strong>
            <span>赏金 ${o.rewardCoins}G · +${o.rewardStamina}⚡（背包 ${have}/${o.qty}）</span>
          </div>
          ${
            o.done
              ? '<span style="font-size:11px;font-weight:800;color:#3c7328">已完成</span>'
              : `<button type="button" class="btn small ${ready ? 'green' : ''}" data-deliver="${o.id}" ${ready ? '' : 'disabled'} style="flex:0 0 auto">${ready ? '交付' : '缺货'}</button>`
          }
        </div>`;
      })
      .join('');

    elModalPanel.innerHTML = `
      <div class="modal-head">
        <h3>📋 每日村民小订单</h3>
        <button type="button" class="close-btn" id="m-close">✕</button>
      </div>
      ${giftHtml}
      ${listHtml}
      <div style="font-size:11px;color:#6e4526">每日睡觉清晨自动刷新 2 张订单；报酬远高于普通售卖价。</div>
    `;
    elModalPanel.querySelector('#m-close').addEventListener('click', closeModal);
    const btnGift = elModalPanel.querySelector('#btn-claim-gift');
    if (btnGift) {
      btnGift.addEventListener('click', () => {
        const r = claimPetMorningGift(state, Date.now());
        if (r.ok) {
          audio.play('morning');
          if (r.kind === 'coins') {
            pulseCoins();
            showToast(`${r.pet.name} 叼来了 ${r.coins}G 小金库！`);
          } else {
            showToast(`${r.pet.name} 叼来了【${r.item.name}】！`);
          }
          persist();
          updateHud();
          renderModal();
        }
      });
    }
    elModalPanel.querySelectorAll('[data-deliver]').forEach((b) => {
      b.addEventListener('click', () => {
        const r = completeDailyOrder(state, b.dataset.deliver, Date.now());
        if (r.ok) {
          audio.play('buy');
          pulseCoins();
          showToast(`交付完成！获得 ${r.order.rewardCoins}G 和 +${r.order.rewardStamina}⚡`);
          persist();
          updateHud();
          renderModal();
        } else {
          audio.play('error');
          showToast('背包里的材料还不够哦', 'warn');
        }
      });
    });
    return;
  }

  if (modalMode === 'sleep_confirm') {
    const est = getShippingEstimate(state);
    elModalPanel.innerHTML = `
      <div class="modal-head">
        <h3>🌙 要上床睡觉吗？</h3>
        <button type="button" class="close-btn" id="m-close">✕</button>
      </div>
      <div class="morning-card">
        <div>• 体力立刻回满至 <strong>100/100</strong></div>
        <div>• 已浇水作物成长大幅推进（<strong>+55%</strong>），雨天全自动浇湿</div>
        <div>• 果酱木桶隔夜立刻酿好，刷新订单/贝壳/鸡蛋</div>
        <div>• 出货箱待结算：<strong>${est.count} 件</strong>（预计 <strong>+${est.total}G</strong>，含 10% 晨间加成）</div>
      </div>
      <div class="pet-actions">
        <button type="button" class="btn" id="m-cancel">再逛一会儿</button>
        <button type="button" class="btn green" id="m-confirm-sleep">晚安，迎接第 ${state.day + 1} 天</button>
      </div>
    `;
    elModalPanel.querySelector('#m-close').addEventListener('click', closeModal);
    elModalPanel.querySelector('#m-cancel').addEventListener('click', closeModal);
    elModalPanel.querySelector('#m-confirm-sleep').addEventListener('click', runSleepSequence);
    return;
  }

  if (modalMode === 'morning' && lastMorningReport) {
    const r = lastMorningReport;
    const seasonText = r.season ? `${r.season.icon} ${r.season.name}·第${r.seasonDay}天` : `第 ${r.day} 天`;
    const weatherText = r.weather === 'rain' ? `🌧️ 下雨天（已自动浇湿 ${r.rainWatered} 格！）` : '☀️ 晴朗微风';
    elModalPanel.innerHTML = `
      <div class="modal-head">
        <h3>早安！${seasonText}</h3>
        <button type="button" class="close-btn" id="m-close">✕</button>
      </div>
      <div class="morning-card">
        <div>🌤️ 今日天气：<strong>${weatherText}</strong></div>
        <div>⚡ 体力已回满：<strong>100 / 100</strong></div>
        <div>🌱 夜间推进作物：<strong>${r.grownCount}</strong> 株（新成熟 <strong>${r.matureCount}</strong> 株）</div>
        <div>💧 洒水器自动浇水：<strong>${r.sprinklerWatered}</strong> 格</div>
        ${r.readyBarrels > 0 ? `<div>🍯 果酱木桶已酿好：<strong>${r.readyBarrels}</strong> 桶</div>` : ''}
        ${r.newEggs > 0 ? `<div>🥚 鸡舍新产土鸡蛋：<strong>${r.newEggs}</strong> 枚</div>` : ''}
        ${r.newBeachItems > 0 ? `<div>🐚 沙滩冲上贝壳/海星：<strong>${r.newBeachItems}</strong> 个</div>` : ''}
        ${r.newForestItems > 0 ? `<div>🍄 翠松森林长出荧光蘑菇：<strong>${r.newForestItems}</strong> 朵</div>` : ''}
        ${r.petGiftAvailable ? `<div>🎁 <strong>毛孩子给你准备了晨间礼物！</strong>去「📋 订单」领取</div>` : ''}
        <div>💰 出货箱结算：<strong>${r.shippedCount}</strong> 件 → <strong>+${r.totalCoins}G</strong>（含加成 +${r.bonusCoins}G）</div>
      </div>
      <button type="button" class="btn green" id="m-wake-ok">精神满满开始新一天！</button>
    `;
    elModalPanel.querySelector('#m-close').addEventListener('click', closeModal);
    elModalPanel.querySelector('#m-wake-ok').addEventListener('click', closeModal);
    return;
  }

  // Bag / Collection / Shipping / Settings modal
  const est = getShippingEstimate(state);
  const bagEntries = Object.entries(state.harvestBag);
  const bagHtml =
    bagEntries.length === 0
      ? '<div style="font-size:12px;color:#6e4526;padding:6px 0">背包里还是空的，快去种菜、钓鱼或捡贝壳吧！</div>'
      : `<div class="bag-list">${bagEntries
          .map(([key, qty]) => {
            const { cropId, quality } = parseBagKey(key);
            const c = getItemInfo(cropId);
            if (!c) return '';
            const q = QUALITY_INFO[quality];
            const price = getItemSellPrice(cropId, quality);
            const staminaGain = CROPS[cropId] ? q.staminaGain : Math.round(c.staminaGain * q.mult);
            return `<div class="bag-item">
              <img src="${getImageUrl(c.sprite)}" class="pixel-img" alt="${c.name}" />
              <div class="bag-item-info">
                <strong>${c.name} <span style="color:${quality === 'gold' ? '#b88200' : '#6e4526'}">[${q.label}]</span> ×${qty}</strong>
                <span>售价 ${price}G · 吃掉 +${staminaGain}⚡</span>
              </div>
              <div class="bag-item-actions">
                <button type="button" class="bag-mini-btn eat" data-eat="${key}">吃</button>
                <button type="button" class="bag-mini-btn ship" data-ship="${key}">出货</button>
                <button type="button" class="bag-mini-btn" data-sell="${key}">卖</button>
              </div>
            </div>`;
          })
          .join('')}</div>`;

  const coll = state.collection || {};
  const foundCount = COLLECTION_ITEMS.filter((id) => (coll[id] || 0) > 0).length;
  const collHtml = COLLECTION_ITEMS.map((id) => {
    const info = getItemInfo(id);
    const unlocked = (coll[id] || 0) > 0;
    if (!unlocked) return `<div class="coll-slot locked" title="尚未收集">?</div>`;
    return `<div class="coll-slot" title="${info?.name || id}（已收集 ${coll[id]}）">
      <img src="${getImageUrl(info?.sprite || 'ui_basket')}" class="pixel-img" alt="${info?.name || id}" />
    </div>`;
  }).join('');

  const code = encodeSave(state);
  elModalPanel.innerHTML = `
    <div class="modal-head">
      <h3>🎒 背包与收集图鉴</h3>
      <button type="button" class="close-btn" id="m-close">✕</button>
    </div>

    <div class="ship-summary">
      <span>出货箱待结算：<strong>${est.count}</strong> 件（≈${est.total}G）</span>
      ${bagEntries.length > 0 ? '<button type="button" class="bag-mini-btn ship" id="btn-ship-all">全部出货</button>' : ''}
    </div>

    ${bagHtml}

    <details class="collection-box" open>
      <summary>📖 收集图鉴（${foundCount} / ${COLLECTION_ITEMS.length}）</summary>
      <div class="collection-grid">${collHtml}</div>
    </details>

    <div class="save-label" style="font-size:12px;font-weight:800">光线模式</div>
    <div class="seg-group">
      <button type="button" class="btn small ${state.dayMode === 'day' ? 'active' : ''}" data-day="day">晴朗白天</button>
      <button type="button" class="btn small ${state.dayMode === 'sunset' ? 'active' : ''}" data-day="sunset">黄昏暖阳</button>
      <button type="button" class="btn small ${state.dayMode === 'auto' ? 'active' : ''}" data-day="auto">跟随时间</button>
    </div>

    <div class="save-label" style="font-size:12px;font-weight:800">离线存档码（SPD2，防清缓存丢失）</div>
    <textarea class="save-box" id="save-code-box" rows="2" spellcheck="false">${code}</textarea>
    <div class="pet-actions">
      <button type="button" class="btn primary" id="btn-copy-save">复制存档码</button>
      <button type="button" class="btn accent" id="btn-import-save">导入存档码</button>
    </div>

    <details class="credits-box">
      <summary>CC0 开源美术致谢</summary>
      <ul>${CREDITS_LIST.map((c) => `<li><strong>${c.name}</strong>：${c.desc}</li>`).join('')}</ul>
    </details>

    <button type="button" class="danger-btn" id="btn-reset-save">${resetArmed ? '再点一次确认重置存档' : '重置新家园'}</button>
  `;

  elModalPanel.querySelector('#m-close').addEventListener('click', closeModal);
  const btnShipAll = elModalPanel.querySelector('#btn-ship-all');
  if (btnShipAll) {
    btnShipAll.addEventListener('click', () => {
      const r = shipAllHarvested(state);
      if (r.ok) {
        audio.play('place');
        showToast(`已将 ${r.count} 件作物投入出货箱，睡觉享+10%加成！`);
        persist();
        renderModal();
      }
    });
  }
  elModalPanel.querySelectorAll('[data-eat]').forEach((b) => {
    b.addEventListener('click', () => {
      const r = eatHarvestedCrop(state, b.dataset.eat);
      if (r.ok) {
        audio.play('eat');
        showToast(`吃了${r.crop.name}，恢复 +${r.gain} 体力！`);
        persist();
        updateHud();
        renderModal();
      }
    });
  });
  elModalPanel.querySelectorAll('[data-ship]').forEach((b) => {
    b.addEventListener('click', () => {
      const r = shipHarvestedCrop(state, b.dataset.ship, 1);
      if (r.ok) {
        audio.play('place');
        showToast('已放入出货箱（清晨+10%结算）');
        persist();
        renderModal();
      }
    });
  });
  elModalPanel.querySelectorAll('[data-sell]').forEach((b) => {
    b.addEventListener('click', () => {
      const r = sellHarvestedCropNow(state, b.dataset.sell, 1);
      if (r.ok) {
        audio.play('coin');
        pulseCoins();
        showToast(`卖出【${r.crop.name}】+${r.earned}G`);
        persist();
        updateHud();
        renderModal();
      }
    });
  });
  elModalPanel.querySelectorAll('[data-day]').forEach((b) => {
    b.addEventListener('click', () => {
      audio.play('click');
      state.dayMode = b.dataset.day;
      persist();
      renderModal();
    });
  });
  elModalPanel.querySelector('#btn-copy-save').addEventListener('click', async () => {
    const box = elModalPanel.querySelector('#save-code-box');
    const latest = encodeSave(state);
    box.value = latest;
    try {
      await navigator.clipboard.writeText(latest);
      audio.play('buy');
      showToast('存档码已复制！');
    } catch {
      box.select();
      showToast('请长按文本框全选复制', 'warn');
    }
  });
  elModalPanel.querySelector('#btn-import-save').addEventListener('click', () => {
    const box = elModalPanel.querySelector('#save-code-box');
    const res = decodeSave(box.value, Date.now());
    if (!res.ok) {
      audio.play('error');
      showToast(res.error, 'warn');
      return;
    }
    state = res.state;
    player = createPlayerRuntime(state);
    renderer.setWideView(state.wideView !== false);
    renderer.snapCamera(player, state.scene);
    syncPetRuntimes();
    audio.setEnabled(state.soundEnabled);
    persist();
    audio.play('morning');
    showToast('存档导入成功！');
    updateHud();
    renderModal();
  });
  elModalPanel.querySelector('#btn-reset-save').addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      renderModal();
      return;
    }
    resetArmed = false;
    clearLocalStorage();
    state = createInitialState(Date.now());
    player = createPlayerRuntime(state);
    renderer.setWideView(state.wideView !== false);
    renderer.snapCamera(player, state.scene);
    syncPetRuntimes();
    persist();
    audio.play('door');
    showToast('已重置为全新的星露小院');
    updateHud();
    closeModal();
    setTab('farm');
  });
}

function closeModal() {
  modalMode = null;
  fishingGame = null;
  activeNpc = null;
  resetArmed = false;
  renderModal();
  if (activeTab === 'bag') setTab('farm');
}

function fastTravelToDistrict(district) {
  if (!district || sceneTransitioning) return;
  closeModal();
  sceneTransitioning = true;
  audio.play('door');
  let progress = 0;
  let moved = false;
  const step = () => {
    progress += 0.16;
    if (!moved && progress >= 1) {
      moved = true;
      if (state.scene !== 'outdoor') {
        switchScene(state, 'outdoor');
      }
      state.playerTile = { x: district.spawn.x, y: district.spawn.y };
      player.wx = district.spawn.x;
      player.wy = district.spawn.y;
      player.path = [];
      player.pendingAction = null;
      player.facing = 's';
      currentDistrictId = district.id;
      // Bring pets along near player!
      state.pets.forEach((p, idx) => {
        const rt = petRuntimes.get(p.id);
        if (rt) {
          rt.scene = 'outdoor';
          rt.wx = district.spawn.x + (idx === 0 ? -1 : 1);
          rt.wy = district.spawn.y;
          rt.path = [];
          rt.state = 'idle';
        }
      });
      renderer.snapCamera(player, state.scene);
      persist();
      updateHud();
      updateHint();
      showToast(`已传送至【${district.icon} ${district.name}】`);
    }
    const alpha = !moved ? Math.min(1, progress) : Math.max(0, 2 - progress);
    renderer.setFade(alpha);
    if (progress < 2) {
      requestAnimationFrame(step);
    } else {
      renderer.setFade(0);
      sceneTransitioning = false;
    }
  };
  requestAnimationFrame(step);
}

function setTab(tab) {
  activeTab = tab;
  if (tab !== 'farm') seedPickerOpen = false;
  elDockBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  elFarmTray.classList.toggle('hidden', tab !== 'farm');
  elSeedPicker.classList.add('hidden');
  elDecorDrawer.classList.toggle('hidden', tab !== 'decor');
  elPetDrawer.classList.toggle('hidden', tab !== 'pet');

  if (tab === 'farm') renderFarmTray();
  if (tab === 'decor') renderDecorDrawer();
  if (tab === 'pet') renderPetDrawer();
  if (tab === 'bag') {
    modalMode = 'bag';
    renderModal();
  } else if (modalMode === 'bag') {
    modalMode = null;
    renderModal();
  }
  updateHint();
}

function runSceneTransition(targetScene) {
  if (sceneTransitioning || state.scene === targetScene) return;
  sceneTransitioning = true;
  audio.play('door');
  let progress = 0;
  let switched = false;
  const step = () => {
    progress += 0.14;
    if (!switched && progress >= 1) {
      switched = true;
      switchScene(state, targetScene);
      player.wx = state.playerTile.x;
      player.wy = state.playerTile.y;
      player.path = [];
      player.pendingAction = null;
      player.facing = targetScene === 'indoor' ? 'n' : 's';
      renderer.snapCamera(player, state.scene);
      if (activeTab === 'decor') {
        state.selectedFurnitureId = targetScene === 'indoor' ? 'pet_bed' : 'garden_bench';
        renderDecorDrawer();
      }
      persist();
      updateHud();
      updateHint();
    }
    const alpha = !switched ? Math.min(1, progress) : Math.max(0, 2 - progress);
    renderer.setFade(alpha);
    if (progress < 2) {
      requestAnimationFrame(step);
    } else {
      renderer.setFade(0);
      sceneTransitioning = false;
    }
  };
  requestAnimationFrame(step);
}

function runSleepSequence() {
  modalMode = null;
  renderModal();
  sceneTransitioning = true;
  audio.play('morning');
  let progress = 0;
  let slept = false;
  const step = () => {
    progress += 0.08;
    if (!slept && progress >= 1) {
      slept = true;
      lastMorningReport = sleepUntilMorning(state, Date.now());
      persist();
      updateHud();
    }
    const alpha = !slept ? Math.min(1, progress) : Math.max(0, 2 - progress);
    renderer.setFade(alpha);
    if (progress < 2) {
      requestAnimationFrame(step);
    } else {
      renderer.setFade(0);
      sceneTransitioning = false;
      modalMode = 'morning';
      renderModal();
    }
  };
  requestAnimationFrame(step);
}

function handlePetTouch(pet) {
  const res = petAnimal(state, pet.id, Date.now());
  const pRt = petRuntimes.get(pet.id);
  const wx = pRt ? (pRt.wx + 0.5) * TILE_SIZE : 140;
  const wy = pRt ? pRt.wy * TILE_SIZE : 200;
  if (!res.ok) {
    if (res.reason === 'cooldown') {
      renderer.spawnParticle('#f2576b', wx, wy, 3, 'heart');
      showToast(`${pet.name} 正开心地蹭你呢~`);
    }
    return;
  }
  audio.play(PET_SPECIES[pet.species].sound);
  if (pRt) {
    triggerPetReaction(pRt, 'happy', 1.8);
    renderer.spawnParticle('#f2576b', wx, wy, 4, 'heart');
    renderer.spawnFloatingText(`+${res.gained}♥`, wx, wy - 8, '#ff9db0');
  }
  persist();
  if (activeTab === 'pet') renderPetDrawer();
}

function handlePetFeed(pet) {
  const res = feedAnimal(state, pet.id, Date.now());
  if (!res.ok) {
    audio.play('error');
    showToast(`金币不足，需要 ${FEED_COST}G`, 'warn');
    return;
  }
  audio.play('eat');
  pulseCoins();
  const pRt = petRuntimes.get(pet.id);
  if (pRt) {
    triggerPetReaction(pRt, 'eat', 1.9);
    renderer.spawnParticle('#ffcf48', (pRt.wx + 0.5) * TILE_SIZE, pRt.wy * TILE_SIZE, 5, 'dot');
  }
  showToast(`喂了${res.treat}，${pet.name} 吃得好香！`);
  persist();
  updateHud();
  if (activeTab === 'pet') renderPetDrawer();
}

function executePendingAction(act) {
  if (!act) return;
  const now = Date.now();
  const wx = (act.x + 0.5) * TILE_SIZE;
  const wy = act.y * TILE_SIZE;

  if (act.type === 'enter_house') {
    runSceneTransition('indoor');
    return;
  }
  if (act.type === 'exit_house') {
    runSceneTransition('outdoor');
    return;
  }
  if (act.type === 'sleep') {
    modalMode = 'sleep_confirm';
    renderModal();
    return;
  }
  if (act.type === 'refill') {
    refillWateringCan(state, now);
    audio.play('water');
    renderer.spawnParticle('#6ed0ff', wx, wy, 8, 'dot');
    renderer.spawnFloatingText('水壶已满!', wx, wy - 8, '#8cd8ff');
    showToast('已从石井打满清凉井水 (20/20)');
    persist();
    updateHud();
    if (activeTab === 'farm') renderFarmTray();
    return;
  }
  if (act.type === 'ship') {
    const r = shipAllHarvested(state, now);
    if (r.ok) {
      audio.play('place');
      renderer.spawnFloatingText(`出货×${r.count}`, wx, wy - 8, '#ffe066');
      showToast(`已将 ${r.count} 件作物投入出货箱！`);
      persist();
    } else {
      modalMode = 'bag';
      renderModal();
    }
    return;
  }
  if (act.type === 'orders') {
    modalMode = 'orders';
    renderModal();
    return;
  }
  if (act.type === 'pickup_beach') {
    const r = pickupBeachItem(state, act.x, act.y, now);
    if (r.ok) {
      audio.play('harvest');
      renderer.spawnParticle(r.item.color, wx, wy, 6, 'dot');
      renderer.spawnFloatingText(`+${r.item.name}`, wx, wy - 8, '#fff2b2');
      showToast(`捡到【${r.item.name}】，已放入背包！`);
      persist();
      updateHud();
    }
    return;
  }
  if (act.type === 'pickup_forest') {
    const r = pickupForestItem(state, act.x, act.y, now);
    if (r.ok) {
      audio.play('harvest');
      renderer.spawnParticle(r.item.color, wx, wy, 7, 'dot');
      renderer.spawnFloatingText(`+${r.item.name}`, wx, wy - 8, '#a6ffe0');
      showToast(`采到【${r.item.name}】(${r.item.sellPrice}G)，已放入背包！`);
      persist();
      updateHud();
    }
    return;
  }
  if (act.type === 'talk_npc') {
    const npc = TOWN_NPCS.find((n) => n.id === act.npcId);
    if (npc) {
      audio.play('click');
      activeNpc = npc;
      modalMode = 'npc';
      renderModal();
    }
    return;
  }
  if (act.type === 'pickup_egg') {
    const r = pickupCoopEgg(state, act.x, act.y, now);
    if (r.ok) {
      audio.play('harvest');
      renderer.spawnParticle('#fff2c4', wx, wy, 6, 'dot');
      renderer.spawnFloatingText('+土鸡蛋', wx, wy - 8, '#fff2c4');
      showToast('收到 1 枚新鲜土鸡蛋 🥚！');
      persist();
      updateHud();
    }
    return;
  }
  if (act.type === 'barrel') {
    const r = interactBarrel(state, act.uid, now);
    if (r.ok && r.action === 'collect') {
      audio.play('harvest');
      renderer.spawnParticle('#ffd24d', wx, wy, 9, 'dot');
      renderer.spawnFloatingText(`+${r.item.name}×${r.count}`, wx, wy - 10, '#ffd24d');
      showToast(`收获【${r.item.name}】×${r.count}（约 ${r.value}G）！`);
      persist();
      updateHud();
    } else if (r.ok && r.action === 'start') {
      audio.play('place');
      renderer.spawnParticle('#e8b76e', wx, wy, 5, 'dot');
      showToast(`已投入${r.crop.name}酿制果酱（25秒或隔夜完成）`);
      persist();
    } else if (r.reason === 'brewing') {
      showToast(`正在酿制【${r.job.outName}】，还剩 ${r.remainingSec} 秒`);
    } else if (r.reason === 'no_crop') {
      audio.play('error');
      showToast('背包里需要有收获的作物才能酿果酱哦', 'warn');
    }
    return;
  }
  if (act.type === 'fish') {
    const cast = startFishingCast(state, now);
    if (!cast.ok) {
      audio.play('error');
      showToast('体力不足！进屋睡觉或吃点东西再来钓鱼吧', 'warn');
      return;
    }
    audio.play('water');
    updateHud();
    persist();
    fishingGame = {
      fish: cast.fish,
      barY: 118,
      barVel: 0,
      fishY: 96,
      fishTarget: 40 + Math.random() * 130,
      fishTimer: 0.7,
      progress: 0.35,
      holding: false,
    };
    modalMode = 'fishing';
    renderModal();
    return;
  }
  if (act.type === 'pet') {
    const pet = getPetById(state, act.petId);
    if (pet) handlePetTouch(pet);
    return;
  }

  if (act.type === 'farm_interact') {
    const soil = getSoilAt(state, act.x, act.y);
    const weed = getWeedAt(state, act.x, act.y);

    // Harvest takes highest priority
    if (isCropReady(soil)) {
      const h = harvestCrop(state, act.x, act.y, now);
      if (h.ok) {
        audio.play('harvest');
        const q = QUALITY_INFO[h.quality];
        renderer.spawnParticle(q.color, wx, wy, 8, 'dot');
        renderer.spawnFloatingText(`${h.crop.name}[${q.label}]`, wx, wy - 8, q.color);
        showToast(`收获 ${h.crop.name}[${q.label}]，已放入背包！`);
        persist();
      }
      return;
    }

    if (state.selectedTool === 'fertilizer') {
      const f = fertilizeTile(state, act.x, act.y, now);
      if (f.ok) {
        audio.play('plant');
        renderer.spawnParticle('#ffe270', wx, wy, 6, 'dot');
        renderer.spawnFloatingText('已施肥!', wx, wy - 8, '#ffe270');
        persist();
        renderFarmTray();
        updateHint();
      } else {
        showToast(f.reason === 'no_fertilizer' ? '肥料用完啦' : '这里暂时不能施肥', 'warn');
      }
      return;
    }

    if (state.selectedTool === 'water') {
      const w = waterTile(state, act.x, act.y, now);
      if (w.ok) {
        audio.play('water');
        renderer.spawnParticle('#6ed0ff', wx, wy, 7, 'dot');
        renderer.spawnFloatingText('-2⚡', wx, wy - 8, '#8cd8ff');
        persist();
        updateHud();
        renderFarmTray();
      } else if (w.reason === 'no_water') {
        audio.play('error');
        showToast('水壶空了！点左上角石井打水', 'warn');
      } else if (w.reason === 'no_stamina') {
        audio.play('error');
        showToast('体力不足！进屋睡觉或吃蔬菜回体力', 'warn');
      }
      return;
    }

    if (state.selectedTool === 'seed') {
      if (!soil) return;
      const p = plantCrop(state, act.x, act.y, state.selectedCropId, now);
      if (p.ok) {
        audio.play('plant');
        pulseCoins();
        renderer.spawnFloatingText(`-${p.spent}G`, wx, wy - 8, '#f7e2b6');
        persist();
        updateHud();
      } else if (p.reason === 'no_coins') {
        audio.play('error');
        showToast(`金币不足，需要 ${p.cost}G`, 'warn');
      }
      return;
    }

    if (state.selectedTool === 'hoe') {
      const t = tillTile(state, act.x, act.y, now);
      if (t.ok) {
        triggerPlayerSwing(player, act.x, act.y, 'hoe');
        audio.play('hoe');
        renderer.spawnParticle('#c48f5c', wx, wy, 8, 'dot');
        renderer.spawnFloatingText(t.clearedWeed ? '+2G -4⚡' : '-4⚡', wx, wy - 8, '#ffe69a');
        persist();
        updateHud();
      } else if (t.reason === 'no_stamina') {
        audio.play('error');
        showToast('体力不足！进屋睡觉回满体力', 'warn');
      }
      return;
    }

    // Walk/Smart mode on ALREADY-tilled soil: empty soil -> plant current crop, dry soil -> water, growing -> progress toast
    if (soil && !soil.cropId) {
      const p = plantCrop(state, act.x, act.y, state.selectedCropId, now);
      if (p.ok) {
        audio.play('plant');
        pulseCoins();
        renderer.spawnFloatingText(`种${p.crop.name}`, wx, wy - 8, '#fff2b2');
        persist();
        updateHud();
      } else if (p.reason === 'no_coins') {
        audio.play('error');
        showToast(`金币不足，种 ${CROPS[state.selectedCropId].name} 需要 ${p.cost}G`, 'warn');
      }
      return;
    }
    if (soil && !soil.watered) {
      const w = waterTile(state, act.x, act.y, now);
      if (w.ok) {
        audio.play('water');
        renderer.spawnParticle('#6ed0ff', wx, wy, 7, 'dot');
        renderer.spawnFloatingText('-2⚡', wx, wy - 8, '#8cd8ff');
        persist();
        updateHud();
        renderFarmTray();
      } else if (w.reason === 'no_water') {
        audio.play('error');
        showToast('水壶空了！点左上角石井补水', 'warn');
      } else if (w.reason === 'no_stamina') {
        audio.play('error');
        showToast('体力不足！进屋睡觉回满', 'warn');
      }
    } else if (soil && soil.cropId) {
      const pct = Math.round(soil.growth * 100);
      showToast(`${CROPS[soil.cropId].name} 成长进度 ${pct}%`);
    }
  }
}

function handleCanvasTap(ev) {
  audio.unlock();
  if (sceneTransitioning || modalMode) return;
  // Tapping the corner mini-map opens the interactive Town World Map & Fast Travel!
  if (renderer.isPointInMiniMap(ev.clientX, ev.clientY, state.scene)) {
    audio.play('click');
    modalMode = 'world_map';
    renderModal();
    return;
  }
  const hit = renderer.clientToTile(ev.clientX, ev.clientY, state.scene);
  if (!hit) return;
  renderer.setTapReticle(hit.x, hit.y);

  // Decor mode: place selected furniture or pick up existing
  if (activeTab === 'decor') {
    const existing = getFurnitureAt(state, state.scene, hit.x, hit.y);
    const owned = state.furnitureInventory[state.selectedFurnitureId] || 0;
    const canStack =
      existing &&
      owned > 0 &&
      isDecoratableTile(state, state.scene, hit.x, hit.y, state.selectedFurnitureId);

    if (existing && !canStack) {
      const up = pickupFurniture(state, state.scene, hit.x, hit.y);
      if (up.ok) {
        audio.play('place');
        state.selectedFurnitureId = up.itemId;
        showToast(`已收回【${up.item.name}】`);
        persist();
        renderDecorDrawer();
      } else if (up.reason === 'last_bed') {
        audio.play('error');
        showToast('至少要保留一张床才能睡觉哦', 'warn');
      }
      return;
    }
    if (owned <= 0) {
      audio.play('error');
      showToast(`请先在下方购买【${FURNITURE[state.selectedFurnitureId]?.name || '家具'}】`, 'warn');
      return;
    }
    const p = placeFurniture(state, state.scene, state.selectedFurnitureId, hit.x, hit.y);
    if (p.ok) {
      audio.play('place');
      renderer.spawnParticle('#ffe680', (hit.x + 0.5) * TILE_SIZE, (hit.y + 0.5) * TILE_SIZE, 6, 'dot');
      showToast(`已摆放【${p.item.name}】`);
      persist();
      renderDecorDrawer();
    } else {
      showToast('这个格子不能摆放哦', 'warn');
    }
    return;
  }

  // Tap pet directly
  for (const pet of state.pets) {
    const rt = petRuntimes.get(pet.id);
    if (!rt) continue;
    const dist = Math.hypot(hit.wx - (rt.wx + 0.5) * TILE_SIZE, hit.wy - (rt.wy + 0.5) * TILE_SIZE);
    if (dist <= 22) {
      state.activePetId = pet.id;
      const immediate = setPlayerDestination(player, state, Math.round(rt.wx), Math.round(rt.wy), { type: 'pet', petId: pet.id, x: Math.round(rt.wx), y: Math.round(rt.wy) }, true);
      if (immediate) executePendingAction(immediate);
      return;
    }
  }

  // Scene-specific special interactive tiles
  if (state.scene === 'outdoor') {
    if (isDoorTrigger(hit.x, hit.y)) {
      const imm = setPlayerDestination(player, state, 7, 5, { type: 'enter_house', x: 7, y: 5 }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    if (
      (hit.x === WELL_TILE.x && hit.y === WELL_TILE.y) ||
      (hit.x === TOWN_WELL_TILE.x && hit.y === TOWN_WELL_TILE.y)
    ) {
      const imm = setPlayerDestination(player, state, hit.x, hit.y, { type: 'refill', x: hit.x, y: hit.y }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    // Talk to interactive Town NPCs (generous 1-tile hitbox around NPC)
    const tappedNpc = TOWN_NPCS.find(
      (n) => Math.abs(hit.x - n.x) <= 1 && hit.y >= n.y - 1 && hit.y <= n.y
    );
    if (tappedNpc) {
      const imm = setPlayerDestination(player, state, tappedNpc.x, tappedNpc.y, { type: 'talk_npc', npcId: tappedNpc.id, x: tappedNpc.x, y: tappedNpc.y }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    // Pickup glowing forest mushrooms
    if ((state.forestItems || []).some((it) => it.x === hit.x && it.y === hit.y)) {
      const imm = setPlayerDestination(player, state, hit.x, hit.y, { type: 'pickup_forest', x: hit.x, y: hit.y }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    if (hit.x === SHIPPING_BIN_TILE.x && hit.y === SHIPPING_BIN_TILE.y) {
      const imm = setPlayerDestination(player, state, SHIPPING_BIN_TILE.x, SHIPPING_BIN_TILE.y, { type: 'ship', x: SHIPPING_BIN_TILE.x, y: SHIPPING_BIN_TILE.y }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    if (hit.x === SIGNPOST_TILE.x && hit.y === SIGNPOST_TILE.y) {
      const imm = setPlayerDestination(player, state, SIGNPOST_TILE.x, SIGNPOST_TILE.y, { type: 'orders', x: SIGNPOST_TILE.x, y: SIGNPOST_TILE.y }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    // Pickup beach forage item (seashells / starfish)
    if ((state.beachItems || []).some((it) => it.x === hit.x && it.y === hit.y)) {
      const imm = setPlayerDestination(player, state, hit.x, hit.y, { type: 'pickup_beach', x: hit.x, y: hit.y }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    // Pickup daily chicken coop egg
    if (state.hasCoop && (state.coopEggs || []).some((e) => e.x === hit.x && e.y === hit.y)) {
      const imm = setPlayerDestination(player, state, hit.x, hit.y, { type: 'pickup_egg', x: hit.x, y: hit.y }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    // Preserves jar / jam barrel interaction
    const furn = getFurnitureAt(state, 'outdoor', hit.x, hit.y);
    if (furn && FURNITURE[furn.itemId]?.isBarrel) {
      const imm = setPlayerDestination(player, state, furn.x, furn.y, { type: 'barrel', uid: furn.uid, x: furn.x, y: furn.y }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    // Pier or sea fishing trigger
    if (isPierTile(hit.x, hit.y) || isWaterTile(hit.x, hit.y)) {
      const imm = setPlayerDestination(player, state, FISH_SPOT_TILE.x, FISH_SPOT_TILE.y, { type: 'fish', x: FISH_SPOT_TILE.x, y: FISH_SPOT_TILE.y }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    const intent = resolveOutdoorTileIntent(state, hit.x, hit.y);
    if (intent === 'farm' || intent === 'hoe') {
      const imm = setPlayerDestination(
        player,
        state,
        hit.x,
        hit.y,
        { type: 'farm_interact', x: hit.x, y: hit.y },
        true
      );
      if (imm) executePendingAction(imm);
      return;
    }
    if (intent === 'weed_hint') {
      showToast('杂草/石块挡路，点底部「锄头」即可清理开垦');
      setPlayerDestination(player, state, hit.x, hit.y, null, true);
      return;
    }
  } else {
    // Indoor: bed -> sleep!
    const furn = getFurnitureAt(state, 'indoor', hit.x, hit.y);
    if (furn && FURNITURE[furn.itemId]?.isBed) {
      const imm = setPlayerDestination(player, state, furn.x, furn.y, { type: 'sleep', x: furn.x, y: furn.y }, true);
      if (imm) executePendingAction(imm);
      return;
    }
    if (hit.x === INDOOR_EXIT_TILE.x && hit.y >= INDOOR_EXIT_TILE.y) {
      const imm = setPlayerDestination(player, state, INDOOR_EXIT_TILE.x, INDOOR_EXIT_TILE.y, { type: 'exit_house', x: INDOOR_EXIT_TILE.x, y: INDOOR_EXIT_TILE.y }, false);
      if (imm) executePendingAction(imm);
      return;
    }
  }

  // Plain walk to tile
  setPlayerDestination(player, state, hit.x, hit.y, null, false);
}

// ---- Events ----
canvas.addEventListener('pointerdown', handleCanvasTap);

elDockBtns.forEach((b) => {
  b.addEventListener('click', () => {
    audio.unlock();
    audio.play('click');
    setTab(b.dataset.tab);
  });
});

elBtnScene.addEventListener('click', () => {
  audio.unlock();
  runSceneTransition(state.scene === 'outdoor' ? 'indoor' : 'outdoor');
});

if (elBtnOrders) {
  elBtnOrders.addEventListener('click', () => {
    audio.unlock();
    audio.play('click');
    modalMode = 'orders';
    renderModal();
  });
}

if (elBtnMap) {
  elBtnMap.addEventListener('click', () => {
    audio.unlock();
    audio.play('click');
    modalMode = 'world_map';
    renderModal();
  });
}

elBtnSound.addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  audio.setEnabled(state.soundEnabled);
  if (state.soundEnabled) audio.play('click');
  persist();
  updateHud();
});

if (elBtnZoom) {
  elBtnZoom.addEventListener('click', () => {
    audio.play('click');
    state.wideView = !(state.wideView !== false);
    renderer.setWideView(state.wideView);
    renderer.snapCamera(player, state.scene);
    showToast(state.wideView ? '已切换【广角视野】' : '已切换【近景视野】');
    persist();
    updateHud();
  });
}

elBtnJoy.addEventListener('click', () => {
  audio.play('click');
  state.joystickEnabled = !state.joystickEnabled;
  persist();
  updateHud();
});

elModalBackdrop.addEventListener('click', closeModal);

// Virtual Joystick drag handling
function updateJoyFromPointer(ev) {
  const rect = elJoy.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.36;
  let dx = ev.clientX - cx;
  let dy = ev.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  elJoyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  joyVec = { x: dx / maxR, y: dy / maxR };
}

elJoy.addEventListener('pointerdown', (ev) => {
  ev.stopPropagation();
  audio.unlock();
  joyActiveId = ev.pointerId;
  elJoy.setPointerCapture(ev.pointerId);
  updateJoyFromPointer(ev);
});
elJoy.addEventListener('pointermove', (ev) => {
  if (ev.pointerId !== joyActiveId) return;
  updateJoyFromPointer(ev);
});
const releaseJoy = (ev) => {
  if (ev.pointerId !== joyActiveId) return;
  joyActiveId = null;
  joyVec = { x: 0, y: 0 };
  elJoyKnob.style.transform = 'translate(0px, 0px)';
};
elJoy.addEventListener('pointerup', releaseJoy);
elJoy.addEventListener('pointercancel', releaseJoy);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    syncOfflineProgress(state, Date.now());
    updateHud();
    retryFailedAssets(assets).catch(() => {});
  } else {
    persist();
  }
});

window.addEventListener('online', () => {
  retryFailedAssets(assets).catch(() => {});
});

// ---- Game Loop ----
let lastRaf = performance.now();
let tickTimer = 0;

function stepFishingGame(dt) {
  if (!fishingGame || modalMode !== 'fishing') return;
  const g = fishingGame;
  const trackH = 220;
  const barH = 62;
  const fishH = 30;
  const maxBarY = trackH - barH;
  const maxFishY = trackH - fishH;

  // One-thumb physics: hold rises smoothly, release falls gently
  g.barVel += (g.holding ? -460 : 390) * dt;
  g.barVel *= 0.9;
  g.barY += g.barVel * dt;
  if (g.barY < 0) {
    g.barY = 0;
    g.barVel = 0;
  } else if (g.barY > maxBarY) {
    g.barY = maxBarY;
    g.barVel = -g.barVel * 0.25;
  }

  // Fish dart AI scaled by species speed
  g.fishTimer -= dt;
  if (g.fishTimer <= 0) {
    g.fishTimer = 0.55 + Math.random() * (0.95 / Math.max(0.7, g.fish.speed));
    g.fishTarget = Math.random() * maxFishY;
  }
  const dy = g.fishTarget - g.fishY;
  g.fishY += Math.sign(dy) * Math.min(Math.abs(dy), 85 * g.fish.speed * dt);
  g.fishY = Math.max(0, Math.min(maxFishY, g.fishY));

  const overlap = g.fishY + fishH * 0.8 >= g.barY && g.fishY + fishH * 0.2 <= g.barY + barH;
  g.progress += (overlap ? 0.34 : -0.18) * dt;
  g.progress = Math.max(0, Math.min(1, g.progress));

  const elBar = document.getElementById('fish-bar');
  const elFish = document.getElementById('fish-icon');
  const elProg = document.getElementById('fish-prog');
  if (elBar) elBar.style.top = `${g.barY}px`;
  if (elFish) elFish.style.top = `${g.fishY}px`;
  if (elProg) elProg.style.height = `${Math.round(g.progress * 100)}%`;

  if (g.progress >= 1) {
    const caught = g.fish;
    fishingGame = null;
    modalMode = null;
    renderModal();
    const res = completeFishingCatch(state, caught.id, Math.random() < 0.25 ? 'gold' : 'normal', Date.now());
    audio.play('harvest');
    showToast(`🎣 钓到了【${res.fish.name}】（价值 ${res.price}G）！`);
    persist();
    updateHud();
  } else if (g.progress <= 0) {
    fishingGame = null;
    modalMode = null;
    renderModal();
    audio.play('error');
    showToast('鱼儿溜走了…再抛一次竿试试！', 'warn');
  }
}

function loop(rafNow) {
  const dt = Math.min(0.08, (rafNow - lastRaf) / 1000);
  lastRaf = rafNow;
  const timeSec = rafNow / 1000;

  if (modalMode === 'fishing' && fishingGame) {
    stepFishingGame(dt);
  } else if (!sceneTransitioning && !modalMode) {
    const arrivedAction = updatePlayerRuntime(player, state, dt, state.joystickEnabled ? joyVec : null);
    if (arrivedAction) executePendingAction(arrivedAction);
    if (state.scene === 'outdoor') {
      const dist = getDistrictAt(player.wx, player.wy);
      if (dist.id !== currentDistrictId) {
        currentDistrictId = dist.id;
        updateHud();
        showToast(`进入【${dist.icon} ${dist.name}】`);
      }
    }
  }

  for (const pet of state.pets) {
    const rt = petRuntimes.get(pet.id);
    if (rt) updatePetRuntime(rt, pet, state, player, dt);
  }

  renderer.render(state, player, petRuntimes, activeTab, timeSec, dt);

  tickTimer += dt;
  if (tickTimer >= 1.0) {
    tickTimer = 0;
    syncOfflineProgress(state, Date.now());
    updateHud();
  }

  requestAnimationFrame(loop);
}

function boot() {
  try {
    updateHud();
    setTab('farm');
    requestAnimationFrame(loop);

    startAssetLoading(assets, (prog) => {
      if (elLoadingBadge) {
        if (prog.coreReady) {
          elLoadingBadge.classList.add('hidden');
        } else {
          elLoadingBadge.textContent = `加载农场贴图 ${prog.coreDone}/${prog.coreTotal}`;
        }
      }
      if (
        activeTab === 'pet' &&
        (prog.key === 'pet_golden' || prog.key === 'pet_cat' || prog.key === 'pet_corgi')
      ) {
        renderPetDrawer();
      }
      if (activeTab === 'decor' && prog.key === 'prop_sprinkler_sheet') {
        renderDecorDrawer();
      }
    }).catch(() => {
      if (elLoadingBadge) elLoadingBadge.classList.add('hidden');
    });
  } catch (err) {
    if (elLoadingBadge) {
      elLoadingBadge.textContent = '加载异常，请刷新重试';
    }
    if (elHint) {
      elHint.textContent = String(err?.message || err);
    }
  }
}

boot();

let appReloading = false;

// Clean internal ?_u=... update token from the address bar so the URL stays permanently clean
try {
  if (new URLSearchParams(location.search).has('_u')) {
    history.replaceState(null, '', location.pathname);
  }
} catch {
  // Ignore history restrictions in sandboxed viewers
}

async function checkForAppUpdate() {
  if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
  try {
    const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (!data || typeof data.v !== 'number' || data.v <= APP_VERSION) return;
    const reloadKey = 'pixel_farm_reloaded_v';
    if (sessionStorage.getItem(reloadKey) === String(data.v)) return;
    sessionStorage.setItem(reloadKey, String(data.v));
    appReloading = true;
    persist();
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    location.replace(`${location.pathname}?_u=${data.v}`);
  } catch {
    // Offline or blocked — stay silently on the cached working version
  }
}

setTimeout(() => {
  checkForAppUpdate().catch(() => {});
}, 1200);

if (
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1')
) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || appReloading) return;
    appReloading = true;
    persist();
    location.reload();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {});
  });
}
