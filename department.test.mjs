import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { bounds, canInspect, canReach, canStand, contains, doorOpen, invalidateGeometry, moveFeet, toggleDoor, validPolygon } from "./department-geometry.js";
import { floors, mapWarnings, prepareFloorGeometry, rectangle, resolveSpawn, upgradeMap, validateMap } from "./department-map.js";
import { actorBounds, createWallProjection, depthAt, maskApplies, wallProjectedY } from "./department-renderer.js";
import { createMovement } from "./department-movement.js";
import { campusData, CAMPUS } from "./department-campus.js";
import { alignDoorFrames } from "./department-door-frames.js";
import { addWallOcclusion } from "./department-wall-occlusion.js";

const artworkSizes = [[1670,942], [1671,941], [1672,941]];
const assets = floors.map((path, floor) => {
  const base = new URL(`./departement%20map/${path}`, import.meta.url);
  const source = JSON.parse(readFileSync(new URL(base.href + ".json"), "utf8"));
  const data = prepareFloorGeometry(source, floor, ...artworkSizes[floor]);
  return {data, floor, base};
});

function reachable(data, ids = ["entry", "east-wing"]) {
  const visited = [];
  for (const spawn of data.spawns.filter(item => ids.includes(item.id))) {
    const queue = [spawn.points[0]], seen = new Set([spawn.points[0].join()]);
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i];
      for (const [dx, dy] of [[4,0], [-4,0], [0,4], [0,-4]]) {
        const destination = [x + dx, y + dy], key = destination.join();
        if (!seen.has(key) && canReach(data, x, y, ...destination)) {
          seen.add(key);
          queue.push(destination);
        }
      }
    }
    visited.push(...queue);
  }
  return visited;
}

test("The side passages connect each floor entrance to the east wing", () => {
  for (const {data} of assets) {
    const [[ex,ey]] = data.spawns.find(item => item.id === "east-wing").points;
    assert(reachable(data, ["entry"]).some(([x,y]) => Math.hypot(ex-x, ey-y) < 12), data.name);
  }
});

test("The new ground-floor arch is walk-through and masks the frame around the opening", () => {
  const {data} = assets[0];
  const west = [1016,900], east = [1165,900];
  const door = data.doors.find(item => item.id === "door-east-lobby-arch");
  assert(doorOpen(data, door));
  assert(canReach(data, ...west, ...east));
  assert(canReach(data, ...east, ...west));
  assert(!canStand(data, 1104, 851));
  assert(!canStand(data, 1104, 943));

  const arch = data.cover.find(item => item.id === "cover-east-lobby-arch");
  assert(contains(arch, 1107, 880));
  assert(!contains(arch, 1066, 861));
  const sprite = {left:1051, top:799, right:1109, bottom:901};
  assert(maskApplies({item:arch, ...bounds(arch)}, {x:1080,y:900}, sprite));
  assert(!maskApplies({item:arch, ...bounds(arch)}, {x:1080,y:937}, sprite));
});

test("The first-floor arch matches the opening on the new balcony artwork", () => {
  const {data} = assets[1];
  const door = data.doors.find(item => item.id === "door-east-balcony-arch");
  assert(doorOpen(data, door));
  assert(canReach(data, 1017, 918, 1167, 918));
  assert(canReach(data, 1167, 918, 1017, 918));
  assert(!canStand(data, 1101, 863));
  assert(!canStand(data, 1100, 950));

  const arch = data.cover.find(item => item.id === "cover-east-balcony-arch");
  assert(contains(arch, 1110, 898));
  assert(!contains(arch, 1076, 886));
  const sprite = {left:1065, top:817, right:1120, bottom:921};
  assert(maskApplies({item:arch, ...bounds(arch)}, {x:1097,y:918}, sprite));
  assert(!maskApplies({item:arch, ...bounds(arch)}, {x:1097,y:949}, sprite));
});

