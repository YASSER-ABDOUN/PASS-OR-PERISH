import { canStand, overlapPolygons, validPolygon } from "./department-geometry.js";
import { campusData, CAMPUS, groundExit } from "./department-campus.js";
import { floorLights } from "./department-details.js";
import { alignDoorFrames } from "./department-door-frames.js";
import { addWallOcclusion } from "./department-wall-occlusion.js";

export const floors = ["ground_floor", "first_floor", "second_floor"];
export const directions = ["down", "down_left", "left", "up_left", "up", "up_right", "right", "down_right"];
export const layers = {
  walk: "#4ee578", solid: "#ff5353", nonwalk: "#ff9c52", cover: "#53d7ff",
  doors: "#ffd74f", stairs: "#c982ff", portals: "#ef60cd", spawns: "#fff",
  interactions: "#aea4f9", lights: "#ffc280"
};
const draftKey = path => `department-geometry-v1:${path}`;
const floorBackgrounds = ["ground_floor.jpeg", "first_floor.png", "second_floor.png"];
const backgroundFor = floor => floor === CAMPUS ? campusData.background : floorBackgrounds[floor];

export const newId = () => crypto.randomUUID();
export function rectangle(x, y, w, h) {
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
}

export function upgradeMap(data, floor, source) {
  data.floor ??= floor;
  data.background ??= source?.background ?? backgroundFor(floor);
  if (data.background === floors[floor] + ".jpeg") data.background = backgroundFor(floor);
  data.nonwalk ??= [];
  if (Array.isArray(data.solid)) {
    const openings = data.solid.filter(item => /atrium opening and railing/i.test(item.label));
    data.nonwalk.push(...openings);
    data.solid = data.solid.filter(item => !openings.includes(item));
  }
  data.interactions ??= structuredClone(source?.interactions ?? []);
  data.portals ??= structuredClone(source?.portals ?? (
    floor === 0 ? [groundExit] : data.portal ? [data.portal] : []
  ));
  data.lights ??= structuredClone(source?.lights ?? (floorLights[floor] ?? []).map(light => ({
    label: light.kind === "screen" ? "Monitor" : "Lamp", points: [[light.x, light.y]],
    radius: light.radius, kind: light.kind
  })));
  if (floor === 0 && Array.isArray(data.spawns) && !data.spawns.some(item => item.id === "from-campus")) {
    data.spawns.push({id: "from-campus", label: "Entrance landing", points: [[274, 1210]]});
  }
  for (const layer of Object.keys(layers)) {
    data[layer]?.forEach((item, i) => {
      item.id ??= layer === "spawns" ? item.label : `${layer}-${i + 1}`;
    });
  }
  for (const door of data.doors ?? []) {
    door.mode ??= "passage";
    if (/classroom doorway/i.test(door.label)) door.verification ??= "Check the wooden insert in the original art.";
  }
  for (const stair of data.stairs ?? []) {
    stair.source ??= floor;
    stair.facing ??= floor === 2 ? "down_left" : "down";
    stair.cooldown ??= .65;
    stair.verification ??= "Floor pairing inferred from the matching side of the atrium.";
  }
  return data;
}

function assetName(value, extension) {
  return typeof value === "string" && new RegExp(`^[a-z0-9_-]+\\.${extension}$`, "i").test(value);
}
const inBounds = (p, w, h) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) &&
  p[0] >= 0 && p[0] <= w && p[1] >= 0 && p[1] <= h;

