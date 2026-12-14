export const FOOT = 4;
export const footRadius = map => map.player?.foot ?? FOOT;
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const EPS = 1e-7;
const CELL = 96;
const cache = new WeakMap();
const doorStates = new WeakMap();

export function resetDoors(map) { doorStates.delete(map); }

export function doorOpen(map, door) {
  return door.mode === "passage" || Boolean(door.mode === "hinged" && !door.locked && doorStates.get(map)?.has(door.id));
}

export function toggleDoor(map, door, player) {
  if (door.mode !== "hinged" || door.locked) return false;
  if (!doorStates.has(map)) doorStates.set(map, new Set());
  const states = doorStates.get(map);
  if (!states.delete(door.id)) {
    states.add(door.id);
  } else if (!canStand(map, player.x, player.y)) {
    states.add(door.id);
    return false;
  }
  return true;
}

export function inside(x, y, points) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i], [bx, by] = points[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

export function contains(item, x, y) {
  if (item.radius) {
    const [[cx, cy]] = item.points;
    return (cx - x) ** 2 + (cy - y) ** 2 <= item.radius ** 2;
  }
  return inside(x, y, item.points);
}

export const shapeAt = (items, x, y) => items.find(item => contains(item, x, y));

export function bounds(item) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const [x, y] of item.points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const radius = item.radius || 0;
  return {left: left - radius, top: top - radius, right: right + radius, bottom: bottom + radius};
}

export function edges(points) {
  return points.map(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length];
    const dx = bx - ax, dy = by - ay;
    return {ax, ay, bx, by, dx, dy, length: dx * dx + dy * dy};
  });
}

function cross(x, y, u, v) { return x * v - y * u; }

// Return positions on an edge where a second edge crosses or overlaps it.
function splitPositions(a, b) {
  const x = b.ax - a.ax, y = b.ay - a.ay;
  const denom = cross(a.dx, a.dy, b.dx, b.dy);
  if (Math.abs(denom) > EPS) {
    const t = cross(x, y, b.dx, b.dy) / denom;
    const u = cross(x, y, a.dx, a.dy) / denom;
    return t > EPS && t < 1 - EPS && u >= -EPS && u <= 1 + EPS ? [t] : [];
  }
  if (Math.abs(cross(x, y, a.dx, a.dy)) > EPS) return [];
  return [x * a.dx + y * a.dy, (b.bx - a.ax) * a.dx + (b.by - a.ay) * a.dy]
    .map(value => value / a.length).filter(t => t > EPS && t < 1 - EPS);
}

function exposedEdges(areas) {
  const all = areas.flatMap(area => edges(area.points)).filter(edge => edge.length > EPS);
  const exposed = [];
  for (const edge of all) {
    const splits = [0, ...all.flatMap(other => splitPositions(edge, other)), 1].sort((a, b) => a - b);
    const length = Math.sqrt(edge.length);
    const nx = -edge.dy / length * .001, ny = edge.dx / length * .001;
    for (let i = 1; i < splits.length; i++) {
      const lo = splits[i - 1], hi = splits[i];
      if (hi - lo < EPS) continue;
      const x = edge.ax + edge.dx * (lo + hi) / 2, y = edge.ay + edge.dy * (lo + hi) / 2;
      if (Boolean(shapeAt(areas, x + nx, y + ny)) === Boolean(shapeAt(areas, x - nx, y - ny))) continue;
      const a = [edge.ax + edge.dx * lo, edge.ay + edge.dy * lo];
      const b = [edge.ax + edge.dx * hi, edge.ay + edge.dy * hi];
      exposed.push(edges([a, b])[0]);
    }
  }
  return exposed;
}

function segmentDistance(x, y, {ax, ay, dx, dy, length}) {
  const px = x - ax, py = y - ay;
  const t = length ? clamp((px * dx + py * dy) / length, 0, 1) : 0;
  return (px - dx * t) ** 2 + (py - dy * t) ** 2;
}

