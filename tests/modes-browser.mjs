import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
import {operationPlans,powerRelay,extractionPoint} from '../src/run-modes.js';

const [fixture,production,output='evidence/Phase-07']=process.argv.slice(2);
await mkdir(output,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--enable-gpu','--use-angle=d3d11']});
try{
 const context=await b.newContext({viewport:{width:1280,height:720},offline:true});
 const page=await context.newPage(),faults=[],requests=[];
 page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 const shot=name=>page.screenshot({path:join(output,name+'.png')});
 const run=async(id,{difficulty='standard',seed='afterglow'}={})=>{
  await page.locator('#operationsButton').click();
  const d=page.getByRole('dialog',{name:'Operations'});
  await d.locator('#runMode').selectOption(id);
  if(id!=='practice')await d.locator('#runDifficulty').selectOption(difficulty);
  if(id==='challenge')await d.getByLabel('Challenge seed').fill(seed);
  if(id==='extraction')await shot('Operations-selector');
  await d.getByRole('button',{name:'BACK'}).click();
  await page.getByRole('button',{name:/DEPLOY/}).click();
  await page.locator('#hud').waitFor({state:'visible'});
 };
 await page.goto(pathToFileURL(resolve(production)).href);
 await page.waitForFunction(()=>document.querySelector('#viewport').dataset.models==='33/33');
 assert.equal(await page.evaluate(()=>window.qaBlackout),undefined);
 await run('practice');
 await page.getByText('PRACTICE RANGE • FREE ARMORY',{exact:true}).waitFor({state:'visible'});
 await page.keyboard.press('e');
 const shop=page.getByRole('dialog',{name:'Switchyard Armory'});
 await shop.waitFor();
 assert.ok(await page.getByRole('button',{name:'Equip free'}).count()>0);
 await shot('Practice-free-armory');
 await page.locator('#closeShop').click();
 await page.close();

 const q=await context.newPage();
 q.on('pageerror',e=>faults.push(e.message));
 q.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 await q.goto(pathToFileURL(resolve(fixture)).href);
 await q.waitForFunction(()=>typeof window.qaBlackout==='function');
 const op=async(id)=>{
  await q.locator('#operationsButton').click();
  const d=q.getByRole('dialog',{name:'Operations'});
  await d.locator('#runMode').selectOption(id);
  await d.getByRole('button',{name:'BACK'}).click();
  await q.getByRole('button',{name:/DEPLOY/}).click();
  await q.waitForFunction(()=>window.qaBlackout().mode==='play');
 };
 const go=async({x,z,y=0,yaw=0,pitch=-.10})=>q.evaluate(a=>{
  const g=window.qaBlackout().game;Object.assign(g.player,a,{onGround:true,driveX:0,driveZ:0,vy:0});g.wait=120;
 },{x,z,y,yaw,pitch});
 const leave=async()=>{
  if(await q.evaluate(()=>window.qaBlackout().mode==='play'))await q.keyboard.press('Escape');
  await q.locator('#returnTitle').click();
 };
 const ladder=async(tag)=>{
  await go({x:-1,z:27,y:0,yaw:-Math.PI/2});
  await q.locator('#hint').filter({hasText:'CLIMB CARAVAN LADDER'}).waitFor();
  if(tag==='extraction-gated')await q.screenshot({path:join(output,'Caravan-ladder-before-power.png')});
  await q.keyboard.press('e');
  await q.waitForFunction(()=>{const p=window.qaBlackout().game.player;return p.y===2.76&&!p.climb});
  await q.locator('#hint').filter({hasText:'DESCEND LADDER'}).waitFor();
  if(tag==='gridworks-powered')await q.screenshot({path:join(output,'Caravan-roof-after-power.png')});
  await q.keyboard.press('e');
  await q.waitForFunction(()=>{const p=window.qaBlackout().game.player;return p.y===0&&!p.climb});
  console.log('PASS: '+tag+' has both real ladder prompts and climb/descend.');
 };
 for(const id of ['survival','extraction','gridworks']){
  await op(id);await ladder(id+'-gated');
  if(id!=='survival'){
   const points=id==='extraction'?[powerRelay]:operationPlans.gridworks.stops;
   for(const [index,point] of points.entries()){
    await go(point);
    await q.waitForFunction(()=>window.qaBlackout().game.canUseRunPoint());
    await q.keyboard.press('e');
    await q.waitForFunction(i=>{const g=window.qaBlackout().game;return g.powerRestored||g.runStep===i+1},index);
   }
   await q.waitForFunction(()=>window.qaBlackout().game.powerRestored);
   await ladder(id+'-powered');
  }
  await leave();
 }
 await op('extraction');
 await go(powerRelay);
 await q.keyboard.press('e');
 await q.waitForFunction(()=>{const {game,scene}=window.qaBlackout();return game.powerRestored&&scene.getObjectByName('Restored district circuit').visible&&!scene.getObjectByName('Power-controlled shortcut').visible;});
 await q.screenshot({path:join(output,'Relay-power-restored.png')});
 console.log('PASS: real Relay interaction restores visible circuit and opens the operation shortcut.');
 await q.evaluate(()=>{
  const g=window.qaBlackout().game;g.wave=g.run.waves;g.phase='fight';g.queue=[];g.enemies=[];g.contract=null;
 });
 await q.waitForFunction(()=>window.qaBlackout().game.phase==='evac');
 await go(extractionPoint);
 await q.screenshot({path:join(output,'South-Gate-extraction.png')});
 await q.keyboard.press('e');
 await q.waitForFunction(()=>window.qaBlackout().game.phase==='complete'&&window.qaBlackout().mode==='complete');
 await q.screenshot({path:join(output,'Extraction-complete.png')});
 await leave();
 console.log('PASS: finite extraction enters a timed final stage and successful South Gate use ends the session.');
 for(const [id,plan] of Object.entries(operationPlans)){
  await op(id);
  for(let i=0;i<plan.stops.length;i++){
   await go(plan.stops[i]);await q.keyboard.press('e');
   await q.waitForFunction(n=>window.qaBlackout().game.runStep===n,i+1);
  }
  await leave();
  console.log('PASS: '+plan.title+' visits its landmarks and records both operations.');
 }
 assert.deepEqual(requests,[]);assert.deepEqual(faults,[]);
 console.log('Verified zero network requests and errors in the operation flows.');
}finally{await b.close();}
