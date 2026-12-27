import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game,weapons,seeded,wavePlan} from '../src/sim.js';
import {world,insertionGates} from '../src/world.js';
import {fronts,insertion,safeInsertDistance,bossCount,escortDestination} from '../src/director.js';
import {planContract,updateContract} from '../src/contracts.js';
import {sprintLatch} from '../src/stride.js';
const tick=(g,n,input={})=>{for(let i=0;i<Math.round(n*60);i++)g.tick(1/60,input);};

test('release separates sprint taps and a repeat event alone cannot sprint',()=>{
 const x=sprintLatch();
 assert.equal(x.down(20),false);assert.equal(x.down(40),false);x.up();
 assert.equal(x.down(180),true);assert.ok(x.active());x.up();assert.equal(x.active(),false);
 assert.equal(x.down(650),false);x.up();x.reset();assert.equal(x.down(690),false);
});
test('the sprint has a real speed benefit, consumes stamina, and emits faster footstep sounds',()=>{
 const slow=new Game({objects:[]}),fast=new Game({objects:[]});
 tick(slow,.95,{forward:1});tick(fast,.95,{forward:1,sprint:true});
 assert.ok(fast.player.z<slow.player.z-3);assert.ok(fast.player.stamina<slow.player.stamina);
 const a=slow.drain().filter(e=>e.kind==='step'),b=fast.drain().filter(e=>e.kind==='step');
 assert.ok(b.length>a.length);assert.ok(b.every(e=>e.sprint));assert.ok(a.every(e=>!e.sprint));
});
test('swarming begins on two separate fronts, never next to player, with no unsafe fallback',()=>{
 const player={x:0,z:6},rng=seeded(2321);
 for(let i=0;i<70;i++){
  const lanes=fronts(player,world,rng);assert.equal(lanes.length,2);assert.notEqual(lanes[0],lanes[1]);
  for(const lane of lanes){const g=insertion(player,world,[],rng,lane);assert.ok(g);assert.ok(Math.hypot(g.x-player.x,g.z-player.z)>=safeInsertDistance);}
 }
 const pos=insertionGates[0];assert.equal(insertion(pos,world,[],rng,pos.sector,[pos]),null);
 const g=new Game({random:seeded(7)});g.startWave();assert.equal(g.enemies.length,0);
 tick(g,4);assert.equal(new Set(g.enemies.map(e=>e.sector)).size,2);
});
test('boss waves count exactly one, two, three, four, five, then cap',()=>{
 assert.deepEqual([5,10,15,20,25,30,35].map(w=>wavePlan(w).filter(k=>k==='heavy').length),[1,2,3,4,5,5,5]);
 for(let w=1;w<=130;w++)assert.equal(wavePlan(w).filter(k=>k==='heavy').length,bossCount(w));
 assert.ok(wavePlan(20).includes('hound'));assert.ok(wavePlan(16).some(k=>k==='lancer'));
});
test('a ranged escort positions relative to its tank and later beam shots drain shield',()=>{
 const q=escortDestination({id:1,kind:'ranged'},{x:0,z:0},{x:0,z:9},()=>true);
 assert.ok(q.z<0);
 const g=new Game({objects:[],random:()=>.5,firstWave:7});
 g.startWave();g.queue=['lancer'];g.spawnDelay=100;
 const e=g.spawn('lancer',[0,-10]);e.attack=0;tick(g,2);
 assert.ok(g.drain().some(e=>e.kind==='enemyLaser'));assert.ok(g.player.shield<g.player.shieldMax);
});
test('exact head multiplier is 1.5, and scatter pellets can hit two aligned bodies',()=>{
 const h=new Game({objects:[],random:()=>.5}),b=new Game({objects:[],random:()=>.5});
 const eh=h.spawn('heavy',[0,1]),eb=b.spawn('heavy',[0,1]);
 h.player.pitch=Math.atan2(2.40-1.66,4.5);b.player.pitch=0;
 assert.ok(h.fire()&&b.fire());
 assert.equal(eh.max-eh.hp,(eb.max-eb.hp)*1.5);
 assert.equal(h.drain().find(e=>e.kind==='shot').headshots,1);
 const g=new Game({objects:[],random:()=>.5});g.obtain('scatter');g.switch('scatter');g.player.fire=0;
 const one=g.spawn('heavy',[0,3]),two=g.spawn('heavy',[0,1]);g.fire();
 assert.ok(one.hp<one.max);assert.ok(two.hp<two.max);assert.ok(one.max-one.hp>two.max-two.hp);
});
test('ammo goes only to the tagged weapon, and ordinary healing is rare with no auto-regeneration',()=>{
 const g=new Game({objects:[],random:()=>.99});g.obtain('ar');g.switch('ar');g.player.kit.ar.stock=0;g.player.kit.pistol.stock=0;
 g.loot.push({id:99,type:'ammo',ammo:'pistol',x:0,z:6,y:0,expiry:100});
 g.tick(.02);assert.ok(g.player.kit.pistol.stock>0);assert.equal(g.player.kit.ar.stock,0);
 let heals=0,drops=0;
 for(let i=0;i<24;i++){
  g.loot=[];g.hit(g.spawn('drone',[0,-10]),10000);
  for(const l of g.loot){drops++;if(l.type==='heal')heals++;}
 }
 assert.equal(heals,2);assert.ok(drops<11);
 g.player.hp=31;tick(g,3);
 assert.equal(g.player.hp,31);assert.ok(g.drain().some(e=>e.kind==='heartbeat'));
});
test('hold needs 5 continuous seconds on the right floor; retrieval has a deadline',()=>{
 const sites=[{id:'a',label:'Roof',x:0,y:3,z:14},{id:'b',label:'Yard',x:0,y:0,z:26},{id:'c',label:'Lobby',x:14,y:0,z:7}];
 const p={x:0,z:6,y:0},h=planContract(2,p,()=>0,sites);
 let t=h.targets[0];Object.assign(p,t,{y:t.y+2});updateContract(h,p,3);assert.equal(h.held,0);
 p.y=t.y;updateContract(h,p,2);p.z+=5;updateContract(h,p,1);assert.equal(h.held,0);
 p.z=t.z;assert.equal(updateContract(h,p,5),'contractSuccess');
 const rec=planContract(4,p,()=>0,sites);
 assert.equal(rec.targets.length,3);
 Object.assign(p,rec.targets[0]);assert.equal(updateContract(rec,p,.05),'contractCollect');
 assert.equal(updateContract(rec,p,90),'contractFail');assert.equal(rec.phase,'failed');
});
test('10 uninterrupted kills earns one power charge and two contracts add a module tier',()=>{
 const g=new Game({objects:[],random:()=>.5,firstWave:2});g.startWave();g.queue=['drone'];g.spawnDelay=100;
 for(let i=0;i<10;i++)g.hit(g.spawn('drone',[0,-10]),10000);
 assert.equal(g.streak,10);assert.equal(g.player.powers.cloak.bought,2);
 assert.ok(g.drain().some(x=>x.kind==='streakReward'));
 g.damage(10,{});assert.equal(g.streak,0);
 for(let i=0;i<2;i++){
  g.contract={kind:'hold',phase:'active',targets:[{id:'a',x:g.player.x,z:g.player.z,y:g.player.y}],time:10,held:4.997,need:5,bonus:333};g.tick(.02);
 }
 assert.equal(g.powerTier,1);assert.ok(g.credits>=666);
});
