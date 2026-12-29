import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [fixture,out]=process.argv.slice(2);
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--enable-gpu','--use-angle=d3d11']});
try{
 for(const legacy of [true,false]){
  const ctx=await b.newContext({offline:true,viewport:{width:1280,height:720}});
  const p=await ctx.newPage(),faults=[];
  p.on('pageerror',e=>faults.push(e.message));
  await p.addInitScript(legacy=>{
   if(legacy)localStorage.setItem('blackout:keys',JSON.stringify({reload:'KeyF'}));
   const pad={axes:[0,0,0,0],connected:true,buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
   window.testPad=pad;window.padReads=0;
   Object.defineProperty(navigator,'getGamepads',{value:()=>{window.padReads++;return [pad]},configurable:true});
  },legacy);
  const tap=async i=>{
   for(const pressed of [true,false]){
    const reads=await p.evaluate(({i,pressed})=>{window.testPad.buttons[i].pressed=pressed;return window.padReads;},{i,pressed});
    await p.waitForFunction(n=>window.padReads>=n+2,reads);
   }
  };
  await p.goto(pathToFileURL(resolve(fixture)).href);
  await p.locator('#play').click();
  await p.waitForFunction(()=>window.qaBlackout().mode==='play');
  const mag=()=>p.evaluate(()=>window.qaBlackout().game.player.kit.pistol.mag);
  const loaded=await mag();
  if(legacy){
   await p.waitForTimeout(350);
   await p.mouse.click(640,350);await p.waitForFunction(n=>window.qaBlackout().game.player.kit.pistol.mag===n-1,loaded);
  }
  await p.keyboard.press('m');await p.locator('#tacticalMap').waitFor();
  await p.waitForFunction(()=>!document.pointerLockElement);
  const floor=p.locator('#mapFloorButton');
  if(legacy){
   await p.keyboard.press('f');
   await p.waitForTimeout(200);
   assert.match(await floor.textContent(),/All floors/,'F reload never consumes the map shortcut');
   await p.waitForFunction(n=>window.qaBlackout().game.player.kit.pistol.mag===n,loaded);
  }
  const key=(await floor.textContent()).trim().match(/([A-Z])$/)?.[1];
  if(legacy)assert.notEqual(key,'F');else assert.equal(key,'F');
  assert.ok(key,'a usable keyboard floor binding is shown');
  await p.keyboard.press(key.toLowerCase());await floor.filter({hasText:/Street floor/}).waitFor();
  await floor.click();await floor.filter({hasText:/Upper floors/}).waitFor();
  await floor.focus();await tap(0);await floor.filter({hasText:/All floors/}).waitFor();
  await p.screenshot({path:join(out,'Map-floor-'+(legacy?'legacy-reload-F':'default-F')+'.png')});
  assert.deepEqual(faults,[]);
  console.log('PASS '+(legacy?'legacy Reload=F remains usable with open map':'default F stays floor cycle')+'; keyboard, button and controller cycle floors.');
  await ctx.close();
 }
}finally{await b.close();}

