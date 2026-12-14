import { clamp } from "./department-geometry.js";

function readArtwork(artwork) {
  const {width, height} = artwork;
  const {data} = artwork.getContext("2d").getImageData(0, 0, width, height);
  const stride = width + 1;
  const coverage = new Uint32Array(stride * (height + 1));
  const rows = Array.from({length: height}, (_, y) => {
    const spans = [];
    let inside = false, painted = 0;
    for (let x = 0; x < width; x++) {
      const opaque = data[(y * width + x) * 4 + 3] === 255;
      if (inside !== opaque) spans.push(x);
      inside = opaque;
      if (opaque) painted++;
      coverage[(y + 1) * stride + x + 1] = coverage[y * stride + x + 1] + painted;
    }
    if (inside) spans.push(width);
    return spans;
  });

  function paintedArea(x, y, w, h) {
    const left = clamp(Math.round(x), 0, width);
    const right = clamp(Math.round(x + w), 0, width);
    const top = clamp(Math.round(y), 0, height) * stride;
    const bottom = clamp(Math.round(y + h), 0, height) * stride;
    return coverage[bottom + right] - coverage[bottom + left]
      - coverage[top + right] + coverage[top + left];
  }
  return {rows, paintedArea};
}

function nearestPaintedPoint(rows, x, y) {
  let closest;
  let distance = Infinity;
  for (let row = 0; row < rows.length; row++) {
    const vertical = (row - y) ** 2;
    if (vertical >= distance) continue;
    const spans = rows[row];
    for (let i = 0; i < spans.length; i += 2) {
      const column = clamp(x, spans[i], spans[i + 1] - 1);
      const next = vertical + (column - x) ** 2;
      if (next >= distance) continue;
      closest = {x: column, y: row};
      distance = next;
    }
  }
  return closest;
}