function crosses(a, b) {
  const x = b.ax - a.ax, y = b.ay - a.ay;
  const d = cross(a.dx, a.dy, b.dx, b.dy);
  if (Math.abs(d) <= EPS) return false;
  const t = cross(x, y, b.dx, b.dy) / d, u = cross(x, y, a.dx, a.dy) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

function nearEdge(move, edge, radius) {
  const limit = radius ** 2 - EPS;
  return segmentDistance(move.bx, move.by, edge) < limit ||
    segmentDistance(move.ax, move.ay, edge) < limit ||
    segmentDistance(edge.ax, edge.ay, move) < limit ||
    segmentDistance(edge.bx, edge.by, move) < limit || crosses(move, edge);
}

function grid(items, box, pad = 0) {
  const cells = new Map();
  for (const item of items) {
    const {left, top, right, bottom} = box(item);
    for (let i = Math.floor((left - pad) / CELL); i <= Math.floor((right + pad) / CELL); i++) {
      for (let j = Math.floor((top - pad) / CELL); j <= Math.floor((bottom + pad) / CELL); j++) {
        const key = i + j * 65536;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(item);
      }
    }
  }
  return (x, y) => cells.get(Math.floor(x / CELL) + Math.floor(y / CELL) * 65536) || EMPTY;
}

const EMPTY = [];
const edgeBounds = e => ({left: Math.min(e.ax, e.bx), right: Math.max(e.ax, e.bx),
  top: Math.min(e.ay, e.by), bottom: Math.max(e.ay, e.by)});

export function invalidateGeometry(map) { cache.delete(map); }

function geometry(map) {
  if (cache.has(map)) return cache.get(map);
  const blockers = new Map((map.doors ?? []).filter(door => door.blocker).map(door => [door.blocker, door]));
  const objects = [...map.solid, ...(map.nonwalk ?? [])].map(item => ({
    item, door: blockers.get(item.id), edges: item.radius ? EMPTY : edges(item.points)
  }));
  const compiled = {
    areas: grid(map.walk, bounds),
    boundary: grid(exposedEdges(map.walk), edgeBounds, footRadius(map) + 2),
    objects: grid(objects, object => bounds(object.item), footRadius(map) + 2)
  };
  cache.set(map, compiled);
  return compiled;
}

function clear(map, ax, ay, bx, by) {
  const radius = footRadius(map);
  if (bx < radius || bx > map.width - radius || by < radius || by > map.height - radius) return false;
  const {areas, boundary, objects} = geometry(map);
  if (!shapeAt(areas(bx, by), bx, by)) return false;
  const dx = bx - ax, dy = by - ay;
  const move = {ax, ay, bx, by, dx, dy, length: dx * dx + dy * dy};
  for (const edge of boundary(bx, by)) if (nearEdge(move, edge, radius)) return false;
  for (const object of objects(bx, by)) {
    const {item, door} = object;
    if (door && doorOpen(map, door)) continue;
    if (item.radius) {
      const [[x, y]] = item.points;
      if (segmentDistance(x, y, move) < (item.radius + radius) ** 2 - EPS) return false;
    } else if (contains(item, bx, by) || object.edges.some(edge => nearEdge(move, edge, radius))) {
      return false;
    }
  }
  return true;
}

export const canStand = (map, x, y) => clear(map, x, y, x, y);

export function canReach(map, x, y, tx, ty) {
  const steps = Math.max(1, Math.ceil(Math.hypot(tx - x, ty - y) / 2));
  let ax = x, ay = y;
  for (let i = 1; i <= steps; i++) {
    const bx = x + (tx - x) * i / steps, by = y + (ty - y) * i / steps;
    if (!clear(map, ax, ay, bx, by)) return false;
    ax = bx;
    ay = by;
  }
  return true;
}

// Inspection uses a sight line. It may end against the named object's
// surface without requiring room for a standing character at that point.
export function canInspect(map, x, y, tx, ty, targetId) {
  const {areas, boundary, objects} = geometry(map);
  const steps = Math.max(1, Math.ceil(Math.hypot(tx - x, ty - y) / 2));
  let ax = x, ay = y;
  for (let i = 1; i <= steps; i++) {
    const bx = x + (tx - x) * i / steps, by = y + (ty - y) * i / steps;
    const dx = bx - ax, dy = by - ay;
    const ray = {ax,ay,bx,by,dx,dy,length:dx * dx + dy * dy};
    if (!shapeAt(areas(bx, by), bx, by) || boundary(bx, by).some(edge => crosses(ray, edge))) return false;
    let reached = false;
    for (const {item, door, edges} of objects(bx, by)) {
      if (door && doorOpen(map, door)) continue;
      const hit = item.radius ? segmentDistance(...item.points[0], ray) <= item.radius ** 2 :
        contains(item, bx, by) || edges.some(edge => crosses(ray, edge));
      if (!hit) continue;
      if (!targetId || item.id !== targetId) return false;
      reached = true;
    }
    if (reached) return true;
    ax = bx;
    ay = by;
  }
  return true;
}

const turns = [15, -15, 30, -30, 45, -45, 60, -60, 75, -75].map(angle => {
  const radians = angle * Math.PI / 180;
  return [Math.cos(radians), Math.sin(radians)];
});

function directContact(map, x, y, dx, dy) {
  const {boundary, objects} = geometry(map);
  const reach = Math.hypot(dx, dy);
  const radius = footRadius(map);
  function faces(cx, cy, inset = 0) {
    const nx = x - cx, ny = y - cy;
    const distance = Math.hypot(nx, ny);
    return distance > EPS && distance - inset <= radius + reach &&
      (nx * dx + ny * dy) / (distance * reach) < -.995;
  }
  function facesEdge(edge) {
    const t = edge.length ? clamp(((x - edge.ax) * edge.dx + (y - edge.ay) * edge.dy) / edge.length, 0, 1) : 0;
    return faces(edge.ax + t * edge.dx, edge.ay + t * edge.dy);
  }
  return boundary(x + dx, y + dy).some(facesEdge) ||
    objects(x + dx, y + dy).some(({item, door, edges}) =>
      !(door && doorOpen(map, door)) &&
      (item.radius ? faces(...item.points[0], item.radius) : edges.some(facesEdge)));
}

export function moveFeet(map, player, dx, dy) {
  const length = Math.hypot(dx, dy);
  player.collision = "clear";
  if (!length) return false;
  const count = Math.ceil(length / Math.min(2, footRadius(map) / 2));
  dx /= count;
  dy /= count;
  let moved = false, hit = false;
  for (let i = 0; i < count; i++) {
    const {x, y} = player;
    if (clear(map, x, y, x + dx, y + dy)) {
      player.x += dx;
      player.y += dy;
      moved = true;
      continue;
    }
    hit = true;
    if (directContact(map, x, y, dx, dy)) break;
    let slid = false;
    for (const [cos, sin] of turns) {
      const nx = x + (dx * cos - dy * sin) * cos;
      const ny = y + (dx * sin + dy * cos) * cos;
      if (!clear(map, x, y, nx, ny)) continue;
      player.x = nx;
      player.y = ny;
      slid = moved = true;
      break;
    }
    if (!slid) break;
  }
  player.collision = hit ? moved ? "sliding" : "blocked" : "clear";
  return moved;
}

export function validPolygon(points) {
  const segments = edges(points);
  if (segments.some(e => e.length <= EPS)) return false;
  if (Math.abs(segments.reduce((sum, e) => sum + cross(e.ax, e.ay, e.bx, e.by), 0)) <= EPS) return false;
  return !segments.some((a, i) => segments.some((b, j) =>
    j > i + 1 && !(i === 0 && j === segments.length - 1) &&
    (crosses(a, b) || segmentDistance(a.ax, a.ay, b) < EPS || segmentDistance(a.bx, a.by, b) < EPS ||
      segmentDistance(b.ax, b.ay, a) < EPS || segmentDistance(b.bx, b.by, a) < EPS)));
}

export function overlapPolygons(a, b) {
  const aEdges = edges(a), bEdges = edges(b);
  return a.some(([x, y]) => inside(x, y, b)) || b.some(([x, y]) => inside(x, y, a)) ||
    aEdges.some(aEdge => bEdges.some(bEdge => crosses(aEdge, bEdge)));
}
