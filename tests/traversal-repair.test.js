import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/sim.js';
import {elevated,parkourDecks,clearAt,stanceHeight,world,groundUnder,slide,solidRay,navigation,position} from '../src/world.js';

test('diagonal ramp dismount beside cover cannot sink into a solid, even when crouching',()=>{
 const g=new Game(),p=g.player;g.wait=999;
 Object.assign(p,{x:-7.79,y:3.35*.7,z:-2.105,yaw:Math.PI-.25,onGround:true,stamina:4});
 for(let t=0;t<120;t++){
  g.movePlayer(1/60,{forward:1,sprint:true,crouch:t>55&&t<85});
  assert.ok(clearAt(p.x,p.z,.38,world,p.y,stanceHeight(p.stance)),JSON.stringify({t,x:p.x,y:p.y,z:p.z,stance:p.stance}));
 }
 assert(p.z>-.5);
});
test('invalid ramp interior can recover to a standing position instead of trapping crouch',()=>{
 const g=new Game(),p=g.player;
 Object.assign(p,{x:9,z:-4.2,y:.15,onGround:false,stance:'crouch'});
 for(let i=0;i<60;i++)g.movePlayer(1/60,{crouch:i<15,side:1});
 assert(clearAt(p.x,p.z,.38,world,p.y,1.68));
 assert(groundUnder(p.x,p.z,p.y,world)<=p.y+.10);
 assert.notEqual(p.stance,'crouch');
});
test('closed building sides are denied with no projectile obstruction, open door routes preserved',()=>{
 for(const [x,z] of [[-35,-23],[-22,-35],[34,-23],[21,-36],[22,36],[-41,-3],[-33,-12.2],[-36,19],[-36,30],[39,29],[-4,-42],[6,42]]){
  assert(!clearAt(x,z,.38,world,0),x+','+z+' closed yard');
 }
 const barriers=world.filter(o=>o.kind==='closedYard');
 assert(barriers.length>=10);
 const barrier=barriers.find(o=>o.x<-32&&o.z<-16);
 assert(barrier);
 assert.equal(solidRay({x:barrier.x,y:1,z:barrier.z},{x:0,y:1,z:0},2,barriers),2);
 for(const [x,z,y] of [[-22,-14,0],[21,-14,0],[-38,23.8,0.95],[27,4,0],[22,12.8,0],[-23,34,0],[32,21,0]]){
  assert(clearAt(x,z,.38,barriers,y),x+','+z+' door route');
 }
 const nav=navigation();
 assert(nav(position,{x:36.4,z:21.85,y:0}).length);
});

import {catwalk,playerFloor} from '../src/world.js';
test('ten ramps withstand diagonal dismounts, slides, jumps and crouch transitions',()=>{
 const ramps=[...elevated,...parkourDecks].flatMap(d=>d.ramps).concat([
  {x1:catwalk.x0,x2:catwalk.x1,z:catwalk.z,d:catwalk.d,y1:0,y2:catwalk.h},
  {x1:catwalk.x2,x2:catwalk.x3,z:catwalk.z,d:catwalk.d,y1:catwalk.h,y2:0}
 ]);
 let checked=0;
 for(const r of ramps)for(const side of [-1,1])for(const u of [.15,.40,.70,.90])for(const angle of [0,.25,-.25,.7,-.7]){
  const g=new Game(),p=g.player;
  const x=r.x1+(r.x2-r.x1)*u,y=r.y1+(r.y2-r.y1)*u,z=r.z+side*(r.d/2-.13);
  if(!clearAt(x,z,.38,world,y,1.68))continue;
  Object.assign(p,{x,y,z,yaw:side>0?Math.PI+angle:angle,onGround:true,stamina:angle===-.25?4:100});
  for(let t=0;t<105;t++){
   g.movePlayer(1/60,{forward:1,sprint:true,slide:t===12&&angle===.25,jump:t===8&&angle===.7,crouch:t>40&&t<70});
   assert(clearAt(p.x,p.z,.38,world,p.y,stanceHeight(p.stance)),JSON.stringify({r,side,u,angle,t,p:[p.x,p.y,p.z,p.stance]}));
   assert(playerFloor(p.x,p.z,p.y,world)<=p.y+.10);
  }
  checked++;
 }
 assert(checked>=300,checked+' ramp trajectories');
 console.log('Verified ramp trajectories:',checked);
});
