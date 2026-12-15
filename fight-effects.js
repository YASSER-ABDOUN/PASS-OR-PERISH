function drawElectricArc(c,x1,y1,x2,y2,seed,t,intensity){
  const steps=6;
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1;
  const nx=-dy/len,ny=dx/len;
  const pts=[[x1,y1]];
  for(let i=1;i<steps;i++){
    const u=i/steps;
    const jitter=(Math.sin(t*48+seed*13+i*7.1)+Math.cos(t*31+seed*5+i*3.7))*9*intensity;
    pts.push([x1+dx*u+nx*jitter,y1+dy*u+ny*jitter]);
  }
  pts.push([x2,y2]);
  c.save();
  c.lineCap="round";
  c.lineJoin="round";
  c.globalCompositeOperation="screen";
  c.strokeStyle="rgba(56, 224, 255, .58)";
  c.lineWidth=4.5;
  c.beginPath();
  pts.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));
  c.stroke();
  c.strokeStyle="#eaffff";
  c.lineWidth=1.5;
  c.stroke();
  // Endpoint spark flash.
  c.fillStyle="#b8fbff";
  for(const [ex,ey] of [[x1,y1],[x2,y2]]){
    c.beginPath();c.arc(ex,ey,3.2,0,Math.PI*2);c.fill();
  }
  c.restore();
}

function drawLinusArena(c,t,rage,motion){
  const arcs=[
    [110,210,240,232],[240,232,464,305],[238,410,308,415],
    [464,305,610,415],[834,235,872,412],[872,412,1002,428],
    [1002,428,1072,246],[1072,246,1222,348],[1072,246,1192,218]
  ];
  // Active electric arcs crackling between floating screens and desk computers.
  arcs.forEach(([x1,y1,x2,y2],i)=>{
    const cycle=(t*(rage?1.65:1.1)+i*.47)%2.2;
    if(motion && cycle<.32){
      const fade=Math.sin((cycle/.32)*Math.PI);
      drawElectricArc(c,x1,y1,x2,y2,i+1,t,fade*(rage?1.25:.95));
    }else if(!motion && i%3===0){
      drawElectricArc(c,x1,y1,x2,y2,i+1,0,.6);
    }
  });
  // Blinking server rack LEDs on the left rack tower.
  c.save();
  for(let i=0;i<18;i++){
    const blink=motion?Math.sin(t*(5+i%4)+i*2.3):0;
    if(blink>-.1){
      const x=26+(i%3)*24+(i>9?46:0);
      const y=262+Math.floor(i/3)*38+(i%2)*9;
      c.fillStyle=rage&&i%5===0?"#ff6384":i%2?"#63f5ff":"#99b8ff";
      c.globalAlpha=.45+.45*Math.max(0,blink);
      c.fillRect(x,y,4,2);
    }
  }
  c.restore();
  // Monitor scanline sweeps and glowing screen pulses.
  const screens=[[110,210,84,56],[240,232,74,52],[464,305,66,46],[238,408,68,46],
    [610,412,62,42],[834,235,82,56],[872,408,68,46],[1002,426,76,62],[1072,245,78,52],[1222,348,82,66]];
  c.save();
  c.globalCompositeOperation="screen";
  for(const [i,[sx,sy,sw,sh]] of screens.entries()){
    const pulse=motion?.08+.07*Math.sin(t*3.2+i*1.7):.08;
    c.fillStyle=`rgba(72, 218, 255, ${pulse.toFixed(3)})`;
    c.fillRect(sx-sw/2,sy-sh/2,sw,sh);
    if(motion){
      const scanY=sy-sh/2+((t*38+i*19)%sh);
      c.fillStyle="rgba(190, 252, 255, .28)";
      c.fillRect(sx-sw/2+4,scanY,sw-8,2);
    }
  }
  // Overhead cable sparks and wall lamp flicker.
  if(motion){
    for(let i=0;i<10;i++){
      const phase=(t*1.4+i*.63)%1.8;
      if(phase<.45){
        const u=phase/.45;
        const sx=140+i*112+Math.sin(i*4)*22;
        const sy=88+(i%3)*28+u*75;
        c.fillStyle=u<.5?"#ffffff":"#54eeff";
        c.globalAlpha=1-u;
        c.fillRect(sx,sy,2.5,2.5);
      }
    }
  }
  for(const [lx,ly] of [[512,244],[768,244],[1147,268]]){
    const a=motion?.18+.06*Math.sin(t*14+lx):.18;
    const g=c.createRadialGradient(lx,ly,2,lx,ly,54);
    g.addColorStop(0,`rgba(255, 224, 152, ${a.toFixed(3)})`);
    g.addColorStop(1,"rgba(255, 224, 152, 0)");
    c.globalAlpha=1;
    c.fillStyle=g;
    c.fillRect(lx-54,ly-54,108,108);
  }
  c.restore();
}

