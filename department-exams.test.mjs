import test from "node:test";
import assert from "node:assert/strict";
import {exams,grade} from "./department-exams.js";

for(const [name,key] of Object.entries({LINUS:[0,1,0],"AL-KHAWARIZMI":[1,2,0],AKASHA:[2,1,2]})){
  test(name+" requires all three correct answers",()=>{
    const exam=exams[name];
    assert.equal(grade(exam,key),true);
    assert.equal(grade(exam,key.slice(0,2)),false);
    for(const [i,q] of exam.questions.entries()){
      assert.equal(q.choices.length,4);
      for(let j=0;j<4;j++){
        assert.equal(grade(q,[j]),j===key[i]);
        const answers=key.slice();
        answers[i]=j;
        assert.equal(grade(exam,answers),j===key[i]);
      }
    }
  });
}
