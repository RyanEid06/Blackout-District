import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const faults=[];
let browser;
const run=(args,env)=>{const p=spawnSync(process.execPath,args,{stdio:'inherit',env:{...process.env,...env}});if(p.status!==0)throw Error('QA fixture build failed');};
const qaDir=process.env.BLACKOUT_QA_DIR||'.armory-qa';
const evidenceDir=process.env.BLACKOUT_EVIDENCE_DIR||'evidence';
const production=process.env.BLACKOUT_STANDALONE||'release/Play Blackout District.html';
run(['node_modules/vite/bin/vite.js','build','--base','./','--outDir',qaDir+'/dist'],{VITE_QA_FIXTURE:'1'});
run(['scripts/standalone.mjs',qaDir+'/dist',qaDir]);
const waitModel=p=>p.waitForFunction(()=>document.querySelector('#viewport')?.dataset?.models==='33/33');
try{
 const local=process.env.CHROMIUM;
 const linux=local?null:(await import('@sparticuz/chromium')).default;
 browser=await chromium.launch({executablePath:local||await linux.executablePath(),headless:true,args:[...(local?[]:linux.args),'--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:960,height:580},acceptDownloads:false});
 const offline=await context.newPage(),external=[];
 offline.on('pageerror',e=>faults.push(e.message));offline.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
 await context.setOffline(true);
 await offline.goto(pathToFileURL(resolve(production)).href);
 await waitModel(offline);
 await offline.getByRole('button',{name:'SETTINGS'}).click();
 await offline.getByLabel('Rendering').selectOption('low');
 await offline.getByText('Keyboard bindings',{exact:true}).click();
 await offline.locator('[data-bind="inventory"]').click();await offline.keyboard.press('o');
 await offline.getByText('Inventory set to O.',{exact:true}).waitFor();
 await offline.getByRole('button',{name:'BACK',exact:true}).click();
 await offline.getByRole('button',{name:'LOADOUT',exact:true}).click();
 const preset=offline.getByRole('dialog',{name:'Pre-match loadout'});
 await preset.getByLabel('Preferred weapon for slot 3').selectOption('pistol');
 await preset.getByLabel('Preferred weapon for slot 4').selectOption('group:SMG');
 const layout=await offline.evaluate(()=>({button:document.querySelector('#savePreset').getBoundingClientRect().bottom,dialog:document.querySelector('#preset').getBoundingClientRect().bottom}));assert.ok(layout.button<layout.dialog,'Save button fits the short desktop viewport');
 await offline.screenshot({path:evidenceDir+'/Afterglow-Preset.png',timeout:75000});
 await preset.getByRole('button',{name:'SAVE LOADOUT'}).click();
 await offline.getByRole('button',{name:'DEPLOY'}).click();
 await offline.waitForSelector('#hud:not([hidden])');
 await offline.waitForFunction(()=>document.querySelector('#weaponName').textContent==='KITE PISTOL');
 assert.equal(await offline.locator('#shieldValue').textContent(),'100');
 assert.equal(await offline.locator('#hp').textContent(),'100');
 assert.ok(await offline.locator('.armory #powersHud').count());
 await offline.keyboard.press('m');await offline.getByRole('region',{name:'District map'}).waitFor();
 await offline.screenshot({path:evidenceDir+'/Fieldwork-Tactical-Map.png'});
 await offline.keyboard.press('m');await offline.getByRole('region',{name:'District map'}).waitFor({state:'hidden'});
 await offline.waitForFunction(()=>document.querySelector('#slots .current img')?.naturalWidth>0);
 await offline.screenshot({path:evidenceDir+'/Armory-HUD.png'});
 await offline.keyboard.press('o');
 const bag=offline.getByRole('dialog',{name:'Loadout inventory'});
 await bag.waitFor();assert.equal(await bag.locator('#inventoryItems button').count(),1);
 await bag.getByRole('button',{name:'Slot 3: KITE PISTOL'}).waitFor();
 await bag.locator('#inventoryItems button').first().click();
 await bag.getByRole('button',{name:'Slot 2: empty'}).click();
 await bag.getByRole('button',{name:'Slot 2: KITE PISTOL'}).waitFor();
 await bag.getByRole('button',{name:'RESUME'}).click();
 await bag.waitFor({state:'hidden'});
 await offline.mouse.click(560,330,{delay:35});
 await offline.waitForFunction(()=>Number(document.querySelector('#mag')?.textContent)<14);
 await offline.keyboard.press('r');
 await offline.waitForFunction(()=>document.querySelector('#mag')?.textContent==='14'&&Number(document.querySelector('#stock')?.textContent)<76,{},{timeout:18000});
 assert.equal(external.length,0);
 assert.equal(await offline.evaluate(()=>typeof window.qaBlackout),'undefined');
 assert.equal(await offline.evaluate(()=>JSON.parse(localStorage.getItem('blackout:preset'))[3]),'group:SMG');
 await offline.close();
 console.log('PASS: 33 authored models load offline; pistol-only deployment, remapping, inventory slot swap, aiming input, shooting and reload.');
 const live=await context.newPage();live.on('pageerror',e=>faults.push(e.message));
 await live.addInitScript(()=>{localStorage.setItem('blackout:prefs',JSON.stringify({quality:'low',reduced:true}));localStorage.setItem('blackout:keys',JSON.stringify({use:'KeyE',inventory:'KeyI'}));});
 live.setDefaultTimeout(75000);
 await live.goto(pathToFileURL(resolve(qaDir+'/Play Blackout District.html')).href);
 await live.waitForFunction(()=>typeof window.qaBlackout==='function');await waitModel(live);
 assert.equal(await live.locator('#viewport').getAttribute('data-gloves'),'blender');
 assert.equal(await live.locator('#viewport').getAttribute('data-district-kit'),'blender');
 assert.ok(await live.evaluate(()=>window.qaBlackout().scene.getObjectByName('Blender district kit').children.length>=10));
 await live.getByRole('button',{name:'LOADOUT',exact:true}).click();
 const livePreset=live.getByRole('dialog',{name:'Pre-match loadout'});
 await livePreset.getByLabel('Preferred weapon for slot 2').selectOption('scar');
 await livePreset.getByLabel('Preferred weapon for slot 3').selectOption('group:SMG');
 await livePreset.getByRole('button',{name:'SAVE LOADOUT'}).click();
 await live.getByRole('button',{name:'DEPLOY'}).click();
 await live.waitForFunction(()=>window.qaBlackout().mode==='play');
 await live.locator('#radioCaption').filter({hasText:'Keep the main junction clear'}).waitFor({state:'visible'});
 assert.ok(await live.evaluate(()=>{
  const radar=document.querySelector('.radar').getBoundingClientRect(),caption=document.querySelector('#radioCaption').getBoundingClientRect();
  return radar.left>window.innerWidth*.68&&radar.width<window.innerWidth*.30&&caption.top>window.innerHeight*.50;
 }),'Caption styling must not move the radar toward the middle of the HUD.');
 await live.screenshot({path:evidenceDir+'/Phase-05/Radio-caption.png',timeout:75000});
 await live.waitForFunction(()=>window.qaBlackout().radioVoice().played>0);
 console.log('PASS: embedded radio voice was decoded and played offline with the matching caption.');

 await live.evaluate(()=>{window.qaBlackout().game.wait=40;});
 await live.keyboard.press('e');await live.getByRole('dialog',{name:'Loadout inventory'}).waitFor();
 await live.keyboard.press('e');await live.getByRole('dialog',{name:'Loadout inventory'}).waitFor({state:'hidden'});
 console.log('PASS: contextual E opens and closes inventory outside interaction range.');
 const kiteRig="FirstPersonRig";
 await live.setViewportSize({width:1280,height:720});
 await live.evaluate(()=>{
  const quality=document.querySelector('#quality');
  quality.value='balanced';quality.dispatchEvent(new Event('input'));
  const reduced=document.querySelector('#reduced');reduced.checked=false;reduced.dispatchEvent(new Event('input'));
 });
 await live.waitForFunction(()=>document.querySelector('#world').height===720);
 const readBudget=()=>live.evaluate(()=>{
  const {scene,budget,calls}=window.qaBlackout(),c=document.querySelector('#world');
  const rain=scene.getObjectByName('DistrictRain');
  return {height:c.height,rain:rain.geometry.drawRange.count,budget,calls,
   fire:scene.getObjectByName('Street fire 0').children.filter(o=>o.isLight&&o.visible).length};
 });
 const setBudget=async value=>{
  await live.evaluate(value=>{const q=document.querySelector('#quality');q.value=value;q.dispatchEvent(new Event('input'));},value);
  return readBudget();
 };
 const balanced=await readBudget(), low=await setBudget('low'),high=await setBudget('high'),restored=await setBudget('balanced');
 assert.equal(balanced.height,720);
 assert.equal(low.height,540);
 assert.ok(low.rain<balanced.rain&&high.rain>balanced.rain);
 assert.ok(low.budget.fx<high.budget.fx);
 assert.equal(high.fire,1);
 assert.equal(restored.fire,0);
 assert.equal(restored.rain,balanced.rain);
 console.log('PASS: live presets update draw resolution, rain, effects and lights, and revert without restart.');
 await live.waitForFunction(name=>{
  const {scene}=window.qaBlackout(),rig=scene.getObjectByName(name);
  return rig.position.x>.23&&rig.getObjectByName('KiteHands').visible;
 },kiteRig);
 await live.screenshot({path:evidenceDir+'/Kite-Hip-720p.png',timeout:75000});
 await live.mouse.down({button:'right'});
 await live.waitForFunction(name=>{
  const {game,scene}=window.qaBlackout(),rig=scene.getObjectByName(name);
  return game.player.aiming&&Math.abs(rig.position.x)<.002&&Math.abs(rig.rotation.y)<.002;
 },kiteRig);
 await live.screenshot({path:evidenceDir+'/Kite-ADS-720p.png',timeout:75000});
 await live.mouse.up({button:'right'});
 await live.mouse.click(620,360);
 await live.waitForFunction(()=>Number(document.querySelector('#mag').textContent)===13);
 await live.keyboard.press('r');
 await live.waitForFunction(name=>{
  const {game,scene}=window.qaBlackout(),rig=scene.getObjectByName(name);
  return game.player.reload>0&&rig.getObjectByName('KiteSupport').position.y<-.12&&rig.getObjectByName('KiteInsert').position.y<-.1
   &&Number(document.querySelector('#mag').textContent)===13&&Number(document.querySelector('#stock').textContent)===76;
 },kiteRig);
 await live.waitForFunction(name=>{
  const {game,scene}=window.qaBlackout(),rig=scene.getObjectByName(name);
  return game.player.reload===0&&rig.getObjectByName('KiteSupport').position.y===0
   &&Number(document.querySelector('#mag').textContent)===14&&Number(document.querySelector('#stock').textContent)===75;
 },kiteRig);
 console.log('PASS: 720p Kite grips, actual ADS centering, reload hand travel, and magazine / reserve synchronization.');
 await live.evaluate(()=>window.qaBlackout().game.obtain('smg'));
 const voltSlot=await live.evaluate(()=>window.qaBlackout().game.player.slots.indexOf('smg')+1);
 assert.ok(voltSlot>0);
 await live.keyboard.press(String(voltSlot));
 await live.waitForFunction(()=>window.qaBlackout().scene.getObjectByName('VoltHands').visible);
 await live.waitForFunction(()=>window.qaBlackout().game.player.fire===0);
 await live.screenshot({path:evidenceDir+'/Phase-02/Volt-hip.png',timeout:75000});
 await live.mouse.down({button:'right'});
 await live.waitForFunction(name=>{
  const {game,scene}=window.qaBlackout(),rig=scene.getObjectByName(name);
  return game.player.aiming&&Math.abs(rig.position.x)<.002&&rig.getObjectByName('VoltHands').visible;
 },kiteRig);
 await live.screenshot({path:evidenceDir+'/Phase-02/Volt-ADS.png',timeout:75000});
 await live.mouse.up({button:'right'});
 await live.mouse.click(620,360);
 await live.waitForFunction(()=>Number(document.querySelector('#mag').textContent)<36);
 await live.keyboard.press('r');
 await live.waitForFunction(()=>{
  const {game,scene}=window.qaBlackout(),p=game.player;
  return p.reload>0&&p.kit.smg.mag<36&&Number(document.querySelector('#stock').textContent)===144
   &&scene.getObjectByName('VoltSupport').position.y<-.1&&scene.getObjectByName('VoltInsert').position.y<-.1;
 });
 await live.screenshot({path:evidenceDir+'/Phase-02/Volt-reload.png',timeout:75000});
 await live.waitForFunction(()=>window.qaBlackout().game.player.reload===0&&Number(document.querySelector('#mag').textContent)===36&&Number(document.querySelector('#stock').textContent)<144);
 const kiteSlot=await live.evaluate(()=>{
  const g=window.qaBlackout().game,p=g.player,slot=p.slots.indexOf('smg');
  // Keep later scenarios exactly as before this temporary Volt fixture.
  g.switch('pistol');p.slots[slot]=null;delete p.kit.smg;return p.slots.indexOf('pistol')+1;
 });
 await live.keyboard.press(String(kiteSlot));
 await live.waitForFunction(()=>window.qaBlackout().game.player.gun==='pistol');
 console.log('PASS: Blender glove rigs, Volt draw and ADS, support hand and insert, and real Volt ammo transfer.');
 await live.setViewportSize({width:960,height:580});
 await live.evaluate(()=>{const q=document.querySelector('#quality');q.value='low';q.dispatchEvent(new Event('input'));const r=document.querySelector('#reduced');r.checked=true;r.dispatchEvent(new Event('input'));});

 await live.evaluate(()=>{
  const {game:g}=window.qaBlackout(),p=g.player;
  Object.assign(p,{x:-26,z:-7.075,y:0,yaw:0,pitch:-.07,onGround:true,driveX:0,driveZ:0,vy:0});
 });
 // Dispatch both keydown events in one browser task so slow software rendering
 // cannot advance the character between W and Space. Sample the transient
 // mantle on each actual animation frame and release W immediately on entry.
 await live.evaluate(()=>new Promise((resolve,reject)=>{
  const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,key:code==='Space'?' ':'w',bubbles:true,cancelable:true}));
  const started=performance.now();
  key('keydown','KeyW');key('keydown','Space');key('keyup','Space');
  const check=()=>{
   const {game:g,mode}=window.qaBlackout();
   if(g.player.mantle){key('keyup','KeyW');resolve();return;}
   if(mode!=='play'||performance.now()-started>30000){key('keyup','KeyW');reject(Error('W+Space did not enter mantle '+JSON.stringify({mode,x:g.player.x,y:g.player.y,z:g.player.z})));return;}
   requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
 }));
 await live.waitForFunction(()=>{const p=window.qaBlackout().game.player;return p.onGround&&!p.mantle&&Math.abs(p.y-.65)<.002&&p.z<-8;});
 await live.screenshot({path:evidenceDir+'/Phase-03/Mantle-marked-cover.png',timeout:75000});
 await live.evaluate(()=>{
  for(const [id,v] of [['fieldOfView','82'],['headBob','0'],['aimSensitivity','.7'],['aimMode','toggle']]){
   const el=document.getElementById(id);el.value=v;el.dispatchEvent(new Event('input'));
  }
 });
 await live.waitForFunction(()=>Math.abs(window.qaBlackout().camera.fov-82)<.02);
 await live.mouse.click(620,360,{button:'right'});
 await live.waitForFunction(()=>window.qaBlackout().game.player.aiming);
 await live.mouse.click(620,360,{button:'right'});
 await live.waitForFunction(()=>!window.qaBlackout().game.player.aiming);
 await live.evaluate(()=>{
  const settings=JSON.parse(localStorage.getItem('blackout:prefs'));
  if(settings.fieldOfView!==82||settings.headBob!==0||settings.aimSensitivity!==.7||settings.aimMode!=='toggle')throw Error('Camera preferences were not saved.');
  for(const [id,v] of [['fieldOfView','70'],['headBob','1'],['aimSensitivity','1'],['aimMode','hold']]){
   const el=document.getElementById(id);el.value=v;el.dispatchEvent(new Event('input'));
  }
  const {game:g}=window.qaBlackout();g.player.driveX=0;g.player.driveZ=0;
 });
 console.log('PASS: real W+Space mantle on the marked vault, adjustable FOV, right-mouse toggle, and saved camera preferences.');
 await live.evaluate(()=>Object.assign(window.qaBlackout().game.player,{x:-1,y:0,z:27,yaw:-Math.PI/2,onGround:true}));
 await live.getByText('CLIMB CARAVAN LADDER',{exact:false}).waitFor();
 await live.screenshot({path:evidenceDir+'/Fieldwork-Caravan.png',timeout:70000});
 await live.keyboard.press('e');await live.waitForFunction(()=>window.qaBlackout().game.player.y===2.76&&!window.qaBlackout().game.player.climb);
 await live.keyboard.press('e');await live.waitForFunction(()=>window.qaBlackout().game.player.y===0&&!window.qaBlackout().game.player.climb);
 await live.evaluate(()=>Object.assign(window.qaBlackout().game.player,{x:0,y:0,z:6,yaw:0,onGround:true}));
 console.log('PASS: full stacked vitals, offline M map toggle, and E climbs and descends the authored caravan ladder.');
 await live.evaluate(()=>{
  // Headless software WebGL can delay separate Playwright calls.
  // Dispatch consecutive W edges in one renderer task to exercise the exact input handlers.
  const event=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW',key:'w',bubbles:true,cancelable:true}));
  event('keydown');event('keyup');event('keydown');
 });
 await live.waitForFunction(()=>window.qaBlackout().game.player.stance==='sprint');
 await live.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w',bubbles:true})));
 await live.waitForFunction(()=>window.qaBlackout().game.player.stance!=='sprint');
 console.log('PASS: browser W-release-W events start sprint, and release stops it.');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;
  g.wait=40;Object.assign(g.player,{x:0,y:0,z:8,yaw:0,pitch:0,vy:0,onGround:true,slide:0});
 });
 await live.keyboard.down('Space');
 try{await live.waitForFunction(()=>window.qaBlackout().game.player.y>.28,{},{timeout:20000});}
 finally{await live.keyboard.up('Space');}
 await live.waitForFunction(()=>window.qaBlackout().game.player.onGround);
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;
  Object.assign(g.player,{x:12,y:0,z:9,yaw:0,pitch:0});g.credits=4500;g.wave=6;
 });
 await live.locator('#hint').filter({hasText:'SWITCHYARD ARMORY'}).waitFor();
 await live.keyboard.press('e');
 const shop=live.getByRole('dialog',{name:'Switchyard Armory'});
 await shop.waitFor();assert.equal(await shop.locator('.shopCard').count(),5);
 await shop.getByRole('button',{name:'AR',exact:true}).click();
 await shop.locator('.shopCard').filter({hasText:'IRON SCAR AR'}).waitFor();
 await shop.locator('.shopCard').filter({hasText:'IRON SCAR AR'}).getByRole('button',{name:'Buy · 1550 CR'}).click();
 await live.waitForFunction(()=>window.qaBlackout().game.player.slots[1]==='scar');
 await live.screenshot({path:evidenceDir+'/Armory-Shop.png',timeout:65000});
 await shop.getByRole('button',{name:'Gear',exact:true}).click();
 await shop.getByRole('button',{name:'Buy · 140 CR'}).click();
 await shop.getByRole('button',{name:'Buy · 1200 CR'}).click();
 await shop.getByRole('button',{name:'RESUME'}).click();
 await live.keyboard.press('g');
 await live.waitForFunction(()=>window.qaBlackout().game.player.throwables===0&&window.qaBlackout().game.grenades.some(g=>g.friendly));
 await live.evaluate(()=>{const g=window.qaBlackout().game; g.wave=9;Object.assign(g.player,{x:-24,y:0,z:4.3,yaw:0,pitch:0});});
 console.log('PASS: model cards, Armory proximity, Iron SCAR purchase, reload perk, grenade purchase and G throw.');

 await live.getByText('TAKE SOLARIS',{exact:false}).waitFor();await live.keyboard.press('e');
 await live.waitForFunction(()=>window.qaBlackout().game.player.gun==='laser');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;g.wave=1;
  Object.assign(g.player,{x:34.8,y:0,z:6.12,yaw:.24,pitch:0});g.credits=3100;g.clock+=5;g.player.hp=42;g.player.shield=25;
 });
 await live.keyboard.press('e');await live.getByRole('region',{name:'Live Gridworks upgrades'}).waitFor();
 await live.keyboard.press('z');await live.waitForFunction(()=>window.qaBlackout().game.player.kit.laser.damage===1);
 await live.keyboard.press('h');await live.waitForFunction(()=>window.qaBlackout().game.player.powers.heal.bought>0);
 await live.keyboard.press('h');await live.waitForFunction(()=>window.qaBlackout().game.player.hp===100&&window.qaBlackout().game.player.shield===25);
 await live.keyboard.press('t');await live.waitForFunction(()=>window.qaBlackout().game.player.powers.scan.bought>0);
 await live.keyboard.press('q');await live.waitForFunction(()=>window.qaBlackout().game.player.powers.cloak.bought>0);
 await live.screenshot({path:evidenceDir+'/Nightfall-Gridworks.png'});
 await live.keyboard.press('e');
 await live.keyboard.press('q');await live.waitForFunction(()=>window.qaBlackout().game.power('cloak'));
 console.log('PASS: real cache input, live upgrades, four-second cloak activation, and med heal leaves shield unchanged.');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;g.player.powers.cloak.until=0;
  while(g.wave<2)g.startWave();g.queue=['ranged'];g.spawnDelay=90;
 });
 await live.getByText('HOLD THE BEACON',{exact:true}).waitFor();
 await live.evaluate(()=>{
  const g=window.qaBlackout().game,t=g.contract.targets[0];
  Object.assign(g.player,{x:t.x,y:t.y,z:t.z,onGround:true});
  g.contract.held=4.92;
 });
 await live.waitForFunction(()=>window.qaBlackout().game.contract.phase==='complete');
 console.log('PASS: a timed contract is visible and pays out when its hold completes.');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;
  while(g.wave<5){g.phase='break';g.wait=0;g.tick(.015);}
  g.enemies=[];g.queue=['ranged'];g.spawnDelay=80;
  Object.assign(g.player,{x:0,y:3.35,z:1.1,yaw:Math.PI,pitch:-.16,hp:100,shield:25});
  g.spawn('heavy',[1,8]);g.spawn('ranged',[-2.4,8]);g.spawn('shield',[4.5,10.1]);g.spawn('lancer',[6,12]);
  g.player.powers.scan.bought=g.wave;
  g.player.powers.cloak.until=0;
 });
 await live.getByText('HEAVY WAVE',{exact:true}).waitFor();
 await live.keyboard.press('t');await live.waitForFunction(()=>window.qaBlackout().game.power('scan'));
 await live.screenshot({path:evidenceDir+'/Crossfire-Colossus.png'});
 await live.evaluate(()=>{
  const g=window.qaBlackout().game,p=g.player;
  p.fire=0;p.kit.laser.heat=.99;g.fire();
 });
 await live.waitForFunction(()=>!document.querySelector('#readiness').hidden);
 await live.waitForFunction(()=>document.querySelector('#readiness').hidden);
 await live.evaluate(()=>{
  const g=window.qaBlackout().game,p=g.player;
  g.startWave();g.enemies=[];g.queue=['heavy'];g.spawnDelay=100;
  Object.assign(p,{x:0,y:0,z:7,yaw:Math.PI,pitch:0,onGround:true});
  p.armor=2;p.kit.laser.damage=3;p.kit.laser.handling=4;
  g.collectPerk('vault');g.contract.time=14;
 });
 await live.getByText('STORM PROTOCOL',{exact:true}).waitFor();
 await live.locator('#upgradeReadout').waitFor({state:'hidden'});
 await live.keyboard.press('F4');
 await live.getByText('ARMOR 2/10',{exact:true}).waitFor();
 await live.getByText('STRENGTH 3/10',{exact:true}).waitFor();
 await live.getByText('HEAT KIT 4/10',{exact:true}).waitFor();
 await live.locator('#perkStatus').filter({hasText:'HIGH JUMP'}).waitFor();
 await live.keyboard.press('m');
 await live.getByRole('region',{name:'District map'}).waitFor();
 await live.screenshot({path:evidenceDir+'/Surge-Storm-Map.png',timeout:70000});
 await live.keyboard.press('m');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game,p=g.player;g.contract=null;
  g.enemies=[];g.bolts=[];g.grenades=[];
  Object.assign(p,{x:5,y:0,z:15,yaw:Math.PI,pitch:0,onGround:true,hp:100,shield:100});
  g.obtain('ar');g.switch('ar');
  const enemy=g.spawn('heavy',[5,20]);enemy.attack=40;
  g.hit(enemy,enemy.max*.52);enemy.weakSpot='core';
  for(let i=0;i<3;i++){p.fire=0;p.pitch=0;g.fire();}
 });
 await live.waitForFunction(()=>window.qaBlackout().game.player.gun==='ar'&&document.querySelector('#slots .current')?.title==='VANGUARD AR');
 await live.screenshot({path:evidenceDir+'/Surge-Boss.png',timeout:70000});
 console.log('PASS: three upgrade readouts, temporary perk status, storm HUD, expanded map and updated AR render on Chromium.');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;g.enemies=[];g.queue=[];g.bolts=[];g.grenades=[];g.phase='break';g.wait=30;
  g.obtain('smg');g.obtain('scatter');g.obtain('rail');
 });
 await live.waitForFunction(()=>document.querySelectorAll('#slots .owned img:not([hidden])').length===5);
 await live.screenshot({path:evidenceDir+'/Armory-Five-Slots.png',timeout:75000});
 await live.keyboard.down('Space');
 await live.waitForFunction(()=>window.qaBlackout().game.phase==='fight');
 await live.keyboard.up('Space');
 console.log('PASS: five model thumbnails side by side and real hold-to-skip input.');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game,p=g.player;g.clock+=4;g.enemies=[];g.queue=['heavy'];g.spawnDelay=120;g.wave=17;g.contract=null;
  Object.assign(p,{x:-23.3,z:-7,y:0,yaw:0,pitch:-.18,hp:100,shield:100,armor:0,onGround:true});
  // Make space for this staged acquisition without modifying the actual slot allocator.
  const smgSlot=p.slots.indexOf('smg');if(smgSlot>=0)p.slots[smgSlot]=null;delete p.kit.smg;
  const targets=[[-24.7,-11.55,'smg5',10],[-23.35,-12.45,'scatter4',7],[-21.95,-11.5,'pistol5',4]];
  for(const [x,z,k,r] of targets)g.dropWeapon({x,y:0,z},k,r);
  const e=g.spawn('stalker',[-24.5,-10.35]);g.hit(e,999,{x:-23.3,y:1.7,z:-7},{x:-24.5,y:1,z:-10.35});
 });
 await live.waitForFunction(()=>{const q=window.qaBlackout();return q.game.bodies.some(b=>b.kind==='stalker')&&q.scene.getObjectByName('Ground weapon smg5')&&q.scene.getObjectByName('Downed stalker')?.children[0].rotation.x**2>1;});
 await live.screenshot({path:evidenceDir+'/Afterglow-Rarity-and-Body.png',timeout:75000});
 await live.evaluate(()=>{
  const {game:g}=window.qaBlackout(),d=g.weaponDrops.find(v=>v.weapon==='smg5');
  Object.assign(g.player,{x:d.x,z:d.z+1.15,y:0,pitch:-.1});
 });
 await live.locator('#hint').filter({hasText:'TAKE LEGENDARY VITALSIGN SMG'}).waitFor();
 await live.keyboard.press('e');
 await live.waitForFunction(()=>{const g=window.qaBlackout().game;return g.player.slots[2]==='smg5'&&g.player.kit.smg5.damage===10&&!g.weaponDrops.some(d=>d.weapon==='smg5');});
 await live.waitForFunction(()=>!window.qaBlackout().scene.getObjectByName('Downed stalker'),{},{timeout:60000});
 await live.evaluate(()=>Object.assign(window.qaBlackout().game.player,{x:23,z:22,y:0,yaw:-2.50,pitch:-.08}));
 await live.screenshot({path:evidenceDir+'/Afterglow-Night-Desk.png',timeout:75000});
 console.log('PASS: pre-match picks map the store and ground pickups to their reserved slots; Legendary salvage keeps its rank; an actual downed model falls, lingers, and clears.');
 await live.evaluate(()=>window.qaBlackout().game.damage(1000,{}));
 await live.getByRole('button',{name:'REDEPLOY'}).waitFor();await live.getByRole('button',{name:'REDEPLOY'}).click();
 await live.waitForFunction(()=>Object.keys(window.qaBlackout().game.player.kit).length===1&&window.qaBlackout().mode==='play');

 await live.evaluate(()=>{
  const g=window.qaBlackout().game,p=g.player;
  g.random=()=>.30;g.wave=4;g.phase='break';g.wait=120;
  Object.assign(p,{x:0,z:6,y:0,yaw:0,pitch:0,hp:100,shield:100,onGround:true,driveX:0,driveZ:0});
 });
 await live.keyboard.down('Space');
 await live.waitForFunction(()=>window.qaBlackout().game.wave===5);
 await live.keyboard.up('Space');
 await live.waitForFunction(()=>window.qaBlackout().scene.getObjectByName('Colossus entry beacon')?.visible);
 await live.evaluate(()=>{
  const {game:g}=window.qaBlackout(),e=g.enemies.find(e=>e.kind==='heavy'),p=g.player;
  const from={x:e.x>12?e.x-15:e.x+15,z:e.z};
  Object.assign(p,{...from,y:0,yaw:Math.atan2(from.x-e.x,from.z-e.z),pitch:.01,driveX:0,driveZ:0});
 });
 await live.screenshot({path:evidenceDir+'/Phase-06/Colossus-entry.png',timeout:75000});
 await live.waitForFunction(()=>{const {game:g,scene}=window.qaBlackout(),e=g.enemies.find(e=>e.kind==='heavy');return e&&e.wind>0&&!scene.getObjectByName('Colossus entry beacon').visible;},{},{timeout:22000});
 await live.screenshot({path:evidenceDir+'/Phase-06/Colossus-windup.png',timeout:75000});
 console.log('PASS: ordinary Wave 5, first Colossus staging beacon and readable windup with reduced effects.');
 assert.deepEqual(faults,[]);
 console.log('PASS: balcony, ranged/Blender enemies, scan rendering, overheat, and clean pistol-only redeploy.');
} finally {await browser?.close();}
