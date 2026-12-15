let level=1, enabled=true, track="", music, gain=0, target=.23, fading;
let loading=false;
const effects=new Map();
function file(name){
  if(name==="graduation")return "game-audio/graduation.wav";
  if(name==="hall")return "inside_map.mp3";
  if(name==="campus")return "outside_map.mp3";
  if(name==="linus")return "LINUS_fight.mp3";
  if(name==="algorithms")return "AL-KHAWARIZMI_fight.mp3";
  if(name==="akasha")return "AKASHA_fight.mp3";
  return "game-audio/"+name+".ogg";
}
function play(audio){
  if(audio && !loading && enabled && !document.hidden && level)audio.play().catch(()=>{});
}
function mix(){
  if(music){
    music.volume=gain*level;
    if(loading || !enabled || document.hidden || !level)music.pause();
  }
  for(const a of effects.values()){
    a.volume=a.scale*level;
    if(loading || !enabled || document.hidden || !level)a.pause();
  }
}
export function approach(distance){
  if(track!=="hall" || fading || !music)return;
  const near=Math.max(0,Math.min(1,(470-distance)/375));
  gain+=(target+.08*near-gain)*.035;
  music.volume=gain*level;
}
function resume(){
  if(music?.paused && track)play(music);
}
export function volume(value){
  level=Math.max(0,Math.min(1,value));
  mix();
  resume();
}
export function sound(on){
  enabled=on;
  mix();
  resume();
}
export function song(name,amount=.23){
  clearInterval(fading);
  track=name;
  target=amount;
  if(!name){
    for(const a of effects.values())a.pause();
    if(!music || music.paused || gain<=.01 || !enabled || !level){
      music?.pause();
      return;
    }
    const fadingOut=music;
    fading=setInterval(()=>{
      gain=Math.max(0,gain-.035);
      fadingOut.volume=gain*level;
      if(gain<=.002){
        clearInterval(fading);
        fading=null;
        if(!track)fadingOut.pause();
      }
    },25);
    return;
  }
  if(music?.dataset.track!==name){
    music?.pause();
    music=new Audio(file(name));
    music.dataset.track=name;
    music.loop=true;
    if(name==="akasha"){
      const clip=music;
      clip.ontimeupdate=()=>{
        if(clip!==music || !Number.isFinite(clip.duration))return;
        clip.volume=gain*level*Math.min(1,Math.max(0,clip.duration-clip.currentTime)/2,clip.currentTime+.02);
      };
    }
    gain=0;
  }
  mix();
  resume();
  fading=setInterval(()=>{
    gain+=Math.sign(target-gain)*Math.min(.012,Math.abs(target-gain));
    mix();
    if(Math.abs(target-gain)<.001){clearInterval(fading);fading=null;}
  },35);
}
export function cue(name,amount=.32,rate=1){
  if(loading || !enabled || !level || document.hidden)return;
  let a=effects.get(name);
  if(!a){
    a=new Audio(file(name));
    effects.set(name,a);
  }
  clearInterval(a.fade);
  a.scale=amount;
  a.volume=amount*level;
  a.currentTime=0;
  a.playbackRate=rate;
  play(a);
  const hold=name==="heal"?1.6:name==="bloom"?1.2:.68;
  a.fade=setInterval(()=>{
    if(a.paused || a.ended){clearInterval(a.fade);return}
    if(a.currentTime/rate<hold)return;
    a.scale*=.84;
    a.volume=a.scale*level;
    if(a.scale<.003){
      a.pause();
      clearInterval(a.fade);
    }
  },40);
}
if(typeof document!=="undefined")document.addEventListener("visibilitychange",()=>{mix();resume()});
if(typeof window!=="undefined")window.addEventListener("camp-load",e=>{loading=e.detail;mix();resume()});
if(typeof window!=="undefined")for(const event of ["keydown","pointerdown"])addEventListener(event,resume);
