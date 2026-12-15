import {song,cue,sound,volume} from "./game-sound.js";
import {bindings, gameCode, setupKeyboard} from "./game-controls.js";
import {initDeathMenu} from "./death-menu.js";
import * as fighters from "./fighters.js";
const encounter=parent!==window && new URLSearchParams(location.search).get("encounter")==="1";
const runParams=new URLSearchParams(location.search);
const startHP=encounter?Number(runParams.get("hp"))||100:100;
const lives=encounter?Number(runParams.get("lp"))||0:0;
import {FightEffects} from "./fight-effects.js";
const fx=new FightEffects();
fx.muted=new URLSearchParams(location.search).get("muted")==="1";
sound(!fx.muted);
try{fx.level=Number(localStorage.getItem("department.sfxVolume")??100)/100; volume(fx.level)}catch{}
function battleMusic(){
  song({LINUS:"linus",AKASHA:"akasha","AL-KHAWARIZMI":"algorithms"}[boss.name],.26);
}

const ctx = document.querySelector("canvas").getContext("2d",{alpha:false});
import {bosses} from "./rivals.js";
const requestedBoss=new URLSearchParams(location.search).get("boss");
let boss=bosses.find(b=>b.name===requestedBoss)||bosses[1];
const roster = [
  ["abdesamed-new","CORAZON","#87edff"],
  ["manar","ASTRAEA","#ff89aa"],
  ["yasser","AZEAL","#ffcf68"],
  ["anaghim","MEL","#ca95ff"]
].map(([id,name,color])=>({id,name,color,home:260}));
const team=[roster.find(p=>p.id===new URLSearchParams(location.search).get("hero"))||roster[0]];
let loaded=false;
let intro=0;
let last=0,accumulator=0;
const introLength=matchMedia("(prefers-reduced-motion: reduce)").matches?1.1:2.1;
const attempts=Number(runParams.get("ec"))||0;
const keys = new Set();
setupKeyboard(keys);
const bolts = [];
const floor = 598, maxHP = 1400;
let active, hp, state, time, bossTime, flash;

