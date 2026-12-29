import {afterglowArt} from './afterglow-art.js';
import {rarity,armoryCapacity} from './loadout.js';
import {perks,weakSpots} from './surge.js';
import * as T from 'three';
import {Game,weapons,upgradeCost,upgradeRank,maxRank,abilities,powerStatus,armorReduction} from './sim.js';
import {supportAt,ladderDirection,solidRay,sight,buildings,interiors,safeEyeHeight} from './world.js';
import {radar,currentPlace} from './radar.js';
import {districtKit,loadDistrictKit} from './district-kit.js';
import {loadWrecks} from './disaster-wrecks.js';
import {disasterSky} from './disaster-sky.js';
import {art,cube,hands,light} from './art.js';
import {loadModels,armory,combatant,muzzle,streetCrate,weaponPreviews} from './assets.js';
import {bindingMenu,inventoryMenu,shopMenu,presetMenu} from './dialogs.js';
import {keyName,wheelBinding} from './keys.js';
import {cycleSlot} from './progression.js';
import {sprintLatch} from './stride.js';
import {contractMarks,bossStrip,damageReadouts,stormVisual} from './overlays.js';
import {nearestTarget} from './contracts.js';
import {cleanPadMap,bindPad,padButtons,edgeSet,padName,radialStick,adjustMenuInput} from './gamepad.js';
import {mapFloor,cycleFloor,floorName} from './hud-options.js';
import {attachments,finishes,finishUnlocks,intermissionSave,restoreIntermission,afterAction,runKey} from './progress-state.js';
import {runs,extractionGate,seedNumber} from './run-modes.js';
import {enemyPose,sectorLabel} from './encounters.js';
import {voltGuidance,colossusEntryCue,colossusSound} from './opening-cues.js';
import {renderProfile,pixelRatioFor} from './render-budget.js';
import {viewMotion,viewProfile,aimSmoothing,wallPose} from './first-person.js';
import {makeViewFramer} from './viewmodel-frame.js';
import {mouseLookDelta} from './mouse-look.js';
import {gloveRig,loadGloves} from './viewmodel-gloves.js';
import {kiteHands} from './kite-hands.js';
import {awake,sound,volume,mixAtmosphere,updateAtmosphere,warmRadio,radioVolume,playRadioVoice,stopRadioVoice,radioVoiceState} from './sfx.js';
import {radioClips,radioSeconds} from './radio-voice.js';
import {audioScene,spatialCue,radioLines} from './soundscape.js';
import './style.css';

const $=id=>document.getElementById(id), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,x)=>a+(b-a)*x;
const safeRead=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
const safeWrite=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{/* Private context. */}};
const prefs={sensitivity:1,aimSensitivity:1,fieldOfView:70,headBob:1,aimMode:'hold',hudScale:1,crossSize:1,crossColor:'ice',crossDot:false,highContrast:false,showStats:false,subtitleScale:1,noDamagePulse:false,noLandingDip:false,noBlur:false,showTips:true,padDead:.18,padSpeed:1,padCurve:1.45,volume:.55,ambienceVolume:.4,scoreVolume:0,radioVolume:.4,radioCaptions:true,quality:'balanced',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,...safeRead('blackout:prefs',{})};
let equipUntil=0,wantGrenade=false;
let best=Number(safeRead('blackout:score',0))||0;
const profileBook=safeRead('blackout:progress',{})??{};
const mastery=profileBook.mastery&&typeof profileBook.mastery==='object'?profileBook.mastery:{};
const finishBook=profileBook.finishes&&typeof profileBook.finishes==='object'?profileBook.finishes:{};
const records=profileBook.records&&typeof profileBook.records==='object'?profileBook.records:{};
function saveBook(){safeWrite('blackout:progress',{mastery,finishes:finishBook,records});}
let game=new Game(), mode='menu', fire=false, pressed=false, wantReload=false,wantUse=false,wantSwitch=0,wantJump=false,wantSlide=false,wantUpgrade,wantPower,wantBuy,terminalOpen=false,dragging=false, acquired=false, fallback=false;
let aimToggle=false,landing=0;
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
 void Promise.all([loadModels(),loadGloves(),loadDistrictKit(),loadWrecks()]).then(([result,rigs,kit,wrecks])=>{button.disabled=false;button.firstChild.textContent='DEPLOY ';$view.dataset.models=result.loaded+'/'+result.total;$view.dataset.gloves=rigs?'blender':'fallback';$view.dataset.districtKit=kit?'blender':'fallback';$view.dataset.wrecks=wrecks?'blender':'fallback';boot();});
}

