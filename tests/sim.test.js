import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game,weapons,keys,seeded,wavePlan,upgradeCost,powerStatus} from '../src/sim.js';
import {world,slide,blocked,navigation,clearAt,stations,groundAt,catwalk,terminal} from '../src/world.js';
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
 const g=fixture();Object.assign(g.player.kit.pistol,{mag:1,stock:4});
 assert.equal(g.reload(),true);tick(g,.3);assert.equal(g.fire(),false);
 tick(g,1.33);assert.equal(g.player.kit.pistol.mag,5);assert.equal(g.player.kit.pistol.stock,0);assert.equal(g.reload(),false);
});
test('pistol-only deployment, scavenged inventory, field slots and permanent cache depletion',()=>{
 const g=fixture();
 assert.deepEqual(g.player.slots,['pistol',null,null,null,null]);
 assert.deepEqual(Object.keys(g.player.kit),['pistol']);
 Object.assign(g.player,stations[0]);assert.equal(g.use(),false,'free caches do not bypass early progression');
 g.wave=10;
 for(const [i,s] of stations.entries()){
  Object.assign(g.player,{x:s.x,z:s.z});assert.ok(g.use());
  if(i<4)assert.equal(g.player.gun,s.weapon);
  assert.equal(g.player.kit[s.weapon].mag,weapons[s.weapon].mag??0);assert.equal(g.use(),false);
  assert.equal(g.stations.find(v=>v.weapon===s.weapon).taken,true);
 }
 g.clock+=240;assert.equal(g.use(),false);
 assert.equal(Object.keys(g.player.kit).length,6);
 const backpack=Object.keys(g.player.kit).find(a=>!g.player.slots.includes(a));
 assert.ok(backpack);assert.ok(g.assign(1,backpack));g.switch(backpack);assert.equal(g.player.gun,backpack);
 const prior=g.player.slots[0];g.assign(0,backpack);assert.equal(g.player.slots[0],backpack);assert.equal(g.player.slots[1],prior);
});
test('waves escalate; every fifth wave contains a heavily armored type',()=>{
 for(let i=1;i<=24;i++){
  assert.equal(wavePlan(i).includes('heavy'),i%5===0);if(i>1)assert.ok(wavePlan(i).length>=wavePlan(i-1).length);
 }
 assert.ok(wavePlan(3).includes('stalker'));
 const g=fixture({firstWave:5});g.wait=0;g.tick(.02);assert.equal(g.wave,5);assert.equal(g.enemies.length,0);tick(g,.84);assert.equal(g.enemies[0].kind,'heavy');assert.ok(g.enemies[0].hp>600);
});
test('break and progression require all reinforcements and hostiles cleared',()=>{
 const g=fixture();g.startWave();g.queue=[];const e=g.spawn('drone',[0,-5]);g.tick(.01);assert.equal(g.phase,'fight');
 g.hit(e,999);g.player.hp=67;g.tick(.01);assert.equal(g.phase,'break');assert.equal(g.player.hp,67);
 g.wait=0;g.tick(.01);assert.equal(g.wave,2);assert.equal(g.phase,'fight');
});
test('heavy winds up and fires, hunter pursues, shield damage, no passive regeneration, and game over behave',()=>{
 const g=fixture({objects:[],firstWave:5});g.startWave();g.queue=['heavy'];g.spawnDelay=100;const robot=g.spawn('heavy',[0,-4]);robot.attack=0;
 g.tick(.02);assert.ok(robot.wind>0);tick(g,.82);assert.ok(g.bolts.length);tick(g,1.5);assert.ok(g.player.shield<g.player.shieldMax);assert.ok(g.player.hp>0);
 g.damage(150,robot);assert.equal(g.phase,'dead');const t=g.clock;tick(g,.2,{forward:1});assert.equal(g.clock,t);
 const h=fixture({objects:[]});h.damage(20);tick(h,1);assert.equal(h.player.hp,80);
 h.clock=9;h.tick(.12);assert.equal(h.player.hp,80);
});
test('player sprint is faster and consumes a real resource',()=>{
 const a=fixture(),b=fixture();tick(a,.5,{forward:1});tick(b,.5,{forward:1,sprint:true});
 assert.ok(b.player.z<a.player.z-1);assert.ok(b.player.stamina<a.player.stamina);
});
test('all pickup stations and the player start are reachable within actual map',()=>{
 const find=navigation();const p={x:0,z:6};
 assert.ok(clearAt(p.x,p.z,.38,world));
 for(const s of stations){
  const approach=[[1.74,0],[-1.74,0],[0,1.74],[0,-1.74]].map(([dx,dz])=>({x:s.x+dx,z:s.z+dz}));
  assert.ok(approach.some(q=>clearAt(q.x,q.z,.38,world)&&find(p,q).length>1),s.weapon);
 }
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

test('jump has a measurable arc, crouch lowers eye height, and sprint-crouch starts a faster finite slide',()=>{
 const g=fixture({objects:[]});
 tick(g,.4,{crouch:true});
 assert.ok(g.player.eye<1.12);assert.equal(g.player.stance,'crouch');
 g.tick(.016,{jump:true});tick(g,.3);assert.ok(g.player.y>.9);
 tick(g,.85);assert.equal(g.player.y,0);assert.equal(g.player.onGround,true);
 const old=g.player.z,stamina=g.player.stamina;
 g.tick(.016,{forward:1,sprint:true,crouch:true,slide:true});assert.equal(g.player.stance,'slide');assert.ok(g.player.stamina<stamina);
 tick(g,.28);assert.ok(g.player.z<old-2.6);
 tick(g,.55);assert.equal(g.player.slide,0);assert.equal(g.player.stance,'stand');
});

test('both catwalk ramps are real, and a pursuing ground enemy climbs to a stationary sniper',()=>{
 const a=catwalk;
 const p=fixture();Object.assign(p.player,{x:a.x0-.7,z:a.z,y:0,yaw:-Math.PI/2});tick(p,1.9,{forward:1});
 assert.equal(p.player.y,a.h);assert.ok(p.player.x>-3);
 const q=fixture();Object.assign(q.player,{x:a.x3+.7,z:a.z,y:0,yaw:Math.PI/2});tick(q,1.9,{forward:1});
 assert.equal(q.player.y,a.h);assert.ok(q.player.x<5);
 const g=fixture({firstWave:4});Object.assign(g.player,{x:0,z:a.z,y:a.h});
 g.startWave();g.queue=['drone'];g.spawnDelay=100;
 const e=g.spawn('drone',[0,-8]);
 tick(g,18);assert.equal(e.y,a.h);assert.ok(g.player.hp<100);
});

test('at least three traversable Gridworks entries lead to the upgrade terminal',()=>{
 assert.equal(clearAt(27.5,4),true);
 assert.equal(clearAt(34,-2.5),true);
 assert.equal(clearAt(34,10.5),true);
 const entrances=[{x:25,z:4},{x:34,z:-4},{x:34,z:12}];
 const route=navigation();
 for(const p of entrances)assert.ok(route(p,{x:34,z:5.5}).length>1);
});

const continuousLaser=g=>{g.obtain('laser');g.switch('laser');g.player.fire=0;};
test('laser overheats on a held trigger, cools and gains capacity through handling upgrades',()=>{
 const g=fixture();continuousLaser(g);let shots=0;
 const pulses=(a)=>{for(let i=0;i<40;i++){a.player.fire=0;if(!a.fire())break;shots++;}};
 pulses(g);const base=shots;
 assert.ok(g.player.kit.laser.vent>0);
 g.tick(.1);assert.ok(g.player.kit.laser.heat>.8);
 tick(g,1.6);assert.equal(g.player.kit.laser.vent,0);
 const h=fixture();continuousLaser(h);h.credits=4000;Object.assign(h.player,{x:terminal.x,z:terminal.z+1.55});
 assert.ok(h.upgrade('handling'));assert.ok(h.upgrade('handling'));
 shots=0;pulses(h);assert.ok(shots>=base+3);
});

test('waves earn spendable credits; terminal guards purchases, caps levels and armor reduces damage',()=>{
 const g=fixture();g.credits=0;assert.equal(g.upgrade('damage'),false);
 g.startWave();g.queue=[];g.tick(.02);const payout=g.credits;assert.ok(payout>=510);
 assert.equal(g.upgrade('damage'),false);Object.assign(g.player,{x:terminal.x,z:terminal.z+1.55});
 const cost=upgradeCost(g.player,'armor');assert.ok(g.upgrade('armor'));
 assert.equal(g.credits,payout-cost);g.damage(40);assert.ok(g.player.hp>60);
 assert.equal(g.upgrade('damage'),false);
 g.credits=100000;
 for(let i=0;i<10;i++)assert.ok(g.upgrade('damage'));
 assert.equal(g.upgrade('damage'),false);assert.equal(g.player.kit.pistol.damage,10);
 g.obtain('smg');g.switch('smg');const old=g.reloadTime();assert.ok(g.upgrade('handling'));assert.ok(g.reloadTime()<old);assert.equal(g.player.kit.pistol.handling,0);
});

test('armored enemy shield blocks frontal body hits, can break, and does not protect from behind',()=>{
 const g=fixture({objects:[]});const e=g.spawn('shield',[0,2]);e.yaw=0;
 const front={x:0,y:1.2,z:6},back={x:0,y:1.2,z:0},point={x:0,y:1.05,z:2};
 g.hit(e,17,front,point);assert.equal(e.hp,e.max);assert.ok(e.shield>0);
 g.hit(e,19,back,point);assert.equal(e.hp,e.max-19);
 g.hit(e,999,front,point);assert.equal(e.shield,0);assert.ok(g.enemies.includes(e));
 g.hit(e,90,front,point);assert.equal(g.kills,1);
});

test('hounds appear every fourth wave, lunge at the player, and wave 20 includes both specials',()=>{
 for(let i=1;i<=24;i++)assert.equal(wavePlan(i).includes('hound'),i%4===0);
 assert.ok(wavePlan(20).includes('heavy'));
 const g=fixture({objects:[],firstWave:4});g.startWave();g.queue=['hound'];g.spawnDelay=100;
 const e=g.spawn('hound',[0,2.4]);e.attack=0;
 tick(g,.74);assert.ok(g.player.hp<100);assert.ok(g.drain().some(e=>e.kind==='lunge'));
});

test('grenadiers throw an observable warning before a large blast; a wall protects the player',()=>{
 const g=fixture({objects:[],firstWave:3});g.startWave();g.queue=['grenadier'];g.spawnDelay=100;
 const e=g.spawn('grenadier',[0,-6]);e.attack=0;
 tick(g,.9);assert.equal(g.grenades.length,1);assert.equal(g.player.hp,100);
 tick(g,2.5);assert.ok(g.player.hp<100);assert.ok(g.drain().some(e=>e.kind==='blast'));
 const shielded=fixture({objects:[{x:0,z:4.8,w:5,d:1,h:2.6}],firstWave:3});
 shielded.startWave();shielded.spawnDelay=100;
 shielded.grenades.push({id:9,x:0,z:3.8,y:.18,vx:0,vz:0,vy:0,life:.05,r:4.3,tx:0,tz:3.8});
 tick(shielded,.2);assert.equal(shielded.player.hp,100);
});

test('an enemy can actually cross each of the three workshop entrances and damage a camper',()=>{
 for(const start of [[24,4],[34,-4],[34,12]]){
  const g=fixture();g.startWave();g.queue=['drone'];g.spawnDelay=100;
  Object.assign(g.player,{x:34,z:6});
  const e=g.spawn('drone',start);
  tick(g,15);
  assert.ok(Math.hypot(e.x-34,e.z-6)<1.5,'enemy from '+start+' must enter the hall');
  assert.ok(g.player.hp<100,'enemy from '+start+' must threaten the player');
 }
});
