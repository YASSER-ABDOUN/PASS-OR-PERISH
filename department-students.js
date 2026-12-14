import {strideIncrement} from "./department-movement.js";
import {canStand,canReach} from "./department-geometry.js";

// Two coordinates mark a reading spot. Four mark the ends of a patrol.
export const locations=[
  [[370,890,610,890],[530,1100,885,1100],[690,310,690,705],
   [1200,840,1200,1090],[1330,890,1550,890],[1920,890,2310,890],[2090,1150,2460,1150],
   [458,308],[945,362],[442,615],[965,615],[1470,785],[2070,785],[1770,1100]],
  [[385,940,385,1040],[720,510,720,716],[1190,840,1190,1110],
   [1330,940,1740,940],[1970,940,2390,940],[1490,1150,1790,1150],[2010,785,2290,785],
   [425,308],[545,362],[950,308],[505,615],[880,615],[1620,785],[2380,1100]],
  [[330,940,330,1015],[628,362,856,362],[475,545,738,545],
   [1195,785,1430,785],[1430,990,1710,990],[1960,940,2320,940],[2050,785,2330,785],
   [845,256],[850,545],[452,840],[1210,1100],[1690,785],[2035,1040],[2440,990]],
  // Keep the guide, entrance steps and spawn clear.
  [[883,614,883,725],[708,789,803,789],[948,790,1120,790],
   [1058,569,1264,569],[1158,606,1158,736],[873,337,873,480],
   [619,308,809,308],[1260,306,1375,306],[1158,118,1158,218],
   [987,663],[425,637],[1037,736]]
];

