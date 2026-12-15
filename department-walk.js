import {createGuidance} from "./department-navigation.js";
import { talkToGuard } from "./department-guard.js";
import {finale,endingFor} from "./department-finale.js";
import {newRun,showStats,resolveFight,chooseReward} from "./department-progress.js";
let stats=newRun();
let runMeta={startedAt:performance.now(),fights:0,dodges:0};
let controlsHintShown=false;
let celebrating=false;
let headingHome=false;
const stairWarnings=[
  "The steps fall silent. LINUS still holds the key.",
  "The stairs twist back. AL-KHAWARIZMI's curse remains."
];
import {createStudents,updateStudents,loadStudentArt,nearbyScaredStudent,whisperFromStudent,drawStudentWhispers} from "./department-students.js";
import {song,cue,sound,volume,approach} from "./game-sound.js";
import {takeExam} from "./department-exams.js";
import {drawBossMarker, loadBoss, nearbyBoss, openEncounter} from "./department-bosses.js";
import { installBookOptions } from "./department-book-options.js";
import { loadDepartmentCharacter } from "./department-characters.js";
import { clamp, resetDoors, doorOpen, shapeAt, toggleDoor } from "./department-geometry.js";
import { drawLights, drawTensionAtmosphere, drawCampusAtmosphere, footSurface, lightsFor } from "./department-details.js";
import { createFootsteps } from "./department-audio.js";
import { loadCampus, loadMap, floors, resolveSpawn } from "./department-map.js";
import { CAMPUS, CAMPUS_START, campusGuide } from "./department-campus.js";
import { createInteriorCamera } from "./department-camera.js";
import { createActorRenderer, drawMap, removeExteriorBackdrop } from "./department-renderer.js";
import { findInteraction, interactionLabel } from "./department-interactions.js";
import { createMovement, keyName, moveKeys, playerScale } from "./department-movement.js";
import {setupKeyboard} from "./game-controls.js";

const $ = id => document.getElementById(id);
const canvas = document.querySelector(".scene > canvas");
const ctx = canvas.getContext("2d", {alpha: false});
const maps = [];
const guidance=createGuidance();
const player = {x: 0, y: 0, direction: "down", animation: "idle", elapsed: 0, stride: 0};
let fighting=false;
let talking=false, guardHeard=false;
const guide = {...campusGuide, direction: "down", animation: "idle", elapsed: 0};
const campusActors = [guide, player];
const whispers=[
  "Something is watching your every move...",
  "Every step follows an algorithm...",
  "You can feel her presence..."
];
const camera = {x: 0, y: 0};
const steps = createFootsteps();
let started=false;
function exploreMusic(){
  if(started)song(floor===CAMPUS?"campus":"hall",.21);
}
function beginSound(){
  if(started || !maps[floor])return;
  started=true;
  steps.setEnabled(true).catch(()=>{});
  exploreMusic();
}

const keys = new Set();
setupKeyboard(keys);
const movement = createMovement();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let floor = 0;
let renderActors, previous, snap = true;
let note = "", noteUntil = 0;
let transition = null;
let zoom = 1, stairCooldown = 0, stairLatch = false;
let activeInteraction = null;
let inspected = null;
let overviewMap = null;
const scene=canvas.closest(".scene");
let arrivalPending=false;
let titleAnimation;

function finishArrival(){
  arrivalPending=false;
  titleAnimation?.cancel();
  titleAnimation=null;
  $("status").hidden=true;
  scene.classList.remove("arriving");
}

function announceFloor(data){
  // The start menu preloads this frame behind its own loading screen.
  if(!arrivalPending || transition || campScreen.visible || window.frameElement?.inert)return;
  arrivalPending=false;
  const title=$("status");
  title.textContent=data.name;
  title.hidden=false;
  titleAnimation=title.animate([
    {opacity:0},{opacity:1,offset:.15},{opacity:1,offset:.66},{opacity:0}
  ],{duration:reducedMotion.matches?1400:2200,fill:"forwards"});
  titleAnimation.onfinish=finishArrival;
  if(!controlsHintShown && floor===CAMPUS && !headingHome){
    controlsHintShown=true;
    report("Move: WASD / Arrows  ·  Run: Shift  ·  Interact: E  ·  Map: M",5500);
  }
}

