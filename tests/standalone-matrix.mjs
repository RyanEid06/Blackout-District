import assert from 'node:assert/strict';
import {chromium,firefox} from 'playwright';
import {existsSync} from 'node:fs';
import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
const [entry,out='evidence/Phase-10']=process.argv.slice(2);
if(!entry)throw Error('Pass the exact production standalone HTML.');
const targets=[
 ['Chrome',chromium,process.env.CHROMIUM||'C:/Program Files/Google/Chrome/Application/chrome.exe'],
 ['Edge',chromium,process.env.EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'],
 ['Firefox',firefox,firefox.executablePath()],
].filter(([name])=>!process.env.BLACKOUT_BROWSER||name===process.env.BLACKOUT_BROWSER);
const url=pathToFileURL(resolve(entry)).href;
await mkdir(out,{recursive:true});
let failed=false;
for(const [name,engine,path] of targets){
 if(!existsSync(path)){console.log(JSON.stringify({name,status:'not installed; not run'}));continue;}
 let browser;
 try{
  const angle=name==='Firefox'?[]:['--enable-gpu','--use-angle=d3d11'];
  browser=await engine.launch({executablePath:path,headless:true,args:angle});
  const ctx=await browser.newContext({viewport:{width:1280,height:720},offline:true});
  const page=await ctx.newPage(),errors=[],http=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url());});
  const start=performance.now();
  await page.goto(url,{timeout:20000});
  const ready=()=>page.waitForFunction(()=>document.querySelector('#viewport')?.dataset.models==='33/33',{},{timeout:20000});
  await ready();
  const modelReadyMs=Math.round(performance.now()-start);
  assert.equal(await page.evaluate(()=>typeof window.qaBlackout),'undefined');
  await page.locator('#settings').click();
  await page.locator('#displayDetails summary').click();
  await page.locator('#highContrast').check();
  await page.getByRole('button',{name:'BACK',exact:true}).click();
  await page.locator('#play').click();
  await page.locator('#hud:not([hidden])').waitFor();
  const loaded=Number(await page.locator('#mag').textContent());
  assert.ok(loaded>0);
  await page.waitForTimeout(500);
  await page.mouse.click(640,360);
  await page.waitForFunction(n=>Number(document.querySelector('#mag').textContent)===n-1,loaded);
  await page.keyboard.press('r');
  await page.locator('#readiness').waitFor({state:'visible'});
  await page.waitForFunction(n=>Number(document.querySelector('#mag').textContent)===n,loaded);
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/^RESUME/}).waitFor();
  await page.getByRole('button',{name:/^RESUME/}).click();
  await page.locator('#hud:not([hidden])').waitFor();
  await page.screenshot({path:join(out,name+'-offline.png')});
  await page.reload();
  await ready();
  await page.waitForFunction(()=>document.querySelector('#hud').hasAttribute('data-high-contrast'));
  const fallback=await ctx.newPage();
  fallback.on('pageerror',e=>errors.push(e.message));
  fallback.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url());});
  await fallback.addInitScript(()=>{
   Element.prototype.requestPointerLock=()=>Promise.reject(new Error('Forced test denial'));
  });
  await fallback.goto(url);
  await fallback.locator('#play').click();
  await fallback.locator('#fallback').waitFor({state:'visible'});
  await fallback.keyboard.press('Escape');
  await fallback.getByRole('button',{name:/^RESUME/}).waitFor();
  await fallback.getByRole('button',{name:/^RESUME/}).click();
  await fallback.locator('#fallback').waitFor({state:'visible'});
  await fallback.close();
  assert.deepEqual(http,[],'No requests should leave the offline file.');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({name,status:'passed',version:browser.version(),modelReadyMs,firstShot:true,reload:true,pauseAndResume:true,persistedSettings:true,pointerLockFallback:true,httpRequests:0}));
 }catch(e){failed=true;console.error(name+' FAILED: '+e.stack);}
 finally {await browser?.close();}
}
if(failed)process.exitCode=1;

