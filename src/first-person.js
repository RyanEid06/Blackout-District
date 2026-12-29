import {kiteMuzzle,kitePose,kiteReloadCues} from './kite-motion.js';

const VOLT_SIGHT=.271;
const profiles={
 pistol:{muzzle:kiteMuzzle,drawCue:'kiteDraw',releaseCue:'kiteRelease',readyCue:'kiteReady',aim:14},
 smg:{muzzle:[0,.095,-.670],drawCue:'voltDraw',releaseCue:'voltRelease',readyCue:'voltReady',aim:17},
};
export const viewProfile=weapon=>Object.hasOwn(profiles,weapon)?profiles[weapon]:null;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const progress=(t,a,b)=>ease((t-a)/(b-a));
const mix=(a,b,t)=>a+(b-a)*t;

const VOLT_PULL=.24,VOLT_SEAT=.72;
export function reloadCues(weapon,before,after){
 if(weapon==='pistol')return kiteReloadCues(before,after);
 const cues=[];
 if(weapon==='smg'){
  if(before<VOLT_PULL&&after>=VOLT_PULL)cues.push('voltPull');
  if(before<VOLT_SEAT&&after>=VOLT_SEAT)cues.push('voltSeat');
 }
 return cues;
}
export function aimSmoothing(weapon){
 const key=viewProfile(weapon);
 return key?.aim??(weapon.startsWith('rail')?8:weapon.startsWith('scatter')?11:weapon.startsWith('smg')?16:12);
}
export const wallPose=distance=>1-progress(distance,.23,.85);

export function viewMotion(weapon,options){
 let pose;
 if(weapon==='pistol')pose=kitePose(options);
 else{
  const {clock,drawAt,shotAt,aim,stow=0,reload=null,bob=0,sway=0,reduced=false}=options;
  const a=ease(aim),t=reload??0,active=reload!==null;
  const settle=active?progress(t,0,.18)*(1-progress(t,.76,1)):0;
  const hand=active?progress(t,.09,.32)*(1-progress(t,.72,.99)):0;
  const insert=active?.22*progress(t,VOLT_PULL,.40)*(1-progress(t,.54,VOLT_SEAT)):0;
  const draw=reduced||shotAt>=drawAt?0:1-progress(clock-drawAt,0,.16);
  const age=clock-shotAt,kick=reduced||age<0?0:progress(age,-.009,.012)*(1-progress(age,.013,.112));
  const scale=mix(.81,.69,a),rest=(1-a)*sway*(reduced?0:1);
  pose={
   position:[mix(.265,0,a)+Math.sin(bob)*.010*rest-settle*.104,mix(-.32,-VOLT_SIGHT*scale,a)+Math.cos(bob*2)*.013*rest+settle*.18-draw*.25,mix(-.60,-.66,a)+kick*mix(.037,.021,a)-settle*.14+draw*.05],
   rotation:[.025*(1-a)+kick*.068-settle*.14-draw*.28,-.040*(1-a)+kick*.011+settle*.08,-.09*(1-a)+settle*.35+draw*.18],
   scale,hand,insert,
  };
 }
 const lower=options.lower??0, stow=options.reduced?0:options.stow??0;
 pose.position[1]-=lower*.085+stow*.24;
 pose.position[2]+=lower*.035;
 pose.rotation[0]-=lower*.17+stow*.25;
 pose.rotation[2]+=lower*.04+stow*.13;
 return pose;
}