function drawAlKhawarizmiArena(c,t,rage,motion){
  // Warm flickering wall lanterns.
  c.save();
  c.globalCompositeOperation="screen";
  for(const [lx,ly] of [[38,200],[214,238],[458,232],[821,232],[1064,238],[1241,200]]){
    const flicker=motion?.24+.07*Math.sin(t*8.5+lx)+.03*Math.sin(t*19+ly):.24;
    const glow=c.createRadialGradient(lx,ly,4,lx,ly,76);
    glow.addColorStop(0,`rgba(255, 178, 88, ${flicker.toFixed(3)})`);
    glow.addColorStop(.5,`rgba(255, 118, 68, ${(flicker*.42).toFixed(3)})`);
    glow.addColorStop(1,"rgba(255, 118, 68, 0)");
    c.fillStyle=glow;
    c.fillRect(lx-76,ly-76,152,152);
  }
  // Gentle wind shimmer on the three hanging banners.
  if(motion){
    for(const [bx,by,bw,bh] of [[84,84,96,178],[554,68,170,256],[1100,84,96,178]]){
      const wave=(Math.sin(t*2.7+bx)+1)*.5;
      c.fillStyle=`rgba(255, 188, 138, ${(.04+.04*wave).toFixed(3)})`;
      c.fillRect(bx+10,by+bh*.18+wave*bh*.45,bw-20,bh*.24);
    }
  }
  c.restore();

  // Fluttering exam papers ("F" and formula sheets) drifting in the hall breeze.
  for(let i=0;i<16;i++){
    const drift=motion?t*(14+(i%5)*4):0;
    const x=(90+i*76+drift+Math.sin((motion?t:0)*1.3+i*2.1)*38)%1220+30;
    const y=135+((i*67+(motion?t*11*(i%2?1:-.6):0))%390)+Math.sin((motion?t:0)*1.9+i)*14;
    const flap=motion?Math.cos(t*(2.8+(i%3)*.6)+i*1.7):.85;
    const tilt=.32*Math.sin((motion?t:0)*2.1+i*1.3)+(i%2?-.25:.25);
    c.save();
    c.translate(x,y);
    c.rotate(tilt);
    c.scale(Math.max(.22,Math.abs(flap)),1);
    const pw=18+(i%3)*4,ph=23+(i%2)*4;
    c.fillStyle="#24102b80";
    c.fillRect(-pw/2+2,-ph/2+2,pw,ph);
    c.fillStyle=flap>0?"#f2dcc8":"#d9baa8";
    c.fillRect(-pw/2,-ph/2,pw,ph);
    c.fillStyle="#a6314c";
    if(i%4===0){
      c.font="bold 11px Georgia";
      c.textAlign="center";
      c.textBaseline="middle";
      c.fillText("F",0,-1);
    }else{
      c.fillRect(-pw/2+3,-ph/2+5,pw-6,2);
      c.fillRect(-pw/2+3,-ph/2+10,pw-8,2);
      c.fillRect(-pw/2+3,-ph/2+15,pw-5,2);
    }
    c.restore();
  }

  // Floating twilight math glyphs & ember dust motes.
  if(motion){
    c.save();
    const glyphs=["Σ","π","x","√","∞"];
    c.font="bold 14px Georgia";
    c.textAlign="center";
    for(let i=0;i<10;i++){
      const gx=(160+i*108+Math.sin(t*.7+i)*28)%1220;
      const gy=470-((t*(16+i%4*4)+i*52)%310);
      c.fillStyle=rage?"rgba(255, 166, 198, .28)":"rgba(255, 212, 168, .22)";
      c.fillText(glyphs[i%glyphs.length],gx,gy);
    }
    c.restore();
  }
}

