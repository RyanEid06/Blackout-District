import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
import linux from '@sparticuz/chromium';

const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5289','--strictPort'],{stdio:['ignore','ignore','inherit']});
const url='http://127.0.0.1:5289',faults=[];
let browser;
try{
 for(let i=0;!(await fetch(url).catch(()=>null))&&i<50;i++)await new Promise(r=>setTimeout(r,140));
 const local=process.env.CHROMIUM;
 browser=await chromium.launch({executablePath:local||await linux.executablePath(),headless:true,args:[...(local?[]:linux.args),'--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1120,height:650}});
 page.on('pageerror',e=>faults.push(e.message));
 await page.route('**/src/main.js',async route=>{
  const response=await route.fetch();
  await route.fulfill({response,body:(await response.text())+'\nwindow.qaDistrict=()=>({game,mode});\n'});
 });
 await page.goto(url);
 await page.waitForFunction(()=>typeof window.qaDistrict==='function');
 await page.getByRole('button',{name:'DEPLOY'}).click();
 await page.waitForFunction(()=>window.qaDistrict().mode==='play');
 await page.evaluate(()=>{
  const {game:g}=window.qaDistrict();g.clock+=6;g.wait=200;
  Object.assign(g.player,{x:-1.2,y:0,z:12.8,yaw:-.085,pitch:.17,onGround:true});
 });
 await page.waitForTimeout(400);
 await page.screenshot({path:'evidence/03-Relay-House-Exterior.png'});
 await page.evaluate(()=>{
  const {game:g}=window.qaDistrict();
  Object.assign(g.player,{x:-.38,y:3.35,z:-4.95,yaw:Math.PI+.05,pitch:-.012,onGround:true});
 });
 await page.waitForTimeout(400);
 await page.screenshot({path:'evidence/04-Relay-House-Balcony.png'});
 await page.keyboard.down('w');
 await page.waitForFunction(()=>window.qaDistrict().game.player.z>-1.3);
 await page.keyboard.press('Space');
 await page.waitForFunction(()=>window.qaDistrict().game.player.y>3.65);
 await page.waitForFunction(()=>{const p=window.qaDistrict().game.player;return p.z>4&&p.y===0&&p.onGround;});
 await page.keyboard.up('w');
 assert.deepEqual(faults,[]);
 console.log('PASS: staged Relay House exterior and second-floor balcony rendered; actual forward/jump inputs reached and left the balcony, and landed on the street.');
} finally {await browser?.close();server.kill();}
