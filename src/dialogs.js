import {families,normalizePreset} from './afterglow.js';
import {defaultKeys,keyLabels,keyName,normalizeBindings,changeBinding,sharedBinding,cycleBinding} from './keys.js';
import {weapons,rarity,armoryCapacity,weaponPerks,autoReloadPrice,grenadePrice,grenadeCap} from './loadout.js';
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
  b.onclick=()=>{active=k;status.textContent=(cycleBinding(k)?'Scroll or press a key for ':'Press a new key for ')+label+'. Escape cancels.';draw();};
  rows[k]={b,value};list.append(b);
 }
 function draw(){
  for(const [k,{b,value}] of Object.entries(rows)){b.classList.toggle('active',active===k);value.textContent=active===k?'…':keyName(bindings[k]);}
  const c=get('controls');c.replaceChildren();
  for(const [code,label] of [
   [['forward','left','back','right'].map(k=>keyName(bindings[k])).join(' '),'MOVE'],[keyName(bindings.forward)+' ×2','SPRINT'],[keyName(bindings.jump),'JUMP'],
   [keyName(bindings.crouch),'CROUCH / SLIDE'],['MOUSE','LOOK / FIRE'],['RMB','AIM'],[keyName(bindings.fallbackAim),'FALLBACK AIM'],[keyName(bindings.reload),'RELOAD'],
   [keyName(bindings.grenade),'GRENADE'],...(bindings.use===bindings.inventory?[[keyName(bindings.use),'USE / INVENTORY']]:[[keyName(bindings.use),'USE'],[keyName(bindings.inventory),'INVENTORY']]),[keyName(bindings.map),'MAP']]){
   const item=document.createElement('span'),key=document.createElement('kbd');key.textContent=code;item.append(key,' '+label);c.append(item);
  }
 }
 get('resetBindings').onclick=()=>{bindings={...defaultKeys};active=undefined;status.textContent='Default bindings restored.';save(bindings);draw();};
 get('options').addEventListener('close',()=>{active=undefined;draw();});
 function capture(event,code=event.code,isWheel=false){
  if(!active||!get('options').open||(isWheel&&!cycleBinding(active)))return false;
  event.preventDefault();
  if(code==='Escape'){active=undefined;status.textContent='Binding change canceled.';draw();return true;}
  const next=changeBinding(bindings,active,code);
  if(!next){status.textContent='That key is reserved. Choose another or press Escape.';return true;}
  const conflict=Object.keys(bindings).find(k=>k!==active&&bindings[k]===code&&!sharedBinding(k,active));
  status.textContent=keyLabels[active]+' set to '+keyName(code)+(conflict?' (swapped with '+keyLabels[conflict]+').':'.');
  active=undefined;bindings=next;save(bindings);draw();return true;
 }
 draw();
 return {get:()=>bindings,capture};
}
export function inventoryMenu(current,bindings,preview){
 let chosen;
 const dialog=get('inventory'),slots=get('inventorySlots'),items=get('inventoryItems'),status=get('inventoryStatus');
 function draw(){
  const g=current(),p=g.player;slots.replaceChildren();items.replaceChildren();get("inventoryCount").textContent='Owned weapons · '+Object.keys(p.kit).length+'/'+armoryCapacity;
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
   const img=picture(preview,k);if(img)a.prepend(img);
   a.style.borderBottomColor=rarity(ammo.damage).color;
   a.classList.toggle('assigned',i>=0);a.classList.toggle('chosen',k===chosen);a.setAttribute('aria-pressed',String(k===chosen));
   a.onclick=()=>{chosen=k;status.textContent='Pick a destination slot for '+weapons[k].name+'.';draw();};
   items.append(a);
  }
 }
 function open(){chosen=undefined;status.textContent='Choose a weapon to move.';draw();dialog.showModal();}
 return {dialog,open};
}
function picture(preview,id){
 const src=preview(id);if(!src)return null;
 const image=document.createElement('img');image.src=src;image.alt='';return image;
}
export function shopMenu(current,preview,progress={}){
 const dialog=get('shop'),filters=get('shopFilters'),items=get('shopItems'),summary=get('shopSummary'),status=get('shopStatus');
 const groups=['SMG','Shotgun','AR','Sniper','Pistol','Grenade Launcher','RPG','Gear'];
 let group=groups[0];
 function draw(){
  const g=current(),p=g.player,owned=Object.keys(p.kit).length,training=g.run?.id==='practice';
  const focus=dialog.contains(document.activeElement)?document.activeElement.dataset.shopAction:null;
  summary.textContent=(training?'FREE PRACTICE':g.credits.toLocaleString()+' CR')+'  /  '+owned+'/'+armoryCapacity+' WEAPONS';
  filters.replaceChildren();items.replaceChildren();
  function action(label,id,fn,disabled=false){
   const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.dataset.shopAction=id;b.onclick=fn;return b;
  }
  for(const family of groups){
   const b=action(family,family,()=>{group=family;status.textContent='';draw();});
   b.setAttribute('aria-pressed',String(group===family));filters.append(b);
  }
  function card(title,details,extra,btn,img){
   const d=document.createElement('article');d.className='shopCard';const b=document.createElement('b'),desc=document.createElement('span'),info=document.createElement('small');
   b.textContent=title;desc.textContent=details;info.textContent=extra;
   if(img)d.append(img);d.append(b,desc,info,btn);items.append(d);
  }
  if(group!=='Gear'){
   const {attachments,finishes,finishUnlocks}=progress;
   if(attachments&&finishes&&finishUnlocks){
    const a=p.kit[p.gun],w=weapons[p.gun],rank=progress.kills(p.gun),installed=attachments[a.attachment];
    const panel=document.createElement('section');panel.className='shopProgress';
    const title=document.createElement('strong');title.textContent=w.name+'  /  '+rank+' TAKEDOWNS'+(installed?'  /  '+installed.name:'');
    const actions=document.createElement('div');actions.className='shopActions';
    for(const [id,v] of Object.entries(attachments)){
     const cost=training?0:v.cost;
     const b=action(v.name+' ('+(cost?cost+' CR':'free')+')','fit-'+id,()=>{
      if(g.installAttachment(p.gun,id)){status.textContent=v.detail;draw();}
     },w.heat||g.credits<cost||a.attachment===id);
     b.title=v.detail;actions.append(b);
    }
    for(const id of finishUnlocks(rank)){
     const fx=finishes[id];
     const button=action(fx.name,'finish-'+id,()=>{progress.setFinish(p.gun,id);status.textContent=fx.name+' applied. Cosmetic only.';draw();},progress.getFinish(p.gun)===id);
     actions.append(button);
    }
    const guide=document.createElement('div');guide.textContent='Hold over a part to see its tradeoff. Finishes unlock at 10 and 25 takedowns.';
    panel.append(title,actions,guide);items.append(panel);
   }
  }
  if(group==='Gear'){
   card('FRAG GRENADE','Thrown explosive. Use your Grenade key to throw.','Carried: '+(p.throwables??0)+'/'+grenadeCap,action('Buy · '+grenadePrice+' CR','frag',()=>{if(g.buyGrenade()){status.textContent='Grenade added.';draw();}},g.credits<grenadePrice||(p.throwables??0)>=grenadeCap));
   card('AUTO RELOAD','Refills every stocked weapon, even in your backpack. Uses reserve ammo.','Permanent for this run',action(p.autoReload?'Active':'Buy · '+autoReloadPrice+' CR','auto',()=>{if(g.buyAutoReload()){status.textContent='Auto reload enabled.';draw();}},p.autoReload||g.credits<autoReloadPrice));
  }else for(const [id,w] of Object.entries(weapons)){
   if(w.group!==group)continue;
   const kit=p.kit[id],locked=!training&&g.wave<w.unlock,full=owned>=armoryCapacity;
   const label=kit?id==='pistol'?'Starter sidearm':'Sell · '+Math.floor(w.price*.4)+' CR':locked?'Unlocks wave '+w.unlock:full?'Inventory full':training?'Equip free':'Buy · '+w.price+' CR';
   const dmg=Math.round(w.damage*(w.pellets??1))+(w.pellets>1?' total':'');
   const compare=p.gun===id?'EQUIPPED':((w.range-weapons[p.gun].range)>=0?'+':'')+(w.range-weapons[p.gun].range)+'m vs equipped';
   const spec= (w.ammo??'ENERGY')+' • '+w.range+'m • '+w.reload.toFixed(2)+'s handling • '+compare;
   card(w.name,dmg+' base damage · '+(w.heat?'Heat cell':w.mag+' loaded')+' · '+w.rate.toFixed(2)+'s firing interval',
    kit?spec+' • '+rarity(kit.damage).name+' / owned'+(id==='pistol'?'':' · selling removes upgrades'):spec+' • '+(weaponPerks[w.perk]??w.class),
    action(label,id,()=>{if(kit?g.sellWeapon(id):g.buyWeapon(id)){status.textContent=w.name+(kit?' sold.':' purchased.');draw();}},kit?id==='pistol':locked||full||!training&&g.credits<w.price),picture(preview,id));
  }
  if(focus)Array.from(dialog.querySelectorAll('[data-shop-action]')).find(n=>n.dataset.shopAction===focus&&!n.disabled)?.focus();
 }
 return {dialog,open(){group=groups[0];status.textContent='';draw();dialog.showModal();}};
}