test("The second-floor path follows the open tiles between the library walls", () => {
  const {data} = assets[2];
  assert(canReach(data, 1017, 918, 1167, 918));
  assert(canReach(data, 1167, 918, 1017, 918));
  assert(!canStand(data, 1101, 863));
  assert(!canStand(data, 1100, 950));
  assert(!data.doors.some(door => contains(door, 1099, 918)));

  const pier = data.cover.find(item => item.id === "cover-east-library-corner");
  const sprite = {left:1046, top:818, right:1103, bottom:921};
  assert(!maskApplies({item:pier, ...bounds(pier)}, {x:1080,y:918}, sprite));
});

test("Every doorway has frame occlusion behind its threshold in either direction", () => {
  const campus = upgradeMap(structuredClone(campusData), CAMPUS);
  alignDoorFrames(campus);
  validateMap(campus, 1536, 1024, CAMPUS);
  assert(campus.cover.some(mask => mask.id === "cover-door-campus-gate"));

  for (const {data} of assets) {
    for (const passage of [...data.doors, ...data.stairs]) {
      const maskId = passage.id.startsWith("door-east-")
        ? "cover-" + passage.id.slice("door-".length)
        : "cover-door-" + passage.id;
      const frame = data.cover.find(mask => mask.id === maskId);
      assert(frame, data.name + ": " + passage.label);
      const region = bounds(frame);
      const x = (region.left + region.right) / 2;
      const depth = depthAt(frame, x);
      const sprite = {left: x - 32, right: x + 32, top: region.top - 5, bottom: depth + 6};
      assert(maskApplies({item: frame, ...region}, {x, y: depth - 1}, sprite));
      assert(!maskApplies({item: frame, ...region}, {x, y: depth + 1}, sprite));
    }
  }
});

test("Wall masks use depth on all maps and leave adjacent openings clear", () => {
  const campus = upgradeMap(structuredClone(campusData), CAMPUS);
  const walkBefore = structuredClone(campus.walk);
  addWallOcclusion(campus);
  validateMap(campus, 1536, 1024, CAMPUS);
  assert.deepEqual(campus.walk, walkBefore);

  const cases = [
    [assets[0].data, "lab-south-divider-west", [1889, 1025], [1930, 1027]],
    [assets[1].data, "south-room-divider", [1904, 1090], [1862, 1090]],
    [assets[2].data, "library-hall-divider", [1868, 1004], [1827, 1004]],
    [campus, "department-east-front", [1095, 510], [952, 541]]
  ];
  for (const [data, id, wallPixel, adjacentPixel] of cases) {
    const item = data.cover.find(mask => mask.id === "cover-wall-" + id);
    assert(contains(item, ...wallPixel), data.name);
    assert(!contains(item, ...adjacentPixel), data.name);
    const region = bounds(item);
    const [x, y] = wallPixel;
    const depth = depthAt(item, x);
    const sprite = {left: x - 24, top: y - 36, right: x + 24, bottom: depth + 1};
    assert(maskApplies({item, ...region}, {x, y: depth - 1}, sprite));
    assert(!maskApplies({item, ...region}, {x, y: depth + 1}, sprite));
  }
});

test("The lobby foreground pillars cover the feet and leave the head above the wall", () => {
  const {data} = assets[0];
  for (const [side, x] of [["west", 542], ["east", 833]]) {
    const pillar = data.cover.find(item => item.id === "cover-wall-lobby-front-pillar-" + side);
    const mask = {item: pillar, ...bounds(pillar)};
    const sprite = {left: x - 28, top: 1098, right: x + 28, bottom: 1180};
    assert(canStand(data, x, 1178));
    assert(maskApplies(mask, {x, y: 1178}, sprite));
    assert(contains(pillar, x, 1177));
    assert(!contains(pillar, x, 1110));
    assert(!maskApplies(mask, {x, y: 1216}, sprite));
  }
});

