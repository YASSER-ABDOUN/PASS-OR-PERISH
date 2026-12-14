import { bounds, clamp, contains, invalidateGeometry, validPolygon } from "../department-geometry.js";
import { depthAt, foregroundMask, invalidateMasks } from "../department-renderer.js";
import { directions, layers, loadDraft, mapWarnings, newId, prepareDoorArt, rectangle, saveDraft, upgradeMap, validateMap } from "../department-map.js";
import { invalidateLights } from "../department-details.js";

const $ = id => document.getElementById(id);
const titles = {walk:"Walkable", solid:"Collision", nonwalk:"Non-walkable", cover:"Occlusion",
  doors:"Doors", stairs:"Stairs", portals:"Portals", spawns:"Spawns", interactions:"Interactions", lights:"Lights"};
const singular = {walk:"Walkable area", solid:"Obstacle", nonwalk:"Exclusion", cover:"Foreground",
  doors:"Door", stairs:"Stairs", portals:"Portal", spawns:"Spawn", interactions:"Inspection", lights:"Light"};
const circleLayers = new Set(["solid", "nonwalk", "interactions", "lights"]);
const travelLayer = layer => layer === "stairs" || layer === "portals";

function trace(ctx, points, close = true) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  if (close) ctx.closePath();
}

function radiusHandle(item) {
  return [item.points[0][0] + item.radius, item.points[0][1]];
}

function outline(ctx, item, unit) {
  if (item.radius || item.points.length === 1) {
    ctx.beginPath();
    ctx.arc(...item.points[0], item.radius ?? 5 * unit, 0, Math.PI * 2);
  } else trace(ctx, item.points);
}

