import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,seeded} from '../src/sim.js';
import * as map from '../src/world.js';
const start={x:0,y:0,z:6};
test('nine authored contract sites can be reached at their stated floor height',()=>{
 assert.ok(map.contractSites?.length>=9,'missing contract sites');
 const nav=map.navigation();
 for(const p of map.contractSites){
  assert.ok(map.clearAt(p.x,p.z,.42,map.world,p.y),p.label+' occupies open space');
  assert.ok(Math.abs(map.supportAt(p.x,p.z,p.y)-p.y)<.01,p.label+' is supported');
  const path=nav(start,p);
  assert.ok(path.length,p.label+' has a route');
  assert.ok(Math.abs(path.at(-1).y-p.y)<.51,p.label+' routes to the correct level');
 }
});
test('every insertion sector has two open, connected insertion positions',()=>{
 const gates=map.insertionGates;
 assert.ok(gates?.length>=16,'missing gates');
 const sectors=new Set(gates.map(x=>x.sector)),nav=map.navigation();
 assert.equal(sectors.size,8);
 for(const sector of sectors)assert.ok(gates.filter(x=>x.sector===sector).length>=2,sector);
 for(const g of gates){
  assert.ok(map.clearAt(g.x,g.z,.68),JSON.stringify(g)+' clear');
  assert.equal(map.groundUnder(g.x,g.z,0),0);
  assert.ok(nav(g,start).length,JSON.stringify(g)+' connected');
  assert.ok([[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]].some(([x,z])=>map.clearAt(g.x+x,g.z+z,.68)&&map.sight(g.x,1.1,g.z,g.x+x,1.1,g.z+z)),JSON.stringify(g)+' has a clear exit');
 }
});
test('both open parkour decks have two connected ramp routes and an open jump-off edge',()=>{
 assert.ok(map.parkourDecks?.length>=2,'missing parkour decks');
 const nav=map.navigation();
 for(const deck of map.parkourDecks){
  const goal={x:deck.x,y:deck.y,z:deck.z};
  assert.equal(map.groundUnder(goal.x,goal.z,goal.y),goal.y);
  assert.equal(map.supportAt(goal.x,goal.z,0),0);
  for(const r of deck.ramps){
   const from={x:r.y1===0?r.x1-.2:r.x2+.2,y:0,z:r.z};
   assert.ok(nav(from,goal).some(p=>Math.abs(p.y-deck.y)<.05),deck.label+' connects from '+from.x);
  }
  const p={...goal};for(let i=0;i<70;i++)map.slide(p,0,.06,.38,map.world,true);
  assert.ok(p.z>deck.z+deck.d/2+.4,deck.label+' edge clear');
  assert.equal(map.groundUnder(p.x,p.z,p.y),0,deck.label+' safe street beyond edge');
 }
});

test('both new perches let drones climb from either side and reach a stationary player',()=>{
 const points={freight:[[-13.5,8.5],[6.2,8.5]],cooling:[[11.7,-10.7],[32.3,-10.7]]};
 for(const d of map.parkourDecks)for(const at of points[d.id]){
  assert.ok(map.clearAt(...at,.52));
  const g=new Game({random:seeded(8721),firstWave:2});g.startWave();g.queue=['drone'];g.spawnDelay=100;
  Object.assign(g.player,{x:d.x,z:d.z,y:d.y,shield:0,onGround:true});
  const e=g.spawn('drone',at);
  for(let i=0;i<14*60&&g.phase!=='dead';i++)g.tick(1/60,{});
  assert.equal(e.y,d.y,d.id+' from '+at);
  assert.ok(g.player.hp<100,d.id+' from '+at);
 }
});

test('walking jumps can chain from a low vault block across to a taller one',()=>{
 const g=new Game({random:seeded(8721),firstWave:2});g.wait=100;
 const [low,high]=map.vaultBlocks.filter(o=>o.color==='#cab4ff');
 Object.assign(g.player,{x:low.x-2.10,z:low.z,y:0,yaw:-Math.PI/2,onGround:true});
 const leapTo=dest=>{
  const speed=4.99;g.tick(1/60,{forward:1,jump:true});
  for(let i=0;i<65&&!g.player.onGround;i++)g.tick(1/60,{forward:g.player.x<dest.x-speed/60?1:0});
  assert.equal(g.player.y,dest.h);
 };
 leapTo(low);leapTo(high);
});
