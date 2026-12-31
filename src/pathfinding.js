const DIRS = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

/**
 * 4-directional BFS pathfinder returning steps [{x,y}, ...] excluding start.
 * If allowAdjacentGoal is true and goal itself isn't walkable, paths to nearest walkable neighbor.
 */
export function findPath(startX, startY, goalX, goalY, cols, rows, isWalkableFn, allowAdjacentGoal = false) {
  const sx = Math.round(startX);
  const sy = Math.round(startY);
  const gx = Math.round(goalX);
  const gy = Math.round(goalY);

  if (sx === gx && sy === gy) return [];
  if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return [];

  let targetSet = null;
  if (!isWalkableFn(gx, gy)) {
    if (!allowAdjacentGoal) return [];
    targetSet = new Set();
    for (const { dx, dy } of DIRS) {
      const nx = gx + dx;
      const ny = gy + dy;
      if (nx === sx && ny === sy) return [];
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && isWalkableFn(nx, ny)) {
        targetSet.add(`${nx},${ny}`);
      }
    }
    if (targetSet.size === 0) return [];
  }

  const queue = [{ x: sx, y: sy }];
  let head = 0;
  const cameFrom = new Map();
  cameFrom.set(`${sx},${sy}`, null);

  while (head < queue.length) {
    const cur = queue[head++];
    const ck = `${cur.x},${cur.y}`;
    if ((targetSet && targetSet.has(ck)) || (!targetSet && cur.x === gx && cur.y === gy)) {
      const path = [];
      let node = cur;
      while (node && !(node.x === sx && node.y === sy)) {
        path.push({ x: node.x, y: node.y });
        node = cameFrom.get(`${node.x},${node.y}`);
      }
      path.reverse();
      return path;
    }

    for (const { dx, dy } of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const nk = `${nx},${ny}`;
      if (cameFrom.has(nk)) continue;
      if (!isWalkableFn(nx, ny)) continue;
      cameFrom.set(nk, cur);
      queue.push({ x: nx, y: ny });
    }
  }

  return [];
}