export function drawOverlay(ctx, data, editor, foot) {
  const unit = 1 / editor.screen.scale;
  const editing = editor.active;
  ctx.save();
  for (const [kind, color] of Object.entries(layers)) {
    if (editing && !editor.visible.has(kind)) continue;
    ctx.strokeStyle = ctx.fillStyle = color;
    for (const item of data[kind]) {
      const selected = editing && !editor.testing && editor.selected === item;
      ctx.globalAlpha = editing && editor.layer !== kind ? .44 : 1;
      ctx.lineWidth = (selected ? 2.5 : 1.4) * unit;
      outline(ctx, item, unit);
      ctx.stroke();
      if (selected) {
        ctx.globalAlpha = .18;
        ctx.fill();
        ctx.globalAlpha = 1;
        const handles = item.radius ? [...item.points, radiusHandle(item)] : item.points;
        for (const [x, y] of handles) ctx.fillRect(x - 3 * unit, y - 3 * unit, 6 * unit, 6 * unit);
      }
      if (kind === "cover" && (selected || !editing)) {
        const {left, right} = bounds(item);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = unit;
        ctx.setLineDash([4 * unit, 4 * unit]);
        trace(ctx, item.depthPath ?? [[left, depthAt(item, left)], [right, depthAt(item, right)]], false);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = color;
      }
    }
  }
  ctx.globalAlpha = 1;
  if (editing && editor.draft?.length) {
    ctx.strokeStyle = ctx.fillStyle = layers[editor.layer];
    ctx.lineWidth = 2 * unit;
    const preview = editor.preview();
    if (preview) outline(ctx, preview, unit);
    else trace(ctx, [...editor.draft, ...(editor.cursor ? [editor.cursor] : [])], false);
    ctx.stroke();
    for (const [x, y] of editor.draft) ctx.fillRect(x - 3 * unit, y - 3 * unit, 6 * unit, 6 * unit);
  }
  if (foot) {
    const {player, radius} = foot;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5 * unit;
    ctx.beginPath();
    ctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function createEditor(canvas, maps, changeFloor, testMovement) {
  let index = 0, view, drag;
  const undo = [], redo = [];
  const visible = new Set(Object.keys(layers));
  const state = {active:false, testing:false, layer:"walk", message:"", selected:null, draft:null, cursor:null, visible};
  const map = () => maps[index];
  const data = () => map().data;
  const options = (id, entries) => $(id).replaceChildren(...entries.map(([value, label]) => new Option(label, value)));
  const floorOptions = maps.map(({data}, i) => [i, data.name]);
  options("edit-floor", floorOptions);
  options("layer", Object.entries(titles));
  options("facing", directions.map(direction => [direction, direction.replaceAll("_", " ")]));
  for (const [kind, title] of Object.entries(titles)) {
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = true;
    box.dataset.layer = kind;
    box.onchange = () => box.checked ? visible.add(kind) : visible.delete(kind);
    label.append(box, title);
    $("layer-visibility").append(label);
  }

  function check() {
    try {
      validateMap(data(), map().source.width, map().source.height, index);
      $("editor-warnings").textContent = mapWarnings(data(), maps).join(" ");
      return true;
    } catch (error) {
      $("editor-warnings").textContent = error.message;
      return false;
    }
  }

  function refreshHistory() {
    $("undo").disabled = !undo.length;
    $("redo").disabled = !redo.length;
  }

  const snapshot = () => ({index, data: structuredClone(data()), doorArt: map().doorArt});
  function modified(before) {
    undo.push(before);
    if (undo.length > 45) undo.shift();
    redo.length = 0;
    invalidateGeometry(data());
    invalidateMasks(data());
    invalidateLights(data());
    refreshHistory();
    check();
  }

  function traverse(from, to) {
    if (state.testing || !from.length) return;
    const saved = from.pop();
    const current = maps[saved.index];
    to.push({index:saved.index, data: structuredClone(current.data), doorArt:current.doorArt});
    Object.assign(current, {data:saved.data, doorArt:saved.doorArt});
    if (saved.index !== index) change(saved.index);
    else { setDraft(); select(); check(); }
    refreshHistory();
    state.message = from === undo ? "Undid edit" : "Redid edit";
  }

  function spawnOptions(destination, current) {
    const target = maps[destination].data;
    const entries = target.spawns.map(item => [item.id, item.label]);
    if (current && !entries.some(([id]) => id === current)) entries.push([current, `${current} (missing)`]);
    options("spawn", entries);
    if (current) $("spawn").value = current;
  }

  function select(shape = null) {
    state.selected = shape;
    options("object", [["", "Select a shape"], ...data()[state.layer].map(item => [item.id, `${item.id} · ${item.label}`])]);
    $("object").value = shape?.id ?? "";
    $("properties").hidden = !shape;
    $("remove").disabled = $("duplicate").disabled = !shape;
    $("export-mask").disabled = !shape || state.layer !== "cover";
    if (!shape) return;
    const is = layer => state.layer === layer;
    $("label").value = shape.label;
    $("depth-field").hidden = $("depth-end-field").hidden = $("depth-path-field").hidden = !is("cover");
    $("destination-field").hidden = $("spawn-field").hidden = $("facing-field").hidden = $("cooldown-field").hidden = !travelLayer(state.layer);
    $("door-mode-field").hidden = !is("doors");
    $("radius-field").hidden = !shape.radius;
    $("light-field").hidden = !is("lights");
    if (is("lights")) $("light-kind").value = shape.kind;
    $("blocker-field").hidden = $("locked-field").hidden = !is("doors") || shape.mode === "passage";
    $("detail-field").hidden = !is("interactions");
    if (shape.radius) $("radius").value = shape.radius;
    if (is("interactions")) $("detail").value = shape.detail;
    if (is("cover")) {
      $("depth").value = shape.depthLine?.[0][1] ?? shape.depth;
      $("depth-end").value = shape.depthLine?.[1][1] ?? "";
      $("depth-path").value = shape.depthPath ? JSON.stringify(shape.depthPath) : "";
    }
    if (travelLayer(state.layer)) {
      options("destination", floorOptions.filter(([level]) => is("portals") || (level !== index && level < 3)));
      $("destination").value = shape.destination;
      $("facing").value = shape.facing;
      $("cooldown").value = shape.cooldown;
      spawnOptions(shape.destination, shape.spawn);
    }
    if (is("doors")) {
      $("door-mode").value = shape.mode;
      $("locked").checked = Boolean(shape.locked);
      options("blocker", [["", "Choose solid"], ...data().solid.map(item => [item.id, item.label])]);
      $("blocker").value = shape.blocker ?? "";
    }
    state.message = `${shape.id} · ${shape.label} · ${shape.points.map(point => point.join(",")).join(" / ")}`;
  }

  function setDraft(points = null) {
    state.draft = points;
    state.cursor = null;
    $("draw").setAttribute("aria-pressed", Boolean(points));
    $("finish").disabled = !points || state.layer === "spawns";
  }

  function fit(width = canvas.clientWidth, height = canvas.clientHeight) {
    const scale = Math.min(width / data().width, height / data().height, 1) || 1;
    return {scale, x: (data().width - width / scale) / 2, y: (data().height - height / scale) / 2};
  }

  function kindOptions() {
    $("shape-type").disabled = state.layer === "spawns" || state.layer === "lights";
    if (state.layer === "lights") $("shape-type").value = "circle";
    $("shape-type").querySelector('[value="circle"]').disabled = !circleLayers.has(state.layer);
    if (!circleLayers.has(state.layer) && $("shape-type").value === "circle") $("shape-type").value = "polygon";
  }

  function stopTest() {
    state.testing = false;
    $("test-movement").setAttribute("aria-pressed", "false");
    $("test-movement").textContent = "Test movement";
    $("editor").classList.remove("testing");
    testMovement(false);
  }

  function change(next) {
    if (state.testing) stopTest();
    index = next;
    $("edit-floor").value = index;
    view = drag = null;
    setDraft();
    select();
    state.message = "";
    changeFloor(index);
    check();
  }

  function circleRadius([x, y], raw) {
    return clamp(raw, 0, Math.min(x, y, data().width - x, data().height - y));
  }

  function fromPair(a, b) {
    if ($("shape-type").value === "rectangle") {
      return {points: rectangle(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))};
    }
    if ($("shape-type").value === "circle") return {points:[a], radius:circleRadius(a, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])))};
    return null;
  }

  function finish() {
    const draft = state.draft;
    if (!draft?.length || state.testing) return;
    const geometry = state.layer === "spawns" ? {points:draft} :
      draft.length === 2 ? fromPair(...draft) : draft.length >= 3 ? {points:draft} : null;
    if (!geometry || (geometry.radius === 0 || (!geometry.radius && geometry.points.length > 1 && !validPolygon(geometry.points)))) {
      state.message = "Invalid shape. Add vertices or press Escape to redraw.";
      return;
    }
    const before = snapshot();
    const shape = {id:newId(), label:singular[state.layer], ...geometry};
    if (state.layer === "cover") shape.depth = bounds(shape).bottom;
    if (travelLayer(state.layer)) {
      if (state.layer === "stairs" && index === 3) {
        state.message = "Use a portal for campus transitions.";
        return;
      }
      const destination = index === 3 ? 0 : index === 0 ? 1 : index - 1;
      Object.assign(shape, {source:index, destination, spawn:maps[destination].data.spawns[0]?.id ?? "entry", facing:"down", cooldown:.65});
    }
    if (state.layer === "doors") shape.mode = "passage";
    if (state.layer === "interactions") shape.detail = "Inspect this object.";
    if (state.layer === "lights") shape.kind = "flame";
    data()[state.layer].push(shape);
    setDraft();
    select(shape);
    modified(before);
  }

  function remove() {
    if (!state.selected || state.testing) return;
    const before = snapshot();
    const items = data()[state.layer];
    items.splice(items.indexOf(state.selected), 1);
    select();
    state.message = "Shape deleted";
    modified(before);
  }

  function duplicate() {
    if (!state.selected || state.testing) return;
    const before = snapshot();
    const copy = structuredClone(state.selected);
    copy.id = newId();
    copy.label += " copy";
    if (state.layer === "doors" && copy.mode !== "passage") {
      copy.mode = "passage";
      delete copy.blocker;
      delete copy.patch;
      delete copy.locked;
    }
    const {right, bottom} = bounds(copy);
    const dx = right + 12 <= data().width ? 12 : 0;
    const dy = bottom + 12 <= data().height ? 12 : 0;
    copy.points = copy.points.map(([x,y]) => [x + dx, y + dy]);
    if (copy.depthLine) copy.depthLine = copy.depthLine.map(([x,y]) => [x + dx, clamp(y + dy, 0, data().height)]);
    if (copy.depthPath) copy.depthPath = copy.depthPath.map(([x,y]) => bounded([x + dx, y + dy]));
    if (copy.depth !== undefined) copy.depth = clamp(copy.depth + dy, 0, data().height);
    data()[state.layer].push(copy);
    select(copy);
    modified(before);
  }

  function editProperty(id, apply, refresh = false) {
    $(id).onchange = event => {
      if (!state.selected || state.testing) return;
      const before = snapshot();
      try { apply(state.selected, event.target); }
      catch (error) { $("editor-warnings").textContent = error.message; return; }
      if (refresh) select(state.selected);
      modified(before);
    };
  }
  editProperty("label", (item, field) => { item.label = field.value.trim() || item.label; field.value = item.label; });
  function adjustDepth(item) {
    const {left, right} = bounds(item);
    delete item.depthPath;
    item.depth = clamp($("depth").valueAsNumber || 0, 0, data().height);
    if (Number.isFinite($("depth-end").valueAsNumber)) {
      item.depthLine = [[left, item.depth], [right, clamp($("depth-end").valueAsNumber, 0, data().height)]];
    } else delete item.depthLine;
  }
  editProperty("depth", adjustDepth, true);
  editProperty("depth-end", adjustDepth, true);
  editProperty("depth-path", (item, field) => {
    if (field.value.trim()) item.depthPath = JSON.parse(field.value);
    else delete item.depthPath;
  }, true);
  editProperty("light-kind", (item, field) => { item.kind = field.value; });
  editProperty("radius", (item, field) => { item.radius = circleRadius(item.points[0], field.valueAsNumber || 1); }, true);
  editProperty("detail", (item, field) => { item.detail = field.value.trim(); });
  editProperty("destination", (item, field) => {
    item.destination = Number(field.value);
    item.spawn = maps[item.destination].data.spawns[0]?.id ?? "entry";
  }, true);
  editProperty("spawn", (item, field) => { item.spawn = field.value; });
  editProperty("facing", (item, field) => { item.facing = field.value; });
  editProperty("cooldown", (item, field) => { item.cooldown = field.valueAsNumber; });
  editProperty("door-mode", (item, field) => {
    item.mode = field.value;
    if (item.mode === "passage") delete item.blocker;
  }, true);
  editProperty("locked", (item, field) => { item.locked = field.checked; });
  editProperty("blocker", (item, field) => { item.blocker = field.value; });

  $("edit-floor").onchange = event => change(Number(event.target.value));
  $("object").onchange = event => select(data()[state.layer].find(item => item.id === event.target.value));
  $("layer").onchange = event => {
    state.layer = event.target.value;
    visible.add(state.layer);
    $("layer-visibility").querySelector(`[data-layer="${state.layer}"]`).checked = true;
    setDraft();
    select();
    kindOptions();
  };
  $("shape-type").onchange = () => setDraft();
  $("draw").onclick = () => {
    if (state.testing) return;
    select();
    setDraft(state.draft ? null : []);
    state.message = state.draft ? "Click to place points" : "";
  };
  $("finish").onclick = finish;
  $("remove").onclick = remove;
  $("duplicate").onclick = duplicate;
  $("undo").onclick = () => traverse(undo, redo);
  $("redo").onclick = () => traverse(redo, undo);
  $("fit").onclick = () => { view = null; };
  $("test-movement").onclick = () => {
    if (state.testing) { stopTest(); return; }
    if (!check()) return;
    const preferredSpawn = state.layer === "spawns" ? state.selected?.id : undefined;
    setDraft();
    select();
    if (!testMovement(true, preferredSpawn)) { state.message = "Choose a valid spawn before testing"; return; }
    state.testing = true;
    $("test-movement").textContent = "Stop test";
    $("test-movement").setAttribute("aria-pressed", "true");
    $("editor").classList.add("testing");
    canvas.focus();
  };

  $("save").onclick = () => {
    if (!check()) return;
    try {
      saveDraft(map().path, data());
      state.message = "Saved this floor in this browser";
    } catch (error) { state.message = error.message; }
  };
  $("restore").onclick = async () => {
    if (state.testing) return;
    try {
      const target = index, destination = maps[target];
      const saved = loadDraft(destination.path);
      if (!saved) { state.message = "No browser draft for this scene"; return; }
      const restored = upgradeMap(saved, target, destination.source);
      validateMap(restored, destination.source.width, destination.source.height, target);
      const doorArt = await prepareDoorArt(restored);
      const before = {index:target, data:structuredClone(destination.data), doorArt:destination.doorArt};
      Object.assign(destination, {data:restored, doorArt});
      if (index === target) { setDraft(); select(); }
      modified(before);
      state.message = "Restored browser draft";
    } catch (error) { $("editor-warnings").textContent = error.message; }
  };
  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $("export").onclick = () => {
    if (!check()) return;
    const blob = new Blob([JSON.stringify(data(), null, 2) + "\n"], {type:"application/json"});
    download(blob, map().path + ".json");
    state.message = "Exported this floor";
  };
  $("export-mask").onclick = () => {
    if (!check() || state.layer !== "cover" || !state.selected) return;
    const {canvas, x, y} = foregroundMask(map(), state.selected);
    const filename = `${map().path}-${state.selected.id}-${x}-${y}.png`;
    canvas.toBlob(blob => { if (blob) download(blob, filename); }, "image/png");
  };
  $("import").onclick = () => $("import-file").click();
  $("import-file").onchange = async event => {
    const target = index;
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      const destination = maps[target];
      const imported = upgradeMap(JSON.parse(await file.text()), target, destination.source);
      validateMap(imported, destination.source.width, destination.source.height, target);
      const doorArt = await prepareDoorArt(imported);
      const before = {index:target, data:structuredClone(destination.data), doorArt:destination.doorArt};
      Object.assign(destination, {data:imported, doorArt});
      if (index === target) { setDraft(); select(); }
      modified(before);
      state.message = `Imported ${imported.name}`;
    } catch (error) { $("editor-warnings").textContent = error.message; }
  };

  function world(event) {
    const rect = canvas.getBoundingClientRect();
    const {x, y, scale} = state.screen || fit();
    return [(event.clientX - rect.left) / scale + x, (event.clientY - rect.top) / scale + y];
  }
  const bounded = ([x,y]) => [clamp(Math.round(x), 0, data().width), clamp(Math.round(y), 0, data().height)];

  canvas.addEventListener("contextmenu", event => { if (state.active) event.preventDefault(); });
  canvas.addEventListener("wheel", event => {
    if (!state.active || state.testing) return;
    event.preventDefault();
    const [x, y] = world(event);
    const old = view || fit();
    const scale = clamp(old.scale * Math.exp(-event.deltaY * .0014), fit().scale * .65, 4);
    view = {scale, x:x - (x - old.x) * old.scale / scale, y:y - (y - old.y) * old.scale / scale};
  }, {passive:false});

  canvas.addEventListener("pointerdown", event => {
    if (!state.active || state.testing || ![0,1,2].includes(event.button)) return;
    event.preventDefault();
    canvas.focus();
    const point = world(event);
    const at = [event.clientX, event.clientY];
    if (event.button !== 0) {
      drag = {at, pan:{...(view || fit())}};
    } else if (state.draft) {
      state.draft.push(bounded(point));
      if (state.layer === "spawns" || (state.draft.length === 2 && $("shape-type").value !== "polygon")) finish();
      return;
    } else {
      const tolerance = 8 / (state.screen?.scale ?? 1);
      const hit = ([x,y]) => Math.hypot(x - point[0], y - point[1]) <= tolerance;
      const items = visible.has(state.layer) ? [...data()[state.layer]].reverse() : [];
      if (state.selected && visible.has(state.layer)) items.unshift(state.selected);
      const shape = items.find(item => item.points.some(hit) || (item.radius && hit(radiusHandle(item))) || contains(item, ...point));
      select(shape);
      if (!shape) return;
      const initial = structuredClone(shape);
      const vertex = shape.points.findIndex(hit);
      drag = {at, shape, initial, vertex, before:snapshot(),
        radial:shape.radius && hit(radiusHandle(shape)), scale: event.shiftKey && vertex >= 0 && shape.points.length > 1};
    }
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", event => {
    if (!state.active) return;
    const point = world(event);
    $("coords").textContent = `X ${Math.round(point[0])}  Y ${Math.round(point[1])}`;
    if (state.draft) state.cursor = bounded(point);
    if (!drag) return;
    const scale = (view || fit()).scale;
    const dx = (event.clientX - drag.at[0]) / scale;
    const dy = (event.clientY - drag.at[1]) / scale;
    const {shape, initial, vertex} = drag;
    if (drag.pan) {
      view = {...drag.pan, x:drag.pan.x - dx, y:drag.pan.y - dy};
      return;
    }
    if (drag.radial) {
      shape.radius = Math.max(1, circleRadius(shape.points[0], Math.round(initial.radius + dx)));
    } else if (drag.scale) {
      const [x,y] = initial.points[vertex];
      const opposite = initial.points.reduce((far,p) => Math.hypot(p[0]-x,p[1]-y) > Math.hypot(far[0]-x,far[1]-y) ? p : far);
      const [px,py] = opposite, vx = x-px, vy = y-py;
      const f = Math.max(.05, 1 + (dx*vx+dy*vy)/(vx*vx+vy*vy));
      const resize = ([x,y]) => [Math.round(px + (x-px)*f), Math.round(py + (y-py)*f)];
      const points = initial.points.map(resize);
      if (points.every(p => bounded(p).join() === p.join())) {
        shape.points = points;
        if (initial.depth !== undefined) shape.depth = clamp(resize([px,initial.depth])[1],0,data().height);
        if (initial.depthLine) shape.depthLine = initial.depthLine.map(p => bounded(resize(p)));
        if (initial.depthPath) shape.depthPath = initial.depthPath.map(p => bounded(resize(p)));
      }
    } else if (vertex >= 0 && !initial.radius && initial.points.length > 1) {
      const [x,y] = initial.points[vertex];
      shape.points[vertex] = bounded([x+dx,y+dy]);
    } else {
      const {left,top,right,bottom} = bounds(initial);
      const x = clamp(Math.round(dx), -left, data().width-right);
      const y = clamp(Math.round(dy), -top, data().height-bottom);
      shape.points = initial.points.map(([px,py])=>[px+x,py+y]);
      if (initial.depth !== undefined) shape.depth = clamp(initial.depth+y, 0, data().height);
      if (initial.depthLine) shape.depthLine = initial.depthLine.map(([px,py])=>bounded([px+x,py+y]));
      if (initial.depthPath) shape.depthPath = initial.depthPath.map(([px,py])=>bounded([px+x,py+y]));
    }
    invalidateMasks(data());
  });
  function endDrag() {
    const finished = drag;
    drag = null;
    if (!finished?.shape || JSON.stringify(finished.shape) === JSON.stringify(finished.initial)) return;
    if (finished.shape.points.length >= 3 && !validPolygon(finished.shape.points)) {
      Object.assign(finished.shape, finished.initial);
      invalidateMasks(data());
      $("editor-warnings").textContent = "Invalid polygon. The crossed or collapsed edit was reverted.";
      return;
    }
    select(finished.shape);
    modified(finished.before);
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(event, endDrag);

  kindOptions();
  refreshHistory();
  return Object.assign(state, {
    begin(floor) {
      state.active = true;
      $("editor").hidden = false;
      document.body.classList.add("editing");
      change(floor);
      canvas.focus();
    },
    end() {
      if (!check()) return null;
      if (state.testing) stopTest();
      state.active = false;
      drag = null;
      $("editor").hidden = true;
      document.body.classList.remove("editing");
      setDraft();
      select();
      canvas.focus();
      return index;
    },
    stopTest,
    view: (width,height) => view || fit(width,height),
    preview: () => state.draft.length === 1 && state.cursor ? fromPair(state.draft[0],state.cursor) : null,
    key(event) {
      if (event.key === "Escape") { setDraft(); select(); state.message = ""; }
      if (event.key === "Enter" && state.draft) { event.preventDefault(); finish(); }
      if (event.key === "Delete") { event.preventDefault(); remove(); }
      if (event.ctrlKey || event.metaKey) {
        const key = event.key.toLowerCase();
        if (key === "z" || key === "y" || key === "d") {
          event.preventDefault();
          if (key === "d") duplicate();
          else if (key === "y" || event.shiftKey) traverse(redo, undo);
          else traverse(undo, redo);
        }
      }
    }
  });
}
