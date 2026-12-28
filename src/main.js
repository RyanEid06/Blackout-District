import {afterglowArt} from './afterglow-art.js';
import {rarity,armoryCapacity} from './loadout.js';
import {perks,weakSpots} from './surge.js';
import * as T from 'three';
import {Game,weapons,upgradeCost,upgradeRank,maxRank,abilities,powerStatus,armorReduction,criticalHealth} from './sim.js';
import {safeEyeHeight,supportAt,ladderDirection} from './world.js';
import {radar,currentPlace} from './radar.js';
import {art,cube,hands,light} from './art.js';
import {loadModels,armory,combatant,muzzle,streetCrate,weaponPreviews} from './assets.js';
import {bindingMenu,inventoryMenu,shopMenu,presetMenu} from './dialogs.js';
import {keyName,wheelBinding} from './keys.js';
import {cycleSlot} from './progression.js';
import {sprintLatch} from './stride.js';
import {contractMarks,bossStrip,damageReadouts,stormVisual} from './overlays.js';
import {nearestTarget,contractTitles} from './contracts.js';
import {awake,sound,volume} from './sfx.js';
import {lootArt} from './loot-art.js';
import './style.css';

const $=id=>document.getElementById(id), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,x)=>a+(b-a)*x;
const safeRead=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
const safeWrite=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{/* Private context. */}};
const prefs={sensitivity:1,volume:.55,quality:'balanced',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,...safeRead('blackout:prefs',{})};
let equipUntil=0,wantGrenade=false;
let best=Number(safeRead('blackout:score',0))||0;
let game=new Game(), mode='menu', fire=false, pressed=false, wantReload=false,wantUse=false,wantSwitch=0,wantJump=false,wantSlide=false,wantUpgrade,wantPower,wantBuy,terminalOpen=false,dragging=false, stableLook=false, fallback=false;
let visualClock=0, kick=0,kickSide=0,mark=0,bob=0,flash=0,hurt=0,shieldFlash=0,aimBlend=0,sprintBlend=0,announceUntil=0,feedUntil=0,uiAt=0,selected='pistol',visual,shotTone=0;
const pace=sprintLatch(),keys=new Set(), eMeshes=new Map(), bMeshes=new Map(),gMeshes=new Map(),lootMeshes=new Map(), shots=[];
const $view=$('viewport'),$screen=$('screen'),$hud=$('hud'),$title=$('title'),$cross=$('cross'),$announce=$('announce'),$hint=$('hint'),$feed=$('feed');
const slots=$('slots');
for(let i=0;i<5;i++){const s=document.createElement('span'),img=document.createElement('img'),t=document.createElement('strong');img.alt='';img.hidden=true;s.append(img,t);slots.append(s);}
for(const [k,value] of Object.entries(abilities)){
 const s=document.createElement('span'),key=document.createElement('kbd'),b=document.createElement('b');
 s.dataset.power=k;s.append(key,' '+value.short,b);s.title=value.description;$('powersHud').append(s);
}
let renderer;
try{
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});
}catch{
 $('tag').textContent='WebGL 2 is unavailable. Try an updated desktop Chrome, Edge or Firefox with hardware acceleration enabled.';
 $('play').disabled=true;
}
if(renderer){
 const button=$('play');button.disabled=true;button.firstChild.textContent='LOADING ';
 void loadModels().then(result=>{button.disabled=false;button.firstChild.textContent='DEPLOY ';$view.dataset.models=result.loaded+'/'+result.total;boot();});
}