function leave(outcome="retreat"){
  if(encounter)parent.postMessage({type:"encounter-end",boss:boss.name,outcome,hp:active?.hp,dodges:fx.dodges||0},location.origin);
  else location.assign("menu/index.html");
}
function restartAfterLoss(){
  if(encounter)return leave("defeat");
  reset();
  battleMusic();
  state="";
}
function returnToMenu(){
  song("");
  window.top.location.replace(new URL("menu/index.html",location.href).href);
}
const death=initDeathMenu(fx,restartAfterLoss,returnToMenu);
function reset(){
  song("");
  death.hide();
  team.forEach(p=>Object.assign(p,{x:p.home,hp:startHP,z:0,v:0,cool:0,hit:0,walking:false,shot:0,heal:0,crown:0,dream:0}));
  active=team[0];
  hp=maxHP;
  state=encounter?"":"Ready";
  accumulator=0;
  intro=encounter?introLength:0;
  time=bossTime=flash=0;
  boss.reset();
  fx.reset();
  bolts.length=0;
  keys.clear();
  updateTouchLabels();
}
reset();
const battlePause=document.getElementById("battle-pause");
const retreat=document.getElementById("leave-fight");
if(!encounter)retreat.textContent="Main menu";
function pauseFight(){
  if(!loaded || state)return;
  keys.clear();
  state="Paused";
  battlePause.showModal();
}
function resumeFight(){
  if(state!=="Paused")return;
  battlePause.close();
  state="";
  last=performance.now();
  accumulator=0;
}
battlePause.oncancel=e=>{e.preventDefault();resumeFight()};
document.getElementById("continue-fight").onclick=resumeFight;
retreat.onclick=()=>leave();
addEventListener("keydown",e=>{
  const k=gameCode(e);
  if(encounter && (state==="Victory"||state==="Life lost"))return;
  if((k==="Escape" || k==="KeyP") && loaded && (!state || state==="Paused")){
    e.preventDefault();
    if(!e.repeat)state==="Paused"?resumeFight():pauseFight();
    return;
  }
  if(state==="Paused")return;
  if(k==="Escape" && !encounter && (state==="Ready" || state==="Victory" || !loaded)){leave();return;}
  if(!loaded)return;
  if(state==="Defeat"){
    if(k==="Space")e.preventDefault();
    if(e.repeat)e.preventDefault();
    else death.key(e,k);
    return;
  }
  if(e.repeat)return;
  if(state==="Ready" && ["ArrowLeft","ArrowRight","KeyB"].includes(k)){
    const step=k==="ArrowLeft"?-1:1;
    boss=bosses[(bosses.indexOf(boss)+step+bosses.length)%bosses.length];
    reset();
    return;
  }
  const choice=roster[Number(k.startsWith("Digit") ? k.slice(5) : e.key)-1];
  if(state==="Ready" && choice){
    team[0]=choice;
    reset();
    return;
  }
  fx.input(k);
  if(k==="KeyM")sound(!fx.muted);
  if(!encounter && k==="KeyR") reset();

  if(state==="Ready" && ["Space","Enter","KeyJ"].includes(k)){state="";intro=introLength;battleMusic();return}
  if(intro>0){
    // Keep held movement/attack keys through the title without firing skills early.
    if(["KeyA","KeyD","ArrowRight","ArrowLeft","Space","KeyJ"].includes(k))keys.add(k);
    return;
  }
  if(state) return;
  keys.add(k);
  triggerFightAction(k);
});
function triggerFightAction(k){
  if(k==="KeyQ" || k==="KeyE") {
    if(!(k==="KeyQ"?active.crown:active.dream)){
      const magic={"abdesamed-new":"ice",manar:k==="KeyE"?"heal":"bloom",yasser:"shock",anaghim:"spell"};
      cue(magic[active.id],.3,k==="KeyQ"?1.12:.87);
    }
    const before=team.map(a=>a.hp);
    fighters.skill(active,k,team,bolts,fx,floor);
    team.forEach((a,idx)=>{
      const gained=a.hp-before[idx];
      if(gained>0) fx.popup("+"+gained,a.x,floor-a.z-210,"#96ffb5",1.05);
    });
  }
  if(["KeyW","ArrowUp","KeyK"].includes(k) && !active.z) active.v=790;
  if(k==="Space" || k==="KeyJ") cast(active);
}
const clearTouchFight=()=>document.querySelectorAll("#touch-fight button.active").forEach(b=>b.classList.remove("active"));
document.querySelectorAll("#touch-fight [data-key]").forEach(btn=>{
  const k=btn.dataset.key;
  const release=()=>{keys.delete(k);btn.classList.remove("active");};
  btn.addEventListener("pointerdown",e=>{
    e.preventDefault();
    if(!loaded)return;
    if(state==="Ready" && k==="Space"){state="";intro=introLength;battleMusic();return;}
    if(state)return;
    btn.setPointerCapture?.(e.pointerId);
    keys.add(k);btn.classList.add("active");
    if(intro<=0)triggerFightAction(k);
  });
  btn.addEventListener("pointerup",release);
  btn.addEventListener("pointercancel",release);
});
document.querySelector("#touch-fight [data-action='pause']")?.addEventListener("pointerdown",e=>{
  e.preventDefault();
  if(!loaded)return;
  if(state==="Paused")resumeFight();
  else pauseFight();
});
function updateTouchLabels(){
  const qBtn = document.querySelector("#touch-fight [data-key='KeyQ'] .tf-label");
  const eBtn = document.querySelector("#touch-fight [data-key='KeyE'] .tf-label");
  if(qBtn && active?.skills) qBtn.textContent = active.skills[0];
  if(eBtn && active?.skills) eBtn.textContent = active.skills[1];
}

