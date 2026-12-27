export const weapons={
 ar:{name:'VANGUARD',class:'ASSAULT RIFLE',mag:30,stock:120,cap:180,damage:29,rate:.142,reload:1.47,spread:.014,recoil:.014,color:0xffd28d,range:58,automatic:true},
 laser:{name:'SOLARIS',class:'BEAM ASSAULT',heat:true,damage:17,rate:.085,reload:.96,spread:.002,recoil:.004,color:0x79fbea,range:48,automatic:true},
 scatter:{name:'BREACHER',class:'SCATTERGUN',mag:8,stock:32,cap:55,damage:20,pellets:8,rate:.72,reload:1.58,spread:.081,recoil:.035,color:0xff9a71,range:34,automatic:false},
 smg:{name:'VOLT-9',class:'AUTO SMG',mag:36,stock:144,cap:205,damage:18,rate:.087,reload:1.23,spread:.024,recoil:.012,color:0xa5e0ff,range:37,automatic:true},
 rail:{name:'LONGSIGHT',class:'SNIPER',mag:5,stock:22,cap:40,damage:115,rate:.81,reload:1.78,spread:.007,recoil:.045,color:0xd5bafa,range:78,automatic:false}
};
export const keys=Object.keys(weapons);
export const maxRank=4;
const bases={damage:480,handling:390,armor:510};
export function upgradeRank(p,key){return key==='armor'?p.armor:p.kit[p.gun][key];}
export function upgradeCost(p,key){const rank=upgradeRank(p,key);return (bases[key]??Infinity)+rank*245;}
export function newKit(k){
 const w=weapons[k];
 return {mag:w.mag??0,stock:w.stock??0,heat:0,vent:0,damage:0,handling:0};
}
export function startVent(kit,duration){kit.vent=duration;kit.ventTotal=duration;kit.ventFrom=kit.heat;}
export function coolLaser(kit,dt){
 if(kit.vent>0){
  kit.vent=Math.max(0,kit.vent-dt);
  if(!kit.vent){kit.heat=Math.min(.16,kit.ventFrom);return;}
  const goal=Math.min(.16,kit.ventFrom);kit.heat=goal+(kit.ventFrom-goal)*(kit.vent/kit.ventTotal);return;
 }
 if(kit.cool>0)kit.cool=Math.max(0,kit.cool-dt);
 else kit.heat=Math.max(0,kit.heat-dt*(.52+kit.handling*.025));
}
