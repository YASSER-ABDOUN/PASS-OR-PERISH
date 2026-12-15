import {strideIncrement} from "./department-movement.js";
import {canStand,canReach} from "./department-geometry.js";

// Two coordinates mark a hiding spot in a room/corner. Four mark an anxious room patrol.
export const locations=[
  // Ground floor (LINUS at 1700, 898): hidden in North/South computer labs & classrooms, zero in hallways or clipping covers.
  [[1475,732],[1810,789],[1475,1165],[2275,1165],[900,648],
   [1500,1051,1830,1051]],
  // First floor (AL-KHAWARIZMI at 704, 389): hidden in classrooms beside boss & East lab, zero in hallways or clipping covers.
  [[365,228],[949,348],[351,522],[955,630],[1856,1162],
   [1410,771,1710,771]],
  // Second floor (AKASHA at 492, 312): hidden in Upper Library, reading room & office without clipping shelves/tables.
  [[622,212],[855,580],[475,585],[1145,759],[1309,1154],
   [1145,813,1445,813]],
  // Campus outdoors: keep the guide, entrance steps and spawn clear; patrol routes pass near the cursed department.
  [[883,614,883,740],[1058,569,1310,569],[1158,590,1158,750],
   [873,310,873,490],[619,308,809,308],[425,637]]
];

// Bounding box of the Department building and entrance steps on the main campus map.
const DEPARTMENT_ZONE={minX:916,maxX:1170,minY:450,maxY:560};
const PANIC_ENTER=85;
const STARTLE_TIME=.28;

const FLOOR_WHISPERS=[
  [
    "Shh... Don't let LINUS hear you... he breaks anyone who fails!",
    "Stay low... I froze the second I felt LINUS down the hall...",
    "Watch his logic... one mistake and you're trapped here!"
  ],
  [
    "Keep quiet... AL-KHAWARIZMI counts every breath in this hall...",
    "Don't walk near the stairs... his equations are watching us!",
    "My legs won't stop shaking... please break his curse!"
  ],
  [
    "AKASHA's gaze freezes the whole library... don't rush in!",
    "I can feel the Chancellor watching from the shadows...",
    "Pass her trial... otherwise none of us will ever leave!"
  ]
];
const REMAINING_WHISPERS=[
  "He's down... but the department is still trembling from the other curses!",
  "One curse broke, yet the hallways still feel haunted..."
];

export const AMBIENT_THOUGHTS=[
  "I just want to go home...",
  "Why is everyone disappearing?",
  "I shouldn't have come here...",
  "What if I'm next?",
  "I can't remember my own name...",
  "They're watching us...",
  "Please... let this be a nightmare."
];
export const OUTDOOR_THOUGHTS=[
  "I hope nothing happens today...",
  "Something feels wrong around here...",
  "I should stay away from that building...",
  "Why do I feel like something is watching me?"
];
const THOUGHT_DISPLAY_SECONDS=3;
const THOUGHT_WAIT_MIN=2;
const THOUGHT_WAIT_MAX=4;

