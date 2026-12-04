const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Use the same walk field and foot clearance as the player. Routes are smoothed
// only across segments whose full length is passable.
export function createStaffNavigation(walk) {
  const clear = (p) => !walk.why(p[0], p[1], 0);
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const segment = (a, b) => {
    const count = Math.max(1, Math.ceil(distance(a, b) / .28));
    for (let i = 1; i <= count; i++) {
      if (!clear([a[0] + (b[0] - a[0]) * i / count, a[1] + (b[1] - a[1]) * i / count])) return false;
    }
    return true;
  };

  function nearby(point, accepts) {
    const [x, z] = point.map(Math.round), cells = [];
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) cells.push([x + dx, z + dz]);
    cells.sort((a, b) => distance(a, point) - distance(b, point));
    return cells.find(accepts);
  }

  function route(from, goal, contains) {
    const open = (p) => contains(p) && clear(p);
    const to = open(goal) ? goal : nearby(goal, open);
    if (!to || !open(from)) return null;
    if (segment(from, to)) return [to];
    const start = nearby(from, (p) => open(p) && segment(from, p));
    const finish = nearby(to, (p) => open(p) && segment(to, p));
    if (!start || !finish) return null;

    const keyOf = ([x, z]) => x + ',' + z;
    const first = { p: start, g: 0, f: distance(start, finish), prev: null };
    const frontier = [first], visited = new Map([[keyOf(start), first]]), checked = new Map();
    const goalKey = keyOf(finish);
    while (frontier.length) {
      let best = 0;
      for (let i = 1; i < frontier.length; i++) if (frontier[i].f < frontier[best].f) best = i;
      const [node] = frontier.splice(best, 1);
      if (visited.get(keyOf(node.p)) !== node) continue;
      if (keyOf(node.p) === goalKey) {
        const points = [to];
        for (let at = node; at; at = at.prev) points.push(at.p);
        points.reverse();
        const path = [];
        let previous = from;
        for (let i = 0; i < points.length;) {
          let last = i;
          while (last + 1 < points.length && segment(previous, points[last + 1])) last++;
          path.push(points[last]);
          previous = points[last];
          i = last + 1;
        }
        return path;
      }
      for (const [dx, dz] of NEIGHBOURS) {
        const p = [node.p[0] + dx, node.p[1] + dz], key = keyOf(p), g = node.g + 1;
        if ((visited.get(key)?.g ?? Infinity) <= g) continue;
        if (!checked.has(key)) checked.set(key, open(p));
        if (!checked.get(key) || !segment(node.p, p)) continue;
        const next = { p, g, f: g + distance(p, finish), prev: node };
        visited.set(key, next);
        frontier.push(next);
      }
    }
    return null;
  }
  return { route, clear, nearby, segment };
}
