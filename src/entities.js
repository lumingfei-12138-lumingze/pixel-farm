import { FURNITURE, PLAYER_WALK_SPEED, PLAYER_JOY_SPEED } from './config.js';
import { getMapSize } from './maps.js';
import { getFurnitureList, isWalkable } from './state.js';
import { findPath } from './pathfinding.js';

export function createPlayerRuntime(state) {
  return {
    wx: state.playerTile.x,
    wy: state.playerTile.y,
    facing: 's', // 's' | 'e' | 'n' | 'w'
    path: [],
    animTime: 0,
    actionTimer: 0,
    actionType: null, // 'hoe' | 'water'
    pendingAction: null, // { type, x, y, ... }
    movingByJoystick: false,
  };
}

export function setPlayerDestination(player, state, targetX, targetY, pendingAction = null, allowAdjacent = false) {
  const { cols, rows } = getMapSize(state.scene);
  const path = findPath(
    player.wx,
    player.wy,
    targetX,
    targetY,
    cols,
    rows,
    (x, y) => isWalkable(state, state.scene, x, y),
    allowAdjacent
  );
  player.path = path;
  player.pendingAction = pendingAction;
  if (path.length === 0 && pendingAction) {
    // Already at or adjacent to target — fire immediately!
    const dist = Math.abs(Math.round(player.wx) - targetX) + Math.abs(Math.round(player.wy) - targetY);
    if (dist <= (allowAdjacent ? 1 : 0)) {
      const act = player.pendingAction;
      player.pendingAction = null;
      return act;
    }
    player.pendingAction = null;
    return null;
  }
  return null;
}

export function updatePlayerRuntime(player, state, dt, joystickVec = null) {
  const cdt = Math.max(0, Math.min(dt, 0.08));
  player.animTime += cdt;

  if (player.actionTimer > 0) {
    player.actionTimer = Math.max(0, player.actionTimer - cdt);
    if (player.actionTimer === 0) player.actionType = null;
    return null;
  }

  // Optional thumb virtual joystick overrides click-path
  if (joystickVec && (Math.abs(joystickVec.x) > 0.15 || Math.abs(joystickVec.y) > 0.15)) {
    player.path = [];
    player.pendingAction = null;
    player.movingByJoystick = true;
    const speed = PLAYER_JOY_SPEED;
    const nx = player.wx + joystickVec.x * speed * cdt;
    const ny = player.wy + joystickVec.y * speed * cdt;

    if (Math.abs(joystickVec.x) >= Math.abs(joystickVec.y)) {
      player.facing = joystickVec.x > 0 ? 'e' : 'w';
    } else {
      player.facing = joystickVec.y > 0 ? 's' : 'n';
    }

    if (isWalkable(state, state.scene, Math.round(nx), Math.round(player.wy))) {
      player.wx = nx;
    }
    if (isWalkable(state, state.scene, Math.round(player.wx), Math.round(ny))) {
      player.wy = ny;
    }
    state.playerTile.x = Math.round(player.wx);
    state.playerTile.y = Math.round(player.wy);
    return null;
  }
  player.movingByJoystick = false;

  if (player.path.length > 0) {
    const speed = PLAYER_WALK_SPEED;
    let remaining = speed * cdt;

    while (remaining > 0 && player.path.length > 0) {
      const next = player.path[0];
      if (!isWalkable(state, state.scene, next.x, next.y)) {
        player.path = [];
        player.pendingAction = null;
        return null;
      }
      const dx = next.x - player.wx;
      const dy = next.y - player.wy;
      const dist = Math.hypot(dx, dy);

      if (Math.abs(dx) >= Math.abs(dy)) {
        player.facing = dx > 0 ? 'e' : 'w';
      } else {
        player.facing = dy > 0 ? 's' : 'n';
      }

      if (dist <= remaining) {
        player.wx = next.x;
        player.wy = next.y;
        remaining -= dist;
        player.path.shift();
        state.playerTile.x = next.x;
        state.playerTile.y = next.y;
        if (player.path.length === 0 && player.pendingAction) {
          const act = player.pendingAction;
          player.pendingAction = null;
          return act;
        }
      } else {
        player.wx += (dx / dist) * remaining;
        player.wy += (dy / dist) * remaining;
        remaining = 0;
      }
    }
  }

  return null;
}

export function triggerPlayerSwing(player, targetX, targetY, type = 'hoe', duration = 0.48) {
  const dx = targetX - player.wx;
  if (Math.abs(dx) > 0.1) {
    player.facing = dx >= 0 ? 'e' : 'w';
  }
  player.actionType = type;
  player.actionTimer = duration;
  player.animTime = 0;
}

function listWalkableInScene(state, scene) {
  const { cols, rows } = getMapSize(scene);
  const out = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (isWalkable(state, scene, x, y)) out.push({ x, y });
    }
  }
  return out;
}

export function createPetRuntime(pet, index, state) {
  const scene = state.scene;
  const preferred =
    scene === 'indoor'
      ? { x: 5 + (index === 0 ? 0 : 1), y: 5 }
      : { x: 6 + (index === 0 ? 0 : 3), y: 7 };
  let spawn = preferred;
  if (!isWalkable(state, scene, spawn.x, spawn.y)) {
    const tiles = listWalkableInScene(state, scene);
    spawn = tiles[index % Math.max(1, tiles.length)] || { x: 5, y: 5 };
  }
  return {
    id: pet.id,
    scene,
    wx: spawn.x,
    wy: spawn.y,
    dir: 1,
    state: 'idle', // 'idle' | 'walk' | 'walk_to_spot' | 'sleep' | 'happy' | 'eat'
    path: [],
    stateTimer: 1.8 + index * 0.9,
    animTime: 0,
    emoteTimer: 0,
    emoteType: null,
  };
}

