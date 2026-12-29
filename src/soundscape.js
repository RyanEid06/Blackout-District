const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
export const acoustics=Object.freeze({
 street:{delay:.075,send:.075,feedback:.11,rain:1,roof:.10,grid:.02},
 interior:{delay:.043,send:.26,feedback:.27,rain:.33,roof:.08,grid:.04},
 metro:{delay:.092,send:.34,feedback:.32,rain:.42,roof:.045,grid:.04},
 roof:{delay:.085,send:.095,feedback:.13,rain:.67,roof:1,grid:.015},
 gridworks:{delay:.062,send:.25,feedback:.24,rain:.28,roof:.03,grid:1},
});
const inside=(b,p)=>Math.abs(b.x-p.x)<=b.w/2&&Math.abs(b.z-p.z)<=b.d/2;
export function audioScene(p,buildings,interiors){
 const under=interiors.find(b=>inside(b,p)&&p.y<(b.h??4));
 if(under?.label==='GRIDWORKS')return 'gridworks';
 if(under)return 'metro';
 const room=buildings.find(b=>inside(b,p));
 if(room&&p.y>=Math.min(room.h??8,6))return 'roof';
 if(room?.style==='metro')return 'metro';
 if(room)return 'interior';
 return p.y>2.2?'roof':'street';
}
export function spatialCue(p,source,clear){
 const dx=source.x-p.x,dz=source.z-p.z,dist=Math.hypot(dx,dz),above=(source.y??0)>(p.y??0)+2.15;
 const pan=clamp((dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/Math.max(2.7,dist),-.92,.92);
 return {pan,above,gain:(clear?1:.52)*Math.max(.08,1/(1+dist*.068)),cutoff:clear?(above?5200:14000):1850};
}

export const radioLines=Object.freeze({
 deploy:{text:'Signal found. Keep the main junction clear.',cue:'radio'},
 hounds:{text:'Movement low to the ground. Hounds inbound.',cue:'radio'},
 boss:{text:'Colossus on approach. Watch for the exposed plate.',cue:'radioAlert'},
 storm:{text:'A pressure front is closing. Move toward the beacon.',cue:'radioAlert'},
 clear:{text:'Sector secure. Resupply before the next wave.',cue:'radio'},
});

export function ambientBuffer(kind,rate=22050){
 const size=Math.max(64,Math.round(rate*2));
 const out=new Float32Array(size);
 let state=162338,low=0,slow=0;
 for(let i=0;i<size;i++){
  const t=i/rate,u=i/size;
  state=(Math.imul(1664525,state)+1013904223)>>>0;
  const noise=state/2147483648-1;
  low+=.082*(noise-low);slow+=.005*(noise-slow);
  const edge=Math.min(1,u*22,(1-u)*22)**2;
  const tone=(hz,phase=0)=>Math.sin(2*Math.PI*hz*t+phase);
  let v;
  if(kind==='rain')v=(noise-low)*.15+low*.38+(noise>.89?noise*.14:0);
  else if(kind==='roof')v=(slow*.57+low*.23)*(.72+.28*tone(.5))+tone(41)*.015;
  else if(kind==='grid')v=tone(53)*.10+tone(106,.7)*.034+tone(159,.4)*.019+low*.12;
  // Original non-melodic optional texture: intervals are held, without a borrowed tune.
  else v=((tone(48)*.70+tone(73)*.32+tone(101,.4)*.20)*(.18+.12*tone(.5,.4))+.135*slow)*.66;
  out[i]=edge>0?v*edge:0;
 }
 return out;
}
