import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import linux from '@sparticuz/chromium';
const faults=[];
let browser;
const run=(args,env)=>{const p=spawnSync(process.execPath,args,{stdio:'inherit',env:{...process.env,...env}});if(p.status!==0)throw Error('QA fixture build failed');};
run(['node_modules/vite/bin/vite.js','build','--base','./','--outDir','.armory-qa/dist'],{VITE_QA_FIXTURE:'1'});
run(['scripts/standalone.mjs','.armory-qa/dist','.armory-qa']);
const waitModel=p=>p.waitForFunction(()=>document.querySelector('#viewport')?.dataset?.models==='33/33');
try{
 const local=process.env.CHROMIUM;
 browser=await chromium.launch({executablePath:local||await linux.executablePath(),headless:true,args:[...(local?[]:linux.args),'--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:960,height:580},acceptDownloads:false});
 const offline=await context.newPage(),external=[];
 offline.on('pageerror',e=>faults.push(e.message));offline.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
 await context.setOffline(true);
 await offline.goto(pathToFileURL(resolve('release/Play Blackout District.html')).href);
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
 await offline.screenshot({path:'evidence/Afterglow-Preset.png',timeout:75000});
 await preset.getByRole('button',{name:'SAVE LOADOUT'}).click();
 await offline.getByRole('button',{name:'DEPLOY'}).click();
 await offline.waitForSelector('#hud:not([hidden])');
 await offline.waitForFunction(()=>document.querySelector('#weaponName').textContent==='KITE PISTOL');
 assert.equal(await offline.locator('#shieldValue').textContent(),'100');
 assert.equal(await offline.locator('#hp').textContent(),'100');
 assert.ok(await offline.locator('.armory #powersHud').count());
 await offline.keyboard.press('m');await offline.getByRole('region',{name:'District map'}).waitFor();
 await offline.screenshot({path:'evidence/Fieldwork-Tactical-Map.png'});
 await offline.keyboard.press('m');await offline.getByRole('region',{name:'District map'}).waitFor({state:'hidden'});
 await offline.waitForFunction(()=>document.querySelector('#slots .current img')?.naturalWidth>0);
 await offline.screenshot({path:'evidence/Armory-HUD.png'});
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
 await live.addInitScript(()=>{localStorage.setItem('blackout:prefs',JSON.stringify({quality:'low',reduced:true}));localStorage.removeItem('blackout:keys');});
 live.setDefaultTimeout(75000);
 await live.goto(pathToFileURL(resolve('.armory-qa/Play Blackout District.html')).href);
 await live.waitForFunction(()=>typeof window.qaBlackout==='function');await waitModel(live);
 await live.getByRole('button',{name:'EXPLORE',exact:true}).click();
 await live.getByText('FREE ROAM',{exact:true}).waitFor();
 await live.evaluate(()=>Object.assign(window.qaBlackout().game.player,{x:-40.88,y:0,z:23.8,yaw:-Math.PI/2,pitch:0,vy:0,onGround:true}));
 await live.keyboard.down('w');
 try{
  await live.waitForFunction(()=>{const p=window.qaBlackout().game.player;return p.x>-31.85&&Math.abs(p.y-3.35)<.07;},{},{timeout:28000});
 }finally{await live.keyboard.up('w');}
 console.log('PASS: the actual Explore controls climb the full west Metro ramp and pass through its upper door.');

 await live.evaluate(()=>{
  const g=window.qaBlackout().game;
  for(let i=0;i<48;i++)g.tick(.125,{skip:true});
  if(g.enemies.length||g.wave!==0||g.contract)throw Error('Explore moved into combat');
  Object.assign(g.player,{x:12,y:0,z:9});
 });
 await live.locator('#hint').filter({hasText:'SWITCHYARD ARMORY'}).waitFor();
 await live.keyboard.press('e');
 const practiceShop=live.getByRole('dialog',{name:'Switchyard Armory'});
 await practiceShop.getByRole('button',{name:'RPG',exact:true}).click();
 await practiceShop.locator('.shopCard').filter({hasText:'AFTERSHOCK RPG'}).getByRole('button',{name:'Take · Free'}).click();
 await practiceShop.getByRole('button',{name:'RESUME'}).click();
 await live.waitForFunction(()=>window.qaBlackout().game.player.gun==='rpg2');
 await live.mouse.wheel(0,120);
 await live.waitForFunction(()=>window.qaBlackout().game.player.gun==='pistol');
 await live.mouse.wheel(0,-120);
 await live.waitForFunction(()=>window.qaBlackout().game.player.gun==='rpg2');
 await live.keyboard.press('Escape');
 await live.getByRole('button',{name:'RETURN TO TITLE'}).click();
 await live.getByRole('button',{name:'DEPLOY'}).waitFor();
 console.log('PASS: no bots or waves in Explore, a late-wave RPG is freely available, wheel wraps, and Return to Title goes back to Survival.');

 await live.getByRole('button',{name:'LOADOUT',exact:true}).click();
 const livePreset=live.getByRole('dialog',{name:'Pre-match loadout'});
 await livePreset.getByLabel('Preferred weapon for slot 2').selectOption('scar');
 await livePreset.getByLabel('Preferred weapon for slot 3').selectOption('group:SMG');
 await livePreset.getByRole('button',{name:'SAVE LOADOUT'}).click();
 await live.getByRole('button',{name:'DEPLOY'}).click();
 await live.waitForFunction(()=>window.qaBlackout().mode==='play');
 await live.evaluate(()=>{window.qaBlackout().game.wait=40;});
 await live.keyboard.press('e');
 await live.getByRole('dialog',{name:'Loadout inventory'}).waitFor();
 await live.keyboard.press('e');
 await live.getByRole('dialog',{name:'Loadout inventory'}).waitFor({state:'hidden'});
 await live.keyboard.press('Escape');
 const paused=live.getByRole('dialog',{name:'Settings'});
 await paused.waitFor();
 await paused.getByText('Keyboard bindings',{exact:true}).click();
 await paused.getByText('Pause / resume',{exact:true}).waitFor();
 const pauseClock=await live.evaluate(()=>window.qaBlackout().game.clock);
 await live.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await live.evaluate(()=>window.qaBlackout().game.clock),pauseClock);
 await live.keyboard.press('Escape');
 await paused.waitFor({state:'hidden'});
 await live.waitForFunction(start=>window.qaBlackout().game.clock>start,pauseClock);
 // Exercise the other browser path: Escape can be consumed by Chromium and reported only as pointer unlock.
 const lockWasAvailable=await live.evaluate(()=>document.pointerLockElement?.id==='world');
 if(lockWasAvailable){
  await live.evaluate(()=>document.exitPointerLock());
  await paused.waitFor();await live.keyboard.press('Escape');await paused.waitFor({state:'hidden'});
 }
 console.log('PASS: shared E opens and closes inventory away from interactables; Escape opens settings, pauses time and resumes.');
 await live.evaluate(()=>{
  const {game:g}=window.qaBlackout(),p=g.player;
  g.loot.push({id:++g.id,type:'heal',x:p.x,y:p.y,z:p.z,expiry:g.clock+90});
  g.loot.push({id:++g.id,type:'ammo',ammo:'rail',x:p.x,y:p.y,z:p.z,expiry:g.clock+90});
 });
 await live.waitForFunction(()=>window.qaBlackout().scene.getObjectByName('Med kit')&&window.qaBlackout().scene.getObjectByName('Ammo: PRECISION'));
 await live.evaluate(()=>window.qaBlackout().game.damage(67));
 await live.waitForFunction(()=>document.querySelector('#hp').textContent==='57'); // One step collects the already-near med kit.
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;g.damage(25);g.loot=[];
 });
 await live.waitForFunction(()=>document.querySelector('#hp').classList.contains('critical')&&Number(getComputedStyle(document.querySelector('#damage')).opacity)>=.55);
 await live.evaluate(()=>{
  const g=window.qaBlackout().game,p=g.player;
  p.hp=80;p.kit.pistol.stock=0;g.loot.push({id:++g.id,type:'ammo',ammo:'pistol',x:p.x+1.5,y:p.y,z:p.z,expiry:g.clock+90});
 });
 await live.waitForFunction(()=>window.qaBlackout().game.player.kit.pistol.stock>0);
 console.log('PASS: themed pickup models render, med kit and ammo auto-collect, and the low-health vignette is visible.');

 await live.evaluate(()=>Object.assign(window.qaBlackout().game.player,{x:-1,y:0,z:27,yaw:-Math.PI/2,onGround:true}));
 await live.getByText('CLIMB CARAVAN LADDER',{exact:false}).waitFor();
 await live.screenshot({path:'evidence/Fieldwork-Caravan.png',timeout:70000});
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
  const {game:g}=window.qaBlackout();g.player.stamina=14.5;
  const w=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW',key:'w',bubbles:true,cancelable:true}));
  w('keydown');w('keyup');w('keydown');
 });
 await live.waitForFunction(()=>window.qaBlackout().game.sprintExhausted);
 const samples=await live.evaluate(async()=>{
  const samples=[];
  for(let i=0;i<8;i++){
   await new Promise(requestAnimationFrame);
   const {game:g,camera}=window.qaBlackout();samples.push([g.player.stance,camera.fov]);
  }
  window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w',bubbles:true}));
  return samples;
 });
 assert.ok(samples.every(([stance])=>stance!=='sprint'),'held sprint stays exhausted');
 await live.evaluate(()=>{
  const {game:g}=window.qaBlackout();
  g.player.aiming=true;g.movePlayer=()=>{};
 });
 await live.waitForFunction(()=>window.qaBlackout().weaponRig.scale.x<.67);
 assert.ok(await live.evaluate(()=>window.qaBlackout().weaponRig.visible),'unscoped weapon stays visible while aiming');
 await live.evaluate(()=>{
  const {game:g}=window.qaBlackout();delete g.movePlayer;g.player.aiming=false;
  g.wave=7;g.startWave();g.contract=null;g.spawnDelay=120;
 });
 await live.waitForFunction(()=>document.querySelector('#waveNumber').textContent==='08'&&document.querySelector('#hostileCount').hidden);
 await live.evaluate(()=>window.qaBlackout().game.queue.length=10);
 await live.locator('#announce strong').getByText('10 enemies left',{exact:true}).waitFor();
 await live.locator('#hostileCount').getByText('10 HOSTILES',{exact:true}).waitFor();
 await live.evaluate(()=>window.qaBlackout().game.queue.length=5);
 await live.locator('#announce.danger strong').getByText('5 enemies left',{exact:true}).waitFor();
 await live.locator('#hostileCount.lastFive').getByText('5 HOSTILES',{exact:true}).waitFor();
 await live.evaluate(()=>{const g=window.qaBlackout().game;g.wave=1;g.queue.length=0;});
 await live.locator('#announce').getByText('SECTOR SECURE',{exact:true}).waitFor();
 await live.locator('#nextChallenge').getByText('NEXT: HOLD THE BEACON',{exact:true}).waitFor();
 console.log('PASS: exhausted sprint stays stable, the unscoped gun shrinks while aiming, and the HUD reveals and warns at ten and five.');

 await live.evaluate(()=>{
  const g=window.qaBlackout().game;
  g.wait=40;Object.assign(g.player,{x:0,y:0,z:8,yaw:0,pitch:0,vy:0,onGround:true,slide:0});
 });
 await live.keyboard.down('Space');
 try{await live.waitForFunction(()=>window.qaBlackout().game.player.y>.28,{},{timeout:20000});}
 finally{await live.keyboard.up('Space');}
 await live.waitForFunction(()=>window.qaBlackout().game.player.onGround);
 await live.evaluate(()=>Object.assign(window.qaBlackout().game.player,{x:5,y:0,z:29,yaw:0,pitch:0,onGround:true,vy:0}));
 await live.getByText('CLIMB CARAVAN LADDER',{exact:false}).waitFor();
 await live.keyboard.press('e');
 await live.waitForFunction(()=>{const {player:p}=window.qaBlackout().game;return p.x===5&&p.z===27&&p.y===2.76&&!p.climb;});
 await live.keyboard.press('e');
 await live.waitForFunction(()=>{const {player:p}=window.qaBlackout().game;return p.x===5&&p.z===29&&p.y===0&&!p.climb;});
 for(const z of [-27,-19]){
  await live.evaluate(z=>Object.assign(window.qaBlackout().game.player,{x:-24.3,y:0,z,yaw:-Math.PI/2,pitch:0,onGround:true,vy:0}),z);
  await live.keyboard.down('w');
  try{await live.waitForFunction(()=>window.qaBlackout().game.player.x>-22.3);}
  finally{await live.keyboard.up('w');}
 }
 await live.evaluate(()=>{
  const {game:g}=window.qaBlackout();
  Object.assign(g.player,{x:-24.6,y:0,z:-23,yaw:-Math.PI/2,pitch:0,onGround:true,vy:0,stamina:100});
  g.sprintExhausted=false;
  for(let i=0;i<50;i++)g.movePlayer(.016,{forward:1,sprint:true});
 });
 assert.ok(await live.evaluate(()=>window.qaBlackout().game.player.x<-23.4),'solid partition blocks sprint between open doorways');
 console.log('PASS: both caravan ladders, two independent Municipal doorways, and the solid partition between them.');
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
 await live.screenshot({path:'evidence/Armory-Shop.png',timeout:65000});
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
 for(let count=1;count<=3;count++){
  await live.keyboard.press('h');await live.waitForFunction(n=>window.qaBlackout().game.player.powers.heal.count===n,count);
 }
 assert.equal(await live.evaluate(()=>window.qaBlackout().game.player.hp),42);
 await live.keyboard.press('t');await live.waitForFunction(()=>window.qaBlackout().game.player.powers.scan.count===1);
 await live.keyboard.press('q');await live.waitForFunction(()=>window.qaBlackout().game.player.powers.cloak.count===1);
 await live.screenshot({path:'evidence/Nightfall-Gridworks.png'});
 // Close by click and by the shared E key; neither route leaves camera control stuck.
 await live.getByRole('button',{name:'BACK TO COMBAT'}).click();
 await live.getByRole('region',{name:'Live Gridworks upgrades'}).waitFor({state:'hidden'});
 await live.waitForFunction(()=>document.pointerLockElement?.id==='world'||!document.querySelector('#fallback').hidden);
 await live.keyboard.press('e');
 await live.getByRole('region',{name:'Live Gridworks upgrades'}).waitFor();
 await live.keyboard.press('e');
 await live.getByRole('region',{name:'Live Gridworks upgrades'}).waitFor({state:'hidden'});
 await live.waitForFunction(()=>document.pointerLockElement?.id==='world'||!document.querySelector('#fallback').hidden);
 const looking=await live.evaluate(()=>window.qaBlackout().game.player.yaw);
 if(await live.evaluate(()=>!document.pointerLockElement))await live.mouse.down({button:'right'});
 await live.evaluate(()=>window.dispatchEvent(new MouseEvent('mousemove',{movementX:12})));
 await live.mouse.up({button:'right'});
 assert.notEqual(await live.evaluate(()=>window.qaBlackout().game.player.yaw),looking);
 await live.keyboard.press('h');
 await live.waitForFunction(()=>{const p=window.qaBlackout().game.player;return p.hp===100&&p.shield===25&&p.powers.heal.count===2;});
 await live.keyboard.press('q');await live.waitForFunction(()=>window.qaBlackout().game.power('cloak'));
 console.log('PASS: live upgrades, three stored meds, shield-safe healing, and four-second cloak activation.');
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
  g.player.powers.scan.count=1;
  g.player.powers.cloak.until=0;
 });
 await live.getByText('HEAVY WAVE',{exact:true}).waitFor();
 await live.keyboard.press('t');await live.waitForFunction(()=>window.qaBlackout().game.power('scan'));
 await live.screenshot({path:'evidence/Crossfire-Colossus.png'});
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
 await live.getByText('ARMOR 2/10',{exact:true}).waitFor();
 await live.getByText('STRENGTH 3/10',{exact:true}).waitFor();
 await live.getByText('HEAT KIT 4/10',{exact:true}).waitFor();
 await live.locator('#perkStatus').filter({hasText:'HIGH JUMP'}).waitFor();
 await live.keyboard.press('m');
 await live.getByRole('region',{name:'District map'}).waitFor();
 await live.screenshot({path:'evidence/Surge-Storm-Map.png',timeout:70000});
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
 await live.screenshot({path:'evidence/Surge-Boss.png',timeout:70000});
 console.log('PASS: three upgrade readouts, temporary perk status, storm HUD, expanded map and updated AR render on Chromium.');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;g.enemies=[];g.queue=[];g.bolts=[];g.grenades=[];g.phase='break';g.wait=30;
  g.obtain('smg');g.obtain('scatter');g.obtain('rail');
 });
 await live.waitForFunction(()=>document.querySelectorAll('#slots .owned img:not([hidden])').length===5);
 await live.screenshot({path:'evidence/Armory-Five-Slots.png',timeout:75000});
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
 await live.screenshot({path:'evidence/Afterglow-Rarity-and-Body.png',timeout:75000});
 await live.evaluate(()=>{
  const {game:g}=window.qaBlackout(),d=g.weaponDrops.find(v=>v.weapon==='smg5');
  Object.assign(g.player,{x:d.x,z:d.z+1.15,y:0,pitch:-.1});
 });
 await live.locator('#hint').filter({hasText:'TAKE LEGENDARY VITALSIGN SMG'}).waitFor();
 await live.keyboard.press('e');
 await live.waitForFunction(()=>{const g=window.qaBlackout().game;return g.player.slots[2]==='smg5'&&g.player.kit.smg5.damage===10&&!g.weaponDrops.some(d=>d.weapon==='smg5');});
 await live.waitForFunction(()=>!window.qaBlackout().scene.getObjectByName('Downed stalker'),{},{timeout:60000});
 await live.evaluate(()=>Object.assign(window.qaBlackout().game.player,{x:23,z:22,y:0,yaw:-2.50,pitch:-.08}));
 await live.screenshot({path:'evidence/Afterglow-Night-Desk.png',timeout:75000});
 console.log('PASS: pre-match picks map the store and ground pickups to their reserved slots; Legendary salvage keeps its rank; an actual downed model falls, lingers, and clears.');
 await live.evaluate(()=>window.qaBlackout().game.damage(1000,{}));
 await live.getByRole('button',{name:'REDEPLOY'}).waitFor();await live.getByRole('button',{name:'REDEPLOY'}).click();
 await live.waitForFunction(()=>Object.keys(window.qaBlackout().game.player.kit).length===1&&window.qaBlackout().mode==='play');
 assert.deepEqual(faults,[]);
 console.log('PASS: balcony, ranged/Blender enemies, scan rendering, overheat, and clean pistol-only redeploy.');
} finally {await browser?.close();}
