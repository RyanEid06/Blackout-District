// First-person presentation only: no changes to weapon balance or hit traces.
export const kiteMuzzle=Object.freeze([0,.091,-.372]);
export const kiteSightHeight=.218;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const progress=(t,a,b)=>ease((t-a)/(b-a));
const mix=(a,b,t)=>a+(b-a)*t;

const pull=.22, seat=.76;
export function kiteReloadCues(before,after){
 const result=[];
 if(before<pull&&after>=pull)result.push('kitePull');
 if(before<seat&&after>=seat)result.push('kiteSeat');
 return result;
}

export function kitePose({clock,drawAt,shotAt,aim,reload=null,bob=0,sway=0,reduced=false}){
 const aimWeight=ease(aim);
 const t=reload??0;
 const active=reload!==null;
 const lower=active?progress(t,0,.21)*(1-progress(t,.78,1)):0;
 const hand=active?progress(t,.09,.32)*(1-progress(t,.76,.99)):0;
 // All milestones use normalized simulation time, including on upgraded weapons.
 const insert=active?(progress(t,pull,.40)*(1-progress(t,.56,seat)))*.205:0;
 const shotAge=clock-shotAt;
 const draw=reduced||shotAt>=drawAt?0:1-progress(clock-drawAt,0,.21);
 const kick=reduced?0:progress(shotAge,-.012,.016)*(1-progress(shotAge,.026,.19))*(shotAge>=0?1:0);
 const scale=mix(.89,.74,aimWeight);
 const rest=(1-aimWeight)*sway*(reduced?0:1);
 return {
  position:[
   mix(.265,0,aimWeight)+Math.sin(bob)*.015*rest-lower*.045+draw*.035,
   mix(-.285,-kiteSightHeight*scale,aimWeight)+Math.cos(bob*2)*.014*rest+lower*.105-draw*.33,
   mix(-.63,-.69,aimWeight)+kick*mix(.051,.031,aimWeight)-lower*.11+draw*.07,
  ],
  rotation:[
   (reduced?0:.024)*(1-aimWeight)+kick*mix(.113,.065,aimWeight)-lower*.13-draw*.24,
   -.045*(1-aimWeight)+lower*.06+kick*.013,
   -.075*(1-aimWeight)+lower*.26+draw*.18,
  ],
  scale, hand, insert,
 };
}
