const spells = [
  {name:"Disciplinary Verdict", color:"#ffb451", radius:110, damage:25, height:62, windup:1.1},
  {name:"False Accusation", color:"#ff567e", radius:80, damage:20, height:82, windup:1},
  {name:"Suspension Chains", color:"#b48aff", radius:62, damage:22, height:96, windup:1.2},
  {name:"Final Judgment", color:"#ff75ed", radius:960, damage:32, height:72, windup:1.45}
];
let atlas,motion;

// A frozen pose is usually held for many frames. Keep one tinted copy at a time.
// Compositing inside this small surface keeps hit flashes off the arena and warnings.
let tintCanvas, lastPose, lastTint;
export function drawPose(c,key,frozen,flash,paint){
  if(!frozen && !flash){paint(c);return}
  if(!tintCanvas){
    tintCanvas=document.createElement("canvas");
    tintCanvas.width=tintCanvas.height=432;
  }
  const tint=frozen?"#61d7ff66":"#ffffff52";
  if(lastPose!==key || tint!==lastTint){
    const brush=tintCanvas.getContext("2d");
    brush.clearRect(0,0,432,432);
    brush.save();
    brush.translate(216,406);
    paint(brush);
    brush.restore();
    brush.globalCompositeOperation="source-atop";
    brush.fillStyle=tint;
    brush.fillRect(0,0,432,432);
    brush.globalCompositeOperation="source-over";
    lastPose=key;lastTint=tint;
  }
  c.drawImage(tintCanvas,-216,-406);
}
// Each row has its own boot baseline. Frame IDs 0-8 belong to the original sheet.
const windups=[
  [9,13,14,6,15,15,15,6,14,16],
  [12,17,18,3,19,3,4,20],
  [9,12,2,17,18,18,19,4,20,5],
  [2,17,18,3,19,19,19,3,6,15,15,14,16]
];
const recoveries=[
  [7,7,16,13,12,9], [20,5,4,2,12,9],
  [5,5,20,18,17,12], [7,7,5,24,23,12]
];
function sample(sequence,progress){
  return sequence[Math.min(sequence.length-1,Math.floor(progress*sequence.length))];
}
function paintPose(c,id){
  if(id<9){
    c.drawImage(atlas,id%3*418,Math.floor(id/3)*418,418,418,-209,-392,418,418);
    return;
  }
  const n=id-9,row=n>>2,col=n%4;
  const top=[0,310,626,944][row],bottom=[308,625,938,1254][row];
  const left=[0,316,626,927][col],right=[316,626,927,1254][col];
  const scale=1.27;
  c.drawImage(motion,left,top,right-left,bottom-top,-(right-left)*scale/2,
    (top-bottom)*scale+6,(right-left)*scale,(bottom-top)*scale);
}
export function burst(c,x,y,color,f,reach){
  c.save();
  c.translate(x,y);
  c.globalAlpha=1-f;
  c.strokeStyle=color;
  c.lineWidth=3.5;
  c.beginPath();c.arc(0,0,reach*.62*Math.sqrt(f)+6,0,Math.PI*2);c.stroke();
  c.lineWidth=2.5;
  c.beginPath();
  for(let i=0;i<22;i++){
    const a=i*2.4, r=reach*(.55+.45*Math.sin(i*7)**2);
    const dx=r*Math.cos(a),dy=r*Math.sin(a);
    c.moveTo(dx*f,dy*f+45*f*f);
    c.lineTo(dx*(f+.18),dy*(f+.18)+45*f*f);
  }
  c.stroke();
  if(f<.42){
    const s=1-f/.42;
    c.fillStyle="#ffffff";
    c.beginPath();c.arc(0,0,10*s,0,Math.PI*2);c.fill();
    c.rotate(f*2.2);
    c.fillRect(-26*s,-2,52*s,4);c.fillRect(-2,-26*s,4,52*s);
  }
  c.restore();
}

