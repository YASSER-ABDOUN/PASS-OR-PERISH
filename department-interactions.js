import { canInspect, doorOpen, shapeAt, contains } from "./department-geometry.js";

function looksToward(player, x, y) {
  const dx = x - player.x, dy = y - player.y;
  if (Math.hypot(dx, dy) < 12) return true;
  const direction = player.direction ?? "";
  const fx = Number(direction.includes("right")) - Number(direction.includes("left"));
  const fy = Number(direction.includes("down")) - Number(direction.includes("up"));
  return fx * dx + fy * dy >= 0;
}

export function findInteraction(data, player, readyForStairs) {
  const {x, y} = player;
  const stairs = readyForStairs && shapeAt(data.stairs, x, y);
  if (stairs) return {type: "stairs", item: stairs};
  const portal = readyForStairs && shapeAt(data.portals ?? [], x, y);
  if (portal) return {type: "portal", item: portal};
  const door = shapeAt(data.doors, x, y);
  if (door && door.mode !== "passage") return {type: "door", item: door};
  let nearest = null, distance = Infinity;
  for (const item of data.interactions) {
    if (!contains(item, x, y)) continue;
    const center = item.target ?? item.points.reduce(([sx, sy], [px, py]) =>
      [sx + px / item.points.length, sy + py / item.points.length], [0, 0]);
    const range = Math.hypot(center[0] - x, center[1] - y);
    if (range < distance && looksToward(player, ...center) &&
        canInspect(data, x, y, ...center, item.targetId)) {
      nearest = item;
      distance = range;
    }
  }
  return nearest ? {type: "inspect", item: nearest} : null;
}

export function interactionLabel(data, {type, item}) {
  if (type === "inspect") return `Inspect ${item.label.toLowerCase()}`;
  if (type === "stairs" || type === "portal") return item.label;
  if (item.locked || item.mode === "sealed") return `${item.label} · ${item.locked ? "Locked" : "Closed"}`;
  return `${doorOpen(data, item) ? "Close" : "Open"} ${item.label.toLowerCase()}`;
}
