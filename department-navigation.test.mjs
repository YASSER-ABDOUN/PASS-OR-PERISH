import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {floors,prepareFloorGeometry} from "./department-map.js";
import {campusData,CAMPUS} from "./department-campus.js";
import {placements} from "./department-bosses.js";
import {objective,routeField} from "./department-navigation.js";
import {canReach,canStand} from "./department-geometry.js";

const maps=floors.map((name,i)=>({
  data:prepareFloorGeometry(JSON.parse(readFileSync(new URL("./departement map/"+name+".json",import.meta.url))),i,1670+i,i?941:942),
  boss:{...placements[i]}
}));
maps.push({data:campusData});
for(const [floor,{data,boss}] of maps.entries()){
  test(data.name+" guidance from all landings and after defeating a boss",()=>{
    const goals=new Map();
    for(let mask=0;mask<8;mask++){
      const run=maps.map((m,i)=>({...m,boss:{...m.boss,dead:Boolean(mask&(1<<i))}}));
      const goal=objective(run,floor,mask>0);
      if(mask===7){
        if(floor===CAMPUS){assert.equal(goal,null);continue}
        assert.equal(goal.kind,floor===0?"gate":"stairs");
        if(floor)assert.equal(goal.label,data.stairs.find(s=>s.destination===floor-1).label);
      }else if(boss)assert.equal(goal.kind,run[floor].boss.dead?"stairs":"boss");
      goals.set(goal.label,goal);
    }
    for(const goal of goals.values()){
      assert.ok(canStand(data,goal.x,goal.y),goal.label);
      const field=routeField(data,goal);
      field.advance(Infinity);
      const starts=data.spawns.map(s=>s.points[0]);
      if(boss)starts.push([boss.x,boss.y]);
      else starts.push([862,570],[1157,410],[506,400]);
      for(const [x,y] of starts){
        if(!canStand(data,x,y))continue;
        const path=field.path({x,y});
        assert.ok(path.length>1,goal.label+" from "+x+","+y);
        for(let i=1;i<path.length;i++){
          assert.ok(canReach(data,path[i-1].x,path[i-1].y,path[i].x,path[i].y));
        }
        assert.equal(path.at(-1).x,goal.x);
        assert.equal(path.at(-1).y,goal.y);
      }
    }
  });
}
