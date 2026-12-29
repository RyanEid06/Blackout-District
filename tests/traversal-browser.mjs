import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
const [entry,dir]=process.argv.slice(2);
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:process.platform==='win32'?['--enable-gpu','--use-angle=d3d11']:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const c=await browser.newContext({offline:true,viewport:{width:1280,height:720}}),p=await c.newPage(),faults=[];
 p.on('pageerror',e=>faults.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
 await p.addInitScript(()=>localStorage.setItem('blackout:run',JSON.stringify({id:'gridworks',difficulty:'scout',seed:'restart-check'})));
 await p.goto(pathToFileURL(resolve(entry)).href);
 await p.locator('#play').click();await p.waitForFunction(()=>window.qaBlackout().mode==='play');
 await p.evaluate(()=>{
  const {game:g}=window.qaBlackout();g.wave=3;g.credits=873;g.score=5230;g.wait=25;
  g.player.hp=61;g.player.shield=42;g.player.kit.pistol.mag=4;g.powerRestored=true;
 });
 await p.keyboard.press('Escape');await p.waitForFunction(()=>window.qaBlackout().mode==='pause');
 await p.locator('#saveBreak').click();
 const saved=await p.evaluate(()=>localStorage.getItem('blackout:checkpoint'));assert(saved);
 await p.locator('#restartRun').click();await p.locator('#restartPrompt').waitFor({state:'visible'});
 await p.screenshot({path:join(dir,'Restart-confirmation.png')});
 await p.getByRole('button',{name:'CANCEL',exact:true}).click();
 assert.equal(await p.evaluate(()=>window.qaBlackout().game.credits),873);
 await p.locator('#restartRun').click();await p.locator('#restartConfirm').click();
 await p.waitForFunction(()=>window.qaBlackout().mode==='play');
 const state=await p.evaluate(()=>{const {game:g}=window.qaBlackout();return {
  id:g.run.id,difficulty:g.difficultyId,seed:g.seedText,wave:g.wave,hp:g.player.hp,shield:g.player.shield,credits:g.credits,score:g.score,equipment:Object.keys(g.player.kit),power:g.powerRestored,save:localStorage.getItem('blackout:checkpoint')
 };});
 assert.deepEqual(state,{id:'gridworks',difficulty:'scout',seed:'restart-check',wave:0,hp:100,shield:100,credits:0,score:0,equipment:['pistol'],power:false,save:saved});
 console.log('Restart cancel preserves run; restart resets active operation and preserves saved checkpoint.');
 await p.evaluate(()=>{const g=window.qaBlackout().game;g.wait=60;Object.assign(g.player,{x:-7.79,y:3.35*.7,z:-2.105,yaw:Math.PI-.25,onGround:true,stamina:4,driveX:0,driveZ:0,stance:'stand'});});
 // Use simulated time rather than fixed wall time; software rendering can run slowly.
 const advance=async seconds=>{
  const start=await p.evaluate(()=>window.qaBlackout().game.clock);
  await p.waitForFunction(target=>window.qaBlackout().game.clock>=target,start+seconds,{timeout:45000});
 };
 await p.keyboard.press('w');await p.keyboard.down('w');await advance(.7);
 await p.keyboard.down('c');await advance(.3);await p.keyboard.up('c');await p.keyboard.up('w');await p.keyboard.down('w');
 await advance(.75);await p.keyboard.up('w');
 const landing=await p.evaluate(()=>{const q=window.qaBlackout().game.player;return {x:q.x,z:q.z,y:q.y,stance:q.stance};});
 assert(landing.z>-.5);assert.equal(landing.stance,'stand');assert(landing.y>=0);
 await p.evaluate(()=>{const g=window.qaBlackout().game;Object.assign(g.player,{x:-35,y:0,z:-14,vy:0,yaw:0,driveX:0,driveZ:0,onGround:true});});
 await p.keyboard.down('w');await advance(1);await p.keyboard.up('w');
 const stop=await p.evaluate(()=>window.qaBlackout().game.player.z);
 assert(stop>-15&&stop<-14.5);console.log('Live ramp exit and Municipal denied yard:',JSON.stringify({landing,stop}));
 assert.deepEqual(faults,[]);
}finally{await browser.close();}

