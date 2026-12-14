import { bounds, canReach, clamp, doorOpen } from "./department-geometry.js";
import { drawContactShadow, lightsFor } from "./department-details.js";

const masks = new WeakMap();
export function invalidateMasks(data) { masks.delete(data); }

export function depthAt(shape, x) {
  if (shape.depthPath?.length) {
    const path = shape.depthPath;
    const next = path.findIndex(point => point[0] >= x);
    if (next <= 0) return path[next === 0 ? 0 : path.length - 1][1];
    const [ax, ay] = path[next - 1], [bx, by] = path[next];
    return ay + (x - ax) / (bx - ax) * (by - ay);
  }
  if (!shape.depthLine) return shape.depth;
  const [[ax, ay], [bx, by]] = shape.depthLine;
  return ay + clamp((x - ax) / (bx - ax), 0, 1) * (by - ay);
}

export function maskApplies(mask, actor, sprite) {
  return actor.y < depthAt(mask.item, actor.x) &&
    mask.left < sprite.right && mask.right > sprite.left &&
    mask.top < sprite.bottom && mask.bottom > sprite.top;
}

function canvasOf(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function removeExteriorBackdrop(artwork) {
  const width = artwork.naturalWidth;
  const height = artwork.naturalHeight;
  const canvas = canvasOf(width, height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(artwork, 0, 0);
  const image = ctx.getImageData(0, 0, width, height);
  const pixels = image.data;
  const exterior = new Uint32Array(width * height);
  let count = 0;

  // Follow the navy backdrop from the image edges to preserve enclosed blue details.
  function clearBackdropPixel(index) {
    const offset = index * 4;
    const blue = pixels[offset + 2];
    if (pixels[offset + 3] === 0 || pixels[offset] > 16 || pixels[offset + 1] > 18 ||
        blue < 24 || blue > 65) return;
    pixels[offset + 3] = 0;
    exterior[count++] = index;
  }

  const lastRow = (height - 1) * width;
  for (let x = 0; x < width; x++) {
    clearBackdropPixel(x);
    clearBackdropPixel(lastRow + x);
  }
  for (let y = 1; y < height - 1; y++) {
    clearBackdropPixel(y * width);
    clearBackdropPixel((y + 1) * width - 1);
  }
  for (let i = 0; i < count; i++) {
    const index = exterior[i];
    const x = index % width;
    if (x > 0) clearBackdropPixel(index - 1);
    if (x < width - 1) clearBackdropPixel(index + 1);
    if (index >= width) clearBackdropPixel(index - width);
    if (index < lastRow) clearBackdropPixel(index + width);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function rasterize(map, {item, left, top, right, bottom}) {
  const width = right - left, height = bottom - top;
  const canvas = canvasOf(width, height);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const points = item.points;
  const intersections = [];
  // Sample the polygon at pixel centers and use the same artwork scale as the map.
  for (let y = top; y < bottom; y++) {
    intersections.length = 0;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i], [bx, by] = points[j], row = y + .5;
      if ((ay > row) !== (by > row)) intersections.push(ax + (bx - ax) * (row - ay) / (by - ay));
    }
    intersections.sort((a, b) => a - b);
    for (let i = 1; i < intersections.length; i += 2) {
      const from = Math.ceil(intersections[i - 1] - .5), to = Math.ceil(intersections[i] - .5);
      ctx.fillRect(from - left, y - top, to - from, 1);
    }
  }
  ctx.globalCompositeOperation = "source-in";
  ctx.drawImage(map.artwork, -left, -top, map.data.width, map.data.height);
  return canvas;
}

function maskEntries(data) {
  if (!masks.has(data)) {
    masks.set(data, data.cover.map(item => {
      const {left, top, right, bottom} = bounds(item);
      return {item, left: Math.floor(left), top: Math.floor(top), right: Math.ceil(right), bottom: Math.ceil(bottom)};
    }));
  }
  return masks.get(data);
}

// A foreground wall can project farther down the screen than the walk boundary.
function wallSectionAt(points, x, y) {
  const intersections = [];
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[j], [bx, by] = points[i];
    if ((ax > x) !== (bx > x)) intersections.push(ay + (by - ay) * (x - ax) / (bx - ax));
  }
  intersections.sort((a, b) => a - b);
  for (let i = 0; i + 1 < intersections.length; i += 2) {
    if (intersections[i + 1] > y) return [intersections[i], intersections[i + 1]];
  }
  return null;
}

function forwardClearance(data, x, y, distance) {
  if (canReach(data, x, y, x, y + distance)) return distance;
  let clear = 0, blocked = distance;
  for (let i = 0; i < 5; i++) {
    const midpoint = (clear + blocked) / 2;
    if (canReach(data, x, y, x, y + midpoint)) clear = midpoint;
    else blocked = midpoint;
  }
  return clear;
}

export function wallProjectedY(data, actor, entries = maskEntries(data)) {
  const {x, y} = actor;
  const scale = actor.scale ?? 1;
  const range = 32 * scale;
  const fullOnset = 12 * scale;
  const overlap = 16 * scale;
  let nearest;
  for (const mask of entries) {
    if (!mask.item.wallFace || x < mask.left || x >= mask.right ||
        mask.bottom <= y || mask.top > y + range || y >= depthAt(mask.item, x)) continue;
    const section = wallSectionAt(mask.item.points, x, y);
    if (!section) continue;
    const [top, bottom] = section;
    if (top > y + range || (nearest && nearest.top <= top)) continue;
    nearest = {mask, top, bottom};
  }
  if (!nearest) return y;

  const {mask, top, bottom} = nearest;
  const target = Math.min(top + overlap, bottom - 1, depthAt(mask.item, x) - 1);
  const contactRange = Math.min(target - y, 16 * scale);
  if (contactRange <= 0) return y;
  const proximity = 1 - forwardClearance(data, x, y, contactRange) / contactRange;
  if (!proximity) return y;

  const approachBlend = (y + range - top) / (range - fullOnset);
  const endBlend = Math.min(x - mask.left, mask.right - x) / (8 * scale);
  const blend = clamp(Math.min(approachBlend, endBlend), 0, 1);
  const contactBlend = proximity * proximity * (3 - 2 * proximity);
  return y + Math.min(target - y, 28 * scale) * blend * contactBlend;
}

export function foregroundMask(map, item) {
  const mask = maskEntries(map.data).find(entry => entry.item === item);
  if (!mask) return null;
  mask.image ??= rasterize(map, mask);
  return {canvas: mask.image, x: mask.left, y: mask.top};
}

export function drawMap(ctx, map) {
  ctx.drawImage(map.artwork, 0, 0, map.data.width, map.data.height);
  for (const door of map.data.doors) {
    if (door.mode !== "hinged") continue;
    const art = map.doorArt.get(door.id);
    if (art) ctx.drawImage(art[doorOpen(map.data, door) ? 0 : 1], door.patch.x, door.patch.y);
  }
}

export function actorBounds(manifest, actor) {
  const scale = actor.scale ?? 1;
  const pad = Math.ceil(24 * scale);
  const left = Math.round(actor.x) - Math.round(manifest.anchor.x * scale) - pad;
  const top = Math.round(actor.y) - Math.round(manifest.anchor.y * scale) - pad;
  const width = Math.ceil(manifest.frameWidth * scale) + 2 * pad;
  const height = Math.ceil(manifest.frameHeight * scale) + 2 * pad;
  return {left, top, width, height, right: left + width, bottom: top + height};
}

// Ease the visual offset independently of the character's collision position.
export function createWallProjection() {
  const states = new WeakMap();
  return (data, actor, targetY, time) => {
    const {x, y} = actor;
    const scale = actor.scale ?? 1;
    const target = targetY - y;
    const previous = states.get(actor);
    const elapsed = previous ? (time - previous.time) / 1000 : 0;
    if (!previous || previous.data !== data || elapsed < 0 || elapsed > .25 ||
        Math.hypot(x - previous.x, y - previous.y) > 56 * scale) {
      states.set(actor, {data, x, y, time, contact: target, offset: target});
      return targetY;
    }

    const delta = Math.min(elapsed, .05);
    const response = 24 * delta;
    const falloff = Math.exp(-response);
    const contactError = previous.contact - target;
    let contact = target + contactError * falloff;
    const desired = target + (previous.offset - target + contactError * response) * falloff;
    const limit = 150 * scale * delta;
    let offset = previous.offset + clamp(desired - previous.offset, -limit, limit);
    if (Math.abs(offset - target) < .01 && Math.abs(contact - target) < .01) offset = contact = target;
    states.set(actor, {data, x, y, time, contact, offset});
    return y + offset;
  };
}

export function createActorRenderer(pack) {
  const buffers = new WeakMap();
  const projectWall = createWallProjection();
  const visible = [];
  return (ctx, map, actors, time = performance.now()) => {
    visible.length = 0;
    const entries = maskEntries(map.data);
    const transform=ctx.getTransform();
    const ordered = actors.length > 1 ? [...actors].sort((a, b) => a.y - b.y) : actors;
    for (const actor of ordered) {
      const spritePack = actor.spritePack ?? pack;
      const scale = actor.scale ?? 1;
      const targetY = wallProjectedY(map.data, actor, entries);
      const drawY = projectWall(map.data, actor, targetY, time);
      const sprite = actorBounds(spritePack.manifest, {...actor, y: drawY});
      if (!buffers.has(spritePack)) buffers.set(spritePack, new Map());
      const sizes = buffers.get(spritePack);
      // Keep high-resolution sprites detailed when the camera magnifies the map.
      // Integer tiers bound the cache while the camera eases between zoom levels.
      const density = spritePack.highResolution ? Math.min(4, Math.max(1, Math.ceil(ctx.getTransform().a))) : 1;
      const key = scale + "/" + density;
      if (!sizes.has(key)) {
        const buffer = canvasOf(sprite.width * density, sprite.height * density);
        const surface = buffer.getContext("2d");
        surface.imageSmoothingEnabled = false;
        surface.scale(density, density);
        sizes.set(key, {buffer, surface});
      }
      const {buffer, surface} = sizes.get(key);
      const x = Math.round(actor.x), y = Math.round(drawY);
      const {left, top} = sprite;
      const fx = x - left, fy = y - top;
      surface.clearRect(0, 0, sprite.width, sprite.height);
      surface.save();
      surface.translate(fx, fy);
      surface.scale(scale, scale);
      surface.translate(-x, -y);
      drawContactShadow(surface, x, y, lightsFor(map.data));
      surface.restore();
      spritePack.draw(surface, {...actor, x: fx, y: fy, scale});
      surface.globalCompositeOperation = "destination-out";
      for (const mask of entries) {
        if (!maskApplies(mask, actor, sprite)) continue;
        mask.image ??= rasterize(map, mask);
        surface.drawImage(mask.image, mask.left - left, mask.top - top);
        visible.push(mask.item.id ?? mask.item.label);
      }
      surface.globalCompositeOperation = "source-over";
      // Round once in screen space so the camera and walking actor stay in sync.
      const screenX=Math.round((left+actor.x-x)*transform.a+transform.e);
      const screenY=Math.round((top+drawY-y)*transform.d+transform.f);
      ctx.drawImage(buffer,(screenX-transform.e)/transform.a,(screenY-transform.f)/transform.d,
        sprite.width,sprite.height);
    }
    return visible;
  };
}
