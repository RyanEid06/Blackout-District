import {playerClearAt,groundUnder,rayBox} from './world.js';
export const jumpLead=.105, ledgeGrace=.085, mantleDuration=.235;
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);

export function moveVelocity(vx,vz,tx,tz,dt,air=false){
 const rate=air?14:tx||tz?29:35;
 const a=1-Math.exp(-Math.max(0,dt)*rate);
 const blend=(v,t)=>Math.abs(v-t)<.012?t:mix(v,t,a);
 return [blend(vx,tx),blend(vz,tz)];
}
export function mantleStep(plan,progress){
 const t=clamp(progress),up=smooth(clamp(t/.47)),across=smooth(clamp((t-.47)/.53));
 if(t===1)return {x:plan.x,z:plan.z,y:plan.y};
 return {x:mix(plan.from.x,plan.x,across),z:mix(plan.from.z,plan.z,across),y:mix(plan.from.y,plan.y+.10,up)};
}
export function findMantle(p,dx,dz,objects){
 const speed=Math.hypot(dx,dz);
 if(speed<.25)return null;
 dx/=speed;dz/=speed;
 const head={x:p.x,y:p.y+.28,z:p.z},dir={x:dx,z:dz,y:0};
 let best=null,nearest=.84;
 for(const o of objects){
  const h=o.h-p.y;
  if(o.style!=='vault'||h<.46||h>1.08||Math.hypot(o.x-p.x,o.z-p.z)>2.8)continue;
  const entry=rayBox(head,dir,o,nearest);
  if(entry>=nearest)continue;
  const reach=entry+.53,x=p.x+dx*reach,z=p.z+dz*reach;
  if(Math.abs(x-o.x)>o.w/2-.13||Math.abs(z-o.z)>o.d/2-.13||groundUnder(x,z,o.h,objects)>o.h+.04)continue;
  const candidate={from:{x:p.x,y:p.y,z:p.z},x,y:o.h,z};
  // Sample the two-stage path at mapped rise and advance intervals. Input
  // cannot vault through a window, a slab above the player, or adjacent cover.
  let clear=true;
  for(let i=1;i<=24;i++){
   const q=mantleStep(candidate,i/24);
   if(!playerClearAt(q.x,q.z,.38,objects,q.y,1.68)){clear=false;break;}
  }
  if(clear){best=candidate;nearest=entry;}
 }
 return best;
}
