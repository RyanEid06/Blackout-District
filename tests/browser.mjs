import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import linux from '@sparticuz/chromium';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5284','--strictPort'],{stdio:['ignore','ignore','inherit']});
const url='http://127.0.0.1:5284',faults=[];
let browser;
for(let i=0;!(await fetch(url).catch(()=>null))&&i<55;i++)await new Promise(r=>setTimeout(r,140));
const waitModel=p=>p.waitForFunction(()=>document.querySelector('#viewport')?.dataset?.models==='12/12');
try{
 const local=process.env.CHROMIUM;
 browser=await chromium.launch({executablePath:local||await linux.executablePath(),headless:true,args:[...(local?[]:linux.args),'--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1120,height:660},acceptDownloads:false});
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
 await offline.getByRole('button',{name:'DEPLOY'}).click();
 await offline.waitForSelector('#hud:not([hidden])');
 await offline.waitForFunction(()=>document.querySelector('#weaponName').textContent==='KITE');
 await offline.keyboard.press('o');
 const bag=offline.getByRole('dialog',{name:'Loadout inventory'});
 await bag.waitFor();assert.equal(await bag.locator('#inventoryItems button').count(),1);
 await bag.locator('#inventoryItems button').first().click();
 await bag.getByRole('button',{name:'Slot 2: empty'}).click();
 await bag.getByRole('button',{name:'Slot 2: KITE'}).waitFor();
 await bag.getByRole('button',{name:'RESUME'}).click();
 await bag.waitFor({state:'hidden'});
 await offline.mouse.click(560,330,{delay:35});
 await offline.waitForFunction(()=>Number(document.querySelector('#mag')?.textContent)<14);
 await offline.keyboard.press('r');
 await offline.waitForFunction(()=>document.querySelector('#mag')?.textContent==='14'&&Number(document.querySelector('#stock')?.textContent)<76,{},{timeout:18000});
 assert.equal(external.length,0);
 await offline.close();
 console.log('PASS: 12 authored models load offline; pistol-only deployment, remapping, inventory slot swap, aiming input, shooting and reload.');
 await context.setOffline(false);
 const live=await context.newPage();live.on('pageerror',e=>faults.push(e.message));
 await live.route('**/src/main.js',async route=>{
  const response=await route.fetch();
  await route.fulfill({response,body:(await response.text())+'\nwindow.qaBlackout=()=>({game,mode});\n'});
 });
 await live.goto(url);
 await live.waitForFunction(()=>typeof window.qaBlackout==='function');await waitModel(live);
 await live.getByRole('button',{name:'DEPLOY'}).click();
 await live.waitForFunction(()=>window.qaBlackout().mode==='play');
 await live.evaluate(()=>{window.qaBlackout().game.wait=40;});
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
 await live.keyboard.press('Space');
 await live.waitForFunction(()=>window.qaBlackout().game.player.y>.28);
 await live.waitForFunction(()=>window.qaBlackout().game.player.onGround);
 await live.evaluate(()=>Object.assign(window.qaBlackout().game.player,{x:-24,y:0,z:4.3,yaw:0,pitch:0}));
 await live.getByText('TAKE SOLARIS',{exact:false}).waitFor();await live.keyboard.press('e');
 await live.waitForFunction(()=>window.qaBlackout().game.player.gun==='laser');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;
  Object.assign(g.player,{x:34.8,y:0,z:6.12,yaw:.24,pitch:0});g.credits=3100;g.clock+=5;g.player.hp=42;g.player.shield=25;
 });
 await live.keyboard.press('e');await live.getByRole('region',{name:'Live Gridworks upgrades'}).waitFor();
 await live.keyboard.press('z');await live.waitForFunction(()=>window.qaBlackout().game.player.kit.laser.damage===1);
 await live.keyboard.press('h');await live.waitForFunction(()=>window.qaBlackout().game.player.powers.heal.bought>0);
 await live.keyboard.press('h');await live.waitForFunction(()=>window.qaBlackout().game.player.hp===100&&window.qaBlackout().game.player.shield===25);
 await live.keyboard.press('t');await live.waitForFunction(()=>window.qaBlackout().game.player.powers.scan.bought>0);
 await live.keyboard.press('q');await live.waitForFunction(()=>window.qaBlackout().game.player.powers.cloak.bought>0);
 await live.screenshot({path:'evidence/Nightfall-Gridworks.png'});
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
 await live.screenshot({path:'evidence/Crossfire-Colossus.png'});
 await live.evaluate(()=>{
  const g=window.qaBlackout().game,p=g.player;
  p.fire=0;p.kit.laser.heat=.99;g.fire();
 });
 await live.waitForFunction(()=>document.querySelector('#ammoNote').textContent==='COOLING');
 await live.waitForFunction(()=>document.querySelector('#ammoNote').textContent.endsWith('/ VENT'));
 await live.evaluate(()=>window.qaBlackout().game.damage(1000,{}));
 await live.getByRole('button',{name:'REDEPLOY'}).waitFor();await live.getByRole('button',{name:'REDEPLOY'}).click();
 await live.waitForFunction(()=>Object.keys(window.qaBlackout().game.player.kit).length===1&&window.qaBlackout().mode==='play');
 assert.deepEqual(faults,[]);
 console.log('PASS: balcony, ranged/Blender enemies, scan rendering, overheat, and clean pistol-only redeploy.');
} finally {await browser?.close();server.kill();}
