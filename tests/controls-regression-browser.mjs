import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
import {mkdir} from 'node:fs/promises';
const [file,dir]=process.argv.slice(2);await mkdir(dir,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:process.platform==='win32'?['--enable-gpu','--use-angle=d3d11']:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const ctx=await b.newContext({offline:true,viewport:{width:960,height:540}}),p=await ctx.newPage(),faults=[];
 p.on('pageerror',e=>faults.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
 await p.addInitScript(()=>{localStorage.setItem('blackout:keys',JSON.stringify({use:'KeyE',inventory:'KeyI'}));localStorage.setItem('blackout:prefs',JSON.stringify({quality:'low',reduced:true}));});
 await p.goto(pathToFileURL(resolve(file)).href);await p.locator('#play').click();await p.waitForFunction(()=>window.qaBlackout().mode==='play');
 await p.evaluate(()=>{window.qaBlackout().game.wait=120;});
 await p.keyboard.press('e');await p.locator('#inventory[open]').waitFor();await p.keyboard.press('e');await p.locator('#inventory[open]').waitFor({state:'hidden'});
 await p.evaluate(()=>Object.assign(window.qaBlackout().game.player,{x:12,z:7,y:0,onGround:true}));
 await p.keyboard.press('e');await p.getByRole('dialog',{name:'Switchyard Armory'}).waitFor();assert.equal(await p.locator('#inventory[open]').count(),0);await p.keyboard.press('e');await p.getByRole('dialog',{name:'Switchyard Armory'}).waitFor({state:'hidden'});
 await p.evaluate(()=>{const g=window.qaBlackout().game;Object.assign(g.player,{x:0,z:6,y:0,onGround:true});for(const k of ['ar','smg','rail'])g.obtain(k);g.player.slots=['pistol','ar',null,'smg','rail'];g.switch('rail');});
 const wheel=async (delta,w)=>{await p.mouse.wheel(0,delta);await p.waitForFunction(w=>window.qaBlackout().game.player.gun===w,w,{timeout:20000});};
 await wheel(120,'pistol');await wheel(-120,'rail');await wheel(-120,'smg');await wheel(-120,'ar');await wheel(120,'smg');await wheel(120,'rail');
 await p.evaluate(()=>{const g=window.qaBlackout().game;Object.assign(g.player,{x:39,z:-12,y:0,onGround:true,yaw:-1.57,pitch:1.05});});
 await p.waitForFunction(()=>{const {scene,camera}=window.qaBlackout();const sky=scene.getObjectByName('Disaster sky / soot front');return sky.position.distanceTo(camera.position)<.001&&camera.position.x>35;});
 await p.screenshot({path:join(dir,'Sky-edge.png')});assert.deepEqual(faults,[]);
 console.log('PASS: legacy contextual E, wheel wrapping both directions/skipping an empty slot, and centered sky at district edge.');
}finally{await b.close();}