function report(message,duration=1700) {
  note = message;
  noteUntil = performance.now() + duration;
}

function closeInspection() {
  inspected = null;
  $("inspection").hidden = true;
}

function place(index, name = "entry", facing = "down") {
  const spawn = resolveSpawn(maps, index, name);
  if (!spawn) {
    report(`Missing or blocked spawn: ${name}`);
    return false;
  }
  finishArrival();
  arrivalPending=true;
  scene.classList.add("arriving");
  floor = index;
  exploreMusic();
  [player.x, player.y] = spawn.points[0];
  player.direction = facing;
  player.scale = playerScale(maps[index].data);
  player.collision = "clear";
  player.animation = "idle";
  player.elapsed = 0;
  player.stride = 0;
  movement.reset();
  stairLatch = Boolean(transitionAt(maps[index].data));
  stairCooldown = 0;
  snap = true;
  activeInteraction = null;
  closeInspection();
  return true;
}

function transitionAt(data) {
  return shapeAt(data.stairs, player.x, player.y) || shapeAt(data.portals ?? [], player.x, player.y);
}

function land(stair) {
  if (!place(stair.destination, stair.spawn, stair.facing)) return;

  stairCooldown = stair.cooldown;
  noteUntil = 0;
}

function restartAdventure(){
  guardHeard=false;
  headingHome=false;
  runMeta={startedAt:performance.now(),fights:0,dodges:0};
  for(const map of maps)for(const student of map.students)
    Object.assign(student,{cheering:false,scared:true,panicked:false,crouching:false,freezeTimer:0,whisperTimer:0,whisperText:"",thoughtTimer:0,thoughtText:"",thoughtCooldown:1,startle:0,fleeCooldown:0,speed:0});
  stats=newRun();
  showStats(stats);
  for(const map of maps){
    if(map.boss)Object.assign(map.boss,{dead:false,failed:false,fall:0,elapsed:0,warned:false});
    resetDoors(map.data);
  }
  overviewMap=null;
  noteUntil=0;
  travelTo({destination:CAMPUS,spawn:CAMPUS_START,facing:"up",cooldown:0});
}

async function challenge(item){
  fighting=true;
  keys.clear();
  movement.reset();
  expandOverview(false);
  $("prompt").hidden=true;
  activeInteraction=null;
  try{
    song(floor===CAMPUS?"campus":"hall",.07);
    cue("spell",.23);
    const result=item.failed?"fight":await takeExam(item.name,stats);
    if(result==="cancel")return;
    if(result==="fight"){
      item.failed=true;
      song("");
      const fight=await new Promise(resolve=>openEncounter(item,player.hero,stats,resolve));
      runMeta.fights++;
      runMeta.dodges+=fight.dodges||0;
      const outcome=resolveFight(stats,fight.outcome,fight.hp);
      showStats(stats);
      if(outcome==="respawn"){
        travelTo({destination:CAMPUS,spawn:CAMPUS_START,facing:"up",cooldown:0});
        report("Life lost. Progress saved.");
        return;
      }
      if(outcome==="restart"){
        restartAdventure();
        report("Defeated - Back at the campus entrance");
        return;
      }
      if(outcome==="error")report("Could not load the arena");
      if(outcome!=="victory")return;
    }
    cue("heal",.37);
    item.dead=true;
    item.fall=reducedMotion.matches?1:0;
    overviewMap=null;
    celebrating=true;
    if(!reducedMotion.matches)await new Promise(resolve=>setTimeout(resolve,1100));
    if(endingFor(maps.slice(0,3).map(m=>m.boss))){
      headingHome=true;
      for(const map of maps)for(const student of map.students)
        Object.assign(student,{cheering:true,scared:false,panicked:false,crouching:false,freezeTimer:0,whisperTimer:0,whisperText:"",thoughtTimer:0,thoughtText:"",startle:0});
      report("The last curse has faded. Follow the compass outside. Your friends and the missing students are waiting for you there.",5500);
      cue("bloom",.26);
    }else{
      await chooseReward(stats,item.name);
      report(item.name+" defeated");
    }
  }finally{
    celebrating=false;
    fighting=false;
    exploreMusic();
    previous=undefined;
    keys.clear();
    canvas.focus();
  }
}

