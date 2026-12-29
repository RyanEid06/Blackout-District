export const defaults=Object.freeze({
 jump:0,crouch:1,use:2,reload:3,previous:4,next:5,aim:6,fire:7,map:8,pause:9,sprint:10,inventory:11,scan:12,heal:13,cloak:14,grenade:15,
});
export const padLabels=['A / Cross','B / Circle','X / Square','Y / Triangle','Left shoulder','Right shoulder','Left trigger','Right trigger','View / Select','Menu / Options','Left stick','Right stick','D-pad up','D-pad down','D-pad left','D-pad right'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const padName=i=>padLabels[i]??'Button '+(i+1);
export function radialStick(x,y,dead=.18,power=1.45){
 x=Number.isFinite(x)?x:0;y=Number.isFinite(y)?y:0;dead=clamp(dead,0,.55);
 const d=Math.hypot(x,y);
 if(d<=dead)return [0,0];
 const v=((Math.min(1,d)-dead)/(1-dead))**power/d;
 return [x*v,y*v];
}
export function padButtons(items=[]){
 const b=new Set();
 Array.from(items??[]).forEach((x,i)=>{if(x?.pressed||x?.value>=.55)b.add(i);});return b;
}
export const edgeSet=(before,after)=>new Set([...after].filter(i=>!before.has(i)));
export function bindPad(map,key,id){
 if(!Object.hasOwn(defaults,key)||!Number.isInteger(id)||id<0||id>31)return {...map};
 const out={...map},conflict=Object.keys(out).find(k=>k!==key&&out[k]===id);
 if(conflict)out[conflict]=out[key];
 out[key]=id;return out;
}
export function cleanPadMap(input){
 let out={...defaults};
 if(input&&typeof input==='object')for(const k of Object.keys(defaults))if(Number.isInteger(input[k]))out=bindPad(out,k,input[k]);
 return out;
}
export function adjustMenuInput(el,direction){
 if(el?.tagName==='SELECT'){
  el.selectedIndex=clamp(el.selectedIndex+direction,0,el.options.length-1);
  el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return true;
 }
 if(el?.tagName==='INPUT'&&el.type==='range'){
  if(direction>0)el.stepUp();else el.stepDown();
  el.dispatchEvent(new Event('input',{bubbles:true}));return true;
 }
 return false;
}
