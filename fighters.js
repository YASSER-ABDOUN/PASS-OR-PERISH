import * as ice from "./corazon.js";
const skills={
  "abdesamed-new":["Ice Crown","Hollow Dream"],
  manar:["Crimson Petals","Rose's Embrace"],
  yasser:["Sonic Break","Last Echo"],
  anaghim:["Void Lightning","Eternal Wind"]
};
export async function load(p){
  p.skills=skills[p.id];

  const sheet=new Image();
  sheet.src="side fight/"+(p.id==="abdesamed-new"?"corazon-v2":p.id)+".png";
  await sheet.decode();
  return sheet;
}
// Palm positions in sheet pixels, indexed by the actual idle and casting frames.
const palms={
  "abdesamed-new":[[236,114],[549,109],[861,104],[1175,118],[219,751],[547,730],[850,732],[1066,640]],
  manar:[[246,125],[553,123],[866,115],[1179,131], [213,734],[551,716],[896,685],[1181,624]],
  yasser:[[239,126],[559,106],[870,96],[1182,130], [211,746],[516,735],[880,706],[1067,646]],
  anaghim:[[239,112],[558,106],[877,104],[1181,113], [204,735],[548,718],[889,685],[1173,638]]
};
function handMagic(c,id,x,y,t,frame){
  const idle=frame<4;

  const color={manar:"#ff4381",yasser:"#ffcc41",anaghim:"#c063ff","abdesamed-new":"#66ddff"}[id];
  c.save();
  c.translate(x,y);
  c.translate(idle?(id==="manar"?13:1):frame===11?0:23,
    (idle?-35:frame===11?-20:-6)+3*Math.sin(t*3));
  const size=idle?1:frame===10?1.14:.73;
  c.scale(size,size);
  const glow=c.createRadialGradient(0,0,1,0,0,39);
  glow.addColorStop(0,color+"a0");
  glow.addColorStop(1,color+"00");
  c.fillStyle=glow;
  c.fillRect(-39,-39,78,78);
  c.strokeStyle=color;
  c.lineWidth=1.6;
  c.save();
  if(id==="manar"){
    c.rotate(t*.75);
    for(let i=0;i<7;i++){
      c.rotate(Math.PI*2/7);
      petal(c,9,0,1);
    }
    c.fillStyle="#850939";
    c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.fill();
    c.strokeStyle="#ff97ad";
    c.beginPath();c.arc(0,0,5,0,5);c.stroke();
    c.rotate(t);
    petal(c,27,0,.7);
  }else if(id==="yasser"){
    ring(c,0,0,19,19);
    c.strokeStyle="#fff7bb";
    for(let i=0;i<3;i++){
      c.beginPath();c.arc(0,0,23,t*2+i*2.094,t*2+i*2.094+1.43);c.stroke();
    }
    for(let i=-4;i<=4;i++){
      const h=2+(11-Math.abs(i)*2)*Math.abs(Math.sin(t*6+i));
      c.fillStyle=i%2?"#94ffff":"#fff6a1";
      c.fillRect(i*3-1,-h,2,2*h);
    }
  }else if(id==="anaghim"){
    ring(c,0,0,24,7,-.5+.24*Math.sin(t*3));
    c.fillStyle="#411273";
    c.strokeStyle="#ecacff";
    c.beginPath();c.moveTo(0,-24);c.lineTo(10,0);c.lineTo(0,24);c.lineTo(-10,0);c.closePath();c.fill();c.stroke();
    c.fillStyle="#fcddff";
    c.fillRect(-1,-12,2,24);c.fillRect(-5,-1,10,2);
  }else{
    ice.flake(c,22,t*1.65);
  }
  c.restore();
  if(frame>=9 && frame<=11){
    c.strokeStyle="#ffffffbb";
    c.lineWidth=2;
    c.beginPath();c.ellipse(12,0,10,24,0,0,Math.PI*2);c.stroke();
  }
  for(let i=0;i<6;i++){
    const a=i*2.4+t*1.7,r=23+i*2;
    const sx=r*Math.cos(a),sy=r*Math.sin(a);
    const d=2+1.8*Math.sin(t*5+i);
    c.fillStyle=i%2?color:"#fff";
    c.fillRect(sx-d,sy-.7,d*2,1.4);
    c.fillRect(sx-.7,sy-d,1.4,d*2);
  }
  c.restore();
}
export function hero(c,p,t,y,motion=true){
  const magicTime=motion?t:0;
  const shot=p.shot>0;
  const frost=p.id==="abdesamed-new";
  let n=p.walking?4+Math.floor(t*11)%4:Math.floor(t*5)%4;
  if(p.z) n=13;
  if(shot)n=p.shot>.29?8:p.shot>.22?9:10;
  if(p.crown>7.45)n=p.id==="anaghim"?11:10;
  if(p.dream>5.5)n=p.id==="yasser"?11:12;
  if(frost && p.crown>7.45){
    const elapsed=8-p.crown;
    n=elapsed<.08?8:elapsed<.15?9:elapsed<.47?11:8;
  }
  if(p.hit>.14)n=14;
  if(!p.hp)n=15;
  const row=n>>2,col=n%4;
  const bounds={
    "abdesamed-new":[0,312,605,938,1254,301,588,927,1231],
    manar:[0,317,603,930,1254,306,591,920,1218],
    yasser:[0,320,610,940,1254,303,591,928,1224],
    anaghim:[0,320,619,936,1254,308,610,933,1238]
  }[p.id];
  const w=p.pack.width/4,h=bounds[row+1]-bounds[row];
  const base=n===13?({"abdesamed-new":1148,manar:1156,yasser:1161,anaghim:1188})[p.id]:bounds[5+row];
  const scale=p.id==="anaghim"?.87:.92;
  c.drawImage(p.pack,Math.round(col*w),bounds[row],Math.round(w),h,
    p.x-(row===1?182:161)*scale,y-p.z-(base-bounds[row])*scale,w*scale,h*scale);
  if(n<4 || (n>=8 && n<=11)){
    const [px,py]=palms[p.id][n<4?n:n-4];
    if(frost && n===11){
      const handY=y-p.z+(py-base)*scale;
      const lift=Math.max(0,199-handY);
      ice.crown(c,p.x+(px-Math.round(col*w)-161)*scale-1.6*lift,handY-20+lift,8-p.crown);
      return;
    }
    handMagic(c,p.id,p.x+(px-Math.round(col*w)-161)*scale,
      y-p.z+(py-base)*scale,magicTime,n);
  }
}
export function skill(p,key,team,bolts,fx,floor){
  const q=key==="KeyQ";
  if(q?p.crown:p.dream)return;
  if(q)p.crown=8;else p.dream=6;
  const pitch={"abdesamed-new":450,manar:620,yasser:155,anaghim:320}[p.id];
  fx.tone(q?pitch:pitch*2,q?pitch*3:pitch/2,.65,.3);
  if(p.id==="manar"){
    if(q){
      for(let i=0;i<7;i++){
        const origin=p.x+82;
        bolts.push({id:p.id,x:origin,origin,y:floor-p.z-155+(i-3)*24,
          damage:15,color:p.color,wait:i*.075});
      }
    }else for(const ally of team){
      if(ally.hp && Math.abs(ally.x-p.x)<=410){
        ally.hp=Math.min(100,ally.hp+32);
        ally.heal=1.25;
      }
    }
    return;
  }
  const damage=q?({"abdesamed-new":62,yasser:88,anaghim:40})[p.id]:16;
  strike(p,damage,bolts,floor);
}
function strike(p,damage,bolts,floor){
  bolts.push({x:989,y:floor-155,color:p.color,damage});
}
export function tick(p,dt,bolts,floor){
  const before=p.dream,charge=p.crown;
  p.dream=Math.max(0,before-dt);
  p.crown=Math.max(0,charge-dt);
  p.heal=Math.max(0,p.heal-dt);
  p.shot=Math.max(0,p.shot-dt);
  if(!p.hp)return;
  if(p.id!=="manar" && before>3 && Math.ceil(before*2)>Math.ceil(p.dream*2))
    strike(p,16,bolts,floor);
  if(p.id==="anaghim")for(const threshold of [7.72,7.44])
    if(charge>threshold && p.crown<=threshold)strike(p,36,bolts,floor);
}
function ring(c,x,y,w,h,rotation=0){
  c.beginPath();c.ellipse(x,y,w,h,rotation,0,Math.PI*2);c.stroke();
}
function petal(c,x,y,a){
  c.fillStyle="#e61a58";c.strokeStyle="#ffb0c6";
  c.beginPath();c.ellipse(x,y,10,5,a,0,Math.PI*2);c.fill();c.stroke();
}
export function missile(c,b,t){
  if(b.origin===undefined || b.wait>0)return;
  if(b.snow)return ice.drawSnowball(c,b,t);
  c.save();c.translate(b.x,b.y);
  c.lineWidth=2;c.strokeStyle=b.color;
  // One halo per projectile, rather than a separate blur for every petal or ring.
  const aura=c.createRadialGradient(0,0,2,0,0,45);
  aura.addColorStop(0,b.color+"a8");aura.addColorStop(1,b.color+"00");
  c.fillStyle=aura;c.fillRect(-45,-45,90,90);
  if(b.id==="manar"){
    c.strokeStyle="#ff9ec288";c.lineWidth=3;
    c.beginPath();c.moveTo(0,0);
    for(let i=1;i<=10;i++)c.lineTo(-i*10,Math.sin(t*22+i)*13);
    c.stroke();
    c.lineWidth=2;
    for(let i=0;i<9;i++)petal(c,-i*9,Math.sin(t*22+i)*13,t*12+i);
    for(let i=0;i<6;i++){c.rotate(Math.PI/3);petal(c,9,0,.8);}
    c.fillStyle="#fff2f7";c.beginPath();c.arc(0,0,4,0,Math.PI*2);c.fill();
  }else if(b.id==="yasser"){
    c.strokeStyle="#fff7b8";c.lineWidth=2.5;
    c.beginPath();c.moveTo(10,0);c.lineTo(-76,0);c.stroke();
    for(let i=0;i<5;i++){
      c.strokeStyle=i%2?"#89ffff":b.color;
      c.lineWidth=i===0?3:2;
      ring(c,-i*15,0,10,34-i*4+Math.sin(t*23+i)*4);
    }
    c.fillStyle="#ffffff";c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();
  }else{
    c.strokeStyle="#d98aff";c.lineWidth=2.5;
    c.beginPath();c.moveTo(0,0);
    for(let i=1;i<=11;i++)c.lineTo(-i*9,16*Math.sin(i*5+t*33));
    c.stroke();
    c.strokeStyle="#ffffffcc";c.lineWidth=1.5;
    c.beginPath();c.moveTo(0,0);
    for(let i=1;i<=10;i++)c.lineTo(-i*9,-10*Math.sin(i*4+t*33));
    c.stroke();
    c.rotate(t*5);c.fillStyle="#58228c";c.strokeStyle="#f3d2ff";c.beginPath();
    for(let i=0;i<8;i++){c.lineTo(i%2?9:31,0);c.rotate(Math.PI/4);}
    c.closePath();c.fill();c.stroke();
    c.fillStyle="#ffffff";c.beginPath();c.arc(0,0,5,0,Math.PI*2);c.fill();
  }
  c.restore();
}
export function field(c,p,t,y){
  if(p.id==="abdesamed-new")ice.drawIce(c,p,t,y);
  c.save();c.strokeStyle=p.color;c.lineWidth=3;
  if(p.id==="manar" && p.crown>7.2){
    const phase=1-(8-p.crown)/.8;
    c.globalAlpha=phase;
    c.strokeStyle="#ff5c96";
    ring(c,p.x,y-8,86*(1.3-.3*phase),19);
    c.strokeStyle="#ffc2da";
    ring(c,p.x,y-8,52*(1.3-.3*phase),11);
  }
  if(p.heal>0){
    const a=Math.min(1,p.heal*3);
    c.globalAlpha=a;
    const beam=c.createLinearGradient(0,y,0,y-310);
    beam.addColorStop(0,"#88ffb266");
    beam.addColorStop(1,"#88ffb200");
    c.fillStyle=beam;
    c.fillRect(p.x-84,y-310,168,310);
    c.strokeStyle="#93ffb0";ring(c,p.x,y-15,112,24);
    c.strokeStyle="#ffc4df";ring(c,p.x,y-15,74+8*Math.sin(t*8),15);
    for(let i=0;i<22;i++)petal(c,p.x+98*Math.sin(t*6+i),y-(i*47+t*235)%300,t+i);
  }
  if(p.id==="yasser"){
    if(p.crown>7.35){
      const f=(8-p.crown)/.65;
      const sx=p.x+(1060-p.x)*f;
      const aura=c.createRadialGradient(sx,y-154,10,sx,y-154,120);
      aura.addColorStop(0,"#ffeb9966");aura.addColorStop(1,"#ffeb9900");
      c.fillStyle=aura;c.fillRect(sx-120,y-274,240,240);
      for(let i=0;i<5;i++){
        c.strokeStyle=i%2?"#96ffff":"#ffdc6b";
        c.lineWidth=4-i*.5;
        ring(c,sx-i*30,y-154,34,58+f*106);
      }
      c.strokeStyle="#96ffffaa";c.lineWidth=2;
      c.beginPath();c.ellipse(sx,y-8,88,16,0,0,Math.PI*2);c.stroke();
    }
    if(p.dream>3){
      c.strokeStyle="#94ffff88";c.lineWidth=2.5;
      ring(c,1040,y-8,186,28);
      for(let i=-12;i<=12;i++){
        const h=22+68*Math.abs(Math.sin(t*12+i*.6));
        const bx=1040+14*i;
        c.fillStyle=i%2?"#ffdc82":"#8ffaff";
        c.fillRect(bx,y-105-h,4,h*2);
        c.fillStyle="#ffffff";
        c.fillRect(bx-1,y-105-h-5,6,3);
      }
    }
  }
  if(p.id==="anaghim"){
    if(p.crown>7.16){
      const x=1000+Math.floor((8-p.crown)/.28)*55;
      c.fillStyle="#2a0952cc";c.strokeStyle="#e59eff";c.lineWidth=2.5;
      c.beginPath();c.ellipse(x,108,68,18,0,0,Math.PI*2);c.fill();c.stroke();
      c.strokeStyle=p.color;c.lineWidth=11;
      c.beginPath();c.moveTo(x,108);
      const pts=[[x,108]];
      for(let i=1;i<=16;i++){
        const lx=x+Math.sin(i*17+Math.floor(t*16))*49,ly=108+30*i;
        c.lineTo(lx,ly);
        pts.push([lx,ly]);
      }
      c.stroke();c.strokeStyle="#f7d5ff";c.lineWidth=4;c.stroke();
      c.strokeStyle="#d68aff";c.lineWidth=2;
      for(let k=4;k<12;k+=4){
        const [bx,by]=pts[k];
        c.beginPath();c.moveTo(bx,by);
        c.lineTo(bx+(k%8?44:-44),by+42);c.lineTo(bx+(k%8?70:-70),by+95);
        c.stroke();
      }
      c.strokeStyle="#f4ccff";c.lineWidth=3;
      c.beginPath();c.ellipse(x,y-4,76,16,0,0,Math.PI*2);c.stroke();
    }
    if(p.dream>3){
      c.strokeStyle="#dca3ffaa";c.lineWidth=2.5;
      ring(c,1050,y-8,175,26);
      for(let i=0;i<9;i++){
        c.strokeStyle=i%2?"#a6f7ff":"#d07aff";
        c.lineWidth=2.5;
        ring(c,1050,y-(i*34+t*220)%290,132+48*Math.sin(i+t*4),25,.19*Math.sin(t*8+i));
      }
    }
  }
  c.restore();
}
