import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,seeded} from '../src/sim.js';
import * as w from '../src/world.js';

test('large buildings contain decorated zones divided by two independent navigable doors per partition',()=>{
 assert.ok(w.roomPartitions?.length>=6);
 for(const p of w.roomPartitions){
  assert.equal(p.doors.length,2);
  for(const z of p.doors){
   const a={x:p.x-1.3,y:p.low,z},b={x:p.x+1.3,y:p.low,z};
   const crouch={...a,stance:'stand'};
   for(let i=0;i<43;i++)w.slide(crouch,.065,0,.38);
   assert.ok(crouch.x>p.x+1,p.label+' portal '+z);
   assert.ok(w.sight(a.x,a.y+1.3,a.z,b.x,b.y+1.3,b.z),p.label+' open eye line');
  }
  const body={x:p.x-1.3,z:(p.doors[0]+p.doors[1])/2,y:p.low};
  w.slide(body,2.6,0,.38);
  assert.ok(body.x<p.x,p.label+' center wall remains solid through a long move');
 }
});

test('thin ramp faces intercept perpendicular traces without sampling gaps',()=>{
 // A trace from just outside the solid flank must hit even if its first old sample crossed the ramp.
 assert.ok(Math.abs(w.solidRay({x:-7,y:.5,z:-1.9},{x:0,y:0,z:-1},.12)-.075)<.001);
});

test('second caravan access is independently usable and recognized by navigation',()=>{
 const second=w.caravan.ladders?.[1];assert.ok(second);
 const p={...second.bottom,onGround:true};
 assert.equal(w.ladderDirection(p),2);
 while(!p.climb)w.climbLadder(p,.1,2);
 while(p.climb)w.climbLadder(p,.1);
 assert.equal(p.y,w.caravan.y);
 assert.equal(p.z,second.top.z);
 assert.ok(w.navigation()(second.bottom,second.top).some(k=>k.climb===2));
});

test('a stationary caravan roof defender can be reached and damaged via either ladder',()=>{
 for(const ladder of w.caravan.ladders){
  const g=new Game({random:seeded(17),firstWave:2});
  g.startWave();g.queue=['drone'];g.spawnDelay=100;
  Object.assign(g.player,{x:ladder.top.x+1,z:ladder.top.z,y:ladder.top.y,shield:0,onGround:true});
  const e=g.spawn('drone',[ladder.bottom.x,ladder.bottom.z]);
  for(let i=0;i<840&&g.phase!=='dead';i++)g.tick(1/60,{});
  assert.equal(e.y,ladder.top.y);
  assert.ok(g.player.hp<100);
 }
});
