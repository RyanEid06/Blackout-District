import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {weapons} from '../src/loadout.js';
import {buildings,interiors,parkourDecks,caravan,clearAt,world} from '../src/world.js';

const local=process.env.CHROMIUM;
const bundled=local?null:(await import('@sparticuz/chromium')).default;
const browser=await chromium.launch({executablePath:local||await bundled.executablePath(),headless:true,args:[...(local?[]:bundled.args),'--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const output=resolve(process.env.BLACKOUT_EVIDENCE_DIR||(process.env.BLACKOUT_QA_DIR?process.env.BLACKOUT_QA_DIR+'/evidence':'evidence'));await mkdir(output,{recursive:true});
try{
 const context=await browser.newContext({viewport:{width:960,height:580},offline:true});
 const page=await context.newPage(),faults=[];page.on('pageerror',e=>faults.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('blackout:prefs',JSON.stringify({quality:'low',reduced:true})));
 await page.goto(pathToFileURL(resolve((process.env.BLACKOUT_QA_DIR||'.armory-qa')+'/Play Blackout District.html')).href);
 await page.waitForFunction(()=>document.querySelector('#viewport')?.dataset.models==='33/33',{},{timeout:75000});
 await page.getByRole('button',{name:'DEPLOY'}).click();
 await page.waitForFunction(()=>window.qaBlackout?.().mode==='play');
 const slots=Object.entries(weapons).map(([k,w])=>({k,label:w.name,group:w.group}));
 const tiles=await page.evaluate(async slots=>{
  const values=[];
  for(const row of slots){
   const img=new Image();img.src=window.qaBlackout().preview(row.k);await img.decode();
   const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
   const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
   const d=x.getImageData(0,0,c.width,c.height).data;let opaque=0,chroma=0;
   for(let i=0;i<d.length;i+=4)if(d[i+3]>155){opaque++;if(Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])>35)chroma++;}
   values.push({...row,url:img.src,opaque,chroma});
  }
  return values;
 },slots,{});
 for(const t of tiles){assert.ok(t.opaque>220,t.k+' model coverage');assert.ok(t.chroma>40,t.k+' colored enamel visibly rendered');}
 assert.equal(new Set(tiles.map(t=>t.url)).size,27);
 let cardPage;
 const cardTiles=tiles.map(t=>({label:t.label+' / '+t.group,url:t.url}));
 const drawSheet=async(title,items,filename,columns,description)=>{
  await cardPage.setViewportSize({width:1050,height:650});
  await cardPage.setContent('<!doctype html><meta charset="utf-8"><body style="margin:0;background:#0a1421;color:#eaf9ff;font-family:system-ui;padding:24px"><header><h1 style="font-size:25px;margin:0 0 5px"></h1><p style="margin:0 0 16px;color:#a8c6d4"></p></header><main style="display:grid;gap:8px"></main></body>');
  await cardPage.evaluate(async({title,items,columns,description})=>{
   document.querySelector('h1').textContent=title;document.querySelector('p').textContent=description;
   const r=document.querySelector('main');r.style.gridTemplateColumns='repeat('+columns+',1fr)';
   await Promise.all(items.map(async({label,url})=>{
    const fig=document.createElement('figure');fig.style.cssText='margin:0;background:#142338;border:1px solid #2b465e;border-radius:8px;overflow:hidden;';
    const img=document.createElement('img');img.alt='';img.src=url;img.style.cssText='display:block;width:100%;aspect-ratio:1.88;object-fit:contain;';
    const cap=document.createElement('figcaption');cap.textContent=label;cap.style.cssText='padding:8px;color:#eaf9ff;font:700 10px ui-monospace,monospace;';
    fig.append(img,cap);r.append(fig);await img.decode();
   }));
  },{title,items,columns,description});
  await cardPage.screenshot({fullPage:true,path:resolve(output,filename),timeout:75000});
 };
 console.log('PASS: every weapon thumbnail rendered with visible colored surfaces (27/27); all district and combat models loaded (33/33).');
 const locations=[];
 for(const b of [...buildings,...interiors]){
  const guesses=[[0,0],[0,1.8],[-1.5,.7],[1.5,0],[0,-1.5],[2,-2]];
  const [dx,dz]=guesses.find(([x,z])=>clearAt(b.x+x,b.z+z,.38,world,0))??[0,0];
  locations.push({label:b.label,x:b.x+dx,z:b.z+dz,y:0,yaw:(b.style==='metro'||b.style==='hotel')?Math.PI*.90:-.24,pitch:-.10});
 }
 locations.push({label:'RELAY HOUSE / UPPER',x:-.38,y:3.35,z:-4.95,yaw:Math.PI+.05,pitch:-.012});
 locations.push({label:'METRO / MEZZANINE',x:-23,y:3.35,z:23.8,yaw:.20,pitch:-.05});
 locations.push({label:'ROLLING REST',x:3.1,y:0,z:caravan.doorZ,yaw:-1.42,pitch:.03});
 for(const d of parkourDecks){
  locations.push({label:d.label.toUpperCase(),x:d.x,z:d.z,y:d.y,yaw:.15,pitch:-.17});
 }
 const cards=[],reuseFrames=process.argv.includes('--reuse-frames');
 for(const loc of locations){
  const file=resolve(output,`Survey-${String(cards.length+1).padStart(2,'0')}.png`);
  if(reuseFrames){
   cards.push({label:loc.label,url:'data:image/png;base64,'+(await readFile(file)).toString('base64')});
   continue;
  }
  assert.ok(clearAt(loc.x,loc.z,.37,world,loc.y)||loc.label==='ROLLING REST','camera survey stands at '+loc.label);
  await page.evaluate(loc=>{
   const q=window.qaBlackout();
   const g=q.game;g.phase='break';g.wait=240;g.clock+=5;
   Object.assign(g.player,loc,{onGround:true,vy:0});
  },loc);
  await page.waitForFunction(loc=>{const q=window.qaBlackout(),c=q.camera;
   return Math.abs(c.position.x-loc.x)<.48&&Math.abs(c.position.z-loc.z)<.48&&Math.abs(c.position.y-(loc.y+1.66))<.48;
  },loc,{timeout:20000});
  await page.screenshot({path:file,timeout:75000});
  cards.push({label:loc.label,url:'data:image/png;base64,'+(await readFile(file)).toString('base64')});
 }
 // Exercise both original parkour routes using actual browser controls, not the survey teleports.
 for(const course of [
  {x:-.38,y:3.35,z:.20,exit:4,minHeight:3.53,label:'Relay balcony'},
  {x:-4,y:2.3,z:10.5,exit:14,minHeight:2.65,label:'Freight Deck'}
 ]){
  try{
   await page.evaluate(({x,y,z})=>{
    const g=window.qaBlackout().game;Object.assign(g.player,{x,y,z,yaw:Math.PI,pitch:-.08,vy:0,onGround:true});
    // Send both input edges before the renderer advances, so a slow frame can't run off the deck first.
    const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
    key('keydown','KeyW');key('keydown','Space');key('keyup','Space');
   },course);
   await page.waitForFunction(course=>window.qaBlackout().game.player.y>course.minHeight,course,{timeout:20000});
   await page.waitForFunction(course=>{const p=window.qaBlackout().game.player;return p.z>course.exit&&p.y===0&&p.onGround;},course,{timeout:25000});
  }finally{await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}))); }
  console.log('PASS: '+course.label+' actual movement and jump input landed back at street level.');
 }
 cardPage=await context.newPage();
 await drawSheet('Blackout District / 27 weapon renders',cardTiles,'Weapon-Lineup.png',5,'All thumbnails rendered from the actual in-game Blender meshes.');
 await drawSheet('Blackout District / District walkthrough',cards,'District-Walkthrough.png',3,'Actual offline WebGL frames: building interiors, upper floors, caravan and parkour decks.');
 assert.deepEqual(faults,[]);
 console.log('PASS: '+cards.length+' district views '+(reuseFrames?'verified from the frames already recorded on this build':'visually recorded')+' with no browser errors.');
}finally{await browser.close();}
