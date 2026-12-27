import * as T from 'three';
import {Game,weapons,upgradeCost,upgradeRank,maxRank} from './sim.js';
import {groundAt} from './world.js';
import {radar} from './radar.js';
import {art,cube,enemy,gun,hands,light} from './art.js';
import {awake,sound,volume} from './sfx.js';
import './style.css';

const $=id=>document.getElementById(id), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,x)=>a+(b-a)*x;
const safeRead=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
const safeWrite=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{/* Private context. */}};
const prefs={sensitivity:1,volume:.55,quality:'balanced',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,...safeRead('blackout:prefs',{})};
let best=Number(safeRead('blackout:score',0))||0;
let game=new Game(), mode='menu', fire=false, pressed=false, wantReload=false,wantUse=false,wantSwitch=0,wantJump=false,wantSlide=false,wantUpgrade,terminalOpen=false,dragging=false, acquired=false, fallback=false;
let visualClock=0, kick=0,kickSide=0,mark=0,bob=0,flash=0,hurt=0,aimBlend=0,announceUntil=0,feedUntil=0,uiAt=0,selected='ar',visual,shotTone=0;
const keys=new Set(), eMeshes=new Map(), bMeshes=new Map(),gMeshes=new Map(),lootMeshes=new Map(), shots=[];
const $view=$('viewport'),$screen=$('screen'),$hud=$('hud'),$title=$('title'),$cross=$('cross'),$announce=$('announce'),$hint=$('hint'),$feed=$('feed');
const slots=$('slots');Object.entries(weapons).forEach(([k,w],j)=>{const s=document.createElement('span');s.textContent=j+1;const t=document.createElement('strong');t.textContent=' '+w.name.slice(0,3);s.append(t);s.title=w.name;s.dataset.gun=k;slots.append(s);});
let renderer;
try{
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});
}catch{
 $('tag').textContent='WebGL 2 is unavailable. Try an updated desktop Chrome, Edge or Firefox with hardware acceleration enabled.';
 $('play').disabled=true;
}
if(renderer)boot();

