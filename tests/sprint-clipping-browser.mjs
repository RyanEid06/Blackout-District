import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
const [entry,dir]=process.argv.slice(2);await mkdir(dir,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:process.platform==='win32'?['--enable-gpu','--use-angle=d3d11']:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const c=await b.newContext({offline:true,viewport:{width:1280,height:720}}),p=await c.newPage(),faults=[];
 p.on('pageerror',e=>faults.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
 await p.addInitScript(()=>localStorage.setItem('blackout:prefs',JSON.stringify({quality:'balanced',reduced:false,fieldOfView:70})));
 await p.goto(pathToFileURL(resolve(entry)).href);await p.locator('#play').click();
 await p.waitForFunction(()=>window.qaBlackout().mode==='play');
 const advance=async n=>{const start=await p.evaluate(()=>window.qaBlackout().game.clock);await p.waitForFunction(t=>window.qaBlackout().game.clock>=t,start+n,{timeout:45000});};
 await p.evaluate(()=>{const {game:g}=window.qaBlackout();g.wait=120;Object.assign(g.player,{x:0,z:30,y:0,yaw:0,stamina:25,stance:'stand',onGround:true,driveX:0,driveZ:0});});
 await p.keyboard.down('w');await p.keyboard.down('Shift');await advance(.25);
 assert.notEqual(await p.evaluate(()=>window.qaBlackout().game.player.stance),'sprint');
 await p.keyboard.up('Shift');await p.keyboard.up('w');await p.waitForTimeout(550);
 await p.evaluate(()=>{const g=window.qaBlackout().game;g.player.stamina=25;window.sprintFrames=[];window.recordSprint=true;
  const sample=()=>{if(!window.recordSprint)return;const q=window.qaBlackout();window.sprintFrames.push({t:q.game.clock,stance:q.game.player.stance,fov:q.camera.fov,stamina:q.game.player.stamina});requestAnimationFrame(sample);};requestAnimationFrame(sample);
 });
 // Two physical forward key edges and a held second press.
 await p.evaluate(()=>{for(const type of ['keydown','keyup','keydown'])window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW',key:'w',bubbles:true}));});
 await p.waitForFunction(()=>window.qaBlackout().game.player.stance==='sprint',{},{timeout:15000});
 await advance(3.25);
 const samples=await p.evaluate(()=>{window.recordSprint=false;return window.sprintFrames;});
 const first=samples.findIndex(s=>s.stance==='sprint'),end=samples.findIndex((s,i)=>i>first&&s.stance!=='sprint');
 assert(first>=0&&end>first);assert(samples.slice(end).every(s=>s.stance!=='sprint'));
 assert(samples.at(-1).stamina>15);assert(Math.max(...samples.slice(1).map((s,i)=>Math.abs(s.fov-samples[i].fov)))<2.2);
 await p.keyboard.up('w');await p.screenshot({path:join(dir,'Sprint-exhausted.png')});
 console.log('Real double-W sprint exhausted once, stamina recovered while held without sprint/FOV flicker.',JSON.stringify({frames:samples.length,maxFov:Math.max(...samples.map(s=>s.fov)),transitions:samples.filter((s,i)=>i&&s.stance!==samples[i-1].stance).length}));
 for(const [x,side] of [[-6.30,-1],[-6.30,1],[6.30,-1],[6.30,1]]){
  await p.evaluate(({x,side})=>{const g=window.qaBlackout().game;Object.assign(g.player,{x,z:-4.2+side*(2.225+.65),y:0,yaw:side>0?0:Math.PI,pitch:0,stance:'stand',eye:1.66,onGround:true,vy:0,driveX:0,driveZ:0});},{x,side});
  await p.keyboard.down('w');await advance(.65);await p.keyboard.up('w');
  const q=await p.evaluate(()=>{const {game:g,camera}=window.qaBlackout();return {x:g.player.x,y:g.player.y,z:g.player.z,eye:camera.position.y,camZ:camera.position.z};});
  assert(side*(q.z+4.2)>=2.225+.32,JSON.stringify(q));
  assert(side*(q.camZ+4.2)>=2.225+.32);
  assert(q.y<.1);
  await p.screenshot({path:join(dir,'Ramp-'+x+'-'+side+'.png')});
 }
 assert.deepEqual(faults,[]);console.log('Four Relay ramp faces blocked the mover and camera in live game.');
}finally{await b.close();}
