// Keys printed on the keyboard. The rest of the game uses QWERTY action codes.
const layouts = {
  QWERTY: {move: "WASD", left: "A", jump: "W", skill: "Q"},
  AZERTY: {move: "ZQSD", left: "Q", jump: "Z", skill: "A"}
};
const preferenceKey = "department.keyboard";
const detectedKey = "department.detectedKeyboard";
let preference = "auto";
let detected = "QWERTY";
export let bindings = layouts.QWERTY;

// event.code gives the physical position, event.key gives the printed letter.
export function detectLayout({code, key}) {
  const letter = key?.toUpperCase();
  if (code === "Semicolon" && letter === "M") return "AZERTY";
  if (code === "KeyM" && letter === "M") return "QWERTY";
  if (!["KeyW", "KeyA", "KeyQ", "KeyZ"].includes(code)) return;
  if (letter === code[3]) return "QWERTY";
  if (letter === {KeyW:"Z", KeyA:"Q", KeyQ:"A", KeyZ:"W"}[code]) return "AZERTY";
}

export function gameCode(event, layout = preference) {
  const keys = layout === "auto" ? layouts[detectLayout(event) || detected] : layouts[layout];
  const letter = event.key?.toUpperCase();
  if (letter === keys.jump) return "KeyW";
  if (letter === keys.left) return "KeyA";
  if (letter === keys.skill) return "KeyQ";
  if (letter === "W" || letter === "Z") return ""; // Only the configured jump key is active.
  if (/^[A-Z]$/.test(letter)) return "Key" + letter;
  if (event.code === "KeyM" && (letter === "," || letter === "?")) return "";
  return event.code || event.key;
}

export function menuStep(event) {
  return {ArrowUp:-1, KeyW:-1, ArrowDown:1, KeyS:1}[gameCode(event)];
}

export function setupKeyboard(heldKeys) {
  const picker = document.getElementById("keyboard-layout");
  const hints = document.querySelectorAll("[data-key]");
  function refresh() {
    const next = layouts[preference] || layouts[detected];
    bindings = next;
    picker.value = preference;
    picker.options[0].textContent = "Auto (" + detected + ")";
    for (const hint of hints) hint.textContent = bindings[hint.dataset.key];
  }
  function remember(layout) {
    if (!layout || layout === detected) return;
    detected = layout;
    try { sessionStorage.setItem(detectedKey, detected); } catch {}
    refresh();
  }
  function readSettings() {
    try {
      const saved = localStorage.getItem(preferenceKey);
      const next = Object.hasOwn(layouts, saved) ? saved : "auto";
      if (preference !== next) heldKeys?.clear();
      preference = next;
      const last = sessionStorage.getItem(detectedKey);
      if (Object.hasOwn(layouts, last)) detected = last;
    } catch {}
    refresh();
  }
  readSettings();
  picker.addEventListener("change", () => {
    heldKeys?.clear();
    preference = picker.value;
    try { localStorage.setItem(preferenceKey, preference); } catch {}
    refresh();
  });
  // The menu, campus and fights are separate same-origin frames.
  window.addEventListener("storage", event => {
    if (event.key === preferenceKey || event.key === detectedKey) readSettings();
  });
  window.addEventListener("keydown", event => {
    if (!event.repeat) remember(detectLayout(event));
  }, true);
  // Some browsers only expose the layout in the top-level page.
  if (window === window.top && navigator.keyboard?.getLayoutMap) {
    const readLayout = () => navigator.keyboard.getLayoutMap().then(map => {
      remember(detectLayout({code:"KeyW", key:map.get("KeyW")}));
    }).catch(() => {});
    readLayout();
    navigator.keyboard.addEventListener?.("layoutchange", readLayout);
  }
}
