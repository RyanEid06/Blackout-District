import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sectorLabel} from '../src/encounters.js';
import {weakSpots} from '../src/surge.js';
const [html,out]=process.argv.slice(2);
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--enable-gpu','--use-angle=d3d11']});
try{
 const url=pathToFileURL(resolve(html)).href;
 for(const [width,height] of [[1280,720],[960,580]])for(const hudScale of [1,1.2]){
  const c=await b.newContext({offline:true,viewport:{width,height}});
  const p=await c.newPage(),faults=[];p.on('pageerror',e=>faults.push(e.message));
  await p.addInitScript(hudScale=>{
   localStorage.setItem('blackout:prefs',JSON.stringify({hudScale,subtitleScale:1.35}));
   localStorage.setItem('blackout:keys',JSON.stringify({map:'KeyN'}));
  },hudScale);
  await p.goto(url);await p.locator('#play').click();
  await p.waitForFunction(()=>window.qaBlackout().mode==='play');
  await p.evaluate(()=>{
   const g=window.qaBlackout().game;g.wave=1;g.phase='fight';g.queue=['drone'];g.spawnDelay=200;g.credits=545;
  });
  await p.waitForTimeout(250);
  assert.equal(await p.getByText(/Volt-9 is affordable/).isVisible(),false);
  await p.evaluate(()=>{const g=window.qaBlackout().game;g.phase='break';g.wait=80;});
  await p.locator('#onboardingTip').filter({hasText:/Press N.*ARMORY/}).waitFor();
  await p.evaluate(()=>{
   const q=window.qaBlackout(),g=q.game,pl=g.player;
   Object.assign(pl,{x:34.8,z:6.12,y:0,yaw:3.14,vy:0,onGround:true});
   g.emit('wave',{wave:4,hounds:true,heavy:false,fronts:[]});
  });
  await p.locator('#hint').filter({hasText:'GRIDWORKS UPGRADES'}).waitFor();
  await p.locator('#radioCaption').waitFor();
  const layout=await p.evaluate(()=>{
   const hint=document.querySelector('#hint').getBoundingClientRect(),caption=document.querySelector('#radioCaption').getBoundingClientRect();
   return {gap:hint.top-caption.bottom,signs:['Relay west ramp marker','Relay east ramp marker','Town Square east-turn marker','Switchyard approach sign','Gridworks west entrance marker'].every(n=>window.qaBlackout().scene.getObjectByName(n)?.isMesh)};
  });
  assert.ok(layout.gap>=12,JSON.stringify(layout));assert.ok(layout.signs);
  await p.screenshot({path:join(out,'HUD-'+width+'-'+hudScale+'.png')});
  assert.deepEqual(faults,[]);console.log(JSON.stringify({width,height,hudScale,...layout}));
  await c.close();
 }
 for(const reduced of [false,true]){
  const c=await b.newContext({offline:true,viewport:{width:1280,height:720}});
  const p=await c.newPage(),faults=[];p.on('pageerror',e=>faults.push(e.message));
  await p.addInitScript(reduced=>localStorage.setItem('blackout:prefs',JSON.stringify({reduced,volume:0,showTips:false,quality:reduced?'low':'balanced'})),reduced);
  await p.goto(url);await p.locator('#play').click();
  await p.waitForFunction(()=>window.qaBlackout().mode==='play');
  const fire=await p.evaluate(()=>{
   const q=window.qaBlackout(),g=q.game;Object.assign(g.player,{x:12.5,z:-.9,y:0,vy:0,yaw:-.77,pitch:-.04,onGround:true});g.wait=120;
   const fire=q.scene.getObjectByName('Hood fire - Cooling Walk');
   return {anchor:fire.position.toArray(),flames:fire.children.filter(x=>x.name.startsWith('Flame')&&x.visible).length,smoke:fire.children.filter(x=>x.name==='Smoke'&&x.visible).length,budget:q.budget};
  });
  assert.deepEqual(fire.anchor,[16.45,1.065,-5]);
  assert.equal(fire.flames,fire.budget.flames);assert.equal(fire.smoke,fire.budget.smoke);
  const carState=()=>p.evaluate(()=>{const f=window.qaBlackout().scene.getObjectByName('Hood fire - Cooling Walk'),o=f.children.find(x=>x.name==='Flame 0');return {clock:o.material.uniforms.clock.value,mesh:o.isMesh,rotation:o.rotation.y}});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const flame0=await carState();await p.waitForTimeout(240);const flame1=await carState();
  if(reduced)assert.deepEqual(flame1,flame0);else assert.notDeepEqual(flame1,flame0);
  await p.screenshot({path:join(out,reduced?'Hood-Fire-Reduced-Low.png':'Hood-Fire-Balanced.png')});
  await p.evaluate(()=>{
   const g=window.qaBlackout().game;g.random=()=>.30;g.wave=4;g.phase='break';g.wait=120;
   Object.assign(g.player,{x:0,z:6,y:0,yaw:0,pitch:0,hp:100,shield:100,onGround:true,driveX:0,driveZ:0});
  });
  await p.keyboard.down('Space');await p.waitForFunction(()=>window.qaBlackout().game.wave===5);await p.keyboard.up('Space');
  await p.waitForFunction(()=>window.qaBlackout().scene.getObjectByName('Colossus entry beacon')?.visible);
  const entry=await p.evaluate(()=>{
   const {game:g,cueAudit}=window.qaBlackout(),e=g.enemies.find(e=>e.kind==='heavy');
   const x=e.x>12?e.x-15:e.x+15,z=e.z;
   Object.assign(g.player,{x,z,y:0,yaw:Math.atan2(x-e.x,z-e.z),pitch:.01,driveX:0,driveZ:0,vy:0,onGround:true});
   const banner=document.querySelector('#announce');
   return {sector:e.sector,text:banner.textContent,compact:banner.classList.contains('compact'),sounds:cueAudit.length,spot:e.weakSpot};
  });
  assert.ok(entry.text.includes(sectorLabel(entry.sector)));assert.ok(entry.compact);assert.equal(entry.sounds,0);
  await p.screenshot({path:join(out,reduced?'Colossus-Reduced-Entry.png':'Colossus-Entry.png')});
  await p.waitForFunction(()=>{
   const {scene,game,cueAudit}=window.qaBlackout(),e=game.enemies.find(e=>e.kind==='heavy');
   return e?.wind>0&&scene.getObjectByName('Colossus attack tell')?.visible&&!scene.getObjectByName('Colossus entry beacon').visible&&cueAudit.length;
  },{},{timeout:22000});
  const marker=await p.evaluate(()=>window.qaBlackout().scene.getObjectByName('Colossus weak point').position.y);
  assert.ok(Math.abs(marker/2.65-weakSpots[entry.spot].height)<1e-5);
  await p.screenshot({path:join(out,reduced?'Colossus-Reduced-Windup.png':'Colossus-Windup.png')});
  const changed=await p.evaluate(()=>{
   const {game:g,cueAudit}=window.qaBlackout(),e=g.enemies.find(e=>e.kind==='heavy'),n=cueAudit.length;
   g.hit(e,e.max*.53);
   return {spot:e.weakSpot,phase:e.bossPhase,n};
  });
  assert.equal(changed.phase,2);assert.notEqual(changed.spot,entry.spot);
  await p.waitForFunction(h=>Math.abs(window.qaBlackout().scene.getObjectByName('Colossus weak point').position.y/2.65-h)<1e-5,weakSpots[changed.spot].height);
  await p.screenshot({path:join(out,reduced?'Colossus-Reduced-Exposed.png':'Colossus-Exposed.png')});
  const cues=await p.evaluate(()=>window.qaBlackout().cueAudit);
  assert.ok(cues.length>=1&&cues.every(x=>x.event==='bossCharge'&&x.wind>0));
  assert.deepEqual(faults,[]);
  console.log(JSON.stringify({reduced,fire,entry,changed,attackCues:cues.length}));
  await c.close();
 }
} finally {await b.close();}

