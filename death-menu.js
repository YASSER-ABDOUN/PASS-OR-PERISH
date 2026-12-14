const panel=document.querySelector("#death");
const buttons=[...panel.querySelectorAll("button")];
let selected=0;
function focusButton(i){
  selected=i;
  buttons.forEach((b,j)=>b.classList.toggle("selected",j===i));
  buttons[i].focus({preventScroll:true});
}
export function initDeathMenu(fx,retry,mainMenu){
  const sound=hz=>fx.tone(hz,hz,.1,.105,0,"square");
  buttons.forEach((button,i)=>{
    button.onpointerenter=()=>{
      if(panel.hidden)return;
      focusButton(i);
      sound(440);
    };
    button.onfocus=()=>{
      if(selected!==i)focusButton(i);
    };
    button.onclick=()=>{
      sound(880);
      if(i===0)retry();
      else mainMenu();
    };
  });
  return {
    hide(){
      panel.hidden=true;

    },
    show(boss){
      panel.style.setProperty("--arena",'url("'+boss.backdrop.src+'")');
      panel.querySelector("#death-cause").textContent="Defeated by "+boss.name;
      panel.hidden=false;
      focusButton(0);
    },
    key(e,k){
      if(k==="Space" || k==="Enter" || k==="NumpadEnter"){
        e.preventDefault();
        buttons[selected].click();
        return;
      }
      if(k==="KeyR"){buttons[0].click();return;}
      if(["ArrowLeft","ArrowRight","ArrowDown","ArrowUp","KeyW","KeyS","Tab"].includes(k)){
        e.preventDefault();
        focusButton(1-selected);
        sound(440);
      }
    }
  };
}
