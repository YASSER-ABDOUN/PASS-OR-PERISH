import {Chancellor,burst,drawGroundZone,drawPose} from "./chancellor.js";

const exams=[
  ["Exam Domination","#ff99cb",105,22,66,1.12],
  ["Exam Domination · Retake","#ffbb80",78,20,74,1.15],
  ["Algorithm Judgment","#fc98ff",72,26,85,1.24],
  ["Algorithm Judgment · Final","#ff63b3",960,34,90,1.6]
];
const system=[
  ["Windows Blade","#45eaff",86,19,62,.92],
  ["System Laser","#769fff",96,26,76,1.15],
  ["Windows Blade · Split","#55dcff",58,22,75,1.06],
  ["System Laser · Overload","#62adff",960,32,85,1.42]
];

function drawHoloCrest(c,x,y,angle,scale=1,glow="#45eaff"){
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  const halo=c.createRadialGradient(0,0,4,0,0,38);
  halo.addColorStop(0,glow+"66");
  halo.addColorStop(1,glow+"00");
  c.fillStyle=halo;
  c.fillRect(-38,-38,76,76);
  c.rotate(angle);
  // Perspective Windows 4-pane silhouette (-21..21 x, flaring taller toward right)
  const topY=px=>-15-7*((px+21)/42);
  const panes=[
    [-21,-3.2,px=>topY(px),()=>-2.1,"#0078d7","#3cd4ff"],
    [0.8,21,px=>topY(px),()=>-2.1,"#16a5ff","#9ef8ff"],
    [-21,-3.2,()=>2.1,px=>-topY(px),"#0063b8","#28bfff"],
    [0.8,21,()=>2.1,px=>-topY(px),"#0e93f5","#7aefff"]
  ];
  for(const [x1,x2,yTop,yBot,c1,c2] of panes){
    const grad=c.createLinearGradient(x1,yTop(x1),x2,yBot(x2));
    grad.addColorStop(0,c1);
    grad.addColorStop(1,c2);
    c.beginPath();
    c.moveTo(x1,yTop(x1));
    c.lineTo(x2,yTop(x2));
    c.lineTo(x2,yBot(x2));
    c.lineTo(x1,yBot(x1));
    c.closePath();
    c.lineJoin="round";
    c.strokeStyle="#041538";
    c.lineWidth=4.2;
    c.stroke();
    c.fillStyle=grad;
    c.fill();
    // Crisp glossy top-edge glass bevel
    c.strokeStyle="#e4fcffcc";
    c.lineWidth=1.2;
    c.beginPath();
    c.moveTo(x1+1.5,yTop(x1)+1.8);
    c.lineTo(x2-1.5,yTop(x2)+1.8);
    c.stroke();
  }
  c.restore();
}

function drawCyberBlade(c,x,y,angle,len,color){
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  const aura=c.createRadialGradient(0,0,4,0,0,len*.72);
  aura.addColorStop(0,color+"77");
  aura.addColorStop(1,color+"00");
  c.fillStyle=aura;
  c.fillRect(-len,-len*.6,len*2,len*1.2);
  // Swept 2D energy blade silhouette
  c.fillStyle="#0a255e";
  c.strokeStyle=color;
  c.lineWidth=2.5;
  c.beginPath();
  c.moveTo(0,-len);
  c.lineTo(13,-len*.15);
  c.lineTo(7,len*.35);
  c.lineTo(0,len*.22);
  c.lineTo(-7,len*.35);
  c.lineTo(-13,-len*.15);
  c.closePath();
  c.fill();c.stroke();
  // Razor white inner edge
  c.fillStyle="#e8ffff";
  c.beginPath();
  c.moveTo(0,-len*.88);
  c.lineTo(5,-len*.12);
  c.lineTo(0,len*.16);
  c.lineTo(-5,-len*.12);
  c.closePath();
  c.fill();
  c.restore();
}

