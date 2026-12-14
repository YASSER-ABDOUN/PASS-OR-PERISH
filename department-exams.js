import {miss,newRun} from "./department-progress.js";
import {cue} from "./game-sound.js";
export const exams = {
  LINUS: {
    title: "The OS Lord", subject: "Operating Systems", color:"#83dbff",
    questions:[
      {question:"Q1. What is the main function of an operating system?",
       choices:["To manage computer resources","To create images","To browse the Internet","To play music"],correct:0,
       reaction:"Correct... That was only the warm-up."},
      {question:"Q2. Which of these is an operating system?",
       choices:["Google Chrome","Linux","Microsoft Word","Python"],correct:1,
       reaction:"Again?! Let's see you answer this one."},
      {question:"Q3. What does RAM do?",
       choices:["Stores data temporarily","Prints documents","Connects the computer to Wi-Fi","Deletes files"],correct:0,
       reaction:"Impossible! All three correct?! You pass."}
    ]
  },
  "AL-KHAWARIZMI": {
    title:"The King of Algorithms", subject:"Algorithms", color:"#ffbd7b",
    questions:[
      {question:"Q1. What is an algorithm?",
       choices:["A computer screen","A set of instructions to solve a problem","A programming language","A type of keyboard"],correct:1,
       reaction:"Correct. But can you follow the rules under pressure?"},
      {question:"Q2. What is the result of 5 + 3 \u00d7 2?",
       choices:["16","13","11","10"],correct:2,
       reaction:"You remembered the order of operations?! One more."},
      {question:"Q3. Which structure is used to repeat instructions?",
       choices:["Loop","Variable","Condition","Input"],correct:0,
       reaction:"Three out of three?! I concede. You pass."}
    ]
  },
  AKASHA: {
    title:"The Queen of Pain", subject:"English", color:"#e8aaff",
    questions:[
      {question:"Q1. Choose the correct sentence.",
       choices:["She go to university.","She going to university.","She goes to university.","She gone to university."],correct:2,
       reaction:"So you know your verbs. Let's try vocabulary."},
      {question:'Q2. What is the opposite of "Difficult"?',
       choices:["Hard","Easy","Complicated","Heavy"],correct:1,
       reaction:"Easy?! We'll see about that."},
      {question:'Q3. Complete the sentence: "They ___ students."',
       choices:["is","am","are","be"],correct:2,
       reaction:"Not a single mistake?! Fine. You pass."}
    ]
  }
};

export function grade(exam,answer){
  const questions=exam.questions??[exam];
  return answer.length===questions.length && questions.every((q,i)=>answer[i]===q.correct);
}

// Keep each pose inside the left side of the exam, including raised hands.
const portraitPoses={
  LINUS:[[0,111,0],[4,110,0],[5,103,2],[9,94,0]],
  "AL-KHAWARIZMI":[[0,112,0],[4,114,0],[5,108,0],[9,99,0]],
  AKASHA:[[0,91,0],[1,90,0],[2,91,-6],[4,88,0]]
};

function setPose(dialog,name,stage){
  const [frame,size,offset]=portraitPoses[name][stage];
  const cols=name==="AKASHA"?3:4;
  const figure=dialog.querySelector(".exam-figure");
  figure.style.backgroundPosition=(frame%cols)*100/(cols-1)+"% "+Math.floor(frame/cols)*100/(cols-1)+"%";
  figure.style.left=(100-size)/2+"%";
  figure.style.width=size+"%";
  figure.style.top=offset+"%";
}

