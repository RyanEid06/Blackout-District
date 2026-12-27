import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,weapons,wavePlan,seeded} from '../src/sim.js';
import {currentPlace} from '../src/radar.js';
import {world,buildings,insertionGates,navigation,position,sight,clearAt} from '../src/world.js';
import {waveCredits} from '../src/progression.js';
const dice=()=>seeded(859);
test('an organic hit reaches the visual dispatcher instead of being mistaken for an enemy type',()=>{
 const g=new Game({objects:[],random:dice()});const e=g.spawn('stalker',[0,3]);
 g.hit(e,14,{x:0,y:1.6,z:6},{x:0,y:1.2,z:3});
 assert.ok(g.drain().some(v=>v.kind==='fleshHit'&&v.enemyKind==='stalker'));
});
test('upward motion stops under a ceiling instead of phasing to the floor above',()=>{
 const ceiling={x:0,z:6,h:2.56,low:2.30,w:6,d:6,kind:'slab'};
 const g=new Game({objects:[ceiling],random:dice()});g.wait=120;g.collectPerk('vault');
 g.tick(.01,{jump:true});let top=0;
 for(let i=0;i<170;i++){g.tick(1/75);top=Math.max(top,g.player.y);}
 assert.ok(top>.35&&top<.68, `jump reached ${top.toFixed(2)}m under the ceiling`);
 assert.equal(g.player.y,0);
});
test('salvage cannot be collected through solid cover',()=>{
 const wall={x:0,z:5.4,w:4,d:.28,h:2.4};const g=new Game({objects:[wall],random:dice()});
 g.wave=10;const item=g.dropWeapon({x:0,z:4.5,y:0},'smg2',2);
 assert.ok(item);assert.equal(g.use(),false);assert.equal(g.player.kit.smg2,undefined);
 g.player.z=4.1;assert.equal(g.use(),true);
});
test('landmark inside or at the entrance beats the nearest building center',()=>{
 assert.equal(currentPlace({x:-23,z:-11.7,y:0}).label,'Municipal Hall');
 assert.equal(currentPlace({x:12,z:8.4,y:0}).label,'Switchyard Armory');
 assert.equal(currentPlace({x:0,z:6,y:0}).label,'Town Square');
});
test('endless scaling keeps major wave threat increases and a ceiling without nerfing the opening',()=>{
 const g=new Game({objects:[],random:dice()});
 const tally=[];
 for(let wave=1;wave<=150;wave++){
  g.wave=wave;g.enemies=[];let hp=0;
  for(const k of wavePlan(wave)){const e=g.spawn(k,[0,0]);assert.ok(Number.isFinite(e.max+e.energy+e.shield+e.speed));hp+=e.max+e.energy+e.shield;}
  tally.push(hp);
 }
 assert.equal(wavePlan(1).length,6);
 for(const [a,b] of [[1,5],[5,10],[10,15],[15,25],[25,50]])assert.ok(tally[b-1]>tally[a-1]);
 assert.ok(Math.max(...tally)<32000,`peak threat ${Math.max(...tally)}`);
 assert.ok(waveCredits(150)<4500);
});
test('all listed weapons have finite, sane handling and live ammo accounting across wave levels',()=>{
 const g=new Game({objects:[],random:dice()});g.wait=120;
 for(const [k,w] of Object.entries(weapons)){
  assert.ok([w.damage,w.rate,w.range,w.reload,w.recoil,w.spread].every(Number.isFinite),k);
  assert.ok(w.rate>=.05&&w.rate<1.3&&w.range>=30&&w.range<=90&&w.recoil>=0&&w.recoil<=.1,k);
  if(k!=='pistol')assert.ok(g.obtain(k));
  g.switch(k);g.player.fire=0;const a=g.player.kit[k],before=a.mag+a.stock;
  assert.ok(g.fire(),k);if(w.heat){assert.ok(a.heat>0);}else assert.equal(before,a.mag+a.stock+1,k);
  if(k!=='pistol'){g.switch('pistol');g.player.slots=g.player.slots.map(slot=>slot===k?null:slot);delete g.player.kit[k];}
 }
});
test('all safe insertion sectors and ground-floor buildings are in the same navigable district',()=>{
 const nav=navigation(),sectors=new Set();
 for(const g of insertionGates){if(!clearAt(g.x,g.z,.75,world,0,2.05))continue;sectors.add(g.sector);assert.ok(nav(g,position).length,g.sector);}
 assert.equal(sectors.size,8);
 for(const b of buildings){
  assert.ok(b.doors.length>=2,b.label);
  for(const d of b.doors){
   const xFace=d.face==='north'||d.face==='south',sign=d.face==='south'||d.face==='east'?1:-1;
   const edge=xFace?b.z+sign*b.d/2:b.x+sign*b.w/2;
   const out=xFace?{x:b.x+d.center,z:edge+sign*1.4,y:0}:{x:edge+sign*1.4,z:b.z+d.center,y:0};
   const inside=xFace?{x:b.x+d.center,z:edge-sign*1.4,y:0}:{x:edge-sign*1.4,z:b.z+d.center,y:0};
   assert.ok(sight(out.x,1.2,out.z,inside.x,1.2,inside.z),b.label+' '+d.face);
   assert.ok(nav(position,inside).length,b.label+' '+d.face);
  }
 }
});

test('every registered game sound has finite headroom and usable output at standard mixer rates',async()=>{
 const {audioEffectNames,effectName,synthesize}=await import('../src/sfx.js');
 assert.ok(audioEffectNames.length>=55);
 for(const name of audioEffectNames)for(const hz of [22050,44100,48000]){
  const audio=synthesize(name,hz,13);assert.ok(audio.length>500&&audio.length<hz,name);
  let peak=0,rms=0;
  for(const s of audio){assert.ok(Number.isFinite(s),name);peak=Math.max(peak,Math.abs(s));rms+=s*s;}
  assert.ok(peak>=.09&&peak<.94&&Math.sqrt(rms/audio.length)>.01,name);
 }
 for(const k of Object.keys(weapons))assert.equal(effectName('shot',k),k);
});
test('explosives and precision packs replenish fewer rounds than compact magazines',async()=>{
 const {ammoPickupSize}=await import('../src/progression.js');
 for(const [k,expected] of [['rpg',[1,2]],['gl',[2,3]],['rail',[2,4]]])
  assert.deepEqual([ammoPickupSize(weapons[k]),ammoPickupSize(weapons[k],true)],expected);
 assert.ok(ammoPickupSize(weapons.smg)>ammoPickupSize(weapons.rail));
});
