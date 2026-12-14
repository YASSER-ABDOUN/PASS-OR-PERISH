// Each row faces south, southeast, east, northeast or north.
// Anchor the hips horizontally and the contact plane vertically, including airborne poses.
const rows={down:0,down_right:1,right:2,up_right:3,up:4};
const walk={
  edges:[0,253,501,747,998,1254],
  hips:[[156,398,626,856,1098],[155,391,619,854,1094],[153,390,619,853,1093],
        [155,394,618,852,1095],[156,396,626,856,1098]],
  ground:[245,495,738,986,1242]
};
const run={
  edges:[0,253,502,745,991,1254],
  hips:[[156,393,628,861,1103],[148,385,624,860,1102],[145,391,631,866,1100],
        [150,390,633,862,1104],[150,387,629,861,1100]],
  ground:[245,495,737,979,1243]
};
const columns=[0,260,502,740,980,1254];

async function sheet(name){
  const image=new Image();
  image.src=new URL("./map-"+name+".png",import.meta.url);
  await image.decode();
  return image;
}

// Follow the same contact, compression, passing and lift beats as the other
// map characters. Reuse Yasser's original drawings at their original scale.
const walkPoses=[1,1,2,2,3,3,4,4];
const runPoses=[0,1,1,2,3,4,4,2];
const walkLift=[0,0,1,2];
const runLift=[0,0,1,3];

export async function loadYasser(height,gaitFrame){
  const [walking,running]=await Promise.all([sheet("walk"),sheet("run")]);
  const unit=height/237;
  return {
    highResolution:true,
    manifest:{frameWidth:108,frameHeight:86,anchor:{x:54,y:82}},
    draw(c,{x,y,direction,animation,stride,scale}){
      const row=rows[direction.replace("-","_").replace("left","right")];
      const sprint=animation==="run", moving=animation!=="idle";
      const data=sprint?run:walk;
      const beat=moving ? gaitFrame(stride,8) : 0;
      const vertical=row===0 || row===4;
      const mirror=vertical ? beat>=4 : direction.includes("left");
      const poses=sprint ? runPoses : walkPoses;
      const col=moving ? poses[vertical ? beat%4 : beat] : 0;
      const lift=(sprint ? runLift : walkLift)[beat%4];
      const left=columns[col],top=data.edges[row];
      const width=columns[col+1]-left,h=data.edges[row+1]-top;
      const size=unit*scale;
      c.save();
      c.translate(x,y-lift*scale);
      c.scale(mirror?-1:1,1);
      c.imageSmoothingEnabled=true;
      c.imageSmoothingQuality="low";
      c.drawImage(sprint?running:walking,left,top,width,h,
        (left-data.hips[row][col])*size,(top-data.ground[row])*size,width*size,h*size);
      c.restore();
    }
  };
}
