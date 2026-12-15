export const newRun=()=>({hp:100,ec:0,lp:0});
export const healAmount=stats=>Math.min(30,100-stats.hp);

export function reward(stats,key){
  if(key==="hp")stats.hp+=healAmount(stats);
  else if(key==="ec"||key==="lp")stats[key]++;
}

export function miss(stats){
  if(stats.ec<=0)return false;
  stats.ec--;
  return true;
}

export function resolveFight(stats,outcome,hp){
  if(outcome==="defeat"){
    stats.hp=100;
    if(stats.lp<=0)return "restart";
    stats.lp--;
    return "respawn";
  }
  if(outcome==="victory"||outcome==="retreat"){
    if(Number.isFinite(hp)&&hp>0)stats.hp=Math.min(100,hp);
  }
  return outcome;
}

export function showStats(stats){
  for(const key of ["hp","ec","lp"])document.getElementById("stat-"+key).textContent=stats[key];
}

export function chooseReward(stats,name){
  const dialog=document.createElement("dialog");
  dialog.id="reward";
  dialog.setAttribute("aria-labelledby","reward-title");
  dialog.innerHTML=`
    <header><small>${name} defeated</small><h2 id="reward-title">Choose one reward</h2></header>
    <div>
      <button class="menu-button" data-stat="hp"><b>HP</b>Health <span>${stats.hp}/100</span><strong>${stats.hp===100?"Full":"+"+healAmount(stats)}</strong></button>
      <button class="menu-button" data-stat="ec"><b>EC</b>Extra tries <span>${stats.ec}</span><strong>+1</strong></button>
      <button class="menu-button" data-stat="lp"><b>LP</b>Extra lives <span>${stats.lp}</span><strong>+1</strong></button>
    </div>`;
  dialog.querySelector("button").disabled=stats.hp===100;
  const choices=[...dialog.querySelectorAll("button:enabled")];
  dialog.oncancel=e=>e.preventDefault();
  dialog.onkeydown=e=>{
    if(["ArrowDown","ArrowUp"].includes(e.code)){
      e.preventDefault();
      const i=choices.indexOf(document.activeElement);
      choices[(i+choices.length+(e.code==="ArrowUp"?-1:1))%choices.length].focus();
    }else if(e.repeat)e.preventDefault();
  };
  return new Promise(resolve=>{
    for(const b of choices)b.onclick=()=>{
      if(!dialog.open)return;
      reward(stats,b.dataset.stat);
      showStats(stats);
      dialog.close();
      dialog.remove();
      resolve();
    };
    document.body.append(dialog);
    dialog.showModal();
    choices[0].focus();
  });
}