export function presetMenu({read,write,bindings,preview}){
 const dialog=get('preset'),list=get('presetSlots');
 let draft=normalizePreset(read());
 const slotArt={Pistol:'pistol',SMG:'smg',Shotgun:'scatter',AR:'ar',Sniper:'rail','Grenade Launcher':'gl',RPG:'rpg'};
 function draw(focus){
  list.replaceChildren();
  for(const [i,k] of draft.entries()){
   const row=document.createElement('label');row.className='presetSlot';
   const key=document.createElement('kbd');key.textContent=keyName(bindings()['slot'+(i+1)]);
   const sample=document.createElement('div');sample.className='presetPreview';
   const model=k?.startsWith('group:')?slotArt[k.slice(6)]:k;
   const img=model&&picture(preview,model);if(img)sample.append(img);else sample.textContent='· · ·';
   const sel=document.createElement('select');sel.id='preset-slot-'+i;sel.setAttribute('aria-label','Preferred weapon for slot '+(i+1));
   function option(parent,label,value){
    const o=document.createElement('option');o.textContent=label;o.value=value;o.selected=(k??'')===value;parent.append(o);
   }
   option(sel,'Flex / first available','');
   const types=document.createElement('optgroup');types.label='Weapon families';
   for(const f of families)option(types,'Any '+f,'group:'+f);sel.append(types);
   for(const family of families){
    const group=document.createElement('optgroup');group.label=family;
    for(const [id,w] of Object.entries(weapons))if(w.group===family)option(group,w.name,id);
    sel.append(group);
   }
   sel.onchange=()=>{
    const next=sel.value||null,previous=draft[i],other=next?draft.indexOf(next):-1;
    if(other>=0&&other!==i)draft[other]=previous;
    draft[i]=next;draw(i);
   };
   row.append(key,sample,sel);list.append(row);
  }
  if(focus!==undefined)get('preset-slot-'+focus).focus();
 }
 get('clearPreset').onclick=()=>{draft=normalizePreset(null);draw();};
 get('savePreset').onclick=()=>{write(normalizePreset(draft));dialog.close();};
 return {dialog,open(){draft=normalizePreset(read());draw();dialog.showModal();}};
}