function boot(){
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.38;
 renderer.setClearColor(0x101b2b);
 renderer.domElement.id='world';
 $view.append(renderer.domElement);
 const cueAudit=import.meta.env.VITE_QA_FIXTURE==='1'?[]:null;
 const scene=new T.Scene();if(import.meta.env.VITE_QA_FIXTURE==='1')window.qaBlackout=()=>({game,mode,scene,preview,camera:cam,budget,cueAudit,radioVoice:radioVoiceState,...renderer.info.render});scene.background=new T.Color(0x111e30);scene.fog=new T.FogExp2(0x2d2a32,.017);disasterSky(scene);
 const cam=new T.PerspectiveCamera(70,1,.036,145);cam.rotation.order='YXZ';scene.add(cam);
 const sky=new T.HemisphereLight(0xb3c9fc,0x716672,1.83);scene.add(sky);
 const moon=new T.DirectionalLight(0x9ec9ff,2.35);moon.position.set(-17,33,-13);scene.add(moon);
 const wash=new T.DirectionalLight(0xd69283,.56);wash.position.set(19,11,20);scene.add(wash);
 let budget=renderProfile(prefs.quality);
 visual=art(scene,budget,{gunFactory:armory,streetCrate});
 const afterglow=afterglowArt(scene,budget);districtKit(scene);
 const rig=new T.Group();rig.name='FirstPersonRig';cam.add(rig);
 const standardHands=new T.Group();rig.add(standardHands);hands(standardHands);
 const gloveRigs={pistol:gloveRig(rig,'Kite',kiteHands),smg:gloveRig(rig,'Volt')};
 const tip=new T.Vector3(),nearRay={x:0,y:0,z:0},nearOrigin={x:0,y:0,z:0};
 let drawAt=0,shotAt=-Infinity,drawPending=false,stowFrom=null,near=0,nearTarget=0,nearNext=0,sprintLower=0,lastShot=-Infinity;
 const sampleView=(weapon,aim,bobTime=0,bobAmount=0,stow=0)=>viewMotion(weapon,{
  clock:game.clock,drawAt:drawAt+(stowFrom ? .055 : 0),shotAt,aim,bob:bobTime,sway:bobAmount,reduced:prefs.reduced||prefs.lowWeaponMotion,
  reload:!stow&&game.player.reload?1-game.player.reload/game.player.reloadTotal:null,lower:Math.max(near,sprintLower),stow,
 });
 const applyView=(weapon,pose)=>{
  rig.position.set(...pose.position);rig.rotation.set(...pose.rotation);rig.scale.setScalar(pose.scale);
  gloveRigs[weapon]?.apply(pose);
 };
 const gmodels={},barrelEnds={},viewBounds={},frameView=makeViewFramer(),handBounds=new T.Box3().setFromObject(standardHands);
 for(const k of Object.keys(weapons)){
  const m=armory(k),bounds=new T.Box3().setFromObject(m);barrelEnds[k]=bounds.min.z;viewBounds[k]=bounds.union(handBounds);
  rig.add(m);m.visible=k==='pistol';gmodels[k]=m;
 }
 const emitter=visual.sprite(rig,0xffbf73,0,.04,-.51,.36,0);
 const flashLamp=new T.PointLight(0xffab69,0,5,2);flashLamp.position.set(0,.10,-1.1);cam.add(flashLamp);
 const fx=new T.Group();scene.add(fx);const projectileMat=light(0xff6248),rangedMat=light(0x8edaff),lancerMat=light(0xd09bff);
 const markers=contractMarks(scene), numbers=damageReadouts(scene),syncStorm=stormVisual(scene);
 const objectiveBeacon=visual.sprite(scene,0x92fff0,0,0,0,2.05,.67);objectiveBeacon.name='Operation beacon';objectiveBeacon.visible=false;
 const circuitGlow=new T.Group();circuitGlow.name='Restored district circuit';scene.add(circuitGlow);
 for(const [x,y,z] of [[1.4,2.8,-2.75],[7.4,2.8,1.9],[12,2.4,7],[28.8,3.18,4],[34,3.64,4]]){
  cube(circuitGlow,light(0xa4ffe9),x,y,z,1.13,.061,.15);
  visual.sprite(circuitGlow,0x81ffd8,x,y-.16,z,1.65,.62);
 }
 circuitGlow.visible=false;
 const routeGate=cube(scene,new T.MeshStandardMaterial({color:0x606540,roughness:.64,metalness:.22}),extractionGate.x,extractionGate.h/2,extractionGate.z,extractionGate.w,extractionGate.h,extractionGate.d);
 routeGate.name='Power-controlled shortcut';routeGate.visible=false;
 const ghostGeo=new T.EdgesGeometry(new T.CapsuleGeometry(.45,1.08,4,8));
 const ghostMat=new T.LineBasicMaterial({color:0x7af3ff,transparent:true,opacity:.88,depthTest:false,depthWrite:false});
 const ammoTint={pistol:0xa4e8f9,ar:0xf1d987,scatter:0xffa373,smg:0x9bcaec,rail:0xd0a2ed};
 const ammoMat=Object.fromEntries(Object.entries(ammoTint).map(([k,v])=>[k,light(v)]));const healMat=light(0x9bffd5),pickupBase=light(0x344752),perkMat=Object.fromEntries(Object.entries(perks).map(([k,p])=>[k,light(p.color)]));
 const $terminal=$('terminal'),terminalRadar=$hud.querySelector('.radar'),terminalArmory=$hud.querySelector('.armory');
 function layoutTerminal(){
  if($terminal.hidden||$hud.hidden)return;
  const top=Math.ceil(terminalRadar.getBoundingClientRect().bottom+12);
  const max=Math.max(0,Math.floor(terminalArmory.getBoundingClientRect().top-top-12));
  $terminal.style.setProperty('--dock-top',top+'px');$terminal.style.setProperty('--dock-height',max+'px');
 }
 if(typeof ResizeObserver!=='undefined'){
  const watcher=new ResizeObserver(layoutTerminal);watcher.observe(terminalRadar);watcher.observe(terminalArmory);
 }
 window.addEventListener('resize',layoutTerminal);
 const mapPanel=$('tacticalMap');
 let floor='all',padMap=cleanPadMap(safeRead('blackout:pad',{})),padBefore=new Set(),padActive=false,remapPad=null;
 let pointerEpoch=0,tipUntil=0,padIdentity=null;
 const tips=new Set(safeRead('blackout:tips',[])??[]);
 const closeMap=()=>{mapPanel.hidden=true;};
 const drawFloorBinding=()=>{
  const label=floorName(floor)+' · '+keyName(keyboard.get().mapFloor),button=$('mapFloorButton');
  if(button.textContent!==label)button.textContent=label;
 };
 const selectMapFloor=()=>{
  floor=cycleFloor(floor);drawFloorBinding();
  if(!mapPanel.hidden)radar($('districtRadar'),game,true,floor);
 };
 $('mapFloorButton').onclick=selectMapFloor;
 function changeMap(){
  if(mapPanel.hidden){mapPanel.hidden=false;releasePointer();$('fallback').hidden=true;}
  else{closeMap();if(document.documentElement.dataset.input!=='controller'){padActive=false;capturePointer();}}
  updateHUD();
 }
 function updateAccess(){
  for(const [name,n] of [['hud-scale',prefs.hudScale],['cross-scale',prefs.crossSize],['subtitle-scale',prefs.subtitleScale]])$hud.style.setProperty('--'+name,n);
  $hud.style.setProperty('--cross-color',({ice:'#dcfafa',lime:'#a8ff59',gold:'#ffdc79'})[prefs.crossColor]??'#dcfafa');
  $hud.toggleAttribute('data-dot',prefs.crossDot);$hud.toggleAttribute('data-high-contrast',prefs.highContrast);
  $('game').toggleAttribute('data-no-blur',prefs.noBlur);$('upgradeReadout').hidden=!prefs.showStats;
  if(!prefs.showTips)$('onboardingTip').hidden=true;
  layoutTerminal();
 }
 function showTip(id,line){
  if(!prefs.showTips||tips.has(id)||game.clock<tipUntil)return;
  tips.add(id);safeWrite('blackout:tips',[...tips]);tipUntil=game.clock+4.5;
  $('onboardingTip').textContent=line;$('onboardingTip').dataset.tip=id;$('onboardingTip').hidden=false;
 }
 const padSettings=$('options'),padStatus=$('padStatus'),padIdle=padStatus.textContent;
 function cancelPadRemap(){remapPad=null;padStatus.textContent=padIdle;}
 padSettings.addEventListener('close',cancelPadRemap);
 function drawPad(){
  const wrap=$('padBinds');wrap.replaceChildren();
  for(const [name,id] of Object.entries(padMap)){
   const b=document.createElement('button');b.type='button';b.dataset.padAction=name;
   b.textContent=name.toUpperCase()+': '+padName(id);
   b.onclick=()=>{if(!padSettings.open)return;remapPad=name;padStatus.textContent='Press the controller control for '+name+'.';};
   wrap.append(b);
  }
 }
 drawPad();updateAccess();
 function navigatePad(edges,active=document.querySelector('dialog[open]')??(!mapPanel.hidden?mapPanel:$screen)){
  if(edges.has(1)||(active===$screen&&mode==='pause'&&edges.has(padMap.pause))){
   if(active===shop.dialog)closeShop();
   else if(active===inventory.dialog)leaveInventory();
   else if(active.tagName==='DIALOG')active.close();
   else if(active===mapPanel)closeMap();
   else if(active===$terminal)terminalOpen=false;
   else if(mode==='pause')resume();
   return;
  }
  const nodes=[...active.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary')].filter(el=>el.getClientRects().length);
  if(!nodes.length)return;
  const i=nodes.indexOf(document.activeElement);
  if(edges.has(12)||edges.has(13)){
   const shift=edges.has(12)?-1:1;
   nodes[i<0?0:(i+shift+nodes.length)%nodes.length].focus();
  }
  if(edges.has(14)||edges.has(15)){
   const dir=edges.has(14)?-1:1;
   if(!adjustMenuInput(document.activeElement,dir))nodes[i<0?0:(i+dir+nodes.length)%nodes.length].focus();
  }
  if(edges.has(0)){(nodes.includes(document.activeElement)?document.activeElement:nodes[0])?.click();}
 }
 function padInput(dt){
  let pad;
  try{pad=Array.from(navigator.getGamepads?.()??[]).find(g=>g&&g.connected!==false);}catch{}
  if(remapPad&&!padSettings.open)cancelPadRemap();
  const identity=pad?(pad.index??0)+':'+(pad.id??''):null;
  if(padIdentity!==identity){
   if(padIdentity!==null&&remapPad)cancelPadRemap();
   padIdentity=identity;padBefore=new Set();
  }
  if(!pad){if(padActive)padActive=false;return null;}
  const down=padButtons(pad.buttons),edges=edgeSet(padBefore,down);padBefore=down;
  const [x,y]=radialStick(pad.axes?.[0],pad.axes?.[1],prefs.padDead,prefs.padCurve);
  const [rx,ry]=radialStick(pad.axes?.[2],pad.axes?.[3],prefs.padDead,prefs.padCurve);
  if(padSettings.open&&remapPad&&edges.size){
   const key=remapPad;remapPad=null;padMap=bindPad(padMap,key,[...edges][0]);
   safeWrite('blackout:pad',padMap);drawPad();padStatus.textContent=key+' set to '+padName(padMap[key])+'.';$('padBinds').querySelector('[data-pad-action="'+key+'"]')?.focus();return null;
  }
  // Only an intentional button edge activates controller mode from keyboard/mouse.
  // A drifting analog stick must not move the player or view.
  if(edges.size){padActive=true;document.documentElement.dataset.input='controller';}
  if(!padActive)return null;
  if(mode!=='play'||!mapPanel.hidden){if(edges.size)navigatePad(edges);return null;}
  const tapped=key=>edges.has(padMap[key]),held=key=>down.has(padMap[key]);
  if(terminalOpen){if(edges.size)navigatePad(edges,$terminal);return {x,y,aim:false,sprint:held('sprint')};}
  if(tapped('pause')){pause();return null;}
  if(tapped('inventory')){inspectInventory();return null;}
  if(tapped('map')){changeMap();return null;}
  if(tapped('use')){
   handleUse();
   if(terminalOpen)return null;
  }
  if(tapped('reload'))wantReload=true;
  if(tapped('jump'))wantJump=true;
  if(tapped('crouch'))wantSlide=true;
  if(tapped('grenade'))wantGrenade=true;
  for(const k of ['scan','heal','cloak'])if(tapped(k))powerInput(k);
  if(tapped('previous')||tapped('next')){
   const p=game.player,dir=tapped('previous')?-1:1,start=p.slots.indexOf(p.gun);
   for(let i=1;i<=5;i++){const j=(start+dir*i+10)%5;if(p.slots[j]){wantSwitch=j+1;break;}}
  }
  const aim=held('aim'),p=game.player;
  p.yaw-=rx*dt*2.38*prefs.padSpeed*(aim?.59:1);
  p.pitch=clamp(p.pitch-ry*dt*1.85*prefs.padSpeed*(aim?.59:1),-1.3,1.28);
  return {x,y,aim,sprint:held('sprint'),crouch:held('crouch'),fire:held('fire'),pressed:tapped('fire'),skip:held('jump')};
 }
 const keyboard=bindingMenu(safeRead('blackout:keys',{}),v=>safeWrite('blackout:keys',v));
 const preview=weaponPreviews(),inventory=inventoryMenu(()=>game,keyboard.get,preview);
 const currentFinish=k=>finishUnlocks(mastery[k]||0).includes(finishBook[k])?finishBook[k]:'standard';
 const shop=shopMenu(()=>game,preview,{
  attachments,finishes,finishUnlocks,kills:k=>mastery[k]||0,getFinish:currentFinish,
  setFinish(k,id){if(finishUnlocks(mastery[k]||0).includes(id)){finishBook[k]=id;saveBook();}}
 });
 function paintView(k){
  const model=gmodels[k],id=currentFinish(k);
  if(model.userData.finish===id)return;
  model.userData.finish=id;
  // World pickups and generated cards share the source colors. Tint a
  // first-person-only material clone and keep the stock color reversible.
  model.traverse(o=>{
   if(!o.isMesh||Array.isArray(o.material)||!o.material.color)return;
   if(id==='standard'&&!o.userData.paintBase)return;
   if(!o.userData.paintBase){o.userData.paintBase=o.material.color.clone();o.material=o.material.clone();}
   o.material.color.copy(o.userData.paintBase);
   if(finishes[id]?.tint!==null&&o.material.emissiveIntensity<1.5)o.material.color.lerp(new T.Color(finishes[id].tint),.54);
  });
 }
 const preset=presetMenu({read:()=>safeRead('blackout:preset',null),write:value=>safeWrite('blackout:preset',value),bindings:keyboard.get,preview});
 $('presetButton').onclick=preset.open;
 for(const b of $terminal.querySelectorAll('button'))b.onclick=()=>{if(!terminalOpen)return;if(b.dataset.upgrade)wantUpgrade=b.dataset.upgrade;if(b.dataset.power)powerInput(b.dataset.power);};
 const tex=padSettings;const settings=['sensitivity','volume','quality','reduced','lowWeaponMotion','noMuzzleFlash','aimSensitivity','fieldOfView','headBob','aimMode','ambienceVolume','scoreVolume','radioVolume','radioCaptions','hudScale','crossSize','crossColor','crossDot','highContrast','showStats','subtitleScale','noDamagePulse','noLandingDip','noBlur','showTips','padDead','padSpeed','padCurve'];
 const checkboxes=new Set(['reduced','lowWeaponMotion','noMuzzleFlash','radioCaptions','crossDot','highContrast','showStats','noDamagePulse','noLandingDip','noBlur','showTips']);
 let radioUntil=0,radioPriority=0,sceneZone='street',audioAt=0,pendingRadio=null;
 const resize=()=>{
  const {clientWidth:w,clientHeight:h}=$view;
  const ratio=pixelRatioFor(prefs.quality,h,devicePixelRatio);
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);cam.aspect=w/Math.max(1,h);cam.updateProjectionMatrix();
 };
 resize();window.addEventListener('resize',resize);
 for(const key of settings){
  const el=$(key);
  if(checkboxes.has(key))el.checked=Boolean(prefs[key]);else el.value=prefs[key];
  el.addEventListener('input',()=>{
   prefs[key]=checkboxes.has(key)?el.checked:(key==='quality'||key==='aimMode'||key==='crossColor')?el.value:Number(el.value);if(key==='aimMode')aimToggle=false;updateAccess();safeWrite('blackout:prefs',prefs);volume(prefs.volume);mixAtmosphere(prefs.ambienceVolume,prefs.scoreVolume);if(key==='radioVolume')radioVolume(prefs.radioVolume);if(key==='radioCaptions'&&!prefs.radioCaptions)$('radioCaption').hidden=true;if(key==='quality'){budget=renderProfile(prefs.quality);visual.setBudget(budget);afterglow.setBudget(budget);trimEffects();resize();}
  });
 }
 volume(prefs.volume);radioVolume(prefs.radioVolume);mixAtmosphere(prefs.ambienceVolume,prefs.scoreVolume);
 $('settings').onclick=()=>tex.showModal();
 const operationDialog=$('operations'),runSelect=$('runMode'),difficultySelect=$('runDifficulty'),seedField=$('runSeed');
 const savedRun=safeRead('blackout:run',{})??{};
 for(const r of Object.values(runs)){const o=document.createElement('option');o.value=r.id;o.textContent=r.title;runSelect.append(o);}
 runSelect.value=Object.hasOwn(runs,savedRun.id)?savedRun.id:'survival';
 difficultySelect.value=['scout','standard','blackout'].includes(savedRun.difficulty)?savedRun.difficulty:'standard';
 seedField.value=typeof savedRun.seed==='string'?savedRun.seed:'afterglow';
 const briefs={
  survival:'Endless waves. Restore district lights from the Relay House once Wave 2 begins.',
  extraction:'Restore the Relay House circuit and clear Wave 5, then enter the South Gate extraction zone before the timer runs out.',
  practice:'No hostile waves. Try any catalog weapon for free at Switchyard. Targets reset on a takedown.',
  challenge:'Share the seed and difficulty to reproduce the same offline run. Clear five waves and extract.',
  metro:'Check the Metro platform, open the transit shelter, then extract after Wave 3.',
  signal:'Recover the Signal Lab module, upload it from Relay House, and extract after Wave 4.',
  gridworks:'Arm the Gridworks bypass, restart the district circuit, and extract after Wave 5.',
 };
 function updateRunChoice(){
  const id=runSelect.value;
  $('seedLabel').hidden=id!=='challenge';difficultySelect.disabled=id==='practice';
  $('operationBrief').textContent=briefs[id];$('operationsButton').textContent=id==='survival'?'OPERATIONS':runs[id].title.toUpperCase();
  safeWrite('blackout:run',{id,difficulty:difficultySelect.value,seed:seedField.value});
 }
 runSelect.onchange=difficultySelect.onchange=seedField.onchange=updateRunChoice;
 $('operationsButton').onclick=()=>{updateRunChoice();operationDialog.showModal();};
 operationDialog.addEventListener('close',()=>{if(mode==='menu')showScreen();});
 $('returnTitle').onclick=()=>{hushAtmosphere();mode='menu';showScreen();};
 const saveBreak=$('saveBreak'),loadBreak=$('loadBreak'),saveNotice=$('saveNotice');
 const notice=text=>{saveNotice.textContent=text;saveNotice.hidden=false;};
 saveBreak.onclick=()=>{
  const box=intermissionSave(game);if(!box){notice('Save during a quiet intermission while standing on a clear floor.');return;}
  safeWrite('blackout:checkpoint',box);
  notice(JSON.stringify(safeRead('blackout:checkpoint',null))===JSON.stringify(box)?'Intermission saved on this browser.':'This browser could not save the intermission.');
 };
 loadBreak.onclick=()=>{
  const next=restoreIntermission(Game,safeRead('blackout:checkpoint',null));
  if(!next){notice('This save could not be restored.');return;}
  awake();reset(next);resume();
 };
 updateRunChoice();
 $('pause').onclick=()=>pause();
 const restartPrompt=$('restartPrompt');
 $('restartRun').onclick=()=>{if(mode==='pause')restartPrompt.showModal();};
 $('restartConfirm').onclick=e=>{
  if(mode!=='pause')return;
  restartPrompt.close();
  if(e.detail>0){padActive=false;document.documentElement.dataset.input='mouse';}
  awake();reset(null,true);resume();
 };
 $('play').onclick=e=>{if(e.detail>0){padActive=false;document.documentElement.dataset.input='mouse';}awake();if(mode==='menu'||mode==='dead'||mode==='complete')reset();resume();};
 function resume(){
  warmRadio(radioClips);clearAimControls();fallback=false;mode='play';$screen.hidden=true;$hud.hidden=false;$('fallback').hidden=true;
  if(!padActive)capturePointer();
  updateHUD();
 }
 function clearAimControls(){dragging=false;aimToggle=false;keys.delete(keyboard.get().fallbackAim);}
 $('retryCapture').onclick=()=>{if(mode==='play'){padActive=false;document.documentElement.dataset.input='mouse';capturePointer();}};
 let lookCaptureAt=-Infinity;
 function capturePointer(){
  if(document.pointerLockElement===renderer.domElement)return;
  const attempt=++pointerEpoch;
  try{
   const task=renderer.domElement.requestPointerLock?.();
   if(!renderer.domElement.requestPointerLock)fallbackEnable();
   else if(task?.catch)task.catch(()=>{if(attempt===pointerEpoch&&!padActive)fallbackEnable();});
  }catch{if(!padActive)fallbackEnable();}
 }
 function releasePointer(){
  clearAimControls();pointerEpoch++;acquired=false;
  if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();
 }
 function inspectInventory(){
  if(mode!=='play')return;
  closeMap();mode='inventory';hushAtmosphere();keys.clear();pace.reset();fire=false;pressed=false;dragging=false;aimToggle=false;terminalOpen=false;
  releasePointer();
  inventory.open();
 }
 function openShop(){
  if(mode!=='play'||!game.canShop())return;
  closeMap();mode='shop';hushAtmosphere();keys.clear();pace.reset();fire=false;pressed=false;dragging=false;terminalOpen=false;
  releasePointer();
  shop.open();
 }
 function closeShop(){if(mode==='shop'){shop.dialog.close();resume();}}
 $('closeShop').onclick=closeShop;
 shop.dialog.addEventListener('cancel',e=>{e.preventDefault();closeShop();});
 function leaveInventory(){if(mode!=='inventory')return;inventory.dialog.close();resume();}
 $('resumeInventory').onclick=leaveInventory;
 inventory.dialog.addEventListener('cancel',e=>{e.preventDefault();leaveInventory();});
 function powerInput(kind){if(terminalOpen&&powerStatus(game,kind)==='unbought')wantBuy=kind;else wantPower=kind;}
 function fallbackEnable(){if(mode==='play'&&mapPanel.hidden&&!padActive&&!document.pointerLockElement){if(!fallback)clearAimControls();fallback=true;$('fallbackAimKey').textContent=keyName(keyboard.get().fallbackAim);$('fallback').hidden=false;}}
 document.addEventListener('pointerlockerror',fallbackEnable);
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===renderer.domElement){if(!mapPanel.hidden){releasePointer();return;}clearAimControls();lookCaptureAt=performance.now();acquired=true;fallback=false;$('fallback').hidden=true;}
  else if(acquired){acquired=false;if(mode==='play')pause();}
 });
 let radioSerial=0;
 function stopRadioSpeech(){radioSerial++;stopRadioVoice();}
 function hushAtmosphere(){updateAtmosphere(sceneZone,false);stopRadioSpeech();}
 function callRadio(id){
  const line=radioLines[id];if(!line)return;
  const high=id==='boss'||id==='hounds'||id==='storm';
  if(game.clock<radioUntil&&radioPriority&&!high)return;
  radioPriority=high?1:0; const serial=++radioSerial;
  const duration=radioSeconds[id]??3.8;radioUntil=game.clock+duration+.35;
  const text='RADIO: '+line.text,caption=$('radioCaption');caption.textContent=text;
  caption.hidden=!prefs.radioCaptions;
  sound(line.cue,{gain:prefs.radioVolume*.68});
  // The original prerecorded radio lines are embedded; no OS voice or network.
  if(prefs.radioVolume)void playRadioVoice(id,radioClips[id]).then(played=>{
   if(played&&serial===radioSerial&&mode==='play')radioUntil=Math.max(radioUntil,game.clock+duration+.35);
  });
 }
 function pause(){
  if(mode!=='play')return;
  closeMap();mode='pause';hushAtmosphere();keys.clear();pace.reset();fire=false;pressed=false;dragging=false;terminalOpen=false;$('fallback').hidden=true;
  releasePointer();
  showScreen();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 window.addEventListener('blur',()=>{keys.clear();pace.reset();fire=false;pressed=false;dragging=false;aimToggle=false;});
 window.addEventListener('keydown',e=>{
  if(keyboard.capture(e))return;
  const bind=keyboard.get();
  if(mode==='play'&&Object.values(bind).includes(e.code)){padActive=false;document.documentElement.dataset.input='keyboard';}
  if(mode==='pause'&&e.code==='Escape'&&!document.querySelector('dialog[open]')){e.preventDefault();if(!e.repeat){padActive=false;resume();}return;}
  if(mode==='play'&&e.code==='F4'){e.preventDefault();if(!e.repeat){prefs.showStats=!prefs.showStats;$('showStats').checked=prefs.showStats;updateAccess();safeWrite('blackout:prefs',prefs);}return;}
  if(mode==='play'&&e.code===bind.mapFloor&&!mapPanel.hidden){e.preventDefault();if(!e.repeat)selectMapFloor();return;}
  if(mode==='shop'&&e.code===bind.use){e.preventDefault();if(!e.repeat)closeShop();return;}
  if(mode==='inventory'&&e.code===bind.inventory){e.preventDefault();if(!e.repeat)leaveInventory();return;}
  if(mode!=='play')return;
  if(e.code==='Escape'){e.preventDefault();pause();return;}
  if(!Object.values(bind).includes(e.code))return;
  e.preventDefault();keys.add(e.code);
  if(e.repeat)return;
  if(e.code===bind.fallbackAim){if(fallback&&mapPanel.hidden&&prefs.aimMode==='toggle')aimToggle=!aimToggle;return;}
  if(e.code===bind.forward)pace.down(performance.now());
  if(e.code===bind.use){if(!handleUse()&&e.code===bind.inventory)inspectInventory();return;}
  if(e.code===bind.inventory){inspectInventory();return;}
  if(e.code===bind.map){changeMap();return;}
  if(e.code===bind.reload)wantReload=true;
  if(e.code===bind.nextWeapon)cycleWeapon(1);
  if(e.code===bind.previousWeapon)cycleWeapon(-1);
  for(let i=1;i<=5;i++)if(e.code===bind['slot'+i])wantSwitch=i;
  if(e.code===bind.jump)wantJump=true;
  if(e.code===bind.grenade)wantGrenade=true;
  if(e.code===bind.crouch)wantSlide=true;
  for(const k of Object.keys(abilities))if(e.code===bind[k])powerInput(k);
  if(terminalOpen)for(const k of ['damage','handling','armor'])if(e.code===bind[k])wantUpgrade=k;
 });
 window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code===keyboard.get().forward){pace.up();game.sprintExhausted=false;}});
 function cycleWeapon(direction){
  const p=game.player,pending=wantSwitch&&p.slots[wantSwitch-1];
  const slot=cycleSlot(p.slots,pending||p.gun,direction);if(slot)wantSwitch=slot;
 }
 window.addEventListener('wheel',e=>{
  const code=wheelBinding(e.deltaY,e.deltaX);if(!code||e.ctrlKey)return;
  if(keyboard.capture(e,code,true))return;
  if(mode!=='play'||terminalOpen||!mapPanel.hidden)return;
  const bind=keyboard.get(),direction=code===bind.nextWeapon?1:code===bind.previousWeapon?-1:0;
  if(!direction)return;e.preventDefault();cycleWeapon(direction);
 },{passive:false});
 function handleUse(){
  if(terminalOpen){terminalOpen=false;updateHUD();return true;}
  const drop=game.nearbyDrop();
  if(game.canUseRunPoint()||ladderDirection(game.player,game.objects)||(drop&&Object.keys(game.player.kit).length<armoryCapacity)){wantUse=true;return true;}
  if(game.canShop()){openShop();return true;}
  if(game.canUpgrade()){terminalOpen=true;updateHUD();$terminal.querySelector('button')?.focus({preventScroll:true});return true;}
  if(drop||game.nearby()){wantUse=true;return true;}
  return false;
 }
 $view.addEventListener('contextmenu',e=>e.preventDefault());
 $view.addEventListener('mousedown',e=>{
  if(mode!=='play')return;
  document.documentElement.dataset.input='mouse';
  if(e.button===0){if(padActive&&!document.pointerLockElement){padActive=false;document.documentElement.dataset.input='mouse';capturePointer();return;}pressed=true;fire=true;}
  if(e.button===2){dragging=true;if(prefs.aimMode==='toggle'&&document.pointerLockElement===renderer.domElement)aimToggle=!aimToggle;}
 });
 window.addEventListener('mouseup',e=>{if(e.button===0)fire=false;if(e.button===2)dragging=false;});
 window.addEventListener('mousemove',e=>{
  if(mode!=='play'||!(document.pointerLockElement===renderer.domElement||fallback&&dragging))return;
  const p=game.player;
  const speed=p.aiming?prefs.aimSensitivity:prefs.sensitivity;
  const [dx,dy]=mouseLookDelta(e.movementX,e.movementY,speed,performance.now()-lookCaptureAt);
  if(dx||dy){padActive=false;document.documentElement.dataset.input='mouse';}
  p.yaw-=dx;p.pitch=clamp(p.pitch-dy,-1.3,1.28);
 });
 function reset(restored,retry=false){
  closeMap();const config=retry?{preset:game.preset,run:game.run.id,difficulty:game.difficultyId,seed:game.seedText}:{preset:safeRead('blackout:preset',null),run:runSelect.value,difficulty:difficultySelect.value,seed:seedField.value};game=restored??new Game(config);tipUntil=0;$('onboardingTip').hidden=true;drawAt=0;shotAt=-Infinity;drawPending=true;stowFrom=null;near=0;nearTarget=0;nearNext=0;sprintLower=0;lastShot=-Infinity;landing=0;aimToggle=false;radioUntil=0;radioPriority=0;pendingRadio=game.run.id==='practice'?null:'deploy';$('radioCaption').hidden=true;equipUntil=1.2;announceUntil=0;feedUntil=0;mark=0;kick=0;kickSide=0;hurt=0;shieldFlash=0;flash=0;aimBlend=0;sprintBlend=0;keys.clear();pace.reset();fire=false;pressed=false;wantGrenade=false;wantReload=false;wantUse=false;wantSwitch=0;wantJump=false;wantSlide=false;wantUpgrade=undefined;wantPower=undefined;wantBuy=undefined;terminalOpen=false;
  for(const [id,m] of eMeshes){scene.remove(m.g);m.rings?.material.dispose();m.shadow.material.dispose();m.boss?.dispose();m.entrance?.material.dispose();m.tell?.material.dispose();m.signal?.material.dispose();m.energy?.material.dispose();}eMeshes.clear();markers.clear();numbers.clear();syncStorm(null);
  for(const o of bMeshes.values())discardProp(o);bMeshes.clear();
  for(const o of gMeshes.values())discardGrenade(o);gMeshes.clear();
  for(const o of lootMeshes.values())discardProp(o);lootMeshes.clear();afterglow.clear();
  for(const s of shots)discardFx(s);shots.length=0;
  announce(restored?'INTERMISSION RESTORED':game.run.id==='practice'?'RANGE OPEN':'SIGNAL FOUND',restored?'Wave '+game.wave:game.run.id==='survival'?'DEFEND TOWN SQUARE':game.run.title,3.0,false,game.run.id==='survival');
 }
 function showScreen(){
  $screen.hidden=false;$('presetButton').hidden=mode==='pause';$hud.hidden=true;$('results').hidden=mode!=='dead'&&mode!=='complete';$('brief').hidden=mode!=='menu';$('operationsButton').hidden=mode==='pause';$('restartRun').hidden=mode!=='pause';$('returnTitle').hidden=mode==='menu';saveBreak.hidden=mode!=='pause'||game.phase!=='break'||game.wave<1;loadBreak.hidden=mode!=='menu'||!safeRead('blackout:checkpoint',null);saveNotice.hidden=true;
  if(mode==='menu'){
   $title.innerHTML='BLACKOUT<span>DISTRICT</span>';$('tag').textContent='The city lost power. Something else woke up.';$('play').innerHTML='DEPLOY <span>↗</span>';
  }else if(mode==='complete'){
   $title.innerHTML='EXTRACTION<span>COMPLETE</span>';$('tag').textContent=game.run.title+' completed.';$('play').innerHTML='REDEPLOY <span>↗</span>';
   $('results').textContent=resultLine();
  }else if(mode==='dead'){
   $title.innerHTML='SIGNAL<span>LOST</span>';$('tag').textContent='The district held. Your signal didn’t.';$('play').innerHTML='REDEPLOY <span>↗</span>';
   $('results').textContent=resultLine();
  }else if(mode==='pause'){
   $title.innerHTML='ON<span>HOLD</span>';$('tag').textContent='The district can wait.';$('play').innerHTML='RESUME <span>↗</span>';
  }
  const key=mode==='menu'?runSelect.value+':'+difficultySelect.value+(runSelect.value==='challenge'?':'+seedNumber(seedField.value):''):runKey(game);
  const record=Math.max(Number(records[key]?.score)||0,key==='survival:standard'?best:0);
  $('record').textContent='LOCAL BEST  /  '+record.toLocaleString();
 }
 function resultLine(){
  const a=afterAction(game);
  return 'WAVE '+game.wave+'  /  '+game.kills+' ELIMINATED  /  '+game.score.toLocaleString()+' POINTS  /  '+
   (a.accuracy===null?'NO DIRECT SHOTS':a.accuracy+'% DIRECT-FIRE ACCURACY')+'  /  '+a.weak+' WEAK-POINT HITS  /  '+a.cause.toUpperCase();
 }
 function saveResult(){
  if(game.run.id==='practice')return;
  const key=runKey(game),a=afterAction(game);
  if((records[key]?.score??-1)<=game.score)records[key]={score:game.score,wave:game.wave,completed:game.phase==='complete',accuracy:a.accuracy};
  saveBook();
 }
 function announce(top,main,duration,danger=false,compact=false){
  $announce.firstElementChild.textContent=top;$announce.lastElementChild.textContent=main;$announce.classList.toggle('danger',danger);$announce.classList.toggle('compact',compact);announceUntil=game.clock+duration;
 }
 function feed(t){$feed.textContent=t;feedUntil=game.clock+2.15;}
 const lines=[],beamMeshes=[],beamGeo=new T.CylinderGeometry(1,1,1,5),ringGeo=new T.RingGeometry(.7,1,32);
 let lineCount=0;
 function pushEffect(s){if(s.pool)lineCount++;fx.add(s.o);shots.push(s);trimEffects();}
 function trimEffects(){
  while(lineCount>budget.fx){
   const i=shots.findIndex(s=>s.pool&&s.cosmetic);
   const j=i<0?shots.findIndex(s=>s.pool):i;
   if(j<0)break;
   discardFx(shots[j]);shots.splice(j,1);
  }
 }
 function line(from,to,color,t=.092,alpha=.93,cosmetic=false){
  if(cosmetic&&lineCount>=budget.fx)return;
  let o=lines.pop();
  if(!o){
   const geo=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(6),3);
   a.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',a);
   o=new T.Line(geo,new T.LineBasicMaterial({transparent:true,depthWrite:false}));o.frustumCulled=false;
  }
  const a=o.geometry.attributes.position;
  a.setXYZ(0,from.x,from.y,from.z);a.setXYZ(1,to.x,to.y,to.z);a.needsUpdate=true;
  o.material.color.setHex(color);o.material.opacity=alpha;
  pushEffect({o,time:t,age:0,alpha,pool:lines,cosmetic});
 }
 const beamUp=new T.Vector3(0,1,0);
 function beam(from,to,color,width=.019){
  const distance=from.distanceTo(to);if(distance<.02)return;
  const o=beamMeshes.pop()??new T.Mesh(beamGeo,new T.MeshBasicMaterial({transparent:true,opacity:1,depthWrite:false,toneMapped:false}));
  o.material.color.setHex(color);o.material.opacity=1;o.scale.set(width,distance,width);
  o.position.copy(from).add(to).multiplyScalar(.5);o.quaternion.setFromUnitVectors(beamUp,to.clone().sub(from).normalize());
  pushEffect({o,time:.112,age:0,alpha:1,pool:beamMeshes});
 }
 function vec(a){return new T.Vector3(a.x,a.y,a.z);}
 function sparks(at,color,n){
  if(prefs.reduced)return;
  for(let i=0;i<n;i++){
   const a=vec(at),b=a.clone().add(new T.Vector3((Math.random()-.5)*.65,Math.random()*.64,(Math.random()-.5)*.65));
   line(a,b,color,.05+Math.random()*.09,.85,true);
  }
 }
 function discardFx(s){
  fx.remove(s.o);
  if(s.pool){lineCount--;s.pool.push(s.o);return;}
  s.o.material.dispose();
 }
 function blast(e){
  const ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xff8538,side:T.DoubleSide,transparent:true,opacity:.67,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.set(e.x,e.y+.055,e.z);fx.add(ring);shots.push({o:ring,time:.40,age:0,alpha:.67,expand:e.r});
  if(!prefs.reduced){
   const glow=visual.sprite(fx,0xff8d3e,e.x,e.y+.63,e.z,3.8,1);shots.push({o:glow,time:.21,age:0,alpha:.86});
   sparks({...e,y:e.y+.35},0xffa85d,22);
  }
 }
 function worldSound(event,source){
  if(!source){sound(event);return;}
  const p=game.player,d=Math.hypot(source.x-p.x,source.z-p.z);
  if(d>55)return;
  const clear=sight(p.x,p.y+p.eye,p.z,source.x,(source.y??0)+.86,source.z,game.objects);
  if(cueAudit&&event==='bossCharge'&&cueAudit.length<48)cueAudit.push({event,clock:game.clock,wind:source.wind});
  const hearing=spatialCue(p,source,clear);
  if(hearing.above&&['rangedAim','bossCharge','enemyLaser'].includes(event)&&d<28&&game.clock>=radioUntil&&prefs.radioCaptions){
   $('radioCaption').textContent='THREAT ABOVE';$('radioCaption').hidden=false;radioUntil=game.clock+1.4;
  }
  sound(event,hearing);
 }
 function process(e){
  if(e.kind==='wave'){
   announce(e.heavy?(e.bosses+' COLOSSUS'+(e.bosses>1?' UNITS':'')+' INBOUND'):e.hounds?'⚠  HOUND PACK':'COMBAT PHASE','Wave '+String(e.wave).padStart(2,'0'),(e.heavy||e.hounds)?3.5:2.1,e.heavy||e.hounds,e.heavy);sound('wave',e.heavy);if(e.heavy)callRadio('boss');else if(e.hounds)callRadio('hounds');
  }else if(e.kind==='bossEntry'){
   const cue=colossusEntryCue(e,game.clock);if(cue.seconds>0)announce(cue.text,cue.sector,cue.seconds,true,true);
  }else if(e.kind==='frontContact'){
   feed('CONTACT: '+sectorLabel(e.sector));worldSound('rangedAim',e.enemy);
  }else if(e.kind==='spawn'&&e.enemy.kind==='hound'){worldSound('houndApproach',e.enemy);
  }else if(e.kind==='shot'){
   lastShot=game.clock;
   if(game.run.id!=='practice'&&e.kills>0){
    mastery[e.weapon]=Math.min(999999,(mastery[e.weapon]||0)+e.kills);saveBook();
   }
   const offset=new T.Vector3(.17,-.17,-.58);
   if(viewProfile(e.weapon)){
    // Use the same view-model transform for the visual streak and the flash.
    // Gameplay still traces from the simulation's original aim ray.
    const pose=sampleView(e.weapon,aimBlend,bob,Math.min(1,Math.hypot(game.player.vx,game.player.vz)/5));
    offset.set(...viewProfile(e.weapon).muzzle).multiplyScalar(pose.scale).applyEuler(new T.Euler(...pose.rotation)).add(new T.Vector3(...pose.position));
    shotAt=game.clock;stowFrom=null;
   }
   const origin=vec(e.origin).add(offset.applyEuler(new T.Euler(game.player.pitch,game.player.yaw,0,'YXZ')));
   let surfaceVoice=null;
   for(const r of e.tr){
    if(weapons[e.weapon].heat)beam(origin,vec(r.end),e.color);
    else line(origin,vec(r.end),e.color,weapons[e.weapon].base==='rail'?.15:.092);
    for(const point of r.stops??[])sparks(point,e.headshots?0xffe683:0xffae62,e.tr.length>1?2:5);
    if(r.surface==='metal'){sparks(r.end,0xffbd75,e.tr.length>1?2:6);surfaceVoice??=r.surface;}
    if(r.surface==='concrete'){afterglow.dust(r.end,'dust',e.tr.length>1?1:4,prefs.reduced);surfaceVoice??=r.surface;}
   }
   if(!e.hits&&surfaceVoice)sound(surfaceVoice==='metal'?'impactMetal':'impactConcrete',{gain:.42});
   kick=Math.min(.21,kick+(weapons[e.weapon].base==='scatter'?.14:weapons[e.weapon].base==='rail'?.15:weapons[e.weapon].base==='pistol'?.077:e.weapon==='laser'?.018:weapons[e.weapon].base==='smg'?.041:.064));kickSide=(Math.random()-.5)*.075;flash=.070;shotTone=e.color;sound('shot',{weapon:e.weapon,heat:weapons[e.weapon].heat?game.player.kit[e.weapon].heat:0});
   if(e.hits){mark=e.headshots?.24:.17;$cross.className=e.kills?'kill':e.headshots?'headshot':'hit';sound(e.kills?'kill':e.headshots?'headshot':'hit');}
  }else if(e.kind==='fleshHit'){afterglow.impact(e,prefs.reduced);}
  else if(e.kind==='damageNumber'){numbers.push(e,game.clock);}
  else if(e.kind==='bossPhase'){feed('COLOSSUS ENRAGED · '+weakSpots[e.enemy.weakSpot].label+' EXPOSED');}
  else if(e.kind==='bossSlam')worldSound('bossStep',e.enemy);
  else if(e.kind==='perk'){feed(perks[e.perk].label.toUpperCase()+' · '+perks[e.perk].duration+'s');sound('pickup');}
  else if(e.kind==='kill'){
   sparks({x:e.enemy.x,y:e.enemy.y+e.enemy.h*.55,z:e.enemy.z},0xff6848,e.enemy.kind==='heavy'?24:12);
  }else if(e.kind==='hurt'){hurt=.65;sound('hurt');}
  else if(e.kind==='powerRestored'){
   announce('CIRCUIT ONLINE','District lights restored',2.8);sound('contractSuccess');
  }else if(e.kind==='operationStep'){
   feed('OBJECTIVE COMPLETE: '+e.label);sound('contractCollect');
  }else if(e.kind==='operationFinalObjective'){
   feed('CLEAR THE FINAL FIELD OBJECTIVE');
  }else if(e.kind==='evacReady'){
   announce('EXTRACTION OPEN','Reach South Gate',3.1,true);sound('contractSuccess');
  }else if(e.kind==='operationExpired'){
   feed('EXTRACTION WINDOW MISSED');
  }else if(e.kind==='operationComplete'){
   saveResult();mode='complete';hushAtmosphere();keys.clear();pace.reset();fire=false;pressed=false;
   if(document.pointerLockElement)document.exitPointerLock();showScreen();sound('contractSuccess');
  }else if(e.kind==='death'||e.kind==='dead'){
   saveResult();mode='dead';hushAtmosphere();keys.clear();pace.reset();fire=false;pressed=false;if(document.pointerLockElement)document.exitPointerLock();
   if(game.run.id==='survival'&&game.score>best){best=game.score;safeWrite('blackout:score',best);}showScreen();
  }else if(e.kind==='clear'){announce('SECTOR SECURE','+'+e.payout+' credits',2.6);sound('pickup');callRadio('clear');}
  else if(e.kind==='cache'||e.kind==='purchase'){feed(weapons[e.weapon].name+(e.shelved?' · IN BACKPACK':' · ACQUIRED'));sound('cache');}
  else if(e.kind==='equip'){equipUntil=game.clock+1.3;drawAt=game.clock;shotAt=-Infinity;stowFrom=viewProfile(selected)&&selected!==e.weapon&&!prefs.reduced&&!prefs.lowWeaponMotion?selected:null;drawPending=Boolean(viewProfile(e.weapon));}
  else if(e.kind==='playerThrow'){sound('throw');}
  else if(e.kind==='shieldDamage'){shieldFlash=.65;if(e.broken)feed('SHIELD DEPLETED');if(e.source?.storm)sound(e.broken?'shieldBroken':'shieldTap');else worldSound(e.broken?'shieldBroken':'shieldTap',e.source);}
  else if(e.kind==='powerBought'){feed(abilities[e.ability].name.toUpperCase()+' · READY');sound('cache');}
  else if(e.kind==='powerUsed'){feed(abilities[e.ability].name.toUpperCase());sound('cache');}
  else if(e.kind==='pickup'){feed(e.type==='heal'?'+ HEALTH RECOVERED':'+ '+(weapons[e.ammo]?.ammo??'AMMO'));sound('pickup');}
  else if(e.kind==='streakReward'){feed(e.streak+' KILL STREAK · '+(e.ability?abilities[e.ability].name.toUpperCase()+' READY':'+180 CREDITS'));sound('contractSuccess');}
  else if(e.kind==='contractSuccess'){feed('CONTRACT COMPLETE · +'+e.contract.bonus+' CREDITS');sound('contractSuccess');}
  else if(e.kind==='contractFail'){feed('CONTRACT EXPIRED');sound('contractFail');}
  else if(e.kind==='contractStart'||e.kind==='contractHold'||e.kind==='contractCollect'){sound(e.kind);if(e.kind==='contractStart'&&e.contract?.kind==='storm')callRadio('storm');}
  else if(e.kind==='step'){sound('step',e);if(e.sprint&&e.surface!=='metal')afterglow.dust(game.player,'dust',2,prefs.reduced);}
  else if(e.kind==='heartbeat')sound('heartbeat');
  else if(colossusSound(e.kind))worldSound(colossusSound(e.kind),e.enemy);
  else if(['bossStep','bolt','rangedShot','rangedAim','enemyLaser','grenadeWind','houndWind','lunge','throw'].includes(e.kind))worldSound(e.kind==='houndWind'?'houndApproach':e.kind,e.enemy);
  else if(e.kind==='upgrade'){feed((e.upgrade==='armor'?'ARMOR':weapons[e.weapon].name)+' · UPGRADE '+e.rank);sound('cache');}
  else if(e.kind==='upgradeDenied'){feed(e.reason);sound('dry');}
  else if(e.kind==='blast'){blast(e);afterglow.dust(e,'dust',13,prefs.reduced);afterglow.dust(e,'spark',9,prefs.reduced);sound('blast');}
  else if(e.kind==='overheat'){feed('BEAM OVERHEATED · COOLING');sound('vent');}
  else if(e.kind==='shieldBreak'){feed('SHIELD BROKEN');sparks(e.point,0x93eeff,16);sound('shieldBreak');}
  else if(e.kind==='shieldHit'){sparks(e.point,0xa2f1ff,7);}
  else if(e.kind==='boltImpact')sparks(e,0xff5636,9);
  else if(e.kind==='land'){landing=Math.min(1,(e.speed??0)/7);sound('land');}
  else if(e.kind==='mantle')sound('kiteDraw',{gain:.62});
  else if(e.kind==='reload')sound(viewProfile(e.weapon)?.releaseCue??'reload');
  else if(e.kind==='loaded')sound(e.manual?viewProfile(e.weapon)?.readyCue??'loaded':'loaded');
  else if(['kitePull','kiteSeat','voltPull','voltSeat','dry','slide','vent'].includes(e.kind))sound(e.kind);
 }
 function updateAmmo(){
  const p=game.player,w=weapons[p.gun],a=p.kit[p.gun];
  $('mag').textContent=w.heat?Math.round(a.heat*100):String(a.mag).padStart(2,'0');
  $('stock').textContent=w.heat?'HEAT':a.stock;
 }
 function updateHUD(){
  const p=game.player,w=weapons[p.gun],a=p.kit[p.gun],n=game.wave;
  const objective=game.currentRunPoint(),hud=$('operationHud');
  const runTitle=game.run.id==='practice'?'PRACTICE RANGE • FREE ARMORY':game.run.title.toUpperCase();
  hud.hidden=!objective&&game.run.id==='survival';
  if(!hud.hidden){
   const prompt=objective?' / '+objective.label+' / '+Math.round(Math.hypot(objective.x-p.x,objective.z-p.z))+'m':'';
   const timer=game.phase==='evac'?' / '+Math.max(0,Math.ceil(game.evacUntil-game.clock))+'s':'';
   const message=runTitle+prompt+timer;if(hud.textContent!==message)hud.textContent=message;
  }
  objectiveBeacon.visible=!!objective;
  if(objective)objectiveBeacon.position.set(objective.x,.85,objective.z);
  routeGate.visible=!!game.shortcut;circuitGlow.visible=game.powerRestored;
  $('hp').textContent=Math.ceil(p.hp);$('healthFill').style.width=p.hp+'%';$('healthFill').style.background=p.hp<32?'#ff6957':'';$('staminaFill').style.width=p.stamina+'%';
  $('shieldValue').textContent=Math.ceil(p.shield);$('shieldFill').style.width=100*p.shield/p.shieldMax+'%';
  $('score').textContent=String(game.score).padStart(6,'0');$('credits').textContent=game.credits;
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
  $('waveLabel').textContent=game.phase==='practice'?'PRACTICE':game.phase==='evac'?'EXTRACT':danger?'HEAVY WAVE':hounds?'HOUND WAVE':'WAVE';$('waveNumber').parentNode.classList.toggle('raid',danger||hounds);
  $('hostileCount').hidden=game.phase!=='fight';const count=game.enemies.length+game.queue.length;$('hostileCount').textContent=count+(count===1?' HOSTILE':' HOSTILES');
  $('weaponName').textContent=w.name;$('weaponName').hidden=game.clock>=equipUntil;$('weaponName').style.color=rarity(a.damage).color;
  updateAmmo();
  $('stock').parentElement.firstChild.textContent=w.heat?'% ':'/ ';
  $('heatBar').hidden=!w.heat;
  const circle=$('readiness');circle.hidden=!(p.reload||(w.heat&&a.vent));
  const reloadProgress=w.heat?(a.vent?1-a.vent/a.ventTotal:0):p.reload?1-p.reload/p.reloadTotal:0;
  circle.style.setProperty('--progress',Math.max(0,reloadProgress)*100+'%');circle.setAttribute('aria-valuenow',Math.round(reloadProgress*100));
  $('reloadFill').style.width=(w.heat?a.heat*100:0)+'%';
  $('reloadFill').style.background=w.heat&&a.heat>.73?'#ffa573':'';
  const binds=keyboard.get(),padPrompts=document.documentElement.dataset.input==='controller';
  const control=k=>padPrompts?padName(padMap[k]):keyName(binds[k]);
  const useKey=control('use'),reloadKey=control('reload');
  $('mapKey').textContent=$('closeMapKey').textContent=keyName(binds.map);
  const ammoNote=$('ammoNote');
  ammoNote.hidden=!p.throwables&&(w.heat||a.mag||a.stock);
  ammoNote.textContent=p.throwables?keyName(binds.grenade)+' / FRAG ×'+p.throwables:'FIND AMMO';
  $('breakTimer').hidden=game.phase!=='break';
  $('breakSeconds').textContent=(n===0?'DEPLOYING':'INTERMISSION')+' / '+Math.ceil(game.wait)+'s';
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
   s.className=sta;s.firstElementChild.textContent=control(k);
   s.lastElementChild.textContent=sta==='active'?Math.max(1,Math.ceil(count))+'s LEFT':sta==='ready'?'READY':sta==='used'?'SPENT':'AT GRIDWORKS';
  }
  if(terminalOpen&&!game.canUpgrade())terminalOpen=false;
  if($terminal.hidden===terminalOpen){
   $terminal.hidden=!terminalOpen;$hud.toggleAttribute('data-gridworks',terminalOpen);
   $('powersHud').hidden=terminalOpen;layoutTerminal();
  }
  if(terminalOpen){
   $('terminalWeapon').textContent=w.name+' / '+game.credits+' CREDITS';
   for(const b of $terminal.querySelectorAll('button')){
    const k=b.dataset.upgrade||b.dataset.power;
    b.querySelector('kbd').textContent=padPrompts?'A':keyName(binds[k]);
    if(b.dataset.upgrade){
     const r=upgradeRank(p,k),cost=upgradeCost(p,k);
     if(k==='handling')b.querySelector('span').textContent=w.heat?'Heat capacity':'Reload speed';
     b.querySelector('b').textContent=r+'/'+maxRank;b.querySelector('strong').textContent=r===maxRank?'MAX':cost;
     b.classList.toggle('low',cost>game.credits||r===maxRank);
    }else{
     const mood=powerStatus(game,k),cost=game.fieldCost(k);
     b.querySelector('b').textContent=mood==='unbought'?'BUY':'';
     b.querySelector('strong').textContent=mood==='unbought'?cost:mood==='ready'?'READY':mood==='used'?'USED':Math.max(1,Math.ceil(p.powers[k].until-game.clock))+'s';
     b.classList.toggle('low',mood==='used'||mood==='unbought'&&cost>game.credits);
    }
   }
   $('closeTerminal').textContent=padPrompts?'A SELECT / B BACK / STAY ALERT':useKey+' CLOSE · STAY ALERT';
  }
  const station=game.nearby(),groundDrop=game.nearbyDrop();
  const drop=groundDrop&&Object.keys(p.kit).length<armoryCapacity?groundDrop:null;
  const ladder=ladderDirection(p,game.objects);
  $hint.innerHTML=ladder?'<b>'+useKey+'</b> / '+(ladder>0?'CLIMB CARAVAN LADDER':'DESCEND LADDER')
   :game.canUseRunPoint()?'<b>'+useKey+'</b> / '+game.currentRunPoint().label
   :drop?'<b>'+useKey+'</b> / TAKE <span style="color:'+rarity(drop.rank).color+'">'+rarity(drop.rank).name.toUpperCase()+' '+weapons[drop.weapon].name+'</span>'
   :game.canShop()?'<b>'+useKey+'</b> / SWITCHYARD ARMORY':game.canUpgrade()&&!terminalOpen?'<b>'+useKey+'</b> / GRIDWORKS UPGRADES'
   :groundDrop?'WEAPON INVENTORY FULL':station?'<b>'+useKey+'</b> / TAKE '+weapons[station.weapon].name:'';
  const c=game.contract,panel=$('contract'),target=nearestTarget(c,p);
  panel.hidden=c?.phase!=='active';
  if(!panel.hidden){
   $('contractTitle').textContent=c.kind==='hold'?'HOLD THE BEACON':c.kind==='storm'?'STORM PROTOCOL':'RECOVER SIGNAL CELLS';
   $('contractPlace').textContent=(target?.label??'')+(target?' · '+Math.round(Math.hypot(target.x-p.x,target.z-p.z))+' m':'');
   $('contractTime').textContent=Math.ceil(c.time)+'s';
   $('contractState').textContent=c.kind==='storm'?(c.outside?'OUTSIDE SAFE ZONE':'SAFE · RING '+Math.ceil(c.radius)+' m'):c.kind==='hold'?c.held.toFixed(1)+' / '+c.need+'s HELD':c.targets.filter(t=>t.collected).length+' / '+c.targets.length+' CELLS';
   $('contractFill').style.width=100*(c.kind==='storm'?1-c.time/c.duration:c.kind==='hold'?c.held/c.need:c.targets.filter(t=>t.collected).length/c.targets.length)+'%';
  }
  $('hazard').hidden=!game.grenades.some(g=>!g.friendly&&Math.hypot(p.x-g.tx,p.z-g.tz)<g.r+1.2);
  $announce.hidden=game.clock>announceUntil||!announceUntil;$feed.hidden=game.clock>feedUntil;
  const tip=$('onboardingTip');if(game.clock>=tipUntil)tip.hidden=true;else if(!tip.hidden&&tip.dataset.tip==='gridworks')tip.textContent="Gridworks upgrades the weapon you are holding. Press "+useKey+' for the terminal.';
  if(game.run.id==='survival'){
   if(!w.heat&&a.mag>0&&a.mag<=4&&a.stock)showTip('reload','Low magazine. Press '+reloadKey+' to reload from your reserve.');
   else if(game.canUpgrade())showTip('gridworks','Gridworks upgrades the weapon you are holding. Press '+useKey+' for the terminal.');
   else{const guidance=voltGuidance(game,control('map'));if(guidance)showTip('switchyard',guidance);}
  }
  $('radarPlace').textContent=currentPlace(p).label.toUpperCase();
  radar($('radar'),game);
  if(!mapPanel.hidden){drawFloorBinding();$('playerFloor').textContent='YOU: '+mapFloor(p.y);radar($('districtRadar'),game,true,floor);}
 }
 function discardProp(g){scene.remove(g);for(const v of g.children)if(v.isSprite)v.material.dispose();}
 function rangedPose(e){return e.kind==='grenadier'?1.82:e.kind==='ranged'?.75:1.05;}
 function discardGrenade(entry){discardProp(entry.obj);scene.remove(entry.ring);entry.ring.geometry.dispose();entry.ring.material.dispose();}
 function syncModels(dt){
  const now=game.clock;const alive=new Set(game.enemies.map(x=>x.id));
  for(const [id,o] of eMeshes)if(!alive.has(id)){scene.remove(o.g);o.rings?.material.dispose();o.shadow?.material?.dispose();o.boss?.dispose();o.entrance?.material.dispose();o.tell?.material.dispose();o.signal?.material.dispose();o.energy?.material.dispose();eMeshes.delete(id);}
  for(const e of game.enemies){
   let m=eMeshes.get(e.id);
   if(!m){
    m=combatant(e.kind);scene.add(m.g);eMeshes.set(e.id,m);
    m.x=e.x;m.z=e.z;m.yaw=e.yaw;m.speed=0;
    if(['heavy','hound','ranged','lancer'].includes(e.kind)){
     const tell=visual.sprite(m.g,e.kind==='hound'?0xffb43d:e.kind==='heavy'?0xff593e:0xb0defe,0,e.h+.38,0,.76,.88);
     tell.visible=false;if(e.kind==='heavy')tell.name='Colossus attack tell';m.tell=tell;
    }
    if(e.entranceUntil){
     m.entrance=visual.sprite(m.g,0xff8a59,0,.36,0,4.8,.62);m.entrance.name='Colossus entry beacon';
    }
    m.ghost=new T.LineSegments(ghostGeo,ghostMat);m.ghost.renderOrder=6;m.ghost.visible=false;m.g.add(m.ghost);if(e.kind==='heavy'){
     m.boss=bossStrip(m.g);m.weak=new T.Group();m.weak.name='Colossus weak point';m.g.add(m.weak);
     for(const face of [-1,1])for(const axis of ['x','z']){
      const marker=cube(m.weak,light(0xc3fff0),axis==='x'?face*(e.r+.025):0,0,axis==='z'?face*(e.r+.025):0,axis==='x'?.045:.25,.19,axis==='z'?.045:.25);
      marker.rotation.y=axis==='z'?.13:0;
     }
    }
    if(e.energyMax){m.energy=visual.sprite(m.g,0x68c6ff,0,e.h*.62,0,e.r*3.7,.28);}

    if(e.kind==='lancer'){m.signal=visual.sprite(m.g,0xb38aff,0,1.7,.20,1.0,.47);}
   }
   const dog=e.kind==='hound',q=m.g;
   const measured=Math.hypot(e.x-m.x,e.z-m.z)/Math.max(.002,dt),delta=e.yaw-m.yaw;
   m.speed=lerp(m.speed,Math.min(12,measured),1-Math.exp(-dt*15));
   m.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*(dog?18:11)));
   m.x=e.x;m.z=e.z;
   const a=enemyPose({kind:e.kind,speed:m.speed,wind:e.wind,windTotal:e.windTotal,flash:e.flash,lunge:e.lunge,
    striking:e.striking,t:now,id:e.id,reduced:prefs.reduced});
   const wobble=a.step,jump=a.jump;
   q.position.set(e.x,e.y+Math.abs(wobble)*.048+(m.authored?jump:0),e.z);q.rotation.y=m.yaw;
   m.legs.forEach((body,i)=>{body.rotation.x=(i%2?-1:1)*wobble*(dog?1.24:1);if(!m.authored)body.position.y=dog?.60+jump:.92;});
   m.arms.forEach((body,i)=>body.rotation.x=(i%2?1:-1)*wobble*.75-a.aim*(e.striking?1.75:rangedPose(e))+a.hit*.32);
   if(m.head){m.head.rotation.z=wobble*.13+a.hit*.19;m.head.rotation.x=a.pitch;}
   if(m.tell){m.tell.visible=Boolean(e.wind);m.tell.material.opacity=prefs.reduced?.83:.69+.24*a.aim;}
   if(m.entrance){m.entrance.visible=e.entranceUntil>now;m.entrance.material.opacity=prefs.reduced?.62:.55+.19*Math.sin(now*7);}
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
   g.obj.position.set(gr.x,gr.y,gr.z);g.obj.rotation.set(now*8,now*7,0);
   g.ring.visible=!gr.friendly;g.ring.position.set(gr.tx,supportAt(gr.tx,gr.tz,gr.y,game.objects,.05)+.047,gr.tz);g.ring.material.opacity=prefs.reduced?.72:.59+Math.sin(now*(gr.life<.45?24:11))*.29;
  }
  for(const [id,g] of bMeshes)if(!game.bolts.some(b=>b.id===id)){discardProp(g);bMeshes.delete(id);}
  for(const b of game.bolts){
   let g=bMeshes.get(b.id);if(!g){g=new T.Group();cube(g,b.kind==='lancer'?lancerMat:b.kind==='ranged'?rangedMat:projectileMat,0,0,0,b.kind==='lancer'?.08:.13,.12,b.kind==='lancer'?1.7:b.kind==='ranged'?1:.7);visual.sprite(g,b.kind==='lancer'?0xc497ff:b.kind==='ranged'?0x80cfff:0xff532e,0,0,0,.91,.75);scene.add(g);bMeshes.set(b.id,g);}
   g.position.set(b.x,b.y,b.z);g.rotation.y=Math.atan2(b.vx,b.vz);g.rotation.x=-Math.atan2(b.vy,Math.hypot(b.vx,b.vz));
  }
  for(const [id,g] of lootMeshes)if(!game.loot.some(l=>l.id===id)){discardProp(g);lootMeshes.delete(id);}
  for(const item of game.loot){
   let g=lootMeshes.get(item.id);if(!g){g=new T.Group();scene.add(g);lootMeshes.set(item.id,g);const mat=item.type==='perk'?perkMat[item.perk]:item.type==='heal'?healMat:(ammoMat[item.ammo]??ammoMat.pistol);cube(g,pickupBase,0,0,0,.39,.21,.28);cube(g,mat,0,.119,0,.29,.043,.20);
    if(item.type==='heal'){cube(g,pickupBase,0,.147,0,.05,.025,.14);cube(g,pickupBase,0,.147,0,.14,.025,.05);}else for(const x of [-.095,0,.095])cube(g,pickupBase,x,.145,0,.031,.021,.145);
    visual.sprite(g,item.type==='perk'?perks[item.perk].color:item.type==='heal'?0x7bffb6:(ammoTint[item.ammo]??0xecb56a),0,0,0,.91,.43);}
   g.position.set(item.x,item.y+.32+(prefs.reduced?0:Math.sin(now*3+item.id)*.11),item.z);g.rotation.y=prefs.reduced?0:now*1.35;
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
  const scoped=mode==='play'&&p.aiming&&optic>0&&aimBlend>.81;
  $('scope').hidden=!scoped;rig.visible=!scoped;
  const stow=stowFrom&&game.clock-drawAt<.055?Math.min(1,(game.clock-drawAt)/.055):0;
  const shown=stowFrom&&game.clock-drawAt<.055?stowFrom:p.gun;
  if(selected!==shown){gmodels[selected].visible=false;gmodels[shown].visible=true;selected=shown;if(!viewProfile(shown))kick=.075;}
  const move=Math.hypot(p.vx,p.vz);
  if(mode==='play')bob+=dt*(move>5.2?13:9.5);
  const reduced=prefs.reduced;
  aimBlend=lerp(aimBlend,p.aiming?1:0,1-Math.exp(-dt*aimSmoothing(p.gun)));
  const baseFov=clamp(prefs.fieldOfView,60,96);
  sprintBlend=reduced?0:lerp(sprintBlend,p.stance==='sprint'?1:0,1-Math.exp(-dt*9));
  const fov=baseFov-aimBlend*(optic?baseFov-2*Math.atan(Math.tan(baseFov*Math.PI/360)/optic)*180/Math.PI:12)+4*sprintBlend*(1-aimBlend);if(Math.abs(cam.fov-fov)>.015){cam.fov=fov;cam.updateProjectionMatrix();}
  const sway=reduced?0:Math.min(1,move/5)*(1-aimBlend*.84);
  const cameraBob=clamp(prefs.headBob,0,1)*sway;
  landing*=Math.exp(-dt*13);
  const plane=cam.near*Math.hypot(1,Math.tan(cam.fov*Math.PI/360)*Math.hypot(1,cam.aspect));
  const eyeOffset=Math.sin(bob*2)*.014*cameraBob-(reduced||prefs.noLandingDip?0:landing*.052);
  cam.position.set(p.x,safeEyeHeight(p,eyeOffset,game.objects,plane+.028),p.z);
  cam.rotation.set(p.pitch,p.yaw,reduced?0:Math.sin(bob)*.004*cameraBob+(p.slide?.044:0));
  kick=lerp(kick,0,Math.min(1,dt*12));kickSide=lerp(kickSide,0,Math.min(1,dt*13));
  const phase=p.reload?1-p.reload/p.reloadTotal:0,reload=p.reload?Math.sin(phase*Math.PI):0;
  paintView(shown);
  const profile=viewProfile(shown);
  const cp=Math.cos(p.pitch);
  nearRay.x=-Math.sin(p.yaw)*cp;nearRay.y=Math.sin(p.pitch);nearRay.z=-Math.cos(p.yaw)*cp;
  nearOrigin.x=p.x;nearOrigin.y=p.y+p.eye;nearOrigin.z=p.z;
  if(mode==='play'&&game.clock>=nearNext){
   nearTarget=wallPose(solidRay(nearOrigin,nearRay,.86,game.objects));nearNext=game.clock+.033;
  }
  near=lerp(near,nearTarget,1-Math.exp(-dt*19));
  const moveFX=!reduced&&!prefs.lowWeaponMotion;
  const sprintPose=moveFX&&p.stance==='sprint'&&game.clock-lastShot>.19&&!p.reload;
  sprintLower=lerp(sprintLower,sprintPose?.72:0,1-Math.exp(-dt*(sprintPose?10:24)));
  for(const [name,g] of Object.entries(gloveRigs))if(g)g.root.visible=name===shown;
  standardHands.visible=!gloveRigs[shown];
  if(profile)applyView(shown,sampleView(shown,aimBlend,bob,Math.min(1,move/5),stow));
  else{
  rig.scale.setScalar(1);
  rig.position.set(lerp(.29,.035,aimBlend)+Math.sin(bob)*.034*sway,lerp(-.32,-.161,aimBlend)+Math.cos(bob*2)*.029*sway-reload*.26-Math.max(near,sprintLower)*.08,-.57+(moveFX?kick:0)+reload*.10);
  const shake=w.heat&&kit.vent&&!reduced?Math.sin(visualClock*72)*.032*Math.min(1,kit.vent/.33):0;
  rig.rotation.set(.026+(moveFX?kick*.72:0)-reload*.43+(moveFX?shake:0),-.035+(moveFX?kickSide+shake*.65:0),-.09*(1-aimBlend)+reload*.38);
  frameView(rig,viewBounds[shown],cam,aimBlend);
  }
  if(profile)emitter.position.copy(tip.set(...profile.muzzle));
  else emitter.position.set(0,.04,barrelEnds[p.gun]??muzzle[p.gun]??muzzle[w.base]??-.9);
  flash=Math.max(0,flash-dt);const flashOff=reduced||prefs.noMuzzleFlash;emitter.material.opacity=flashOff?0:Math.min(.87,flash*13);flashLamp.color.setHex(shotTone||0xffa969);flashLamp.intensity=flashOff?0:flash*110;
  hurt=Math.max(0,hurt-dt*1.48);
  const critical=clamp((37-p.hp)/37,0,1),pulse=reduced?.47:.42+Math.sin(game.clock*5.9)*.22;
  $('damage').style.opacity=String(mode==='play'&&!prefs.noDamagePulse?Math.min(.84,Math.max(hurt*(reduced?.45:1),critical*pulse)):0);
  $('hp').classList.toggle('critical',p.hp<=32);

  shieldFlash=Math.max(0,shieldFlash-dt*2.4);$('shieldDamage').style.opacity=mode==='play'&&!prefs.noDamagePulse?String(shieldFlash):'0';
  mark=Math.max(0,mark-dt);if(!mark)$cross.className='';
  $cross.style.setProperty('--gap',7+Math.min(7,kick*75)+sway*2+'px');
 }
 let last=performance.now();showScreen();
 // Compile the normal scenery while the title screen is visible. Gameplay
 // does not depend on driver support for asynchronous shader compilation.
 void renderer.compileAsync(scene,cam).catch(()=>{});

 renderer.setAnimationLoop(now=>{
  const simDelta=clamp((now-last)/1000,.001,.125),dt=Math.min(simDelta,.05);last=now;visualClock+=dt;
  if(now>=audioAt){
   audioAt=now+130;
   sceneZone=audioScene(game.player,buildings,interiors);
   updateAtmosphere(sceneZone,mode==='play',game.phase==='fight'&&(game.wave%5===0||game.player.hp<40));
  }
  const pad=padInput(dt);
  if(mode==='play'){
   if(pendingRadio&&game.clock>.27){callRadio(pendingRadio);pendingRadio=null;}
   if(game.clock>=radioUntil)$('radioCaption').hidden=true;
   const bind=keyboard.get(),f=clamp(Number(keys.has(bind.forward))-Number(keys.has(bind.back))-(pad?.y??0),-1,1);
   const s=clamp(Number(keys.has(bind.right))-Number(keys.has(bind.left))+(pad?.x??0),-1,1);
   const crouch=keys.has(bind.crouch)||pad?.crouch;
   const pointerLocked=document.pointerLockElement===renderer.domElement;
   const mouseAim=pointerLocked?(prefs.aimMode==='toggle'?aimToggle:dragging):fallback&&(prefs.aimMode==='toggle'?aimToggle:keys.has(bind.fallbackAim));
   const continuous={forward:f,side:s,sprint:pace.active()||pad?.sprint,crouch,fire:fire||pad?.fire,skip:keys.has(bind.jump)||pad?.skip,aim:pad?.aim||mouseAim};
   let remaining=simDelta,edges={slide:wantSlide,jump:wantJump,pressed:pressed||pad?.pressed,throwGrenade:wantGrenade,reload:wantReload,use:wantUse,switch:wantSwitch,upgrade:wantUpgrade,power:wantPower,buyPower:wantBuy};
   while(remaining>.00005){
    const slice=Math.min(remaining,1/55);
    game.tick(slice,{...continuous,...edges});edges={};remaining-=slice;
   }
   pressed=false;wantGrenade=false;wantReload=false;wantUse=false;wantSwitch=0;wantJump=false;wantSlide=false;wantUpgrade=undefined;wantPower=undefined;wantBuy=undefined;
   let viewAmmoChanged=false;
   for(const e of game.drain()){
    process(e);
    if(viewProfile(e.weapon)&&['shot','loaded','equip'].includes(e.kind))viewAmmoChanged=true;
   }
   if(drawPending&&(!viewProfile(game.player.gun)||shotAt>=drawAt))drawPending=false;
   if(drawPending&&game.clock-drawAt>=(stowFrom ? .085 : .05)){sound(viewProfile(game.player.gun).drawCue);drawPending=false;}
   if(stowFrom&&game.clock-drawAt>=.22)stowFrom=null;
   if(viewAmmoChanged&&viewProfile(game.player.gun))updateAmmo();
   if(now>=uiAt){updateHUD();uiAt=now+48;}
   syncModels(dt);afterglow.sync(game,dt,prefs.reduced);markers.sync(game,prefs.reduced);syncStorm(game.contract);
  }
  pose(dt);if(mode==='play')numbers.sync(game,prefs.reduced,cam);afterglow.weather(mode==='menu'?visualClock:game.clock,mode==='menu'?cam.position:game.player,prefs.reduced);visual.weather(mode==='pause'||mode==='inventory'||mode==='shop'?0:dt,mode==='menu'?visualClock:game.clock,prefs.reduced,game.stations,game.wave);renderer.render(scene,cam);
 });
}