// Sprite coordinates in the four 672px columns of npc.jpeg.
const frames=new Map();
// Jacket, trousers, trim and pattern.
const outfits=[
 ["#d5a67f","#41566e","#fceacc","plain"],
 ["#305889","#283045","#ebf3ff","varsity"],
 ["#368073","#39434a","#e6c377","pockets"],
 ["#a73d57","#353044","#f5ddbc","stripe"],
 ["#735394","#394362","#f1e0ff","varsity"],
 ["#384052","#596477","#ffb650","zip"]
];
function colorize(ctx,index,profile,back){
 const [jacket,,trim,style]=outfits[index];
 const patch=ctx.getImageData(0,24,36,16),p=patch.data;
 const rgb=[1,3,5].map(i=>parseInt(jacket.slice(i,i+2),16));
 for(let i=0;i<p.length;i+=4){
   const x=(i/4)%36,y=24+Math.floor(i/144);
   if(!p[i+3]||p[i+2]>186||p[i]-p[i+2]<13)continue;
   if(y<28 && Math.abs(x-18)<(profile?7:5))continue;
   if(y>=38 && (profile?Math.abs(x-18)<4:Math.abs(x-18)>9))continue;
   const shade=p[i]/210;
   for(let j=0;j<3;j++)p[i+j]=Math.min(255,Math.round(rgb[j]*shade));
 }
 ctx.putImageData(patch,0,24);
 ctx.fillStyle=trim;
 if(style==="stripe"){
   if(profile||back)ctx.fillRect(profile?13:9,33,profile?10:18,1);
   else for(const x of [8,21])ctx.fillRect(x,33,7,1);
 }
 if(style==="varsity"){
   for(const x of profile?[16]:[7,25])for(const y of [31,33])ctx.fillRect(x,y,4,1);
   if(!back&&!profile)ctx.fillRect(21,30,2,2);
 }
 if(style==="pockets"&&!back&&!profile){
   for(const x of [11,22])ctx.fillRect(x,34,3,1);
 }
 if(style==="zip"&&!back)ctx.fillRect(profile?22:18,29,1,10);
}
export async function loadStudentArt(){
 const sheet=new Image();
 sheet.src=new URL("./npc.jpeg",import.meta.url);
 await sheet.decode();

 for(const [i,key] of ["down","up","left","right"].entries()){
   const sprite=document.createElement("canvas");
   sprite.width=540;sprite.height=840;
   const ctx=sprite.getContext("2d");
   ctx.drawImage(sheet,66+i*672,200,540,840,0,0,540,840);
   // Clip only the outside margins of each scanline, preserving the white shirt.
   const pixels=ctx.getImageData(0,0,540,840).data;
   const pale=index=>pixels[index]>209 && pixels[index+1]>209 && pixels[index+2]>204;
   for(let y=0;y<840;y++){
     let l=0,r=539;
     while(l<540 && pale((540*y+l)*4))l++;
     while(r>=l && pale((540*y+r)*4))r--;
     ctx.clearRect(0,y,l,1);
     ctx.clearRect(r+1,y,539-r,1);
   }
   for(let y=0;y<105;y++)for(let x=0;x<540;x++){
     if(pale((540*y+x)*4))ctx.clearRect(x,y,1,1);
   }
   for(let index=0;index<outfits.length;index++){
     const body=document.createElement("canvas");
     body.width=36;body.height=44;
     const b=body.getContext("2d",{willReadFrequently:true});
     b.imageSmoothingQuality="high";
     const profile=i>=2;
     b.drawImage(sprite,0,0,540,840,4,0,28,43);
     if(index){
       if(key==="left"){b.translate(36,0);b.scale(-1,1)}
       colorize(b,index,profile,key==="up");
     }
     const poses=[];
     for(const step of [0,1,0,-1]){
       const frame=document.createElement("canvas");
       frame.width=36;frame.height=56;
       const c=frame.getContext("2d");
       for(const side of [-1,1]){
         const swing=step*side;
         const hip=18+side*(profile?1:3);
         const foot=profile?hip+swing*4:hip;
         const y=54-(swing<0?2:0);
         for(let row=38;row<y;row++){
           const x=Math.round(hip+(foot-hip)*(row-38)/(y-38));
           c.fillStyle="#242232";c.fillRect(x-3,row,6,1);
           c.fillStyle=outfits[index][1];c.fillRect(x-2,row,4,1);
           c.fillStyle="#ffffff26";c.fillRect(x-2,row,1,1);
         }
         const toe=foot-3+(profile?(i===2?-1:1):0);
         c.fillStyle="#302933";c.fillRect(toe,y-2,6,4);
         c.fillStyle="#eedfcd";c.fillRect(toe,y,6,1);
       }
       c.drawImage(body,0,step?1:0);
       poses.push(frame);
     }
     frames.set(key+index,poses);
   }
 }
}
const ink="#252431";
// Draw bent sleeves and palms in local sprite coordinates.
export function applaud(c,t,sleeve,trim,skin="#ffbf92",elbow=12){
 const open=(1+Math.cos(t*14))*.5;
 const palm=2.1+open*7;
 c.save();
 c.lineCap="round";
 for(const side of [-1,1]){
   c.save();
   c.scale(side,1);
   function stroke(x,y,u,v,w,color){
     c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
     c.lineWidth=w;c.strokeStyle=color;c.stroke();
   }
   const y=-38+open*2;
   stroke(elbow,-29,palm+2,y+4,10,ink);
   stroke(elbow,-29,palm+2,y+4,8,sleeve);
   stroke(elbow,-32,palm+3,y+2,1.2,trim);
   stroke(palm+3,y+5,palm+2,y+4,7,trim);
   stroke(palm+1,y+2,palm-0.3,y-2,6,"#64363a");
   stroke(palm+1,y+2,palm-0.3,y-2,4.4,skin);
   stroke(palm-.6,y+1,palm-.9,y-1,1.4,"#ffdbb5");
   if(open<.13)stroke(5,-45,8,-48,1.6,"#ffe4a5");
   c.restore();
 }
 c.restore();
}
function drawStudent(c,{x,y,scale,id,clock,stride,speed,reading,direction,cheering}){
 if(cheering){speed=0;reading=false;direction="down"}
 const skin="#efb48d";
 const pose=speed>2?Math.floor(stride/2)%4:0;
 c.save();
 c.translate(x,y);
 c.imageSmoothingEnabled=false;
 const w=Math.round(scale*50),h=Math.round(scale*78);
 c.drawImage(frames.get(direction+(id%outfits.length))[pose],-Math.round(w/2),-h,w,h);
 if(cheering){
   c.scale(scale,scale);
   const [sleeve,,trim]=outfits[id%outfits.length];
   c.beginPath();c.moveTo(-4,-46);c.quadraticCurveTo(0,-41,4,-46);
   c.strokeStyle="#572932";c.lineWidth=1.8;c.stroke();
   applaud(c,clock,sleeve,trim);
   c.restore();
   return;
 }
 c.scale(scale*2,scale*2);
 const r=(a,b,w,h,color)=>{c.fillStyle=color;c.fillRect(a,b,w,h)};
 if(reading){
   const cover=id%2?"#ab4936":"#317278";
   r(-9,-16,18,7,ink);r(-8,-15,16,6,cover);
   for(const a of [-7,1]){
     r(a,-17,7,6,"#c59967");r(a,-17,6,5,"#fff0bd");
     r(a+1,-16,4,1,"#af876a");r(a+1,-14,3,1,"#c8a374");
   }
   const turn=clock%4.6;
   if(turn<.7){
     const w=Math.round(6*Math.cos(turn*Math.PI/.7));
     r(Math.min(0,w),-18,Math.abs(w)+1,6,"#fffbe1");
   }
   for(const sign of [-1,1]){
     const a=sign*7.8;
     r(a-1.45,-13.6,2.9,3.5,"#773f2e");
     r(a-1.15,-13.3,2.3,2.75,skin);
     r(a-sign*1.3-.5,-13.1,1,1.6,"#ffceab");
     r(a-.85,-11.75,1.65,.25,"#bf7959");
   }
 }
 c.restore();
}
const pack={manifest:{frameWidth:54,frameHeight:88,anchor:{x:27,y:84}},draw:drawStudent};

