import {song,cue,sound,volume} from "./game-sound.js";
import {bindings, gameCode, setupKeyboard} from "./game-controls.js";
import {initDeathMenu} from "./death-menu.js";
import * as fighters from "./fighters.js";
const encounter=parent!==window && new URLSearchParams(location.search).get("encounter")==="1";
const runParams=new URLSearchParams(location.search);
const startHP=encounter?Number(runParams.get("hp"))||100:100;
const lives=encounter?Number(runParams.get("lp"))||0:0;
const solo=encounter || new URLSearchParams(location.search).get("mode")!=="team";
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
].map(([id,name,color],i)=>({id,name,color,home:solo?260:120+i*188}));
const team=solo?[roster.find(p=>p.id===new URLSearchParams(location.search).get("hero"))||roster[0]]:roster;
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
  if(encounter)parent.postMessage({type:"encounter-end",boss:boss.name,outcome,hp:active?.hp},location.origin);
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
  team.forEach((p,i)=>Object.assign(p,{x:p.home,hp:startHP,z:0,v:0,cool:i*.23,hit:0,walking:false,shot:0,heal:0,crown:0,dream:0}));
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
  if(state==="Ready" && solo && choice){
    team[0]=choice;
    reset();
    return;
  }
  if(k==="KeyT" && state==="Ready"){
    location.assign("side-fight.html?boss="+boss.name+"&hero="+active.id+(solo?"&mode=team":""));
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
  if(k==="KeyQ" || k==="KeyE") {
    if(!(k==="KeyQ"?active.crown:active.dream)){
      const magic={"abdesamed-new":"ice",manar:k==="KeyE"?"heal":"bloom",yasser:"shock",anaghim:"spell"};
      cue(magic[active.id],.3,k==="KeyQ"?1.12:.87);
    }
    fighters.skill(active,k,team,bolts,fx,floor);
  }

  if(["KeyW","ArrowUp","KeyK"].includes(k) && !active.z) active.v=790;
  if(k==="Space" || k==="KeyJ") cast(active);
});
addEventListener("keyup",e=>keys.delete(gameCode(e)));
addEventListener("blur",()=>{keys.clear(); pauseFight();});

function cast(p){
  if(p.cool>0 || p.crown>7.5 || p.dream>5.55) return;
  p.cool=p===active?.36:1.42;
  p.shot=.36;
  const snow=p.id==="abdesamed-new";
  const origin=p.x+86;
  bolts.push({id:p.id,x:origin,origin,snow,y:floor-p.z-185,color:p.color,damage:p===active?22:8});
}
function update(dt){
  time+=dt;
  flash-=dt;
  const charging=boss.marks.length;
  for(const p of team) fighters.tick(p,dt,bolts,floor);
  const frost=team.find(p=>p.hp && p.id==="abdesamed-new");
  const speed=frost?.crown>6.6?0:frost?.dream>3?.55:1;
  boss.push=team.reduce((sum,p)=>{
    if(!p.hp)return sum;
    if(p.id==="yasser" && p.crown>7.25)return sum+52*Math.sin((8-p.crown)*Math.PI/.75);
    if(p.id==="anaghim" && p.dream>3)return sum+27*Math.min(1,(6-p.dream)*4,(p.dream-3)*4);
    return sum;
  },0);
  bossTime+=dt*speed;
  boss.update(dt*speed,active,team,hp<maxHP/2,dt);
  if(!charging && boss.marks.length) fx.tone(135,530,boss.spell.windup,.18,0,"triangle");
  for(const p of team){
    if(!p.hp) continue;
    p.cool-=dt;
    p.hit-=dt;
    const dir=p===active
      ? Number(keys.has("ArrowRight")||keys.has("KeyD"))-Number(keys.has("ArrowLeft")||keys.has("KeyA"))
      : Math.abs(p.home-p.x)>6?Math.sign(p.home-p.x):0;
    p.walking=!!dir;
    p.x=Math.max(solo?165:74,Math.min(864,p.x+dir*340*dt));
    p.v-=1750*dt;
    p.z=Math.max(0,p.z+p.v*dt);
    if(!p.z) p.v=0;
    if(p!==active || keys.has("Space") || keys.has("KeyJ")) cast(p);
    const damage=boss.damage(p);
    if(damage){
      p.hp=Math.max(0,p.hp-damage);
      p.hit=.32;
    }
  }
  if(boss.delay<=0){
    cue(boss.name==="LINUS"?"shock":"warp",.18,boss.name==="AKASHA"?.65:1.3);
    fx.strike(boss,active);
    boss.release(hp<maxHP/2);
    if(!active.hp) active=team.find(p=>p.hp) || active;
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
  const frozen=hp>0 && team.some(p=>p.hp && p.id==="abdesamed-new" && p.crown>6.6);
  boss.draw(ctx,state==="Ready" && fx.motion?fx.clock:bossTime,floor,hp/maxHP,flash,frozen);
  if(hp) for(const p of team) if(p.hp) fighters.field(ctx,p,time,floor);
  for(const p of [...team.filter(p=>p!==active),active]){
    if(!p.hp && !solo) continue;
    oval(p.x,floor,67,14,p===active?p.color:"#070419aa");
    ctx.save();
    if(p.hit>0)ctx.globalAlpha=.66+.34*Math.abs(Math.cos(p.hit*26));
    fighters.hero(ctx,p,state==="Ready" && fx.motion?fx.clock:time,floor,fx.motion);
    ctx.restore();
    if(!solo && p===active) label("▼",p.x,floor-p.z-292,24,p.color);
  }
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
  if(solo){
    label(active.name,118,44,24,active.color);
    bar(42,59,340,active.hp/100,active.color);
    label("HP "+active.hp,249,43,19,"#fff0ce");
    if(encounter){
      label("EC "+attempts,317,43,17,"#a6e6ff");
      label("LP "+lives,370,43,17,gold);
    }
  }else team.forEach((p,i)=>{
    const x=30+i*140;
    label(p.name,x+60,44,19,p===active?gold:"#cdc2df");
    bar(x,59,120,p.hp/100,p.color);
  });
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
    if(solo && state==="Ready"){
      roster.forEach((p,i)=>label((i+1)+"  "+p.name,268+i*248,181,25,active===p?p.color:"#a59ab5"));
    }else label(state,640,184,40);
    label(state==="Life lost"?"LP remaining "+(lives-1)+"    Returning to campus...":encounter && state==="Victory"?"Returning to the department...":state==="Ready"?"SPACE to fight     |     T for "+(solo?"Team Mode":"Solo Mode"):"R to retry  ·  ESC for menu",640,222,22,"white");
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
