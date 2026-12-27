import * as T from 'three';
import {Game,weapons} from './sim.js';
import {world,stations} from './world.js';
import {art,cube,enemy,gun,hands,light} from './art.js';
import {awake,sound,volume} from './sfx.js';
import './style.css';

const $=id=>document.getElementById(id), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,x)=>a+(b-a)*x;
const safeRead=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
const safeWrite=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{/* Private context. */}};
const prefs={sensitivity:1,volume:.55,quality:'balanced',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,...safeRead('blackout:prefs',{})};
let best=Number(safeRead('blackout:score',0))||0;
let game=new Game(), mode='menu', fire=false, pressed=false, wantReload=false,wantUse=false,wantSwitch=0, dragging=false, acquired=false, fallback=false;
let visualClock=0, kick=0,kickSide=0,mark=0,bob=0,flash=0,hurt=0,aimBlend=0,announceUntil=0,feedUntil=0,uiAt=0,selected='pistol',visual,shotTone=0;
const keys=new Set(), eMeshes=new Map(), bMeshes=new Map(), lootMeshes=new Map(), shots=[];
const $view=$('viewport'),$screen=$('screen'),$hud=$('hud'),$title=$('title'),$cross=$('cross'),$announce=$('announce'),$hint=$('hint'),$feed=$('feed');
const slots=$('slots');Object.entries(weapons).forEach(([k,w],j)=>{const s=document.createElement('span');s.textContent=j+1;s.title=w.name;s.dataset.gun=k;slots.append(s);});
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
 const cam=new T.PerspectiveCamera(67,1,.037,145);cam.rotation.order='YXZ';scene.add(cam);
 const sky=new T.HemisphereLight(0xb3c9fc,0x716672,1.83);scene.add(sky);
 const moon=new T.DirectionalLight(0x9ec9ff,2.35);moon.position.set(-17,33,-13);scene.add(moon);
 const wash=new T.DirectionalLight(0xd69283,.56);wash.position.set(19,11,20);scene.add(wash);
 visual=art(scene,prefs.quality==='high');
 const rig=new T.Group();cam.add(rig);hands(rig);
 const gmodels={};for(const k of Object.keys(weapons)){const m=gun(k);rig.add(m);m.visible=k==='pistol';gmodels[k]=m;}
 const emitter=visual.sprite(rig,0xffbf73,0,.04,-.51,.36,0);
 const flashLamp=new T.PointLight(0xffab69,0,5,2);flashLamp.position.set(0,.10,-1.1);cam.add(flashLamp);
 const fx=new T.Group();scene.add(fx);const projectileMat=light(0xff6248),ammoMat=light(0xffd488),healMat=light(0x9bffd5),pickupBase=light(0x344752);
 const map=$('radar').getContext('2d');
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
  mode='pause';keys.clear();fire=false;pressed=false;dragging=false;$('fallback').hidden=true;
  if(document.pointerLockElement)document.exitPointerLock();
  showScreen();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 window.addEventListener('blur',()=>{keys.clear();fire=false;pressed=false;dragging=false;});
 window.addEventListener('keydown',e=>{
  if(mode!=='play')return;
  if(['KeyW','KeyA','KeyS','KeyD','KeyR','KeyE','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Escape','Digit1','Digit2','Digit3','Digit4'].includes(e.code))e.preventDefault();
  if(e.code==='Escape'){pause();return;}keys.add(e.code);
  if(!e.repeat){if(e.code==='KeyR')wantReload=true;if(e.code==='KeyE')wantUse=true;if(/^Digit[1-4]$/.test(e.code))wantSwitch=Number(e.code.at(-1));if(e.code==='Space'){pressed=true;fire=true;}}
 });
 window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')fire=false;});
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
  game=new Game();announceUntil=0;feedUntil=0;mark=0;kick=0;kickSide=0;hurt=0;flash=0;aimBlend=0;keys.clear();fire=false;pressed=false;wantReload=false;wantUse=false;wantSwitch=0;
  for(const [id,m] of eMeshes){scene.remove(m.g);m.rings?.material.dispose();m.shadow.material.dispose();}eMeshes.clear();
  for(const o of bMeshes.values())discardProp(o);bMeshes.clear();
  for(const o of lootMeshes.values())discardProp(o);lootMeshes.clear();
  for(const s of shots){fx.remove(s.o);s.o.geometry.dispose();s.o.material.dispose();}shots.length=0;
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
 function vec(a){return new T.Vector3(a.x,a.y,a.z);}
 function sparks(at,color,n){
  if(prefs.reduced)return;
  for(let i=0;i<n;i++){
   const a=vec(at),b=a.clone().add(new T.Vector3((Math.random()-.5)*.65,Math.random()*.64,(Math.random()-.5)*.65));
   line(a,b,color,.05+Math.random()*.09,.85);
  }
 }
 function process(e){
  if(e.kind==='wave'){
   announce(e.heavy?'⚠  HEAVY INCURSION':'COMBAT PHASE','Wave '+String(e.wave).padStart(2,'0'),e.heavy?3.5:2.1,e.heavy);sound('wave',e.heavy);
  }else if(e.kind==='shot'){
   const origin=vec(e.origin).add(new T.Vector3(.17,-.17,-.58).applyEuler(new T.Euler(game.player.pitch,game.player.yaw,0,'YXZ')));
   for(const r of e.tr){line(origin,vec(r.end),e.color);if(r.impact)sparks(r.end,e.hits?0xffae62:e.color,e.tr.length>1?2:7);}
   kick=Math.min(.21,kick+(e.weapon==='scatter'?.14:e.weapon==='smg'?.043:.073));kickSide=(Math.random()-.5)*.075;flash=.070;shotTone=e.color;sound('shot',e.weapon);
   if(e.hits){mark=.17;$cross.className=e.kills?'kill':'hit';sound(e.kills?'kill':'hit');}
  }else if(e.kind==='kill'){
   sparks({x:e.enemy.x,y:1.1,z:e.enemy.z},0xff6848,e.enemy.kind==='heavy'?24:12);
  }else if(e.kind==='hurt'){hurt=.65;sound('hurt');}
  else if(e.kind==='death'||e.kind==='dead'){
   mode='dead';keys.clear();fire=false;pressed=false;if(document.pointerLockElement)document.exitPointerLock();
   if(game.score>best){best=game.score;safeWrite('blackout:score',best);}showScreen();
  }else if(e.kind==='clear'){announce('SECTOR SECURE','Resupply while you can',2.6);sound('pickup');}
  else if(e.kind==='cache'){feed(weapons[e.weapon].name+(e.was?' · RESERVE TOPPED UP':' · ACQUIRED'));sound('cache');}
  else if(e.kind==='pickup'){feed(e.type==='heal'?'+ HEALTH RECOVERED':'+ AMMUNITION');sound('pickup');}
  else if(e.kind==='boltImpact')sparks(e,0xff5636,9);
  else if(['reload','loaded','dry','bolt','charge'].includes(e.kind))sound(e.kind);
 }
 function redrawMap(){
  const c=map,p=game.player,S=176;c.clearRect(0,0,S,S);
  c.save();c.translate(88,88);c.scale(2.25,2.25);c.rotate(p.yaw);c.translate(-p.x,-p.z);
  c.fillStyle='#344752';for(const b of world)c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
  c.fillStyle='#9defdb';for(const q of stations){c.beginPath();c.arc(q.x,q.z,.9,0,Math.PI*2);c.fill();}
  for(const e of game.enemies){if(Math.hypot(p.x-e.x,p.z-e.z)>22)continue;c.fillStyle=e.kind==='heavy'?'#ff9b74':'#f66560';c.beginPath();c.arc(e.x,e.z,e.kind==='heavy'?1.32:.81,0,Math.PI*2);c.fill();}
  c.restore();c.strokeStyle='#83c7c34d';c.beginPath();c.arc(88,88,48,0,Math.PI*2);c.stroke();
  c.fillStyle='#fff';c.beginPath();c.moveTo(88,79);c.lineTo(83,94);c.lineTo(88,90);c.lineTo(93,94);c.closePath();c.fill();
 }
 function updateHUD(){
  const p=game.player,w=weapons[p.gun],a=p.kit[p.gun],n=game.wave;
  $('hp').textContent=Math.ceil(p.hp);$('healthFill').style.width=p.hp+'%';$('healthFill').style.background=p.hp<32?'#ff6957':'';$('staminaFill').style.width=p.stamina+'%';
  $('score').textContent=String(game.score).padStart(6,'0');$('waveNumber').textContent=String(Math.max(1,n)).padStart(2,'0');
  const danger=game.phase==='fight'&&n%5===0;
  $('waveLabel').textContent=danger?'HEAVY WAVE':'WAVE';$('waveNumber').parentNode.classList.toggle('raid',danger);
  $('hostileCount').textContent=game.phase==='break'?'INCOMING  '+Math.max(0,Math.ceil(game.wait))+'s':game.enemies.length+game.queue.length+' HOSTILES';
  $('weaponName').textContent=w.name;$('weaponClass').textContent=w.class;$('mag').textContent=String(a.mag).padStart(2,'0');$('stock').textContent=a.stock;
  $('reloadFill').style.width=(p.reload?100*(1-p.reload/w.reload):0)+'%';$('ammoNote').textContent=p.reload?'RELOADING':!a.mag&&!a.stock?'FIND AMMO / SALVAGE':'R / RELOAD';
  for(const s of slots.children){const k=s.dataset.gun;s.classList.toggle('owned',!!p.kit[k]);s.classList.toggle('current',p.gun===k);}
  const station=game.nearby();
  $hint.innerHTML=station?(station.ready>game.clock?'CACHE RECOVERING · '+Math.ceil(station.ready-game.clock)+'s':'<b>E</b> / '+(p.kit[station.weapon]?'RESUPPLY ':'TAKE ')+weapons[station.weapon].name):'';
  $announce.hidden=game.clock>announceUntil||!announceUntil;$feed.hidden=game.clock>feedUntil;
  redrawMap();
 }
 function discardProp(g){scene.remove(g);for(const v of g.children)if(v.isSprite)v.material.dispose();}
 function syncModels(dt){
  const now=game.clock;const alive=new Set(game.enemies.map(x=>x.id));
  for(const [id,o] of eMeshes)if(!alive.has(id)){scene.remove(o.g);o.rings?.material.dispose();o.shadow?.material?.dispose();eMeshes.delete(id);}
  for(const e of game.enemies){
   let m=eMeshes.get(e.id);
   if(!m){m=enemy(e.kind);scene.add(m.g);eMeshes.set(e.id,m);}
   const wobble=prefs.reduced?0:Math.sin(now*(e.kind==='heavy'?5:7)+e.id)*.54;
   const q=m.g;m.g.position.set(e.x,Math.abs(wobble)*.045,e.z);q.rotation.y=e.yaw;
   m.legs[0].rotation.x=wobble;m.legs[1].rotation.x=-wobble;m.arms[0].rotation.x=-wobble*.75-(e.wind?1.05:0);m.arms[1].rotation.x=wobble*.75-(e.wind?1.05:0);m.head.rotation.z=wobble*.14;
   m.torso.scale.z=e.flash?.44:.40;
   if(m.rings)m.rings.material.opacity=e.wind?.84:.36;
  }
  for(const [id,g] of bMeshes)if(!game.bolts.some(b=>b.id===id)){discardProp(g);bMeshes.delete(id);}
  for(const b of game.bolts){
   let g=bMeshes.get(b.id);if(!g){g=new T.Group();cube(g,projectileMat,0,0,0,.16,.17,.7);visual.sprite(g,0xff532e,0,0,0,.91,.75);scene.add(g);bMeshes.set(b.id,g);}
   g.position.set(b.x,b.y,b.z);g.rotation.y=Math.atan2(b.vx,b.vz);
  }
  for(const [id,g] of lootMeshes)if(!game.loot.some(l=>l.id===id)){discardProp(g);lootMeshes.delete(id);}
  for(const item of game.loot){
   let g=lootMeshes.get(item.id);if(!g){g=new T.Group();scene.add(g);lootMeshes.set(item.id,g);const mat=item.type==='heal'?healMat:ammoMat;cube(g,pickupBase,0,0,0,.39,.21,.28);cube(g,mat,0,.119,0,.29,.043,.20);
    if(item.type==='heal'){cube(g,pickupBase,0,.147,0,.05,.025,.14);cube(g,pickupBase,0,.147,0,.14,.025,.05);}else for(const x of [-.095,0,.095])cube(g,pickupBase,x,.145,0,.031,.021,.145);
    visual.sprite(g,item.type==='heal'?0x7bffb6:0xecb56a,0,0,0,.91,.43);}
   g.position.set(item.x,.32+(prefs.reduced?0:Math.sin(now*3+item.id)*.11),item.z);g.rotation.y=prefs.reduced?0:now*1.35;
  }
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.age+=dt;if(s.age>=s.time){fx.remove(s.o);s.o.geometry.dispose();s.o.material.dispose();shots.splice(i,1);}else{s.o.material.opacity=s.alpha*(1-s.age/s.time);}}
 }
 function pose(dt){
  const p=game.player;
  if(mode==='menu'){
   if(cam.fov!==67){cam.fov=67;cam.updateProjectionMatrix();}
   cam.position.set(3.7+Math.sin(visualClock*.16)*.92,2.35,13.7+Math.cos(visualClock*.16)*.45);
   cam.rotation.set(-.055+Math.sin(visualClock*.14)*.008,-.115+Math.sin(visualClock*.17)*.055,0);rig.visible=false;return;
  }
  rig.visible=true;
  if(selected!==p.gun){gmodels[selected].visible=false;gmodels[p.gun].visible=true;selected=p.gun;kick=.075;}
  const move=Math.hypot(p.vx,p.vz);
  if(mode==='play')bob+=dt*(move>5.2?13:9.5);
  const reduced=prefs.reduced;
  aimBlend=lerp(aimBlend,p.aiming?1:0,Math.min(1,dt*14));
  const fov=67-aimBlend*(p.gun==='rail'?19:10);if(Math.abs(cam.fov-fov)>.015){cam.fov=fov;cam.updateProjectionMatrix();}
  const sway=reduced?0:Math.min(1,move/5)*(1-aimBlend*.84);
  cam.position.set(p.x,1.66+Math.sin(bob*2)*.029*sway,p.z);cam.rotation.set(p.pitch,p.yaw,reduced?0:Math.sin(bob)*.006*sway);
  kick=lerp(kick,0,Math.min(1,dt*12));kickSide=lerp(kickSide,0,Math.min(1,dt*13));
  const phase=p.reload?1-p.reload/weapons[p.gun].reload:0,reload=p.reload?Math.sin(phase*Math.PI):0;
  rig.position.set(lerp(.29,.035,aimBlend)+Math.sin(bob)*.034*sway,lerp(-.32,-.161,aimBlend)+Math.cos(bob*2)*.029*sway-reload*.26,-.57+kick+reload*.10);
  rig.rotation.set(.026+kick*.72-reload*.43,-.035+kickSide,-.09*(1-aimBlend)+reload*.38);
  emitter.position.z={pistol:-.50,smg:-.69,scatter:-1.01,rail:-.94}[p.gun];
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
   game.tick(dt,{forward:f,side:s,sprint:keys.has('ShiftLeft')||keys.has('ShiftRight'),pressed,fire,aim:dragging&&document.pointerLockElement===renderer.domElement,reload:wantReload,use:wantUse,switch:wantSwitch});pressed=false;wantReload=false;wantUse=false;wantSwitch=0;
   for(const e of game.drain())process(e);
   if(now>=uiAt){updateHUD();uiAt=now+48;}
   syncModels(dt);
  }
  pose(dt);visual.weather(mode==='pause'?0:dt,mode==='menu'?visualClock:game.clock,prefs.reduced,game.stations);renderer.render(scene,cam);
 });
}
