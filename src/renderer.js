import {
  TILE_SIZE,
  VIEW_W,
  VIEW_H,
  WIDE_VIEW_W,
  WIDE_VIEW_H,
  OUTDOOR_COLS,
  OUTDOOR_ROWS,
  INDOOR_COLS,
  INDOOR_ROWS,
  CROPS,
  FURNITURE,
  WALLPAPERS,
  FLOORINGS,
  OUTFITS,
  POPPY_SHEET,
  PIP_SHEET,
  BOAT_SHEET,
  CAMPFIRE_SHEET,
  TOWN_NPCS,
  PET_SPECIES,
} from './config.js';
import {
  COTTAGE_RECT,
  WELL_TILE,
  SHIPPING_BIN_TILE,
  SIGNPOST_TILE,
  COOP_TILE,
  TOWN_WELL_TILE,
  CAMPFIRE_TILE,
  TOWN_BUILDINGS,
  SAND_START_X,
  WATER_START_X,
  FARM_BOUNDS,
  PIER_TILES,
  BOAT_TILES,
  OUTDOOR_TREES,
  OUTDOOR_STATIC_PROPS,
  PATH_STONES,
  INDOOR_EXIT_TILE,
  isWaterTile,
  isSandTile,
  isTownRoadTile,
  isFarmableMeadowTile,
  computeBlob47Mask,
  blob47MaskToIndex,
} from './maps.js';
import {
  getSoilAt,
  getWeedAt,
  getCropStage,
  isCropReady,
  getFurnitureList,
  isDecoratableTile,
  getSeason,
  canFulfillOrder,
  isBarrelReady,
} from './state.js';

function tileHash(x, y) {
  let n = x * 374761393 + y * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  return (n ^ (n >> 16)) >>> 0;
}

export function isSunsetActive(state) {
  if (state.dayMode === 'sunset') return true;
  if (state.dayMode === 'auto') {
    const h = new Date().getHours();
    return h >= 17 || h < 6;
  }
  return false;
}