export function createInteriorCamera(artwork, map) {
  const {rows, paintedArea} = readArtwork(artwork);
  const sourceX = artwork.width / map.width;
  const sourceY = artwork.height / map.height;
  const starts = new Int32Array(rows.length);
  const ends = new Int32Array(rows.length);
  let previous;

  // For each row, intersect the solid spans between it and the player's row.
  function extend(x, y, step) {
    let left = 0, right = artwork.width;
    let row = y;
    for (; row >= 0 && row < rows.length; row += step) {
      const spans = rows[row];
      let i = 0;
      while (i < spans.length && spans[i + 1] <= x) i += 2;
      if (i === spans.length || spans[i] > x) break;
      left = Math.max(left, spans[i]);
      right = Math.min(right, spans[i + 1]);
      starts[row] = left;
      ends[row] = right;
    }
    return row - step;
  }

  return (view, player, movement, blend) => {
    let x = Math.floor(player.x * sourceX);
    let y = Math.floor(player.y * sourceY);
    let top = extend(x, y, -1);
    let bottom = extend(x, y, 1);
    if (top > bottom) {
      ({x, y} = nearestPaintedPoint(rows, x, y));
      top = extend(x, y, -1);
      bottom = extend(x, y, 1);
    }

    const aspect = view.width * sourceX / (view.height * sourceY);
    const anchorX = clamp(player.x * sourceX, x, x + .999);
    const anchorY = clamp(player.y * sourceY, y, y + .999);
    const focusX = (player.x + movement.leadX) * sourceX;
    const focusY = (player.y + movement.leadY) * sourceY;
    const preferredX = previous ? previous.x + (focusX - previous.x) * blend : focusX;
    const preferredY = previous ? previous.y + (focusY - previous.y) * blend : focusY;

    const playerBounds = {left: anchorX, right: anchorX, top: anchorY, bottom: anchorY};

    function choose(height, inset, bounds, position, center) {
      const width = height * aspect;
      const lines = height + inset * 2;
      let first = Math.max(top, Math.ceil(bounds.bottom - height - inset));
      let last = Math.min(Math.floor(bounds.top - inset), bottom - lines + 1);
      if (center) {
        first = Math.max(first, Math.ceil(center.top - height / 2 - inset));
        last = Math.min(last, Math.floor(center.bottom - height / 2 - inset));
      }
      const idealX = preferredX - width / 2;
      const idealY = preferredY - height / 2;
      let best, distance = Infinity;

      for (let t = first; t <= last; t++) {
        const b = t + lines - 1;
        let left = Math.max(Math.max(starts[t], starts[b]) + inset, bounds.right - width);
        let right = Math.min(Math.min(ends[t], ends[b]) - width - inset, bounds.left);
        if (center) {
          left = Math.max(left, center.left - width / 2);
          right = Math.min(right, center.right - width / 2);
        }
        if (left > right) continue;
        const cropX = clamp(idealX, left, right);
        const cropY = t + inset;
        if (!position) return true;
        const next = (cropX - idealX) ** 2 + (cropY - idealY) ** 2;
        if (next >= distance) continue;
        distance = next;
        best = {x: cropX, y: cropY};
      }
      return best;
    }

    // Limit automatic zoom relative to the screen size, while honoring the selected zoom.
    const screenHeight = view.height * sourceY;
    const maxZoom = Math.max(view.scale, 2.1, view.width / 720, view.height / 440);
    const minimumHeight = Math.max(1, Math.ceil(screenHeight / maxZoom));
    const requestedHeight = Math.max(minimumHeight, Math.floor(screenHeight / view.scale));
    const limit = Math.min(bottom - top + 1, requestedHeight);
    const inset = choose(1, 1, playerBounds, false) ? 1 : 0;

    function largestHeight(bounds, center) {
      const minimum = Math.max(1, Math.ceil((bounds.right - bounds.left) / aspect),
        Math.ceil(bounds.bottom - Math.floor(bounds.top)));
      if (minimum > limit || !choose(minimum, inset, bounds, false, center)) return 0;
      let lower = minimum, upper = limit;
      while (lower < upper) {
        const middle = Math.ceil((lower + upper) / 2);
        if (choose(middle, inset, bounds, false, center)) lower = middle;
        else upper = middle - 1;
      }
      return lower;
    }

    const maximum = largestHeight(playerBounds);
    const canFillScreen = maximum >= minimumHeight;

    // Start reframing before the player reaches the narrow part of a passage.
    const aheadY = clamp(anchorY + movement.leadY * sourceY * 8, top + inset, bottom + .999 - inset);
    const aheadRow = Math.floor(aheadY);
    const aheadX = clamp(anchorX + movement.leadX * sourceX * 8,
      starts[aheadRow] + inset, ends[aheadRow] - .001 - inset);
    const ahead = {
      left: Math.min(anchorX, aheadX), right: Math.max(anchorX, aheadX),
      top: Math.min(anchorY, aheadY), bottom: Math.max(anchorY, aheadY)
    };
    // Keep the view close to the player at bends, with more room near outer walls.
    const guideX = view.width * sourceX / view.scale * .14;
    const guideY = view.height * sourceY / view.scale * .22;
    const guide = {
      left: anchorX - guideX, right: anchorX + guideX,
      top: anchorY - guideY, bottom: anchorY + guideY
    };
    const centered = Math.max(largestHeight(playerBounds, guide), Math.floor(maximum * .56));
    const target = Math.max(minimumHeight, Math.min(largestHeight(ahead) || maximum, centered));
    const zoomBlend = 1 - (1 - blend) ** .55;
    const eased = previous ? previous.height + (target - previous.height) * zoomBlend : target;
    let height = clamp(Math.round(eased), minimumHeight, canFillScreen ? maximum : requestedHeight);
    let crop, center, step;
    if (previous && blend < 1 && previous.aspect === aspect) {
      const pan = 48 * blend;
      center = {
        left: previous.x - pan * sourceX, right: previous.x + pan * sourceX,
        top: previous.y - pan * sourceY, bottom: previous.y + pan * sourceY
      };
      step = Math.max(1, Math.ceil(previous.visibleHeight * .10 * blend));
    }
    if (canFillScreen && center) {
      const first = Math.max(minimumHeight, previous.visibleHeight - step);
      const last = Math.min(maximum, previous.visibleHeight + step);
      const wanted = height;
      let error = Infinity;

      // Try a small zoom adjustment if it makes room for the camera to pan.
      for (let size = first; size <= last; size++) {
        const candidate = choose(size, inset, playerBounds, true, center);
        if (!candidate) continue;
        const dx = candidate.x + size * aspect / 2 - preferredX;
        const dy = candidate.y + size / 2 - preferredY;
        const score = Math.hypot(dx, dy) + Math.abs(size - wanted) * .22;
        if (score >= error) continue;
        error = score;
        crop = candidate;
        height = size;
      }
    }
    if (!crop && canFillScreen && (!center || !previous.needsBackdrop)) {
      crop = choose(height, inset, playerBounds, true, guide) ?? choose(height, inset, playerBounds, true);
    }

    const needsBackdrop = !crop;
    if (needsBackdrop) {
      // If an edge cannot fill the screen at the zoom limit, keep the player in view
      // and favor the crop that preserves the most artwork.
      if (center) {
        const minStep = Math.max(minimumHeight, previous.visibleHeight - step);
        const maxStep = Math.max(minStep, previous.visibleHeight + step);
        height = clamp(height, minStep, maxStep);
      }
      const width = height * aspect;
      const playerX = player.x * sourceX;
      const playerY = player.y * sourceY;
      const padX = Math.min(3, width / 4);
      const padY = Math.min(3, height / 4);
      let left = playerX - width + padX, right = playerX - padX;
      let top = playerY - height + padY, bottom = playerY - padY;
      if (center) {
        left = clamp(center.left - width / 2, left, right);
        right = clamp(center.right - width / 2, left, right);
        top = clamp(center.top - height / 2, top, bottom);
        bottom = clamp(center.bottom - height / 2, top, bottom);
      }
      const idealX = preferredX - width / 2;
      const idealY = preferredY - height / 2;
      const samples = (min, max, goal) => [clamp(goal, min, max),
        ...Array.from({length: 9}, (_, i) => min + (max - min) * i / 8)];
      const columns = samples(left, right, idealX);
      let best = -Infinity;
      for (const y of samples(top, bottom, idealY)) {
        for (const x of columns) {
          const value = paintedArea(x, y, width, height)
            - .04 * ((x - idealX) ** 2 + (y - idealY) ** 2);
          if (value <= best) continue;
          best = value;
          crop = {x, y};
        }
      }
    }
    previous = {
      x: crop.x + height * aspect / 2, y: crop.y + height / 2, aspect, needsBackdrop,
      height: clamp(eased, minimumHeight, canFillScreen ? maximum : requestedHeight), visibleHeight: height
    };
    return {x: crop.x / sourceX, y: crop.y / sourceY, scale: screenHeight / height, needsBackdrop};
  };
}