function interact() {
  if (talking || fighting || transition || $("pause-menu").open) return;
  if (inspected) {
    closeInspection();
    return;
  }
  if (!activeInteraction) return;
  finishArrival();
  const {type, item} = activeInteraction;
  if(type==="guard" && guardHeard){
    const defeated=maps.slice(0,3).filter(m=>m.boss?.dead).length;
    const lines=[
      "Stay sharp inside. Each professor guards a floor — watch for clues or face their exam.",
      "One curse broken already. Keep climbing — the upper floors grow colder.",
      "Two down, only AKASHA remains at the top. Don't falter now.",
      "You freed everyone inside! Step forward to claim your graduation."
    ];
    report(lines[defeated],3600);
    cue("warp",.06,1.05);
    return;
  }
  if(type==="guard" || (type==="portal" && floor===CAMPUS && !guardHeard)){
    talking=true;
    keys.clear();
    movement.reset();
    player.animation="idle";
    player.elapsed=0;
    expandOverview(false);
    $("prompt").hidden=true;
    talkToGuard(player.hero,player.name,()=>{
      talking=false;
      guardHeard=true;
      keys.clear();
      canvas.focus();
      if(type==="portal")travelTo(item);
    });
    return;
  }
  if(type==="boss"){
    if(item.dead || !nearbyBoss(maps[floor],player))return;
    challenge(item);
    return;
  }
  if(type==="student"){
    const remainingBosses=maps.slice(0,3).filter(m=>m.boss && !m.boss.dead).length;
    const whisper=whisperFromStudent(item,floor,maps[floor].boss,remainingBosses);
    report(whisper,3200);
    cue("warp",.07,.75);
    return;
  }
  if(type==="stairs" && item.destination>floor && !maps[floor].boss.dead){
    report(stairWarnings[floor],2800);
    cue("warp",.16,.65);
    return;
  }
  if (type === "stairs" || type === "portal") {
    travelTo(item);
  } else if (type === "inspect") {
    inspected = item;
    $("inspection-title").textContent = item.label;
    $("inspection-detail").textContent = item.detail;
    $("inspection").hidden = false;
    $("prompt").hidden = true;
  } else {
    const {data} = maps[floor];
    if (item.locked || item.mode === "sealed") report(item.locked ? "This door is locked" : "This door stays closed");
    else if (toggleDoor(data, item, player)) report(doorOpen(data, item) ? "Door opened" : "Door closed");
    else report("Step clear of the door to close it");
  }
}

function travelTo(item) {
  if (transition) return;
  if (!resolveSpawn(maps, item.destination, item.spawn)) {
    report("This passage is unavailable.");
    return;
  }
  keys.clear();
  closeInspection();
  activeInteraction = null;
  campScreen.show();
  transition = {item, elapsed: 0, changed: false};
}

function advanceTransition(delta) {
  if (!transition) return;
  const half = .38;
  transition.elapsed += delta;
  if (transition.elapsed >= half && !transition.changed) {
    land(transition.item);
    transition.changed = true;
  }
  if (transition.elapsed >= 2 * half) {
    transition=null;
    campScreen.hide();
    if(headingHome && floor===CAMPUS)honorGraduate();
  }
}

async function honorGraduate(){
  fighting=true;
  celebrating=true;
  keys.clear();
  movement.reset();
  finishArrival();
  expandOverview(false);
  scene.classList.add("arriving");
  try{
    // Let the player see the campus before the certificate appears.
    await new Promise(resolve=>setTimeout(resolve,reducedMotion.matches?250:1300));
    celebrating=false;
    const elapsedSec=Math.max(1,Math.round((performance.now()-runMeta.startedAt)/1000));
    await finale({bosses:maps.slice(0,3).map(m=>m.boss),crowd:maps[0].students,
      hero:player.hero,pack:player.spritePack,name:player.name,
      summary:{elapsedSec,fights:runMeta.fights,dodges:runMeta.dodges}});
    restartAdventure();
  }finally{
    scene.classList.remove("arriving");
    celebrating=false;
    fighting=false;
    keys.clear();
    previous=undefined;
    canvas.focus();
  }
}

