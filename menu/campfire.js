// Loading artwork is 1280 x 720. Draw the effects in the same coordinate space.
function animateCampfire(container) {
  const canvas=container.querySelector("canvas");
  const c=canvas.getContext("2d");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const {sin,cos,PI}=Math;
  let request,last=0,t=0;

  function glow(x,y,r,color,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,"rgba("+color+","+alpha+")");
    g.addColorStop(1,"rgba("+color+",0)");
    c.fillStyle=g;
    c.fillRect(x-r,y-r,r*2,r*2);
  }

  function fire(wind){
    const flicker=.54+.24*sin(13*t)+.14*sin(22*t)+.08*cos(32*t);
    c.globalCompositeOperation="lighter";
    glow(845,525,153,"255,102,32",.12+.16*flicker);
    c.save();
    c.translate(844,574);
    c.scale(1,.34);
    glow(0,0,154,"255,112,54",.14+.2*flicker);
    c.restore();
    for(const [x,y] of [[793,482],[898,482],[767,575],[917,573]])
      glow(x,y,53,"255,120,45",.05+.11*flicker);
    c.globalCompositeOperation="source-over";
    // Pixel-wide layers bend further at the tips than at the logs.
    for(let i=0;i<7;i++){
      const phase=i*5.3;
      const height=38+32*(1-Math.abs(3-i)/3)+13*sin(8*t+phase)+7*cos(16*t+i);
      for(let j=0;j<height;j+=4){
        const f=j/height;
        const x=845+(i-3)*5+wind*j*.32+f*(7*sin(9*t+phase-j*.11)+3*cos(12*t+i));
        const half=Math.ceil((1-f)*2.1)*3;
        c.fillStyle=f>.74?"#ff702481":f>.48?"#ff9a39ba":i%2?"#ffdc7fcc":"#fff1bbdd";
        c.fillRect(Math.round(x/3)*3-half,551-j,half*2,5);
      }
    }
    c.globalCompositeOperation="lighter";
    for(let i=0;i<34;i++){
      const f=(i*.618+t*(.24+.04*(i%6)))%1;
      const x=844+17*sin(i*5)+f*(86*wind+26*sin(t*3+i));
      const y=537-f*(98+(37*i)%120);
      c.globalAlpha=sin(PI*f);
      c.fillStyle=i%3?"#ff8e37":"#ffe699";
      c.fillRect(Math.round(x),Math.round(y),2+i%2,3+i%4);
    }
    c.globalAlpha=1;
  }

  function draw(now){
    request=requestAnimationFrame(draw);
    if(now-last<33)return;
    t+=Math.min(65,now-last)/1000;
    last=now;
    const wind=.47+.36*sin(t*1.6)+.14*sin(3*t);
    c.clearRect(0,0,1280,720);
    fire(wind);
    glow(817,55,72,"163,120,248",.12+.05*sin(t*2));
    for(const [x,y] of [[548,42],[565,239],[740,158],[936,374],[1128,260],[691,327],[468,28],[904,271]]){
      const k=.5+.5*sin(t*2.5+x);
      glow(x,y,23,"254,163,207",k*.45);
      c.fillStyle="rgba(255,217,205,"+k*.56+")";
      c.fillRect(x-7,y-1,14,2);
      c.fillRect(x-1,y-7,2,14);
    }
    for(let i=0;i<3;i++) glow(451+20*i,591,12,"255,187,123",.55*Math.max(0,sin(5*t-i)));
    c.globalCompositeOperation="source-over";
    for(let i=0;i<32;i++){
      const f=(t*(.062+i%5*.009)+i*.618)%1;
      const x=1390*f-48-21*cos(1.6*t);
      const y=36+(i*193)%460+f*175+27*sin(t*2+i);
      if(x<520 && y>535)continue;
      c.save();
      c.translate(x,y);
      c.rotate(.85*sin(i+3*t));
      c.globalAlpha=.36+.21*sin(5*t+i);
      c.fillStyle=i%4?"#9363c3":"#f98b47";
      c.fillRect(-5,-1,10,2);
      c.fillRect(-3,-3,5,2);
      c.restore();
    }
  }
  function sync(){
    cancelAnimationFrame(request);
    c.clearRect(0,0,1280,720);
    if(!reduced.matches && !document.hidden)request=requestAnimationFrame(draw);
  }
  reduced.addEventListener("change",sync);
  document.addEventListener("visibilitychange",sync);
  sync();
  return ()=>{
    cancelAnimationFrame(request);
    reduced.removeEventListener("change",sync);
    document.removeEventListener("visibilitychange",sync);
  };
}

const campScreen=(()=>{
  const layer=document.createElement("div");
  layer.id="loading";
  layer.hidden=true;
  layer.innerHTML='<div class="camp"><img alt=""><canvas width="1280" height="720" aria-hidden="true"></canvas></div><span id="loading-status" role="status">Now loading...</span>';
  layer.querySelector("img").src=new URL("../loading.jpg",document.currentScript.src);
  document.body.append(layer);
  let stop;
  return {
    show(){
      if(stop)return;
      layer.hidden=false;
      stop=animateCampfire(layer);
      window.dispatchEvent(new CustomEvent("camp-load",{detail:true}));
    },
    hide(){
      if(!stop)return;
      stop();
      stop=null;
      layer.hidden=true;
      window.dispatchEvent(new CustomEvent("camp-load",{detail:false}));
    },
    get visible(){return !layer.hidden}
  };
})();
