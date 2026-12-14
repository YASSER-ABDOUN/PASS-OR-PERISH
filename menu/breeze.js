(() => {
  const stage = document.querySelector(".stage");
  const canvas = document.createElement("canvas");
  canvas.width = 1672;
  canvas.height = 941;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  const c = canvas.getContext("2d");
  if (!c) return;
  const art = new Image();
  art.src = "assets/background.jpg";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const {sin, cos, PI} = Math;

  // Coordinates use the artwork's native resolution. Each crown bends from its base.
  const trees = [
    [0,0,327,202,5,0], [0,188,233,153,4,1],
    [0,345,139,150,3,2], [0,478,161,129,3,3],
    [285,526,73,100,2,4], [335,613,189,103,2,5],
    [1510,98,162,230,3,6], [1547,398,125,117,2,7]
  ];
  function tree([x,y,w,h,amp,phase],t,wind){
    for(let i=0;i<h;i+=3){
      const bend=(1-i/h)**1.4 * (y===0?1:Math.min(1,i/25));
      const dx=Math.round(amp*bend*(wind+.34*sin(3*t+phase+i*.018)));
      if(!dx)continue;
      const left=Math.max(x,x+dx), width=w-Math.abs(dx);
      c.drawImage(art,left-dx,y+i,width,3,left,y+i,width,3);
    }
  }

  function banner(x,phase,t,wind){
    // Carry the wave down the cloth, leaving the crossbar and lamp fixed.
    const top=497;
    for(let i=0;i<192;i+=2){
      const d=i/192;
      const wave=t*3.3-i*.034+phase;
      const dx=Math.round(d*(4*wind+2.4*sin(wave)+sin(wave*1.7)));
      const left=x-2;
      // Stretch only the narrow background margins so the lamp posts stay still.
      if(dx>0)c.drawImage(art,left-1,top+i,1,2,left,top+i,dx,2);
      c.drawImage(art,left,top+i,94,2,left+dx,top+i,94,2);
      if(dx<0)c.drawImage(art,left+94,top+i,1,2,left+94+dx,top+i,-dx,2);
      const inset=Math.max(0,(i-148)*1.16);
      const width=80-inset*2;
      if(width<=0)continue;
      const fold=sin(wave+1.6)*d;
      c.fillStyle=fold>0?"rgba(244,182,255,"+fold*.12+")":"rgba(4,0,24,"+-fold*.38+")";
      c.fillRect(x+5+dx+inset,top+i,width,2);
    }
  }

  function light(x,y,r,rgb,alpha){
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,"rgba("+rgb+","+alpha+")");
    glow.addColorStop(1,"rgba("+rgb+",0)");
    c.fillStyle=glow;
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  function paint(t){
    c.clearRect(0,0,canvas.width,canvas.height);
    const wind=.26+.61*sin(t*1.65)+.29*sin(t*3.05+.5);
    for(const branch of trees)tree(branch,t,wind);
    banner(192,0,t,wind);
    banner(1412,1.1,t,wind);
    c.globalCompositeOperation="lighter";
    for(const [x,y,phase] of [[178,420,0],[1515,420,2]]){
      light(x,y,69,"255,127,65",.23+.07*sin(t*4+phase)+.03*sin(t*11));
    }
    for(const [x,y] of [[1241,120],[493,723],[1201,724],[1431,105]]){
      light(x,y,32,"173,112,255",.16+.15*sin(t*2+x));
    }
    c.globalCompositeOperation="source-over";

    // Leaves travel in the same gusts as the cloth, fading before each loop.
    for(let i=0;i<32;i++){
      const life=((t*(.048+i%5*.006)+i*.618)%1);
      const x=-60+life*1810-19*cos(t*1.65)+28*sin(t+i);
      const y=20+(i*137)%530+life*395+37*sin(t*1.9+i*8);
      const night=x>850;
      c.save();
      c.translate(x,y);
      c.globalAlpha=Math.min(1,life*12,(1-life)*12)*(x>480&&x<1190?.28:.86);
      c.rotate(.6*sin(t*3+i)-.35);
      c.scale(1,.3+.7*Math.abs(cos(t*3.5+i)));
      c.fillStyle=night?"#a969cd":"#da7241";
      c.fillRect(-6,-2,11,5);
      c.fillStyle=night?"#e8afff":"#ffcf71";
      c.fillRect(-3,-4,8,3);
      c.fillRect(5,-2,3,2);
      c.restore();
    }
  }
  let request=0,last=0,elapsed=0;
  function frame(now){
    if(now-last>=32){
      elapsed+=Math.min(64,now-last)/1000;
      last=now;
      paint(elapsed);
    }
    request=requestAnimationFrame(frame);
  }
  function sync(){
    cancelAnimationFrame(request);
    canvas.hidden=reduced.matches;
    if(!reduced.matches && !document.hidden && !stage.classList.contains("leaving")
        && !document.body.classList.contains("in-game")){
      last=performance.now();
      request=requestAnimationFrame(frame);
    }
  }
  art.decode().then(()=>{
    stage.prepend(canvas);
    const observer=new MutationObserver(sync);
    for(const node of [stage,document.body])observer.observe(node,{attributes:true,attributeFilter:["class"]});
    reduced.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    window.addEventListener("pageshow",sync);
    sync();
  }).catch(()=>canvas.remove());
})();