function boot(){
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.38;
 renderer.setClearColor(0x101b2b);
 renderer.domElement.id='world';
 $view.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x111e30);scene.fog=new T.FogExp2(0x172639,.015);
 const cam=new T.PerspectiveCamera(70,1,.036,145);cam.rotation.order='YXZ';scene.add(cam);
 const sky=new T.HemisphereLight(0xb3c9fc,0x716672,1.83);scene.add(sky);
 const moon=new T.DirectionalLight(0x9ec9ff,2.35);moon.position.set(-17,33,-13);scene.add(moon);
 const wash=new T.DirectionalLight(0xd69283,.56);wash.position.set(19,11,20);scene.add(wash);
 visual=art(scene,prefs.quality==='high');
 const rig=new T.Group();cam.add(rig);hands(rig);
 const gmodels={};for(const k of Object.keys(weapons)){const m=gun(k);rig.add(m);m.visible=k==='ar';gmodels[k]=m;}
 const emitter=visual.sprite(rig,0xffbf73,0,.04,-.51,.36,0);
 const flashLamp=new T.PointLight(0xffab69,0,5,2);flashLamp.position.set(0,.10,-1.1);cam.add(flashLamp);
 const fx=new T.Group();scene.add(fx);const projectileMat=light(0xff6248),ammoMat=light(0xffd488),healMat=light(0x9bffd5),pickupBase=light(0x344752);
 const $terminal=$('terminal');
 for(const b of $terminal.querySelectorAll('button'))b.onclick=()=>{if(terminalOpen)wantUpgrade=b.dataset.upgrade;};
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
 $('settings').onclick=()=>tex.showModal();
 $('pause').onclick=()=>pause();
 $('play').onclick=()=>{
  awake();if(mode==='menu'||mode==='dead')reset();mode='play';$screen.hidden=true;$hud.hidden=false;$('fallback').hidden=true;
  if(document.pointerLockElement!==renderer.domElement){
   try{
    const task=renderer.domElement.requestPointerLock?.();
    if(!renderer.domElement.requestPointerLock)fallbackEnable();
    else if(task?.catch)task.catch(fallbackEnable);
   }catch{fallbackEnable();}
  }
  updateHUD();
 };
 function fallbackEnable(){if(mode==='play'&&!document.pointerLockElement){fallback=true;$('fallback').hidden=false;}}
 document.addEventListener('pointerlockerror',fallbackEnable);
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===renderer.domElement){acquired=true;fallback=false;$('fallback').hidden=true;}
  else if(acquired){acquired=false;if(mode==='play')pause();}
 });
 function pause(){
  if(mode!=='play')return;
  mode='pause';keys.clear();fire=false;pressed=false;dragging=false;terminalOpen=false;$('fallback').hidden=true;
  if(document.pointerLockElement)document.exitPointerLock();
  showScreen();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 window.addEventListener('blur',()=>{keys.clear();fire=false;pressed=false;dragging=false;});
 window.addEventListener('keydown',e=>{
  if(mode!=='play')return;
  if(['KeyW','KeyA','KeyS','KeyD','KeyR','KeyE','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Escape','Digit1','Digit2','Digit3','Digit4','Digit5','KeyC','ControlLeft','ControlRight','KeyZ','KeyX','KeyV'].includes(e.code))e.preventDefault();
  if(e.code==='Escape'){pause();return;}keys.add(e.code);
  if(!e.repeat){
   if(e.code==='KeyR')wantReload=true;
   if(e.code==='KeyE'){if(game.canUpgrade())terminalOpen=!terminalOpen;else wantUse=true;}
   if(/^Digit[1-5]$/.test(e.code))wantSwitch=Number(e.code.at(-1));
   if(e.code==='Space')wantJump=true;
   if(['KeyC','ControlLeft','ControlRight'].includes(e.code))wantSlide=true;
   if(terminalOpen&&['KeyZ','KeyX','KeyV'].includes(e.code))wantUpgrade={KeyZ:'damage',KeyX:'handling',KeyV:'armor'}[e.code];
  }
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 $view.addEventListener('contextmenu',e=>e.preventDefault());
 $view.addEventListener('mousedown',e=>{
  if(mode!=='play')return;
  if(e.button===0){pressed=true;fire=true;}
  if(e.button===2)dragging=true;
 });
 window.addEventListener('mouseup',e=>{if(e.button===0)fire=false;if(e.button===2)dragging=false;});
 window.addEventListener('mousemove',e=>{
  if(mode!=='play'||!(document.pointerLockElement===renderer.domElement||fallback&&dragging))return;
  const p=game.player;
  p.yaw-=(e.movementX||0)*.00235*prefs.sensitivity;p.pitch=clamp(p.pitch-(e.movementY||0)*.00215*prefs.sensitivity,-1.3,1.28);
 });
 function reset(){
  game=new Game();announceUntil=0;feedUntil=0;mark=0;kick=0;kickSide=0;hurt=0;flash=0;aimBlend=0;keys.clear();fire=false;pressed=false;wantReload=false;wantUse=false;wantSwitch=0;wantJump=false;wantSlide=false;wantUpgrade=undefined;terminalOpen=false;
  for(const [id,m] of eMeshes){scene.remove(m.g);m.rings?.material.dispose();m.shadow.material.dispose();}eMeshes.clear();
  for(const o of bMeshes.values())discardProp(o);bMeshes.clear();
  for(const o of gMeshes.values())discardGrenade(o);gMeshes.clear();
  for(const o of lootMeshes.values())discardProp(o);lootMeshes.clear();
  for(const s of shots)discardFx(s);shots.length=0;
  announce('SIGNAL FOUND','Prepare for contact',3.4);
 }
 function showScreen(){
  $screen.hidden=false;$hud.hidden=true;$('results').hidden=mode!=='dead';$('brief').hidden=mode!=='menu';
  if(mode==='dead'){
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
 function process(e){
  if(e.kind==='wave'){
   announce(e.heavy?'⚠  HEAVY INCURSION':e.hounds?'⚠  HOUND PACK':'COMBAT PHASE','Wave '+String(e.wave).padStart(2,'0'),(e.heavy||e.hounds)?3.5:2.1,e.heavy||e.hounds);sound('wave',e.heavy);
  }else if(e.kind==='shot'){
   const origin=vec(e.origin).add(new T.Vector3(.17,-.17,-.58).applyEuler(new T.Euler(game.player.pitch,game.player.yaw,0,'YXZ')));
   for(const r of e.tr){if(e.weapon==='laser')beam(origin,vec(r.end),e.color);else line(origin,vec(r.end),e.color,e.weapon==='rail'?.15:.092);if(r.impact)sparks(r.end,e.hits?0xffae62:e.color,e.tr.length>1?2:7);}
   kick=Math.min(.21,kick+(e.weapon==='scatter'?.14:e.weapon==='rail'?.15:e.weapon==='laser'?.018:e.weapon==='smg'?.041:.064));kickSide=(Math.random()-.5)*.075;flash=.070;shotTone=e.color;sound('shot',e.weapon);
   if(e.hits){mark=.17;$cross.className=e.kills?'kill':'hit';sound(e.kills?'kill':'hit');}
  }else if(e.kind==='kill'){
   sparks({x:e.enemy.x,y:e.enemy.y+e.enemy.h*.55,z:e.enemy.z},0xff6848,e.enemy.kind==='heavy'?24:12);
  }else if(e.kind==='hurt'){hurt=.65;sound('hurt');}
  else if(e.kind==='death'||e.kind==='dead'){
   mode='dead';keys.clear();fire=false;pressed=false;if(document.pointerLockElement)document.exitPointerLock();
   if(game.score>best){best=game.score;safeWrite('blackout:score',best);}showScreen();
  }else if(e.kind==='clear'){announce('SECTOR SECURE','+'+e.payout+' credits',2.6);sound('pickup');}
  else if(e.kind==='cache'){feed(weapons[e.weapon].name+(e.weapon==='laser'?' · HEAT PURGED':' · RESERVE TOPPED UP'));sound('cache');}
  else if(e.kind==='pickup'){feed(e.type==='heal'?'+ HEALTH RECOVERED':'+ AMMUNITION');sound('pickup');}
  else if(e.kind==='upgrade'){feed((e.upgrade==='armor'?'ARMOR':weapons[e.weapon].name)+' · UPGRADE '+e.rank);sound('cache');}
  else if(e.kind==='upgradeDenied'){feed(e.reason);sound('dry');}
  else if(e.kind==='blast'){blast(e);sound('blast');}
  else if(e.kind==='overheat'){feed('BEAM OVERHEATED · COOLING');sound('vent');}
  else if(e.kind==='shieldBreak'){feed('SHIELD BROKEN');sparks(e.point,0x93eeff,16);sound('shieldBreak');}
  else if(e.kind==='shieldHit'){sparks(e.point,0xa2f1ff,7);}
  else if(e.kind==='boltImpact')sparks(e,0xff5636,9);
  else if(['reload','loaded','dry','bolt','charge','slide','land','vent','lunge','grenadeWind','throw'].includes(e.kind))sound(e.kind);
 }
 function updateHUD(){
  const p=game.player,w=weapons[p.gun],a=p.kit[p.gun],n=game.wave;
  $('hp').textContent=Math.ceil(p.hp);$('healthFill').style.width=p.hp+'%';$('healthFill').style.background=p.hp<32?'#ff6957':'';$('staminaFill').style.width=p.stamina+'%';
  $('score').textContent=String(game.score).padStart(6,'0');$('credits').textContent=game.credits;
  $('armor').textContent='ARMOR '+p.armor+'/'+maxRank+(p.armor?' · −'+Math.round(p.armor*8.2)+'% DMG':'');
  $('waveNumber').textContent=String(Math.max(1,n)).padStart(2,'0');
  const danger=game.phase==='fight'&&n%5===0,hounds=game.phase==='fight'&&n%4===0;
  $('waveLabel').textContent=danger?'HEAVY WAVE':hounds?'HOUND WAVE':'WAVE';$('waveNumber').parentNode.classList.toggle('raid',danger||hounds);
  $('hostileCount').textContent=game.phase==='break'?'INCOMING  '+Math.max(0,Math.ceil(game.wait))+'s':game.enemies.length+game.queue.length+' HOSTILES';
  $('weaponName').textContent=w.name;$('weaponClass').textContent=w.class;
  $('mag').textContent=w.heat?Math.round(a.heat*100):String(a.mag).padStart(2,'0');$('stock').textContent=w.heat?'HEAT':a.stock;
  $('stock').parentElement.firstChild.textContent=w.heat?'% ':'/ ';
  $('reloadFill').style.width=(w.heat?a.heat*100:p.reload?100*Math.max(0,1-p.reload/game.reloadTime()):0)+'%';
  $('reloadFill').style.background=w.heat&&a.heat>.73?'#ffa573':'';
  const ammoNote=$('ammoNote');ammoNote.textContent=w.heat?(a.vent?'COOLING':'R / VENT'):p.reload?'RELOADING':!a.mag&&!a.stock?'FIND AMMO / SALVAGE':'R / RELOAD';
  ammoNote.classList.toggle('hot',w.heat&&a.heat>.72);
  for(const s of slots.children){const k=s.dataset.gun;s.classList.add('owned');s.classList.toggle('current',p.gun===k);}
  if(terminalOpen&&!game.canUpgrade())terminalOpen=false;
  $terminal.hidden=!terminalOpen;
  if(terminalOpen){
   $('terminalWeapon').textContent=w.name+' / '+game.credits+' CREDITS';
   for(const b of $terminal.querySelectorAll('button')){
    const k=b.dataset.upgrade,r=upgradeRank(p,k),cost=upgradeCost(p,k);
    if(k==='handling')b.querySelector('span').textContent=w.heat?'Heat capacity':'Reload speed';
    b.querySelector('b').textContent=r+'/'+maxRank;b.querySelector('strong').textContent=r===maxRank?'MAX':cost;
    b.classList.toggle('low',cost>game.credits||r===maxRank);
   }
  }
  const station=game.nearby();
  $hint.innerHTML=game.canUpgrade()&&!terminalOpen?'<b>E</b> / GRIDWORKS UPGRADES':station?(station.ready>game.clock?'CACHE RECOVERING · '+Math.ceil(station.ready-game.clock)+'s':'<b>E</b> / RESUPPLY '+weapons[station.weapon].name):'';
  $('hazard').hidden=!game.grenades.some(g=>Math.hypot(p.x-g.tx,p.z-g.tz)<g.r+1.2);
  $announce.hidden=game.clock>announceUntil||!announceUntil;$feed.hidden=game.clock>feedUntil;
  radar($('radar'),game);
 }
 function discardProp(g){scene.remove(g);for(const v of g.children)if(v.isSprite)v.material.dispose();}
 function discardGrenade(entry){discardProp(entry.obj);scene.remove(entry.ring);entry.ring.geometry.dispose();entry.ring.material.dispose();}
 function syncModels(dt){
  const now=game.clock;const alive=new Set(game.enemies.map(x=>x.id));
  for(const [id,o] of eMeshes)if(!alive.has(id)){scene.remove(o.g);o.rings?.material.dispose();o.shadow?.material?.dispose();eMeshes.delete(id);}
  for(const e of game.enemies){
   let m=eMeshes.get(e.id);
   if(!m){m=enemy(e.kind);scene.add(m.g);eMeshes.set(e.id,m);}
   const dog=e.kind==='hound',wobble=prefs.reduced?0:Math.sin(now*(dog?14:e.kind==='heavy'?5:8)+e.id)*.56;
   const q=m.g,jump=e.lunge?Math.sin(e.lunge/.30*Math.PI)*.43:0;
   q.position.set(e.x,e.y+Math.abs(wobble)*.048,e.z);q.rotation.y=e.yaw;
   m.legs.forEach((body,i)=>{body.rotation.x=(i%2?-1:1)*wobble*(dog?1.24:1);body.position.y=dog?.60+jump:.92;});
   m.arms.forEach((body,i)=>body.rotation.x=(i%2?1:-1)*wobble*.75-(e.wind?e.kind==='grenadier'?1.82:1.05:0));
   m.head.rotation.z=wobble*.14;m.torso.scale.z=dog?.96:e.flash?.44:.40;
   if(m.rings)m.rings.material.opacity=e.wind?.84:.36;
   if(m.shield){m.shield.visible=e.shield>0;m.shield.rotation.x=e.attack<.14?.09:0;}
   if(m.tail){m.tail.rotation.y=wobble*.32;m.head.position.y=.79+jump*.54;m.torso.position.y=.64+jump*.63;}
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
   g.ring.position.set(gr.tx,groundAt(gr.tx,gr.tz)+.047,gr.tz);g.ring.material.opacity=prefs.reduced?.72:.59+Math.sin(now*(gr.life<.45?24:11))*.29;
  }
  for(const [id,g] of bMeshes)if(!game.bolts.some(b=>b.id===id)){discardProp(g);bMeshes.delete(id);}
  for(const b of game.bolts){
   let g=bMeshes.get(b.id);if(!g){g=new T.Group();cube(g,projectileMat,0,0,0,.16,.17,.7);visual.sprite(g,0xff532e,0,0,0,.91,.75);scene.add(g);bMeshes.set(b.id,g);}
   g.position.set(b.x,b.y,b.z);g.rotation.y=Math.atan2(b.vx,b.vz);g.rotation.x=-Math.atan2(b.vy,Math.hypot(b.vx,b.vz));
  }
  for(const [id,g] of lootMeshes)if(!game.loot.some(l=>l.id===id)){discardProp(g);lootMeshes.delete(id);}
  for(const item of game.loot){
   let g=lootMeshes.get(item.id);if(!g){g=new T.Group();scene.add(g);lootMeshes.set(item.id,g);const mat=item.type==='heal'?healMat:ammoMat;cube(g,pickupBase,0,0,0,.39,.21,.28);cube(g,mat,0,.119,0,.29,.043,.20);
    if(item.type==='heal'){cube(g,pickupBase,0,.147,0,.05,.025,.14);cube(g,pickupBase,0,.147,0,.14,.025,.05);}else for(const x of [-.095,0,.095])cube(g,pickupBase,x,.145,0,.031,.021,.145);
    visual.sprite(g,item.type==='heal'?0x7bffb6:0xecb56a,0,0,0,.91,.43);}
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
  const scoped=mode==='play'&&p.aiming&&p.gun==='rail'&&aimBlend>.81;
  $('scope').hidden=!scoped;rig.visible=!scoped;
  if(selected!==p.gun){gmodels[selected].visible=false;gmodels[p.gun].visible=true;selected=p.gun;kick=.075;}
  const move=Math.hypot(p.vx,p.vz);
  if(mode==='play')bob+=dt*(move>5.2?13:9.5);
  const reduced=prefs.reduced;
  aimBlend=lerp(aimBlend,p.aiming?1:0,Math.min(1,dt*14));
  const fov=70-aimBlend*(p.gun==='rail'?29:12);if(Math.abs(cam.fov-fov)>.015){cam.fov=fov;cam.updateProjectionMatrix();}
  const sway=reduced?0:Math.min(1,move/5)*(1-aimBlend*.84);
  cam.position.set(p.x,p.y+p.eye+Math.sin(bob*2)*.028*sway,p.z);cam.rotation.set(p.pitch,p.yaw,reduced?0:Math.sin(bob)*.007*sway+(p.slide?.066:0));
  kick=lerp(kick,0,Math.min(1,dt*12));kickSide=lerp(kickSide,0,Math.min(1,dt*13));
  const phase=p.reload?1-p.reload/weapons[p.gun].reload:0,reload=p.reload?Math.sin(phase*Math.PI):0;
  rig.position.set(lerp(.29,.035,aimBlend)+Math.sin(bob)*.034*sway,lerp(-.32,-.161,aimBlend)+Math.cos(bob*2)*.029*sway-reload*.26,-.57+kick+reload*.10);
  rig.rotation.set(.026+kick*.72-reload*.43,-.035+kickSide,-.09*(1-aimBlend)+reload*.38);
  emitter.position.z={ar:-.99,laser:-1.0,smg:-.72,scatter:-1.09,rail:-1.3}[p.gun];
  flash=Math.max(0,flash-dt);emitter.material.opacity=reduced?0:Math.min(.87,flash*13);flashLamp.color.setHex(shotTone||0xffa969);flashLamp.intensity=reduced?0:flash*110;
  hurt=Math.max(0,hurt-dt*1.48);$('damage').style.opacity=String(mode==='play'?hurt*(reduced?.45:1):0);
  mark=Math.max(0,mark-dt);if(!mark)$cross.className='';
  $cross.style.setProperty('--gap',7+Math.min(7,kick*75)+sway*2+'px');
 }
 let last=performance.now();showScreen();
 renderer.setAnimationLoop(now=>{
  const dt=clamp((now-last)/1000,.001,.05);last=now;visualClock+=dt;
  if(mode==='play'){
   const f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
   const s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
   const p=game.player;p.yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*dt*1.1;
   const crouch=['KeyC','ControlLeft','ControlRight'].some(k=>keys.has(k));
   game.tick(dt,{forward:f,side:s,sprint:keys.has('ShiftLeft')||keys.has('ShiftRight'),crouch,slide:wantSlide,jump:wantJump,pressed,fire,aim:dragging&&document.pointerLockElement===renderer.domElement,reload:wantReload,use:wantUse,switch:wantSwitch,upgrade:wantUpgrade});
   pressed=false;wantReload=false;wantUse=false;wantSwitch=0;wantJump=false;wantSlide=false;wantUpgrade=undefined;
   for(const e of game.drain())process(e);
   if(now>=uiAt){updateHUD();uiAt=now+48;}
   syncModels(dt);
  }
  pose(dt);visual.weather(mode==='pause'?0:dt,mode==='menu'?visualClock:game.clock,prefs.reduced,game.stations);renderer.render(scene,cam);
 });
}
