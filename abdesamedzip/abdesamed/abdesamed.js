export const feet = { x: 80, y: 156 };

export function frameDuration(config) {
  return config.frameDurationMs ?? config.frameDuration ?? 150;
}

// These source frames were drawn with the opposite horizontal facing.
const reversedUpRight = new Set(["idle", "walk", "attack", "skill1_ice_crown", "skill2_hollow_dream", "die"]);

export function abdesamedFlip(animation, direction) {
  return direction.endsWith("left") ||
    (direction === "up-right" && reversedUpRight.has(animation));
}

export function drawFrame(ctx, img, x, y, w, h, animation, direction, anchor, alpha = 1) {
  const flip = abdesamedFlip(animation, direction);
  if (anchor === "feet") {
    x -= feet.x * w / img.width;
    y -= feet.y * h / img.height;
  } else if (anchor === "bottom-center" || anchor === "center") {
    x -= w / 2;
    y -= anchor === "center" ? h / 2 : h;
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha *= alpha;
  ctx.translate(Math.round(x) + (flip ? w : 0), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, w, h);
  ctx.restore();
}

/**
 * Abdesamed / Frostbound - HTML Canvas 2D sprite helper
 * Loads sprites.json and its PNG frames. No framework required.
 */
export class Abdesamed {
  constructor(manifest, frames) {
    this.manifest = manifest;
    this.frames = frames; // Map: "animation/direction" -> HTMLImageElement[]
    this.animation = "idle";
    this.direction = "down";
    this.frameIndex = 0;
    this.elapsed = 0;
    this.playbackRate = 1;
    this.finished = false;
  }

  static async load(baseUrl = "./", manifestUrl = "sprites.json", animations) {
    const root = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
    const response = await fetch(root + manifestUrl);
    if (!response.ok) throw new Error(`Could not load ${root + manifestUrl}: HTTP ${response.status}`);
    const manifest = await response.json();
    const frames = new Map();
    const jobs = [];

    for (const [animation, byDirection] of Object.entries(manifest.animations || {})) {
      if (animations && !animations.includes(animation)) continue;
      for (const [direction, config] of Object.entries(byDirection)) {
        const key = `${animation}/${direction}`;
        const images = [];
        frames.set(key, images);
        for (const [frameIndex, relativePath] of (config.frames || []).entries()) {
          jobs.push(() => new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => { images[frameIndex] = img; resolve(); };
            img.onerror = () => reject(new Error(`Failed to load sprite frame: ${root + relativePath}`));
            img.src = root + relativePath;
          }));
        }
      }
    }
    try {
      const pending = jobs.values();
      await Promise.all(Array.from({ length: 6 }, async () => {
        for (const load of pending) await load();
      }));
    } catch (error) {
      throw new Error(`Abdesamed asset loading failed. ${error.message}`);
    }
    return new Abdesamed(manifest, frames);
  }

  setAnimation(name, { restart = true } = {}) {
    if (!this.manifest.animations[name]) throw new Error(`Unknown animation: ${name}`);
    if (this.animation !== name || restart) {
      this.animation = name;
      this.frameIndex = 0;
      this.elapsed = 0;
      this.finished = false;
    }
    return this;
  }

  setDirection(direction) {
    if (!this.manifest.directions.includes(direction)) {
      throw new Error(`Unknown direction "${direction}". Expected one of: ${this.manifest.directions.join(", ")}`);
    }
    this.direction = direction;
    return this;
  }

  setPlaybackRate(rate = 1) {
    if (!Number.isFinite(rate) || rate <= 0) throw new Error("playback rate must be a positive number");
    this.playbackRate = rate;
    return this;
  }

  update(deltaMs) {
    if (this.finished || !Number.isFinite(deltaMs) || deltaMs <= 0) return;
    const config = this._config();
    const frames = this._frames();
    if (!frames.length) return;
    this.elapsed += Math.max(0, deltaMs) * this.playbackRate;
    const duration = frameDuration(config);
    if (config.loop !== false) this.elapsed %= duration * frames.length;
    while (this.elapsed >= duration) {
      this.elapsed -= duration;
      if (this.frameIndex + 1 < frames.length) {
        this.frameIndex++;
      } else if (config.loop !== false) {
        this.frameIndex = 0;
      } else {
        this.finished = true;
        this.frameIndex = frames.length - 1;
        break;
      }
    }
  }

  draw(ctx, x, y, options = {}) {
    const frames = this._frames();
    const frame = Math.floor(options.frame ?? this.frameIndex);
    const index = this._config().loop === false
      ? Math.max(0, Math.min(frame, frames.length - 1))
      : ((frame % frames.length) + frames.length) % frames.length;
    const img = frames[index] || frames[0];
    if (!img) return;
    const w = options.width ?? this.manifest.frameWidth;
    const h = options.height ?? this.manifest.frameHeight;
    const anchor = options.anchor || "bottom-center";
    drawFrame(ctx, img, x, y, w, h, this.animation, this.direction, anchor, options.alpha);
  }

  _config() {
    return this.manifest.animations[this.animation][this.direction];
  }
  _frames() {
    return this.frames.get(`${this.animation}/${this.direction}`) || [];
  }
}