function icon(c,digital,x,y,angle){
  if(digital){
    drawHoloCrest(c,x,y,angle,.92,"#45eaff");
    return;
  }
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.fillStyle="#fff0db";c.fillRect(-20,-26,40,52);
  c.fillStyle="#853753";
  for(let i=0;i<5;i++) c.fillRect(-15,i*6-18,26,2);
  c.font="bold 20px Georgia";c.textAlign="center";c.fillText("F",9,22);
  c.restore();
}

class Rival extends Chancellor {
  constructor(name,digital){
    super();
    this.name=name;
    this.digital=digital;
    this.moves=(digital?system:exams).map(([name,color,radius,damage,height,windup])=>
      ({name,color,radius,damage,height,windup}));
  }
  get ready(){
    if(!this.sheet){
      this.sheet=new Image();
      this.sheet.src="bosses/"+this.name+"/fight.png";
    }
    return this.sheet.decode();
  }
  get spell(){return this.moves[this.index];}
  update(dt,active,team,enraged,effectDt){
    const locked=this.marks.length;
    super.update(dt,active,team,enraged,effectDt);
    if(locked || !this.marks.length)return;
    if(this.index===2){
      const spacing=this.digital?180:150;
      this.marks=[-2,-1,0,1,2].map(i=>active.x+i*spacing).filter(x=>x>0&&x<935);
    }
    if(!this.digital && this.index===1 && this.marks.length===1)
      this.marks.push(active.x+(active.x<500?158:-158));
  }
  draw(c,t,y,hp,flash,frozen){
    const impact=this.impact,age=impact?.age??1;
    const i=impact?.index??this.index,s=this.moves[i];
    const charging=this.marks.length>0;
    const f=charging?1-this.delay/s.windup:0;
    const ultimate=i===3 || (!this.digital && i===2);
    let n=Math.floor(t*5)%4;
    if(this.stagger>0)n=this.stagger>.15?12:13;
    if(charging)n=(ultimate?8:4)+Math.floor(f*3);
    if(impact)n=age<.28?(ultimate?11:7):age<.42?(ultimate?9:6):4;
    if(!hp)n=this.fall<.13?12:this.fall<.28?13:this.fall<.54?14:15;
    const x=1054+Math.min(30,this.push)+this.recoil*80-65*Math.max(0,1-age/.48);
    const row=n>>2,col=n%4;
    const edges=this.digital?[0,315,623,940,1254]:[0,315,619,942,1254];
    const feet=(this.digital?[304,614,931,1238]:[306,618,932,1242])[row];
    const left=Math.round(col*313.5),h=edges[row+1]-edges[row];
    c.save();
    c.fillStyle="#0e041ab0";c.beginPath();c.ellipse(x,y,142,21,0,0,Math.PI*2);c.fill();
    if(this.digital && hp>0){
      // 2D Cyber Command Halo behind LINUS
      c.save();
      c.translate(x-6,y-198);
      const pulse=charging?1.12:.95+.06*Math.sin(t*3.5);
      c.scale(pulse,pulse);
      c.strokeStyle=charging?"#7cf8ffaa":"#3fd5ff66";
      c.lineWidth=charging?3:2;
      c.beginPath();c.arc(0,0,148,0,Math.PI*2);c.stroke();
      for(let k=0;k<8;k++){
        const a=t*(charging?2.1:.7)+k*Math.PI/4;
        c.beginPath();c.arc(0,0,164,a,a+.32);c.stroke();
        const tx=Math.cos(a)*148,ty=Math.sin(a)*148;
        c.fillStyle=k%2?"#9cfcff":"#43b7ff";
        c.fillRect(tx-3,ty-3,6,6);
      }
      c.restore();
    }
    c.save();
    c.translate(x,y);
    if(!this.digital && n<7)c.scale(-1,1);
    drawPose(c,this.name+n,frozen,hp && flash>0,brush=>
      brush.drawImage(this.sheet,left,edges[row],313,h,-186,(edges[row]-feet)*1.19,373,h*1.19));
    c.restore();
    if(hp && hp<.5){
      c.save();
      const auraColor=this.digital?"rgba(69, 234, 255, .24)":"rgba(255, 136, 212, .24)";
      const aura=c.createRadialGradient(x,y-180,18,x,y-180,200);
      aura.addColorStop(0,auraColor);
      aura.addColorStop(1,"rgba(0,0,0,0)");
      c.fillStyle=aura;
      c.fillRect(x-200,y-380,400,400);
      c.strokeStyle=this.digital?"#7cf6ff":"#ff9ee6";
      c.lineWidth=2;
      for(let k=0;k<3;k++){
        const ang=t*3.2+k*2.1;
        c.beginPath();
        c.ellipse(x,y-180,136,78,ang*.15,ang,ang+1.2);
        c.stroke();
      }
      c.restore();
    }
    if(hp){
      const count=this.digital?(charging?6:hp<.5?5:4):(charging?8:hp<.5?5:3);
      for(let j=0;j<count;j++){
        const a=t*(charging?2.5:.85)+j*Math.PI*2/count;
        const ox=x+162*Math.cos(a),oy=y-182+114*Math.sin(a);
        if(this.digital){
          c.save();
          c.strokeStyle="#6ef6ff44";
          c.lineWidth=3;
          c.beginPath();c.ellipse(x,y-182,162,114,0,a-.45,a);c.stroke();
          c.restore();
        }
        icon(c,this.digital,ox,oy,this.digital?.08*Math.sin(t*2+j):.24*Math.sin(a*2));
      }
    }
    for(const hit of this.hits){
      const hf=hit.age/.32;
      burst(c,989,hit.y,hit.color,hf,hit.snow?110:84);
      if(hit.snow){
        c.save();
        c.globalAlpha=1-hf;
        c.fillStyle="#efffff";
        for(let k=0;k<14;k++){
          const a=k*2.4,r=(.55+.45*Math.sin(k*13)**2)*(20+110*hf);
          c.beginPath();
          c.arc(989+Math.cos(a)*r,hit.y+Math.sin(a)*r+58*hf*hf,2+k%3,0,Math.PI*2);
          c.fill();
        }
        c.restore();
      }
    }
    if(!hp || (!charging && !impact)){c.restore();return;}
    const power=charging?f:1-age/.55;
    c.strokeStyle=s.color;c.lineWidth=3;
    for(const mark of impact?.marks??this.marks){
      const r=i===3?475:s.radius;
      drawGroundZone(c,{x:mark,y,r,color:s.color,power,charging,age,t,style:this.digital?"cyber":"math"});
      if(impact){
        c.save();
        c.globalAlpha=power;
        burst(c,mark,y-25,s.color,age/.55,145);
        c.restore();
      }
      if(this.digital && i%2){
        // LINUS: System Laser / System Laser · Overload (2D Arcade Plasma Beam)
        const sx=x+(i===3?-5:-36),sy=y-(i===3?322:266);
        const tx=i===3?930:mark,ty=y-38;
        c.save();
        if(charging){
          // Converging cyber charge rings + inward particles at emitter
          const orbR=14+22*f;
          const orb=c.createRadialGradient(sx,sy,2,sx,sy,orbR*1.6);
          orb.addColorStop(0,"#ffffff");
          orb.addColorStop(.45,s.color+"cc");
          orb.addColorStop(1,s.color+"00");
          c.fillStyle=orb;
          c.beginPath();c.arc(sx,sy,orbR*1.6,0,Math.PI*2);c.fill();
          c.strokeStyle="#c4ffff";
          c.lineWidth=2;
          c.beginPath();c.arc(sx,sy,orbR*(1.4-.4*f),t*4,t*4+Math.PI*1.3);c.stroke();
          for(let k=0;k<6;k++){
            const pa=t*5+k*Math.PI/3;
            const pr=52*(1-f*.7);
            c.fillStyle="#aefbff";
            c.fillRect(sx+Math.cos(pa)*pr-2,sy+Math.sin(pa)*pr-2,4,4);
          }
          // Dual-track laser sightline
          c.setLineDash([12,8]);
          c.lineDashOffset=-t*90;
          c.strokeStyle=s.color;
          c.lineWidth=2.5;
          c.beginPath();c.moveTo(sx,sy);c.lineTo(tx,ty);
          if(i===3)c.lineTo(0,ty);
          c.stroke();
          c.setLineDash([]);
        }else{
          c.globalAlpha=Math.min(1,power*1.25);
          c.lineJoin="round";c.lineCap="round";
          // Multi-layered anime beam glow -> cyan mid -> white core
          c.strokeStyle=s.color+"66";
          c.lineWidth=34*power;
          c.beginPath();c.moveTo(sx,sy);c.lineTo(tx,ty);if(i===3)c.lineTo(0,ty);c.stroke();
          c.strokeStyle=s.color;
          c.lineWidth=18*power;
          c.stroke();
          c.strokeStyle="#f0ffff";
          c.lineWidth=Math.max(2,7*power);
          c.stroke();
          // Muzzle shock rings near LINUS's emitter
          const angle=Math.atan2(ty-sy,tx-sx);
          for(let m=0;m<2;m++){
            const dist=36+m*48+age*120;
            c.save();
            c.translate(sx+Math.cos(angle)*dist,sy+Math.sin(angle)*dist);
            c.rotate(angle);
            c.strokeStyle="#c9ffff";
            c.lineWidth=3*power;
            c.beginPath();c.ellipse(0,0,8,26+m*12,0,0,Math.PI*2);c.stroke();
            c.restore();
          }
          // Crackling double-helix plasma arcs
          c.strokeStyle="#aefbff";
          c.lineWidth=2.5;
          c.beginPath();
          const steps=i===3?28:14;
          for(let k=0;k<=steps;k++){
            const u=k/steps;
            const bx=i===3?(u<.35?sx+(tx-sx)*(u/.35):tx*(1-(u-.35)/.65)):sx+(tx-sx)*u;
            const by=i===3?(u<.35?sy+(ty-sy)*(u/.35):ty):sy+(ty-sy)*u;
            const jitter=(k===0||k===steps)?0:Math.sin(t*52+k*3.7)*16*power;
            k?c.lineTo(bx,by+jitter):c.moveTo(bx,by);
          }
          c.stroke();
          // Floor shock spikes & embers on Overload sweep
          if(i===3){
            for(let gx=60;gx<920;gx+=92){
              const spikeH=(34+28*Math.abs(Math.sin(t*22+gx)))*power;
              c.fillStyle="#9ff9ff88";
              c.beginPath();
              c.moveTo(gx-12,y-4);c.lineTo(gx,y-4-spikeH);c.lineTo(gx+12,y-4);
              c.closePath();c.fill();
            }
          }
          // 4-point 2D starburst flash at impact point
          c.save();
          c.translate(tx,ty);
          c.rotate(age*4);
          const star=34*power;
          c.fillStyle="#ffffff";
          c.beginPath();
          c.moveTo(0,-star);c.lineTo(7,-7);c.lineTo(star,0);c.lineTo(7,7);
          c.lineTo(0,star);c.lineTo(-7,7);c.lineTo(-star,0);c.lineTo(-7,-7);
          c.closePath();c.fill();
          c.restore();
        }
        c.restore();
      }else if(!this.digital && i>=2){
        // AL-KHAWARIZMI: Algorithm Judgment & Final geometric energy pillars
        c.save();
        c.font="bold 24px monospace";c.textAlign="center";
        for(let j=-r+24;j<r;j+=58){
          const rise=charging?35+48*f:95+age*310;
          const gy=y-rise+14*Math.sin(t*8+j);
          if(impact){
            const beam=c.createLinearGradient(0,y,0,gy);
            beam.addColorStop(0,s.color+"c8");
            beam.addColorStop(1,s.color+"00");
            c.fillStyle=beam;
            c.fillRect(mark+j-6,gy+16,12,y-gy-16);
            c.fillStyle="#fff2ff";
            c.fillRect(mark+j-1.5,gy+16,3,y-gy-16);
          }
          c.fillStyle=impact?"#fff2ff":s.color;
          c.fillText(["x²","Σ","√x","π","∞"][Math.floor((j+r)/58)%5],mark+j,gy);
        }
        c.restore();
      }else if(this.digital){
        // LINUS: Windows Blade (i===0) & Windows Blade · Split (i===2)
        c.save();
        if(charging){
          // Overhead summon gate & vertical target lock beam
          const gateY=y-292;
          const gateW=(i===2?34:68)*(.35+.65*f);
          c.strokeStyle=s.color;c.lineWidth=2.5;
          c.beginPath();c.ellipse(mark,gateY,gateW,14*(.4+.6*f),0,0,Math.PI*2);c.stroke();
          c.fillStyle=s.color+"33";
          c.fill();
          c.strokeStyle="#9df9ff55";c.lineWidth=2;
          c.beginPath();c.moveTo(mark,gateY+10);c.lineTo(mark,y-8);c.stroke();
          drawHoloCrest(c,mark,gateY-6,.06*Math.sin(t*4),(i===2?.68:.92)*(.5+.5*f),s.color);
          const blades=i===2?[0]:[-1,0,1];
          for(const j of blades){
            const bx=mark+j*44*f;
            const by=gateY+28+56*f*f+Math.abs(j)*10;
            drawCyberBlade(c,bx,by,Math.PI+j*.18,i===2?42:52,s.color);
          }
        }else{
          c.globalAlpha=Math.min(1,power*1.2);
          // Blades slam down into strike point with dramatic 2D crescent slash
          const slamY=y-42;
          const blades=i===2?[0]:[-1,0,1];
          for(const j of blades){
            const bx=mark+j*r*.52;
            const by=slamY-Math.abs(j)*18;
            // Vertical drop speed-trail
            const trail=c.createLinearGradient(0,by-220,0,by);
            trail.addColorStop(0,s.color+"00");
            trail.addColorStop(1,s.color+"aa");
            c.fillStyle=trail;
            c.fillRect(bx-5,by-220,10,220);
            drawCyberBlade(c,bx,by,Math.PI+j*.25,i===2?44:58,s.color);
          }
          // 2D Anime Crescent Slash & X-cross cut gleam
          c.strokeStyle="#efffff";
          c.lineWidth=8*power;
          c.beginPath();c.arc(mark,y-22,r*.96,Math.PI+.22,-.22);c.stroke();
          c.strokeStyle=s.color;
          c.lineWidth=4*power;
          c.beginPath();
          c.moveTo(mark-r*.72,y-108);c.lineTo(mark+r*.72,y-14);
          c.moveTo(mark+r*.72,y-108);c.lineTo(mark-r*.72,y-14);
          c.stroke();
          drawHoloCrest(c,mark,y-58,age*7,.82*power,s.color);
        }
        c.restore();
      }else{
        // AL-KHAWARIZMI Exam Domination descending barrage
        for(let j=-1;j<=1;j++){
          const ix=mark+j*r*.68;
          const lift=charging?280*(1-f)+44:45+age*190;
          const iy=y-lift-18*Math.abs(j);
          icon(c,false,ix,iy,t*4.8+j);
        }
      }
    }
    c.restore();
  }
}
export const bosses=[
  Object.assign(new Chancellor(),{name:"AKASHA"}),
  new Rival("AL-KHAWARIZMI",false),
  new Rival("LINUS",true)
];
