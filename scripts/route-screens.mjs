import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [input,out,label='route']=process.argv.slice(2);
if(!input||!out||!process.env.CHROMIUM)throw Error('Pass fixture, evidence folder, and CHROMIUM.');
await mkdir(out,{recursive:true});
const points=[
 ['Town-Square',3.6,0,9.7,0,0,-7],
 ['East-Turn',4.0,0,6.7,10,1.1,4.2],
 ['Relay-East-Ramp',8.1,0,1.5,13.1,1,-1.7],
 ['Gridworks-West-Approach',23.1,0,6.2,28,1.5,7.0],
 ['Car-Fire',12.5,0,-.9,16.45,1.15,-5],
 ['Switchyard',10.2,0,12.9,12,0,7],
 ['Gridworks',32.6,0,7.3,34,0,4],
 ['Metro-07',-23.4,0,19.3,-24.5,0,27],
 ['Relay-House',-2.4,0,6.1,0,0,-7],
 ['Night-Desk',23.8,0,19,21,0,24.8],
];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--enable-gpu','--use-angle=d3d11']});
try{
 const context=await browser.newContext({offline:true,deviceScaleFactor:1,viewport:{width:1280,height:720}});
 const page=await context.newPage(),faults=[];
 page.on('pageerror',e=>faults.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('blackout:prefs',JSON.stringify({quality:'balanced',reduced:false})));
 await page.goto(pathToFileURL(resolve(input)).href);
 await page.waitForFunction(()=>typeof window.qaBlackout==='function'&&document.querySelector('#viewport').dataset.models==='33/33');
 await page.getByRole('button',{name:'DEPLOY'}).click();
 await page.waitForFunction(()=>window.qaBlackout().mode==='play');
 const sceneStats=[];
 for(const point of points){
  await page.evaluate(([name,x,y,z,tx,ty,tz])=>{
   const {game:g}=window.qaBlackout();g.wait=120;g.clock=Math.max(7,g.clock);g.enemies=[];
   const p=g.player,yaw=Math.atan2(x-tx,z-tz),pitch=Math.atan2(ty-.63-y,Math.hypot(tx-x,tz-z));
   Object.assign(p,{x,y,z,yaw,pitch,onGround:true,driveX:0,driveZ:0,vy:0});
  },point);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  sceneStats.push(await page.evaluate(name=>{const q=window.qaBlackout(),canvas=document.querySelector('#world');return {name,calls:q.calls,triangles:q.triangles,buffer:[canvas.width,canvas.height]};},point[0]));
  if(process.env.BLACKOUT_ROUTE_NO_SHOTS!=='1')await page.screenshot({path:join(out,label+'-'+point[0]+'.png')});
  console.log('Captured '+point[0]+' at 1280×720.');
 }
 if(process.env.BLACKOUT_POWER_VIEWS==='1'){
  await page.evaluate(()=>{
   const {game:g}=window.qaBlackout();const x=30,z=6.7,tx=34,tz=4;
   Object.assign(g.player,{x,z,y:0,yaw:Math.atan2(x-tx,z-tz),pitch:-.10,onGround:true,driveX:0,driveZ:0,vy:0});
  });
  await page.waitForFunction(()=>!window.qaBlackout().scene.getObjectByName('Restored district circuit').visible);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await page.screenshot({path:join(out,label+'-Gridworks-Power-Off.png')});
  await page.evaluate(()=>window.qaBlackout().game.restorePower());
  await page.waitForFunction(()=>window.qaBlackout().scene.getObjectByName('Restored district circuit').visible);
  await page.screenshot({path:join(out,label+'-Gridworks-Power-On.png')});
  console.log('Matched Gridworks circuit off/on.');
 }
 if(faults.length)throw Error(faults.join('\n'));
 await writeFile(join(out,label+'-route.json'),JSON.stringify({viewport:[1280,720],points,sceneStats,pageErrors:faults},null,2)+'\n');
}finally{await browser.close();}
