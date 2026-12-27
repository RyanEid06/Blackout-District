export const maxRank=10;
export const abilities={
 cloak:{name:'Phase Cloak',short:'CLOAK',description:'Hide from enemy targeting for four seconds.',cost:240,duration:4},
 heal:{name:'Med Surge',short:'HEAL',description:'Instantly restore health. Shield stays unchanged.',cost:205,duration:0},
 scan:{name:'Ghost Scan',short:'SCAN',description:'See enemy silhouettes through walls for six seconds.',cost:275,duration:6}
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
export const waveCredits=w=>470+w*79+(w%5===0?350:0)+(w%10===0?500:0);
export const abilityCost=(kind,w)=>abilities[kind].cost+Math.floor((w-1)/5)*40;
export function powerState(){return Object.fromEntries(Object.keys(abilities).map(k=>[k,{bought:0,used:0,until:0}]));}
export function mechanicRound(game){return game.phase==='break'?game.wave+1:game.wave;}
export function powerStatus(game,k){
 const a=game.player.powers[k],n=mechanicRound(game);
 if(a.until>game.clock)return 'active';if(a.used===n&&n>0)return 'used';
 return a.bought===n&&n>0?'ready':'unbought';
}
export function pickSlot(slots,guns,ind,k){
 if(!Number.isInteger(ind)||ind<0||ind>=slots.length||!guns[k])return null;
 const prior=slots.indexOf(k),next=slots.slice();
 if(prior>=0)next[prior]=next[ind];
 next[ind]=k;return next;
}