export function takeExam(name,stats=newRun()){
  const subject=exams[name];
  const rounds=subject.questions;
  let round=0;
  let exam=rounds[0];
  const dialog=document.createElement("dialog");
  dialog.id="exam";
  dialog.setAttribute("aria-labelledby","exam-title");
  dialog.style.setProperty("--ink",subject.color);
  dialog.dataset.teacher=name;
  dialog.style.setProperty("--arena","url('bosses/"+name+"_background.png')");
  dialog.setAttribute("aria-describedby","exam-question");
  dialog.innerHTML=`
    <div class="exam-stage">
      <div class="exam-portrait" aria-hidden="true"></div>
      <div class="exam-room">UHBC &nbsp; / &nbsp; <small></small></div>
      <h3 id="exam-question"></h3>
      <div class="choices"></div>
      <section>
        <h2 id="exam-title"></h2>
        <p class="instruction"></p>
        <p class="grade" role="status"></p>
        <footer>
          <button class="menu-button later">Not now</button>
          <button class="menu-button submit" disabled>Submit</button>
        </footer>
      </section>
    </div>`;
  const find=selector=>dialog.querySelector(selector);
  const attempts=()=>find("small").textContent=subject.subject+"   /   EC "+stats.ec;
  attempts();
  find("h2").textContent=name;
  find(".exam-portrait").innerHTML=`
    <div class="exam-figure"></div>
    <div class="exam-magic"></div>
    <svg viewBox="0 0 48 48" class="mood" fill="none" stroke-linecap="round">
      <path class="sweat" fill="#68dcff" stroke="#193c74" stroke-width="3" d="M24 4Q18 17 13 25A12 12 0 1 0 35 25Z"/>
      <path class="anger" stroke="#ff544a" stroke-width="5" d="M5 5Q20 5 20 18M43 5Q28 5 28 18M5 43Q20 43 20 30M43 43Q28 43 28 30"/>
    </svg>`;
  setPose(dialog,name,0);
  const symbols={
    LINUS:["01","10","&lt;/&gt;","01","10","{}"],
    "AL-KHAWARIZMI":["x","\u03a3","y","\u221a","f(x)","+"],
    AKASHA:["\u2726","\u2666","\u2727","\u2726","\u2666","\u2727"]
  };
  find(".exam-magic").innerHTML=symbols[name].map((text,i)=>
    '<i style="--i:'+i+'">'+text+'</i>').join("");
  const question=find("h3");
  question.setAttribute("aria-label",exam.question);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let timer;
  function finishText(){
    clearInterval(timer);
    question.textContent=exam.question;
    dialog.classList.remove("speaking");
  }
  function typeQuestion(){
    if(reduced)return finishText();
    dialog.classList.add("speaking");
    let n=0;
    timer=setInterval(()=>{
      question.textContent=exam.question.slice(0,++n);
      if(n>=exam.question.length)finishText();
    },25);
  }
  question.onclick=finishText;
  find(".instruction").textContent="Choose the correct answer.";
  let answer=[],submitted=false;
  const buttons=exam.choices.map((text,index)=>{
    const button=document.createElement("button");
    button.dataset.letter=String.fromCharCode(65+index);
    button.append(document.createElement("b"),document.createTextNode(text));
    find(".choices").append(button);
    button.onclick=()=>{
      if(submitted)return;
      finishText();
      answer=[index];
      refresh();
    };
    return button;
  });
  function refresh(){
    buttons.forEach((button,i)=>{
      const selected=answer[0]===i;
      button.setAttribute("aria-pressed",String(selected));
      button.firstChild.textContent=selected?"\u2713":button.dataset.letter+".";
    });
    find(".submit").disabled=!answer.length;
  }
  refresh();
  find(".later").onclick=()=>dialog.close("cancel");
  dialog.oncancel=e=>{if(submitted)e.preventDefault();};
  dialog.onkeydown=e=>{
    if(e.code==="Space" && dialog.classList.contains("speaking")){e.preventDefault();finishText();return;}
    if(e.repeat && ["Space","Enter"].includes(e.code))e.preventDefault();
    if(submitted)return;
    const shortcut=["A","B","C","D"].indexOf(e.key.toUpperCase());
    if(buttons[shortcut]&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
      buttons[shortcut].focus();buttons[shortcut].click();return;
    }
    const i=buttons.indexOf(document.activeElement);
    if(i>=0 && ["ArrowUp","ArrowDown"].includes(e.code)){
      e.preventDefault();
      buttons[(i+buttons.length+(e.code==="ArrowUp"?-1:1))%buttons.length].focus();
    }
  };
  function resetAnswers(){
    answer=[];
    submitted=false;
    delete dialog.dataset.result;
    find(".grade").textContent="";
    find("footer").hidden=false;
    dialog.querySelectorAll("button").forEach(b=>b.disabled=false);
    refresh();
    buttons[0].focus({preventScroll:true});
    dialog.scrollTop=0;
  }
  find(".submit").onclick=()=>{
    if(submitted||!answer.length)return;
    submitted=true;
    const passed=grade(exam,answer);
    if(!passed)cue("shock",.24,.72);
    dialog.querySelectorAll("button").forEach(b=>b.disabled=true);
    find("footer").hidden=true;
    const result=find(".grade");
    dialog.dataset.result=passed?"pass":"fail";
    if(passed){
      dialog.dataset.mood=String(round+1);
      setPose(dialog,name,round+1);
      result.textContent=exam.reaction;
      if(round+1<rounds.length){
        setTimeout(()=>{
          if(!dialog.open)return;
          exam=rounds[++round];
          resetAnswers();
          buttons.forEach((b,i)=>b.lastChild.textContent=exam.choices[i]);
          question.textContent="";
          question.setAttribute("aria-label",exam.question);
          typeQuestion();
        },1750);
      }else setTimeout(()=>dialog.close("pass"),2400);
      return;
    }
    const retry=miss(stats);
    attempts();
    if(retry){
      result.textContent="Try again. Extra attempts left: "+stats.ec+".";
      setTimeout(()=>{
        if(!dialog.open)return;
        resetAnswers();
      },1500);
      return;
    }
    result.textContent="Incorrect. The answer was "+exam.choices[exam.correct]+". Get ready to fight!";
    result.scrollIntoView({block:"nearest"});
    setTimeout(()=>dialog.close("fight"),2600);
  };
  return new Promise(resolve=>{
    dialog.onclose=()=>{
      clearInterval(timer);
      dialog.remove();
      resolve(dialog.returnValue||"cancel");
    };
    document.body.append(dialog);
    dialog.showModal();
    typeQuestion();
    buttons[0].focus();
  });
}