export function validateMap(data, width, height, floor) {
  if (!data || typeof data.name !== "string" || data.width !== width || data.height !== height ||
      data.floor !== floor || data.background !== backgroundFor(floor)) {
    throw Error(`Expected ${backgroundFor(floor)} geometry at ${width} × ${height}.`);
  }
  const ids = new Set(), usedBlockers = new Set();
  if (data.player && Object.entries(data.player).some(([key, value]) =>
      !["scale", "foot", "walk", "run", "zoom"].includes(key) || !Number.isFinite(value) || value <= 0 ||
      (key === "scale" && (value < .25 || value > 2)) ||
      (key === "foot" && (value < 1 || value > 32)) ||
      (key === "zoom" && (value < .5 || value > 3)) ||
      ((key === "walk" || key === "run") && value > 500))) throw Error("Invalid scene movement settings.");
  for (const layer of Object.keys(layers)) {
    if ((layer === "lights" || layer === "portals") && data[layer] === undefined) continue;
    if (!Array.isArray(data[layer])) throw Error(`Missing layer ${layer}.`);
    for (const item of data[layer]) {
      const circle = item?.radius !== undefined;
      if (!item || typeof item.id !== "string" || !item.id.trim() || ids.has(item.id) ||
          typeof item.label !== "string" || !item.label.trim() || !Array.isArray(item.points) ||
          !item.points.every(point => inBounds(point, width, height))) throw Error(`Invalid entry in ${layer}.`);
      ids.add(item.id);
      const point = layer === "spawns" || circle;
      if (point ? item.points.length !== 1 : item.points.length < 3 || !validPolygon(item.points)) {
        throw Error(`Invalid polygon or point: ${item.label}.`);
      }
      if (circle) {
        const [[x, y]] = item.points;
        const r = item.radius;
        if (!["solid", "nonwalk", "interactions", "lights"].includes(layer) || !Number.isFinite(r) || r <= 0 ||
            x - r < 0 || y - r < 0 || x + r > width || y + r > height) throw Error(`Invalid circle: ${item.label}.`);
      }
      if (layer === "lights" && (!circle || !["flame", "screen"].includes(item.kind))) {
        throw Error(`Invalid painted light: ${item.label}.`);
      }
      if (layer === "cover" && (!Number.isFinite(item.depth) || item.depth < 0 || item.depth > height ||
          (item.depthLine && (!Array.isArray(item.depthLine) || item.depthLine.length !== 2 ||
            !item.depthLine.every(p => inBounds(p, width, height)) || item.depthLine[0][0] === item.depthLine[1][0])))) {
        throw Error(`Invalid depth anchor: ${item.label}.`);
      }
      if (layer === "interactions" && (typeof item.detail !== "string" || !item.detail.trim())) {
        throw Error(`Add inspection text for ${item.label}.`);
      }
      if (layer === "interactions" && ((item.target !== undefined && !inBounds(item.target, width, height)) ||
          (item.targetId !== undefined && !data.solid.some(shape => shape.id === item.targetId)))) {
        throw Error(`Invalid inspection target: ${item.label}.`);
      }
      if (layer === "cover" && item.depthPath !== undefined && (!Array.isArray(item.depthPath) ||
          item.depthPath.length < 2 || !item.depthPath.every((point, i) => inBounds(point, width, height) &&
            (!i || point[0] > item.depthPath[i - 1][0])))) throw Error(`Invalid depth curve: ${item.label}.`);
      if (layer === "stairs" && (item.source !== floor || !Number.isInteger(item.destination) ||
          !floors[item.destination] || item.destination === floor || typeof item.spawn !== "string" || !item.spawn ||
          !directions.includes(item.facing) || !Number.isFinite(item.cooldown) || item.cooldown < 0 || item.cooldown > 10)) {
        throw Error(`Invalid staircase configuration: ${item.label}.`);
      }
      if (layer === "portals" && (!Number.isInteger(item.destination) || item.destination < 0 ||
          item.destination > CAMPUS || typeof item.spawn !== "string" || !item.spawn ||
          !directions.includes(item.facing) || !Number.isFinite(item.cooldown) || item.cooldown < 0 || item.cooldown > 10)) {
        throw Error(`Invalid portal configuration: ${item.label}.`);
      }
      if (layer === "doors") {
        if (!["passage", "sealed", "hinged"].includes(item.mode)) throw Error(`Invalid door mode: ${item.label}.`);
        if (item.mode === "passage") continue;
        if (!data.solid.some(shape => shape.id === item.blocker) || usedBlockers.has(item.blocker)) {
          throw Error(`Link a unique solid blocker to ${item.label}.`);
        }
        usedBlockers.add(item.blocker);
        if (item.mode !== "hinged") continue;
        const {x, y, w, h, open, closed} = item.patch ?? {};
        if (![x, y, w, h].every(Number.isInteger) || w <= 0 || h <= 0 ||
            !inBounds([x, y], width, height) || !inBounds([x + w, y + h], width, height) ||
            !assetName(open, "png") || !assetName(closed, "png") || open === closed) {
          throw Error(`Provide two native-size door art patches for ${item.label}.`);
        }
      }
    }
  }
}