test("Front crowns and wall faces clip only the overlapping part of the sprite", () => {
  const cases = [
    [assets[0].data, "wing-front-west-pillar", [1444, 1180]],
    [assets[1].data, "balcony-front-east-pillar", [831, 1178]],
    [assets[2].data, "balcony-front-east-pillar", [816, 1144]]
  ];
  for (const [data, id, [x, y]] of cases) {
    const item = data.cover.find(mask => mask.id === "cover-wall-" + id);
    const region = bounds(item);
    const head = [x, region.top - 15];
    assert(contains(item, x, y));
    assert(!contains(item, ...head));
    assert(maskApplies({item, ...region}, {x, y},
      {left: x - 27, top: head[1], right: x + 27, bottom: y + 2}));
    assert(!maskApplies({item, ...region}, {x, y: depthAt(item, x) + 1},
      {left: x - 27, top: head[1], right: x + 27, bottom: depthAt(item, x) + 3}));
    assert(data.cover.some(mask => mask.id === "cover-wall-wing-front-stone"));
  }

  const campus = upgradeMap(structuredClone(campusData), CAMPUS);
  addWallOcclusion(campus);
  const retaining = campus.cover.find(mask => mask.id === "cover-wall-west-courtyard-retaining-wall");
  assert(contains(retaining, 485, 509));
  assert(!contains(retaining, 485, 522));
  assert(campus.cover.some(mask => mask.id === "cover-wall-south-pool-annex"));
});

test("Partial wall contact aligns the sprite with the stone while keeping the walk boundary", () => {
  const contacts = [
    [0, 691, 1193, 1207],
    [0, 1428, 929, 941],
    [1, 700, 1195, 1208],
    [2, 680, 1153, 1165]
  ];
  for (const [floor, x, y, minimum] of contacts) {
    const {data} = assets[floor];
    assert(canStand(data, x, y), data.name);
    const renderY = wallProjectedY(data, {x, y});
    assert(renderY >= minimum, `${data.name} at ${x},${y}: ${renderY}`);
    assert(!canReach(data, x, y, x, renderY), data.name);
  }

  const {data} = assets[0];
  for (const [x, y] of [[691, 1150], [833, 1178], [283, 1092], [1660, 919]]) {
    assert.equal(wallProjectedY(data, {x, y}), y, `Position ${x},${y}`);
  }
  const aboveEntrance = data.cover.find(item => item.id === "cover-wall-entrance-west-parapet");
  const silhouette = {item: aboveEntrance, ...bounds(aboveEntrance)};
  assert(maskApplies(silhouette, {x: 283, y: 1092},
    {left: 255, right: 311, top: 1016, bottom: 1093}));
  assert(!contains(aboveEntrance, 283, 1120));
});

test("Wall projection stays tied to contact and transitions without a jump", () => {
  const {data} = assets[0];
  assert.equal(wallProjectedY(data, {x:691, y:1175}), 1175);

  const projection = createWallProjection();
  const actor = {x:791, y:1183};
  const dt = 1000 / 60;
  const originalY = actor.y;
  assert.equal(projection(data, actor, originalY + 28, 0), originalY + 28);

  actor.x += 2;
  const first = projection(data, actor, originalY, dt);
  assert(first < originalY + 28 && first >= originalY + 25.5);
  let previous = first;
  for (let frame = 2; frame <= 30; frame++) {
    const current = projection(data, actor, originalY, frame * dt);
    assert(current <= previous && previous - current <= 2.500001);
    previous = current;
  }
  assert.equal(previous, originalY);

  actor.x += 100;
  assert.equal(projection(data, actor, originalY + 12, 31 * dt), originalY + 12);
  assert.equal(projection(assets[1].data, actor, originalY, 32 * dt), originalY);
});

