import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import linux from '@sparticuz/chromium';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5257','--strictPort'],{stdio:['ignore','ignore','inherit']});
const url='http://127.0.0.1:5257', faults=[];
let browser;
for(let i=0;!(await fetch(url).catch(()=>null))&&i<50;i++)await new Promise(r=>setTimeout(r,150));
try{
 const local=process.env.CHROMIUM;
 browser=await chromium.launch({executablePath:local||await linux.executablePath(),headless:true,args:[...(local?[]:linux.args),'--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:720},acceptDownloads:false});
 const offline=await context.newPage(),failed=[];
 offline.on('pageerror',e=>faults.push(e.message));offline.on('request',r=>{if(/^https?:/.test(r.url()))failed.push(r.url());});
 await context.setOffline(true);
 await offline.goto(pathToFileURL(resolve('release/Play Blackout District.html')).href);
 await offline.waitForSelector('#world');
 await offline.waitForTimeout(1000);
 assert.equal(await offline.locator('h1').innerText(),'BLACKOUT\nDISTRICT');
 await offline.screenshot({path:'evidence/01-title.png'});
 await offline.getByRole('button',{name:'SETTINGS'}).click();
 await offline.getByLabel('Rendering').selectOption('low');
 await offline.getByRole('button',{name:'BACK'}).click();
 await offline.getByRole('button',{name:'DEPLOY'}).click();
 await offline.waitForSelector('#hud:not([hidden])');
 await offline.keyboard.press('Space');
 await offline.waitForFunction(()=>document.querySelector('#mag')?.textContent==='11');
 await offline.keyboard.press('r');
 await offline.waitForFunction(()=>document.querySelector('#mag')?.textContent==='12'&&document.querySelector('#stock')?.textContent==='59',{},{timeout:15000});
 await offline.keyboard.press('Escape');
 await offline.getByRole('button',{name:'RESUME'}).waitFor();
 assert.equal(failed.length,0,'portable build attempted no network requests');
 await offline.close();
 console.log('PASS: portable file opens offline; deploy, fire, timed reload and pause work.');
 await context.setOffline(false);
 const live=await context.newPage();
 live.on('pageerror',e=>faults.push(e.message));
 await live.route('**/src/main.js',async route=>{
  const response=await route.fetch();
  const body=(await response.text())+'\nwindow.qaBlackout=()=>({game,mode});\n';
  await route.fulfill({response,body});
 });
 await live.goto(url);
 await live.waitForFunction(()=>typeof window.qaBlackout==='function');
 await live.getByRole('button',{name:'DEPLOY'}).click();
 await live.waitForFunction(()=>window.qaBlackout().mode==='play');
 await live.keyboard.down('w');await live.waitForFunction(()=>window.qaBlackout().game.player.z<5.5);await live.keyboard.up('w');
 // Stage the player beside a real cache; the equipped item must come through the shipped UI controls.
 await live.evaluate(()=>Object.assign(window.qaBlackout().game.player,{x:-17,z:1.6,yaw:0,pitch:0}));
 await live.keyboard.press('e');
 await live.waitForFunction(()=>document.querySelector('#weaponName').textContent==='VOLT-9');
 await live.keyboard.press('1');
 await live.waitForFunction(()=>document.querySelector('#weaponName').textContent==='VECTOR');
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;
  Object.assign(g.player,{x:2,z:5.6,yaw:.067,pitch:0,fire:0});
  g.wait=0;g.tick(.015);g.enemies.length=0;g.spawnDelay=30;g.spawn('drone',[1.7,.6]);
 });
 await live.keyboard.press('Space');
 await live.waitForFunction(()=>document.querySelector('#cross').classList.contains('hit')||window.qaBlackout().game.enemies.some(e=>e.hp<e.max));
 await live.waitForFunction(()=>window.qaBlackout().game.player.fire===0);
 await live.evaluate(()=>{
  const g=window.qaBlackout().game,e=g.enemies[0],p=g.player;
  if(e){p.yaw=Math.atan2(p.x-e.x,p.z-e.z);p.pitch=Math.atan2(1.04-1.66,Math.hypot(e.x-p.x,e.z-p.z));}
 });
 await live.keyboard.press('Space');
 await live.waitForFunction(()=>window.qaBlackout().game.kills>=1);
 console.log('PASS: keyboard movement, real salvage prompt, weapon switch, aimed hit and kill.');
 // Stage wave five by completing the earlier waves in the director, not by changing its rules.
 await live.evaluate(()=>{
  const g=window.qaBlackout().game;
  for(let wave=g.wave;wave<5;wave++){g.enemies=[];g.queue=[];g.tick(.015);g.wait=0;g.tick(.015);}
  g.enemies=[];g.spawnDelay=8;g.spawn('heavy',[0,-4.4]);g.spawn('heavy',[-5,-9]);g.spawn('stalker',[4,-8]);
  Object.assign(g.player,{x:0,z:5.6,yaw:0,pitch:.008,hp:100});
 });
 await live.getByText('HEAVY WAVE',{exact:true}).waitFor();
 await live.waitForFunction(()=>window.qaBlackout().game.enemies.filter(e=>e.kind==='heavy').length===2);
 await live.screenshot({path:'evidence/02-heavy-wave.png'});
 await live.evaluate(()=>window.qaBlackout().game.damage(100,{}));
 await live.getByRole('button',{name:'REDEPLOY'}).waitFor();
 assert.equal(await live.locator('#hud').isVisible(),false);
 await live.getByRole('button',{name:'REDEPLOY'}).click();
 await live.waitForFunction(()=>window.qaBlackout().game.score===0&&window.qaBlackout().mode==='play');
 assert.deepEqual(faults,[]);
 console.log('PASS: fifth-wave robots render, death screen and restart work; no uncaught browser errors.');
} finally {await browser?.close();server.kill();}
