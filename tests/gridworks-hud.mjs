import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [file,out]=process.argv.slice(2);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--enable-gpu','--use-angle=d3d11']});
try{
 for(const [width,height] of [[1280,720],[960,580]])for(const hudScale of [1,1.2]){
  const context=await browser.newContext({offline:true,viewport:{width,height}});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(hudScale=>{
   localStorage.setItem('blackout:prefs',JSON.stringify({hudScale,radioCaptions:true,subtitleScale:1.35}));
   localStorage.setItem('blackout:keys',JSON.stringify({use:'KeyJ'}));
   const pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
   window.testPad=pad;window.padReads=0;
   Object.defineProperty(navigator,'getGamepads',{value:()=>{window.padReads++;return [pad]},configurable:true});
  },hudScale);
  async function tap(i){
   for(const pressed of [true,false]){
    const reads=await p.evaluate(({i,pressed})=>{window.testPad.buttons[i].pressed=pressed;return window.padReads;},{i,pressed});
    await p.waitForFunction(n=>window.padReads>=n+2,reads);
   }
  }
  await p.goto(pathToFileURL(resolve(file)).href);
  await p.getByRole('button',{name:/DEPLOY/}).click();
  await p.waitForFunction(()=>window.qaBlackout?.().mode==='play');
  await p.evaluate(()=>{
   const g=window.qaBlackout().game;g.credits=10000;
   g.startWave();g.spawnDelay=100;
   Object.assign(g.player,{x:34.8,z:6.12,y:0,vy:0,onGround:true});
   g.player.powers.scan.bought=g.wave;g.player.powers.cloak.until=g.clock+5;
  });
  await p.locator('#onboardingTip').filter({hasText:/Press J/}).waitFor({timeout:8000});
  await p.keyboard.press('j');
  await p.locator('#terminal').waitFor();
  await p.waitForFunction(()=>!document.querySelector('#radioCaption').hidden&&!document.querySelector('#announce').hidden);
  const overlap=await p.evaluate(()=>{
   const terminal=document.querySelector('#terminal').getBoundingClientRect();
   return ['.radar .wave','#hostileCount','.mag','.health','#announce','#radioCaption'].filter(sel=>{
    const el=document.querySelector(sel),r=el.getBoundingClientRect();
    return el.hidden||!r.width||!r.height||Math.min(terminal.right,r.right)-Math.max(terminal.left,r.left)>1&&Math.min(terminal.bottom,r.bottom)-Math.max(terminal.top,r.top)>1;
   });
  });
  assert.deepEqual(overlap,[],width+'x'+height+' at '+hudScale);
  await p.locator('#powersHud').waitFor({state:'hidden'});
  await p.locator('#terminal [data-power="scan"] strong').filter({hasText:'READY'}).waitFor();
  await p.screenshot({path:join(out,'Gridworks-'+width+'-'+hudScale+'.png')});
  const focus=()=>p.evaluate(()=>document.activeElement.dataset.upgrade??document.activeElement.dataset.power);
  for(const [i,k] of ['damage','handling','armor','cloak','heal','scan'].entries()){
   if(i)await p.keyboard.press('Tab');
   assert.equal(await focus(),k,'keyboard can reach '+k);
  }
  await p.keyboard.press('j');await p.locator('#terminal').waitFor({state:'hidden'});
  await p.locator('#hint').filter({hasText:/J \/ GRIDWORKS/}).waitFor();
  await tap(6);
  await p.locator('#hint').filter({hasText:/X \/ Square \/ GRIDWORKS/}).waitFor();
  await tap(2);await p.locator('#terminal').waitFor();
  for(const [i,k] of ['damage','handling','armor','cloak','heal','scan'].entries()){
   if(i)await tap(13);
   assert.equal(await focus(),k,'controller can reach '+k);
  }
  await tap(1);await p.locator('#terminal').waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);console.log('PASS '+width+'x'+height+' at '+hudScale+' with simultaneous banner and caption and six keyboard/pad actions.');
  await context.close();
 }
}finally{await browser.close();}