function boot(){
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.38;
 renderer.setClearColor(0x101b2b);
 renderer.domElement.id='world';
 $view.append(renderer.domElement);
 const scene=new T.Scene();if(import.meta.env.VITE_QA_FIXTURE==='1')window.qaBlackout=()=>({game,mode,scene,preview, camera:cam, weaponRig:rig});scene.background=new T.Color(0x111e30);scene.fog=new T.FogExp2(0x172639,.015);
 const cam=new T.PerspectiveCamera(70,1,.036,145);cam.rotation.order='YXZ';scene.add(cam);
 const sky=new T.HemisphereLight(0xb3c9fc,0x716672,1.83);scene.add(sky);
 const moon=new T.DirectionalLight(0x9ec9ff,2.35);moon.position.set(-17,33,-13);scene.add(moon);
 const wash=new T.DirectionalLight(0xd69283,.56);wash.position.set(19,11,20);scene.add(wash);
 visual=art(scene,prefs.quality==='high',{gunFactory:armory,streetCrate});
 const afterglow=afterglowArt(scene);
 const rig=new T.Group();cam.add(rig);hands(rig);
 const gmodels={},barrelEnds={};for(const k of Object.keys(weapons)){const m=armory(k);barrelEnds[k]=new T.Box3().setFromObject(m).min.z;rig.add(m);m.visible=k==='pistol';gmodels[k]=m;}
 const emitter=visual.sprite(rig,0xffbf73,0,.04,-.51,.36,0);
 const flashLamp=new T.PointLight(0xffab69,0,5,2);flashLamp.position.set(0,.10,-1.1);cam.add(flashLamp);
 const fx=new T.Group();scene.add(fx);const projectileMat=light(0xff6248),rangedMat=light(0x8edaff),lancerMat=light(0xd09bff);
 const markers=contractMarks(scene), numbers=damageReadouts(scene),syncStorm=stormVisual(scene);
 const ghostGeo=new T.EdgesGeometry(new T.CapsuleGeometry(.45,1.08,4,8));
 const ghostMat=new T.LineBasicMaterial({color:0x7af3ff,transparent:true,opacity:.88,depthTest:false,depthWrite:false});
 const $terminal=$('terminal');
 const mapPanel=$('tacticalMap');
 const closeMap=()=>{mapPanel.hidden=true;};
 const keyboard=bindingMenu(safeRead('blackout:keys',{}),v=>safeWrite('blackout:keys',v));
 const preview=weaponPreviews(),inventory=inventoryMenu(()=>game,keyboard.get,preview),shop=shopMenu(()=>game,preview);
 const preset=presetMenu({read:()=>safeRead('blackout:preset',null),write:value=>safeWrite('blackout:preset',value),bindings:keyboard.get,preview});
 $('presetButton').onclick=preset.open;
 for(const b of $terminal.querySelectorAll('[data-upgrade],[data-power]'))b.onclick=()=>{if(!terminalOpen)return;if(b.dataset.upgrade)wantUpgrade=b.dataset.upgrade;if(b.dataset.power)powerInput(b.dataset.power);};
 $('closeTerminal').onclick=()=>closeGridworks();
 const tex=$('options');const settings=['sensitivity','volume','quality','reduced'];
 const resize=()=>{
  const {clientWidth:w,clientHeight:h}=$view;
  const ratio=prefs.quality==='high'?Math.min(1.65,devicePixelRatio):prefs.quality==='low'?.75:Math.min(1.15,devicePixelRatio);
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);cam.aspect=w/Math.max(1,h);cam.updateProjectionMatrix();
 };
 resize();window.addEventListener('resize',resize);
 for(const key of settings){
  const el=$(key);
  if(key==='reduced')el.checked=Boolean(prefs[key]);else el.value=prefs[key];
  el.addEventListener('input',()=>{
   prefs[key]=key==='reduced'?el.checked:key==='quality'?el.value:Number(el.value);safeWrite('blackout:prefs',prefs);volume(prefs.volume);if(key==='quality')resize();
  });
 }
 volume(prefs.volume);
 $('settings').onclick=()=>openSettings();
 $('pause').onclick=()=>pause(true);
 $('play').onclick=()=>{awake();if(mode==='menu'||mode==='dead')reset();resume();};
 $('explore').onclick=()=>{awake();reset(true);resume();};
 $('returnToTitle').onclick=()=>{
  if(mode!=='pause'||!game.exploring)return;
  tex.close();mode='menu';clearControls();showScreen();
 };
 const settingsBack=$('settingsBack');
 let lookTimeout;
 function openSettings(){
  if(tex.open)return;
  settingsBack.textContent=mode==='pause'?'RESUME':'BACK';
  $('returnToTitle').hidden=mode!=='pause'||!game.exploring;
  tex.showModal();
 }
 function finishSettings(){
  if(tex.open)tex.close();
  if(mode==='pause')resume();
 }
 tex.querySelector('form').addEventListener('submit',e=>{e.preventDefault();finishSettings();});
 tex.addEventListener('cancel',e=>{e.preventDefault();if(mode!=='pause')finishSettings();});
 function clearControls(){
  keys.clear();pace.reset();fire=false;pressed=false;dragging=false;
  wantReload=false;wantUse=false;wantSwitch=0;wantJump=false;wantSlide=false;wantGrenade=false;
  wantUpgrade=undefined;wantPower=undefined;wantBuy=undefined;
 }
 function releaseLook(){
  stableLook=false;
  if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();
 }
 function captureLook(){
  const canvas=renderer.domElement;
  if(document.pointerLockElement===canvas){fallback=false;$('fallback').hidden=true;return;}
  fallbackEnable();
  if(lookTimeout)return;
  if(!canvas.requestPointerLock){fallbackEnable();return;}
  try{
   lookTimeout=setTimeout(lookFailed,400);
   const task=canvas.requestPointerLock();
   if(task?.catch)task.catch(lookFailed);
  }catch{lookFailed();}
 }
 function lookFailed(){
  clearTimeout(lookTimeout);lookTimeout=undefined;fallbackEnable();
 }
 function resume(){
  mode='play';$screen.hidden=true;$hud.hidden=false;
  captureLook();updateHUD();
 }
 function inspectInventory(){
  if(mode!=='play'||terminalOpen)return;
  closeMap();mode='inventory';clearControls();releaseLook();inventory.open();
 }
 function openShop(){
  if(mode!=='play'||!game.canShop())return;
  closeMap();mode='shop';clearControls();releaseLook();shop.open();
 }
 function openGridworks(){
  closeMap();terminalOpen=true;clearControls();releaseLook();updateHUD();
  $('closeTerminal').focus({preventScroll:true});
 }
 function closeGridworks(){
  if(!terminalOpen)return;
  terminalOpen=false;clearControls();updateHUD();captureLook();
 }
 function closeShop(){if(mode==='shop'){shop.dialog.close();resume();}}
 $('closeShop').onclick=closeShop;
 shop.dialog.addEventListener('cancel',e=>{e.preventDefault();closeShop();});
 function leaveInventory(){if(mode!=='inventory')return;inventory.dialog.close();resume();}
 $('resumeInventory').onclick=leaveInventory;
 inventory.dialog.addEventListener('cancel',e=>{e.preventDefault();leaveInventory();});
 function powerInput(kind){if(terminalOpen)wantBuy=kind;else wantPower=kind;}
 function cycleWeapon(direction){
  const p=game.player,pending=wantSwitch&&p.slots[wantSwitch-1];
  const slot=cycleSlot(p.slots,pending||p.gun,direction);
  if(slot)wantSwitch=slot;
 }
 function fallbackEnable(){
  if(mode==='play'&&!terminalOpen&&!document.pointerLockElement){fallback=true;$('fallback').hidden=false;}
 }
 document.addEventListener('pointerlockerror',lookFailed);
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===renderer.domElement){
   clearTimeout(lookTimeout);lookTimeout=undefined;
   if(mode!=='play'||terminalOpen){releaseLook();return;}
   stableLook=true;fallback=false;$('fallback').hidden=true;
  }else{
   // Events report the current lock, not the lock at the time they were queued.
   // Ignore extra unlock notifications following a deliberate menu release.
   const lostStableLook=stableLook;stableLook=false;
   if(mode==='play'&&!terminalOpen){
    if(lostStableLook)pause(true);
    else captureLook();
   }
  }
 });
 function pause(showSettings=false){
  if(mode!=='play')return;
  closeMap();mode='pause';clearControls();terminalOpen=false;$('fallback').hidden=true;
  releaseLook();showScreen();if(showSettings)openSettings();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 window.addEventListener('blur',clearControls);
 window.addEventListener('keydown',e=>{
  if(keyboard.capture(e))return;
  const bind=keyboard.get();
  if(e.code==='Escape'&&!e.repeat){
   if(mode==='pause'){e.preventDefault();finishSettings();return;}
   if(mode==='play'){e.preventDefault();pause(true);return;}
   // Native cancel handles inventory, shop, and settings opened from the main menu.
   return;
  }
  if(mode==='shop'&&e.code===bind.use){e.preventDefault();if(!e.repeat)closeShop();return;}
  if(mode==='inventory'&&e.code===bind.inventory){e.preventDefault();if(!e.repeat)leaveInventory();return;}
  if(mode!=='play'||!Object.values(bind).includes(e.code))return;
  e.preventDefault();
  if(terminalOpen){
   if(e.repeat)return;
   if(e.code===bind.use){closeGridworks();return;}
   for(const k of Object.keys(abilities))if(e.code===bind[k])powerInput(k);
   for(const k of ['damage','handling','armor'])if(e.code===bind[k])wantUpgrade=k;
   return;
  }
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code===bind.forward)pace.down(performance.now());
  if(e.code===bind.use){
   const context=game.interaction();
   if(context==='shop')openShop();
   else if(context==='gridworks')openGridworks();
   else if(context)wantUse=true;
   else if(e.code===bind.inventory)inspectInventory();
   return;
  }
  if(e.code===bind.inventory){inspectInventory();return;}
  if(e.code===bind.map){mapPanel.hidden=!mapPanel.hidden;updateHUD();return;}
  if(e.code===bind.reload)wantReload=true;
  if(e.code===bind.nextWeapon)cycleWeapon(1);
  if(e.code===bind.previousWeapon)cycleWeapon(-1);
  for(let i=1;i<=5;i++)if(e.code===bind['slot'+i])wantSwitch=i;
  if(e.code===bind.jump)wantJump=true;
  if(e.code===bind.grenade)wantGrenade=true;
  if(e.code===bind.crouch)wantSlide=true;
  for(const k of Object.keys(abilities))if(e.code===bind[k])powerInput(k);
 });
 window.addEventListener('wheel',e=>{
  const code=wheelBinding(e.deltaY,e.deltaX);if(!code||e.ctrlKey)return;
  if(keyboard.capture(e,code,true))return;
  if(mode!=='play'||terminalOpen||!mapPanel.hidden)return;
  const bind=keyboard.get(),direction=code===bind.nextWeapon?1:code===bind.previousWeapon?-1:0;
  if(!direction)return;
  e.preventDefault();cycleWeapon(direction);
 },{passive:false});
 window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code===keyboard.get().forward)pace.up();});
 $view.addEventListener('contextmenu',e=>e.preventDefault());
 $view.addEventListener('mousedown',e=>{
  if(mode!=='play'||terminalOpen)return;
  if(e.button===0){if(fallback)captureLook();pressed=true;fire=true;}
  if(e.button===2)dragging=true;
 });
 window.addEventListener('mouseup',e=>{if(e.button===0)fire=false;if(e.button===2)dragging=false;});
 window.addEventListener('mousemove',e=>{
  if(mode!=='play'||terminalOpen||!(document.pointerLockElement===renderer.domElement||fallback&&dragging))return;
  const p=game.player;
  p.yaw-=(e.movementX||0)*.00235*prefs.sensitivity;p.pitch=clamp(p.pitch-(e.movementY||0)*.00215*prefs.sensitivity,-1.3,1.28);
 });
 function reset(explore=false){
  closeMap();game=new Game({explore,preset:safeRead('blackout:preset',null)});equipUntil=1.2;announceUntil=0;feedUntil=0;mark=0;kick=0;kickSide=0;hurt=0;shieldFlash=0;flash=0;aimBlend=0;sprintBlend=0;cam.fov=70;cam.updateProjectionMatrix();keys.clear();pace.reset();fire=false;pressed=false;wantGrenade=false;wantReload=false;wantUse=false;wantSwitch=0;wantJump=false;wantSlide=false;wantUpgrade=undefined;wantPower=undefined;wantBuy=undefined;terminalOpen=false;
  for(const [id,m] of eMeshes){scene.remove(m.g);m.rings?.material.dispose();m.shadow.material.dispose();m.boss?.dispose();m.signal?.material.dispose();m.energy?.material.dispose();}eMeshes.clear();markers.clear();numbers.clear();syncStorm(null);
  for(const o of bMeshes.values())discardProp(o);bMeshes.clear();
  for(const o of gMeshes.values())discardGrenade(o);gMeshes.clear();
  for(const o of lootMeshes.values())discardProp(o.g);lootMeshes.clear();afterglow.clear();
  for(const s of shots)discardFx(s);shots.length=0;
  if(explore)announce('EXPLORE MODE','All gear unlocked · No enemies',3.4);
  else announce('SIGNAL FOUND','Prepare for contact',3.4);
 }
 function showScreen(){
  $screen.hidden=false;$('presetButton').hidden=mode==='pause';$('explore').hidden=mode==='pause';$hud.hidden=true;$('results').hidden=mode!=='dead';$('brief').hidden=mode!=='menu';
  if(mode==='menu'){
   $title.innerHTML='BLACKOUT<span>DISTRICT</span>';$('tag').textContent='The city lost power. Something else woke up.';$('play').innerHTML='DEPLOY <span>↗</span>';
  }else if(mode==='dead'){
   $title.innerHTML='SIGNAL<span>LOST</span>';$('tag').textContent='The district held. Your signal didn’t.';$('play').innerHTML='REDEPLOY <span>↗</span>';
   $('results').textContent='WAVE '+game.wave+'  ·  '+game.kills+' ELIMINATED  ·  '+game.score.toLocaleString()+' POINTS';
  }else if(mode==='pause'){
   $title.innerHTML='ON<span>HOLD</span>';$('tag').textContent='The district can wait.';$('play').innerHTML='RESUME <span>↗</span>';
  }
  $('record').textContent='BEST  /  '+best.toLocaleString();
 }
 function announce(top,main,duration,danger=false){
  $announce.firstElementChild.textContent=top;$announce.lastElementChild.textContent=main;$announce.classList.toggle('danger',danger);announceUntil=game.clock+duration;
 }
 function feed(t){$feed.textContent=t;feedUntil=game.clock+2.15;}
 function line(from,to,color,t=.092,alpha=.93){
  const geo=new T.BufferGeometry().setFromPoints([from,to]), m=new T.LineBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false});
  const o=new T.Line(geo,m);fx.add(o);shots.push({o,time:t,age:0,alpha});
 }
 const beamUp=new T.Vector3(0,1,0);
 function beam(from,to,color,width=.019){
  const distance=from.distanceTo(to);if(distance<.02)return;
  const geo=new T.CylinderGeometry(width,width,distance,5),m=new T.MeshBasicMaterial({color,transparent:true,opacity:1,depthWrite:false,toneMapped:false});
  const o=new T.Mesh(geo,m);o.position.copy(from).add(to).multiplyScalar(.5);o.quaternion.setFromUnitVectors(beamUp,to.clone().sub(from).normalize());
  fx.add(o);shots.push({o,time:.112,age:0,alpha:1});
 }
 function vec(a){return new T.Vector3(a.x,a.y,a.z);}
 function sparks(at,color,n){
  if(prefs.reduced)return;
  for(let i=0;i<n;i++){
   const a=vec(at),b=a.clone().add(new T.Vector3((Math.random()-.5)*.65,Math.random()*.64,(Math.random()-.5)*.65));
   line(a,b,color,.05+Math.random()*.09,.85);
  }
 }
 function discardFx(s){fx.remove(s.o);s.o.geometry?.dispose();s.o.material.dispose();}
 function blast(e){
  const ring=new T.Mesh(new T.RingGeometry(.7,1,32),new T.MeshBasicMaterial({color:0xff8538,side:T.DoubleSide,transparent:true,opacity:.67,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.set(e.x,e.y+.055,e.z);fx.add(ring);shots.push({o:ring,time:.40,age:0,alpha:.67,expand:e.r});
  if(!prefs.reduced){
   const glow=visual.sprite(fx,0xff8d3e,e.x,e.y+.63,e.z,3.8,1);shots.push({o:glow,time:.21,age:0,alpha:.86});
   sparks({...e,y:e.y+.35},0xffa85d,22);
  }
 }
 function worldSound(event,source){
  if(!source){sound(event);return;}
  const p=game.player,dx=source.x-p.x,dz=source.z-p.z,d=Math.hypot(dx,dz);
  if(d>55)return;
  const pan=clamp((dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/Math.max(3,d),-.92,.92);
  sound(event,{pan,gain:Math.max(.08,1/(1+d*.068))});
 }
 function impactCue(e){
  if(!e.hits)return;
  const feedback=e.kills?'kill':e.headshots?'headshot':'hit';
  mark=e.headshots?.24:.17;$cross.className=feedback;sound(feedback);
 }
 function process(e){
  if(e.kind==='wave'){
   announce(e.heavy?(e.bosses+' COLOSSUS'+(e.bosses>1?' UNITS':'')+' INBOUND'):e.hounds?'⚠  HOUND PACK':'COMBAT PHASE','Wave '+String(e.wave).padStart(2,'0'),(e.heavy||e.hounds)?3.5:2.1,e.heavy||e.hounds);sound('wave',e.heavy);
  }else if(e.kind==='shot'){
   const origin=vec(e.origin).add(new T.Vector3(.17,-.17,-.58).applyEuler(new T.Euler(game.player.pitch,game.player.yaw,0,'YXZ')));
   for(const r of e.tr){if(weapons[e.weapon].heat)beam(origin,vec(r.end),e.color);else line(origin,vec(r.end),e.color,weapons[e.weapon].base==='rail'?.15:.092);if(r.impact){const impacts=r.stops?.length?r.stops:[r.end];for(const point of impacts)sparks(point,e.headshots?0xffe683:e.hits?0xffae62:e.color,e.tr.length>1?2:7);}}
   kick=Math.min(.21,kick+(weapons[e.weapon].base==='scatter'?.14:weapons[e.weapon].base==='rail'?.15:weapons[e.weapon].base==='pistol'?.077:e.weapon==='laser'?.018:weapons[e.weapon].base==='smg'?.041:.064));kickSide=(Math.random()-.5)*.075;flash=.070;shotTone=e.color;sound('shot',{weapon:e.weapon,heat:weapons[e.weapon].heat?game.player.kit[e.weapon].heat:0});
   impactCue(e);
  }else if(e.kind==='fleshHit'){afterglow.impact(e,prefs.reduced);}
  else if(e.kind==='damageNumber'){numbers.push(e,game.clock);}
  else if(e.kind==='bossPhase'){feed('COLOSSUS ENRAGED · '+weakSpots[e.enemy.weakSpot].label+' EXPOSED');worldSound('bossCharge',e.enemy);}
  else if(e.kind==='bossSlam')worldSound('bossStep',e.enemy);
  else if(e.kind==='perk'){feed(perks[e.perk].label.toUpperCase()+' · '+perks[e.perk].duration+'s');sound('pickup');}
  else if(e.kind==='kill'){
   sparks({x:e.enemy.x,y:e.enemy.y+e.enemy.h*.55,z:e.enemy.z},0xff6848,e.enemy.kind==='heavy'?24:12);
  }else if(e.kind==='hurt'){hurt=.65;sound('hurt');}
  else if(e.kind==='death'||e.kind==='dead'){
   mode='dead';clearControls();terminalOpen=false;releaseLook();
   if(game.score>best){best=game.score;safeWrite('blackout:score',best);}showScreen();
  }else if(e.kind==='lastEnemies'){
   announce('WAVE '+String(game.wave).padStart(2,'0'),e.count+(e.count===1?' enemy left':' enemies left'),2,e.threshold===5);
  }else if(e.kind==='clear'){announce('SECTOR SECURE','+'+e.payout+' credits',2.6);sound('waveClear');}
  else if(e.kind==='cache'||e.kind==='purchase'){feed(weapons[e.weapon].name+(e.shelved?' · IN BACKPACK':' · ACQUIRED'));sound('cache');}
  else if(e.kind==='equip'){equipUntil=game.clock+1.3;}
  else if(e.kind==='playerThrow'){sound('throw');}
  else if(e.kind==='shieldDamage'){shieldFlash=.65;if(e.broken)feed('SHIELD DEPLETED');if(e.source?.storm)sound(e.broken?'shieldBroken':'shieldTap');else worldSound(e.broken?'shieldBroken':'shieldTap',e.source);}
  else if(e.kind==='powerBought'){feed(abilities[e.ability].name.toUpperCase()+' · '+e.count+'/'+abilities[e.ability].cap+' CARRIED');sound('cache');}
  else if(e.kind==='powerUsed'){feed(abilities[e.ability].name.toUpperCase());sound('cache');}
  else if(e.kind==='pickup'){feed(e.type==='heal'?'+ HEALTH RECOVERED':'+ '+(weapons[e.ammo]?.ammo??'AMMO'));sound('pickup');}
  else if(e.kind==='streakReward'){feed(e.streak+' KILL STREAK · '+(e.ability?abilities[e.ability].name.toUpperCase()+' READY':'+180 CREDITS'));sound('contractSuccess');}
  else if(e.kind==='contractSuccess'){feed('CONTRACT COMPLETE · +'+e.contract.bonus+' CREDITS');sound('contractSuccess');}
  else if(e.kind==='contractFail'){feed('CONTRACT EXPIRED');sound('contractFail');}
  else if(e.kind==='contractStart'||e.kind==='contractHold'||e.kind==='contractCollect')sound(e.kind);
  else if(e.kind==='step'){sound('step',e);if(e.sprint&&e.surface!=='metal')afterglow.dust(game.player,'dust',2,prefs.reduced);}
  else if(e.kind==='criticalHealth')sound('criticalHealth');
  else if(e.kind==='heartbeat')sound('heartbeat');
  else if(['bossStep','bossCharge','bolt','rangedShot','rangedAim','enemyLaser','grenadeWind','lunge','throw'].includes(e.kind))worldSound(e.kind,e.enemy);
  else if(e.kind==='upgrade'){feed((e.upgrade==='armor'?'ARMOR':weapons[e.weapon].name)+' · UPGRADE '+e.rank);sound('cache');}
  else if(e.kind==='upgradeDenied'){feed(e.reason);sound('dry');}
  else if(e.kind==='blast'){blast(e);afterglow.dust(e,'dust',13,prefs.reduced);afterglow.dust(e,'spark',9,prefs.reduced);sound('blast');impactCue(e);}
  else if(e.kind==='overheat'){feed('BEAM OVERHEATED · COOLING');sound('vent');}
  else if(e.kind==='shieldBreak'){feed('SHIELD BROKEN');sparks(e.point,0x93eeff,16);sound('shieldBreak');}
  else if(e.kind==='shieldHit'){sparks(e.point,0xa2f1ff,7);}
  else if(e.kind==='boltImpact')sparks(e,0xff5636,9);
  else if(['reload','loaded','dry','slide','land','vent'].includes(e.kind))sound(e.kind);
 }
 function updateHUD(){
  const p=game.player,w=weapons[p.gun],a=p.kit[p.gun],n=game.wave;
  $('hp').textContent=Math.ceil(p.hp);$('healthFill').style.width=p.hp+'%';$('healthFill').style.background=p.hp<=criticalHealth?'#ff6957':'';$('staminaFill').style.width=p.stamina+'%';
  $('shieldValue').textContent=Math.ceil(p.shield);$('shieldFill').style.width=100*p.shield/p.shieldMax+'%';
  $('score').textContent=String(game.score).padStart(6,'0');$('score').hidden=game.exploring;
  $('credits').parentElement.hidden=game.exploring;$('credits').textContent=game.credits;
  $('exploreMode').hidden=!game.exploring;
  $('armor').textContent='ARMOR '+p.armor+'/'+maxRank;
  $('armor').title=Math.round(armorReduction(p.armor)*100)+'% damage reduction';
  $('strength').textContent='STRENGTH '+a.damage+'/'+maxRank;
  $('handlingRank').textContent=(w.heat?'HEAT KIT ':'RELOAD ')+a.handling+'/'+maxRank;
  const boost=p.perk,boostOn=boost&&boost.until>game.clock;
  $('perkStatus').hidden=!boostOn;
  if(boostOn)$('perkStatus').textContent=perks[boost.kind].glyph+' '+perks[boost.kind].label.toUpperCase()+' '+Math.ceil(boost.until-game.clock)+'s';
  $('streak').textContent=game.streak>0?'STREAK '+game.streak:'';
  $('waveNumber').textContent=String(Math.max(1,n)).padStart(2,'0');
  const danger=game.phase==='fight'&&n%5===0,hounds=game.phase==='fight'&&n%4===0;
  $('waveNumber').hidden=game.exploring;
  $('waveLabel').textContent=game.exploring?'EXPLORE':danger?'HEAVY WAVE':hounds?'HOUND WAVE':'WAVE';$('waveNumber').parentNode.classList.toggle('raid',danger||hounds);
  const count=game.hostileCount,hostile=$('hostileCount');
  hostile.hidden=count===null;
  hostile.textContent=count===null?'':count+(count===1?' HOSTILE':' HOSTILES');
  hostile.classList.toggle('lastFive',count!==null&&count<=5);
  $('weaponName').textContent=w.name;$('weaponName').hidden=game.clock>=equipUntil;$('weaponName').style.color=rarity(a.damage).color;
  $('mag').textContent=w.heat?Math.round(a.heat*100):String(a.mag).padStart(2,'0');$('stock').textContent=w.heat?'HEAT':a.stock;
  $('stock').parentElement.firstChild.textContent=w.heat?'% ':'/ ';
  $('heatBar').hidden=!w.heat;
  const circle=$('readiness');circle.hidden=!(p.reload||(w.heat&&a.vent));
  const reloadProgress=w.heat?(a.vent?1-a.vent/a.ventTotal:0):p.reload?1-p.reload/p.reloadTotal:0;
  circle.style.setProperty('--progress',Math.max(0,reloadProgress)*100+'%');circle.setAttribute('aria-valuenow',Math.round(reloadProgress*100));
  $('reloadFill').style.width=(w.heat?a.heat*100:0)+'%';
  $('reloadFill').style.background=w.heat&&a.heat>.73?'#ffa573':'';
  const binds=keyboard.get(),useKey=keyName(binds.use),reloadKey=keyName(binds.reload);
  $('mapKey').textContent=$('closeMapKey').textContent=keyName(binds.map);
  const ammoNote=$('ammoNote');
  ammoNote.hidden=!p.throwables&&(w.heat||a.mag||a.stock);
  ammoNote.textContent=p.throwables?keyName(binds.grenade)+' / FRAG ×'+p.throwables:'FIND AMMO';
  $('breakTimer').hidden=game.phase!=='break';
  $('breakSeconds').textContent=(n===0?'DEPLOYING':'INTERMISSION')+' / '+Math.ceil(game.wait)+'s';
  const nextChallenge=$('nextChallenge');
  nextChallenge.hidden=game.phase!=='break'||n===0;
  nextChallenge.textContent=game.upcomingContract?'NEXT: '+contractTitles[game.upcomingContract.kind]:'NEXT: NO FIELD CHALLENGE';
  $('skipHint').textContent='HOLD '+keyName(binds.jump)+' TO START WAVE '+(n+1);
  $('skipMeter').style.width=Math.min(100,game.skipHeld/.95*100)+'%';
  for(const [i,s] of Array.from(slots.children).entries()){
   const k=p.slots[i],img=s.firstElementChild;s.lastElementChild.textContent=keyName(binds['slot'+(i+1)]);
   if(k&&img.dataset.weapon!==k){const uri=preview(k);if(uri)img.src=uri;else img.removeAttribute('src');img.dataset.weapon=k;}
   img.hidden=!k||!img.getAttribute('src');
   s.style.setProperty('--rank',k?rarity(p.kit[k].damage).color:'');
   s.classList.toggle('owned',!!k);s.classList.toggle('current',p.gun===k);s.title=k?weapons[k].name:'Empty';
  }
  for(const s of $('powersHud').children){
   const k=s.dataset.power,sta=powerStatus(game,k),count=p.powers[k].until-game.clock;
   s.className=sta;s.firstElementChild.textContent=keyName(binds[k]);
   s.lastElementChild.textContent=k==='heal'?p.powers.heal.count+'/'+abilities.heal.cap+' CARRIED':sta==='active'?Math.max(1,Math.ceil(count))+'s LEFT':sta==='ready'?'READY':sta==='held'?'NEXT WAVE':sta==='used'?'SPENT':'AT GRIDWORKS';
  }
  if(terminalOpen&&!game.canUpgrade()){terminalOpen=false;clearControls();fallbackEnable();}
  $terminal.hidden=!terminalOpen;
  if(terminalOpen){
   $('terminalWeapon').textContent=w.name+' / '+game.credits+' CREDITS';
   for(const b of $terminal.querySelectorAll('[data-upgrade],[data-power]')){
    const k=b.dataset.upgrade||b.dataset.power;
    b.querySelector('kbd').textContent=keyName(binds[k]);
    if(b.dataset.upgrade){
     const r=upgradeRank(p,k),cost=game.price(upgradeCost(p,k));
     if(k==='handling')b.querySelector('span').textContent=w.heat?'Heat capacity':'Reload speed';
     b.querySelector('b').textContent=r+'/'+maxRank;b.querySelector('strong').textContent=r===maxRank?'MAX':cost;
     b.classList.toggle('low',cost>game.credits||r===maxRank);
    }else{
     const {count}=p.powers[k],{cap}=abilities[k],cost=game.fieldCost(k),full=count>=cap;
     b.querySelector('b').textContent=count+'/'+cap;
     b.querySelector('strong').textContent=full?'FULL':cost;
     b.classList.toggle('low',full||cost>game.credits);
    }
   }
   $('closeTerminal').textContent='BACK TO COMBAT  /  '+useKey;
  }
  const station=game.nearby(),groundDrop=game.nearbyDrop(),context=!terminalOpen&&game.interaction();
  const drop=context==='weapon'&&groundDrop;
  const ladder=context==='ladder'&&ladderDirection(p,game.objects);
  const leftBehind=!context&&!terminalOpen&&game.loot.find(item=>game.lootInReach(item)&&(item.type==='heal'&&p.hp>=100||item.type==='ammo'&&!game.ammoReceiver(item)));
  $hint.innerHTML=terminalOpen?'':ladder?'<b>'+useKey+'</b> / '+(ladder>0?'CLIMB CARAVAN LADDER':'DESCEND LADDER')
   :drop?'<b>'+useKey+'</b> / TAKE <span style="color:'+rarity(drop.rank).color+'">'+rarity(drop.rank).name.toUpperCase()+' '+weapons[drop.weapon].name+'</span>'
   :context==='shop'?'<b>'+useKey+'</b> / SWITCHYARD ARMORY':context==='gridworks'?'<b>'+useKey+'</b> / GRIDWORKS UPGRADES'
   :context==='weapon'&&station?'<b>'+useKey+'</b> / TAKE '+weapons[station.weapon].name
   :groundDrop||station?'WEAPON INVENTORY FULL'
   :leftBehind?(leftBehind.type==='heal'?'HEALTH FULL':Object.keys(p.kit).some(k=>weapons[k].ammo===weapons[leftBehind.ammo]?.ammo)?'MATCHING AMMO FULL':'NO MATCHING WEAPON'):'';
  const c=game.contract,panel=$('contract'),target=nearestTarget(c,p);
  panel.hidden=c?.phase!=='active';
  if(!panel.hidden){
   $('contractTitle').textContent=contractTitles[c.kind];
   $('contractPlace').textContent=(target?.label??'')+(target?' · '+Math.round(Math.hypot(target.x-p.x,target.z-p.z))+' m':'');
   $('contractTime').textContent=Math.ceil(c.time)+'s';
   $('contractState').textContent=c.kind==='storm'?(c.outside?'OUTSIDE SAFE ZONE':'SAFE · RING '+Math.ceil(c.radius)+' m'):c.kind==='hold'?c.held.toFixed(1)+' / '+c.need+'s HELD':c.targets.filter(t=>t.collected).length+' / '+c.targets.length+' CELLS';
   $('contractFill').style.width=100*(c.kind==='storm'?1-c.time/c.duration:c.kind==='hold'?c.held/c.need:c.targets.filter(t=>t.collected).length/c.targets.length)+'%';
  }
  $('hazard').hidden=!game.grenades.some(g=>!g.friendly&&Math.hypot(p.x-g.tx,p.z-g.tz)<g.r+1.2);
  $announce.hidden=game.clock>announceUntil||!announceUntil;$feed.hidden=game.clock>feedUntil;
  $('radarPlace').textContent=currentPlace(p).label.toUpperCase();
  radar($('radar'),game);
  if(!mapPanel.hidden)radar($('districtRadar'),game,true);
 }
 function discardProp(g){scene.remove(g);for(const v of g.children)if(v.isSprite)v.material.dispose();}
 function rangedPose(e){return e.kind==='grenadier'?1.82:e.kind==='ranged'?.75:1.05;}
 function discardGrenade(entry){discardProp(entry.obj);scene.remove(entry.ring);entry.ring.geometry.dispose();entry.ring.material.dispose();}
 function syncModels(dt){
  const now=game.clock;const alive=new Set(game.enemies.map(x=>x.id));
  for(const [id,o] of eMeshes)if(!alive.has(id)){scene.remove(o.g);o.rings?.material.dispose();o.shadow?.material?.dispose();o.boss?.dispose();o.signal?.material.dispose();o.energy?.material.dispose();eMeshes.delete(id);}
  for(const e of game.enemies){
   let m=eMeshes.get(e.id);
   if(!m){
    m=combatant(e.kind);scene.add(m.g);eMeshes.set(e.id,m);
    m.ghost=new T.LineSegments(ghostGeo,ghostMat);m.ghost.renderOrder=6;m.ghost.visible=false;m.g.add(m.ghost);if(e.kind==='heavy'){
     m.boss=bossStrip(m.g);m.weak=new T.Group();m.g.add(m.weak);
     for(const face of [-1,1])for(const axis of ['x','z']){
      const marker=cube(m.weak,light(0xffc064),axis==='x'?face*(e.r+.025):0,0,axis==='z'?face*(e.r+.025):0,axis==='x'?.045:.21,.15,axis==='z'?.045:.21);
      marker.rotation.y=axis==='z'?.13:0;
     }
    }
    if(e.energyMax){m.energy=visual.sprite(m.g,0x68c6ff,0,e.h*.62,0,e.r*3.7,.28);}

    if(e.kind==='lancer'){m.signal=visual.sprite(m.g,0xb38aff,0,1.7,.20,1.0,.47);}
   }
   const dog=e.kind==='hound',wobble=prefs.reduced?0:Math.sin(now*(dog?14:e.kind==='heavy'?5:8)+e.id)*.56;
   const q=m.g,jump=e.lunge?Math.sin(e.lunge/.30*Math.PI)*.43:0;
   q.position.set(e.x,e.y+Math.abs(wobble)*.048+(m.authored?jump:0),e.z);q.rotation.y=e.yaw;
   m.legs.forEach((body,i)=>{body.rotation.x=(i%2?-1:1)*wobble*(dog?1.24:1);if(!m.authored)body.position.y=dog?.60+jump:.92;});
   m.arms.forEach((body,i)=>body.rotation.x=(i%2?1:-1)*wobble*.75-(e.wind?(e.striking?2.15:rangedPose(e)):0));
   if(m.head)m.head.rotation.z=wobble*.14;
   if(!m.authored&&m.torso)m.torso.scale.z=dog?.96:e.flash?.44:.40;
   if(m.rings)m.rings.material.opacity=e.wind?.84:.36;
   if(m.shield){m.shield.visible=e.shield>0;m.shield.rotation.x=e.attack<.14?.09:0;}
   if(m.tail){m.tail.rotation.y=wobble*.32;if(!m.authored){m.head.position.y=.79+jump*.54;m.torso.position.y=.64+jump*.63;}}
   m.ghost.visible=game.power('scan')&&Math.hypot(e.x-game.player.x,e.z-game.player.z)<48;
   if(m.boss)m.boss.update(e,Math.hypot(e.x-game.player.x,e.z-game.player.z)<49);
   if(m.weak){m.weak.visible=!!e.weakSpot;if(e.weakSpot)m.weak.position.y=e.h*weakSpots[e.weakSpot].height;}
   if(m.energy){m.energy.visible=e.energy>0;m.energy.material.opacity=.24+e.energy/e.energyMax*.20;}
   if(m.signal){m.signal.material.opacity=e.wind?.95:.37;m.signal.scale.setScalar(e.wind?1.25:.63);}
   m.ghost.position.set(0,e.h*.50,0);m.ghost.scale.set(e.r*2.35,e.h*.49,e.r*(dog?3.65:2.24));
  }
  for(const [id,g] of gMeshes)if(!game.grenades.some(x=>x.id===id)){discardGrenade(g);gMeshes.delete(id);}
  for(const gr of game.grenades){
   let g=gMeshes.get(gr.id);
   if(!g){
    const obj=new T.Group();cube(obj,light(0xff7a53),0,0,0,.22,.22,.27);visual.sprite(obj,0xff8050,0,0,0,1.05,.77);scene.add(obj);
    const ring=new T.Mesh(new T.RingGeometry(gr.r-.08,gr.r,48),new T.MeshBasicMaterial({color:0xffa761,transparent:true,opacity:.84,side:T.DoubleSide,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;scene.add(ring);g={obj,ring};gMeshes.set(gr.id,g);
   }
   g.obj.position.set(gr.x,gr.y,gr.z);if(!gr.settled)g.obj.rotation.set(now*8,now*7,0);
   g.ring.visible=!gr.friendly;g.ring.position.set(gr.tx,supportAt(gr.tx,gr.tz,gr.y,game.objects,.05)+.047,gr.tz);g.ring.material.opacity=prefs.reduced?.72:.59+Math.sin(now*(gr.life<.45?24:11))*.29;
  }
  for(const [id,g] of bMeshes)if(!game.bolts.some(b=>b.id===id)){discardProp(g);bMeshes.delete(id);}
  for(const b of game.bolts){
   let g=bMeshes.get(b.id);if(!g){g=new T.Group();cube(g,b.kind==='lancer'?lancerMat:b.kind==='ranged'?rangedMat:projectileMat,0,0,0,b.kind==='lancer'?.08:.13,.12,b.kind==='lancer'?1.7:b.kind==='ranged'?1:.7);visual.sprite(g,b.kind==='lancer'?0xc497ff:b.kind==='ranged'?0x80cfff:0xff532e,0,0,0,.91,.75);scene.add(g);bMeshes.set(b.id,g);}
   g.position.set(b.x,b.y,b.z);g.rotation.y=Math.atan2(b.vx,b.vz);g.rotation.x=-Math.atan2(b.vy,Math.hypot(b.vx,b.vz));
  }
  for(const [id,model] of lootMeshes)if(!game.loot.some(l=>l.id===id)){discardProp(model.g);lootMeshes.delete(id);}
  for(const item of game.loot){
   let model=lootMeshes.get(item.id);
   if(!model){
    model=lootArt(item,weapons[item.ammo]?.ammo,perks[item.perk],visual.sprite);
    scene.add(model.g);lootMeshes.set(item.id,model);
   }
   model.g.position.set(item.x,item.y,item.z);
   model.body.position.y=.30+(prefs.reduced?0:Math.sin(now*3+item.id)*.065);
   model.body.rotation.y=prefs.reduced?.4:now*.95;
  }
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.age+=dt;if(s.age>=s.time){discardFx(s);shots.splice(i,1);}else{const t=s.age/s.time;s.o.material.opacity=s.alpha*(1-t);if(s.expand)s.o.scale.setScalar(.2+s.expand*t);}}
 }
 function pose(dt){
  const p=game.player;
  if(mode==='menu'){
   if(cam.fov!==70){cam.fov=70;cam.updateProjectionMatrix();}
   cam.position.set(3.7+Math.sin(visualClock*.16)*.92,2.35,13.7+Math.cos(visualClock*.16)*.45);
   cam.rotation.set(-.055+Math.sin(visualClock*.14)*.008,-.115+Math.sin(visualClock*.17)*.055,0);rig.visible=false;return;
  }
  const w=weapons[p.gun],kit=p.kit[p.gun],optic=game.weaponPerk()==='scope'?4:w.scope;
  aimBlend=lerp(aimBlend,p.aiming?1:0,1-Math.exp(-dt*14));
  const scoped=mode==='play'&&p.aiming&&optic>0&&aimBlend>.81;
  $('scope').hidden=!scoped;rig.visible=!scoped;
  if(selected!==p.gun){gmodels[selected].visible=false;gmodels[p.gun].visible=true;selected=p.gun;kick=.075;}
  const move=Math.hypot(p.vx,p.vz);
  if(mode==='play')bob+=dt*(move>5.2?13:9.5);
  const reduced=prefs.reduced;
  sprintBlend=reduced?0:lerp(sprintBlend,p.stance==='sprint'?1:0,1-Math.exp(-dt*9));
  const fov=70-aimBlend*(optic?70-2*Math.atan(Math.tan(35*Math.PI/180)/optic)*180/Math.PI:12)+4*sprintBlend*(1-aimBlend);if(Math.abs(cam.fov-fov)>.015){cam.fov=fov;cam.updateProjectionMatrix();}
  const sway=reduced?0:Math.min(1,move/5)*(1-aimBlend*.84);
  const plane=cam.near*Math.hypot(1,Math.tan(cam.fov*Math.PI/360)*Math.hypot(1,cam.aspect));
  cam.position.set(p.x,safeEyeHeight(p,Math.sin(bob*2)*.014*sway,game.objects,plane+.028),p.z);cam.rotation.set(p.pitch,p.yaw,reduced?0:Math.sin(bob)*.004*sway+(p.slide?.066:0));
  kick=lerp(kick,0,Math.min(1,dt*12));kickSide=lerp(kickSide,0,Math.min(1,dt*13));
  const phase=p.reload?1-p.reload/p.reloadTotal:0,reload=p.reload?Math.sin(phase*Math.PI):0;
  rig.scale.setScalar(lerp(1,.64,aimBlend));
  rig.position.set(lerp(.29,.025,aimBlend)+Math.sin(bob)*.034*sway,lerp(-.32,-.19,aimBlend)+Math.cos(bob*2)*.029*sway-reload*.26,-lerp(.57,.63,aimBlend)+kick+reload*.10);
  const shake=w.heat&&kit.vent&&!reduced?Math.sin(visualClock*72)*.032*Math.min(1,kit.vent/.33):0;
  rig.rotation.set(.026+kick*.72-reload*.43+shake,-.035+kickSide+shake*.65,-.09*(1-aimBlend)+reload*.38);
  emitter.position.z=barrelEnds[p.gun]??muzzle[p.gun]??muzzle[w.base]??-.9;
  flash=Math.max(0,flash-dt);emitter.material.opacity=reduced?0:Math.min(.87,flash*13);flashLamp.color.setHex(shotTone||0xffa969);flashLamp.intensity=reduced?0:flash*110;
  hurt=Math.max(0,hurt-dt*1.48);
  const low=p.hp<=criticalHealth,depth=low?clamp((criticalHealth-p.hp)/criticalHealth,0,1):0;
  const pulse=reduced?0:Math.sin(game.clock*(p.hp<=15?6:4))*.095;
  const vignette=low?.57+depth*.22+pulse:0;
  $('damage').style.opacity=String(mode==='play'?Math.min(.94,Math.max(hurt*(reduced?.55:1),vignette)):0);
  $('hp').classList.toggle('critical',low);

  shieldFlash=Math.max(0,shieldFlash-dt*2.4);$('shieldDamage').style.opacity=mode==='play'?String(shieldFlash):'0';
  mark=Math.max(0,mark-dt);if(!mark)$cross.className='';
  $cross.style.setProperty('--gap',7+Math.min(7,kick*75)+sway*2+'px');
 }
 let last=performance.now();showScreen();
 renderer.setAnimationLoop(now=>{
  const simDelta=clamp((now-last)/1000,.001,.125),dt=Math.min(simDelta,.05);last=now;visualClock+=dt;
  if(mode==='play'){
   const bind=keyboard.get(),f=Number(keys.has(bind.forward))-Number(keys.has(bind.back));
   const s=Number(keys.has(bind.right))-Number(keys.has(bind.left));
   const crouch=keys.has(bind.crouch);
   const continuous={forward:f,side:s,sprint:keys.has(bind.sprint)||pace.active(),crouch,fire,skip:keys.has(bind.jump),aim:dragging&&document.pointerLockElement===renderer.domElement};
   let remaining=simDelta,edges={slide:wantSlide,jump:wantJump,pressed,throwGrenade:wantGrenade,reload:wantReload,use:wantUse,switch:wantSwitch,upgrade:wantUpgrade,power:wantPower,buyPower:wantBuy};
   while(remaining>.00005){
    const slice=Math.min(remaining,1/55);
    game.tick(slice,{...continuous,...edges});edges={};remaining-=slice;
   }
   pressed=false;wantGrenade=false;wantReload=false;wantUse=false;wantSwitch=0;wantJump=false;wantSlide=false;wantUpgrade=undefined;wantPower=undefined;wantBuy=undefined;
   for(const e of game.drain())process(e);
   if(now>=uiAt){updateHUD();uiAt=now+48;}
   syncModels(dt);afterglow.sync(game,dt,prefs.reduced);markers.sync(game,prefs.reduced);syncStorm(game.contract);
  }
  pose(dt);if(mode==='play')numbers.sync(game,prefs.reduced,cam);afterglow.weather(mode==='menu'?visualClock:game.clock,mode==='menu'?cam.position:game.player,prefs.reduced);visual.weather(mode==='pause'||mode==='inventory'||mode==='shop'?0:dt,mode==='menu'?visualClock:game.clock,prefs.reduced,game.stations,game.wave);renderer.render(scene,cam);
 });
}