export function deptDistance(x,y){
  const dx=Math.max(DEPARTMENT_ZONE.minX-x,0,x-DEPARTMENT_ZONE.maxX);
  const dy=Math.max(DEPARTMENT_ZONE.minY-y,0,y-DEPARTMENT_ZONE.maxY);
  return Math.hypot(dx,dy);
}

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
function drawStudent(c,{x,y,scale,id,clock,stride,speed,reading,direction,cheering,scared,panicked,crouching,freezeTimer=0,bossAlive=false,startle=0}){
 if(cheering){speed=0;reading=false;scared=false;panicked=false;crouching=false;freezeTimer=0;startle=0;direction="down"}
 const skin="#efb48d";
 const pose=speed>2?Math.floor(stride/2)%4:0;
 const startleLift=startle>0?Math.sin((startle/STARTLE_TIME)*Math.PI)*7*scale:0;
 const tense=crouching || freezeTimer>0;
 const shiverX=scared
   ?(panicked?Math.sin(clock*46+id)*.85:tense?Math.sin(clock*44+id)*1.4:reading?Math.sin(clock*36+id)*1.15:Math.sin(clock*26+id)*.55)*scale
   :0;
 c.save();
 c.translate(x+shiverX,y-startleLift+(crouching?3*scale:0));
 if(crouching)c.scale(1.02,.91);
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
 if(reading && !scared){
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
 if(scared){
   if(direction==="down"){
     // Wide frightened eyes aligned to the sprite's glasses when crouching or frozen in terror.
     if(tense){
       const lookShift=Math.sin(clock*3.4+id)>.35?.3:Math.sin(clock*3.4+id)<-.35?-.3:0;
       for(const ex of [-3.3,1.6]){
         r(ex,-30.5,1.7,2.0,"#fff8f0");
         r(ex+.45+lookShift,-29.9,.85,1.0,"#1d152a");
       }
     }
     // Worried trembling mouth and raised defensive hands when cowering or panicked.
     const mouthOpen=tense || panicked || startle>0 || (reading && Math.sin(clock*10+id)>-.2);
     r(-1.3,-26.4,2.6,mouthOpen?1.5:.9,"#3a1929");
     if(mouthOpen)r(-.75,-26.0,1.5,.75,"#9c3f58");
     if(tense || reading || panicked || startle>0){
       const jy=Math.sin(clock*34+id)*.35;
       const handY=crouching?-22.8:-20.6;
       for(const sign of [-1,1]){
         const hx=sign*(crouching?3.6:4.2);
         r(hx-1.15,handY+jy,2.3,2.5,"#5b312a");
         r(hx-.85,handY+.3+jy,1.7,1.9,skin);
       }
     }
   }else if((direction==="left" || direction==="right") && (tense || reading || panicked || startle>0)){
     const jy=Math.sin(clock*34+id)*.35;
     const dirSign=direction==="right"?1:-1;
     const hx=dirSign*(crouching?4.1:4.6);
     const handY=crouching?-22.6:-20.4;
     r(hx-1.15,handY+jy,2.3,2.5,"#5b312a");
     r(hx-.85,handY+.3+jy,1.7,1.9,skin);
   }
   // Animated pixel sweat drop beside the head.
   const sweatPhase=(clock*(panicked||tense?2.2:1.25)+id*.37)%1.6;
   if(sweatPhase<1 || panicked || tense || reading){
     const dropY=-32.5+(sweatPhase%1)*4.5;
     const sx=direction==="left"?6.4:-7.4;
     r(sx-.4,dropY-.8,1.8,2.8,"#1a3357");
     r(sx,dropY,1.1,1.7,"#74dcff");
     r(sx,dropY,0.6,0.7,"#ebfbff");
   }
   // Double shiver lines around crouching/frozen students so fear reads from every angle.
   if((tense || reading) && Math.sin(clock*16+id)>-.5){
     r(-10.2,-33.5,1,2.2,"#b9d8ff");r(-11.4,-32.5,1,1.6,"#79a8ef");
     r(9.2,-33.5,1,2.2,"#b9d8ff");r(10.4,-32.5,1,1.6,"#79a8ef");
     if(tense){
       r(-10.8,-24.5,1,2,"#9fc4ff");
       r(9.8,-24.5,1,2,"#9fc4ff");
     }
   }
   // Dread / panic mark above head when frozen by boss aura indoors or fleeing outdoors.
   if(startle>0 || panicked || (freezeTimer>0 && bossAlive)){
     const pop=Math.sin(clock*42)*0.4;
     const badgeColor=panicked||startle>0?"#ff495c":"#d67aff";
     const coreColor=panicked||startle>0?"#ffe48d":"#fff2ff";
     r(-1.6,-46.5+pop,3.2,6.2,"#210f28");
     r(-1,-45.7+pop,2,3.4,badgeColor);
     r(-.6,-45.3+pop,1.2,2.2,coreColor);
     r(-1,-41.7+pop,2,1.1,badgeColor);
     if(startle>0 || freezeTimer>0){
       r(-4.8,-44.8,1.6,.9,coreColor);
       r(3.2,-44.8,1.6,.9,coreColor);
     }
   }
 }
 c.restore();
}
const pack={manifest:{frameWidth:54,frameHeight:88,anchor:{x:27,y:84}},draw:drawStudent};

export function createStudents(data,floor){
 const campus=floor===3;
 return locations[floor].map(([ax,ay,bx,by],i)=>{
   const reading=bx===undefined,id=i+floor*16;
   if(!canStand(data,ax,ay)||(!reading&&!canReach(data,ax,ay,bx,by)))return null;
   const t=reading?0:((i*37+13)%91)/100;
   return {id,floor,spritePack:pack,scale:(data.player?.scale ?? 1)*(.86+(i%4)*.035),reading,campus,
     scared:true,panicked:false,crouching:false,freezeTimer:0,nextFreeze:1.8+(i%4)*1.1,
     bossAlive:!campus,whisperText:"",whisperTimer:0,whisperCount:0,
     thoughtText:"",thoughtTimer:0,thoughtCooldown:.6+(i%5)*.7,
     startle:0,fleeCooldown:0,
     clock:id*1.71,stride:0,direction:"down",moving:false,speed:0,wait:0,goal:i%2,
     ends:[[ax,ay],[bx,by]],x:reading?ax:ax+(bx-ax)*t,y:reading?ay:ay+(by-ay)*t};
 }).filter(Boolean);
}

export function nearbyScaredStudent(map,player){
  if(!map?.students?.length)return null;
  let nearest=null,best=62;
  for(const s of map.students){
    if(s.campus || !s.scared || s.cheering)continue;
    const dist=Math.hypot(s.x-player.x,s.y-player.y);
    if(dist<=best && canReach(map.data,player.x,player.y,s.x,s.y)){
      nearest=s;best=dist;
    }
  }
  return nearest?{type:"student",item:nearest}:null;
}

export function whisperFromStudent(student,floor,boss,remainingBosses=2){
  const pool=boss&&!boss.dead
    ?(FLOOR_WHISPERS[floor]??FLOOR_WHISPERS[0])
    :remainingBosses<=1
      ?["Only one curse remains... please end this nightmare!","You're so close! One last boss holds the exit!"]
      :REMAINING_WHISPERS;
  const idx=(student.id+(student.whisperCount||0))%pool.length;
  const text=pool[idx];
  student.whisperText=text;
  student.whisperTimer=3.2;
  student.whisperCount=(student.whisperCount||0)+1;
  return text;
}

export function drawStudentWhispers(ctx,students,mapWidth=Infinity){
  for(const s of students){
    if(s.cheering)continue;
    const hasWhisper=s.whisperTimer>0 && Boolean(s.whisperText);
    const hasThought=!hasWhisper && s.scared && s.thoughtTimer>0 && Boolean(s.thoughtText);
    if(!hasWhisper && !hasThought)continue;
    const remaining=hasWhisper?s.whisperTimer:s.thoughtTimer;
    const duration=hasWhisper?3.2:THOUGHT_DISPLAY_SECONDS;
    const fadeIn=Math.min(1,(duration-remaining)/.25);
    const fadeOut=Math.min(1,remaining/.4);
    const alpha=Math.min(fadeIn,fadeOut);
    if(alpha<=0)continue;
    const raw=hasWhisper?s.whisperText:s.thoughtText;
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.font=hasWhisper?"600 9.5px Georgia, serif":"italic 9px Georgia, serif";
    const text=raw.length>46?raw.slice(0,43)+"…":raw;
    const w=Math.min(220,ctx.measureText(text).width+16);
    const h=19;
    const headY=s.y-(s.crouching?72:78)*s.scale;
    const bx=Math.round(Math.max(8,Math.min(mapWidth-w-8,s.x-w/2)));
    const by=Math.round(Math.max(8,headY-(hasThought?13:8)-h));
    const cx=bx+w/2;
    ctx.fillStyle=hasWhisper?"rgba(18, 9, 34, .92)":"rgba(15, 11, 30, .86)";
    ctx.strokeStyle=hasWhisper?"rgba(218, 174, 255, .78)":"rgba(176, 198, 255, .58)";
    ctx.lineWidth=1;
    ctx.beginPath();
    ctx.roundRect(bx,by,w,h,hasThought?9:5);
    ctx.fill();
    ctx.stroke();
    if(hasThought){
      const dotX=Math.max(bx+10,Math.min(bx+w-10,s.x));
      for(const [dy,r] of [[3.5,2.2],[7.8,1.4]]){
        ctx.beginPath();
        ctx.arc(dotX+(r>1.8?-2:1),by+h+dy,r,0,Math.PI*2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.fillStyle=hasWhisper?"#f7e4ff":"#dce8ff";
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillText(text,cx,by+h/2+.5,w-10);
    ctx.restore();
  }
}

function directionToward(ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay;
  return Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up");
}

function pickThought(previous,campus=false){
  const pool=campus?OUTDOOR_THOUGHTS:AMBIENT_THOUGHTS;
  const choices=pool.filter(t=>t!==previous);
  return choices[Math.floor(Math.random()*choices.length)]??pool[0];
}

export function updateStudents(students,player,dt,options={}){
 const cursed=options.cursed!==false;
 const boss=options.boss??null;
 const bossAlive=Boolean(boss && !boss.dead);
 for(const s of students){
   s.clock+=dt;
   if(s.whisperTimer>0){
     s.whisperTimer=Math.max(0,s.whisperTimer-dt);
     if(!s.whisperTimer)s.whisperText="";
   }
   if(!cursed || s.cheering){
     s.scared=false;s.panicked=false;s.crouching=false;s.freezeTimer=0;s.startle=0;s.fleeCooldown=0;
     s.bossAlive=false;s.whisperTimer=0;s.whisperText="";s.thoughtTimer=0;s.thoughtText="";
     if(s.cheering)continue;
   }else{
     s.scared=true;
     s.bossAlive=!s.campus && bossAlive;
     if(s.whisperTimer>0){
       s.thoughtTimer=0;
     }else if(s.thoughtTimer>0){
       s.thoughtTimer=Math.max(0,s.thoughtTimer-dt);
       if(s.thoughtTimer===0){
         s.thoughtText="";
         s.thoughtCooldown=THOUGHT_WAIT_MIN+Math.random()*(THOUGHT_WAIT_MAX-THOUGHT_WAIT_MIN);
       }
     }else{
       s.thoughtCooldown=(s.thoughtCooldown??THOUGHT_WAIT_MIN)-dt;
       if(s.thoughtCooldown<=0){
         s.thoughtText=pickThought(s.lastThought,s.campus);
         s.lastThought=s.thoughtText;
         s.thoughtTimer=THOUGHT_DISPLAY_SECONDS;
       }
     }
   }
   if(s.reading){
     s.speed=0;s.moving=false;
     s.crouching=!s.campus && s.scared;
     if(s.scared){
       if(!s.campus && boss){
         const phase=Math.floor(s.clock*.55+s.id)%3;
         const bossDir=directionToward(s.x,s.y,boss.x,boss.y);
         const safeBossDir=bossDir==="up"?"down":bossDir;
         s.direction=phase===0?safeBossDir:phase===1?"down":(safeBossDir==="left"?"right":"left");
       }else{
         const look=Math.floor(s.clock*.75+s.id)%4;
         s.direction=s.campus?["down","right","up","down"][look]:["down","left","down","right"][look];
       }
     }
     continue;
   }
   if(s.scared && !s.campus){
     if(bossAlive && boss){
       if(s.freezeTimer>0){
         s.freezeTimer=Math.max(0,s.freezeTimer-dt);
         s.crouching=true;
         s.speed=0;s.moving=false;
         s.direction=directionToward(s.x,s.y,boss.x,boss.y);
         if(s.freezeTimer===0){
           s.crouching=false;
           const d0=Math.hypot(s.ends[0][0]-boss.x,s.ends[0][1]-boss.y);
           const d1=Math.hypot(s.ends[1][0]-boss.x,s.ends[1][1]-boss.y);
           s.goal=d1>d0?1:0;
           s.nextFreeze=3.0+(s.id%4)*1.1;
         }
         continue;
       }
       s.nextFreeze=Math.max(0,(s.nextFreeze??2.5)-dt);
       const bossDist=Math.hypot(boss.x-s.x,boss.y-s.y);
       const endDist=Math.hypot(s.ends[s.goal][0]-boss.x,s.ends[s.goal][1]-boss.y);
       const otherDist=Math.hypot(s.ends[1-s.goal][0]-boss.x,s.ends[1-s.goal][1]-boss.y);
       if(s.nextFreeze<=0 || (bossDist<330 && endDist<otherDist)){
         s.freezeTimer=1.2+(s.id%3)*.35;
         s.crouching=true;
         s.speed=0;s.moving=false;
         s.direction=directionToward(s.x,s.y,boss.x,boss.y);
         continue;
       }
     }
     s.crouching=false;
   }
   if(s.scared && s.campus){
     s.fleeCooldown=Math.max(0,(s.fleeCooldown||0)-dt);
     if(!s.panicked && s.fleeCooldown<=0 && deptDistance(s.x,s.y)<PANIC_ENTER){
       const d0=deptDistance(s.ends[0][0],s.ends[0][1]);
       const d1=deptDistance(s.ends[1][0],s.ends[1][1]);
       s.goal=d1>d0?1:0;
       s.panicked=true;
       s.startle=STARTLE_TIME;
       s.wait=0;
       s.speed=0;
       const deptX=(DEPARTMENT_ZONE.minX+DEPARTMENT_ZONE.maxX)/2;
       const deptY=(DEPARTMENT_ZONE.minY+DEPARTMENT_ZONE.maxY)/2;
       s.direction=directionToward(s.x,s.y,deptX,deptY);
     }
     if(s.startle>0){
       s.startle=Math.max(0,s.startle-dt);
       s.moving=false;
       s.speed=0;
       continue;
     }
   }
   s.moving=false;
   const [x,y]=s.ends[s.goal],dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy);
   const facing=Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy>0?"down":"up";
   if(s.wait>0){
     s.wait=Math.max(0,s.wait-dt);
     if(s.wait<.18 && d>0)s.direction=facing;
     continue;
   }
   if(d<.01){
     if(s.panicked){
       s.panicked=false;
       s.fleeCooldown=1.4;
       s.wait=1.5+(s.id%3)*.45;
     }else{
       s.wait=1.1+(s.id%4)*.45;
     }
     s.goal=1-s.goal;
     s.speed=0;
     continue;
   }
   // Leave room for the player. Wait briefly before reversing if still blocked.
   const ahead=((player.x-s.x)*dx+(player.y-s.y)*dy)/d;
   const offset=Math.abs((player.x-s.x)*dy-(player.y-s.y)*dx)/d;
   const spacing=player.scale ?? 1;
   const gap=ahead>0 && offset<34*spacing ? ahead-Math.sqrt((42*spacing)**2-offset**2) : Infinity;
   const remaining=Math.min(d,gap);
   const baseCruise=(78+(s.id%5)*6)*s.scale;
   const cruise=s.panicked?baseCruise*2.05:s.scared&&!s.campus?baseCruise*1.12:baseCruise;
   const target=Math.min(cruise,Math.sqrt(2*(s.panicked?520:245)*Math.max(0,remaining)));
   const accel=(s.panicked?620:275)*dt;
   s.speed+=Math.max(-380*dt,Math.min(accel,target-s.speed));
   const distance=Math.min(remaining,s.speed*dt);
   if(remaining<.01){
     s.speed=0;
     s.blocked=(s.blocked||0)+dt;
     const [ox,oy]=s.ends[1-s.goal];
     const awayFromPlayer=Math.hypot(ox-player.x,oy-player.y)>Math.hypot(s.x-player.x,s.y-player.y);
     if(s.blocked>1.1 && Math.hypot(ox-s.x,oy-s.y)>20 && awayFromPlayer){
       s.goal=1-s.goal;s.wait=.4;s.blocked=0;
     }
     continue;
   }
   s.blocked=0;
   s.direction=facing;
   s.x+=dx*distance/d;s.y+=dy*distance/d;
   s.stride+=strideIncrement(distance*(s.panicked?1.2:1),s.scale);
   s.moving=distance>0;
 }
}
