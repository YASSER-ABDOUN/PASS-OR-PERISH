import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createStudents,updateStudents} from "./department-students.js";
import {canStand} from "./department-geometry.js";
import {placements} from "./department-bosses.js";
for(const [floor,name] of ["ground","first","second"].entries()){
 test(name+" students stay in accessible areas away from professors",()=>{
   const map=JSON.parse(fs.readFileSync(new URL("./departement map/"+name+"_floor.json",import.meta.url)));
   const students=createStudents(map,floor),boss=placements[floor];
   assert.equal(students.length,14);
   assert.equal(students.filter(s=>s.reading).length,7);
   for(let i=0;i<600;i++){
     updateStudents(students,{x:600,y:890},.05);
     for(const s of students){
       assert.ok(canStand(map,s.x,s.y));
       assert.ok(Math.hypot(s.x-boss.x,s.y-boss.y)>80);
     }
   }
   for(const s of students)assert.equal(s.stride===0,s.reading);
 });
}

import {campusData,campusGuide,CAMPUS} from "./department-campus.js";
test("Outdoor students stay on paths and leave the guard and doorway clear",()=>{
  const students=createStudents(campusData,CAMPUS);
  assert.equal(students.length,12);
  assert.equal(students.filter(s=>s.reading).length,3);
  for(let i=0;i<300;i++){
    updateStudents(students,{x:874,y:771,scale:.5},.05);
    for(const s of students){
      assert.ok(canStand(campusData,s.x,s.y));
      assert.ok(Math.hypot(s.x-campusGuide.x,s.y-campusGuide.y)>48);
      assert.ok(Math.hypot(s.x-951,s.y-573)>40);
      assert.ok(s.scale<=.5);
    }
  }
  for(const s of students)assert.equal(s.stride===0,s.reading);
});

test("Students stop to applaud and resume their routes on restart",()=>{
  const students=createStudents(campusData,CAMPUS);
  const player={x:874,y:771,scale:.5};
  const positions=students.map(s=>[s.x,s.y]);
  const beat=students[0].clock;
  students.forEach(s=>s.cheering=true);
  for(let frame=0;frame<60;frame++)updateStudents(students,player,1/60);
  assert.deepEqual(students.map(s=>[s.x,s.y]),positions);
  assert.ok(students[0].clock>beat);
  students.forEach(s=>s.cheering=false);
  updateStudents(students,player,.05);
  assert.notDeepEqual(students.map(s=>[s.x,s.y]),positions);
});