function drawAkashaArena(c,t,rage,motion){
  // Billowing wind ripples and fluttering bottom tails on the three gothic banners.
  const banners=[[92,120,96,198],[562,55,156,282],[1092,120,96,198]];
  c.save();
  for(const [i,[bx,by,bw,bh]] of banners.entries()){
    const sway=motion?Math.sin(t*3.1+i*1.4)*7*(rage?1.45:1):0;
    const ripple=motion?Math.sin(t*4.5+i*2)*.5+.5:.5;
    // Subtle moving fabric shadow/highlight wave across banner body.
    c.fillStyle=`rgba(182, 82, 165, ${(motion?.07+.05*ripple:.06).toFixed(3)})`;
    c.beginPath();
    c.moveTo(bx+8,by+bh*.2);
    c.quadraticCurveTo(bx+bw/2+sway*1.2,by+bh*.48,bx+bw-8,by+bh*.25);
    c.lineTo(bx+bw-8,by+bh*.65);
    c.quadraticCurveTo(bx+bw/2+sway*1.5,by+bh*.82,bx+8,by+bh*.62);
    c.closePath();
    c.fill();
    // Fluttering jagged tail overlay at the bottom of the banner.
    c.fillStyle=i===1?"rgba(74, 24, 68, .58)":"rgba(58, 22, 66, .52)";
    c.beginPath();
    c.moveTo(bx+6,by+bh-28);
    c.lineTo(bx+bw*.28+sway*.7,by+bh+8);
    c.lineTo(bx+bw*.5+sway*1.35,by+bh-12);
    c.lineTo(bx+bw*.74+sway*.85,by+bh+10);
    c.lineTo(bx+bw-6,by+bh-28);
    c.closePath();
    c.fill();
  }
  c.restore();

  // Flickering violet flames above the four stone braziers & rising embers.
  c.save();
  c.globalCompositeOperation="screen";
  for(const [i,[fx,fy]] of [[134,518],[458,290],[822,290],[1146,518]].entries()){
    const flicker=motion?.82+.22*Math.sin(t*13+i*2.1)+.12*Math.cos(t*21+i):.9;
    const glow=c.createRadialGradient(fx,fy-10,4,fx,fy-10,72*flicker);
    glow.addColorStop(0,rage?"rgba(255, 118, 224, .48)":"rgba(208, 108, 255, .42)");
    glow.addColorStop(.5,"rgba(148, 42, 228, .18)");
    glow.addColorStop(1,"rgba(148, 42, 228, 0)");
    c.fillStyle=glow;
    c.fillRect(fx-80,fy-90,160,160);
    const sway=motion?Math.sin(t*15+i*3)*3.5:0;
    const flameH=(22+i%2*2)*flicker;
    c.fillStyle="#d46aff";
    c.beginPath();
    c.moveTo(fx-9,fy);
    c.quadraticCurveTo(fx-7,fy-flameH*.6,fx+sway,fy-flameH);
    c.quadraticCurveTo(fx+7,fy-flameH*.6,fx+9,fy);
    c.closePath();
    c.fill();
    c.fillStyle="#ffe8ff";
    c.beginPath();
    c.moveTo(fx-4,fy);
    c.quadraticCurveTo(fx,fy-flameH*.5,fx+sway*.6,fy-flameH*.66);
    c.quadraticCurveTo(fx+4,fy-flameH*.4,fx+4,fy);
    c.closePath();
    c.fill();
  }
  // Central magic circle subtle pulse.
  const sealAlpha=motion?(rage?.24:.13)+.06*Math.sin(t*3.2):.13;
  const seal=c.createRadialGradient(640,625,18,640,625,210);
  seal.addColorStop(0,`rgba(218, 86, 255, ${sealAlpha.toFixed(3)})`);
  seal.addColorStop(.6,`rgba(196, 36, 98, ${(sealAlpha*.55).toFixed(3)})`);
  seal.addColorStop(1,"rgba(196, 36, 98, 0)");
  c.fillStyle=seal;
  c.fillRect(420,510,440,210);
  c.restore();

  // Drifting night mist and rising violet sparks.
  if(motion){
    c.save();
    for(let i=0;i<5;i++){
      const mx=((i*310+t*(18+i*5))%1560)-260;
      const my=360+i*36;
      const mist=c.createRadialGradient(mx+140,my,10,mx+140,my,155);
      mist.addColorStop(0,"rgba(82, 38, 128, .12)");
      mist.addColorStop(1,"rgba(82, 38, 128, 0)");
      c.fillStyle=mist;
      c.fillRect(mx-20,my-55,320,110);
    }
    for(let i=0;i<24;i++){
      const sx=(90+i*51+Math.sin(t*2.4+i)*18)%1240;
      const sy=580-((t*(32+(i%5)*9)+i*41)%520);
      c.fillStyle=i%3===0?"#ff7bb5":"#d88aff";
      c.globalAlpha=.55;
      c.fillRect(sx,sy,2.2,2.8);
    }
    c.restore();
  }
}

