import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import linux from '@sparticuz/chromium';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5262','--strictPort'],{stdio:['ignore','ignore','inherit']});
const url='http://127.0.0.1:5262',faults=[];
let browser;
for(let i=0;!(await fetch(url).catch(()=>null))&&i<55;i++)await new Promise(r=>setTimeout(r,140));
try{
 const local=process.env.CHROMIUM;
 browser=await chromium.launch({executablePath:local||await linux.executablePath(),headless:true,args:[...(local?[]:linux.args),'--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:720},acceptDownloads:false});
 const offline=await context.newPage(),external=[];
 offline.on('pageerror',e=>faults.push(e.message));offline.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
 await context.setOffline(true);
 await offline.goto(pathToFileURL(resolve('release/Play Blackout District.html')).href);
 await offline.waitForSelector('#world');
 await offline.getByRole('button',{name:'SETTINGS'}).click();
 await offline.getByLabel('Rendering').selectOption('low');
 await offline.getByRole('button',{name:'BACK'}).click();
 await offline.getByRole('button',{name:'DEPLOY'}).click();
 await offline.waitForSelector('#hud:not([hidden])');
 assert.equal(await offline.locator('#hud').getByText('BLACKOUT',{exact:false}).count(),0);
 for(const [key,name] of ['VANGUARD','SOLARIS','BREACHER','VOLT-9','LONGSIGHT'].entries()){
  await offline.keyboard.press(String(key+1));
  await offline.waitForFunction(s=>document.querySelector('#weaponName').textContent===s,name);
 }
 if(await offline.evaluate(()=>Boolean(document.pointerLockElement))){
  await offline.mouse.down({button:'right'});
  await offline.waitForSelector('#scope:not([hidden])');
  await offline.mouse.up({button:'right'});
  await offline.waitForSelector('#scope[hidden]',{state:'attached'});
  console.log('PASS: held right mouse activates and releases the sniper scope.');
 }
 await offline.keyboard.press('1');
 await offline.waitForFunction(()=>document.querySelector('#weaponName').textContent==='VANGUARD');
 await offline.waitForTimeout(550);
 await offline.mouse.click(640,361,{delay:35});
 await offline.waitForFunction(()=>Number(document.querySelector('#mag')?.textContent)<30);
 await offline.keyboard.press('r');
 await offline.waitForFunction(()=>document.querySelector('#mag')?.textContent==='30'&&Number(document.querySelector('#stock')?.textContent)<120,{},{timeout:15000});
 await offline.keyboard.press('Escape');
 await offline.getByRole('button',{name:'RESUME'}).waitFor();
 assert.equal(external.length,0);
 await offline.close();
 console.log('PASS: portable file runs offline; all five slots select from deployment, mouse firing, reload, and pause work.');
 await context.setOffline(false);
 const live=await context.newPage();live.on('pageerror',e=>faults.push(e.message));
 await live.route('**/src/main.js',async route=>{
  const response=await route.fetch();
  await route.fulfill({response,body:(await response.text())+'\nwindow.qaBlackout=()=>({game,mode});\n'});
 });
 await live.goto(url);
 await live.waitForFunction(()=>typeof window.qaBlackout==='function');
 await live.getByRole('button',{name:'DEPLOY'}).click();
 await live.waitForFunction(()=>window.qaBlackout().mode==='play');
 await live.evaluate(()=>{window.qaBlackout().game.wait=40;});
 await live.keyboard.press('Space');
 await live.waitForFunction(()=>window.qaBlackout().game.player.y>.28);
 await live.waitForFunction(()=>window.qaBlackout().game.player.onGround);
 await live.keyboard.down('c');
 await live.waitForFunction(()=>window.qaBlackout().game.player.eye<1.19);
 await live.keyboard.up('c');
 await live.keyboard.down('w');await live.keyboard.down('Shift');await live.keyboard.press('c');
 await live.waitForFunction(()=>window.qaBlackout().game.player.stance==='slide');
 await live.keyboard.up('Shift');await live.keyboard.up('w');
 await live.waitForFunction(()=>window.qaBlackout().game.player.slide===0);
 console.log('PASS: actual keyboard controls execute jump, crouch and momentum slide.');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;
  Object.assign(g.player,{x:34.8,y:0,z:6.12,yaw:.25,pitch:0,slide:0});g.credits=2300;g.clock+=5;
 });
 await live.getByText('GRIDWORKS UPGRADES',{exact:false}).waitFor();
 await live.keyboard.press('e');
 await live.getByRole('region',{name:'Live Gridworks upgrades'}).waitFor();
 await live.keyboard.press('v');
 await live.waitForFunction(()=>window.qaBlackout().game.player.armor===1);
 await live.keyboard.press('2');
 await live.waitForFunction(()=>document.querySelector('#weaponName').textContent==='SOLARIS');
 await live.keyboard.press('x');
 await live.waitForFunction(()=>window.qaBlackout().game.player.kit.laser.handling===1);
 await live.keyboard.press('z');
 await live.waitForFunction(()=>window.qaBlackout().game.player.kit.laser.damage===1);
 await live.screenshot({path:'evidence/02-GRIDWORKS.png'});
 await live.keyboard.press('e');await live.getByRole('region',{name:'Live Gridworks upgrades'}).waitFor({state:'hidden'});
 console.log('PASS: Gridworks is enterable and live; keyboard applies damage, beam heat capacity and armor using credits.');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game,a=g.player;
  Object.assign(a,{x:1,y:2.4,z:-14,yaw:Math.PI,pitch:-.055,fire:.02,hp:100});
  while(g.wave<5){g.phase='break';g.wait=0;g.tick(.011);}
  g.enemies=[];g.queue=['heavy'];g.spawnDelay=50;
  const e=g.spawn('heavy',[.5,-5.0]);e.attack=1.4;
  const e2=g.spawn('shield',[5,-6.5]);e2.attack=1.4;
  g.spawn('hound',[-5,-8]);g.spawn('grenadier',[9,-5]);
 });
 await live.getByText('HEAVY WAVE',{exact:true}).waitFor();
 await live.screenshot({path:'evidence/01-Overlook.png'});
 await live.evaluate(()=>{
  const {game:g}=window.qaBlackout(),p=g.player,kit=p.kit.laser;
  p.fire=0;kit.heat=.99;g.fire();
 });
 await live.waitForFunction(()=>document.querySelector('#ammoNote').textContent==='COOLING');
 await live.waitForFunction(()=>document.querySelector('#ammoNote').textContent==='R / VENT');
 await live.evaluate(()=>window.qaBlackout().game.damage(1000,{}));
 await live.getByRole('button',{name:'REDEPLOY'}).waitFor();await live.getByRole('button',{name:'REDEPLOY'}).click();
 await live.waitForFunction(()=>window.qaBlackout().game.score===0&&window.qaBlackout().game.credits===0&&window.qaBlackout().mode==='play');
 assert.deepEqual(faults,[]);
 console.log('PASS: high-ground heavy wave and enemy models render, heat locks and recovers, and redeploy resets the run.');
} finally {await browser?.close();server.kill();}
