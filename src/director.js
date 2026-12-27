import * as city from './world.js';
export const bossCap=5;
export const bossCount=w=>w>0&&w%5===0?Math.min(bossCap,w/5):0;
export const radians={N:-Math.PI/2,NE:-Math.PI/4,E:0,SE:Math.PI/4,S:Math.PI/2,SW:Math.PI*3/4,W:Math.PI,NW:-Math.PI*3/4};
export const defaultGates=[
 {sector:'N',x:0,z:-34},{sector:'NE',x:33,z:-28},{sector:'E',x:37,z:-9},
 {sector:'SE',x:24,z:34},{sector:'S',x:-1,z:34},{sector:'SW',x:-34,z:34},
 {sector:'W',x:-37,z:8},{sector:'NW',x:-35,z:-30}
];
const separation=(a,b)=>{
 const delta=Math.abs(radians[a?.toUpperCase()]-radians[b?.toUpperCase()]);return Math.min(delta,Math.PI*2-delta);
};
export const safeInsertDistance=14;
const eligible=(g,p,enemies,world)=>{
 const y=city.supportAt(g.x,g.z,0,world);
 return Math.hypot(g.x-p.x,g.z-p.z)>=safeInsertDistance&&city.clearAt(g.x,g.z,.75,world,y,2.05)&&
 !enemies.some(e=>Math.hypot(g.x-e.x,g.z-e.z)<1.7);
};
export function fronts(p,world,random,gates=city.insertionGates??defaultGates){
 const safe=gates.filter(g=>eligible(g,p,[],world)),list=[...new Set(safe.map(g=>g.sector))];
 if(!list.length)return [];
 const first=list[Math.floor(random()*list.length)],opposite=list.filter(t=>separation(first,t)>Math.PI*.46);
 const second=(opposite.length?opposite:list.filter(t=>t!==first));return [first,...(second.length?[second[Math.floor(random()*second.length)]]:[])];
}
export function insertion(p,world,enemies,random,lane,gates=city.insertionGates??defaultGates){
 const options=gates.filter(g=>eligible(g,p,enemies,world));
 if(!options.length)return null;
 const preferred=options.filter(g=>g.sector===lane),near=options.filter(g=>lane&&separation(lane,g.sector)<Math.PI*.36);
 const pool=preferred.length?preferred:near.length?near:options;
 const g=pool[Math.floor(random()*pool.length)];
 return {...g,y:city.supportAt(g.x,g.z,0,world)};
}
export function assault(w){
 const count=Math.min(46,4+w*2),heavy=bossCount(w),hound=w%4===0;
 const leaders=new Set(Array.from({length:heavy},(_,i)=>i===0?0:i===1?3:Math.floor(i*count/heavy)));
 return Array.from({length:count},(_,i)=>{
  if(leaders.has(i))return 'heavy';
  if(w>=7&&(i%(w>=20?6:9)===1||heavy&&i%7===3))return 'lancer';
  if(hound&&i%3!==0)return 'hound';
  if(w>=3&&i%9===3)return 'grenadier';
  const rangedGap=Math.max(2,7-Math.floor(w/3));
  if(w>=2&&i%rangedGap===Math.min(2,rangedGap-1))return 'ranged';
  if(w>=3&&i%7===4)return 'shield';
  return w>=3&&i%4===1?'stalker':'drone';
 });
}
export function escortDestination(e,tank,p,clear){
 if(!tank)return null;
 const dx=tank.x-p.x,dz=tank.z-p.z,n=Math.hypot(dx,dz)||1;
 const depth=e.kind==='lancer'?4.3:e.kind==='ranged'?3.6:2.1,side=(e.id%2?1:-1)*(e.kind==='lancer'||e.kind==='ranged'?1.75:.49);
 const x=tank.x+dx/n*depth-dz/n*side,z=tank.z+dz/n*depth+dx/n*side;
 return clear(x,z)?{x,z}:null;
}
