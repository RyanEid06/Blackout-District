import {weapons} from './loadout.js';

export const families=[...new Set(Object.values(weapons).map(w=>w.group))];
export const defaultPreset=Object.freeze([null,null,null,null,null]);
const familyKey=k=>'group:'+weapons[k].group;
export function normalizePreset(raw){
 const allowed=new Set([...Object.keys(weapons),...families.map(g=>'group:'+g)]);
 const used=new Set();return defaultPreset.map((_,i)=>{
  const k=Array.isArray(raw)?raw[i]:null;
  if(!allowed.has(k)||used.has(k))return null;
  used.add(k);return k;
 });
}

// Exact selection wins over family match. A reserved slot waits for its gun;
// the starter borrows a slot only if all five were reserved at deployment.
export function equipArrival(slots,preset,k){
 const next=slots.slice(),exact=preset.indexOf(k),family=preset.indexOf(familyKey(k));
 const goal=exact>=0?exact:family;
 if(goal>=0&&(!next[goal]||exact>=0||familyKey(next[goal])!==preset[goal])){
  const previous=next[goal];next[goal]=k;
  if(previous){
   const vacancy=next.findIndex((v,i)=>!v&&!preset[i]);if(vacancy>=0)next[vacancy]=previous;
  }
 }else{
  const vacancy=next.findIndex((v,i)=>!v&&!preset[i]);
  if(vacancy>=0)next[vacancy]=k;
  else if(k==='pistol'&&!next.some(Boolean))next[0]=k;
 }
 return next;
}
export const bodyLimit=16,bodySeconds=7.5,dropSeconds=65;
export function dropRank(wave,roll){
 if(wave>=16&&roll<.13)return 10;
 if(wave>=10&&roll<.25)return 7;
 if(wave>=7&&roll<.47)return 4;
 if(wave>=4&&roll<.74)return 2;
 return 0;
}
