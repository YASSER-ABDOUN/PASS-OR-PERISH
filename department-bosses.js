import {actorHeight} from "./department-characters.js";
import {canReach} from "./department-geometry.js";

// Coordinates in the collision maps, which are larger than the source images.
export const placements=[
  {name:"LINUS",x:1700,y:898},
  {name:"AL-KHAWARIZMI",x:704,y:389},
  {name:"AKASHA",x:492,y:312}
];

export function drawBossMarker(ctx,boss){
  if(!boss || boss.dead)return;
  const lift=Math.round(3*Math.sin(boss.elapsed*.004));
  ctx.save();
  const scale=boss.scale ?? 1;
  ctx.translate(boss.x,Math.round(boss.y-(actorHeight+12+lift)*scale));
  ctx.scale(scale,scale);
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.lineTo(-13,-13);
  ctx.lineTo(-6,-13);
  ctx.lineTo(-6,-21);
  ctx.lineTo(6,-21);
  ctx.lineTo(6,-13);
  ctx.lineTo(13,-13);
  ctx.closePath();
  ctx.lineJoin="round";
  ctx.lineWidth=4;
  ctx.strokeStyle="#32162a";
  ctx.stroke();
  const gold=ctx.createLinearGradient(0,-21,0,0);
  gold.addColorStop(0,"#fff9ba");
  gold.addColorStop(.48,"#ffda43");
  gold.addColorStop(1,"#ff8419");
  ctx.fillStyle=gold;
  ctx.fill();
  ctx.fillStyle="#fffceb";
  ctx.fillRect(-4,-19,8,2);
  ctx.restore();
}

let idleSheet;
export async function loadBoss(floor){
  if(!idleSheet){
    idleSheet=new Image();
    idleSheet.src="bosses/map-idle.png";
  }
  const npc={...placements[floor],elapsed:0,dead:false,failed:false,fall:0,scale:1};
  const chancellor=floor===2;
  const image=new Image();
  image.src=chancellor?"bosses/AKASHA/The_Disciplinary_Chancellor_ULTIMATE/chancellor-fight.png":
    "bosses/"+npc.name+"/fight.png";
  await Promise.all([image.decode(),idleSheet.decode()]);
  npc.spritePack={
    manifest:{frameWidth:96,frameHeight:88,anchor:{x:48,y:84}},
    draw(c,{x,y,elapsed,dead,fall}){
      c.save();
      c.translate(x,y);
      if(dead && fall<.42){
        const k=fall/.42;
        c.rotate((floor===1?-1:1)*k*.48);
        c.filter="brightness("+(1+2*Math.sin(k*Math.PI))+")";
      }
      if(!dead || fall<.42){
        const col=[0,1,2,1,3,1,2,1][Math.floor(elapsed/150)%8];
        const width=idleSheet.width/4;
        const top=[0,363,718][floor],bottom=[360,715,idleSheet.height][floor];
        const feet=[353,713,1075][floor];
        const scale=actorHeight/344;
        c.imageSmoothingEnabled=true;
        c.drawImage(idleSheet,Math.round(col*width),top,Math.floor(width),bottom-top,
          -width*scale/2,(top-feet)*scale,width*scale,(bottom-top)*scale);
      }else{
        c.filter="saturate(.28) brightness(.73)";
        if(chancellor)c.drawImage(image,836,836,418,418,-42,-79,84,84);
        else c.drawImage(image,941,942,313,312,-40,floor?-77:-76,80,80);
      }
      c.restore();
      if(dead && fall<1){
        c.save();
        c.translate(x,y-17);
        c.globalAlpha=1-fall;
        c.fillStyle=c.strokeStyle=["#74eaff","#ffbf66","#f69aff"][floor];
        c.shadowColor=c.fillStyle;
        c.shadowBlur=5;
        c.lineWidth=2;
        c.beginPath();c.ellipse(0,0,8+fall*60,4+fall*18,0,0,Math.PI*2);c.stroke();
        for(let i=0;i<27;i++){
          const angle=i*2.4,r=(9+fall*52)*(.68+.3*Math.sin(i*7));
          c.fillRect(Math.cos(angle)*r,-(15+fall*56)+Math.sin(angle)*r*.68,3,4);
        }
        c.restore();
      }
    }
  };
  return npc;
}

export function nearbyBoss(map,player){
  const npc=map.boss;
  if(!npc || npc.dead || Math.hypot(npc.x-player.x,npc.y-player.y)>98)return null;
  return canReach(map.data,player.x,player.y,npc.x,npc.y)?{type:"boss",item:npc}:null;
}

export function openEncounter(npc,hero,stats,finish){
  const frame=document.createElement("iframe");
  frame.id="encounter";
  frame.title="Side Fight - "+npc.name;
  frame.src="side-fight.html?"+new URLSearchParams({encounter:"1",boss:npc.name,hero,hp:stats.hp,ec:stats.ec,lp:stats.lp,muted:document.getElementById("sound").getAttribute("aria-pressed")==="false"?"1":"0"});
  const main=document.querySelector("main");
  function receive(event){
    if(event.source!==frame.contentWindow || event.origin!==location.origin)return;
    const result=event.data;
    if(result?.type!=="encounter-end" || result.boss!==npc.name)return;
    window.removeEventListener("message",receive);
    frame.remove();
    main.inert=false;
    finish(result);
  }
  window.addEventListener("message",receive);
  frame.onload=()=>frame.contentWindow?.focus();
  main.inert=true;
  document.body.append(frame);
  frame.focus();
}
