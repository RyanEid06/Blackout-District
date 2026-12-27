import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import linux from '@sparticuz/chromium';

const server=await createServer({server:{host:'127.0.0.1',port:5296,strictPort:true,hmr:false,watch:null}});
const url='http://127.0.0.1:5296',faults=[];
let browser;
try{
 await server.listen();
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
 const pose=async ({x,y,z,yaw,pitch})=>{
  await page.evaluate(({x,y,z,yaw,pitch})=>{
   const {game:g}=window.qaDistrict();g.clock+=6;g.wait=200;
   Object.assign(g.player,{x,y,z,yaw,pitch,onGround:true});
  },{x,y,z,yaw,pitch});
  await page.waitForTimeout(350);
 };
 await pose({x:3.6,y:0,z:17.4,yaw:.82,pitch:.13});
 await page.screenshot({path:'evidence/06-Freight-Deck.png'});
 await pose({x:26.4,y:0,z:-4.3,yaw:.52,pitch:.13});
 await page.screenshot({path:'evidence/07-Cooling-Walk.png'});
 await pose({x:-4,y:2.3,z:10.5,yaw:Math.PI,pitch:-.1});
 await page.keyboard.down('w');
 await page.waitForFunction(()=>window.qaDistrict().game.player.z>11.15);
 await page.keyboard.press('Space');
 await page.waitForFunction(()=>window.qaDistrict().game.player.y>2.65);
 await page.waitForFunction(()=>{const p=window.qaDistrict().game.player;return p.z>14&&p.y===0&&p.onGround;});
 await page.keyboard.up('w');
 assert.deepEqual(faults,[]);
 console.log('PASS: Freight Deck and Cooling Walk rendered; actual forward/jump input left the Freight Deck and landed on the street.');
} finally {await browser?.close();await server.close();}
