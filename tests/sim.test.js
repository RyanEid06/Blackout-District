import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game,weapons,seeded,wavePlan} from '../src/sim.js';
import {world,slide,blocked,navigation,clearAt,stations} from '../src/world.js';
const tick=(g,seconds,input={})=>{for(let i=0;i<Math.ceil(seconds*60);i++)g.tick(1/60,input);};
const fixture=(opts={})=>new Game({random:seeded(),...opts});
test('real world cover blocks movement, and an offset route goes around the same object',()=>{
 const o={x:0,z:0,w:6,d:4,h:2},p={x:0,z:4},q={x:0,z:-6};const path=navigation([o])(p,q);
 for(let i=0;i<80;i++)slide(p,0,-.045,.38,[o]);
 assert.ok(p.z>=2.38);assert.ok(blocked(p.x,p.z,q.x,q.z,1.3,[o]));
 assert.ok(path.some(a=>Math.abs(a.x)>3));
 assert.ok(path.every(a=>clearAt(a.x,a.z,.68,[o])));
});
test('solid cover stops hits and a robot energy bolt',()=>{
 const o={x:0,z:1,w:5,d:1,h:2.1},g=fixture({objects:[o]}); const e=g.spawn('drone',[0,-3]);
 g.fire();assert.equal(e.hp,e.max);assert.ok(g.drain().some(x=>x.kind==='shot'&&x.hits===0));
 g.startWave();g.queue=['drone'];g.spawnDelay=60;g.bolts=[{id:99,x:0,y:1.05,z:-2,vx:0,vz:13,life:2}];
 tick(g,.75);assert.equal(g.bolts.length,0);assert.equal(g.player.hp,100);
});
test('aim, reliable hit feedback, kills and automatic ammo collection',()=>{
 const g=fixture({objects:[]});const e=g.spawn('drone',[0,2]);g.fire();assert.ok(e.hp<e.max);
 g.player.fire=0;g.player.pitch=0;g.fire();assert.equal(g.kills,1);assert.equal(g.score,100);
 assert.equal(g.loot.length,1);
 g.player.z=2.8;const before=g.player.kit.pistol.stock;g.tick(1/60);
 assert.ok(g.player.kit.pistol.stock>before);assert.equal(g.loot.length,0);
 assert.equal(g.drain().filter(e=>e.kind==='shot').length,2);
});
test('reload is timed and conserves total ammo, empty reserve cannot reload',()=>{
 const g=fixture();g.player.kit.pistol={mag:1,stock:4};
 assert.equal(g.reload(),true);tick(g,.3);assert.equal(g.fire(),false);
 tick(g,1);assert.deepEqual(g.player.kit.pistol,{mag:5,stock:0});assert.equal(g.reload(),false);
});
test('separate pickup kits, compatible reserve, and station cooldown',()=>{
 const g=fixture();for(const s of stations){
  Object.assign(g.player,{x:s.x,z:s.z});assert.ok(g.use());assert.equal(g.player.gun,s.weapon);
  assert.equal(g.player.kit[s.weapon].mag,weapons[s.weapon].mag);assert.equal(g.use(),false);
  assert.ok(g.stations.find(v=>v.weapon===s.weapon).ready>g.clock);
 }
 g.switch('pistol');assert.equal(g.player.gun,'pistol');assert.equal(Object.keys(g.player.kit).length,4);
});
test('waves escalate; every fifth wave contains a heavily armored type',()=>{
 for(let i=1;i<=24;i++){
  assert.equal(wavePlan(i).includes('heavy'),i%5===0);if(i>1)assert.ok(wavePlan(i).length>=wavePlan(i-1).length);
 }
 assert.ok(wavePlan(3).includes('stalker'));
 const g=fixture({firstWave:5});g.wait=0;g.tick(.02);assert.equal(g.wave,5);assert.equal(g.enemies[0].kind,'heavy');assert.ok(g.enemies[0].hp>260);
});
test('break and progression require all reinforcements and hostiles cleared',()=>{
 const g=fixture();g.startWave();g.queue=[];const e=g.spawn('drone',[0,-5]);g.tick(.01);assert.equal(g.phase,'fight');
 g.hit(e,999);g.player.hp=67;g.tick(.01);assert.equal(g.phase,'break');assert.ok(g.player.hp>=82);
 g.wait=0;g.tick(.01);assert.equal(g.wave,2);assert.equal(g.phase,'fight');
});
test('heavy winds up and fires, hunter pursues, health delay and game over behave',()=>{
 const g=fixture({objects:[],firstWave:5});g.startWave();g.queue=['heavy'];g.spawnDelay=100;const robot=g.spawn('heavy',[0,-4]);robot.attack=0;
 g.tick(.02);assert.ok(robot.wind>0);tick(g,.7);assert.ok(g.bolts.length);tick(g,1.5);assert.ok(g.player.hp<100);assert.ok(g.player.hp>0);
 g.damage(150,robot);assert.equal(g.phase,'dead');const t=g.clock;tick(g,.2,{forward:1});assert.equal(g.clock,t);
 const h=fixture({objects:[]});h.damage(20);tick(h,1);assert.equal(h.player.hp,80);
 h.clock=9;h.tick(.12);assert.ok(h.player.hp>80);
});
test('player sprint is faster and consumes a real resource',()=>{
 const a=fixture(),b=fixture();tick(a,.5,{forward:1});tick(b,.5,{forward:1,sprint:true});
 assert.ok(b.player.z<a.player.z-1);assert.ok(b.player.stamina<a.player.stamina);
});
test('all pickup stations and the player start are reachable within actual map',()=>{
 const find=navigation();const p={x:0,z:6};
 assert.ok(clearAt(p.x,p.z,.38,world));for(const s of stations){assert.ok(clearAt(s.x,s.z,.38,world));assert.ok(find(p,s).length>1);}
});
test('pathfinding takes an enemy around an obstacle instead of getting stuck',()=>{
 const g=fixture({firstWave:3,objects:[{x:0,z:0,w:5,d:4,h:3}]});g.startWave();g.queue=['stalker'];g.spawnDelay=80;
 const e=g.spawn('drone',[0,-5]);tick(g,7);assert.ok(e.z>2.75,'pursuer should reach the near side of the wall');assert.ok(g.player.hp<100);
});
test('aiming steadies recoil and trades movement speed for control',()=>{
 const a=fixture({objects:[]}),b=fixture({objects:[]});
 a.tick(.02,{pressed:true,forward:1});b.tick(.02,{pressed:true,forward:1,aim:true});
 assert.ok(a.player.z<b.player.z);
 assert.ok(b.player.pitch<a.player.pitch);
});
test('a parked car stops robot-height fire without blocking the standing sight line',()=>{
 const car=world.find(o=>o.kind==='car');
 assert.equal(blocked(car.x,car.z+4,car.x,car.z-4,1.05,[car]),true);
 assert.equal(blocked(car.x,car.z+4,car.x,car.z-4,1.66,[car]),false);
});
