import {townSquare} from './surge.js';
import * as city from './world.js';
const stormTiming={grace:9,shrink:42,finalHold:9};
const stormDuration=Object.values(stormTiming).reduce((a,b)=>a+b,0);
export const contractTitles={hold:'HOLD THE BEACON',storm:'STORM PROTOCOL',recover:'RECOVER SIGNAL CELLS'};
const fallback=[
 {id:'transit',label:'Transit shelter',x:-18,z:9,y:0},{id:'relay',label:'Relay House lobby',x:0,z:-4.2,y:0},
 {id:'grid-side',label:'Gridworks approach',x:25,z:3,y:0},{id:'avenue',label:'North Avenue',x:0,z:-23,y:0},
 {id:'south',label:'South Crossing',x:5,z:26,y:0},{id:'market',label:'Kiln frontage',x:21,z:-12,y:0}
];
export function planContract(w,p,random,sites=city.contractSites??fallback){
 if(w<2||w%2)return null;
 const kind=['hold','recover','storm'][(w/2-1)%3];
 if(kind==='storm')return {kind,phase:'active',targets:[{...townSquare}],time:stormDuration,duration:stormDuration,radius:62,bonus:430+w*42};
 const pool=sites.filter(s=>Math.hypot(s.x-p.x,s.z-p.z)>9),taken=[];
 let source=pool.length>=3?pool:[...sites];
 for(let i=0;i<(kind==='hold'?1:3)&&source.length;i++){
  const k=Math.floor(random()*source.length),s=source[k];taken.push({...s,collected:false});
  source=source.filter(v=>v.id!==s.id&&Math.hypot(v.x-s.x,v.z-s.z)>5);
  if(source.length===0&&taken.length<3)source=sites.filter(v=>!taken.some(a=>a.id===v.id));
 }
 if(!taken.length)return null;
 return {kind,phase:'active',targets:taken,time:kind==='hold'?44:58,held:0,need:5,bonus:260+w*37};
}
const at=(p,t,r)=>Math.abs(p.y-t.y)<.78&&Math.hypot(p.x-t.x,p.z-t.z)<r;
export function updateContract(c,p,dt){
 if(!c||c.phase!=='active')return null;
 c.time-=dt;
 if(c.kind==='storm'){
  c.radius=62-54*Math.min(1,Math.max(0,(c.duration-c.time-stormTiming.grace)/stormTiming.shrink));
  const t=c.targets[0];c.outside=Math.hypot(p.x-t.x,p.z-t.z)>c.radius;
  if(c.time>0)return null;
  c.time=0;c.phase=c.outside?'failed':'complete';
  return c.outside?'contractFail':'contractSuccess';
 }
 if(c.time<=0){c.time=0;c.phase='failed';return 'contractFail';}
 if(c.kind==='hold'){
  const before=c.held;c.held=at(p,c.targets[0],2.15)?c.held+dt:0;
  if(c.held>=c.need){c.held=c.need;c.phase='complete';return 'contractSuccess';}
  if(!before&&c.held)return 'contractHold';
 }else{
  const found=c.targets.find(t=>!t.collected&&at(p,t,1.33));
  if(found){found.collected=true;if(c.targets.every(t=>t.collected)){c.phase='complete';return 'contractSuccess';}return 'contractCollect';}
 }
 return null;
}
export function nearestTarget(c,p){
 if(c?.phase!=='active')return undefined;
 return c.targets.filter(t=>!t.collected).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z,2*(a.y-p.y))-Math.hypot(b.x-p.x,b.z-p.z,2*(b.y-p.y)))[0];
}