function viewport(delta) {
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  const pixelsX = Math.round(width * ratio), pixelsY = Math.round(height * ratio);
  if (canvas.width !== pixelsX || canvas.height !== pixelsY) {
    canvas.width = pixelsX;
    canvas.height = pixelsY;
  }
  const {data, fitCamera} = maps[floor];
  const scale = floor===CAMPUS
    ? Math.max(width/data.width,height/data.height,zoom*Math.max(data.player.zoom,height/475,width/840))
    : zoom * (data.player?.zoom ?? 1);
  const blend = snap ? 1 : 1 - Math.exp(-delta * 10);
  if (fitCamera) {
    const screen = {width: pixelsX / ratio, height: pixelsY / ratio, scale};
    const view = fitCamera(screen, player, movement, blend);
    snap = false;
    return {...screen, ...view, deviceScale: view.scale * ratio};
  }
  const maxX = data.width - width / scale;
  const maxY = data.height - height / scale;
  const targetX = maxX < 0 ? maxX / 2 : clamp(player.x + movement.leadX - width / scale / 2, 0, maxX);
  // Frame the guard and the player together on the initial approach.
  const avenue = clamp(1-Math.abs(player.x-guide.x)/150,0,1);
  const approachOffset = avenue * clamp((player.y-guide.y-100)/110,0,1);
  const focusY = height/scale * (.58 + .09*approachOffset);
  const targetY = maxY < 0 ? maxY / 2 : clamp(player.y + movement.leadY - focusY, 0, maxY);
  camera.x += (targetX - camera.x) * blend;
  camera.y += (targetY - camera.y) * blend;
  snap = false;
  camera.x = maxX < 0 ? maxX / 2 : clamp(camera.x, 0, maxX);
  camera.y = maxY < 0 ? maxY / 2 : clamp(camera.y, 0, maxY);
  const deviceScale = scale * ratio;
  return {scale, deviceScale, width, height,
    x: Math.round(camera.x * deviceScale) / deviceScale,
    y: Math.round(camera.y * deviceScale) / deviceScale};
}

function update(delta) {
  const {data} = maps[floor];
  movement.update(data, player, keys, delta, reducedMotion.matches);
  if (movement.moved && inspected) closeInspection();
  if (movement.step) steps.step(floor === CAMPUS ? "stone" : footSurface(floor, areaAt(data), player.x, player.y), keys.has("shift"));
}

function areaAt(data) {
  return shapeAt(data.walk, player.x, player.y)?.label ?? "";
}

function setMapPoint(element, data, x, y) {
  element.style.left = `${100 * x / data.width}%`;
  element.style.top = `${100 * y / data.height}%`;
}

function updateOverview(map) {
  const {data, artwork} = map;
  if (overviewMap !== map) {
    $("overview-title").textContent = data.name;
    const preview = $("overview-image");
    const scale = Math.min(1, 720 / artwork.width);
    preview.width = Math.round(artwork.width * scale);
    preview.height = Math.round(artwork.height * scale);
    const previewCtx = preview.getContext("2d");
    previewCtx.imageSmoothingQuality = "high";
    previewCtx.drawImage(artwork, 0, 0, preview.width, preview.height);
    const destinations = [...data.stairs, ...(data.portals ?? [])];
    $("map-stairs").replaceChildren(...destinations.map(({points, label}) => {
      const marker = document.createElement("i");
      const [x, y] = points.reduce(([sx, sy], [px, py]) => [sx + px, sy + py], [0, 0]);
      setMapPoint(marker, data, x / points.length, y / points.length);
      marker.title = label;
      return marker;
    }));
    if(map.boss){
      const marker=document.createElement("i");
      marker.className=map.boss.dead?"cleared-marker":"boss-marker";
      if(map.boss.dead)marker.textContent="\u2713";
      marker.title=map.boss.name;
      setMapPoint(marker,data,map.boss.x,map.boss.y);
      $("map-stairs").append(marker);
    }
    overviewMap = map;
    $("overview").hidden = false;
  }
  setMapPoint($("map-player"), data, player.x, player.y);
}