function drawArenaEffects(c,boss,t,rage,motion){
  if(boss.name==="LINUS") drawLinusArena(c,t,rage,motion);
  else if(boss.name==="AL-KHAWARIZMI") drawAlKhawarizmiArena(c,t,rage,motion);
  else if(boss.name==="AKASHA") drawAkashaArena(c,t,rage,motion);
}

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
    this.dodges=0;
    this.dodgeTime=0;
    this.dodgeX=0;
    this.dodgeY=0;
    this.popups=[];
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
  popup(text,x,y,color="#fff2c6",scale=1){
    if(!this.popups) this.popups=[];
    if(this.popups.length>24) this.popups.shift();
    this.popups.push({text,x,y,color,scale,age:0,life:.72});
  }
  telegraphCue(boss){
    const idx=boss.index??0;
    if(boss.name==="LINUS"){
      this.tone(idx===3?240:320,idx===3?920:640,boss.spell.windup*.65,.16,0,"sawtooth");
      if(idx===3) this.tone(180,520,.32,.18,.12,"square");
    }else if(boss.name==="AL-KHAWARIZMI"){
      this.tone(idx===3?190:260,idx===3?780:560,boss.spell.windup*.6,.18,0,"triangle");
      if(idx===3) this.tone(440,880,.28,.14,.14,"sine");
    }else{
      this.tone(idx===3?110:145,idx===3?460:390,boss.spell.windup*.65,.2,0,"triangle");
      if(idx===3) this.tone(220,165,.38,.18,.1,"sawtooth");
    }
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
      this.dodges=(this.dodges||0)+1;
      this.dodgeTime=.65;
      this.dodgeX=player.x;
      this.dodgeY=598-player.z-90;
      this.popup("DODGE!",player.x,598-player.z-215,"#98ffff",1.2);
      this.tone(720,1250,.32,.26,.06);
    }
  }
  tick(dt,playing,hp,health){
    this.age+=dt;
    this.clock+=dt;
    this.notice-=dt;
    this.dodgeTime=Math.max(0,(this.dodgeTime||0)-dt);
    this.stop=Math.max(0,this.stop-dt);
    this.pulse=Math.max(0,this.pulse-3*dt);
    if(this.popups?.length){
      for(const p of this.popups) p.age+=dt;
      this.popups=this.popups.filter(p=>p.age<p.life);
    }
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
    drawArenaEffects(c,boss,this.clock,this.rage,this.motion);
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
    if(this.dodgeTime>0 && this.motion){
      const f=1-this.dodgeTime/.65;
      c.save();
      c.globalAlpha=(1-f)*.85;
      c.strokeStyle="#a4ffff";
      c.lineWidth=4*(1-f)+1;
      c.beginPath();c.arc(this.dodgeX,this.dodgeY,32+f*95,0,Math.PI*2);c.stroke();
      c.strokeStyle="#ffe496";
      c.lineWidth=2;
      c.beginPath();c.ellipse(this.dodgeX,this.dodgeY+70,42+f*70,12+f*18,0,0,Math.PI*2);c.stroke();
      c.restore();
    }
    if(this.popups?.length){
      c.save();
      c.textAlign="center";
      c.lineJoin="round";
      for(const p of this.popups){
        const u=p.age/p.life;
        const alpha=u<.15?u/.15:Math.max(0,1-(u-.15)/.85);
        const rise=u*44;
        const sz=Math.round(20*(p.scale||1)*(u<.15?1.15:.96));
        c.globalAlpha=alpha;
        c.font=`bold ${sz}px Georgia`;
        c.lineWidth=3.5;
        c.strokeStyle="#130820";
        c.fillStyle=p.color;
        c.strokeText(p.text,p.x,p.y-rise);
        c.fillText(p.text,p.x,p.y-rise);
      }
      c.restore();
    }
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