export function mapWarnings(data, maps) {
  const result = [];
  for (let i = 0; i < data.stairs.length; i++) {
    const stair = data.stairs[i];
    if (data.stairs.slice(i + 1).some(other => overlapPolygons(stair.points, other.points))) {
      result.push(`Overlapping staircase trigger: ${stair.label}.`);
    }
    const target = maps[stair.destination]?.data;
    const spawn = target?.spawns.find(item => item.id === stair.spawn);
    if (!spawn || !canStand(target, ...spawn.points[0])) result.push(`Missing or blocked landing: ${stair.label}.`);
    else if (target.stairs.some(other => overlapPolygons(other.points, rectangle(spawn.points[0][0] - 4, spawn.points[0][1] - 4, 8, 8)))) {
      result.push(`Landing touches a trigger: ${stair.label}.`);
    }
  }
  for (const portal of data.portals ?? []) {
    if (!resolveSpawn(maps, portal.destination, portal.spawn)) result.push(`Missing or blocked landing: ${portal.label}.`);
  }
  for (const spawn of data.spawns) {
    if (!canStand(data, ...spawn.points[0])) result.push(`Blocked spawn: ${spawn.label}.`);
  }
  return result;
}

export function resolveSpawn(maps, destination, id) {
  const data = maps[destination]?.data;
  const spawn = data?.spawns.find(item => item.id === id);
  return spawn && canStand(data, ...spawn.points[0]) ? spawn : null;
}

const folder = new URL("./departement%20map/", import.meta.url);
const imageCache = new Map();
function image(name) {
  if (!imageCache.has(name)) {
    const asset = new Image();
    asset.src = new URL(name, folder);
    const ready = asset.decode().then(() => asset).catch(error => {
      imageCache.delete(name);
      throw error;
    });
    imageCache.set(name, ready);
  }
  return imageCache.get(name);
}

export async function loadCampus() {
  const data = upgradeMap(structuredClone(campusData), CAMPUS);
  const artwork = await image(data.background);
  alignDoorFrames(data);
  addWallOcclusion(data);
  validateMap(data, artwork.naturalWidth, artwork.naturalHeight, CAMPUS);
  return {path: "campus", artwork, data, source: data, doorArt: new Map()};
}

export async function prepareDoorArt(data) {
  const pairs = await Promise.all(data.doors.filter(door => door.mode === "hinged").map(async door => {
    const {open, closed, w, h} = door.patch;
    const images = await Promise.all([image(open), image(closed)]);
    if (images.some(asset => asset.naturalWidth !== w || asset.naturalHeight !== h)) {
      throw Error(`Door patches are the wrong size: ${door.label}.`);
    }
    return [door.id, images];
  }));
  return new Map(pairs);
}