function updateInterface(map, time) {
  const {data} = map;
  const boss=map.boss;
  if(boss && !boss.dead && !boss.warned && !transition && !fighting && !$("pause-menu").open &&
      time>=noteUntil && Math.hypot(player.x-boss.x,player.y-boss.y)<180){
    boss.warned=true;
    report(whispers[floor]);
  }
  announceFloor(data);
  const area = time < noteUntil && !scene.classList.contains("arriving") ? note : "";

  if ($("area").textContent !== area) $("area").textContent = area;
  $("area").hidden = !area;
  activeInteraction = null;
  if (!talking && !fighting && !transition && !inspected && !$("pause-menu").open) {
    const ready = !stairLatch && stairCooldown <= 0;
    activeInteraction = nearbyBoss(map,player) ?? findInteraction(data, player, ready);
    if(!activeInteraction && floor===CAMPUS && Math.hypot(player.x-guide.x,player.y-guide.y)<=48)
      activeInteraction={type:"guard",item:guide};
    if(!activeInteraction && floor!==CAMPUS && !headingHome)
      activeInteraction=nearbyScaredStudent(map,player);
  }
  $("prompt").hidden = !activeInteraction;
  if (activeInteraction) {
    const label = headingHome && activeInteraction.type==="portal" ? "Step outside" : activeInteraction.type==="guard" ? "Talk to guard" : activeInteraction.type==="student" ? "Listen" : activeInteraction.type==="boss" ? (activeInteraction.item.failed?"Fight ":"Take exam - ")+activeInteraction.item.name : activeInteraction.type === "portal" ? activeInteraction.item.label :
      interactionLabel(data, activeInteraction);
    if ($("prompt-label").textContent !== label) $("prompt-label").textContent = label;
  }
  updateOverview(map);
}

function frame(time) {
  if(fighting&&!celebrating){ requestAnimationFrame(frame); return; }
  const elapsed = (time - (previous ?? time)) / 1000;
  const delta = Math.min(.05, elapsed);
  previous = time;
  if (!talking && !fighting && !$("pause-menu").open) {
    if (transition) advanceTransition(delta);
    else {
      stairCooldown = Math.max(0, stairCooldown - delta);
      update(delta);
      if (stairLatch && !transitionAt(maps[floor].data)) stairLatch = false;
    }
  }
  const view = viewport(delta);
  const map = maps[floor];
  if (floor === CAMPUS && !$("pause-menu").open && !reducedMotion.matches) guide.elapsed += delta * 1000;
  if (!map.fitCamera || view.needsBackdrop) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = map.fitCamera ? "#000" : "#080e29";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.setTransform(view.deviceScale, 0, 0, view.deviceScale, -view.x * view.deviceScale, -view.y * view.deviceScale);
  ctx.imageSmoothingEnabled = false;
  drawMap(ctx, map);
  if(map.boss?.dead && !$("pause-menu").open)map.boss.fall=Math.min(1,map.boss.fall+delta);
  if(map.boss && !$("pause-menu").open && !reducedMotion.matches)map.boss.elapsed+=delta*1000;
  updateInterface(map, time);
  guidance.update(ctx,maps,floor,guardHeard,player,time,delta,reducedMotion.matches,activeInteraction,
    talking || fighting || transition || inspected || $("pause-menu").open);
  if(!talking && !transition && !$("pause-menu").open && !reducedMotion.matches)
    updateStudents(map.students,player,delta,{cursed:!headingHome,boss:map.boss});
  const visible=map.students.filter(s=>s.x>view.x-115 && s.x<view.x+view.width/view.scale+115 &&
    s.y>view.y-15 && s.y<view.y+view.height/view.scale+95);
  renderActors(ctx,map,[...visible,...map.actors],time);
  if(!headingHome)drawBossMarker(ctx,floor===CAMPUS ? guide : map.boss);
  const insideCursed=floor!==CAMPUS && !headingHome;
  drawLights(ctx, lightsFor(map.data), view, time / 1000, reducedMotion.matches, {tense: insideCursed});
  if(insideCursed)drawTensionAtmosphere(ctx, view, time / 1000, reducedMotion.matches, Boolean(map.boss && !map.boss.dead), map.boss);
  else if(floor===CAMPUS)drawCampusAtmosphere(ctx, view, time / 1000, reducedMotion.matches, headingHome);
  drawStudentWhispers(ctx,visible,map.data.width);
  const professor=map.boss;
  approach(professor && !professor.dead && !transition && !$("pause-menu").open
    ? Math.hypot(player.x-professor.x,player.y-professor.y) : Infinity);
  requestAnimationFrame(frame);
}

