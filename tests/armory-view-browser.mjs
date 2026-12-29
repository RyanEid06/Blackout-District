import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {weapons} from '../src/loadout.js';

const [entry,dir]=process.argv.slice(2);
const captureAll=process.env.BLACKOUT_ARMORY_CAPTURE!=='0';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:process.platform==='win32'?['--enable-gpu','--use-angle=d3d11']:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const context=await browser.newContext({offline:true,viewport:{width:1280,height:720}});
 const p=await context.newPage(),faults=[],report=[];
 p.on('pageerror',e=>faults.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
 await p.addInitScript(()=>{
  localStorage.setItem('blackout:keys',JSON.stringify({fallbackAim:'KeyB'}));
  localStorage.setItem('blackout:prefs',JSON.stringify({quality:'low',reduced:true,aimMode:'hold',fieldOfView:70}));
  Element.prototype.requestPointerLock=()=>Promise.reject(Error('Audit uses keyboard fallback ADS'));
 });
 await p.goto(pathToFileURL(resolve(entry)).href);
 await p.locator('#play').click();
 await p.locator('#fallback').waitFor();
 await p.evaluate(()=>{const {game:g}=window.qaBlackout();g.wait=180;g.queue=[];g.enemies=[];});
 const advance=async seconds=>{const now=await p.evaluate(()=>window.qaBlackout().game.clock);
  await p.waitForFunction(t=>window.qaBlackout().game.clock>=t,now+seconds,{timeout:45_000});};
 const measure=()=>p.evaluate(()=>{
  const {scene,camera}=window.qaBlackout(),rig=scene.getObjectByName('FirstPersonRig');
  if(!rig.visible)return {scoped:true,center:false};
  const point=camera.position.clone(), vertices=[];
  let screenMinX=Infinity,screenMaxX=-Infinity,screenMinY=Infinity,screenMaxY=-Infinity,center=false;
  rig.traverseVisible(o=>{
   if(!o.isMesh)return;
   const geo=o.geometry,attr=geo.attributes.position,index=geo.index;
   // True projected triangles are measured rather than a bounding rectangle
   // (which incorrectly marks the open gap between Kite's sight ears).
   for(let i=0;i<attr.count;i++){
    point.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld).project(camera);
    vertices[i]=[point.x,point.y,point.z];
    screenMinX=Math.min(screenMinX,point.x);screenMaxX=Math.max(screenMaxX,point.x);
    screenMinY=Math.min(screenMinY,point.y);screenMaxY=Math.max(screenMaxY,point.y);
   }
   const tri=(a,b,c)=>{
    if(a[2]<-1||a[2]>1||b[2]<-1||b[2]>1||c[2]<-1||c[2]>1)return false;
    const u=a[0]*b[1]-a[1]*b[0],v=b[0]*c[1]-b[1]*c[0],w=c[0]*a[1]-c[1]*a[0];
    return Math.abs(u+v+w)>1e-10&&((u>=0&&v>=0&&w>=0)||(u<=0&&v<=0&&w<=0));
   };
   for(let i=0;i<(index?.count??attr.count)&&!center;i+=3){
    const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
    center=tri(vertices[a],vertices[b],vertices[c]);
   }
  });
  return {scoped:false,center,width:(screenMaxX-screenMinX)/2,top:screenMaxY,bottom:screenMinY};
 });
 for(const [weapon,meta] of Object.entries(weapons)){
  await p.evaluate(k=>{
   const {game:g}=window.qaBlackout();
   for(const key of Object.keys(g.player.kit))if(key!=='pistol')delete g.player.kit[key];
   g.player.slots=['pistol',null,null,null,null];
   if(k!=='pistol'){if(!g.obtain(k))throw Error('Cannot equip '+k);g.player.slots[1]=k;}
   g.switch(k);
  },weapon);
  await p.waitForFunction(k=>window.qaBlackout().game.player.gun===k,weapon);
  await advance(.28);
  await p.waitForFunction(()=>window.qaBlackout().camera.fov>=68.5&&document.querySelector('#scope').hidden,{},{timeout:45000});
  const hip=await measure();
  if(captureAll||['pistol','smg','scar','rail','rpg2'].includes(weapon))await p.screenshot({path:join(dir,weapon+'-hip.png'),timeout:50_000});
  await p.keyboard.down('b');
  await p.waitForFunction(()=>window.qaBlackout().game.player.aiming);
  // Render delta is capped separately from simulated time. Wait for the
  // actual camera/overlay instead of assuming a fixed number of game seconds.
  if(meta.scope)await p.waitForFunction(()=>!document.querySelector('#scope').hidden&&window.qaBlackout().scene.getObjectByName('FirstPersonRig').visible===false,{},{timeout:45000});
  else await p.waitForFunction(()=>window.qaBlackout().camera.fov<=59.1,{},{timeout:45000});
  const ads=await measure();
  if(captureAll||['pistol','smg','scar','rail','rpg2'].includes(weapon))await p.screenshot({path:join(dir,weapon+'-ads.png'),timeout:50_000});
  report.push({weapon,name:meta.name,hip,ads});
  console.log(weapon,JSON.stringify({hip,ads}));
  await p.keyboard.up('b');
  await p.waitForFunction(()=>!window.qaBlackout().game.player.aiming);
 }
 await writeFile(join(dir,'coverage.json'),JSON.stringify(report,null,2));
 assert.deepEqual(faults,[]);
 assert.equal(report.length,27);
 for(const {weapon,hip,ads} of report){
  assert(!hip.scoped&&!hip.center&&hip.width<=.55,weapon+' hip view obstructed: '+JSON.stringify(hip));
  assert(!ads.center,weapon+' aim center obstructed: '+JSON.stringify(ads));
  if(weapons[weapon].scope)assert(ads.scoped,weapon+' should render scope overlay');
  else assert(!ads.scoped&&ads.width<=.50,weapon+' aim model too broad: '+JSON.stringify(ads));
 }
 console.log('PASS: all 27 offline authored first-person models, 54 hip/ADS geometry measurements, clear aim center and rendered scope overlays.');
}finally{await browser.close();}
