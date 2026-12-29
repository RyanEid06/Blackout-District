const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const active=e=>(e.wind??0)>0||(e.lunge??0)>0||(e.burst??0)>0||(e.salvoAt??0)>0;
const laneIndex=Object.freeze({n:0,ne:1,e:2,se:3,s:4,sw:5,w:6,nw:7});
export const flankLane=e=>(e.id+(laneIndex[e.sector]??0))%2?1:-1;
export function attackWindow(e,enemies,wave){
 if(active(e))return true;
 let committed=0;
 const reserve=enemies.some(other=>other.kind==='heavy');
 for(const other of enemies)if(other!==e&&active(other))committed++;
 const cap=wave>=12?4:3;
 return committed<(reserve&&e.kind!=='heavy'?cap-1:cap);
}
export function contactGoal(e,target,visible,clock){
 if(visible){
  // Store only the actual sighting; invisible player movement cannot
  // move the search destination until line of sight is regained.
  e.contactAt=clock;
  const m=e.contact??={x:0,y:0,z:0};
  m.x=target.x;m.y=target.y;m.z=target.z;
  return target;
 }
 if(!e.contact)return target;
 const age=clock-e.contactAt,m=e.contact;
 if(age<2.1)return m;
 const t=Math.floor((age-2.1)/1.4);
 const r=Math.min(3.8,1.8+Math.floor(t/2)*.62);
 const bearing=(e.id%12)*.82+t*Math.PI*.69;
 return {x:m.x+Math.cos(bearing)*r,y:m.y,z:m.z+Math.sin(bearing)*r};
}
export function coverPocket(e,p,objects,isClear){
 let result=null,score=Infinity;
 for(const o of objects){
  if(!['cover','car'].includes(o.kind)||o.h<e.y+.7||o.h>e.y+2.2)continue;
  if(Math.abs(o.x-e.x)>5||Math.abs(o.z-e.z)>5)continue;
  const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz)||1;
  const x=o.x+dx/d*(o.w*.37+.75),z=o.z+dz/d*(o.d*.37+.75);
  if(!isClear(x,z))continue;
  const delta=Math.hypot(x-e.x,z-e.z)+Math.max(0,7-Math.hypot(x-p.x,z-p.z));
  if(delta<score){score=delta;result={x,z};}
 }
 return result;
}
export function enemyPose({kind,speed=0,wind=0,windTotal=.7,flash=0,lunge=0,striking=false,t=0,id=0,reduced=false}){
 const dog=kind==='hound',boss=kind==='heavy';
 const expected=clamp(speed/(dog?6:boss?3:4.2));
 const effort=wind?clamp(1-wind/Math.max(.15,windTotal)):0;
 const aim=wind?(.45+.54*effort)*(striking?1.36:1):0;
 const hit=clamp(flash/.21);
 const step=reduced||expected===0?0:Math.sin(t*(dog?14:boss?5:8)+id)*.59*expected*(wind?.28:1);
 return {step,aim,hit,jump:lunge?Math.sin(clamp(lunge/.30)*Math.PI)*.39:0,
  pitch:(dog?aim*.38:boss?-aim*.16:-aim*.10)+hit*.09};
}
const sectorNames={n:'NORTH GATE',ne:'NORTHEAST',e:'EAST APPROACH',se:'SOUTHEAST',s:'SOUTH GATE',sw:'SOUTHWEST',w:'WEST APPROACH',nw:'NORTHWEST'};
export const sectorLabel=key=>sectorNames[key]??'DISTRICT PERIMETER';
