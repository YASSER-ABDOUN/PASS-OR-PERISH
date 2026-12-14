import {cue} from "./game-sound.js";
import {bindings} from "./game-controls.js";

// Each line carries its own lighting and sound cue as the conversation grows.
const lines = [
  ["Stern, alert", "Halt! Where do you think you're going?", "", "shock"],
  ["Confused", "I'm looking for my friend. He came here last night, but he never returned."],
  ["Suspicious", "Another one... They all come looking for someone. None of them come back."],
  ["Worried", "What happened to them? What's inside?"],
  ["Serious", "Three curses took control of this department. Everyone who enters becomes their prisoner.", "danger", "warp"],
  ["Shocked", "Curses?! What are you talking about?", "", "shock"],
  ["Grim", "They were born from the darkest feelings of three professors. Now, they hunt students who cannot survive their trials.", "danger"],
  ["Curious", "But how am I supposed to fight them?"],
  ["Mysterious", "The aura surrounding this department grants magical abilities to those who approach it. You may have powers you never knew existed.", "magic", "bloom"],
  ["Surprised", "So... I can use magic?"],
  ["Serious", () => "Yes. Pass a professor's exam to break their curse. If you have to fight, press Space to attack. Cast spells with " + bindings.skill + " or E.", "magic"],
  ["Nervous", "Wait... what if I forget the keys when I'm in there?"],
  ["Reassuring", "Once we're done talking, press Esc to pause. Open Options, then Controls to check the keys for exploring and fighting."],
  ["Curious", "Can I change the keyboard layout there, too?"],
  ["Guiding", "Yes. In Options, leave Keyboard on Auto or choose AZERTY or QWERTY. You can also adjust the volume and camera zoom."],
  ["Determined", "Got it. I'm going in to find my friend!"],
  ["Warning", "Foolish kid... Once you enter, there's no turning back.", "danger", "warp"],
  ["Confident", "Then I'll just have to survive."],
  ["Dark, mysterious", "Very well... Welcome to the Department of Computer Science, where students either PASS... OR PERISH.", "danger", "shock"]
];
const highlights=/(Three curses|magical abilities|no turning back|PASS\.\.\.|OR PERISH\.|\b(?:Space|Esc|Q|A|E|Options|Controls|Keyboard|Auto|AZERTY|QWERTY)\b)/;

export function talkToGuard(hero, name, done) {
  const dialog=document.createElement("dialog");
  dialog.id="guard-talk";
  dialog.setAttribute("aria-label","The Department Guard");
  dialog.innerHTML=`
    <div class="gt-place">Computer Science Department Entrance</div>
    <section>
      <div class="gt-face gt-guard"><img src="guide_idle/frame_00.png" alt=""></div>
      <div class="gt-body">
        <header><strong></strong><i></i><small></small></header>
        <p aria-hidden="true"></p><span class="gt-read" aria-live="polite"></span>
        <footer><button class="menu-button gt-skip">Skip <kbd>Esc</kbd></button>
          <button class="menu-button gt-next" autofocus><kbd>E</kbd> <b></b> &#x25BE;</button></footer>
      </div>
      <div class="gt-face gt-player"><img alt=""></div>
    </section>`;
  const get=sel=>dialog.querySelector(sel);
  const art=hero==="abdesamed-new"?"corazon":hero;
  const image=get(".gt-player img");
  image.src="menu/select/assets/hero-"+art+".png";
  image.style.left=({corazon:-80,manar:-75,yasser:-74,anaghim:-69})[art]+"%";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const text=get("p");
  let index=0, timer, count, sentence, parts;
  function reveal(n){
    count=n;
    const current=sentence.slice(0,n);
    text.replaceChildren();
    let remaining=n;
    for(const [i,part] of parts.entries()){
      if(remaining<=0)break;
      if(!part)continue;
      const piece=document.createElement(i%2===0?"span":/^(Space|Esc|Q|A|E)$/.test(part)?"kbd":"em");
      piece.textContent=part.slice(0,remaining);
      text.append(piece);
      remaining-=part.length;
    }
    if(n===sentence.length){
      get("b").textContent=index===lines.length-1?"Finish":"Next";
      dialog.classList.add("ready");
      return;
    }
    const delay=current.endsWith("...")?390:/[!?.,]$/.test(current)?105:24;
    timer=setTimeout(()=>reveal(n+1),delay);
  }
  function show(){
    const player=index%2===1;
    const [mood,line,tone="",effect]=lines[index];
    sentence=typeof line==="function"?line():line;
    parts=sentence.split(highlights);
    dialog.className=player?"speaking-player":"speaking-guard";
    dialog.dataset.tone=tone;
    get("strong").textContent=player?name:"GUARD";
    get("i").textContent=mood;
    get("small").textContent=String(index+1).padStart(2,"0")+" / "+lines.length;
    get(".gt-read").textContent=get("strong").textContent+". "+sentence;
    get("b").textContent="Reveal";
    if(effect==="shock"){
      cue("shock",.12,.82);
      if(!reduced)get("section").animate([0,-5,4,-2,0].map(x=>({transform:"translateX("+x+"px)"})),230);
    }
    if(effect==="bloom")cue("bloom",.21);
    if(effect==="warp")cue("warp",.14,.8);
    reveal(reduced?sentence.length:1);
  }
  function close(){
    clearTimeout(timer);
    dialog.close();
    dialog.remove();
    done();
  }
  function next(){
    clearTimeout(timer);
    if(count<sentence.length)return reveal(sentence.length);
    if(++index===lines.length)return close();
    show();
  }
  get(".gt-skip").onclick=close;
  get(".gt-next").onclick=next;
  dialog.addEventListener("click",e=>{if(!e.target.closest("button") && e.target!==dialog)next()});
  dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onkeydown=e=>{
    e.stopPropagation();
    if(e.key.toLowerCase()==="e" || (["Enter"," "].includes(e.key) && !e.target.closest(".gt-skip"))){
      e.preventDefault();
      if(!e.repeat)next();
    }
  };
  document.body.append(dialog);
  dialog.showModal();
  show();
}
