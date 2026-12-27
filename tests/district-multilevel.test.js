import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,seeded} from '../src/sim.js';
import {buildings,elevated,world,stations,navigation,groundUnder,supportAt,solidRay,slide} from '../src/world.js';

const fresh=()=>new Game({random:seeded(8721),firstWave:2});
const simulate=(g,seconds,input={})=>{for(let i=0;i<seconds*60&&g.phase!=='dead';i++)g.tick(1/60,input);};

test('all playable buildings have a real street-level entrance and connected lobby',()=>{
 const nav=navigation();
 for(const room of buildings){
  assert.ok(nav({x:0,y:0,z:6},{x:room.x,y:0,z:room.z}).length,room.label+' is connected to the street');
  assert.ok(room.doors.some(door=>{
   const xPlane=door.face==='east'||door.face==='west',sign=door.face==='east'||door.face==='south'?1:-1;
   const at=xPlane?room.x+room.w/2*sign:room.z+room.d/2*sign;
   const step=.035*-sign;
   const p=xPlane?{x:at+sign*1.3,y:0,z:room.z+door.center}:{x:room.x+door.center,y:0,z:at+sign*1.3};
   for(let i=0;i<75;i++)slide(p,xPlane?step:0,xPlane?0:step,.38,world);
   return (xPlane?p.x-at:p.z-at)*sign<-.65;
  }),room.label+' has an opening wide enough to enter without clipping');
 }
});

test('Relay House and Metro have distinct upper and ground routes and shot-stopping floors',()=>{
 const nav=navigation();
 for(const d of elevated){
  assert.equal(supportAt(d.x,d.z,0),0);
  assert.equal(supportAt(d.x,d.z,d.y),d.y);
  assert.equal(groundUnder(d.x,d.z,d.y),d.y);
  assert.ok(nav({x:0,z:6,y:0},{x:d.x,z:d.z,y:d.y}).some(k=>k.y>d.y-.05),d.id+' reached above street level');
  const hit=solidRay({x:d.x,y:d.y+1,z:d.z},{x:0,y:-1,z:0},16);
  assert.ok(Math.abs(hit-1)<.02,d.id+' floor blocks shots from above');
 }
});

test('drones follow both of Relay House’s ramps and threaten a stationary balcony camper',()=>{
 for(const from of [[-15,-4.2],[15,-4.2]]){
  const g=fresh();g.startWave();g.queue=['drone'];g.spawnDelay=100;
  Object.assign(g.player,{x:0,z:-4.2,y:3.35,shield:0,onGround:true});
  const e=g.spawn('drone',from);
  simulate(g,18);
  assert.equal(e.y,3.35);
  assert.ok(g.player.hp<100);
 }
});

test('player can jump the front balcony and land back on the street',()=>{
 const g=fresh();g.wait=100;
 Object.assign(g.player,{x:0,z:.9,y:3.35,onGround:true,yaw:Math.PI});
 g.tick(1/60,{forward:1,jump:true});simulate(g,.34,{forward:1});
 assert.ok(g.player.y>4.25);
 simulate(g,1.05,{forward:1});
 assert.ok(g.player.z>6);
 assert.equal(g.player.y,0);
 assert.equal(g.player.onGround,true);
});

test('all five weapon caches remain reachable after opening up the district',()=>{
 const nav=navigation();
 for(const s of stations)assert.ok(nav({x:0,z:6,y:0},{x:s.x,z:s.z,y:0}).length,s.weapon);
});