test("Approaching walls and passing their corners bounds visual changes without moving the hitbox", () => {
  const dt = 1000 / 60;
  for (const [floor, x, y, key] of [
    [0, 691, 1150, "arrowdown"], [0, 800, 1168, "arrowright"],
    [1, 1060, 918, "arrowright"], [2, 1025, 918, "arrowright"]
  ]) {
    const {data} = assets[floor];
    const player = {x, y, scale:1, direction:"down", stride:0, elapsed:0, animation:"idle"};
    const movement = createMovement();
    const projection = createWallProjection();
    const keys = new Set([key]);
    let offset = projection(data, player, wallProjectedY(data, player), 0) - player.y;
    for (let frame = 1; frame <= 60; frame++) {
      movement.update(data, player, keys, dt / 1000, false);
      const ground = [player.x, player.y];
      const target = wallProjectedY(data, player);
      const next = projection(data, player, target, frame * dt) - player.y;
      assert(Math.abs(next - offset) <= 2.500001, data.name);
      assert.deepEqual([player.x, player.y], ground);
      assert(canStand(data, ...ground), data.name);
      offset = next;
    }
  }
});

const originalHashes = ["71cd0a5daeeee8f8793aea0e9312de9a20e3648f7a9f0e794e5829ec8ea23406",
  "3eda313d304831fa3f988bbb038f579aaaea4e93a9939541edf251a43e2ef964",
  "bc196ba2aa3476b014039a0539d35ba96f4369ceb865dd1ea7fdd790e08d6c23"];

for (const {data, floor, base} of assets) {
  test(`${data.name}: unchanged artwork, valid map and safe landings`, () => {
    const hash = createHash("sha256").update(readFileSync(new URL(data.background, base))).digest("hex");
    assert.equal(hash, originalHashes[floor]);
    const [width, height] = [[2688,1516], [2688,1512], [2630,1472]][floor];
    validateMap(data, width, height, floor);
    assert.deepEqual(mapWarnings(data, [...assets, {data: campusData}]), []);
    for (const {points: [[x,y]]} of data.spawns) assert(canStand(data, x, y));
  });

  test(`${data.name}: walk areas, thresholds, stairs and inspection points reachable`, () => {
    const cells = reachable(data);
    for (const item of [...data.walk, ...data.doors, ...data.stairs, ...data.interactions]) {
      assert(cells.some(([x,y]) => contains(item, x, y)), `${item.id}: ${item.label}`);
    }
    const corridors = data.doors.filter(door => door.mode === "passage" && door.label !== "Main entrance");
    for (const door of corridors) {
      const {left, top, right, bottom} = bounds(door);
      const horizontal = /classroom doorway|librarian office|east (lobby|balcony) archway/i.test(door.label);
      const starts = cells.filter(([x,y]) => contains(door,x,y) && (horizontal ? x <= (left + right)/2 - 4 : y <= (top + bottom)/2 - 4));
      const exits = cells.filter(([x,y]) => contains(door,x,y) && (horizontal ? x >= (left + right)/2 + 4 : y >= (top + bottom)/2 + 4));
      assert(starts.some(([x,y]) => exits.some(([ex,ey]) => Math.hypot(x-ex,y-ey) < 45 && canReach(data,x,y,ex,ey))),
        `Could not cross ${door.label} (${door.id})`);
    }
  });
}

test("Foot circle slides down the classroom wall and clears a narrow gap", () => {
  const map = assets[0].data;
  assert(!canStand(map,419,251), "chair");
  assert(!canStand(map,1497,713), "computer station");
  assert(!canStand(map,2490,1065), "bookshelf");
  assert(!canStand(map,280,927), "lobby tree");
  const foot = {x:646,y:600};
  moveFeet(map,foot,-20,-20);
  assert(foot.y < 590 && foot.x >= 641);
  assert.equal(foot.collision,"sliding");
  assert(canReach(map,578,305,652,305), "classroom threshold");
});

