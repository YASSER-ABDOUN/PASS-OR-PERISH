import {loadYasser} from "./yasser/map-sprites.js";
import { Abdesamed, frameDuration } from "./abdesamedzip/abdesamed/abdesamed.js";

// Visible height of Manar's neutral down-facing pose, measured from the PNG alpha.
const manarHeight = 103;
const characterRenderScale = 0.75;
export const actorHeight = manarHeight * characterRenderScale;
const characters = {
  manar: {
    folder: "./Manar/directional/",
    manifestFile: "map-gait.json", ground: 120, visibleHeight: manarHeight
  },
  "abdesamed-new": {
    folder: "./abdesamed_repaired_v1.3/abdesamed/new-character/",
    ground: 156, visibleHeight: 142
  },
  anaghim: {
    folder: "./Anaghim_RPG_Character_Package_Overworld_Expanded/Anaghim_RPG_Package/",
    manifestFile: "map-gait.json", ground: 124, visibleHeight: 115
  },
  guide: {
    folder: "./guide_idle/", ground: 188, visibleHeight: 164, animations: ["idle"]
  }
};
const packs = new Map();
const movement = ["idle", "walk", "run"];

// One movement cycle spans nine stride samples, based on Anaghim's original gait.
const gaitSamples = 9;
function gaitFrame(stride, count) {
  return Math.floor((stride % gaitSamples) / gaitSamples * count);
}

export function loadDepartmentCharacter(id) {
  if (!packs.has(id)) {
    packs.set(id, loadPack(id).catch(error => {
      packs.delete(id);
      throw error;
    }));
  }
  return packs.get(id);
}

async function loadPack(id) {
  if(id==="yasser") return loadYasser(actorHeight, gaitFrame);
  const character = characters[id];
  const root = new URL(character.folder, import.meta.url);
  const animations = character.animations ?? movement;
  const {manifest, frames} = await Abdesamed.load(root.href, character.manifestFile ?? "sprites.json", animations);
  const spriteScale = actorHeight / character.visibleHeight;
  const width = (manifest.frameWidth ?? manifest.frameSize.width) * spriteScale;
  const height = (manifest.frameHeight ?? manifest.frameSize.height) * spriteScale;
  const anchor = {x: width / 2, y: character.ground * spriteScale};
  const poses = Object.fromEntries(animations.map(animation => [
    animation, Object.fromEntries(manifest.directions.map(direction => {
      const images = frames.get(`${animation}/${direction}`);
      if (!images?.length) throw new Error(`Missing ${id} pose: ${animation}/${direction}`);
      return [direction, {images, flip: character.flip?.(animation, direction)}];
    }))
  ]));
  return {
    manifest: {frameWidth: width, frameHeight: height, anchor},
    draw(ctx, {x, y, animation, direction, elapsed, stride, scale}) {
      direction = direction.replace("_", "-");
      const {images, flip} = poses[animation][direction];
      const tick = animation === "idle"
        ? elapsed / frameDuration(manifest.animations.idle[direction])
        : gaitFrame(stride, images.length);
      const frame = images[Math.floor(tick) % images.length];
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(x, y);
      ctx.scale(flip ? -scale : scale, scale);
      ctx.drawImage(frame, -anchor.x, -anchor.y, width, height);
      ctx.restore();
    }
  };
}
