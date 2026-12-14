import {Chancellor,burst,drawPose} from "./chancellor.js";

const exams=[
  ["Exam Domination","#ff99cb",105,22,66,1.12],
  ["Exam Domination · Retake","#ffbb80",78,20,74,1.15],
  ["Algorithm Judgment","#fc98ff",72,26,85,1.24],
  ["Algorithm Judgment · Final","#ff63b3",960,34,90,1.6]
];
const system=[
  ["Windows Blade","#45eaff",86,19,62,.92],
  ["System Laser","#769fff",96,26,76,1.15],
  ["Windows Blade · Split","#55dcff",58,22,75,1.06],
  ["System Laser · Overload","#62adff",960,32,85,1.42]
];

function icon(c,digital,x,y,angle){
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  if(digital){
    c.fillStyle="#003492";
    c.fillRect(-24,-24,48,48);
    c.fillStyle="#87faff";
    for(const u of [-21,2]) for(const v of [-21,2]) c.fillRect(u,v,19,19);
  }else{
    c.fillStyle="#fff0db";c.fillRect(-20,-26,40,52);
    c.fillStyle="#853753";
    for(let i=0;i<5;i++) c.fillRect(-15,i*6-18,26,2);
    c.font="bold 20px Georgia";c.textAlign="center";c.fillText("F",9,22);
  }
  c.restore();
}

class Rival extends Chancellor {
  constructor(name,digital){
    super();
    this.name=name;
    this.digital=digital;
    this.moves=(digital?system:exams).map(([name,color,radius,damage,height,windup])=>
      ({name,color,radius,damage,height,windup}));
  }
  get ready(){
    if(!this.sheet){
      this.sheet=new Image();
      this.sheet.src="bosses/"+this.name+"/fight.png";
    }
    return this.sheet.decode();
  }
  get spell(){return this.moves[this.index];}
  update(dt,active,team,enraged,effectDt){
    const locked=this.marks.length;
    super.update(dt,active,team,enraged,effectDt);
    if(locked || !this.marks.length)return;
    if(this.index===2){
      const spacing=this.digital?180:150;
      this.marks=[-2,-1,0,1,2].map(i=>active.x+i*spacing).filter(x=>x>0&&x<935);
    }
    if(!this.digital && this.index===1 && this.marks.length===1)
      this.marks.push(active.x+(active.x<500?158:-158));
  }
  draw(c,t,y,hp,flash,frozen){
    const impact=this.impact,age=impact?.age??1;
    const i=impact?.index??this.index,s=this.moves[i];
    const charging=this.marks.length>0;
    const f=charging?1-this.delay/s.windup:0;
    const ultimate=i===3 || (!this.digital && i===2);
    let n=Math.floor(t*5)%4;
    if(this.stagger>0)n=this.stagger>.15?12:13;
    if(charging)n=(ultimate?8:4)+Math.floor(f*3);
    if(impact)n=age<.28?(ultimate?11:7):age<.42?(ultimate?9:6):4;
    if(!hp)n=this.fall<.13?12:this.fall<.28?13:this.fall<.54?14:15;
    const x=1054+Math.min(30,this.push)+this.recoil*80-65*Math.max(0,1-age/.48);
    const row=n>>2,col=n%4;
    const edges=this.digital?[0,315,623,940,1254]:[0,315,619,942,1254];
    const feet=(this.digital?[304,614,931,1238]:[306,618,932,1242])[row];
    const left=Math.round(col*313.5),h=edges[row+1]-edges[row];
    c.save();
    c.fillStyle="#0e041ab0";c.beginPath();c.ellipse(x,y,142,21,0,0,Math.PI*2);c.fill();
    c.save();
    c.translate(x,y);
    if(!this.digital && n<7)c.scale(-1,1);
    drawPose(c,this.name+n,frozen,hp && flash>0,brush=>
      brush.drawImage(this.sheet,left,edges[row],313,h,-186,(edges[row]-feet)*1.19,373,h*1.19));
    c.restore();
    if(hp){
      const count=charging?8:hp<.5?5:3;
      for(let j=0;j<count;j++){
        const a=t*(charging?2.6:.85)+j*Math.PI*2/count;
        icon(c,this.digital,x+158*Math.cos(a),y-179+115*Math.sin(a),.24*Math.sin(a*2));
      }
    }
    for(const hit of this.hits)burst(c,989,hit.y,hit.color,hit.age/.32,hit.snow?110:84);
    if(!hp || (!charging && !impact)){c.restore();return;}
    if(charging){
      c.fillStyle="#110a22ee";c.fillRect(173,136,656,55);
      c.fillStyle=s.color;c.fillRect(173,188,656*f,3);
      c.font="bold 22px Georgia";c.textAlign="center";c.fillStyle="white";
      c.fillText(s.name+"   ·   "+(i===3?"JUMP":"MOVE OR JUMP"),501,170);
    }
    const power=charging?f:1-age/.55;
    c.strokeStyle=s.color;c.lineWidth=3;
    for(const mark of impact?.marks??this.marks){
      const r=i===3?475:s.radius;
      c.fillStyle=s.color+"55";
      c.beginPath();c.ellipse(mark,y,r,18,0,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle=s.color;c.fillRect(mark-r*power,y-4,r*2*power,7);
      if(impact){
        c.globalAlpha=power;
        burst(c,mark,y-25,s.color,age/.55,135);
      }
      if(this.digital && i%2){
        c.save();
        c.lineWidth=charging?2:15*power;
        c.lineJoin="round";
        c.beginPath();
        c.moveTo(x+(i===3?-5:-36),y-(i===3?322:266));
        c.lineTo(i===3?930:mark,y-38);
        if(i===3)c.lineTo(0,y-38);
        c.stroke();c.lineWidth=Math.max(1,c.lineWidth*.4);c.strokeStyle="#dcffff";c.stroke();c.restore();
      }else if(!this.digital && i>=2){
        c.font="bold 24px monospace";c.textAlign="center";
        for(let j=-r+24;j<r;j+=58){
          const rise=charging?35+45*f:85+age*300;
          c.fillText(["x²","Σ","√x","π"][Math.floor((j+r)/58)%4],mark+j,y-rise+14*Math.sin(t*8+j));
          if(impact)c.fillRect(mark+j,y-rise+25,4,rise-25);
        }
      }else{
        for(let j=-1;j<=1;j++){
          const lift=charging?280*(1-f)+44:45+age*190;
          icon(c,this.digital,mark+j*r*.68,y-lift-18*Math.abs(j),t*4+j);
        }
      }
    }
    c.restore();
  }
}
export const bosses=[
  Object.assign(new Chancellor(),{name:"AKASHA"}),
  new Rival("AL-KHAWARIZMI",false),
  new Rival("LINUS",true)
];