export function drawGroundZone(c,{x,y,r,color,power,charging,age,t,style="chancellor"}){
  c.save();
  c.translate(x,y);
  const ry=r>300?24:19;
  // Soft radial floor aura.
  const aura=c.createRadialGradient(0,0,Math.max(8,r*.12),0,0,r);
  aura.addColorStop(0,color+(charging?"38":"58"));
  aura.addColorStop(.75,color+"24");
  aura.addColorStop(1,color+"00");
  c.save();
  c.scale(1,ry/Math.max(1,r));
  c.fillStyle=aura;
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
  c.restore();

  // Outer floor rim & closing telegraph fill ring.
  c.strokeStyle=color;
  c.lineWidth=charging?2.5:3.5;
  c.globalAlpha=charging?.88:power;
  c.beginPath();c.ellipse(0,0,r,ry,0,0,Math.PI*2);c.stroke();

  if(charging){
    const fillR=Math.max(6,r*power);
    const fillRy=Math.max(3,ry*power);
    c.fillStyle=color+"42";
    c.beginPath();c.ellipse(0,0,fillR,fillRy,0,0,Math.PI*2);c.fill();
    c.strokeStyle="#ffffffcc";
    c.lineWidth=1.5;
    c.beginPath();c.ellipse(0,0,fillR,fillRy,0,0,Math.PI*2);c.stroke();

    // Style-specific ground markings inside the telegraph ellipse.
    c.save();
    c.scale(1,ry/Math.max(1,r));
    c.strokeStyle=color;
    c.lineWidth=2;
    if(style==="cyber"){
      for(let k=0;k<4;k++){
        const a=t*2.4+k*Math.PI/2;
        c.beginPath();c.arc(0,0,r*.84,a,a+.74);c.stroke();
      }
      c.strokeStyle=color+"88";
      c.lineWidth=1.5;
      c.beginPath();
      c.moveTo(-r*.92,0);c.lineTo(r*.92,0);
      c.moveTo(0,-r*.58);c.lineTo(0,r*.58);
      c.stroke();
      // Diamond target reticle that contracts onto target as charge fills.
      const dr=r*(.52-.24*power);
      c.strokeStyle="#c8ffff";
      c.lineWidth=2;
      c.beginPath();c.moveTo(0,-dr);c.lineTo(dr,0);c.lineTo(0,dr);c.lineTo(-dr,0);c.closePath();c.stroke();
      const lock=r*(1.05-.35*power);
      c.strokeStyle="#dcffff";
      c.lineWidth=2.5;
      for(const sx of [-1,1]){
        c.beginPath();
        c.moveTo(sx*lock,-r*.3);c.lineTo(sx*(lock+14),0);c.lineTo(sx*lock,r*.3);
        c.stroke();
      }
    }else if(style==="math"){
      c.save();
      c.rotate(t*1.1);
      c.beginPath();
      for(let k=0;k<6;k++){
        const a=k*Math.PI/3;
        const px=Math.cos(a)*r*.78,py=Math.sin(a)*r*.78;
        k?c.lineTo(px,py):c.moveTo(px,py);
      }
      c.closePath();c.stroke();
      c.restore();
      c.beginPath();c.moveTo(-r*.9,0);c.lineTo(r*.9,0);c.stroke();
    }else{
      c.save();
      c.rotate(-t*1.4);
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4;
        c.beginPath();
        c.moveTo(Math.cos(a)*r*.68,Math.sin(a)*r*.68);
        c.lineTo(Math.cos(a)*r*.94,Math.sin(a)*r*.94);
        c.stroke();
      }
      c.restore();
    }
    c.restore();

    // Rising ground danger sparks around perimeter.
    c.fillStyle="#ffffffd0";
    const sparks=r>300?16:6;
    for(let i=0;i<sparks;i++){
      const phase=(t*2.2+i*.37)%1;
      const sx=((i*137)%100/50-1)*r*.85;
      c.globalAlpha=(1-phase)*power;
      c.fillRect(sx,-phase*46,2.5,6);
    }
  }else{
    // Impact shockwave ring & ground fracture cracks.
    const waveR=r*(1+age*1.15);
    const waveRy=ry*(1+age*1.15);
    c.globalAlpha=Math.max(0,power);
    c.strokeStyle="#ffffff";
    c.lineWidth=Math.max(1,5*power);
    c.beginPath();c.ellipse(0,0,waveR,waveRy,0,0,Math.PI*2);c.stroke();
    if(style==="cyber"){
      c.strokeStyle="#9cf8ff";
      c.lineWidth=Math.max(1,2.5*power);
      c.beginPath();c.ellipse(0,0,waveR*1.16,waveRy*1.16,0,0,Math.PI*2);c.stroke();
    }
    c.strokeStyle=color;
    c.lineWidth=Math.max(1,3*power);
    for(let k=0;k<(r>300?12:6);k++){
      const ang=(k/(r>300?12:6))*Math.PI*2+.3;
      const cx=Math.cos(ang)*r*.95,cy=Math.sin(ang)*ry*.95;
      c.beginPath();c.moveTo(0,0);
      c.lineTo(cx*.55,cy*.55-4);
      c.lineTo(cx,cy);
      c.stroke();
    }
  }
  c.restore();
}


const runes=new Map();
function rune(color){
  if(!runes.has(color)){
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=428;
    const c=canvas.getContext("2d");
    c.translate(214,214);
    c.strokeStyle=c.shadowColor=color;c.shadowBlur=12;c.lineWidth=3;
    c.beginPath();
    for(const r of [182,193]){c.moveTo(r,0);c.arc(0,0,r,0,Math.PI*2)}
    for(let i=0;i<24;i++){c.rotate(Math.PI/12);c.rect(184,-4,7,8)}
    c.stroke();runes.set(color,canvas);
  }
  return runes.get(color);
}