export function createStudents(data,floor){
 return locations[floor].map(([ax,ay,bx,by],i)=>{
   const reading=bx===undefined,id=i+floor*16;
   if(!canStand(data,ax,ay)||(!reading&&!canReach(data,ax,ay,bx,by)))return null;
   const t=reading?0:((i*37+13)%91)/100;
   return {id,spritePack:pack,scale:(data.player?.scale ?? 1)*(.86+(i%4)*.035),reading,clock:id*1.71,stride:0,
     direction:"down",moving:false,speed:0,wait:0,goal:i%2,
     ends:[[ax,ay],[bx,by]],x:reading?ax:ax+(bx-ax)*t,y:reading?ay:ay+(by-ay)*t};
 }).filter(Boolean);
}

export function updateStudents(students,player,dt){
 for(const s of students){
   s.clock+=dt;
   if(s.reading || s.cheering)continue;
   s.moving=false;
   const [x,y]=s.ends[s.goal],dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy);
   const facing=Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy>0?"down":"up";
   if(s.wait>0){
     s.wait=Math.max(0,s.wait-dt);
     if(s.wait<.18 && d>0)s.direction=facing;
     continue;
   }
   if(d<.01){
     s.goal=1-s.goal;
     s.wait=1.1+(s.id%4)*.45;
     s.speed=0;
     continue;
   }
   // Leave room for the player. Wait briefly before reversing if still blocked.
   const ahead=((player.x-s.x)*dx+(player.y-s.y)*dy)/d;
   const offset=Math.abs((player.x-s.x)*dy-(player.y-s.y)*dx)/d;
   const spacing=player.scale ?? 1;
   const gap=ahead>0 && offset<34*spacing ? ahead-Math.sqrt((42*spacing)**2-offset**2) : Infinity;
   const remaining=Math.min(d,gap);
   const cruise=(78+(s.id%5)*6)*s.scale;
   const target=Math.min(cruise,Math.sqrt(2*245*Math.max(0,remaining)));
   s.speed+=Math.max(-340*dt,Math.min(275*dt,target-s.speed));
   const distance=Math.min(remaining,s.speed*dt);
   if(remaining<.01){
     s.speed=0;
     s.blocked=(s.blocked||0)+dt;
     const [ox,oy]=s.ends[1-s.goal];
     if(s.blocked>.85 && Math.hypot(ox-s.x,oy-s.y)>20){
       s.goal=1-s.goal;s.wait=.4;s.blocked=0;
     }
     continue;
   }
   s.blocked=0;
   s.direction=facing;
   s.x+=dx*distance/d;s.y+=dy*distance/d;
   s.stride+=strideIncrement(distance,s.scale);
   s.moving=distance>0;
 }
}