export function createRenderer(canvas, assets) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let viewW = WIDE_VIEW_W;
  let viewH = WIDE_VIEW_H;
  canvas.width = viewW;
  canvas.height = viewH;

  let camX = 0;
  let camY = 0;
  let camInitialized = false;
  let fadeAlpha = 0;
  let tapReticle = null; // { x, y, life }

  const particles = [];
  const floatingTexts = [];
  const smoke = [];
  let smokeTimer = 0;

  // Ambient butterflies roaming across the expanded meadow & south orchard
  const butterflies = [
    { x: 180, y: 290, vx: 12, vy: 5, sprite: 'butterfly_blue', phase: 0 },
    { x: 420, y: 360, vx: -10, vy: 7, sprite: 'butterfly_orange', phase: 2.1 },
    { x: 250, y: 580, vx: 9, vy: -6, sprite: 'butterfly_blue', phase: 4.3 },
    { x: 640, y: 420, vx: -11, vy: 6, sprite: 'butterfly_orange', phase: 1.2 },
    { x: 520, y: 780, vx: 10, vy: -7, sprite: 'butterfly_blue', phase: 3.4 },
    { x: 300, y: 880, vx: 11, vy: 5, sprite: 'butterfly_orange', phase: 5.1 },
  ];

  // Lightweight rain streaks (viewport-space)
  const rainDrops = Array.from({ length: 42 }, () => ({
    x: Math.random() * WIDE_VIEW_W,
    y: Math.random() * WIDE_VIEW_H,
    speed: 220 + Math.random() * 110,
    len: 8 + Math.random() * 6,
  }));

  function setWideView(isWide) {
    const nextW = isWide ? WIDE_VIEW_W : VIEW_W;
    const nextH = isWide ? WIDE_VIEW_H : VIEW_H;
    if (nextW === viewW && nextH === viewH) return;
    viewW = nextW;
    viewH = nextH;
    canvas.width = viewW;
    canvas.height = viewH;
    camInitialized = false;
    for (const d of rainDrops) {
      d.x = Math.random() * viewW;
      d.y = Math.random() * viewH;
    }
  }

  function snapCamera(player, scene) {
    const target = computeCameraTarget(player, scene);
    camX = target.x;
    camY = target.y;
    camInitialized = true;
  }

  function computeCameraTarget(player, scene) {
    const worldW = (scene === 'indoor' ? INDOOR_COLS : OUTDOOR_COLS) * TILE_SIZE;
    const worldH = (scene === 'indoor' ? INDOOR_ROWS : OUTDOOR_ROWS) * TILE_SIZE;
    const px = (player.wx + 0.5) * TILE_SIZE;
    const py = (player.wy + 0.5) * TILE_SIZE;
    const tx =
      worldW <= viewW
        ? Math.round((worldW - viewW) / 2)
        : Math.max(0, Math.min(worldW - viewW, px - viewW / 2));
    const ty =
      worldH <= viewH
        ? Math.round((worldH - viewH) / 2) - 8
        : Math.max(0, Math.min(worldH - viewH, py - viewH / 2));
    return { x: tx, y: ty };
  }

  function clientToTile(clientX, clientY, scene) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const vx = ((clientX - rect.left) / rect.width) * viewW;
    const vy = ((clientY - rect.top) / rect.height) * viewH;
    const wx = vx + camX;
    const wy = vy + camY;
    const x = Math.floor(wx / TILE_SIZE);
    const y = Math.floor(wy / TILE_SIZE);
    const maxCols = scene === 'indoor' ? INDOOR_COLS : OUTDOOR_COLS;
    const maxRows = scene === 'indoor' ? INDOOR_ROWS : OUTDOOR_ROWS;
    if (x < 0 || x >= maxCols || y < 0 || y >= maxRows) return null;
    return { x, y, wx, wy };
  }

  function setTapReticle(x, y) {
    tapReticle = { x, y, life: 0.45 };
  }

  function spawnParticle(color, wx, wy, count = 5, kind = 'dot') {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: wx + (Math.random() - 0.5) * 14,
        y: wy + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 34,
        vy: -24 - Math.random() * 24,
        color,
        kind,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35,
      });
    }
  }

  function spawnFloatingText(text, wx, wy, color = '#fff7d6') {
    floatingTexts.push({
      text,
      x: wx,
      y: wy,
      vy: -24,
      color,
      life: 0,
      maxLife: 1.15,
    });
  }

  function setFade(alpha) {
    fadeAlpha = Math.max(0, Math.min(1, alpha));
  }

  function updateEffects(dt, scene, weather = 'sunny') {
    const cdt = Math.min(dt, 0.08);
    if (tapReticle) {
      tapReticle.life -= cdt;
      if (tapReticle.life <= 0) tapReticle = null;
    }

    if (scene === 'outdoor' && weather === 'rain') {
      for (const d of rainDrops) {
        d.x -= d.speed * 0.16 * cdt;
        d.y += d.speed * cdt;
        if (d.y > viewH + 10) {
          d.y = -12;
          d.x = Math.random() * (viewW + 40);
        }
        if (d.x < -10) d.x = viewW + 10;
      }
    }

    if (scene === 'outdoor') {
      smokeTimer += cdt;
      if (smokeTimer >= 0.9) {
        smokeTimer = 0;
        smoke.push({
          x: (COTTAGE_RECT.x + 2.8) * TILE_SIZE,
          y: COTTAGE_RECT.y * TILE_SIZE + 10,
          vx: 8 + Math.random() * 6,
          vy: -14 - Math.random() * 5,
          life: 0,
          maxLife: 2.3,
        });
      }
      const maxBx = (SAND_START_X - 1) * TILE_SIZE;
      const maxBy = (OUTDOOR_ROWS - 2) * TILE_SIZE;
      for (const b of butterflies) {
        b.phase += cdt * 7;
        b.x += b.vx * cdt;
        b.y += (b.vy + Math.sin(b.phase * 0.5) * 12) * cdt;
        if (b.x < 60 || b.x > maxBx) b.vx *= -1;
        if (b.y < 140 || b.y > maxBy) b.vy *= -1;
      }
    }

    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i];
      s.life += cdt;
      s.x += s.vx * cdt;
      s.y += s.vy * cdt;
      if (s.life >= s.maxLife) smoke.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += cdt;
      p.x += p.vx * cdt;
      p.y += p.vy * cdt;
      if (p.kind !== 'heart') p.vy += 60 * cdt;
      if (p.life >= p.maxLife) particles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life += cdt;
      ft.y += ft.vy * cdt;
      ft.vy *= 0.92;
      if (ft.life >= ft.maxLife) floatingTexts.splice(i, 1);
    }
  }

  function drawHeartPixel(x, y, scale = 1) {
    const px = Math.round(x);
    const py = Math.round(y);
    const pts = [
      [-2, -1], [-1, -2], [1, -2], [2, -1],
      [-2, 0], [-1, -1], [0, -1], [1, -1], [2, 0],
      [-1, 0], [0, 0], [1, 0],
      [-1, 1], [0, 1], [1, 1],
      [0, 2],
    ];
    ctx.fillStyle = '#3b2213';
    for (const [dx, dy] of pts) {
      ctx.fillRect(px + dx * scale - 1, py + dy * scale - 1, scale + 2, scale + 2);
    }
    ctx.fillStyle = '#f2576b';
    for (const [dx, dy] of pts) {
      ctx.fillRect(px + dx * scale, py + dy * scale, scale, scale);
    }
    ctx.fillStyle = '#ffbcc6';
    ctx.fillRect(px - scale, py - scale, scale, scale);
  }

  function drawBlob47Tile(atlas, idx, dx, dy) {
    if (!atlas) return false;
    const col = idx % 8;
    const row = Math.floor(idx / 8);
    ctx.drawImage(atlas, col * 32, row * 32, 32, 32, dx, dy, TILE_SIZE, TILE_SIZE);
    return true;
  }

  function drawOutdoorGround(state, timeSec) {
    const soilDry = assets.soil_tiles;
    const soilWet = assets.soil_tiles_wet || soilDry;
    const grassTileIdx = 47; // plain meadow grass in Honeybell blob47 atlas

    // Viewport culling for 60fps mobile scrolling on the large 34x34 world
    const x0 = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const x1 = Math.min(OUTDOOR_COLS - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 1);
    const y0 = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const y1 = Math.min(OUTDOOR_ROWS - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 1);

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x * TILE_SIZE;
        const dy = y * TILE_SIZE;
        const h = tileHash(x, y);

        if (isWaterTile(x, y)) {
          // Smooth golden sand base + seamless Blob47 turquoise sea (mask 31 = left surf edge, 46 = open sea)
          if (!drawBlob47Tile(assets.sand_tiles, 46, dx, dy)) {
            ctx.fillStyle = '#efd28f';
            ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
          }
          const seaIdx = x === WATER_START_X ? blob47MaskToIndex(31) : 46;
          if (!drawBlob47Tile(assets.sea_tiles, seaIdx, dx, dy)) {
            ctx.fillStyle = '#38bcc7';
            ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
          }
          // Gentle shimmering wave glint lines
          const waveShift = Math.round(Math.sin(timeSec * 2.2 + y * 0.9 + x) * 3);
          ctx.fillStyle = 'rgba(220, 255, 255, 0.35)';
          if (x === WATER_START_X) {
            ctx.fillRect(dx + 4 + waveShift * 0.35, dy + 6, 2, 20);
          } else if (h % 3 === 0) {
            ctx.fillRect(dx + 6 + waveShift, dy + 14, 10, 2);
          }
          continue;
        }

        if (isSandTile(x, y)) {
          if (x === SAND_START_X) {
            // Smooth meadow-to-sand vertical Blob47 left edge
            if (!drawBlob47Tile(soilDry, grassTileIdx, dx, dy)) {
              ctx.fillStyle = '#7fbf4b';
              ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
            }
            const sandIdx = blob47MaskToIndex(31);
            if (!drawBlob47Tile(assets.sand_tiles, sandIdx, dx, dy)) {
              ctx.fillStyle = '#efd28f';
              ctx.fillRect(dx + 4, dy, TILE_SIZE - 4, TILE_SIZE);
            }
          } else {
            // Wide inner golden sandy beach (full solid sand tile 46)
            if (!drawBlob47Tile(assets.sand_tiles, 46, dx, dy)) {
              ctx.fillStyle = '#efd28f';
              ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
            }
          }
          continue;
        }

        // Meadow grass from authentic Honeybell atlas (plain grass tile index 47)
        if (!drawBlob47Tile(soilDry, grassTileIdx, dx, dy)) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#7fbf4b' : '#75b543';
          ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
        }

        // Cobblestone Town Plaza & Avenues
        if (isTownRoadTile(x, y)) {
          ctx.fillStyle = '#c9b38d';
          ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
          // Warm staggered stone pavers
          const alt = (x + y) % 2 === 0;
          ctx.fillStyle = alt ? '#e0cca5' : '#d5be96';
          ctx.fillRect(dx + 1, dy + 1, 14, 13);
          ctx.fillRect(dx + 17, dy + 1, 14, 13);
          ctx.fillStyle = alt ? '#d5be96' : '#e0cca5';
          ctx.fillRect(dx + 1, dy + 17, 10, 13);
          ctx.fillRect(dx + 13, dy + 17, 18, 13);
          // Crisp highlight & mortar flecks
          ctx.fillStyle = '#efe0be';
          ctx.fillRect(dx + 2, dy + 2, 11, 2);
          ctx.fillRect(dx + 18, dy + 2, 11, 2);
          ctx.fillRect(dx + 14, dy + 18, 14, 2);
          ctx.fillStyle = '#9c8360';
          ctx.fillRect(dx, dy + 15, TILE_SIZE, 1);
          ctx.fillRect(dx + 15, dy, 1, 15);
          ctx.fillRect(dx + 11, dy + 16, 1, 16);
          continue;
        }

        // Tiny scattered clovers / wildflowers on empty meadow tiles
        const soil = getSoilAt(state, x, y);
        if (!soil && y >= 2 && y < OUTDOOR_ROWS - 1 && x >= 1 && x < SAND_START_X) {
          if (h % 17 === 0 && assets.detail_daisy) {
            ctx.drawImage(assets.detail_daisy, dx + 8, dy + 10, 14, 14);
          } else if (h % 23 === 0 && assets.detail_clover) {
            ctx.drawImage(assets.detail_clover, dx + 6, dy + 12, 14, 14);
          } else if (h % 29 === 0 && assets.detail_buttercup) {
            ctx.drawImage(assets.detail_buttercup, dx + 10, dy + 8, 12, 12);
          }
        }
      }
    }

    // Subtle organic Blob47 tilled farmland (auto-connected borders + wet soil tint!)
    const hasSoil = (tx, ty) => Boolean(getSoilAt(state, tx, ty));
    for (const soil of Object.values(state.soil)) {
      if (soil.x < x0 || soil.x > x1 || soil.y < y0 || soil.y > y1) continue;
      const mask = computeBlob47Mask(hasSoil, soil.x, soil.y);
      const idx = blob47MaskToIndex(mask);
      const dx = soil.x * TILE_SIZE;
      const dy = soil.y * TILE_SIZE;
      drawBlob47Tile(soil.watered ? soilWet : soilDry, idx, dx, dy);
      if (soil.fertilized) {
        // Little golden nutrient flecks
        ctx.fillStyle = '#ffe270';
        ctx.fillRect(dx + 7, dy + 8, 2, 2);
        ctx.fillRect(dx + 22, dy + 13, 2, 2);
        ctx.fillRect(dx + 14, dy + 24, 2, 2);
      }
    }

    // Stepping stones paths across the farmstead, east promenade & south orchard
    if (assets.prop_stepping_stones) {
      for (const pt of PATH_STONES) {
        if (pt.x < x0 || pt.x > x1 || pt.y < y0 || pt.y > y1) continue;
        ctx.drawImage(assets.prop_stepping_stones, pt.x * TILE_SIZE - 2, pt.y * TILE_SIZE - 2, 36, 36);
      }
    }

    // Perimeter picket fences along top & bottom edges (culled to visible X)
    if (assets.prop_picket_fence) {
      const fx0 = Math.max(1, x0);
      const fx1 = Math.min(SAND_START_X - 1, x1);
      if (y1 >= OUTDOOR_ROWS - 2) {
        for (let x = fx0; x <= fx1; x++) {
          ctx.drawImage(assets.prop_picket_fence, x * TILE_SIZE - 4, (OUTDOOR_ROWS - 1) * TILE_SIZE - 12, 40, 38);
        }
      }
      if (y0 <= 1) {
        for (let x = fx0; x <= fx1; x++) {
          if (x >= COTTAGE_RECT.x && x < COTTAGE_RECT.x + COTTAGE_RECT.w) continue;
          ctx.drawImage(assets.prop_picket_fence, x * TILE_SIZE - 4, 0, 40, 36);
        }
      }
    }

    // Extended 4-tile wooden fishing pier bridging beach (52,14) out into ocean (53..55,14)
    if (assets.prop_pier) {
      const pierX0 = PIER_TILES[0].x;
      const pierY = PIER_TILES[0].y;
      const py = Math.round(pierY * TILE_SIZE - 4);
      ctx.drawImage(assets.prop_pier, 0, 80, 128, 48, Math.round((pierX0 - 0.3) * TILE_SIZE), py, 56, 38);
      ctx.drawImage(assets.prop_pier, 0, 80, 128, 48, Math.round((pierX0 + 1.2) * TILE_SIZE), py, 56, 38);
      ctx.drawImage(assets.prop_pier, 0, 80, 128, 48, Math.round((pierX0 + 2.7) * TILE_SIZE), py, 56, 38);
    }

    // Rocking seaside sailboats moored offshore
    if (assets.sailboat) {
      const col = Math.floor(timeSec * 3.5) % BOAT_SHEET.frames;
      for (let i = 0; i < BOAT_TILES.length; i++) {
        const bt = BOAT_TILES[i];
        const bob = Math.sin(timeSec * 2.1 + i * 2.2) * 2.5;
        ctx.drawImage(
          assets.sailboat,
          col * BOAT_SHEET.cell,
          0,
          BOAT_SHEET.cell,
          BOAT_SHEET.cell,
          Math.round((bt.x - 1.0) * TILE_SIZE),
          Math.round(bt.y * TILE_SIZE + bob),
          92,
          92
        );
      }
    }
  }

  function drawIndoorRoom(state, timeSec) {
    // Cozy warm dark wood backdrop around the cottage room
    ctx.fillStyle = '#24140b';
    ctx.fillRect(camX, camY, viewW, viewH);

    const wp = WALLPAPERS[state.indoorStyle.wallpaper] || WALLPAPERS.cream_wood;
    const fl = FLOORINGS[state.indoorStyle.flooring] || FLOORINGS.honey_plank;
    const roomW = INDOOR_COLS * TILE_SIZE;
    const roomH = INDOOR_ROWS * TILE_SIZE;

    // Outer thick timber wall frame
    ctx.fillStyle = '#3b2213';
    ctx.fillRect(0, 0, roomW, roomH);

    // Wallpaper rows 0..1
    for (let x = 1; x < INDOOR_COLS - 1; x++) {
      const dx = x * TILE_SIZE;
      ctx.fillStyle = wp.top;
      ctx.fillRect(dx, 4, TILE_SIZE, 20);
      ctx.fillStyle = wp.mid;
      ctx.fillRect(dx, 24, TILE_SIZE, 24);
      // Subtle vertical stripe / texture
      ctx.fillStyle = wp.stripe;
      ctx.fillRect(dx + 6, 4, 4, 44);
      ctx.fillRect(dx + 22, 4, 4, 44);
      // Wooden wainscot trim
      ctx.fillStyle = wp.wainscot;
      ctx.fillRect(dx, 46, TILE_SIZE, 18);
      ctx.fillStyle = '#3b2213';
      ctx.fillRect(dx, 46, TILE_SIZE, 2);
      ctx.fillRect(dx, 62, TILE_SIZE, 2);
    }

    // Windows, wall clock & paintings across the spacious 15-wide cottage wall
    const sunset = isSunsetActive(state);
    const drawWin = (wx) => {
      if (assets.int_wall_window) {
        ctx.drawImage(assets.int_wall_window, wx, 14, 30, 32);
        if (sunset) {
          ctx.fillStyle = 'rgba(255, 168, 76, 0.35)';
          ctx.fillRect(wx + 5, 19, 20, 22);
        }
      }
    };
    drawWin(3 * TILE_SIZE + 1);
    drawWin(7 * TILE_SIZE + 1);
    drawWin(11 * TILE_SIZE + 1);
    if (assets.int_wall_clock) ctx.drawImage(assets.int_wall_clock, 5 * TILE_SIZE + 4, 16, 24, 24);
    if (assets.int_painting) {
      ctx.drawImage(assets.int_painting, 1 * TILE_SIZE + 6, 15, 28, 22);
      ctx.drawImage(assets.int_painting, 9 * TILE_SIZE + 4, 15, 28, 22);
    }

    // Customizable Flooring rows 2..8
    for (let y = 2; y < INDOOR_ROWS - 1; y++) {
      for (let x = 1; x < INDOOR_COLS - 1; x++) {
        const dx = x * TILE_SIZE;
        const dy = y * TILE_SIZE;
        if (fl.useCabinFloor && assets.cabin_floor) {
          // Pure wood plank tile at (col 3, row 3) = (96, 96) in cabin-floor.png (0 red carpet pixels!)
          ctx.drawImage(assets.cabin_floor, 96, 96, 32, 32, dx, dy, TILE_SIZE, TILE_SIZE);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? fl.base : fl.alt;
          ctx.fillRect(dx, dy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = fl.line;
          ctx.fillRect(dx, dy + TILE_SIZE - 1, TILE_SIZE, 1);
          if (fl.id === 'cottage_tile') {
            ctx.fillRect(dx + TILE_SIZE - 1, dy, 1, TILE_SIZE);
          } else if (fl.id === 'sakura_wood') {
            ctx.fillRect(dx, dy + 15, TILE_SIZE, 1);
          }
        }
      }
    }

    // Exit doormat & subtle doorway indicator at (5, 8)
    const ex = INDOOR_EXIT_TILE.x * TILE_SIZE;
    const ey = INDOOR_EXIT_TILE.y * TILE_SIZE;
    ctx.fillStyle = '#5c331a';
    ctx.fillRect(ex + 2, ey + 10, 28, 18);
    ctx.fillStyle = '#c45242';
    ctx.fillRect(ex + 4, ey + 12, 24, 14);
    ctx.fillStyle = '#f2d394';
    ctx.fillRect(ex + 7, ey + 15, 18, 8);
    const pulse = Math.sin(timeSec * 4) * 0.25 + 0.7;
    ctx.fillStyle = `rgba(255, 242, 168, ${pulse})`;
    ctx.fillRect(ex + 12, ey + 28, 8, 4);
  }

  function drawDecorOverlay(state, activeTab, timeSec) {
    if (activeTab !== 'decor') return;
    const scene = state.scene;
    const cols = scene === 'indoor' ? INDOOR_COLS : OUTDOOR_COLS;
    const rows = scene === 'indoor' ? INDOOR_ROWS : OUTDOOR_ROWS;
    const itemId = state.selectedFurnitureId;
    const pulse = 0.2 + Math.sin(timeSec * 5) * 0.08;

    const x0 = Math.max(1, Math.floor(camX / TILE_SIZE));
    const x1 = Math.min(cols - 2, Math.ceil((camX + viewW) / TILE_SIZE));
    const y0 = Math.max(1, Math.floor(camY / TILE_SIZE));
    const y1 = Math.min(rows - 2, Math.ceil((camY + viewH) / TILE_SIZE));

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x * TILE_SIZE;
        const dy = y * TILE_SIZE;
        const valid = isDecoratableTile(state, scene, x, y, itemId);
        const hasFurn = getFurnitureList(state, scene).some((f) => f.x === x && f.y === y);
        if (hasFurn) {
          ctx.fillStyle = 'rgba(255, 212, 82, 0.28)';
          ctx.fillRect(dx + 1, dy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.strokeStyle = 'rgba(255, 232, 120, 0.9)';
          ctx.lineWidth = 1;
          ctx.strokeRect(dx + 1.5, dy + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
        } else if (valid) {
          ctx.fillStyle = `rgba(140, 255, 120, ${pulse})`;
          ctx.fillRect(dx + 1, dy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        }
      }
    }
  }

  function drawFarmerFallback(cx, footY, player, timeSec) {
    const moving = player.path.length > 0 || player.movingByJoystick;
    const bob = moving ? -Math.abs(Math.sin(player.animTime * 11)) * 2 : Math.sin(timeSec * 4) * 0.6;
    const legSwing = moving ? Math.round(Math.sin(player.animTime * 11) * 2.5) : 0;
    const flipX = player.facing === 'w';

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY + bob));
    if (flipX) ctx.scale(-1, 1);

    // Animated boots
    ctx.fillStyle = '#3b2213';
    ctx.fillRect(-7, -5 + Math.max(0, -legSwing), 6, 5);
    ctx.fillRect(1, -5 + Math.max(0, legSwing), 6, 5);
    ctx.fillStyle = '#8c3d28';
    ctx.fillRect(-6, -4 + Math.max(0, -legSwing), 4, 3);
    ctx.fillRect(2, -4 + Math.max(0, legSwing), 4, 3);

    // Blue overalls & warm yellow shirt
    ctx.fillStyle = '#2b160c';
    ctx.fillRect(-9, -18, 18, 14);
    ctx.fillStyle = '#f2be42';
    ctx.fillRect(-8, -17, 16, 6);
    ctx.fillStyle = '#2a6f8f';
    ctx.fillRect(-7, -12, 14, 7);
    ctx.fillStyle = '#3f95b8';
    ctx.fillRect(-5, -14, 3, 4);
    ctx.fillRect(2, -14, 3, 4);
    ctx.fillStyle = '#ffd966';
    ctx.fillRect(-4, -12, 1, 1);
    ctx.fillRect(3, -12, 1, 1);

    // Head & face
    ctx.fillStyle = '#2b160c';
    ctx.fillRect(-8, -29, 16, 12);
    ctx.fillStyle = '#5c331a';
    ctx.fillRect(-7, -28, 14, 10);
    if (player.facing !== 'n') {
      ctx.fillStyle = '#ffd8b0';
      ctx.fillRect(-5, -26, 10, 8);
      ctx.fillStyle = '#1c120d';
      const eyeShift = player.facing === 'e' || player.facing === 'w' ? 2 : 0;
      ctx.fillRect(-3 + eyeShift, -23, 2, 3);
      ctx.fillRect(2 + eyeShift, -23, 2, 3);
      ctx.fillStyle = '#f29a94';
      ctx.fillRect(-4 + eyeShift, -20, 2, 1);
      ctx.fillRect(3 + eyeShift, -20, 2, 1);
    }

    // Crisp straw sunhat with red ribbon
    ctx.fillStyle = '#2b160c';
    ctx.fillRect(-13, -31, 26, 5);
    ctx.fillRect(-9, -37, 18, 7);
    ctx.fillStyle = '#d9a444';
    ctx.fillRect(-12, -30, 24, 3);
    ctx.fillStyle = '#f4cf72';
    ctx.fillRect(-11, -30, 22, 2);
    ctx.fillRect(-8, -36, 16, 5);
    ctx.fillStyle = '#ffebb0';
    ctx.fillRect(-6, -35, 10, 2);
    ctx.fillStyle = '#d93848';
    ctx.fillRect(-8, -32, 16, 2);

    ctx.restore();
  }

  function drawFarmer(player, timeSec) {
    const cx = (player.wx + 0.5) * TILE_SIZE;
    const footY = (player.wy + 0.92) * TILE_SIZE;

    // Ground contact shadow (always visible even before poppy.png finishes loading)
    ctx.fillStyle = 'rgba(30, 16, 8, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx, footY - 2, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const img = assets.poppy;
    if (!img) {
      drawFarmerFallback(cx, footY, player, timeSec);
      return;
    }

    let row = POPPY_SHEET.walkRows.s;
    let col = 0;
    let flipX = false;

    if (player.actionType === 'hoe') {
      row = POPPY_SHEET.hoeRow; // row 6 (9 frames in 864x448 sheet)
      col = Math.min(POPPY_SHEET.hoeFrames - 1, Math.floor((1 - player.actionTimer / 0.48) * POPPY_SHEET.hoeFrames));
      flipX = player.facing === 'w';
    } else if (player.path.length > 0 || player.movingByJoystick) {
      row = POPPY_SHEET.walkRows[player.facing] ?? POPPY_SHEET.walkRows.s;
      col = Math.floor(player.animTime * 10) % POPPY_SHEET.walkFrames;
    } else {
      if (player.facing === 's') {
        row = POPPY_SHEET.idleRows.s;
        col = Math.floor(timeSec * 5) % POPPY_SHEET.idleFrames;
      } else if (player.facing === 'e' || player.facing === 'w') {
        row = POPPY_SHEET.idleRows.e;
        col = Math.floor(timeSec * 5) % POPPY_SHEET.idleFrames;
        flipX = player.facing === 'w';
      } else {
        row = POPPY_SHEET.walkRows.n;
        col = 0;
      }
    }

    // Preserve exact 96:64 (3:2) aspect ratio so pixels stay crisp with zero drift
    const drawH = 54;
    const drawW = Math.round((drawH * POPPY_SHEET.cellW) / POPPY_SHEET.cellH); // 81

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY));
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(
      img,
      col * POPPY_SHEET.cellW,
      row * POPPY_SHEET.cellH,
      POPPY_SHEET.cellW,
      POPPY_SHEET.cellH,
      Math.round(-drawW / 2),
      -drawH + 4,
      drawW,
      drawH
    );
    ctx.restore();
  }

  function drawPetFallback(cx, footY, pet, bob, flipX, timeSec) {
    const coat = pet.species === 'cat' ? '#e88c38' : pet.species === 'corgi' ? '#e09348' : '#eba946';
    const light = pet.species === 'cat' ? '#ffd9a8' : '#fff1cf';
    const wag = Math.round(Math.sin(timeSec * 10) * 2);

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY + bob));
    if (flipX) ctx.scale(-1, 1);

    // Wagging tail
    ctx.fillStyle = '#2b160c';
    ctx.fillRect(-13, -15 + wag, 5, 5);
    ctx.fillStyle = coat;
    ctx.fillRect(-12, -14 + wag, 3, 3);

    // Body + legs
    ctx.fillStyle = '#2b160c';
    ctx.fillRect(-9, -14, 18, 11);
    ctx.fillRect(-8, -4, 4, 4);
    ctx.fillRect(4, -4, 4, 4);
    ctx.fillStyle = coat;
    ctx.fillRect(-8, -13, 16, 9);
    ctx.fillRect(-7, -4, 2, 3);
    ctx.fillRect(5, -4, 2, 3);
    ctx.fillStyle = light;
    ctx.fillRect(-5, -7, 10, 3);

    // Head + ears + eye
    ctx.fillStyle = '#2b160c';
    ctx.fillRect(1, -22, 12, 11);
    ctx.fillRect(2, -25, 4, 4);
    ctx.fillRect(8, -24, 4, 3);
    ctx.fillStyle = coat;
    ctx.fillRect(2, -21, 10, 9);
    ctx.fillRect(3, -24, 2, 3);
    ctx.fillStyle = light;
    ctx.fillRect(7, -16, 5, 4);
    ctx.fillStyle = '#1c120d';
    ctx.fillRect(8, -19, 2, 2);
    ctx.fillRect(11, -16, 2, 2);

    ctx.restore();
  }

  function drawPet(pet, rt, timeSec) {
    const sp = PET_SPECIES[pet.species];
    if (!sp) return;

    const isWalking = rt.state === 'walk' || rt.state === 'walk_to_spot';
    const isHappy = rt.state === 'happy' || rt.state === 'eat';
    const isSleep = rt.state === 'sleep';

    const cx = (rt.wx + 0.5) * TILE_SIZE;
    const footY = (rt.wy + 0.9) * TILE_SIZE;
    const bob = isHappy ? -Math.abs(Math.sin(rt.animTime * 11)) * 5 : isSleep ? 2 : 0;
    const scaleY = isSleep ? 0.86 : 1;
    const flipX = rt.dir < 0;

    // Ground contact shadow (always visible while sprite loads)
    ctx.fillStyle = 'rgba(30, 16, 8, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, footY - 2, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const sheet = assets[sp.sheet];
    if (!sheet) {
      drawPetFallback(cx, footY, pet, bob, flipX, timeSec);
      return;
    }

    let row = 0;
    let col = 0;
    if (sp.id === 'corgi') {
      // Corgi row 0 = run_e (8), row 1 = happy-bark_e (8)
      row = isWalking ? 0 : 1;
      col = Math.floor(rt.animTime * (isWalking ? 9 : isHappy ? 9 : 4)) % 8;
      if (!isWalking && !isHappy) col = col % 2; // subtle idle bounce
    } else {
      row = isWalking ? 1 : 0;
      const frameCount = isWalking ? sp.walkFrames : sp.idleFrames;
      col = Math.floor(rt.animTime * (isWalking ? 8 : 5)) % frameCount;
    }

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY + bob));
    if (flipX) ctx.scale(-1, 1);
    ctx.scale(1, scaleY);
    const sz = sp.drawSize;
    ctx.drawImage(sheet, col * sp.cell, row * sp.cell, sp.cell, sp.cell, -sz / 2, -sz + 4, sz, sz);

    // Outfit overlay anchored identically to pet cell!
    const outfitDef = OUTFITS[pet.outfit];
    if (outfitDef && outfitDef.sprite && assets[outfitDef.sprite]) {
      const oyOff = sp.id === 'cat' ? -2 : 0;
      ctx.drawImage(assets[outfitDef.sprite], 0, 0, 64, 64, -sz / 2, -sz + 4 + oyOff, sz, sz);
    }
    ctx.restore();

    // Emote icons (heart / Zzz)
    if (rt.emoteType && rt.emoteTimer > 0) {
      const eb = Math.sin(timeSec * 8) * 2;
      drawHeartPixel(cx, footY - sp.drawSize + eb - 2, 2);
    } else if (isSleep && Math.floor(timeSec * 1.6) % 2 === 0) {
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2b160c';
      ctx.fillText('Z', Math.round(cx + 12), Math.round(footY - 28));
      ctx.fillStyle = '#fff5d0';
      ctx.fillText('Z', Math.round(cx + 11), Math.round(footY - 29));
    }
  }

  function drawCrop(soil, timeSec) {
    if (!soil.cropId) return;
    const def = CROPS[soil.cropId];
    if (!def) return;
    const stage = getCropStage(soil);
    const cx = (soil.x + 0.5) * TILE_SIZE;
    const baseY = (soil.y + 0.92) * TILE_SIZE;

    if (stage === 0) {
      // Freshly planted seeds
      ctx.fillStyle = '#e8c488';
      ctx.fillRect(cx - 6, baseY - 14, 3, 3);
      ctx.fillRect(cx + 3, baseY - 10, 3, 3);
      ctx.fillRect(cx - 2, baseY - 7, 3, 3);
    } else if (stage === 1 && assets.crop_seedling) {
      ctx.drawImage(assets.crop_seedling, cx - 10, baseY - 20, 20, 20);
    } else if (stage === 2 && assets.crop_seedling) {
      const sway = Math.round(Math.sin(timeSec * 2.5 + soil.x) * 1);
      ctx.drawImage(assets.crop_seedling, cx - 14 + sway, baseY - 28, 28, 28);
      ctx.fillStyle = def.color;
      ctx.fillRect(cx - 3 + sway, baseY - 21, 6, 5);
    } else if (stage === 3) {
      const img = assets[def.sprite];
      const bob = Math.round(Math.sin(timeSec * 4.5 + soil.x + soil.y) * 1.2);
      if (img) {
        ctx.drawImage(img, cx - 17, baseY - 34 + bob, 34, 34);
      }
      // Sparkling harvest star bubble
      if (isCropReady(soil)) {
        const spY = baseY - 40 + Math.round(Math.sin(timeSec * 6 + soil.x) * 2);
        ctx.fillStyle = '#3b2213';
        ctx.fillRect(cx - 1, spY - 5, 3, 11);
        ctx.fillRect(cx - 5, spY - 1, 11, 3);
        ctx.fillStyle = '#ffe55c';
        ctx.fillRect(cx, spY - 4, 1, 9);
        ctx.fillRect(cx - 4, spY, 9, 1);
      }
    }
  }

  function drawSceneEntities(state, player, petRuntimes, timeSec, sunset) {
    const drawList = [];
    const scene = state.scene;

    // 1. Floor-layer furniture (rugs, pet bed, pet bowl, picnic blanket, lily pond) drawn FIRST
    const vx0 = Math.floor(camX / TILE_SIZE) - 4;
    const vx1 = Math.ceil((camX + viewW) / TILE_SIZE) + 4;
    const vy0 = Math.floor(camY / TILE_SIZE) - 5;
    const vy1 = Math.ceil((camY + viewH) / TILE_SIZE) + 5;

    if (scene === 'outdoor') {
      for (const sp of OUTDOOR_STATIC_PROPS) {
        if (sp.layer !== 'floor') continue;
        if (sp.x < vx0 || sp.x > vx1 || sp.y < vy0 || sp.y > vy1) continue;
        const img = assets[sp.sprite];
        if (img) {
          ctx.drawImage(img, sp.x * TILE_SIZE - (sp.w - TILE_SIZE) / 2, sp.y * TILE_SIZE - (sp.h - TILE_SIZE) / 2, sp.w, sp.h);
        }
      }
    }
    for (const f of getFurnitureList(state, scene)) {
      const def = FURNITURE[f.itemId];
      if (!def || def.layer !== 'floor') continue;
      if (scene === 'outdoor' && (f.x < vx0 || f.x > vx1 || f.y < vy0 || f.y > vy1)) continue;
      const img = assets[def.sprite];
      if (!img) continue;
      const dx = f.x * TILE_SIZE + (TILE_SIZE - def.w) / 2;
      const dy = f.y * TILE_SIZE + (TILE_SIZE - def.h) / 2;
      ctx.drawImage(img, Math.round(dx), Math.round(dy), def.w, def.h);
    }

    // 2. Entity-layer items sorted by bottom Y coordinate (culled for 60fps on 60x52 town!)
    if (scene === 'outdoor') {
      // Player Cottage (128x128 anchored at 6..9, 1..4)
      if (assets.cottage && COTTAGE_RECT.x + COTTAGE_RECT.w >= vx0 && COTTAGE_RECT.x <= vx1 && COTTAGE_RECT.y + COTTAGE_RECT.h >= vy0 && COTTAGE_RECT.y <= vy1) {
        drawList.push({
          sortY: (COTTAGE_RECT.y + COTTAGE_RECT.h) * TILE_SIZE,
          draw: () => {
            const cx = COTTAGE_RECT.x * TILE_SIZE;
            const cy = COTTAGE_RECT.y * TILE_SIZE;
            ctx.fillStyle = 'rgba(28, 16, 8, 0.25)';
            ctx.beginPath();
            ctx.ellipse(cx + 64, cy + 122, 56, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(assets.cottage, cx, cy, 128, 128);
            if (sunset) {
              ctx.fillStyle = 'rgba(255, 214, 96, 0.35)';
              ctx.fillRect(cx + 22, cy + 84, 18, 16);
              ctx.fillRect(cx + 88, cy + 84, 18, 16);
            }
          },
        });
      }

      // Grand Town & World Landmarks (Barn, Greenhouse, Windmill, Smithy, Houses, Lighthouse, Boathouse, Camp Tent)
      for (const b of TOWN_BUILDINGS) {
        if (b.x + b.w < vx0 || b.x > vx1 || b.y + b.h < vy0 || b.y > vy1) continue;
        const img = assets[b.sprite];
        if (!img) continue;
        const drawW = b.drawW || b.w * TILE_SIZE;
        const drawH = b.drawH || 128;
        const bx = b.x * TILE_SIZE + (b.w * TILE_SIZE - drawW) / 2;
        const bottomY = (b.y + b.h) * TILE_SIZE + (b.offsetY || 0);
        drawList.push({
          sortY: (b.y + b.h) * TILE_SIZE - (b.id === 'smithy' ? 18 : 0),
          draw: () => {
            ctx.fillStyle = 'rgba(28, 16, 8, 0.22)';
            ctx.beginPath();
            ctx.ellipse(bx + drawW / 2, bottomY - 6, drawW * 0.42, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(img, Math.round(bx), Math.round(bottomY - drawH), drawW, drawH);
            // Glowing beacon halo on Seaside Lighthouse
            if (b.id === 'lighthouse') {
              const pulse = 0.26 + Math.sin(timeSec * 3.2) * 0.14;
              const gx = bx + drawW / 2;
              const gy = bottomY - drawH + 28;
              const grad = ctx.createRadialGradient(gx, gy, 4, gx, gy, 48);
              grad.addColorStop(0, `rgba(255, 236, 140, ${pulse.toFixed(2)})`);
              grad.addColorStop(1, 'rgba(255, 220, 100, 0)');
              ctx.fillStyle = grad;
              ctx.fillRect(gx - 48, gy - 48, 96, 96);
            }
          },
        });
      }

      // Trees (culled)
      for (const t of OUTDOOR_TREES) {
        if (t.x < vx0 || t.x > vx1 || t.y < vy0 || t.y > vy1) continue;
        const img = assets[t.sprite];
        if (!img) continue;
        drawList.push({
          sortY: (t.y + 0.9) * TILE_SIZE,
          draw: () => {
            const cx = (t.x + 0.5) * TILE_SIZE;
            const baseY = (t.y + 0.95) * TILE_SIZE;
            const sway = Math.round(Math.sin(timeSec * 1.4 + t.x) * 0.6);
            ctx.fillStyle = 'rgba(28, 16, 8, 0.22)';
            ctx.beginPath();
            ctx.ellipse(cx, baseY - 2, 26, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(img, Math.round(cx - 46 + sway), Math.round(baseY - 88), 92, 92);
          },
        });
      }

      // Static props (entity layer, culled)
      for (const sp of OUTDOOR_STATIC_PROPS) {
        if (sp.layer === 'floor') continue;
        if (sp.x < vx0 || sp.x > vx1 || sp.y < vy0 || sp.y > vy1) continue;
        const img = assets[sp.sprite];
        if (!img) continue;
        drawList.push({
          sortY: (sp.y + 0.9) * TILE_SIZE,
          draw: () => {
            const px = Math.round(sp.x * TILE_SIZE + (TILE_SIZE - sp.w) / 2);
            const py = Math.round((sp.y + 0.98) * TILE_SIZE - sp.h);
            ctx.drawImage(img, px, py, sp.w, sp.h);
            if (sp.isWarmGlow) {
              const gx = (sp.x + 0.5) * TILE_SIZE;
              const gy = py + 12;
              const r = sunset ? 44 : 26;
              const grad = ctx.createRadialGradient(gx, gy, 3, gx, gy, r);
              grad.addColorStop(0, sunset ? 'rgba(255, 212, 110, 0.48)' : 'rgba(255, 224, 140, 0.22)');
              grad.addColorStop(1, 'rgba(255, 180, 64, 0)');
              ctx.fillStyle = grad;
              ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
            }
          },
        });
      }

      // Farm water well + Town Plaza central stone fountain well
      if (assets.prop_stone_well) {
        for (const wt of [WELL_TILE, TOWN_WELL_TILE]) {
          if (wt.x < vx0 || wt.x > vx1 || wt.y < vy0 || wt.y > vy1) continue;
          drawList.push({
            sortY: (wt.y + 0.92) * TILE_SIZE,
            draw: () => {
              ctx.drawImage(assets.prop_stone_well, wt.x * TILE_SIZE - 10, wt.y * TILE_SIZE - 18, 52, 52);
            },
          });
        }
      }

      // Animated crackling Pine Forest Campfire
      if (assets.prop_campfire && CAMPFIRE_TILE.x >= vx0 && CAMPFIRE_TILE.x <= vx1 && CAMPFIRE_TILE.y >= vy0 && CAMPFIRE_TILE.y <= vy1) {
        drawList.push({
          sortY: (CAMPFIRE_TILE.y + 0.9) * TILE_SIZE,
          draw: () => {
            const col = Math.floor(timeSec * 8) % CAMPFIRE_SHEET.frames;
            const cx = (CAMPFIRE_TILE.x + 0.5) * TILE_SIZE;
            const cy = (CAMPFIRE_TILE.y + 0.95) * TILE_SIZE;
            const r = 46 + Math.sin(timeSec * 9) * 4;
            const grad = ctx.createRadialGradient(cx, cy - 16, 4, cx, cy - 16, r);
            grad.addColorStop(0, 'rgba(255, 178, 72, 0.45)');
            grad.addColorStop(1, 'rgba(255, 120, 32, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(cx - r, cy - 16 - r, r * 2, r * 2);
            ctx.drawImage(assets.prop_campfire, col * CAMPFIRE_SHEET.cell, 0, CAMPFIRE_SHEET.cell, CAMPFIRE_SHEET.cell, Math.round(cx - 24), Math.round(cy - 44), 48, 48);
          },
        });
      }

      // Interactive Animated Town NPCs (with cozy nameplates!)
      for (const npc of TOWN_NPCS) {
        if (npc.x < vx0 || npc.x > vx1 || npc.y < vy0 || npc.y > vy1) continue;
        const img = assets[npc.sheet];
        if (!img) continue;
        drawList.push({
          sortY: (npc.y + 0.94) * TILE_SIZE,
          draw: () => {
            const cx = (npc.x + 0.5) * TILE_SIZE;
            const footY = (npc.y + 0.94) * TILE_SIZE;
            const col = Math.floor(timeSec * 5 + npc.x) % npc.frames;
            ctx.fillStyle = 'rgba(28, 16, 8, 0.28)';
            ctx.beginPath();
            ctx.ellipse(cx, footY - 2, 13, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(
              img,
              col * npc.cellW,
              npc.row * npc.cellH,
              npc.cellW,
              npc.cellH,
              Math.round(cx - npc.drawW / 2),
              Math.round(footY - npc.drawH + 4),
              npc.drawW,
              npc.drawH
            );
            // Crisp floating villager nameplate pill
            const tagY = Math.round(footY - npc.drawH - 2);
            ctx.font = 'bold 9px sans-serif';
            ctx.textAlign = 'center';
            const tw = ctx.measureText(npc.name).width + 8;
            ctx.fillStyle = 'rgba(59, 34, 19, 0.82)';
            ctx.fillRect(Math.round(cx - tw / 2), tagY - 10, Math.round(tw), 13);
            ctx.fillStyle = '#fff5d6';
            ctx.fillText(npc.name, Math.round(cx), tagY);
          },
        });
      }

      // Glowing Forest Mushrooms (foraging)
      for (const it of state.forestItems || []) {
        if (it.x < vx0 || it.x > vx1 || it.y < vy0 || it.y > vy1) continue;
        const img = assets.prop_glowing_mushrooms;
        if (!img) continue;
        drawList.push({
          sortY: (it.y + 0.85) * TILE_SIZE,
          draw: () => {
            const bob = Math.sin(timeSec * 4.5 + it.x) * 1.4;
            ctx.drawImage(img, it.x * TILE_SIZE + 4, Math.round(it.y * TILE_SIZE + 2 + bob), 24, 24);
          },
        });
      }

      // Shipping bin
      if (assets.prop_honey_crate) {
        drawList.push({
          sortY: (SHIPPING_BIN_TILE.y + 0.92) * TILE_SIZE,
          draw: () => {
            ctx.drawImage(assets.prop_honey_crate, SHIPPING_BIN_TILE.x * TILE_SIZE - 8, SHIPPING_BIN_TILE.y * TILE_SIZE - 10, 48, 44);
          },
        });
      }

      // Daily orders signpost (with ! or ready check badge)
      if (assets.prop_signpost) {
        const orders = state.dailyOrders || [];
        const hasReady = orders.some((o) => canFulfillOrder(state, o));
        const hasPending = orders.some((o) => !o.done);
        drawList.push({
          sortY: (SIGNPOST_TILE.y + 0.92) * TILE_SIZE,
          draw: () => {
            const sx = SIGNPOST_TILE.x * TILE_SIZE - 2;
            const sy = SIGNPOST_TILE.y * TILE_SIZE - 10;
            ctx.drawImage(assets.prop_signpost, sx, sy, 38, 42);
            if (hasPending) {
              const bob = Math.sin(timeSec * 5) * 2;
              const bx = sx + 22;
              const by = sy - 2 + bob;
              ctx.fillStyle = hasReady ? '#4da83a' : '#ffd24d';
              ctx.strokeStyle = '#3b2213';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(bx, by, 7, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.font = 'bold 10px monospace';
              ctx.textAlign = 'center';
              ctx.fillStyle = hasReady ? '#fff' : '#3b2213';
              ctx.fillText(hasReady ? '✓' : '!', bx, by + 3.5);
            }
          },
        });
      }

      // Chicken coop + 2 animated pecking hens + daily eggs
      if (state.hasCoop && assets.prop_chicken_coop) {
        drawList.push({
          sortY: (COOP_TILE.y + 0.95) * TILE_SIZE,
          draw: () => {
            const cx = COOP_TILE.x * TILE_SIZE - 12;
            const cy = COOP_TILE.y * TILE_SIZE - 22;
            ctx.fillStyle = 'rgba(28, 16, 8, 0.22)';
            ctx.beginPath();
            ctx.ellipse(cx + 30, cy + 54, 26, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(assets.prop_chicken_coop, cx, cy, 60, 60);
          },
        });
        if (assets.pip_hen) {
          const hens = [
            { bx: COOP_TILE.x * TILE_SIZE - 4, by: (COOP_TILE.y + 1.0) * TILE_SIZE, phase: 0, dir: 1 },
            { bx: (COOP_TILE.x + 1.1) * TILE_SIZE, by: (COOP_TILE.y + 0.9) * TILE_SIZE, phase: 2.3, dir: -1 },
          ];
          for (const h of hens) {
            drawList.push({
              sortY: h.by + 16,
              draw: () => {
                const col = Math.floor(timeSec * 5 + h.phase) % PIP_SHEET.frames;
                const hopX = Math.sin(timeSec * 0.9 + h.phase) * 6;
                ctx.save();
                ctx.translate(Math.round(h.bx + hopX + 12), Math.round(h.by + 12));
                if (h.dir < 0) ctx.scale(-1, 1);
                ctx.drawImage(assets.pip_hen, col * PIP_SHEET.cell, 0, PIP_SHEET.cell, PIP_SHEET.cell, -14, -22, 26, 26);
                ctx.restore();
              },
            });
          }
        }
        for (const egg of state.coopEggs || []) {
          if (!assets.icon_egg) continue;
          drawList.push({
            sortY: (egg.y + 0.85) * TILE_SIZE,
            draw: () => {
              const bob = Math.sin(timeSec * 5 + egg.x) * 1.5;
              ctx.drawImage(assets.icon_egg, egg.x * TILE_SIZE + 5, egg.y * TILE_SIZE + 6 + bob, 22, 22);
            },
          });
        }
      }

      // Beach foraging items (seashells & starfish)
      for (const it of state.beachItems || []) {
        const key = it.itemId === 'starfish' ? 'detail_starfish' : 'detail_seashell';
        const img = assets[key];
        if (!img) continue;
        drawList.push({
          sortY: (it.y + 0.85) * TILE_SIZE,
          draw: () => {
            const bob = Math.sin(timeSec * 4 + it.y) * 1.2;
            ctx.drawImage(img, it.x * TILE_SIZE + 6, it.y * TILE_SIZE + 6 + bob, 20, 20);
          },
        });
      }

      // Clearable weeds / pebbles
      for (const w of Object.values(state.weeds)) {
        const key = w.kind === 'pebbles' ? 'detail_pebbles' : w.kind === 'clover' ? 'detail_clover' : w.kind === 'daisy' ? 'detail_daisy' : 'grass_tuft';
        const img = assets[key];
        if (!img) continue;
        drawList.push({
          sortY: (w.y + 0.8) * TILE_SIZE,
          draw: () => {
            ctx.drawImage(img, w.x * TILE_SIZE + 4, w.y * TILE_SIZE + 2, 24, 24);
          },
        });
      }

      // Crops
      for (const soil of Object.values(state.soil)) {
        if (!soil.cropId) continue;
        drawList.push({
          sortY: (soil.y + 0.85) * TILE_SIZE,
          draw: () => drawCrop(soil, timeSec),
        });
      }
    }

    // Placed entity-layer furniture (both scenes!)
    for (const f of getFurnitureList(state, scene)) {
      const def = FURNITURE[f.itemId];
      if (!def || def.layer === 'floor') continue;
      drawList.push({
        sortY: (f.y + 0.9) * TILE_SIZE,
        draw: () => {
          const cx = (f.x + 0.5) * TILE_SIZE;
          const baseY = (f.y + 0.95) * TILE_SIZE;
          if (def.isSprinkler && assets.prop_sprinkler_sheet) {
            const col = Math.floor(timeSec * 8) % 8;
            ctx.drawImage(assets.prop_sprinkler_sheet, col * 64, 0, 64, 64, cx - 22, baseY - 36, 44, 44);
            return;
          }
          const img = assets[def.sprite];
          if (!img) return;
          ctx.fillStyle = 'rgba(28, 16, 8, 0.2)';
          ctx.beginPath();
          ctx.ellipse(cx, baseY - 2, def.w * 0.36, 5, 0, 0, Math.PI * 2);
          ctx.fill();

          if (def.isBarrel) {
            const job = state.barrelJobs && state.barrelJobs[f.uid];
            const nowMs = Date.now();
            const brewing = job && !isBarrelReady(job, nowMs);
            const ready = job && isBarrelReady(job, nowMs);
            const wobbleX = brewing ? 1 + Math.sin(timeSec * 12) * 0.06 : 1;
            const wobbleY = brewing ? 1 - Math.sin(timeSec * 12) * 0.06 : 1;
            ctx.save();
            ctx.translate(Math.round(cx), Math.round(baseY));
            ctx.scale(wobbleX, wobbleY);
            ctx.drawImage(img, -def.w / 2, -def.h, def.w, def.h);
            ctx.restore();

            if (ready && assets.ui_honey) {
              const bob = Math.sin(timeSec * 6) * 2.5;
              const by = baseY - def.h - 14 + bob;
              ctx.fillStyle = 'rgba(255, 245, 200, 0.92)';
              ctx.strokeStyle = '#3b2213';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(cx, by, 11, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.drawImage(assets.ui_honey, Math.round(cx - 8), Math.round(by - 8), 16, 16);
            } else if (brewing) {
              const pct = Math.max(0, Math.min(1, (nowMs - job.startedAt) / Math.max(1, job.readyAt - job.startedAt)));
              ctx.fillStyle = '#3b2213';
              ctx.fillRect(Math.round(cx - 12), Math.round(baseY - def.h - 7), 24, 5);
              ctx.fillStyle = '#ffd24d';
              ctx.fillRect(Math.round(cx - 11), Math.round(baseY - def.h - 6), Math.round(22 * pct), 3);
            }
            return;
          }

          ctx.drawImage(img, Math.round(cx - def.w / 2), Math.round(baseY - def.h), def.w, def.h);

          // Warm glow for fireplace & floor lamp
          if (def.isWarmGlow) {
            const flicker = 0.9 + Math.sin(timeSec * 8 + f.x) * 0.1;
            const r = (sunset ? 52 : 36) * flicker;
            const grad = ctx.createRadialGradient(cx, baseY - def.h * 0.45, 4, cx, baseY - def.h * 0.45, r);
            grad.addColorStop(0, sunset ? 'rgba(255, 200, 96, 0.42)' : 'rgba(255, 210, 110, 0.22)');
            grad.addColorStop(1, 'rgba(255, 160, 48, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(cx - r, baseY - def.h * 0.45 - r, r * 2, r * 2);
          }
        },
      });
    }

    // Farmer
    drawList.push({
      sortY: (player.wy + 0.94) * TILE_SIZE,
      draw: () => drawFarmer(player, timeSec),
    });

    // Pets
    for (const pet of state.pets) {
      const rt = petRuntimes.get(pet.id);
      if (!rt) continue;
      drawList.push({
        sortY: (rt.wy + 0.93) * TILE_SIZE,
        draw: () => drawPet(pet, rt, timeSec),
      });
    }

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawList) item.draw();
  }

  function drawWorldEffects(state, sunset) {
    const scene = state.scene;
    if (scene === 'outdoor') {
      // Chimney smoke puffs
      for (const s of smoke) {
        const a = Math.max(0, 1 - s.life / s.maxLife) * 0.52;
        ctx.fillStyle = `rgba(250, 245, 236, ${a.toFixed(2)})`;
        const r = 3 + (s.life / s.maxLife) * 6;
        ctx.fillRect(Math.round(s.x - r / 2), Math.round(s.y - r / 2), Math.round(r), Math.round(r));
      }
      // Ambient butterflies (skip during rain!)
      if (state.weather !== 'rain') {
        for (const b of butterflies) {
          const img = assets[b.sprite];
          if (!img) continue;
          const flap = 0.7 + Math.abs(Math.sin(b.phase)) * 0.4;
          ctx.drawImage(img, Math.round(b.x), Math.round(b.y), Math.round(14 * flap), 14);
        }
      }
    }

    if (tapReticle) {
      const a = Math.max(0, tapReticle.life / 0.45);
      ctx.strokeStyle = `rgba(255, 244, 178, ${a.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(tapReticle.x * TILE_SIZE + 2, tapReticle.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }

    // Particles
    for (const p of particles) {
      const a = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = a;
      if (p.kind === 'heart') {
        drawHeartPixel(p.x, p.y, 1);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 4, 4);
      }
    }
    ctx.globalAlpha = 1;

    // Floating pixel feedback text
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    for (const ft of floatingTexts) {
      const a = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#2b160c';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;

    // Subtle seasonal atmosphere outdoors
    if (scene === 'outdoor') {
      const season = getSeason(state.day);
      if (season.tint) {
        ctx.fillStyle = season.tint;
        ctx.fillRect(camX, camY, viewW, viewH);
      }
      if (state.weather === 'rain') {
        ctx.fillStyle = 'rgba(42, 74, 118, 0.16)';
        ctx.fillRect(camX, camY, viewW, viewH);
      }
    }

    // Warm sunset atmosphere
    if (sunset) {
      ctx.fillStyle = scene === 'indoor' ? 'rgba(210, 108, 48, 0.14)' : 'rgba(235, 118, 44, 0.18)';
      ctx.fillRect(camX, camY, viewW, viewH);
    }
  }

  function drawHoeOverlay(state, activeTab, timeSec) {
    if (activeTab !== 'farm' || state.scene !== 'outdoor' || state.selectedTool !== 'hoe') return;
    const pulse = 0.14 + (Math.sin(timeSec * 5) * 0.5 + 0.5) * 0.08;
    const outdoorFurn = getFurnitureList(state, 'outdoor');

    const x0 = Math.max(FARM_BOUNDS.minX, Math.floor(camX / TILE_SIZE));
    const x1 = Math.min(FARM_BOUNDS.maxX, Math.ceil((camX + viewW) / TILE_SIZE));
    const y0 = Math.max(FARM_BOUNDS.minY, Math.floor(camY / TILE_SIZE));
    const y1 = Math.min(FARM_BOUNDS.maxY, Math.ceil((camY + viewH) / TILE_SIZE));

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const weed = getWeedAt(state, x, y);
        const canTill = isFarmableMeadowTile(x, y) && !getSoilAt(state, x, y);
        if (!weed && !canTill) continue;
        if (outdoorFurn.some((f) => f.x === x && f.y === y)) continue;
        const dx = x * TILE_SIZE;
        const dy = y * TILE_SIZE;
        ctx.fillStyle = `rgba(255, 224, 120, ${pulse.toFixed(3)})`;
        ctx.fillRect(dx + 1, dy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.strokeStyle = 'rgba(255, 232, 145, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(dx + 1.5, dy + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
      }
    }
  }

  function getMiniMapRect() {
    const cell = viewW >= WIDE_VIEW_W ? 1.35 : 1.1;
    const mw = Math.round(OUTDOOR_COLS * cell);
    const mh = Math.round(OUTDOOR_ROWS * cell);
    return {
      cell,
      mx: viewW - mw - 7,
      my: viewH - mh - 28,
      mw,
      mh,
    };
  }

  function isPointInMiniMap(clientX, clientY, scene) {
    if (scene !== 'outdoor') return false;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const vx = ((clientX - rect.left) / rect.width) * viewW;
    const vy = ((clientY - rect.top) / rect.height) * viewH;
    const { mx, my, mw, mh } = getMiniMapRect();
    return vx >= mx - 4 && vx <= mx + mw + 4 && vy >= my - 4 && vy <= my + mh + 4;
  }

  function drawMiniMap(state, player, petRuntimes, timeSec) {
    if (state.scene !== 'outdoor') return;
    const { cell, mx, my, mw, mh } = getMiniMapRect();

    ctx.save();
    ctx.globalAlpha = 0.88;
    // Frame
    ctx.fillStyle = '#3b2213';
    ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
    ctx.fillStyle = '#e8b76e';
    ctx.fillRect(mx - 1, my - 1, mw + 2, mh + 2);

    // Base biomes: Farm, Town, Cherry Park, Pine Forest, Beach & Ocean
    const splitX = Math.round(25 * cell);
    const splitY = Math.round(26 * cell);
    const sandX = Math.round(SAND_START_X * cell);
    const seaX = Math.round(WATER_START_X * cell);
    // NW Farm
    ctx.fillStyle = '#75bc48';
    ctx.fillRect(mx, my, splitX, splitY);
    // NE Town meadow
    ctx.fillStyle = '#82c456';
    ctx.fillRect(mx + splitX, my, sandX - splitX, splitY);
    // SW Cherry Park
    ctx.fillStyle = '#70b350';
    ctx.fillRect(mx, my + splitY, splitX, mh - splitY);
    // SE Pine Forest
    ctx.fillStyle = '#478548';
    ctx.fillRect(mx + splitX, my + splitY, sandX - splitX, mh - splitY);
    // Golden Beach & Turquoise Sea
    ctx.fillStyle = '#efd28f';
    ctx.fillRect(mx + sandX, my, seaX - sandX, mh);
    ctx.fillStyle = '#38bcc7';
    ctx.fillRect(mx + seaX, my, mw - seaX, mh);

    // Cobblestone Town Plaza & Avenues
    ctx.fillStyle = '#dfcca4';
    ctx.fillRect(mx + Math.round(32 * cell), my + Math.round(11 * cell), Math.round(11 * cell), Math.round(8 * cell));
    ctx.fillRect(mx + Math.round(24 * cell), my + Math.round(14 * cell), Math.round(26 * cell), Math.max(2, Math.round(2 * cell)));
    ctx.fillRect(mx + Math.round(36 * cell), my + Math.round(8 * cell), Math.max(2, Math.round(2 * cell)), Math.round(29 * cell));
    ctx.fillRect(mx + Math.round(12 * cell), my + Math.round(14 * cell), Math.max(2, Math.round(2 * cell)), Math.round(22 * cell));
    ctx.fillRect(mx + Math.round(12 * cell), my + Math.round(34 * cell), Math.round(26 * cell), Math.max(2, Math.round(2 * cell)));

    // Tilled soil patches
    ctx.fillStyle = '#8b5126';
    for (const s of Object.values(state.soil)) {
      ctx.fillRect(mx + Math.round(s.x * cell), my + Math.round(s.y * cell), Math.max(2, Math.ceil(cell)), Math.max(2, Math.ceil(cell)));
    }

    // Player cottage & all Town Buildings
    ctx.fillStyle = '#f2a83b';
    ctx.fillRect(
      mx + Math.round(COTTAGE_RECT.x * cell),
      my + Math.round(COTTAGE_RECT.y * cell),
      Math.round(COTTAGE_RECT.w * cell),
      Math.round(COTTAGE_RECT.h * cell)
    );
    ctx.fillStyle = '#d96b43';
    for (const b of TOWN_BUILDINGS) {
      ctx.fillRect(
        mx + Math.round(b.x * cell),
        my + Math.round(b.y * cell),
        Math.max(3, Math.round(b.w * cell)),
        Math.max(3, Math.round(b.h * cell))
      );
    }

    // Fishing pier
    ctx.fillStyle = '#b5743c';
    ctx.fillRect(
      mx + Math.round(PIER_TILES[0].x * cell),
      my + Math.round(PIER_TILES[0].y * cell),
      Math.round(PIER_TILES.length * cell),
      Math.max(2, Math.round(cell))
    );

    // Pet dots
    ctx.fillStyle = '#ffe56b';
    for (const pet of state.pets) {
      const rt = petRuntimes.get(pet.id);
      if (!rt) continue;
      ctx.fillRect(mx + Math.round(rt.wx * cell), my + Math.round(rt.wy * cell), 3, 3);
    }

    // Pulsing farmer marker
    const pulse = Math.sin(timeSec * 6) > 0;
    const px = mx + Math.round(player.wx * cell);
    const py = my + Math.round(player.wy * cell);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 1, py - 1, 5, 5);
    ctx.fillStyle = pulse ? '#e63946' : '#ff6b6b';
    ctx.fillRect(px, py, 3, 3);
    ctx.restore();
  }

  function render(state, player, petRuntimes, activeTab, timeSec, dt) {
    ctx.imageSmoothingEnabled = false;
    updateEffects(dt, state.scene, state.weather);

    // Smooth camera tracking
    const target = computeCameraTarget(player, state.scene);
    if (!camInitialized) {
      camX = target.x;
      camY = target.y;
      camInitialized = true;
    } else {
      const lerp = 1 - Math.exp(-8 * Math.min(dt, 0.08));
      camX += (target.x - camX) * lerp;
      camY += (target.y - camY) * lerp;
    }

    const sunset = isSunsetActive(state);

    ctx.fillStyle = '#24140b';
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(-Math.round(camX), -Math.round(camY));

    if (state.scene === 'outdoor') {
      drawOutdoorGround(state, timeSec);
    } else {
      drawIndoorRoom(state, timeSec);
    }
    drawDecorOverlay(state, activeTab, timeSec);
    drawHoeOverlay(state, activeTab, timeSec);
    drawSceneEntities(state, player, petRuntimes, timeSec, sunset);
    drawWorldEffects(state, sunset);

    ctx.restore();

    // Viewport-space rain streaks for crisp performance
    if (state.scene === 'outdoor' && state.weather === 'rain') {
      ctx.strokeStyle = 'rgba(210, 240, 255, 0.58)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const d of rainDrops) {
        ctx.moveTo(Math.round(d.x), Math.round(d.y));
        ctx.lineTo(Math.round(d.x - 2), Math.round(d.y + d.len));
      }
      ctx.stroke();
    }

    drawMiniMap(state, player, petRuntimes, timeSec);

    if (fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(22, 12, 8, ${fadeAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  return {
    render,
    setWideView,
    snapCamera,
    setFade,
    setTapReticle,
    spawnParticle,
    spawnFloatingText,
    clientToTile,
    isPointInMiniMap,
  };
}
