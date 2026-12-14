import { loadManarSprites } from "../Manarsprit/manar_js_sprite_pack/manar-sprites.js";
import { CAMPUS } from "../department-campus.js";
import { drawLights, lightsFor } from "../department-details.js";
import { bounds, canStand, clamp, doorOpen, footRadius, shapeAt, toggleDoor } from "../department-geometry.js";
import { findInteraction, interactionLabel } from "../department-interactions.js";
import { floors, loadCampus, loadMap, resolveSpawn } from "../department-map.js";
import { createMovement, moveKeys, playerScale } from "../department-movement.js";
import { actorBounds, createActorRenderer, drawMap } from "../department-renderer.js";
import { createEditor, drawOverlay } from "./department-editor.js";

const $ = id => document.getElementById(id);
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d", {alpha: false});
const keys = new Set();
const movement = createMovement();
const player = {x:0, y:0, stride:0, elapsed:0, animation:"idle", direction:"down"};
const actors = [player];
let scene = CAMPUS, playingScene = CAMPUS, debug = true, last, editor, nextTelemetry = 0;
let cooldown = 0, latch = false, note = "";

async function main() {
  const [pack, indoor, campus] = await Promise.all([
    loadManarSprites(undefined, ["idle", "walk", "run"]), Promise.all(floors.map(loadMap)), loadCampus()
  ]);
  const maps = [...indoor, campus];
  const drawActors = createActorRenderer(pack);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const zones = data => [...data.stairs, ...(data.portals ?? [])];
  function place(floor, id, facing = "down", delay = 0) {
    const spawn = resolveSpawn(maps, floor, id);
    if (!spawn) return false;
    playingScene = floor;
    [player.x, player.y] = spawn.points[0];
    Object.assign(player, {direction:facing, scale:playerScale(maps[floor].data), stride:0, elapsed:0, animation:"idle"});
    latch = Boolean(shapeAt(zones(maps[floor].data), player.x, player.y));
    cooldown = delay;
    note = "";
    keys.clear();
    movement.reset();
    return true;
  }
  editor = createEditor(canvas, maps, index => { scene = index; }, (enabled, id) => {
    keys.clear();
    if (!enabled) return true;
    const data = maps[scene].data;
    const spawn = id ?? data.spawns.find(item => canStand(data, ...item.points[0]))?.id;
    return place(scene, spawn, "up");
  });
  editor.begin(CAMPUS);

  const targetAt = data => findInteraction(data, player, !latch && cooldown <= 0);
  window.addEventListener("keydown", event => {
    if (event.target.matches("input, select, textarea")) return;
    const key = event.key.toLowerCase();
    if (key === "f3") { event.preventDefault(); if (!event.repeat) debug = !debug; return; }
    if (!editor.testing) { editor.key(event); return; }
    if (key === "escape") { editor.stopTest(); return; }
    if (moveKeys.has(key)) { event.preventDefault(); keys.add(key); }
    if (key !== "e" || event.repeat) return;
    const {data} = maps[playingScene];
    const action = targetAt(data);
    if (!action) return;
    const {type, item} = action;
    if (type === "stairs" || type === "portal") {
      if (!place(item.destination, item.spawn, item.facing, item.cooldown)) note = "Invalid transition landing";
    } else if (type === "inspect") note = item.detail;
    else if (toggleDoor(data, item, player)) note = doorOpen(data, item) ? "Door opened" : "Door closed";
    else note = "Door is blocked or locked";
  });
  window.addEventListener("keyup", event => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  document.addEventListener("visibilitychange", () => keys.clear());

  function frame(time) {
    const elapsed = (time - (last ?? time)) / 1000;
    const delta = Math.min(.05, elapsed);
    last = time;
    const active = maps[editor.testing ? playingScene : scene];
    const {data} = active;
    const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    let view = editor.view(width, height);
    if (editor.testing) {
      movement.update(data, player, keys, delta, reducedMotion.matches);
      if (movement.moved) note = "";
      cooldown = Math.max(0, cooldown - delta);
      if (latch && !shapeAt(zones(data), player.x, player.y)) latch = false;
      const scale = data.player?.zoom ?? 1;
      const maxX = data.width - width / scale, maxY = data.height - height / scale;
      view = {scale, x:maxX <= 0 ? maxX / 2 : clamp(player.x - width / scale / 2, 0, maxX),
        y:maxY <= 0 ? maxY / 2 : clamp(player.y - height / scale / 2, 0, maxY)};
    }
    editor.screen = view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#080e29";
    ctx.fillRect(0, 0, width, height);
    ctx.setTransform(view.scale, 0, 0, view.scale, -view.x * view.scale, -view.y * view.scale);
    ctx.imageSmoothingEnabled = false;
    drawMap(ctx, active);
    const overlay = !editor.testing || debug;
    const masks = editor.testing ? drawActors(ctx, active, actors, time) : [];
    if (editor.testing) drawLights(ctx, lightsFor(data), {...view, width, height}, time / 1000, reducedMotion.matches);
    if (overlay) drawOverlay(ctx, data, editor, editor.testing ? {player, radius: footRadius(data)} : null);
    const action = editor.testing ? targetAt(data) : null;
    if (editor.testing && debug) {
      const area = actorBounds(pack.manifest, player);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1 / view.scale;
      const pad = Math.ceil(24 * player.scale);
      ctx.strokeRect(area.left + pad, area.top + pad, area.width - 2 * pad, area.height - 2 * pad);
      if (action) {
        const hit = bounds(action.item);
        ctx.strokeStyle = "#ffbf68";
        ctx.strokeRect(hit.left, hit.top, hit.right - hit.left, hit.bottom - hit.top);
      }
    }
    const status = [data.name, editor.testing ? note || (action && interactionLabel(data, action)) : editor.message].filter(Boolean).join(" · ");
    if ($("status").textContent !== status) $("status").textContent = status;
    $("telemetry").hidden = !editor.testing || !debug;
    if (editor.testing && debug && time >= nextTelemetry) {
      nextTelemetry = time + 120;
      const zone = shapeAt(zones(data), player.x, player.y);
      $("telemetry").textContent = [
        `Feet ${player.x.toFixed(1)}, ${player.y.toFixed(1)} | ${movement.speed.toFixed(1)} px/s | ${player.direction} ${player.animation}`,
        `${Math.round(1000 * elapsed)} ms | ${Math.round(1 / Math.max(elapsed, .001))} FPS | ${player.collision}`,
        `Masks ${masks.join(", ") || "none"} | Zone ${zone?.id ?? "none"} | Target ${action?.item.id ?? "none"}`
      ].join("\n");
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main().catch(error => { $("status").textContent = error.message; console.error(error); });
