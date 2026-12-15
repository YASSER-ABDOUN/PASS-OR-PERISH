// Reuse a high resolution crystal for trails and frost particles.
let crystal;
export function flake(c,r,angle){
  if(!crystal){
    crystal=document.createElement("canvas");
    crystal.width=crystal.height=96;
    const brush=crystal.getContext("2d");
    brush.translate(48,48);
    makeCrystal(brush,40);
  }
  c.save();c.rotate(angle);
  const size=r*1.2;
  c.drawImage(crystal,-size,-size,size*2,size*2);
  c.restore();
}
function makeCrystal(c,r){
  c.save();
  c.lineCap="round";
  c.lineJoin="round";
  c.beginPath();
  for(let i=0;i<6;i++){
    c.moveTo(0,0);c.lineTo(r,0);
    for(const side of [-1,1]){
      c.moveTo(r*.49,0);c.lineTo(r*.76,side*r*.25);
      c.moveTo(r*.74,0);c.lineTo(r*.91,side*r*.15);
    }
    c.rotate(Math.PI/3);
  }
  c.strokeStyle="#236bc7";c.lineWidth=r*.23;c.stroke();
  c.strokeStyle="#f2ffff";c.lineWidth=r*.12;c.stroke();
  c.restore();
}

function shard(c,x,y,w,h,slant){
  c.save();c.translate(x,y);
  c.fillStyle="#4280df";c.strokeStyle="#c0faff";c.lineWidth=1.5;
  c.beginPath();c.moveTo(-w,0);c.lineTo(-w,-h*.45);
  c.lineTo(slant,-h);c.lineTo(w,-h*.38);c.lineTo(w,0);
  c.closePath();c.fill();c.stroke();
  c.fillStyle="#94f6ff";
  c.beginPath();c.moveTo(slant,-h);c.lineTo(0,-h*.3);c.lineTo(-w,-h*.45);c.fill();
  c.fillStyle="#fff";
  c.beginPath();c.moveTo(slant,-h);c.lineTo(w,-h*.38);c.lineTo(w*.35,-h*.5);c.fill();
  c.restore();
}

export function crown(c,x,y,elapsed){
  c.save();c.translate(x,y);
  const grow=Math.min(1,elapsed*6);
  c.globalAlpha=Math.min(1,(.55-elapsed)*10);
  c.scale(grow,grow);
  if(grow<.03){c.restore();return;}
  c.strokeStyle="#e3ffff";c.lineWidth=3;
  c.beginPath();c.ellipse(0,0,52,10,0,0,Math.PI*2);c.stroke();
  for(let i=-2;i<=2;i++)shard(c,i*20,7-i*i*2,10,49-Math.abs(i)*10,i*6);
  flake(c,13,elapsed*2);
  c.restore();
}

export function drawIce(c,p,t,floor){
  if(p.dream<=3 && p.crown<=6.6)return;
  const frozen=p.crown>6.6;
  const phase=frozen?Math.min(1,(8-p.crown)*5,(p.crown-6.6)*4):0;
  c.save();c.translate(1040,floor);
  c.globalAlpha=p.dream>3?.86:Math.min(1,phase*2);
  const mist=c.createRadialGradient(0,0,18,0,0,224);
  mist.addColorStop(0,"#8af4ff44");
  mist.addColorStop(1,"#8af4ff00");
  c.fillStyle=mist;
  c.fillRect(-224,-40,448,80);
  c.fillStyle="#6bcbff70";c.strokeStyle="#cbffff";c.lineWidth=2;
  c.beginPath();c.ellipse(0,0,204,33,0,0,Math.PI*2);c.fill();c.stroke();
  c.strokeStyle="#ffffff90";c.lineWidth=1.5;
  c.beginPath();c.ellipse(0,0,175+12*Math.sin(t*5),26+2*Math.sin(t*5),0,0,Math.PI*2);c.stroke();
  for(let i=-6;i<=6;i++){
    const h=(38+74*phase)*(1+.22*Math.cos(i*7+t*3));
    shard(c,i*29,12-i*i*.5,16,h,i*4);
  }
  for(let i=0;i<10;i++){
    c.save();
    c.translate(166*Math.sin(i*4+t),-35-(i*67+t*58)%188);
    flake(c,7+i%3,t+i);
    c.restore();
  }
  c.restore();
}

export function drawSnowball(c,b,t){
  c.save();c.translate(b.x,b.y);
  const length=Math.min(125,Math.max(0,b.x-b.origin));
  for(let i=1;i<=9;i++){
    c.save();
    c.translate(-length*i/9,Math.sin(t*19+i*2)*13);
    c.globalAlpha=(1-i/10)*Math.min(1,length/60);
    flake(c,11-i*.65,t*4+i);
    c.restore();
  }
  c.strokeStyle="#bafaff99";c.lineWidth=2;
  for(const dy of [-14,0,14]){
    c.beginPath();c.moveTo(-14,dy);c.lineTo(-42-6*Math.sin(t*24+dy),dy);c.stroke();
  }
  c.fillStyle="#57eaff55";c.beginPath();c.arc(0,0,31,0,Math.PI*2);c.fill();
  c.fillStyle="#1359b6d9";c.strokeStyle="#94f8ff";c.lineWidth=2;
  c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle="#ffffffaa";c.beginPath();c.arc(4,-4,7,0,Math.PI*2);c.fill();
  c.shadowBlur=0;
  flake(c,29,t*3.4);
  c.restore();
}