// The newer floor exports keep the gameplay coordinates but change the east-side artwork.
const floorPassages = [
  {
    imageSize: [1670, 942],
    mapSize: [2688, 1516],
    id: "east-lobby-arch",
    label: "East lobby archway",
    doorway: true,
    walk: [[1020, 892], [1049, 884], [1061, 872], [1114, 866], [1155, 866], [1155, 921], [1110, 921],
           [1081, 925], [1020, 925]],
    cover: [{
      id: "cover-east-lobby-arch",
      label: "East lobby archway",
      points: [[1026, 871], [1027, 812], [1029, 803], [1036, 794], [1047, 788], [1061, 787], [1080, 789],
               [1095, 795], [1108, 805], [1118, 817], [1125, 835], [1130, 854], [1131, 923], [1123, 927],
               [1114, 930], [1091, 930], [1092, 852], [1089, 838], [1082, 826], [1075, 817], [1067, 810],
               [1061, 806], [1053, 805], [1047, 808], [1043, 817], [1043, 873], [1038, 881], [1034, 885],
               [1028, 883]],
      depth: 931,
      depthPath: [[1026, 885], [1045, 885], [1064, 903], [1087, 926], [1131, 931]]
    }]
  },
  {
    imageSize: [1671, 941],
    mapSize: [2688, 1512],
    id: "east-balcony-arch",
    label: "East balcony archway",
    doorway: true,
    walk: [[1007, 895], [1034, 895], [1053, 900], [1067, 886], [1085, 877], [1147, 877], [1147, 935],
           [1114, 939], [1069, 943], [1010, 932]],
    cover: [{
      id: "cover-east-balcony-arch",
      label: "East balcony archway",
      points: [[1038, 885], [1038, 832], [1040, 821], [1047, 812], [1059, 807], [1078, 801], [1088, 803],
               [1104, 812], [1115, 823], [1125, 838], [1132, 856], [1137, 878], [1141, 903], [1141, 942],
               [1100, 946], [1101, 889], [1099, 874], [1093, 857], [1086, 845], [1078, 835], [1069, 829],
               [1061, 827], [1055, 829], [1050, 835], [1049, 882], [1045, 890], [1041, 892]],
      depth: 946,
      depthPath: [[1038, 896], [1057, 895], [1076, 916], [1100, 945], [1141, 946]]
    }]
  },
  {
    imageSize: [1672, 941],
    mapSize: [2630, 1472],
    id: "east-library-passage",
    label: "East library passage",
    walk: [[1027, 903], [1058, 907], [1099, 905], [1146, 901], [1146, 925], [1120, 928], [1084, 932],
           [1054, 946], [1032, 946]],
    cover: [{
      id: "cover-east-library-corner",
      label: "East library corner pier",
      points: [[1039, 819], [1043, 808], [1051, 802], [1076, 802], [1085, 807], [1090, 816], [1090, 884],
               [1086, 895], [1079, 903], [1052, 903], [1044, 899], [1040, 888]],
      depth: 905
    }, {
      id: "cover-east-library-balustrade",
      label: "East library passage balustrade",
      points: [[1063, 982], [1073, 968], [1079, 953], [1080, 942], [1089, 936], [1097, 934], [1111, 934],
               [1120, 939], [1126, 947], [1126, 967], [1120, 979], [1111, 989], [1097, 995], [1059, 991]],
      depth: 991,
      depthPath: [[1059, 991], [1073, 978], [1085, 961], [1100, 959], [1126, 967]]
    }]
  }
];

export function prepareFloorGeometry(data, floor, artworkWidth, artworkHeight) {
  const source = upgradeMap(data, floor);
  const passage = floorPassages[floor];
  if (passage && artworkWidth === passage.imageSize[0] && artworkHeight === passage.imageSize[1]) {
    const {id, label, walk, cover, doorway} = passage;
    const shapes = {
      walk: [{id: `walk-${id}`, label, points: walk}],
      cover,
      doors: doorway ? [{id: `door-${id}`, label, points: walk, mode: "passage"}] : []
    };
    for (const [layer, entries] of Object.entries(shapes)) {
      const missing = entries.filter(item => !source[layer].some(shape => shape.id === item.id));
      source[layer].push(...structuredClone(missing));
    }
    alignDoorFrames(source);
    addWallOcclusion(source);
    validateMap(source, ...passage.mapSize, floor);
  } else {
    validateMap(source, artworkWidth, artworkHeight, floor);
  }
  return source;
}

export async function loadMap(path, floor) {
  const response = await fetch(new URL(path + ".json", folder));
  if (!response.ok) throw Error(`Could not load ${path}.json (HTTP ${response.status}).`);
  const data = await response.json();
  const artwork = await image(backgroundFor(floor));
  const source = prepareFloorGeometry(data, floor, artwork.naturalWidth, artwork.naturalHeight);
  return {path, artwork, data: source, source, doorArt: await prepareDoorArt(source)};
}

export function saveDraft(path, data) {
  localStorage.setItem(draftKey(path), JSON.stringify(data));
}

export function loadDraft(path) {
  const saved = localStorage.getItem(draftKey(path));
  return saved ? JSON.parse(saved) : null;
}
