// Only the current arena is retained. Compose the static layers once, including
// overscan for screen shake, instead of rescaling and shading the artwork per frame.
let arena, previousBackdrop, previousRage;
function arenaLayer(backdrop,rage){
  if(backdrop===previousBackdrop && rage===previousRage)return arena;
  if(!arena){
    arena=document.createElement("canvas");
    arena.width=1312; arena.height=752;
  }
  const c=arena.getContext("2d",{alpha:false});
  const scale=Math.max(arena.width/backdrop.width,arena.height/backdrop.height);
  const w=backdrop.width*scale,h=backdrop.height*scale;
  c.drawImage(backdrop,(arena.width-w)/2,(arena.height-h)/2,w,h);
  if(rage){c.fillStyle="#6b002533";c.fillRect(0,0,1312,752)}
  c.fillStyle="#150c2938";c.fillRect(0,0,1312,752);
  const shade=c.createLinearGradient(0,538,0,736);
  shade.addColorStop(0,"#13072000");
  shade.addColorStop(.45,"#170c28ea");
  shade.addColorStop(1,"#090415");
  c.fillStyle=shade;c.fillRect(0,538,1312,214);
  previousBackdrop=backdrop;previousRage=rage;
  return arena;
}

const edges=[];
function vignette(critical){
  const index=Number(critical);
  if(!edges[index]){
    const surface=document.createElement("canvas");
    surface.width=320;surface.height=180;
    const c=surface.getContext("2d");
    const edge=c.createRadialGradient(160,95,74,160,95,173);
    edge.addColorStop(0,"transparent");
    edge.addColorStop(1,critical?"#ff143e":"#b12aff");
    c.fillStyle=edge;
    c.fillRect(0,0,320,180);
    edges[index]=surface;
  }
  return edges[index];
}

export class FightEffects {
  motion=!matchMedia("(prefers-reduced-motion: reduce)").matches;
  muted=false;
  reset(){
    this.age=1;
    this.power=this.stop=this.pulse=this.beat=this.clock=0;
    this.message="";
    this.notice=0;
    this.rage=false;
  }
  input(key){
    if(key==="KeyV") this.motion=!this.motion;
    if(key==="KeyM") this.muted=!this.muted;
    if(!window.AudioContext) return;
    if(!this.audio){
      this.audio=new AudioContext();
      this.master=this.audio.createGain();
      this.master.connect(this.audio.destination);
    }
    this.master.gain.value=this.muted?0:.38*(this.level??1);
    if(this.audio.state==="suspended") this.audio.resume().catch(()=>{});
  }
  tone(start,end,duration,volume,delay=0,wave="sine"){
    if(!this.audio || this.muted) return;
    const a=this.audio, at=a.currentTime+delay;
    const osc=a.createOscillator(), gain=a.createGain();
    osc.type=wave;
    osc.frequency.setValueAtTime(start,at);
    osc.frequency.exponentialRampToValueAtTime(end,at+duration);
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(volume,at+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    osc.connect(gain).connect(this.master);
    osc.start(at);
    osc.stop(at+duration);
  }
  impact(power,color){
    this.age=0;
    this.power=power;
    this.color=color;
    this.stop=this.motion ? .023*power : 0;
    this.tone(155,33,.5,.84*power);
    this.tone(520,48,.19,.32*power,0,"triangle");
  }
  strike(boss,player){
    this.impact([.85,.43,.6,1][boss.index],boss.spell.color);
    const threatened=boss.marks.some(x=>Math.abs(x-player.x)<boss.spell.radius);
    if(threatened && player.z>=boss.spell.height && player.v>0 && player.z<145){
      this.message="PERFECT DODGE";
      this.notice=.73;
      this.tone(720,1250,.32,.26,.06);
    }
  }
  tick(dt,playing,hp,health){
    this.age+=dt;
    this.clock+=dt;
    this.notice-=dt;
    this.stop=Math.max(0,this.stop-dt);
    this.pulse=Math.max(0,this.pulse-3*dt);
    if(!playing) return;
    if(!this.rage && hp<.5){
      this.rage=true;
      this.message="PHASE II   /   ENRAGED";
      this.notice=1.05;
      this.tone(80,260,.9,.38,0,"triangle");
    }
    this.beat-=dt;
    if(this.beat<=0 && (this.rage || health<=25)){
      this.beat=health<=25?.56:.84;
      this.pulse=1;
      this.tone(95,46,.23,.34);
      this.tone(80,42,.18,.22,.14);
    }
  }
  begin(c,boss){
    const strength=this.motion?this.power*Math.max(0,1-this.age/.38)**2:0;
    const charge=this.motion && boss.marks.length?1-boss.delay/boss.spell.windup:0;
    const zoom=1+.038*strength+.019*charge**2;
    c.save();
    c.translate(640+11*strength*Math.sin(119*this.age),360+12*strength*Math.cos(92*this.age));
    c.scale(zoom,zoom);
    c.translate(-640,-360);
    c.drawImage(arenaLayer(boss.backdrop,this.rage),-16,-16);
    if(this.rage){
      if(this.motion){
        c.fillStyle="#ffae67bd";
        for(let i=0;i<52;i++){
          const x=(i*757+this.clock*29)%1280;
          const y=630-(i*197+this.clock*(72+i))%505;
          c.fillRect(x,y,2,3+i%5);
        }
      }
    }
  }
  end(c,critical){
    c.restore();
    if(this.rage || critical){
      c.globalAlpha=(critical?.46:.22)+(this.motion?.17*this.pulse:0);
      c.drawImage(vignette(critical),0,0,1280,720);
      c.globalAlpha=1;
    }
    if(this.motion && this.age<.29){
      const f=this.age/.29;
      c.save();
      
      c.translate(640,390);
      c.strokeStyle=this.color;
      c.globalAlpha=.7*this.power*(1-f);
      c.lineWidth=3;
      c.beginPath();
      for(let i=0;i<65;i++){
        const a=i*2.4,r=.62+.21*Math.sin(i*17)**2+f*.43;
        const x=720*Math.cos(a),y=350*Math.sin(a);
        c.moveTo(x*r,y*r);c.lineTo(x*1.2,y*1.2);
      }
      c.stroke();
      c.restore();
    }
  }
}
