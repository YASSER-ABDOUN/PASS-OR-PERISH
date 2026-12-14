export function installBookOptions(pause, steps) {
  const menu = pause.querySelector(".pause-screen");
  const book = pause.querySelector(".options-book");
  const opener = menu.querySelector("#book-options");
  const slider = book.querySelector("#book-sfx");
  const value = book.querySelector("#book-sfx-value");
  const storageKey = "department.sfxVolume";


  function updateVolume() {
    value.textContent = slider.value + "%";
    steps.setVolume(Number(slider.value) / 100);
  }

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) slider.value = saved;
  } catch {}
  updateVolume();
  slider.addEventListener("input", () => {
    updateVolume();
    try { localStorage.setItem(storageKey, slider.value); } catch {}
  });

  const controls=book.querySelector("details");
  opener.onclick=()=>{
    menu.hidden=true;
    book.hidden=false;
    slider.focus();
  };
  function back(){
    if(book.hidden)return false;
    if(controls.open){
      controls.open=false;
      controls.querySelector("summary").focus();
      return true;
    }
    book.hidden=true;
    menu.hidden=false;
    opener.focus();
    return true;
  }
  book.querySelector("#options-back").onclick=()=>{controls.open=false;back()};
  pause.addEventListener("cancel",event=>{if(back())event.preventDefault()});
  return back;
}
