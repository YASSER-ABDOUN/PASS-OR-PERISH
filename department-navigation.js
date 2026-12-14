import {canReach,canStand} from "./department-geometry.js";
import {bindings} from "./game-controls.js";
import {CAMPUS,campusGuide,campusGate,groundExit} from "./department-campus.js";

function center(shape) {
  const n=shape.points.length;
  return shape.points.reduce((p,[x,y])=>({x:p.x+x/n,y:p.y+y/n}),{x:0,y:0});
}

export function objective(maps,floor,heard){
  const bosses=maps.slice(0,3).map(m=>m.boss);
  const count=bosses.filter(b=>b.dead).length;
  if(count===3){
    if(floor===CAMPUS)return null;
    if(floor===0)return {...center(groundExit),count,label:"Exit to campus",kind:"gate"};
    const down=maps[floor].data.stairs.find(s=>s.destination===floor-1);
    return {...center(down),count,label:down.label,kind:"stairs"};
  }
  if(floor===CAMPUS){
    return heard ? {...center(campusGate),count,label:"Enter the department",kind:"gate"}
      : {...campusGuide,count,label:"Talk to the guard",kind:"guard"};
  }
  const boss=bosses[floor];
  if(!boss.dead)return {x:boss.x,y:boss.y,count,label:(boss.failed?"Fight ":"Find ")+boss.name,kind:"boss"};
  const next=bosses.findIndex(b=>!b.dead);
  const destination=floor+Math.sign(next-floor);
  const stairs=maps[floor].data.stairs.find(s=>s.destination===destination);
  return {...center(stairs),count,label:stairs.label,kind:"stairs"};
}

const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const clear=(map,a,b)=>canReach(map,a.x,a.y,b.x,b.y);

// Grow a field from the objective. Yield between cells so the game can keep rendering.
// Parent links stay usable as the player moves, without repeating the search each frame.
export function routeField(map,goal,step=map.floor===CAMPUS?4:12){
  const cols=Math.ceil(map.width/step)+1;
  const nodes=new Map(), queue=[];
  const key=(x,y)=>Math.round(y/step)*cols+Math.round(x/step);
  const directions=[[step,0],[-step,0],[0,step],[0,-step]];
  if(map.floor===CAMPUS)directions.push([step,step],[step,-step],[-step,step],[-step,-step]);
  const root={x:goal.x,y:goal.y,parent:null};
  function* build(){
    for(let y=Math.floor(goal.y/step)*step;y<=goal.y+step;y+=step){
      for(let x=Math.floor(goal.x/step)*step;x<=goal.x+step;x+=step){
        if(clear(map,goal,{x,y})){
          const n={x,y,parent:root};
          queue.push(n);nodes.set(key(x,y),n);
        }
      }
    }
    for(let i=0;i<queue.length;i++){
      const p=queue[i];
      for(const [dx,dy] of directions){
        const x=p.x+dx,y=p.y+dy,k=key(x,y);
        if(nodes.has(k))continue;
        if(!canStand(map,x,y)){nodes.set(k,null);continue}
        if(!canReach(map,p.x,p.y,x,y))continue;
        const n={x,y,parent:p};
        nodes.set(k,n);queue.push(n);
      }
      yield;
    }
  }
  const search=build();
  let complete=false;
  return {
    advance(budget=2){
      if(complete)return true;
      const end=performance.now()+budget;
      do {complete=search.next().done} while(!complete && performance.now()<end);
      return complete;
    },
    path(player,maxSegments=Infinity){
      if(distance(player,goal)<120 && clear(map,player,goal))return [player,root];
      let node=null,best=Infinity;
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
        const n=nodes.get(key(player.x+i*step,player.y+j*step));
        if(!n)continue;
        const d=distance(player,n);
        if(d<best && clear(map,player,n)){node=n;best=d}
      }
      if(!node)return [];
      const route=[player];
      while(node && route.length<=maxSegments){
        const from=route.at(-1);
        // Skip grid corners only when the player's collision radius fits the shortcut.
        const candidates=[node];
        while(node.parent && candidates.length*step<150){
          node=node.parent;
          candidates.push(node);
        }
        while(candidates.length>1 && !clear(map,from,node)){
          candidates.pop();
          node=candidates.at(-1);
        }
        route.push(node);
        node=node.parent;
      }
      return route;
    }
  };
}