test("Large movement cannot tunnel through either atrium railing or the curved outer edge", () => {
  for (const [{data}, x, y] of [[assets[1],1000,979],[assets[2],991,947]]) {
    assert(canStand(data,x,y));
    const foot = {x,y};
    moveFeet(data,foot,-420,0);
    assert(foot.x > x - 70 && canStand(data,foot.x,foot.y));
    assert(!canStand(data,688,1010));
  }
  const foot = {x:439,y:1040};
  moveFeet(assets[0].data,foot,-460,0);
  assert(foot.x > 240 && canStand(assets[0].data,foot.x,foot.y));
});

test("Swept hitbox blocks diagonal gaps and supports polygon and circular obstacles", () => {
  const area = {points:rectangle(0,0,120,120)};
  const map = {width:120,height:120,walk:[area],nonwalk:[{points:[[90,10],[100,10],[100,40],[110,40],[110,50],[90,50]]}],
    solid:[{points:[[50,50]],radius:6}, {points:rectangle(72,72,1,31)}]};
  assert(!canReach(map,20,20,70,70));
  assert(!canReach(map,74,67,67,74));
  assert(canReach(map,62,92,62,15));
  assert(!canStand(map,96,47));
  assert(validPolygon(map.nonwalk[0].points));
  assert(!validPolygon([[0,0],[10,10],[0,10],[10,0]]));
});

test("Passage, sealed and hinged door roles synchronize with physical colliders", () => {
  const door = {id:"door",mode:"hinged",blocker:"panel",points:rectangle(36,20,27,35)};
  const map = {width:100,height:80,walk:[{points:rectangle(0,0,100,80)}],
    solid:[{id:"panel",points:rectangle(48,16,4,52)}],doors:[door]};
  const player = {x:42,y:36};
  assert(!canReach(map,42,36,60,36));
  door.locked = true;
  assert(!toggleDoor(map,door,player));
  door.locked = false;
  assert(toggleDoor(map,door,player));
  assert(doorOpen(map,door));
  assert(canReach(map,42,36,60,36));
  assert(!toggleDoor(map,door,{x:50,y:36}));
  assert(toggleDoor(map,door,player));
  door.mode = "sealed";
  assert(!toggleDoor(map,door,player));
  assert(!canReach(map,42,36,60,36));
});

test("Occlusion uses native mask intersection and both ends of an angled depth anchor", () => {
  const mask = {item:{depthLine:[[12,20],[24,30]]},left:12,right:24,top:10,bottom:26};
  const sprite = {left:8,right:20,top:4,bottom:28};
  assert.equal(depthAt(mask.item,18),25);
  assert(maskApplies(mask,{x:18,y:23},sprite));
  assert(!maskApplies(mask,{x:18,y:26},sprite));
  assert(!maskApplies(mask,{x:30,y:24},{...sprite,left:25,right:30}));
});

test("Version-one drafts migrate stairs, stable IDs and atrium exclusions", () => {
  const old = {width:100,height:80,walk:[],solid:[{label:"Atrium opening and railing",points:rectangle(15,15,40,40)}],
    cover:[],doors:[],stairs:[{label:"Stair",destination:0,spawn:"entry",points:rectangle(20,20,30,30)}],
    spawns:[{label:"entry",points:[[12,14]]}]};
  const map = upgradeMap(old,1);
  assert.equal(map.solid.length,0);
  assert.equal(map.nonwalk.length,1);
  assert.equal(map.stairs[0].source,1);
  assert.equal(map.spawns[0].id,"entry");
});

test("20, 30, 60 and 120 FPS produce equivalent normalized movement", () => {
  const data = {width:1000,height:1000,walk:[{points:rectangle(0,0,1000,1000)}],solid:[]};
  function simulate(fps, keys) {
    const player = {x:300,y:300,elapsed:0,stride:0,animation:"idle",direction:"down"};
    const movement = createMovement();
    for (let i=0; i<fps*2; i++) movement.update(data,player,keys,1/fps,false);
    return Math.hypot(player.x-300,player.y-300);
  }
  const reference = simulate(60,new Set(["d"]));
  for (const fps of [20,30,60,120]) {
    assert(Math.abs(simulate(fps,new Set(["d","w"])) - reference) < .01);
  }
});

