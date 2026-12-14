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
  c.lineWidth=3;
  c.beginPath();c.arc(0,0,reach*.58*Math.sqrt(f)+5,0,Math.PI*2);c.stroke();
  c.beginPath();
  for(let i=0;i<19;i++){
    const a=i*2.4, r=reach*(.55+.45*Math.sin(i*7)**2);
    const dx=r*Math.cos(a),dy=r*Math.sin(a);
    c.moveTo(dx*f,dy*f+45*f*f);
    c.lineTo(dx*(f+.16),dy*(f+.16)+45*f*f);
  }
  c.stroke();
  if(f<.4){
    c.fillStyle="white";
    c.rotate(f);
    c.fillRect(-24,-2,48,4);c.fillRect(-2,-24,4,48);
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
      if(warning){
        c.fillStyle="#140823ed";
        c.fillRect(220,136,594,56);
        c.font="bold 23px Georgia";
        c.textAlign="center";
        c.fillStyle="white";
        c.fillText(s.name+"   ·   "+(index===3?"JUMP":"MOVE OR JUMP"),517,171);
        c.fillStyle=s.color;
        c.fillRect(220,189,594*progress,3);
      }
      for(const mark of strike?.marks??this.marks){
        c.save();
        c.translate(mark,y);
        c.globalAlpha=strike?power:.85;
        const w=index===3?475:s.radius;
        c.fillStyle=s.color+"55";
        c.beginPath();c.ellipse(0,0,w,19,0,0,Math.PI*2);c.fill();c.stroke();
        c.fillStyle=s.color;
        c.fillRect(-w*power,-5,w*2*power,6);
        if(index===1){
          c.translate(0,strike?-50-age*150:-300+250*progress**3);
          c.rotate(.24*Math.sin(t*9));
          c.fillStyle="#ffecd2";c.fillRect(-23,-31,46,62);
          c.strokeRect(-23,-31,46,62);
          c.font="bold 38px Georgia";c.textAlign="center";c.fillStyle="#bb133b";c.fillText("F",0,12);
        }else if(index===2){
          for(const side of [-1,1]){
            for(let i=0;i<(strike?14:progress*5);i++){
              c.beginPath();c.ellipse(side*(40+6*Math.sin(i+t*7)),-i*14,i%2?4:9,11,0,0,Math.PI*2);c.stroke();
            }
          }
        }else if(strike){
          for(let i=-w;i<=w;i+=21){
            const h=(index===3?105:175)*power*(.6+.4*Math.cos(i*29));
            c.beginPath();c.moveTo(i,0);c.lineTo(i+8,-h);c.lineTo(i+16,0);c.fill();
          }
        }
        c.restore();
      }
    }
    c.restore();
  }
}
