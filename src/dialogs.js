import {defaultKeys,keyLabels,keyName,normalizeBindings,changeBinding} from './keys.js';
import {weapons} from './loadout.js';
const get=id=>document.getElementById(id);
function button(title,caption){
 const b=document.createElement('button');b.type='button';
 const name=document.createElement('b');name.textContent=title;
 const detail=document.createElement('span');detail.textContent=caption;
 b.append(name,detail);return b;
}
export function bindingMenu(saved,save){
 let bindings=normalizeBindings(saved),active;const list=get('bindings'),status=get('bindingNotice');
 const rows={};
 for(const [k,label] of Object.entries(keyLabels)){
  const b=document.createElement('button');b.type='button';b.dataset.bind=k;
  const action=document.createElement('span'),value=document.createElement('b');action.textContent=label;b.append(action,value);
  b.onclick=()=>{active=k;status.textContent='Press a new key for '+label+'. Escape cancels.';draw();};
  rows[k]={b,value};list.append(b);
 }
 function draw(){
  for(const [k,{b,value}] of Object.entries(rows)){b.classList.toggle('active',active===k);value.textContent=active===k?'…':keyName(bindings[k]);}
  const c=get('controls');c.replaceChildren();
  for(const [code,label] of [
   [['forward','left','back','right'].map(k=>keyName(bindings[k])).join(' '),'MOVE'],[keyName(bindings.sprint),'SPRINT'],[keyName(bindings.jump),'JUMP'],
   [keyName(bindings.crouch),'CROUCH / SLIDE'],['MOUSE','LOOK / FIRE'],['RMB','AIM'],[keyName(bindings.reload),'RELOAD'],
   [keyName(bindings.use),'USE'],[keyName(bindings.inventory),'INVENTORY'],[keyName(bindings.map),'MAP']]){
   const item=document.createElement('span'),key=document.createElement('kbd');key.textContent=code;item.append(key,' '+label);c.append(item);
  }
 }
 get('resetBindings').onclick=()=>{bindings={...defaultKeys};active=undefined;status.textContent='Default bindings restored.';save(bindings);draw();};
 get('options').addEventListener('close',()=>{active=undefined;draw();});
 function capture(event){
  if(!active||!get('options').open)return false;
  event.preventDefault();
  if(event.code==='Escape'){active=undefined;status.textContent='Binding change canceled.';draw();return true;}
  const next=changeBinding(bindings,active,event.code);
  if(!next){status.textContent='That key is reserved. Choose another or press Escape.';return true;}
  const conflict=Object.keys(bindings).find(k=>k!==active&&bindings[k]===event.code);
  status.textContent=keyLabels[active]+' set to '+keyName(event.code)+(conflict?' (swapped with '+keyLabels[conflict]+').':'.');
  active=undefined;bindings=next;save(bindings);draw();return true;
 }
 draw();
 return {get:()=>bindings,capture};
}
export function inventoryMenu(current,bindings){
 let chosen;
 const dialog=get('inventory'),slots=get('inventorySlots'),items=get('inventoryItems'),status=get('inventoryStatus');
 function draw(){
  const g=current(),p=g.player;slots.replaceChildren();items.replaceChildren();
  p.slots.forEach((k,i)=>{
   const a=button(k?weapons[k].name:'EMPTY','SLOT '+keyName(bindings()['slot'+(i+1)]));
   a.setAttribute('aria-label','Slot '+(i+1)+': '+(k?weapons[k].name:'empty'));
   if(chosen===k&&k)a.classList.add('chosen');
   a.onclick=()=>{
    if(!chosen){if(!k){status.textContent='Pick a recovered weapon first.';return;}chosen=k;status.textContent='Pick a destination slot for '+weapons[k].name+'.';}
    else{g.assign(i,chosen);status.textContent=weapons[chosen].name+' assigned to slot '+(i+1)+'.';chosen=undefined;}
    draw();
   };
   slots.append(a);
  });
  for(const [k,ammo] of Object.entries(p.kit)){
   const i=p.slots.indexOf(k),a=button(weapons[k].name,(i<0?'BACKPACK':'SLOT '+(i+1))+' · DMG '+ammo.damage+' / KIT '+ammo.handling);
   a.classList.toggle('assigned',i>=0);a.classList.toggle('chosen',k===chosen);a.setAttribute('aria-pressed',String(k===chosen));
   a.onclick=()=>{chosen=k;status.textContent='Pick a destination slot for '+weapons[k].name+'.';draw();};
   items.append(a);
  }
 }
 function open(){chosen=undefined;status.textContent='Choose a weapon to move.';draw();dialog.showModal();}
 return {dialog,open};
}