test("Head-on wall contact stops without sideways drift and edits refresh the collision grid", () => {
  const map = {width:100,height:100,walk:[{points:rectangle(0,0,100,100)}],
    solid:[{id:"wall",points:rectangle(48,10,5,80)}]};
  const player = {x:25,y:45};
  moveFeet(map,player,100,0);
  assert(player.x >= 42 && player.x <= 44);
  assert.equal(player.y,45);
  assert.equal(moveFeet(map,player,15,0),false);
  map.solid.length = 0;
  invalidateGeometry(map);
  assert(moveFeet(map,player,15,0));
});

test("Sight can end at a solid inspection target but cannot cross a different wall", () => {
  const table = {id:"table",points:rectangle(40,30,18,27)};
  const map = {width:100,height:100,walk:[{points:rectangle(0,0,100,100)}],solid:[table]};
  assert(canInspect(map,25,42,47,42,"table"));
  assert(!canReach(map,25,42,47,42));
  map.solid.push({id:"wall",points:rectangle(30,31,4,22)});
  invalidateGeometry(map);
  assert(!canInspect(map,25,42,47,42,"table"));
});

test("Scene travel refuses missing and obstructed spawns", () => {
  assert(resolveSpawn(assets,0,"entry"));
  assert.equal(resolveSpawn(assets,0,"missing"),null);
  assert.equal(resolveSpawn(assets,77,"entry"),null);
  const blocked = structuredClone(assets[0].data);
  blocked.spawns.push({id:"failed",points:[[5,5]]});
  assert.equal(resolveSpawn([{data:blocked}],0,"failed"),null);
});

test("All declared idle, walk and run sprite frames exist at a common native size", () => {
  const folder = new URL("./Manar/directional/", import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL("map-gait.json",folder)));
  assert.equal(manifest.directions.length,8);
  for (const animation of ["idle","walk","run"]) {
    for (const direction of manifest.directions) {
      const {frames} = manifest.animations[animation][direction];
      assert(frames.length >= (animation==="idle"?1:2));
      assert.equal(new Set(frames).size,frames.length);
      for (const frame of frames) {
        const png = readFileSync(new URL(frame, folder));
        assert.equal(png.readUInt32BE(16),manifest.frameWidth);
        assert.equal(png.readUInt32BE(20),manifest.frameHeight);
      }
    }
  }
  const manar = {...manifest, anchor: {x: 48, y: 112}};
  const small = actorBounds(manar,{x:200,y:300,scale:.5});
  const large = actorBounds(manar,{x:200,y:300,scale:2});
  assert.equal(large.width,4*small.width);
  assert.equal(large.height,4*small.height);
  assert(small.left < 200 && small.bottom > 300 && large.left < 200 && large.bottom > 300);
  assert.equal(depthAt({depthPath:[[0,90],[25,40],[50,80]]},12.5),65);
});


import {placements,nearbyBoss} from "./department-bosses.js";
test("Each floor boss is accessible from entry and defeated bosses cannot be challenged",()=>{
  assert.deepEqual(placements.map(b=>b.name),["LINUS","AL-KHAWARIZMI","AKASHA"]);
  for(const {floor,data} of assets){
    const boss={...placements[floor]};
    assert(canStand(data,boss.x,boss.y));
    const point=reachable(data,["entry"]).find(([x,y])=>nearbyBoss({data,boss},{x,y}));
    assert(point,boss.name);
    const [x,y]=point;
    boss.dead=true;
    assert.equal(nearbyBoss({data,boss},{x,y}),null);
  }
});
