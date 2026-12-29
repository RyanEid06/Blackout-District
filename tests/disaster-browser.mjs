import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

const [entry,dir]=process.argv.slice(2);
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:process.platform==='win32'?['--enable-gpu','--use-angle=d3d11']:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const context=await browser.newContext({offline:true,viewport:{width:1280,height:720}});
 const p=await context.newPage(),faults=[];
 p.on('pageerror',err=>faults.push(err.message));
 p.on('console',m=>{if(m.type()==='error')faults.push(m.text());});
 p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
 await p.addInitScript(()=>localStorage.setItem('blackout:prefs',JSON.stringify({quality:'balanced',reduced:false})));
 await p.goto(pathToFileURL(resolve(entry)).href);
 await p.locator('#play').click();
 await p.waitForFunction(()=>window.qaBlackout().mode==='play');
 const stamps=await p.evaluate(()=>{
  const {scene}=window.qaBlackout(),wrecks=[],paint=new Set();
  scene.traverse(o=>{
   if(o.name.startsWith('Wreck / ')){
    wrecks.push(o.name);
    o.traverse(child=>{if(child.isMesh)paint.add(child.material.color.getHexString());});
   }
  });
  return {asset:document.querySelector('#viewport').dataset.wrecks,wrecks,paint:[...paint],
   fracture:scene.getObjectByName('Cooling Walk / Thermal Fracture').geometry.index.count,
   sky:!!scene.getObjectByName('Disaster sky / soot front'),
   rooms:['Relay / scorched control floor','Metro / abandoned ticket line','Night Desk / evacuated lobby','Municipal / intake markings'].filter(n=>scene.getObjectByName(n)).length
  };
 });
 assert.equal(stamps.asset,'blender');assert.equal(stamps.wrecks.length,7);
 assert.equal(new Set(stamps.wrecks).size,3);assert(stamps.paint.length>6);
 assert(stamps.fracture>=500&&stamps.sky);assert.equal(stamps.rooms,4);
 console.log('Offline Blender wrecks and authored interiors:',JSON.stringify(stamps));
 await p.evaluate(()=>{
  const g=window.qaBlackout().game;g.enemies=[];g.queue=[];g.phase='break';g.wait=65;
  g.clock=Math.max(18,g.clock);
  Object.assign(g.player,{x:10.3,y:0,z:-3.0,vy:0,driveX:0,driveZ:0,
   yaw:Math.atan2(10.3-15.8,-3+5),pitch:-.17,onGround:true});
 });
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 await p.screenshot({path:join(dir,'Cooling-Walk.png')});
 const motion=()=>p.evaluate(()=>{
  const {scene,budget}=window.qaBlackout(),fx=scene.getObjectByName('Hood fire - Cooling Walk'),ash=scene.getObjectByName('Falling sky ash');
  return {flame:fx.children.find(o=>o.name==='Flame 0').material.uniforms.clock.value,
   flow:scene.getObjectByName('Cooling Walk / Thermal Fracture').material.uniforms.clock.value,
   ash:Array.from(ash.geometry.attributes.position.array.slice(0,ash.geometry.drawRange.count*3)).join(),count:ash.geometry.drawRange.count,max:budget.ash,visible:ash.visible};
 });
 const a=await motion();
 // Software-rendered CI frames can take longer than a fixed wall-clock sleep.
 // Wait for actual simulation and rendered weather progression, not a delay.
 await p.waitForFunction(before=>{
  const {scene}=window.qaBlackout(),fx=scene.getObjectByName('Hood fire - Cooling Walk'),ash=scene.getObjectByName('Falling sky ash');
  const moving=Array.from(ash.geometry.attributes.position.array.slice(0,ash.geometry.drawRange.count*3)).join();
  return fx.children.find(o=>o.name==='Flame 0').material.uniforms.clock.value>before.flame+.08 &&
   scene.getObjectByName('Cooling Walk / Thermal Fracture').material.uniforms.clock.value>before.flow+.08 && moving!==before.ash;
 },a,{timeout:30000});
 const b=await motion();
 assert(a.visible);assert.equal(a.count,a.max);assert(b.flame>a.flame&&b.flow>a.flow&&b.ash!==a.ash);
 // Compare health and height before and after an actual keyboard crossing. No AI in the break.
 const before=await p.evaluate(()=>{
  const g=window.qaBlackout().game;
  Object.assign(g.player,{x:13.25,y:0,z:-2.1,yaw:0,pitch:-.22,vy:0,driveX:0,driveZ:0,onGround:true});
  return {health:g.player.hp,shield:g.player.shield};
 });
 await p.keyboard.down('w');
 await p.waitForFunction(()=>window.qaBlackout().game.player.z < -7.1,{},{timeout:30000});
 await p.keyboard.up('w');
 const after=await p.evaluate(()=>{const q=window.qaBlackout().game.player;return {health:q.hp,shield:q.shield,y:q.y};});
 assert.deepEqual(after,{...before,y:0});
 console.log('Thermal fracture crossed using normal movement: no damage or height change.');
 assert.deepEqual(faults,[]);
}finally{await browser.close();}

