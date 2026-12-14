import {menuStep, setupKeyboard} from "../game-controls.js";

setupKeyboard();
const GAME_URL = "../department-walk.html";
const MUSIC_URL = "assets/Sea_of_Sorrow.mp3";

const LOAD_TIMEOUT_MS = 45000; // show the game anyway after this long

const stage = document.querySelector(".stage");
const goodbye = document.getElementById("goodbye");
if(location.hash==="#goodbye"){
  goodbye.hidden=false;
  history.replaceState(null,"",location.pathname+location.search);
}
const buttons = [...document.querySelectorAll("nav button")];
let audio;
let starting = false;

// ---------- Menu music ----------
const music = new Audio(MUSIC_URL);
music.loop = true;
const settings=document.getElementById("settings");
const options=document.getElementById("options");
function bindVolume(id,key,update){
  const slider=document.getElementById(id);
  const output=slider.parentElement.querySelector("output");
  function apply(){
    output.value=slider.value+"%";
    update(slider.valueAsNumber/100);
  }
  try{slider.value=localStorage.getItem(key)??slider.defaultValue}catch{}
  apply();
  slider.oninput=()=>{
    apply();
    try{localStorage.setItem(key,slider.value)}catch{}
  };
}
let effectLevel=1;
bindVolume("menu-volume","menu.musicVolume",level=>music.volume=level);
bindVolume("game-volume","department.sfxVolume",level=>effectLevel=level);
music.preload = "auto";

// Browsers block sound until the first click or key press, so if autoplay
// is refused we start the music on the player's first interaction.
const unlockEvents = ["pointerdown", "keydown", "touchstart"];
function removeUnlock() {
  unlockEvents.forEach(name => window.removeEventListener(name, startMusic, true));
}
function startMusic() {
  if (!music.paused) return;
  music.play().then(removeUnlock, () => {});
}
unlockEvents.forEach(name => window.addEventListener(name, startMusic, true));
startMusic();

// ---------- Short synth blip for the buttons ----------
function blip(frequency) {
  if(!effectLevel || !window.AudioContext)return;
  audio ??= new AudioContext();
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.type = "square";
  tone.frequency.value = frequency;
  volume.gain.setValueAtTime(0.04*effectLevel, audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.1);
  tone.connect(volume).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + 0.1);
}

buttons.forEach(button => {
  button.addEventListener("pointerenter", () => {
    button.focus();
    // Browsers only allow sound after the first click or key press
    if (navigator.userActivation?.hasBeenActive) blip(440);
  });
  button.addEventListener("click", () => blip(880));
});

// ---------- Start: show the camp while the map loads ----------
function isMapReady(frame) {
  try {
    const doc = frame.contentDocument;

    const status = doc?.getElementById("status")?.textContent;
    if (doc?.body?.dataset.gameReady==="true") return true;      // maps and character loaded
    return Boolean(status) && !/^Loading/.test(status); // the game reported an error
  } catch {
    return false;
  }
}

function showGame(frame) {
  campScreen.hide();
  frame.inert = false;
  frame.classList.add("ready");
  document.body.classList.add("in-game");
  try {
    frame.focus();
    frame.contentWindow.focus();
    frame.contentDocument.querySelector("canvas")?.focus();
  } catch {}

}

function waitForGame(frame) {
  return new Promise(resolve => {
    const began = performance.now();
    const poll = setInterval(() => {
      if (isMapReady(frame) || performance.now() - began > LOAD_TIMEOUT_MS) {
        clearInterval(poll);
        setTimeout(resolve, 300); // let the first frame paint
      }
    }, 100);
  });
}

async function startGame(character) {
  removeUnlock();
  music.pause();
  if(audio)audio.suspend().catch(()=>{});
  campScreen.show();
  const minimumDisplay = new Promise(resolve => setTimeout(resolve, 3200));
  const frame = document.createElement("iframe");
  frame.id = "game";
  frame.title = "Pass or Perish";
  frame.allow = "fullscreen; autoplay";
  frame.allowFullscreen = true;
  frame.inert = true;
  frame.src = `${GAME_URL}?character=${encodeURIComponent(character)}`;
  document.body.append(frame);

  await Promise.all([minimumDisplay, waitForGame(frame)]);
  showGame(frame);
}

document.getElementById("start").addEventListener("click", () => {
  if (starting) return;
  starting = true;
  stage.inert = true;
  stage.classList.add("leaving");
  openCharacterSelect({
    menuStep,
    sound: blip,
    onConfirm: startGame,
    onBack() {
      starting = false;
      stage.inert = false;
      stage.classList.remove("leaving");
      document.getElementById("start").focus();
    }
  });
});

options.onclick=()=>settings.showModal();
settings.addEventListener("close",()=>options.focus());
settings.querySelector("button").onclick=()=>blip(880);

document.getElementById("exit").addEventListener("click", () => {
  window.close();
  // Still here: the browser refused to close a tab the player opened
  setTimeout(() => goodbye.hidden = false, 300);
});

document.getElementById("back").addEventListener("click", () => {
  goodbye.hidden = true;
});

document.addEventListener("keydown", event => {
  const step = menuStep(event);
  if (!step || !goodbye.hidden || settings.open || starting) return;
  event.preventDefault();
  const current = buttons.indexOf(document.activeElement);
  const next = current < 0 ? 0 : (current + step + buttons.length) % buttons.length;
  buttons[next].focus();
  blip(440);
});

// Undo the fade when the player returns with the Back button
window.addEventListener("pageshow",event=>{
  stage.classList.remove("leaving");
  if(event.persisted && !starting){
    campScreen.hide();
    audio?.resume();
    startMusic();
  }
});