const colors={guard:"#80deff",gate:"#80deff",boss:"#ff8196",stairs:"#ffd16e"};

function drawTrail(ctx,path,time,scale,color,reduced){
  ctx.save();
  ctx.scale(scale,scale);
  ctx.fillStyle=ctx.shadowColor=color;
  ctx.shadowBlur=6;
  ctx.strokeStyle="#30142d";
  ctx.lineWidth=1.6;
  ctx.lineJoin="round";
  let offset=reduced?8:(time*.045)%19;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],length=distance(a,b)/scale;
    if(!length)continue;
    const angle=Math.atan2(b.y-a.y,b.x-a.x);
    ctx.save();
    ctx.translate(a.x/scale,a.y/scale);
    ctx.rotate(angle);
    for(;offset<length;offset+=19){
      ctx.globalAlpha=.97;
      ctx.beginPath();
      ctx.moveTo(offset+5,0);ctx.lineTo(offset-3,-3.5);
      ctx.lineTo(offset-1,0);ctx.lineTo(offset-3,3.5);
      ctx.closePath();ctx.stroke();ctx.fill();
      ctx.globalAlpha=.65;
      ctx.fillRect(offset-8,-1,2,2);
    }
    offset-=length;
    ctx.restore();
  }
  ctx.restore();
}

export function createGuidance(){
  const button=document.getElementById("guidance");
  const marker=document.getElementById("goal-pin");
  const needle=button.querySelector(".needle");
  const copy=document.querySelector("#overview .quest-copy");
  const hint=copy.querySelector(".route-hint");
  let field,goal,route=[],remaining=0,checked=0,finished=false;
  function reveal(){
    remaining=5000;
    route=[];checked=-Infinity;
  }
  function update(ctx,maps,floor,heard,player,time,dt,reduced,interaction,blocked){
    const target=objective(maps,floor,heard);
    const map=maps[floor].data;
    button.hidden=marker.hidden=!target || blocked;
    if(!target || blocked)return;
    if(!goal || target.label!==goal.label || target.count!==goal.count || goal.map!==map){
      goal={...target,map};
      route=[];remaining=0;checked=0;finished=false;
      field=routeField(map,goal);
      const color=colors[goal.kind];
      button.style.setProperty("--accent",color);
      copy.querySelector("strong").textContent=goal.label;
      copy.querySelector("small").textContent="CURSES BROKEN  "+goal.count+" / 3";
      copy.style.setProperty("--accent",color);
      marker.style.color=color;
      marker.style.left=goal.x/map.width*100+"%";
      marker.style.top=goal.y/map.height*100+"%";
      marker.title=goal.label;
    }
    const title=goal.label+" - Show trail ("+bindings.skill+" / R)";
    if(button.title!==title){
      button.title=title;
      button.setAttribute("aria-label",title);
    }
    const arrived=interaction && (interaction.type===goal.kind ||
      (goal.kind==="gate" && interaction.type==="portal") ||
      (goal.kind==="stairs" && interaction.type==="stairs" && interaction.item.label===goal.label));
    if(!finished)finished=field.advance(remaining?4:2);
    if((!route.length || distance(route[0],player)>4) && time-checked>75){
      // The compass needs just the next turn. Build the full path only for the spell.
      route=field.path({x:player.x,y:player.y},remaining?Infinity:2);
      checked=time;
    }
    // Aim past a waypoint already under the player, only with a clear line of travel.
    const next=route[2] && distance(player,route[1])<8 && clear(map,player,route[2])
      ? route[2] : route[1] ?? goal;
    const angle=Math.atan2(next.y-player.y,next.x-player.x);
    needle.style.transform="rotate("+angle+"rad)";
    button.classList.toggle("arrived",Boolean(arrived));
    const message=arrived?"E   Interact":remaining>0?(route.length?"Trail active":"Tracing..."):bindings.skill+" / R   Show trail";
    if(hint.textContent!==message)hint.textContent=message;
    if(arrived)remaining=0;
    if(remaining>0 && route.length){
      drawTrail(ctx,route,time,player.scale,colors[goal.kind],reduced);
      remaining=Math.max(0,remaining-dt*1000);
    }
  }
  return {reveal,update};
}