export function triggerPetReaction(rt, type = 'happy', duration = 1.9) {
  rt.state = type;
  rt.path = [];
  rt.stateTimer = duration;
  rt.emoteType = type === 'eat' ? 'treat' : 'heart';
  rt.emoteTimer = duration;
}

export function callPetNearPlayer(rt, player, state) {
  const { cols, rows } = getMapSize(state.scene);
  const path = findPath(
    rt.wx,
    rt.wy,
    player.wx,
    player.wy,
    cols,
    rows,
    (x, y) => isWalkable(state, state.scene, x, y),
    true
  );
  if (path.length > 0) {
    rt.path = path;
    rt.state = 'walk';
    rt.stateTimer = 4;
    rt.emoteType = 'heart';
    rt.emoteTimer = 1.2;
    return true;
  }
  return false;
}

export function updatePetRuntime(rt, pet, state, player, dt, rng = Math.random) {
  const cdt = Math.max(0, Math.min(dt, 0.08));
  rt.animTime += cdt;

  // Keep pet in same scene as farmer!
  if (rt.scene !== state.scene) {
    const next = createPetRuntime(pet, rt.id === 'pet_1' ? 0 : 1, state);
    Object.assign(rt, next);
  }

  if (rt.emoteTimer > 0) {
    rt.emoteTimer = Math.max(0, rt.emoteTimer - cdt);
    if (rt.emoteTimer === 0) rt.emoteType = null;
  }

  const rx = Math.round(rt.wx);
  const ry = Math.round(rt.wy);
  if (!isWalkable(state, state.scene, rx, ry)) {
    const walkable = listWalkableInScene(state, state.scene);
    if (walkable.length > 0) {
      walkable.sort((a, b) => Math.hypot(a.x - rt.wx, a.y - rt.wy) - Math.hypot(b.x - rt.wx, b.y - rt.wy));
      rt.wx = walkable[0].x;
      rt.wy = walkable[0].y;
      rt.path = [];
      rt.state = 'idle';
    }
  }

  if (rt.state === 'happy' || rt.state === 'eat') {
    rt.stateTimer -= cdt;
    if (rt.stateTimer <= 0) {
      rt.state = 'idle';
      rt.stateTimer = 1.8 + rng() * 1.4;
    }
    return;
  }

  if (rt.state === 'walk' || rt.state === 'walk_to_spot') {
    if (!rt.path || rt.path.length === 0) {
      rt.state = rt.state === 'walk_to_spot' ? 'sleep' : 'idle';
      rt.stateTimer = rt.state === 'sleep' ? 5.5 + rng() * 4 : 2 + rng() * 2;
      return;
    }
    const next = rt.path[0];
    if (!isWalkable(state, state.scene, next.x, next.y)) {
      rt.path = [];
      rt.state = 'idle';
      rt.stateTimer = 0.5;
      return;
    }
    const speed = 1.9;
    const dx = next.x - rt.wx;
    const dy = next.y - rt.wy;
    const dist = Math.hypot(dx, dy);
    if (Math.abs(dx) > 0.02) rt.dir = dx > 0 ? 1 : -1;

    if (dist <= speed * cdt) {
      rt.wx = next.x;
      rt.wy = next.y;
      rt.path.shift();
      if (rt.path.length === 0) {
        rt.state = rt.state === 'walk_to_spot' ? 'sleep' : 'idle';
        rt.stateTimer = rt.state === 'sleep' ? 5.5 + rng() * 4 : 2 + rng() * 2;
      }
    } else {
      rt.wx += (dx / dist) * speed * cdt;
      rt.wy += (dy / dist) * speed * cdt;
    }
    return;
  }

  rt.stateTimer -= cdt;
  if (rt.stateTimer <= 0) {
    const { cols, rows } = getMapSize(state.scene);
    // Prefer cozy pet spots (rug, cat tree, pet bed, bowl)
    const spots = getFurnitureList(state, state.scene).filter((f) => FURNITURE[f.itemId]?.isPetSpot);
    if (spots.length > 0 && rng() < 0.35) {
      const spot = spots[Math.floor(rng() * spots.length)];
      if (rx === spot.x && ry === spot.y) {
        rt.state = 'sleep';
        rt.stateTimer = 6;
        return;
      }
      const p = findPath(rx, ry, spot.x, spot.y, cols, rows, (x, y) => isWalkable(state, state.scene, x, y));
      if (p.length > 0) {
        rt.state = 'walk_to_spot';
        rt.path = p;
        return;
      }
    }

    // Occasionally stroll close to the farmer!
    if (player && rng() < 0.35) {
      const p = findPath(rx, ry, player.wx, player.wy, cols, rows, (x, y) => isWalkable(state, state.scene, x, y), true);
      if (p.length > 0 && p.length <= 10) {
        rt.state = 'walk';
        rt.path = p;
        return;
      }
    }

    const walkable = listWalkableInScene(state, state.scene);
    for (let tries = 0; tries < 5 && walkable.length > 0; tries++) {
      const t = walkable[Math.floor(rng() * walkable.length)];
      if (t.x === rx && t.y === ry) continue;
      if (Math.hypot(t.x - rx, t.y - ry) > 6) continue;
      const p = findPath(rx, ry, t.x, t.y, cols, rows, (x, y) => isWalkable(state, state.scene, x, y));
      if (p.length > 0) {
        rt.state = 'walk';
        rt.path = p;
        return;
      }
    }
    rt.state = rng() < 0.25 ? 'sleep' : 'idle';
    rt.stateTimer = 2.6 + rng() * 2.5;
  }
}
