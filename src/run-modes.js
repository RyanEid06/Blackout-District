export const powerRelay=Object.freeze({x:1.40,z:-2.75,y:0,label:'RELAY HOUSE POWER'});
export const extractionPoint=Object.freeze({x:5.5,z:34.25,y:0,label:'SOUTH GATE EXTRACTION'});
export const extractionGate=Object.freeze({x:7.8,z:1.92,h:1.92,w:2.55,d:.32,kind:'operationGate'});
export const operationPlans=Object.freeze({
 metro:{title:'Metro Evacuation',waves:3,stops:[
  {x:-23.2,z:25.1,y:0,label:'METRO 07 • CHECK THE PLATFORM'},
  {x:-19.0,z:10.85,y:0,label:'TRANSIT 09 • OPEN THE SHELTER'},
 ]},
 signal:{title:'Signal Lab Recovery',waves:4,stops:[
  {x:36.4,z:21.85,y:0,label:'SIGNAL LAB • RECOVER THE MODULE'},
  {x:1.60,z:-3.05,y:0,label:'RELAY HOUSE • UPLOAD THE SIGNAL'},
 ]},
 gridworks:{title:'Gridworks Restart',waves:5,stops:[
  {x:32.10,z:5.65,y:0,label:'GRIDWORKS • ARM THE BYPASS'},
  {x:1.40,z:-2.75,y:0,label:'RELAY HOUSE • RESTART DISTRICT POWER'},
 ]},
});
export const runs=Object.freeze({
 survival:{id:'survival',title:'Survival',waves:0},
 extraction:{id:'extraction',title:'Extraction',waves:5},
 practice:{id:'practice',title:'Practice Range',waves:0},
 challenge:{id:'challenge',title:'Seeded Challenge',waves:5},
 ...Object.fromEntries(Object.entries(operationPlans).map(([id,v])=>[id,{...v,id}])),
});
export const difficulties=Object.freeze({
 scout:{evac:95,pressure:.77,payout:1.14,shield:17},
 standard:{evac:72,pressure:1,payout:1,shield:12},
 blackout:{evac:55,pressure:1.18,payout:.94,shield:8},
});
export const runConfig=id=>Object.hasOwn(runs,id)?runs[id]:runs.survival;
export const difficultyConfig=id=>Object.hasOwn(difficulties,id)?difficulties[id]:difficulties.standard;
export function seedNumber(value){
 const s=String(value??'afterglow').trim().slice(0,32)||'afterglow';
 let n=2166136261;
 for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);
 return n>>>0;
}
export function approach(p,point,radius=2){
 return Math.abs((p.y??0)-(point.y??0))<1&&Math.hypot(p.x-point.x,p.z-point.z)<radius;
}
export function pressureQueue(queue,difficulty,wave){
 if(difficulty.pressure===1)return queue;
 if(difficulty.pressure<1){
  const target=Math.max(3,Math.floor(queue.length*difficulty.pressure)),base=queue.filter(k=>k==='heavy'),other=queue.filter(k=>k!=='heavy');
  return [...base,...other.slice(0,Math.max(1,target-base.length))];
 }
 const members=wave>=4?['stalker','ranged','drone']:['drone','ranged'];
 return queue.concat(Array.from({length:Math.max(1,Math.round(queue.length*(difficulty.pressure-1)))},(_,i)=>members[i%members.length]));
}
