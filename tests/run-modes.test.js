import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,seeded} from '../src/sim.js';
import {caravan,world,navigation,slide,solidRay} from '../src/world.js';
import {intermissionSave,restoreIntermission} from '../src/progress-state.js';
import {runConfig,operationPlans,seedNumber,powerRelay,extractionPoint,extractionGate} from '../src/run-modes.js';

test('offline seed reproduces wave queues and sectors without changing default Survival',()=>{
 const a=new Game({run:'challenge',seed:'switchyard-042'});
 const b=new Game({run:'challenge',seed:'switchyard-042'});
 a.startWave();b.startWave();
 assert.equal(a.runSeed,b.runSeed);assert.deepEqual(a.queue,b.queue);assert.deepEqual(a.fronts,b.fronts);
 assert.notEqual(seedNumber('switchyard-042'),seedNumber('switchyard-043'));
 assert.equal(runConfig('bad').id,'survival');
 const normal=new Game();normal.startWave();assert.equal(normal.queue.length,6);
});
test('practice is noncompetitive, free and has no active enemy waves',()=>{
 const g=new Game({run:'practice'});
 assert.equal(g.phase,'practice');
 assert.ok(g.stations.every(x=>x.taken));
 assert.ok(g.buyWeapon('rail'));
 assert.equal(g.player.kit.rail.stock>0,true);
 const dummy=g.enemies[0], health=g.player.hp;
 for(let i=0;i<8;i++)g.tick(.5);
 assert.equal(g.wave,0);assert.equal(g.player.hp,health);assert.equal(g.enemies[0].id,dummy.id);
});
test('Extraction verifies the relay, opens the shortcut, then enables a timed exit after the last wave',()=>{
 const g=new Game({run:'extraction'});
 assert.ok(g.objects.includes(extractionGate));
 const p=g.player;Object.assign(p,powerRelay,{y:0});assert.equal(g.useRunPoint(),true);
 assert.equal(g.powerRestored,true);assert.ok(!g.objects.includes(extractionGate));
 g.wave=g.run.waves;g.phase='fight';g.queue=[];g.enemies=[];
 g.tick(.02);
 assert.equal(g.phase,'evac');
 Object.assign(p,extractionPoint,{y:0});assert.equal(g.useRunPoint(),true);
 assert.equal(g.phase,'complete');
 assert.ok(g.drain().some(e=>e.kind==='operationComplete'));
});
test('operations require their named landmarks and friendly difficulty reduces pressure without changing weapon stats',()=>{
 assert.deepEqual(Object.keys(operationPlans),['metro','signal','gridworks']);
 const metro=new Game({run:'metro'});
 const p=metro.player;
 assert.equal(metro.useRunPoint(),false);
 for(const stop of operationPlans.metro.stops){Object.assign(p,stop,{y:0});assert.equal(metro.useRunPoint(),true);}
 assert.equal(metro.runStep,2);
 const soft=new Game({run:'extraction',difficulty:'scout'}),hard=new Game({run:'extraction',difficulty:'blackout'});
 soft.startWave();hard.startWave();
 assert.ok(soft.queue.length<hard.queue.length&&soft.evacSeconds>hard.evacSeconds);
});
 
test('real district mission locations have an accessible standing footprint',async()=>{
 const {clearAt,navigation,world,position}=await import('../src/world.js');
 const route=navigation(world);
 for(const p of [powerRelay,extractionPoint,...Object.values(operationPlans).flatMap(r=>r.stops)]){
  assert.ok(clearAt(p.x,p.z,.38,world,p.y,1.68),p.label);
  const path=route({...position,y:0},p);
  assert.ok(path.length&&Math.hypot(path.at(-1).x-p.x,path.at(-1).z-p.z)<2,p.label);
 }
});

for(const run of ['extraction','gridworks']){
 for(const state of ['gated','powered','powered checkpoint']){
  test(run+' '+state+' preserves both ladders and pursuing AI',()=>{
   const g0=new Game({run,random:seeded(13),firstWave:2}),{bottom,top}=caravan.ladder;
   if(state!=='gated'){
    for(const point of run==='gridworks'?operationPlans.gridworks.stops:[powerRelay]){
     Object.assign(g0.player,point,{y:0});assert.equal(g0.useRunPoint(),true);
    }
    assert.equal(g0.powerRestored,true);
   }
   const g=state==='powered checkpoint'?restoreIntermission(Game,intermissionSave(g0)):g0;
   assert.ok(g);assert.equal(g.objects.includes(extractionGate),state==='gated');
   if(state!=='gated'){assert.equal(g.objects,world);assert.equal(g.route,navigation(world));}
   g.wait=100;Object.assign(g.player,bottom,{onGround:true});
   g.tick(1/60,{use:true});for(let i=0;i<120;i++)g.tick(1/60,{});
   assert.equal(g.player.y,top.y,'player reaches roof');
   g.tick(1/60,{use:true});for(let i=0;i<120;i++)g.tick(1/60,{});
   assert.equal(g.player.y,bottom.y,'player returns to street');
   Object.assign(g.player,top,{x:top.x+4});g.startWave();g.queue=['drone'];g.spawnDelay=100;
   const drone=g.spawn('drone',[bottom.x,bottom.z+4]);
   for(let i=0;i<1200&&g.phase!=='dead'&&drone.y!==top.y;i++)g.tick(1/60,{});
   assert.equal(drone.y,top.y,'pursuing drone reaches rooftop');
  });
 }
}
test('restoring an operation gate reuses the exact custom collision array and its route',()=>{
 const custom=[{x:1,z:1,w:1,d:1,h:2}],g=new Game({run:'extraction',objects:custom});
 assert.ok(g.objects.includes(extractionGate));assert.notEqual(g.objects,custom);
 g.restorePower();assert.equal(g.objects,custom);assert.equal(g.route,navigation(custom));
 assert.equal(g.restorePower(),false);
});

test('operation gates prewarm the base path and keep collision, shots, and AI routing in agreement',()=>{
 const g=new Game({run:'extraction'}),from={x:7,z:1,y:0},to={x:7,z:3,y:0};
 assert.equal(g.baseRoute,navigation(world),'the open route is ready before the relay');
 assert.notEqual(g.route,g.baseRoute);
 assert.ok(g.route(from,to).some(p=>p.x!==from.x),'AI routes around closed gate');
 const crossing=()=>{const p={...from};for(let i=0;i<40;i++)slide(p,0,.05,.38,g.objects);return p.z;};
 const shot=()=>solidRay({x:7,z:1,y:1},{x:0,z:1,y:0},2,g.objects);
 assert.ok(crossing()<1.5);assert.ok(shot()<1);
 const e=g.spawn('drone',[7,1,0]);e.path=[{x:5,z:1,y:0}];e.repath=1;
 g.restorePower();assert.equal(g.route,g.baseRoute);
 assert.deepEqual(g.route(from,to),[to]);assert.deepEqual(e.path,[]);assert.equal(e.repath,0);
 assert.ok(crossing()>2.95);assert.equal(shot(),2);
});