function expandOverview(expanded) {
  if(expanded)finishArrival();
  $("overview").classList.toggle("expanded", expanded);
  $("map").setAttribute("aria-expanded", expanded);
}

async function main() {
  const names=new Map([
    ["abdesamed-new","CORAZON"],["manar","ASTRAEA"],["yasser","AZEAL"],["anaghim","MEL"]
  ]);
  const requested=new URLSearchParams(location.search).get("character");
  player.hero=names.has(requested)?requested:"abdesamed-new";
  player.name=names.get(player.hero);
  const [initialPack, loaded, campus, guidePack, npcs] = await Promise.all([
    loadDepartmentCharacter(player.hero),
    Promise.all(floors.map(loadMap)), loadCampus(), loadDepartmentCharacter("guide"), Promise.all(floors.map((_,i)=>loadBoss(i))),loadStudentArt()
  ]);

  player.spritePack = initialPack;
  guide.spritePack = guidePack;
  guide.scale = playerScale(campus.data);
  renderActors = createActorRenderer(initialPack);
  for (const map of loaded) {
    map.artwork = removeExteriorBackdrop(map.artwork);
    map.fitCamera = createInteriorCamera(map.artwork, map.data);
    map.boss=npcs[maps.length];
    map.students=createStudents(map.data,maps.length);
    map.actors=[map.boss,player];
    maps.push(map);
  }
  campus.students=createStudents(campus.data,CAMPUS);
  campus.actors=campusActors;
  maps[CAMPUS] = campus;
  if (!place(CAMPUS, CAMPUS_START, "up")) throw Error("The campus entrance is unavailable.");
  $("map-character").textContent=player.name;
  $("zoom").onchange = event => { zoom = Number(event.target.value); snap = true; };
  const pause = $("pause-menu");
  const backFromBook=installBookOptions(pause, {setVolume(v){steps.setVolume(v);volume(v)}});
  window.addEventListener("keydown",beginSound);
  window.addEventListener("pointerdown",beginSound);
  function togglePause() {
    if(fighting || talking || transition)return;
    if (pause.open) { pause.close(); return; }
    finishArrival();
    keys.clear();
    movement.reset();
    expandOverview(false);
    $("pause-context").textContent=player.name+"  \u2726  "+maps[floor].data.name;
    pause.showModal();
  }
  $("pause").onclick = togglePause;
  $("resume").onclick = togglePause;
  pause.addEventListener("close", () => { keys.clear(); canvas.focus(); });
  $("restart").onclick = () => {
    pause.close();
    restartAdventure();
  };
  $("fullscreen").disabled = !document.fullscreenEnabled;
  $("fullscreen").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { $("fullscreen").disabled = true; }
  };
  $("map").onclick = () => expandOverview(!$("overview").classList.contains("expanded"));
  $("guidance").onclick=()=>{guidance.reveal();canvas.focus()};
  $("prompt").onclick = () => { interact(); if(!talking && !fighting)canvas.focus(); };
  $("close-inspection").onclick = () => { closeInspection(); canvas.focus(); };
  $("sound").disabled = !steps.available;
  $("sound").onclick = async event => {
    const button = event.currentTarget;
    const enable = button.getAttribute("aria-pressed") === "false";
    button.disabled = true;
    try {
      const enabled = await steps.setEnabled(enable);
      sound(enabled);
      button.setAttribute("aria-pressed", enabled);
      button.textContent = enabled ? "Sound on" : "Sound off";
    } catch {
      report("Sound is unavailable");
    } finally {
      button.disabled = false;
    }
  };
  window.addEventListener("keydown", event => {
    const key = keyName(event);
    if(talking || fighting || transition || campScreen.visible) return;
    if(key==="escape" || event.code==="Escape"){
      // Consume the opening key before the browser can cancel the new dialog.
      event.preventDefault();
      if(event.repeat)return;
      if(pause.open && backFromBook())return;
      if(inspected)closeInspection();
      else togglePause();
      return;
    }
    if(pause.open)return;
    if (event.target.matches?.("input, select, textarea")) return;
    if((key==="q" || key==="r") && !event.repeat && !$("guidance").hidden)guidance.reveal();

    if (key === "m" && !event.repeat) $("map").click();
    if (moveKeys.has(key)) {
      event.preventDefault();
      if (!transition) keys.add(key);
    }
    if (key === "e" && !event.repeat) interact();
  });
  window.addEventListener("keyup", event => keys.delete(keyName(event)));
  const joystick = document.getElementById("touch-joystick");
  const joyBall = joystick?.querySelector(".joy-ball");
  if(joystick && joyBall){
    let joyId = null;
    const rect = () => joystick.getBoundingClientRect();
    joystick.addEventListener("pointerdown", e => {
      e.preventDefault();
      beginSound();
      if(talking||fighting||transition||pause.open)return;
      joyId = e.pointerId;
      joystick.setPointerCapture(joyId);
      handleJoy(e);
    });
    joystick.addEventListener("pointermove", e => {
      if(e.pointerId !== joyId) return;
      handleJoy(e);
    });
    const releaseJoy = e => {
      if(e && e.pointerId !== joyId) return;
      joyId = null;
      keys.delete("arrowleft");
      keys.delete("arrowright");
      keys.delete("arrowup");
      keys.delete("arrowdown");
      keys.delete("w"); keys.delete("a"); keys.delete("s"); keys.delete("d");
      joyBall.style.transform = "translate(0px,0px)";
    };
    joystick.addEventListener("pointerup", releaseJoy);
    joystick.addEventListener("pointercancel", releaseJoy);

    function handleJoy(e){
      const r = rect();
      const cx = r.left + r.width/2;
      const cy = r.top + r.height/2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const maxR = 36;
      const ang = Math.atan2(dy, dx);
      const clampedDist = Math.min(maxR, dist);
      const jx = Math.cos(ang) * clampedDist;
      const jy = Math.sin(ang) * clampedDist;
      joyBall.style.transform = `translate(${jx}px, ${jy}px)`;

      if(dx < -10){
        keys.add("arrowleft");
        keys.delete("arrowright");
      } else if(dx > 10){
        keys.add("arrowright");
        keys.delete("arrowleft");
      } else {
        keys.delete("arrowleft");
        keys.delete("arrowright");
      }

      if(dy < -10){
        keys.add("arrowup");
        keys.delete("arrowdown");
      } else if(dy > 10){
        keys.add("arrowdown");
        keys.delete("arrowup");
      } else {
        keys.add("arrowup");
        keys.delete("arrowdown");
      }
    }
  }
  document.querySelectorAll("#touch-controls [data-tap]").forEach(btn=>{
    btn.addEventListener("pointerdown",e=>{
      e.preventDefault();beginSound();
      if(talking||fighting||transition||pause.open)return;
      if(btn.dataset.tap==="e")interact();
      else if(btn.dataset.tap==="q" && !$("guidance").hidden)guidance.reveal();
    });
  });
  window.addEventListener("blur", () => { keys.clear(); clearTouch(); });
  document.addEventListener("visibilitychange", () => { keys.clear(); clearTouch(); });
  requestAnimationFrame(frame);
  campScreen.hide();
  document.body.dataset.gameReady="true";
}
main().catch(error => { finishArrival(); $("status").hidden=false; campScreen.hide(); $("status").textContent = error.message; console.error(error); });
