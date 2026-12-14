import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { campusData, campusGate, groundExit } from "./department-campus.js";
import { canReach, canStand, contains, shapeAt } from "./department-geometry.js";
import { upgradeMap, validateMap } from "./department-map.js";

test("Campus paving connects the entrance and each main plaza", () => {
  validateMap(upgradeMap(structuredClone(campusData),campusData.floor),1536,1024,campusData.floor);
  const queue = [campusData.spawns[0].points[0]];
  const visited = new Set([queue[0].join()]);
  for (const [x,y] of queue) {
    for (const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]) {
      const target = [x + dx, y + dy];
      const key = target.join();
      if (!visited.has(key) && canReach(campusData, x, y, ...target)) {
        visited.add(key);
        queue.push(target);
      }
    }
  }
  for (const feature of [campusGate, ...campusData.walk.filter(zone =>
    ["West plaza", "Palm courtyard", "Garden cross path", "Fountain plaza"].includes(zone.label))]) {
    assert(queue.some(([x,y]) => shapeAt([feature], x, y)), feature.label);
  }
  for (const [x,y] of [[0,771],[1162,318],[506,351],[950,502],[641,130]]) {
    assert(!canStand(campusData, x, y), `Obstacle at ${x},${y}`);
  }
});

test("Both campus transitions land on clear ground outside the reverse trigger", () => {
  const inside = JSON.parse(readFileSync(new URL("./departement%20map/ground_floor.json", import.meta.url)));
  const [x,y] = campusData.spawns.find(spawn => spawn.id === groundExit.spawn).points[0];
  assert(canStand(campusData, x, y));
  assert(!contains(campusGate, x, y));
  assert(canStand(inside, 274, 1210));
  assert(!contains(groundExit, 274, 1210));
  assert(canReach(inside, 274, 1210, 274, 1252));
  assert(contains(groundExit, 274, 1252));
});

test("Outdoor source artwork is byte-for-byte unchanged", () => {
  const artwork = readFileSync(new URL("./departement%20map/the%20main%20map.jpg", import.meta.url));
  assert.equal(createHash("sha256").update(artwork).digest("hex"),
    "32c5548fcf97fa346dec43a0ccb30e7d352775dcc004741b0d150cf021f7f3aa");
});
