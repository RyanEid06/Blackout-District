import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,weapons} from '../src/sim.js';
import {weaponShop} from '../src/world.js';
import {rarity} from '../src/loadout.js';
const shop=()=>{const g=new Game();Object.assign(g.player,{...weaponShop,y:0});g.credits=10000;g.wave=0;return g;};
test('shop requires proximity, credits, and unique ownership',()=>{
 const g=new Game();g.credits=5000;assert.equal(g.buyWeapon('smg'),false);
 Object.assign(g.player,weaponShop);g.credits=0;assert.equal(g.buyWeapon('smg'),false);
 g.credits=5000;assert.equal(g.buyWeapon('smg'),true);const balance=g.credits;assert.equal(g.buyWeapon('smg'),false);assert.equal(g.credits,balance);
});
test('shop has five distinct weapon profiles in each core group and a heavy AR',()=>{
 for(const group of ['AR','SMG','Shotgun','Pistol'])assert.equal(Object.values(weapons).filter(w=>w.group===group).length,5);
 assert.equal(weapons.scar.damage,70);assert.equal(rarity(0).name,'Common');assert.equal(rarity(10).name,'Legendary');
});
test('one active plus five backpack weapons maximum; five quick slots',()=>{
 const g=shop();for(const k of ['smg','smg2','scatter','pistol2','ar'])assert.equal(g.obtain(k),true);
 assert.equal(g.obtain('rail'),false);assert.equal(g.player.slots.length,5);assert.equal(Object.keys(g.player.kit).length,6);
 assert.equal(g.sellWeapon('smg2'),true);assert.equal(g.obtain('rail'),true);
});
test('intermission lasts thirty seconds and a hold skips only the current break',()=>{
 const g=shop();g.startWave();g.queue=[];g.tick(.02);assert.equal(g.wait,30);assert.equal(g.phase,'break');
 g.tick(.5,{skip:true});assert.equal(g.phase,'break');
 g.tick(.5,{skip:true});assert.equal(g.phase,'fight');assert.equal(g.wave,2);
});
test('auto-reloader refills holstered stocked weapons; passive speed only while equipped',()=>{
 const g=shop();g.obtain('scatter4');g.player.kit.scatter4.damage=10;
 assert.equal(g.weaponPerk(),undefined);g.switch('scatter4');assert.equal(g.weaponPerk(),'speed');
 g.player.kit.scatter4.mag=0;g.switch('pistol');assert.equal(g.buyAutoReload(),true);g.tick(5);
 assert.equal(g.player.kit.scatter4.mag,weapons.scatter4.mag);assert.equal(g.weaponPerk(),undefined);
});

test('all 27 weapons have distinct Blender GLBs and original audible profiles',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createHash}=await import('node:crypto');
 const {effectName,synthesize}=await import('../src/sfx.js');
 const glb=new Set(),audio=new Set();
 for(const k of Object.keys(weapons)){
  const file=await readFile(new URL('../src/models/armory/'+k+'.glb',import.meta.url));
  assert.equal(file.subarray(0,4).toString(),'glTF',k);
  glb.add(createHash('sha256').update(file).digest('hex'));
  const clip=synthesize(effectName('shot',{weapon:k}),22050,43);
  assert.ok(clip&&clip.some(i=>Math.abs(i)>.1),k);
  audio.add(createHash('sha256').update(Buffer.from(clip.buffer)).digest('hex'));
 }
 assert.equal(glb.size,27);assert.equal(audio.size,27);
});
test('reachable Armory offers locked firearms only once their wave arrives',async()=>{
 const {navigation,position,clearAt}=await import('../src/world.js');
 const end={x:weaponShop.x,z:weaponShop.z+2,y:0};
 assert.equal(clearAt(end.x,end.z),true);
 const path=navigation()(position,end);assert.ok(path.length);
 const g=shop();assert.equal(g.buyWeapon('scar'),false);g.wave=3;assert.equal(g.buyWeapon('scar'),true);
});
test('a bought grenade detonates once and hits an exposed target, not one behind cover',()=>{
 const g=new Game({objects:[{x:0,z:2,w:4,d:.3,h:3}]});
 g.startWave();g.queue=['heavy'];g.spawnDelay=60;
 Object.assign(g.player,{x:12,z:9,y:0});g.credits=300;assert.equal(g.buyGrenade(),true);
 Object.assign(g.player,{x:0,z:0,y:0,yaw:0,pitch:0});assert.equal(g.throwPlayerGrenade(),true);assert.equal(g.throwPlayerGrenade(),false);
 const bomb=g.grenades[0];Object.assign(bomb,{x:0,z:0,y:.55,vx:0,vy:0,vz:0,life:.015});
 const exposed=g.spawn('drone',[0,-2]),hidden=g.spawn('drone',[0,3.2]);g.tick(.02);
 assert.equal(g.grenades.length,0);assert.ok(exposed.hp<exposed.max);assert.equal(hidden.hp,hidden.max);
 assert.equal(g.drain().filter(e=>e.kind==='blast').length,1);
});
test('RPG impact is simulated and disallowed while reloading or out of ammo',()=>{
 const g=new Game({objects:[]});g.startWave();g.queue=['heavy'];g.spawnDelay=60;
 Object.assign(g.player,{x:0,z:0,y:0,yaw:0,pitch:0});
 assert.ok(g.obtain('rpg'));g.switch('rpg');g.player.fire=0;
 const e=g.spawn('heavy',[0,-7]);e.attack=100;
 assert.equal(g.fire(),true);assert.ok(g.grenades[0].rocket);
 for(let i=0;i<60;i++)g.tick(1/60);
 assert.equal(g.grenades.length,0);assert.ok(e.hp<e.max);
 assert.equal(g.fire(),false);assert.ok(g.player.reload>0);
});
test('Legendary held mods affect movement, recovery and optics, then turn off on swap',()=>{
 const g=new Game({objects:[]});
 const baseline=new Game({objects:[]});
 for(const k of ['scatter4','smg5','ar4']){g.obtain(k);g.player.kit[k].damage=10;}
 baseline.tick(.15,{forward:1});g.switch('scatter4');g.tick(.15,{forward:1});
 assert.ok(Math.abs(g.player.z-6)>Math.abs(baseline.player.z-6)*1.16);
 g.switch('smg5');g.player.hp=50;g.player.lastHit=g.clock;
 g.tick(4.9);assert.equal(g.player.hp,50);g.tick(.2);assert.ok(g.player.hp>50);
 g.switch('ar4');assert.equal(g.weaponPerk(),'scope');const healed=g.player.hp;g.tick(1);assert.equal(g.player.hp,healed);
 g.switch('pistol');assert.equal(g.weaponPerk(),undefined);
});
test('heat recovery time drops with kit upgrades; only the Solaris uses heat',()=>{
 const coolTime=rank=>{
  const g=new Game();g.obtain('laser');g.switch('laser');Object.assign(g.player.kit.laser,{heat:.99,handling:rank});
  g.player.fire=0;assert.ok(g.fire());return g.player.kit.laser.vent;
 };
 assert.equal(Object.entries(weapons).filter(([,w])=>w.heat).map(([k])=>k).join(','),'laser');
 assert.ok(coolTime(10)<coolTime(0)*.55);
});
