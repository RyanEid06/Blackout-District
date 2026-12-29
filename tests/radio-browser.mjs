import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {radioLines} from '../src/soundscape.js';
const [file,dir]=process.argv.slice(2);await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:process.platform==='win32'?['--enable-gpu','--use-angle=d3d11']:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const context=await browser.newContext({offline:true,viewport:{width:1280,height:720}});
 const p=await context.newPage(),faults=[];
 p.on('pageerror',e=>faults.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
 await p.addInitScript(()=>{localStorage.setItem('blackout:prefs',JSON.stringify({radioVolume:1,radioCaptions:true,volume:0,ambienceVolume:0,scoreVolume:0}));});
 await p.goto(pathToFileURL(resolve(file)).href);await p.locator('#play').click();
 const active=async id=>{
  await p.waitForFunction(id=>window.qaBlackout().radioVoice().active===id,id,{timeout:30000});
  const {duration,played,cached}=await p.evaluate(()=>window.qaBlackout().radioVoice());
  assert(duration>2&&duration<5);assert(cached===5);
  assert.equal(await p.locator('#radioCaption').textContent(),'RADIO: '+radioLines[id].text);
  return {duration,played};
 };
 const event=async id=>p.evaluate(id=>{
  const {game:g}=window.qaBlackout();g.wait=120;g.enemies=[];g.queue=[];g.clock+=6;
  if(id==='boss')g.emit('wave',{wave:5,heavy:true,bosses:1});
  if(id==='hounds')g.emit('wave',{wave:4,hounds:true,heavy:false});
  if(id==='storm')g.emit('contractStart',{contract:{kind:'storm'}});
  if(id==='clear')g.emit('clear',{payout:20});
 },id);
 const heard={deploy:await active('deploy')};
 for(const id of ['hounds','boss','storm','clear']){await event(id);heard[id]=await active(id);}
 const played=heard.clear.played;await p.keyboard.press('Escape');await p.waitForFunction(()=>window.qaBlackout().mode==='pause');
 assert.equal(await p.evaluate(()=>window.qaBlackout().radioVoice().active),null);
 await p.locator('#play').click();await p.waitForFunction(()=>window.qaBlackout().mode==='play');
 await p.evaluate(()=>{const el=document.getElementById('radioVolume');el.value='0';el.dispatchEvent(new Event('input'));});
 await event('boss');await p.locator('#radioCaption').filter({hasText:radioLines.boss.text}).waitFor();
 assert.equal(await p.evaluate(()=>window.qaBlackout().radioVoice().active),null);
 assert.equal(await p.evaluate(()=>window.qaBlackout().radioVoice().played),played);
 assert.deepEqual(faults,[]);
 console.log('All five embedded radio clips decoded and played alongside exact captions; pause stops voice; mute keeps captions.',JSON.stringify(heard));
}finally{await browser.close();}
