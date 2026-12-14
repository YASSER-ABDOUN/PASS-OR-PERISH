import { clamp, moveFeet } from "./department-geometry.js";
import {gameCode} from "./game-controls.js";

export const moveKeys = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"]);
export function keyName(event) {
  const code = gameCode(event);
  if (code === "ShiftLeft" || code === "ShiftRight") return "shift";
  return code.replace(/^Key/, "").toLowerCase();
}
export const playerScale = map => map.player?.scale ?? 1;
const facing = ["right","down_right","down","down_left","left","up_left","up","up_right"];

export function strideIncrement(distance,scale,run=false){
  return distance / ((run ? 12.8 : 10.5) * scale);
}

export function createMovement() {
  let speed = 0, travel = 0;
  const state = {leadX: 0, leadY: 0, moved: false, step: false, speed: 0};
  return Object.assign(state, {
    reset() {
      speed = travel = state.leadX = state.leadY = 0;
      state.moved = state.step = false;
      state.speed = 0;
    },
    update(map, player, keys, delta, reducedMotion) {
      const held = (letter, arrow) => Number(keys.has(letter) || keys.has(arrow));
      const dx = held("d", "arrowright") - held("a", "arrowleft");
      const dy = held("s", "arrowdown") - held("w", "arrowup");
      const direction = [dy < 0 ? "up" : dy > 0 ? "down" : "", dx < 0 ? "left" : dx > 0 ? "right" : ""]
        .filter(Boolean).join("_");
      const run = keys.has("shift");
      const scale = playerScale(map);
      const target = run ? (map.player?.run ?? 210 * scale) : (map.player?.walk ?? 120 * scale);
      const acceleration = 1 - Math.exp(-delta * 22);
      const distanceWanted = target * delta + (speed - target) * acceleration / 22;
      const step = direction ? distanceWanted / Math.hypot(dx, dy) : 0;
      speed = direction ? speed + (target - speed) * acceleration : 0;

      const {x, y} = player;
      moveFeet(map, player, dx * step, dy * step);
      const distance = Math.hypot(player.x - x, player.y - y);
      const moved = distance > .002;
      const animation = moved ? (run ? "run" : "walk") : "idle";
      if (player.animation !== animation) player.elapsed = 0;
      if (moved) {
        const octant = Math.round(Math.atan2(player.y - y, player.x - x) / (Math.PI / 4));
        player.direction = facing[(octant + 8) % 8];
      } else player.direction = direction || player.direction;
      player.animation = animation;
      player.elapsed += delta * 1000;
      state.moved = moved;
      state.speed = delta > 0 ? distance / delta : 0;
      state.step = false;
      if (moved) {
        player.stride += strideIncrement(distance, scale, run);
        travel += distance;
        const stride = (run ? 49 : 40) * scale;
        if (travel >= stride) {
          state.step = true;
          travel %= stride;
        }
      } else {
        player.stride = travel = 0;
      }
      const lead = moved && !reducedMotion && delta > 0 ? .18 / delta : 0;
      const blend = 1 - Math.exp(-delta * 5);
      state.leadX += (clamp((player.x - x) * lead, -38, 38) - state.leadX) * blend;
      state.leadY += (clamp((player.y - y) * lead, -28, 28) - state.leadY) * blend;
    }
  });
}
