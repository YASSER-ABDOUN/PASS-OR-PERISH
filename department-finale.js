import {applaud} from "./department-students.js";
import {loadDepartmentCharacter} from "./department-characters.js";
import {song,cue} from "./game-sound.js";
import {exams} from "./department-exams.js";

export function endingFor(bosses){
  if(bosses.length!==3 || !bosses.every(b=>b.dead))return null;
  return bosses.some(b=>b.failed)?"graduate":"legend";
}

const clamp=x=>Math.min(1,Math.max(0,x));
function actor(c,pack,x,y,scale,t,travel=null,direction="down"){
  c.fillStyle="#180e2d80";
  c.beginPath();c.ellipse(x,y,21*scale,5*scale,0,0,Math.PI*2);c.fill();
  pack.draw(c,{x,y,scale,direction,stride:(travel??0)/10.5,elapsed:t*1000,animation:travel!==null?"walk":"idle"});
}

function ceremony(c,t,art,hero,friends,crowd,teachers,legend){
  const leaving=clamp((t-19)/6);
  const join=clamp((t-15)/4);
  const entrance=clamp((t-7)/4);
  c.save();
  c.imageSmoothingEnabled=false;
  c.fillStyle="#291338";c.fillRect(0,0,1280,720);
  if(art.naturalWidth)c.drawImage(art,0,0,1280,720);
  const sky=c.createLinearGradient(0,0,0,720);
  sky.addColorStop(0,"#ff942943");sky.addColorStop(.6,"#ffb55617");sky.addColorStop(1,"#16082773");
  c.fillStyle=sky;c.fillRect(0,0,1280,720);
  // The three restored professors stand together on the landing.
  const sleeves=["#1d396c","#743a2e","#63204c"];
  for(const [i,boss] of teachers.entries()){
    const beat=t+i*.31;
    const x=640+(i-1)*112,y=550;
    c.fillStyle="#160c2699";
    c.beginPath();c.ellipse(x,y,34,7,0,0,Math.PI*2);c.fill();
    c.save();
    c.translate(x,y);
    c.scale(1.38,1.38);
    boss.spritePack.draw(c,{x:0,y:0,elapsed:t*1000,dead:false,fall:0});
    c.translate([3,4,3][i],[-3,-4,0][i]);
    applaud(c,beat,sleeves[i],legend?"#ffe083":"#eeb66c",i===2?"#d39491":"#f3b087",i===2?15:12);
    c.restore();
  }
  if(crowd.length)for(let i=0;i<12;i++){
    const side=i%2?1:-1,row=i>>1;
    const x=640+side*(294+row*54),y=646+row*13;
    const k=1.04+row*.059;
    const bounce=Math.max(0,Math.sin(t*6+i))*4;
    c.fillStyle="#1b0b3088";c.beginPath();c.ellipse(x,y,20*k,5*k,0,0,Math.PI*2);c.fill();
    const s=crowd[i%crowd.length];
    s.spritePack.draw(c,{...s,id:s.id+i,x,y:y-bounce,scale:k,speed:0,reading:false,
      direction:"down",cheering:true,scared:false,panicked:false,startle:0,clock:t+i*.27});
  }
  if(join>0)friends.forEach((pack,i)=>{
    const dest=[-214,-78,211][i],sign=Math.sign(dest);
    const x=640+dest+sign*730*(1-join);
    actor(c,pack,x,650+leaving*285,1.55+.7*leaving,t+i,join<1?join*470:leaving?leaving*175:null,join<1?(sign>0?"left":"right"):"down");
  });
  const x=640+65*join,y=638+24*entrance+leaving*285,k=1.13+.34*entrance+.7*leaving;
  actor(c,hero,x,y,k,t,entrance<1?entrance*86:leaving?leaving*175:join>0&&join<1?join*44:null,
    join>0&&join<1?"right":"down");
  for(let i=0;i<96;i++){
    const u=(t*(.12+i%5*.018)+i*.618)%1;
    c.fillStyle=["#ffdc80","#fff8dd","#ff94ab","#d6b4ff"][i%4];
    c.fillRect((i*179)%1280+36*Math.sin(t+i),u*740-10,3+4*Math.abs(Math.cos(t*4+i)),5);
  }
  if(t<7.7 || t>25){
    c.fillStyle="rgba(24,9,44,"+clamp(Math.max((7.7-t)/.7,(t-25)/2))+")";
    c.fillRect(0,0,1280,720);
  }
  c.restore();
}