const joystick = document.getElementById("touch-joystick");
const joyBall = joystick?.querySelector(".joy-ball");
if(joystick && joyBall){
  let joyId = null;
  const rect = () => joystick.getBoundingClientRect();
  joystick.addEventListener("pointerdown", e => {
    e.preventDefault();
    if(!loaded || state) return;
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
    keys.delete("ArrowLeft");
    keys.delete("ArrowRight");
    keys.delete("ArrowUp");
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

    if(dx < -12){
      keys.add("ArrowLeft");
      keys.delete("ArrowRight");
    } else if(dx > 12){
      keys.add("ArrowRight");
      keys.delete("ArrowLeft");
    } else {
      keys.delete("ArrowLeft");
      keys.delete("ArrowRight");
    }

    if(dy < -18){
      keys.add("ArrowUp");
    } else {
      keys.delete("ArrowUp");
    }
  }
}
addEventListener("keyup",e=>keys.delete(gameCode(e)));
addEventListener("blur",()=>{keys.clear(); clearTouchFight(); pauseFight();});

function cast(p){
  if(p.cool>0 || p.crown>7.5 || p.dream>5.55) return;
  p.cool=.36;
  p.shot=.36;
  const snow=p.id==="abdesamed-new";
  const origin=p.x+86;
  bolts.push({id:p.id,x:origin,origin,snow,y:floor-p.z-185,color:p.color,damage:22});
}
function update(dt){
  time+=dt;
  flash-=dt;
  const charging=boss.marks.length;
  for(const p of team) fighters.tick(p,dt,bolts,floor);
  const frost=active.hp && active.id==="abdesamed-new" ? active : null;
  const speed=frost?.crown>6.6?0:frost?.dream>3?.55:1;
  boss.push=active.hp
    ? (active.id==="yasser" && active.crown>7.25 ? 52*Math.sin((8-active.crown)*Math.PI/.75)
      : active.id==="anaghim" && active.dream>3 ? 27*Math.min(1,(6-active.dream)*4,(active.dream-3)*4) : 0)
    : 0;
  bossTime+=dt*speed;
  boss.update(dt*speed,active,team,hp<maxHP/2,dt);
  if(!charging && boss.marks.length) fx.telegraphCue(boss);
  if(active.hp){
    const p=active;
    p.cool-=dt;
    p.hit-=dt;
    const dir=Number(keys.has("ArrowRight")||keys.has("KeyD"))-Number(keys.has("ArrowLeft")||keys.has("KeyA"));
    p.walking=!!dir;
    p.x=Math.max(165,Math.min(864,p.x+dir*340*dt));
    p.v-=1750*dt;
    p.z=Math.max(0,p.z+p.v*dt);
    if(!p.z) p.v=0;
    if(keys.has("Space") || keys.has("KeyJ")) cast(p);
    const damage=boss.damage(p);
    if(damage){
      p.hp=Math.max(0,p.hp-damage);
      p.hit=.32;
      fx.popup("-"+damage,p.x,floor-p.z-200,"#ff708c",1.05);
    }
  }
  if(boss.delay<=0){
    cue(boss.name==="LINUS"?"shock":"warp",.18,boss.name==="AKASHA"?.65:1.3);
    fx.strike(boss,active);
    boss.release(hp<maxHP/2);
    if(!active.hp){
      state="Defeat";
      keys.clear();
      song("");cue("warp",.36,.55);
      if(lives>0){
        state="Life lost";
        setTimeout(()=>leave("defeat"),1800);
      }else death.show(boss);
      return;
    }
  }
  for(let i=bolts.length-1;i>=0;i--){
    const b=bolts[i];
    if(b.wait>0){b.wait-=dt;continue;}
    b.x+=920*dt;
    if(b.x>=989){
      hp=Math.max(0,hp-b.damage);
      flash=.07;
      boss.hit(b);
      fx.popup("-"+b.damage,989+(Math.sin(time*31+i)*26),b.y-20,b.damage>=30?"#ffe480":b.color,b.damage>=30?1.2:0.92);
      bolts.splice(i,1);
      if(b.damage>8) fx.tone(320,90,.13,.23,0,"triangle");
      if(!hp){
        state="Victory";
        bolts.length=0;
        keys.clear();
        song("");cue("heal",.36);
        if(encounter)setTimeout(()=>leave("victory"),1500);
        fx.impact(1,"#ffdb85");
        fx.tone(330,660,.8,.35,.16);
        break;
      }
    }
  }
}
const gold="#ffe1a6";
function box(x,y,w,h,color){
  ctx.fillStyle=color;
  ctx.fillRect(x,y,w,h);
}
function label(str,x,y,size,color=gold){
  ctx.textAlign="center";
  ctx.font="bold "+size+"px Georgia";
  ctx.fillStyle=color;
  ctx.lineWidth=3.5;ctx.lineJoin="round";ctx.strokeStyle="#160c24";
  ctx.strokeText(str,x,y);ctx.fillText(str,x,y);
}
function oval(x,y,w,h,color){
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
  ctx.fill();
}
function bar(x,y,w,value,color){
  box(x-2,y-2,w+4,12,"#150c24");
  box(x,y,w,8,"#39233b");
  box(x,y,w*value,8,color);
  box(x,y,w*value,2,"#ffffff70");
  for(const edge of [x,x+w]){
    ctx.save();ctx.translate(edge,y+4);ctx.rotate(Math.PI/4);
    box(-4,-4,8,8,gold);ctx.restore();
  }
}
function draw(){
  fx.begin(ctx,boss);
  const frozen=hp>0 && active.hp>0 && active.id==="abdesamed-new" && active.crown>6.6;
  boss.draw(ctx,state==="Ready" && fx.motion?fx.clock:bossTime,floor,hp/maxHP,flash,frozen);
  if(hp && active.hp) fighters.field(ctx,active,time,floor);
  oval(active.x,floor,67,14,active.color);
  ctx.save();
  if(active.hit>0)ctx.globalAlpha=.66+.34*Math.abs(Math.cos(active.hit*26));
  fighters.hero(ctx,active,state==="Ready" && fx.motion?fx.clock:time,floor,fx.motion);
  ctx.restore();
  for(const b of bolts) fighters.missile(ctx,b,time);
  fx.end(ctx,active.hp<=25);
  if(intro>0 && !state){
    ctx.save();
    ctx.globalAlpha=Math.min(1,intro/.52,(introLength-intro)/.22);
    label(boss.name,640,105,54);
    ctx.restore();
    return;
  }
  ctx.save();
  if(!state)ctx.globalAlpha=Math.min(1,time*4);
  label(active.name,118,44,24,active.color);
  bar(42,59,340,active.hp/100,active.color);
  label("HP "+active.hp,249,43,19,"#fff0ce");
  if(encounter){
    label("EC "+attempts,317,43,17,"#a6e6ff");
    label("LP "+lives,370,43,17,gold);
  }
  label(boss.name,1070,44,24);
  bar(900,59,340,hp/maxHP,"#ef476c");
  if(state==="Ready")label("<   LEFT / RIGHT   Change Boss   >",1070,94,16);
  else if(fx.rage)label("PHASE II",1070,94,17,"#ff91ad");
  for(const [i,key,cd] of [[0,bindings.skill,active.crown],[1,"E",active.dream]]){
    const x=56+i*240;
    oval(x,673,20,20,"#190d2bce");
    ctx.strokeStyle=cd?"#b198ac":active.color;ctx.lineWidth=2;ctx.stroke();
    label(key,x,680,21,cd?"#c6b7cf":gold);
    ctx.textAlign="left";
    const text=active.skills[i]+(cd>0?"  "+Math.ceil(cd)+"s":"");
    ctx.font="bold 18px Georgia";ctx.strokeStyle="#160c24";ctx.lineWidth=3;
    ctx.strokeText(text,x+30,679);ctx.fillStyle=cd>0?"#dfcde9":"#fff1d2";ctx.fillText(text,x+30,679);
  }
  label("ESC   Pause",1177,679,18);
  ctx.restore();
  if(fx.notice>0 && !state){
    ctx.save();
    ctx.globalAlpha=Math.min(1,fx.notice*5);
    box(431,212,418,42,"#10091dee");
    label(fx.message,640,241,23);
    ctx.restore();
  }
  if(state && state!=="Defeat" && state!=="Paused"){
    box(0,138,1280,104,"#12091fe8");
    if(state==="Ready"){
      roster.forEach((p,i)=>label((i+1)+"  "+p.name,268+i*248,181,25,active===p?p.color:"#a59ab5"));
    }else label(state,640,184,40);
    label(state==="Life lost"?"LP remaining "+(lives-1)+"    Returning to campus...":encounter && state==="Victory"?"Returning to the department...":state==="Ready"?"SPACE to fight     ·     1–4 Change Hero":"R to retry  ·  ESC for menu",640,222,22,"white");
  }
}
// Keep physics independent of the monitor refresh rate. Bound catch-up after a stall.
const step=1/120;
function frame(now){
  const elapsed=last?Math.max(0,Math.min(.1,(now-last)/1000)):0;
  last=now;
  if(state!=="Paused" && state!=="Defeat" && state!=="Life lost"){
    accumulator+=elapsed;
    while(accumulator>=step){
      accumulator-=step;
      fx.tick(step,!state && !intro,hp/maxHP,active.hp);
      if(state==="Victory"){
        boss.fall+=step;
        boss.advanceHits(step);
      }else if(!state){
        if(intro>0)intro=Math.max(0,intro-step);
        else if(!fx.stop)update(step);
      }
    }
    if(state!=="Defeat")draw();
  }
  requestAnimationFrame(frame);
}
async function loadArena(b){
  const folder="bosses";
  b.backdrop=new Image();
  b.backdrop.src=folder+"/"+b.name+"_background.png";
  await Promise.all([b.ready,b.backdrop.decode()]);
}
try{
  const arenas=encounter?[boss]:bosses;
  const heroes=encounter?team:roster;
  await Promise.all([...arenas.map(loadArena),...heroes.map(async p=>{p.pack=await fighters.load(p);})]);
  campScreen.hide();
  loaded=true;
  if(encounter)battleMusic();
  document.querySelector("p").remove();
  requestAnimationFrame(frame);
}catch(error){
  campScreen.hide();
  document.querySelector("p").hidden=false;
  document.querySelector("p").textContent="Arena could not load. Press Esc for menu.";
  if(encounter)leave("error");
  console.error(error);
}