export class Chancellor {
  get ready(){
    if(!atlas){
      atlas=new Image();motion=new Image();
      atlas.src="./bosses/AKASHA/The_Disciplinary_Chancellor_ULTIMATE/chancellor-fight.png";
      motion.src=atlas.src.replace("fight.png","motion.png");
    }
    return Promise.all([atlas.decode(),motion.decode()]);
  }
  reset(){
    this.index=0;
    this.delay=2.7;
    this.marks=[];
    this.impact=null;
    this.fall=0;
    this.push=0;
    this.recoil=0;
    this.hits=[];
    this.stagger=0;
    this.cooldown=0;
  }
  hit(b){
    this.hits.push({y:b.y,color:b.color,age:0,snow:b.snow});
    if(b.damage>8){
      this.recoil=.12;
      if(!this.marks.length && !this.impact && this.cooldown<=0){
        this.stagger=.29;
        this.cooldown=1.2;
      }
    }
  }
  advanceHits(dt){
    for(const hit of this.hits) hit.age+=dt;
    while(this.hits.length && this.hits[0].age>=.32)this.hits.shift();
  }
  get spell(){return spells[this.index];}
  update(dt,active,team,enraged,effectDt=dt){
    this.delay-=dt;
    this.advanceHits(effectDt);
    this.stagger-=dt;
    this.cooldown-=dt;
    this.recoil=Math.max(0,this.recoil-effectDt);
    if(this.impact){
      this.impact.age+=effectDt;
      if(this.impact.age>.55) this.impact=null;
    }
    if(this.delay>this.spell.windup || this.marks.length) return;
    const others=team.filter(p=>p.hp && p!==active);
    switch(this.index){
      case 0: this.marks=[active.x]; break;
      case 1: this.marks=[active.x,...others.slice(0,enraged?2:1).map(p=>p.x)]; break;
      case 2: this.marks=[active.x-140,active.x,active.x+140].filter(x=>x>0 && x<940); break;
      case 3: this.marks=[475]; break;
    }
  }
  damage(p){
    const s=this.spell;
    return this.delay<=0 && p.z<s.height && this.marks.some(x=>Math.abs(p.x-x)<s.radius)
      ? s.damage : 0;
  }
  release(enraged){
    this.impact={age:0,marks:this.marks,index:this.index};
    this.index=(this.index+1)%spells.length;
    this.delay=this.spell.windup+(enraged?.78:1.34);
    this.marks=[];
  }
  draw(c,t,y,hp,flash,frozen){
    const warning=this.marks.length>0;
    const progress=warning?1-this.delay/this.spell.windup:0;
    const strike=this.impact;
    const age=strike?.age ?? 1;
    let frame=sample([9,10,11,1,11,10,0,12],t%1.28/1.28);
    if(this.stagger>0) frame=sample([21,22,23,12],1-this.stagger/.29);
    if(warning) frame=sample(windups[this.index],progress);
    if(strike) frame=sample(recoveries[strike.index],age/.55);
    if(!hp) frame=sample([21,22,23,24,24,8],this.fall/.78);
    const surge=age<.1?age*10:Math.max(0,(.55-age)/.45);
    const x=1060+Math.min(48,this.push)+(hp?Math.sin(t*2)*7+this.recoil*95-62*surge:0);
    c.save();
    c.fillStyle="#0a021dcc";
    c.beginPath();c.ellipse(x,y,175,24,0,0,Math.PI*2);c.fill();
    if(hp && (warning||hp<.5)){
      c.save();
      c.translate(x,y-192);
      c.rotate(t*.64);
      c.drawImage(rune(warning?this.spell.color:"#d24aff"),-214,-214);
      c.restore();
    }
    if(hp && hp<.5){
      c.save();
      const aura=c.createRadialGradient(x,y-185,20,x,y-185,215);
      aura.addColorStop(0,"rgba(218, 66, 255, .24)");
      aura.addColorStop(1,"rgba(218, 66, 255, 0)");
      c.fillStyle=aura;
      c.fillRect(x-215,y-400,430,430);
      c.strokeStyle="#e580ffaa";
      c.lineWidth=2.5;
      for(let k=0;k<4;k++){
        const a=t*2.8+k*Math.PI/2;
        c.beginPath();c.arc(x,y-185,128+14*Math.sin(t*5+k),a,a+.95);c.stroke();
      }
      c.restore();
    }
    c.save();
    c.translate(x,y);
    drawPose(c,frame,frozen,hp && flash>0,brush=>paintPose(brush,frame));
    c.restore();
    for(const h of this.hits){
      const f=h.age/.32;
      burst(c,989,h.y,h.color,f,h.snow?110:84);
      if(h.snow){
        c.save();
        c.globalAlpha=1-f;
        c.fillStyle="#efffff";
        for(let i=0;i<18;i++){
          const a=i*2.4,r=(.55+.45*Math.sin(i*13)**2)*(20+110*f);
          c.beginPath();
          c.arc(989+Math.cos(a)*r,h.y+Math.sin(a)*r+65*f*f,2+i%4,0,Math.PI*2);
          c.fill();
        }
        c.restore();
      }
    }
    if(hp && warning){
      const cx=x-94,cy=y-220-70*Math.sin(progress*Math.PI);
      c.save();
      c.fillStyle=this.spell.color;
      for(let i=0;i<30;i++){
        const r=12+((i/30+1-progress*2)%1)*135;
        const a=i*2.4+t*3;
        c.fillRect(cx+r*Math.cos(a),cy+r*Math.sin(a),4,4);
      }
      c.globalAlpha=.2+progress*.5;
      c.beginPath();c.arc(cx,cy,6+progress*24,0,Math.PI*2);c.fill();
      c.restore();
    }
    if(hp && strike){
      const color=spells[strike.index].color;
      const f=age/.55;
      c.save();
      c.globalAlpha=(1-f)**2;
      c.strokeStyle=color;
      if(strike.index===0 || strike.index===3){
        c.lineWidth=17*(1-f);
        c.beginPath();c.arc(x+45,y-190,221,2.21,4.86);c.stroke();
        burst(c,x-155,y-20,color,f,175);
      }
      c.lineWidth=4;
      for(const mark of strike.marks){
        c.beginPath();
        c.moveTo(x-150,y-180);
        c.quadraticCurveTo(mark+95,y-320,mark,y-12);
        c.stroke();
        burst(c,mark,y-34,color,f,136);
      }
      c.restore();
    }
    if(hp && (warning||strike)){
      const index=strike?.index??this.index;
      const s=spells[index];
      const power=strike?1-age/.55:progress;
      c.strokeStyle=c.shadowColor=s.color;
      c.shadowBlur=0;
      c.lineWidth=3;
      for(const mark of strike?.marks??this.marks){
        const w=index===3?475:s.radius;
        drawGroundZone(c,{x:mark,y,r:w,color:s.color,power,charging:Boolean(warning),age,t,style:"chancellor"});
        c.save();
        c.translate(mark,y);
        c.globalAlpha=strike?power:.9;
        c.strokeStyle=s.color;
        c.lineWidth=3;
        if(index===1){
          const dropY=strike?-48-age*165:-300+252*progress**3;
          if(!strike){
            c.strokeStyle=s.color;c.lineWidth=2;
            c.beginPath();c.ellipse(0,-300,44*progress,11*progress,0,0,Math.PI*2);c.stroke();
          }
          c.translate(0,dropY);
          c.rotate(.24*Math.sin(t*9));
          c.fillStyle=s.color+"44";
          c.fillRect(-28,-36,56,72);
          c.fillStyle="#ffecd2";c.fillRect(-23,-31,46,62);
          c.strokeStyle="#bb133b";c.lineWidth=2.5;c.strokeRect(-23,-31,46,62);
          c.font="bold 38px Georgia";c.textAlign="center";c.fillStyle="#bb133b";c.fillText("F",0,12);
        }else if(index===2){
          const links=strike?13:Math.ceil(progress*5);
          for(const side of [-1,1]){
            const bx=side*36;
            c.fillStyle="#3a165e";
            c.beginPath();c.ellipse(bx,0,12,5,0,0,Math.PI*2);c.fill();c.stroke();
            for(let i=0;i<links;i++){
              const lx=bx+side*6*Math.sin(i+t*8);
              const ly=-10-i*16;
              c.strokeStyle=i%2?s.color:"#f4ddff";
              c.lineWidth=3;
              c.beginPath();c.ellipse(lx,ly,i%2?5:9,10,0,0,Math.PI*2);c.stroke();
            }
          }
        }else if(strike){
          const colW=index===3?w*.92:w*.52;
          const beam=c.createLinearGradient(0,0,0,-260);
          beam.addColorStop(0,s.color+"90");
          beam.addColorStop(1,s.color+"00");
          c.fillStyle=beam;
          c.fillRect(-colW,-260*power,colW*2,260*power);
          for(let i=-w;i<=w;i+=22){
            const h=(index===3?128:192)*power*(.6+.4*Math.cos(i*29));
            c.fillStyle=i%44===0?"#ffdff7":s.color;
            c.beginPath();c.moveTo(i,0);c.lineTo(i+9,-h);c.lineTo(i+18,0);c.fill();
          }
        }
        c.restore();
      }
    }
    c.restore();
  }
}
