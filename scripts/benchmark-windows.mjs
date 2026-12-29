import {chromium} from 'playwright';
import {frameStats} from '../src/render-budget.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';

const [entry,dir,label='capture']=process.argv.slice(2);
const duration=Number(process.env.BLACKOUT_CAPTURE_MS)||60_000;
if(!entry||!dir||!process.env.CHROMIUM)throw new Error('Provide entry, evidence directory and CHROMIUM.');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--enable-gpu','--use-angle=d3d11']});
try{
 const out={label,requestedDuration:duration,captures:{}};
 for(const [name,wave] of process.env.BLACKOUT_ROUTE_FIGHT==='1'?[['route-fight',5]]:[['opening',1],['late',20]]){
  const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,offline:true});
  try{
   const page=await context.newPage(),faults=[];
   page.on('pageerror',e=>faults.push(e.message));
   await page.addInitScript(()=>localStorage.setItem('blackout:prefs',JSON.stringify({quality:'balanced',reduced:false})));
   await page.goto(pathToFileURL(resolve(entry)).href);
   await page.waitForFunction(()=>typeof window.qaBlackout==='function'&&document.querySelector('#viewport').dataset.models==='33/33');
   await page.getByRole('button',{name:'DEPLOY'}).click();
   await page.waitForFunction(()=>window.qaBlackout().mode==='play');
   const setup=await page.evaluate(wave=>{
    const {game}=window.qaBlackout(),canvas=document.querySelector('#world'),gl=canvas.getContext('webgl2');
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    const renderer=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    let a=9281;game.random=()=>((a=(Math.imul(a,1664525)+1013904223)>>>0)/4294967296);
    game.wave=wave-1;game.startWave();game.contract=null;
    if(wave>1){game.spawnDelay=0;for(let i=0;i<7;i++)game.spawn(i%3===0?'ranged':'drone');}
    return {renderer,buffer:[canvas.width,canvas.height],wave:game.wave};
   },wave);
   if(!setup.renderer?.includes('Intel(R) UHD Graphics')||String(setup.buffer)!=='1280,720')throw Error('Unexpected benchmark hardware/buffer: '+JSON.stringify(setup));
   const data=await page.evaluate(({ms,route})=>new Promise(resolve=>{
    let first=null,last=null,peakEnemies=0,playFrames=0,firedAt=-1000,segment=-1;const frames=[];
    const waypoints=[[12.5,-.9,16.45,-5],[23.1,6.2,29,4],[9,1,1,0]];
    const step=t=>{
     const q=window.qaBlackout();
     if(first===null)first=t;
     const elapsed=t-first;
     // An invulnerable QA observer keeps the scene and wave active. No production hook.
     if(q.mode==='play'){q.game.player.hp=100;playFrames++;}
     peakEnemies=Math.max(peakEnemies,q.game.enemies.length);
     // Repeat the same slow look motion in both builds.
     if(route){
      const leg=Math.min(2,Math.floor(elapsed/5000));
      const [x,z,tx,tz]=waypoints[leg],p=q.game.player;
      if(leg!==segment){segment=leg;Object.assign(p,{x,z,y:0,vx:0,vz:0,vy:0,driveX:0,driveZ:0,onGround:true});}
      const boss=leg===2?q.game.enemies.find(e=>e.kind==='heavy'):null;
      p.yaw=Math.atan2(p.x-(boss?.x??tx),p.z-(boss?.z??tz))+.055*Math.sin(elapsed*.002);p.pitch=-.04;
      if(elapsed-firedAt>220){q.game.fire();firedAt=elapsed;}
     }else q.game.player.yaw=.21*Math.sin(elapsed*.00056);
     if(elapsed>3_000&&last!==null)frames.push(t-last);
     last=t;
     if(elapsed<ms+3_000)requestAnimationFrame(step);else resolve({frames,peakEnemies,playFrames,mode:q.mode});
    };requestAnimationFrame(step);
   }),{ms:duration,route:name==='route-fight'});
   if(data.mode!=='play'||!data.peakEnemies||faults.length)throw Error(JSON.stringify({data:{...data,frames:data.frames.length},faults}));
   const sorted=[...data.frames].sort((a,b)=>a-b),q=p=>sorted[Math.ceil(sorted.length*p)-1];
   const {long,...stats}=frameStats(data.frames);
   out.captures[name]={...setup,...stats,peakEnemies:data.peakEnemies,p99:q(.99),over20ms:sorted.filter(x=>x>20).length,trace:data.frames};
   await page.screenshot({path:join(dir,label+'-'+name+'.png'),timeout:30_000});
   console.log(JSON.stringify({...out.captures[name],trace:undefined}));
  }finally{await context.close();}
 }
 await writeFile(join(dir,label+'-frametimes.json'),JSON.stringify(out,null,2)+'\n');
}finally{await browser.close();}
