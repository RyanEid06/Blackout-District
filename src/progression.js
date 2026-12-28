export const maxRank=10;
export const abilities={
 cloak:{name:'Phase Cloak',short:'CLOAK',description:'Hide from enemy targeting for four seconds.',cost:240,duration:4,cap:1},
 heal:{name:'Med Surge',short:'HEAL',description:'Restore health without changing shield. Carry up to three across waves.',cost:205,duration:0,cap:3},
 scan:{name:'Ghost Scan',short:'SCAN',description:'See enemy silhouettes through walls for six seconds.',cost:275,duration:6,cap:1}
};
const prices={damage:490,handling:390,armor:540};
export function upgradeRank(p,k){return k==='armor'?p.armor:p.kit[p.gun][k];}
export function upgradeCost(p,k){
 const rank=upgradeRank(p,k);return (prices[k]??Infinity)+rank*145+rank*rank*28;
}
export const armorReduction=r=>r*.044;
export const damageMultiplier=r=>1+r*.165+r*r*.003;
export const reloadMultiplier=r=>1/(1+r*.115);
export const heatCapacity=r=>1+r*.135;
// Preserve waves 1–26 exactly, then approach an effective wave of 38.
export const wavePressure=w=>Math.min(w,26)+12*(1-Math.exp(-Math.max(0,w-26)/15));
export const waveCredits=w=>470+Math.round(wavePressure(w)*79)+(w%5===0?350:0)+(w%10===0?500:0);
export const abilityCost=(kind,w)=>abilities[kind].cost+Math.max(0,Math.floor((wavePressure(w)-1)/5))*40;
export function ammoPickupSize(weapon,heavy=false){
 if(weapon.ammo==='ROCKETS')return heavy?2:1;
 if(weapon.ammo==='CANISTERS')return heavy?3:2;
 if(weapon.ammo==='PRECISION')return heavy?4:2;
 return heavy?Math.max(5,weapon.mag):Math.max(3,Math.ceil(weapon.mag*.55));
}
export function powerState(){return Object.fromEntries(Object.keys(abilities).map(k=>[k,{count:0,used:0,until:0}]));}
export function mechanicRound(game){return game.phase==='break'?game.wave+1:game.wave;}
export function powerStatus(game,k){
 const a=game.player.powers[k],n=mechanicRound(game);
 if(a.until>game.clock)return 'active';
 if(!game.exploring&&k!=='heal'&&a.used===n&&n>0)return a.count?'held':'used';
 return a.count?'ready':'unbought';
}
// Return the next numbered key, or 0 when there is nowhere else to cycle.
export function cycleSlot(slots,active,direction){
 const occupied=slots.flatMap((weapon,i)=>weapon?[i]:[]);if(occupied.length<2||!direction)return 0;
 const current=occupied.indexOf(slots.indexOf(active));
 if(current<0)return (direction>0?occupied[0]:occupied.at(-1))+1;
 return occupied[(current+Math.sign(direction)+occupied.length)%occupied.length]+1;
}
export function pickSlot(slots,guns,ind,k){
 if(!Number.isInteger(ind)||ind<0||ind>=slots.length||!guns[k])return null;
 const prior=slots.indexOf(k),next=slots.slice();
 if(prior>=0)next[prior]=next[ind];
 next[ind]=k;return next;
}
