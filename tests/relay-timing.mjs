import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {powerRelay,operationPlans} from '../src/run-modes.js';

const [base,candidate]=process.argv.slice(2);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--enable-gpu','--use-angle=d3d11']});
try{
 for(const [build,file] of [['before',base],['after',candidate]]){
  const context=await browser.newContext({offline:true,viewport:{width:1280,height:720}});
  const page=await context.newPage(),faults=[];
  page.on('pageerror',e=>faults.push(e.message));
  const go=async point=>page.evaluate(({x,z})=>{const g=window.qaBlackout().game;Object.assign(g.player,{x,z,y:0,vy:0,onGround:true});g.wait=120;},point);
  for(const run of ['extraction','gridworks']){
   await page.goto(pathToFileURL(resolve(file)).href);
   await page.waitForFunction(()=>window.qaBlackout&&document.querySelector('#viewport').dataset.models==='33/33');
   await page.locator('#operationsButton').click();
   await page.locator('#runMode').selectOption(run);
   await page.getByRole('dialog',{name:'Operations'}).getByRole('button',{name:'BACK'}).click();
   await page.getByRole('button',{name:/DEPLOY/}).click();
   await page.waitForFunction(()=>window.qaBlackout().mode==='play');
   if(run==='gridworks'){
    await go(operationPlans.gridworks.stops[0]);await page.keyboard.press('e');
    await page.waitForFunction(()=>window.qaBlackout().game.runStep===1);
   }
   await go(powerRelay);
   await page.waitForFunction(()=>window.qaBlackout().game.canUseRunPoint());
   assert.equal(await page.evaluate(()=>window.qaBlackout().scene.getObjectByName('Power-controlled shortcut').visible),true);
   await page.evaluate(()=>{
    const g=window.qaBlackout().game,fn=g.restorePower;
    const surface=document.querySelector('#world'), gl=surface.getContext('webgl2');
    const gpu=gl.getExtension('WEBGL_debug_renderer_info');
    const run=window.relayMeasure={renderer:gpu&&gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),size:[surface.width,surface.height],sync:null,frames:[]};
    let t=null;
    function tick(now){
     if(run.sync!==null&&t!==null)run.frames.push(now-t);
     t=now;if(run.frames.length<4)requestAnimationFrame(tick);
    }
    g.restorePower=function(...args){const before=performance.now();try{return fn.apply(this,args)}finally{run.sync=performance.now()-before}};
    requestAnimationFrame(tick);
   });
   await page.waitForTimeout(650);
   await page.keyboard.press('e');
   await page.waitForFunction(()=>window.relayMeasure.frames.length===4);
   const measure=await page.evaluate(()=>({...window.relayMeasure,open:window.qaBlackout().game.powerRestored&&!window.qaBlackout().scene.getObjectByName('Power-controlled shortcut').visible}));
   assert.ok(measure.open);assert.match(measure.renderer,/Intel\(R\) UHD/);assert.deepEqual(measure.size,[1280,720]);
   if(build==='after')assert.ok(measure.sync<35,'relay still spends a long frame rebuilding navigation: '+measure.sync);
   console.log(JSON.stringify({build,run,...measure}));
  }
  assert.deepEqual(faults,[]);
  await context.close();
 }
}finally{await browser.close();}

