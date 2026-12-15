import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createStudents,updateStudents,deptDistance,nearbyScaredStudent,whisperFromStudent,AMBIENT_THOUGHTS,OUTDOOR_THOUGHTS} from "./department-students.js";
import {bounds,canStand,shapeAt} from "./department-geometry.js";
import {placements} from "./department-bosses.js";

for(const [floor,name] of ["ground","first","second"].entries()){
 test(name+" students hide inside rooms near bosses, show ambient thoughts, and keep clear",()=>{
   const map=JSON.parse(fs.readFileSync(new URL("./departement map/"+name+"_floor.json",import.meta.url)));
   const students=createStudents(map,floor),boss={...placements[floor],dead:false};
   assert.equal(students.length,6);
   assert.equal(students.filter(s=>s.reading).length,5);
   for(const s of students){
     const area=shapeAt(map.walk,s.x,s.y)?.label ?? "";
     assert.ok(!/corridor|lobby|balcony|main hall|wing hall|library hall/i.test(area),`unexpected hallway area: ${area}`);
   }
   for(let i=0;i<600;i++){
     updateStudents(students,{x:600,y:890},.05,{cursed:true,boss});
     for(const s of students){
       assert.ok(canStand(map,s.x,s.y));
       assert.ok(Math.hypot(s.x-boss.x,s.y-boss.y)>80);
       assert.equal(s.scared,true);
       assert.equal(s.crouching || !s.reading,true);
       const sx0=s.x-24*s.scale,sx1=s.x+24*s.scale,sy0=s.y-76*s.scale,sy1=s.y;
       const clipped=map.cover.some(item=>{
         const b=bounds(item);
         return b.left<sx1 && b.right>sx0 && b.top<sy1 && b.bottom>sy0 && s.y<(item.depth??9999);
       });
       assert.equal(clipped,false);
     }
   }
   for(const s of students)assert.equal(s.stride===0,s.reading);
   const stationary=students.find(s=>s.reading);
   const nearby=nearbyScaredStudent({data:map,students},{x:stationary.x+20,y:stationary.y});
   assert.ok(nearby && nearby.item===stationary);
   const line=whisperFromStudent(stationary,floor,boss);
   assert.ok(line.length>10 && stationary.whisperTimer>0);
   students.forEach(s=>s.cheering=true);
   updateStudents(students,{x:600,y:890},.05,{cursed:false,boss:{...boss,dead:true}});
   for(const s of students){
     assert.equal(s.scared,false);
     assert.equal(s.crouching,false);
     assert.equal(s.thoughtTimer,0);
   }
 });
}

test("Frightened students display ambient thought bubbles for 3s then wait 2-4s",()=>{
  const map=JSON.parse(fs.readFileSync(new URL("./departement map/ground_floor.json",import.meta.url)));
  const [student]=createStudents(map,0);
  student.thoughtCooldown=0.05;
  student.thoughtTimer=0;
  updateStudents([student],{x:600,y:890},0.1,{cursed:true,boss:{...placements[0],dead:false}});
  assert.ok(AMBIENT_THOUGHTS.includes(student.thoughtText));
  assert.equal(student.thoughtTimer,3);
  for(let i=0;i<30;i++)updateStudents([student],{x:600,y:890},0.1,{cursed:true});
  assert.equal(student.thoughtTimer,0);
  assert.equal(student.thoughtText,"");
  assert.ok(student.thoughtCooldown>=2 && student.thoughtCooldown<=4);
});

test("Outdoor students display outdoor thought bubbles for 3s then wait 2-4s",()=>{
  const [student]=createStudents(campusData,CAMPUS);
  student.thoughtCooldown=0.05;
  student.thoughtTimer=0;
  updateStudents([student],{x:874,y:771,scale:.5},0.1,{cursed:true});
  assert.ok(OUTDOOR_THOUGHTS.includes(student.thoughtText));
  assert.equal(student.thoughtTimer,3);
  for(let i=0;i<30;i++)updateStudents([student],{x:874,y:771,scale:.5},0.1,{cursed:true});
  assert.equal(student.thoughtTimer,0);
  assert.equal(student.thoughtText,"");
  assert.ok(student.thoughtCooldown>=2 && student.thoughtCooldown<=4);
});

test("Finale credits include Cursed Bosses and KEMMAD ABDERRAHMEN as NPC",()=>{
  const finaleSrc=fs.readFileSync(new URL("./department-finale.js",import.meta.url),"utf8");
  assert.ok(finaleSrc.includes("Cursed Bosses"));
  assert.ok(!finaleSrc.includes("<small>Faculty</small>"));
  assert.ok(finaleSrc.includes("KEMMAD ABDERRAHMEN"));
});

import {campusData,campusGuide,CAMPUS} from "./department-campus.js";
test("Outdoor students are reduced, stay on paths, and leave the guard and doorway clear",()=>{
  const students=createStudents(campusData,CAMPUS);
  assert.equal(students.length,6);
  assert.equal(students.filter(s=>s.reading).length,1);
  for(let i=0;i<300;i++){
    updateStudents(students,{x:874,y:771,scale:.5},.05,{cursed:true});
    for(const s of students){
      assert.ok(canStand(campusData,s.x,s.y));
      assert.ok(Math.hypot(s.x-campusGuide.x,s.y-campusGuide.y)>48);
      assert.ok(Math.hypot(s.x-951,s.y-573)>40);
      assert.ok(s.scale<=.5);
    }
  }
  for(const s of students)assert.equal(s.stride===0,s.reading);
});

test("Outdoor students panic and flee when passing near the cursed department",()=>{
  const students=createStudents(campusData,CAMPUS);
  const nearDept=students.find(s=>!s.reading && deptDistance(...s.ends[0])<85);
  assert.ok(nearDept);
  nearDept.x=nearDept.ends[0][0];
  nearDept.y=nearDept.ends[0][1];
  nearDept.goal=0;
  nearDept.wait=0;
  nearDept.fleeCooldown=0;
  const startDist=deptDistance(nearDept.x,nearDept.y);
  updateStudents([nearDept],{x:874,y:771,scale:.5},.05,{cursed:true});
  assert.equal(nearDept.panicked,true);
  assert.ok(nearDept.startle>0);
  for(let i=0;i<60;i++){
    updateStudents([nearDept],{x:874,y:771,scale:.5},.05,{cursed:true});
  }
  assert.ok(deptDistance(nearDept.x,nearDept.y)>startDist);
});

test("Students stop to applaud and resume their routes on restart",()=>{
  const students=createStudents(campusData,CAMPUS);
  const player={x:874,y:771,scale:.5};
  const positions=students.map(s=>[s.x,s.y]);
  const beat=students[0].clock;
  students.forEach(s=>s.cheering=true);
  for(let frame=0;frame<60;frame++)updateStudents(students,player,1/60,{cursed:false});
  assert.deepEqual(students.map(s=>[s.x,s.y]),positions);
  assert.ok(students[0].clock>beat);
  for(const s of students){
    assert.equal(s.scared,false);
    assert.equal(s.panicked,false);
  }
  students.forEach(s=>s.cheering=false);
  updateStudents(students,player,.05,{cursed:true});
  assert.notDeepEqual(students.map(s=>[s.x,s.y]),positions);
});