export async function finale({bosses,crowd,hero,name,pack,summary=null}){
  const legend=endingFor(bosses)==="legend";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const formatTime=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;
  const summaryHtml=summary
    ?`<p class="run-summary">Time ${formatTime(summary.elapsedSec)} &nbsp;&middot;&nbsp; Fights ${summary.fights} &nbsp;&middot;&nbsp; Dodges ${summary.dodges}</p>`
    :"";
  const art=new Image();
  art.src="menu/assets/background.jpg";
  const companions=Promise.allSettled(["abdesamed-new","manar","yasser","anaghim"].filter(id=>id!==hero).map(loadDepartmentCharacter));
  const dialog=document.createElement("dialog");
  dialog.id="finale";
  dialog.className=legend?"legend":"graduate";
  dialog.setAttribute("aria-label","Graduation");
  dialog.innerHTML=`
    <canvas width="1280" height="720" aria-hidden="true"></canvas>
    <article class="diploma">
      <small>UHBC &nbsp; &#10022; &nbsp; Computer Science</small>
      <h2>${legend?"Certificate of Excellence":"Semester Results"}</h2>
      <span class="graduate-photo"><img alt=""></span>
      <h3></h3>
      ${bosses.map(b=>'<div>'+exams[b.name].subject+'<b>PASSED</b></div>').join("")}
      <strong>SEMESTER VALIDATED &nbsp; 20/20</strong>
    </article>
    <div class="final-caption" hidden><small></small><h2></h2></div>
    <button class="skip">Skip</button>
    <section class="final-menu" hidden>
      <img alt="Pass or Perish" src="menu/assets/logo.png">
      <h2>YOU CHOSE TO PASS.</h2>
      <small>${legend?"Legendary Student  /  Perfect Run":"Semester Validated"}</small>
      ${summaryHtml}
      <button class="again">Play Again</button>
      <button class="home">Main Menu</button>
      <button class="thanks">Credits</button>
    </section>
    <article class="credits" hidden>
      <h2>Credits</h2>
      <small>Developers</small>
      <ul class="developers">
        <li>MEZOUAR ABDESSAMAD</li>
        <li>ABDOUN YASSER</li>
        <li>MANSOURI MANAR</li>
        <li>LABOUB ANAGHIM</li>
      </ul>
      <small>CHARACTERS</small>
      <p>CORAZON &nbsp; ASTRAEA &nbsp; AZEAL &nbsp; MEL</p>
      <small>Cursed Bosses</small>
      <p>LINUS &nbsp; AL-KHAWARIZMI &nbsp; AKASHA</p>
      <small class="npc-credit-label">NPC</small>
      <p class="npc-credit">KEMMAD ABDERRAHMEN</p>
      <small>Music &amp; sound</small>
      <p>Sea of Sorrow &middot; Graduation<br>OpenGameArt contributors (CC0)</p>
      <p>Thank you for playing!</p>
      <button>Back</button>
    </article>`;
  const get=s=>dialog.querySelector(s);
  get("h3").textContent=name;
  const c=get("canvas").getContext("2d"),menu=get(".final-menu"),skip=get(".skip");
  const caption=get(".final-caption"),credits=get(".credits"),certificate=get(".diploma");
  const photo=get(".graduate-photo img");
  const key=hero==="abdesamed-new"?"corazon":hero;
  photo.src="menu/select/assets/hero-"+key+".png";
  photo.alt=name;
  photo.style.left=({corazon:"-80%",manar:"-75%",yasser:"-74%",anaghim:"-69%"})[key];
  document.body.append(dialog);dialog.showModal();
  song("graduation",.52);
  let friends=[],frame,t=0,last,phase=-1;
  companions.then(results=>{friends=results.filter(r=>r.status==="fulfilled").map(r=>r.value)});
  function end(){
    cancelAnimationFrame(frame);
    certificate.hidden=caption.hidden=skip.hidden=true;
    menu.hidden=false;
    get(".again").focus();
  }
  function tick(now){
    if(!document.hidden)t+=Math.min(.1,(now-(last??now))/1000);
    last=now;
    const next=t<7?0:t<15?1:t<27?2:3;
    if(next!==phase){
      phase=next;
      if(phase===3){end();return}
      certificate.hidden=phase!==0;
      caption.hidden=phase===0;
      caption.querySelector("small").textContent=phase===1?(legend?"All three exams passed without combat":"Graduation day"):"No more exams. No more battles.";
      caption.querySelector("h2").textContent=phase===1?(legend?"LEGENDARY STUDENT":"YOU PASSED!"):"Just freedom.";
      if(phase===1)cue("heal",.22);
    }
    if(phase)ceremony(c,reduced?(phase===1?11:19):t,art,pack,friends,crowd,bosses,legend);
    frame=requestAnimationFrame(tick);
  }
  function back(){credits.hidden=true;menu.hidden=false;get(".thanks").focus()}
  dialog.oncancel=e=>{e.preventDefault();if(!credits.hidden)back();else if(!skip.hidden)end()};
  skip.onclick=end;
  get(".thanks").onclick=()=>{menu.hidden=true;credits.hidden=false;get(".credits button").focus()};
  get(".credits button").onclick=back;
  get(".home").onclick=()=>window.top.location.replace(new URL("menu/index.html",location.href).href);
  return new Promise(resolve=>{
    get(".again").onclick=()=>{
      cancelAnimationFrame(frame);song("");dialog.close();dialog.remove();resolve();
    };
    frame=requestAnimationFrame(tick);
  });
}
