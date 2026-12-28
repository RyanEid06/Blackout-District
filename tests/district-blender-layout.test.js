import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from "../src/sim.js";
import {streetCover,rearExclusions,coverMeshes} from '../src/district-layout.js';
import {world,buildings,elevated,stations,insertionGates,navigation,clearAt,slide,solidRay,supportAt,position} from '../src/world.js';

test('Blender street placements drive the actual world and each exported mesh fills the matching collider',()=>{
 assert.ok(streetCover.length>=12&&streetCover.length<21);
 for(const o of streetCover){
  assert.ok(world.includes(o),o.label);
  assert.ok(!world.some(b=>b!==o&&Math.abs(o.x-b.x)<(o.w+b.w)/2&&
    Math.abs(o.z-b.z)<(o.d+b.d)/2&&(b.low??0)<o.h&&b.h>0),o.label+' has no overlapping props');
  assert.ok(coverMeshes[o.style]?.length,o.style);
  assert.equal(clearAt(o.x,o.z,.38,world,0),false,o.label);
  assert.ok(solidRay({x:o.x,y:o.h+.8,z:o.z},{x:0,y:-1,z:0},6)<=.81,o.label);
 }
 for(const pieces of Object.values(coverMeshes)){
  const vertices=pieces.flatMap(([,coords])=>coords);
  const axis=i=>vertices.filter((_,j)=>j%3===i);
  for(const i of [0,1,2]){
   assert.ok(Math.abs(Math.min(...axis(i))-(i===1?0:-.5))<.02);
   assert.ok(Math.abs(Math.max(...axis(i))-(i===1?1:.5))<.02);
  }
 }
});

test('rear exclusions stop movement but preserve both Gridworks side approaches',()=>{
 for(const o of rearExclusions){
  assert.ok(world.includes(o)&&o.movementOnly);
  assert.ok(!clearAt(o.x,o.z,.4,world,0),o.label);
  assert.equal(solidRay({x:o.x,y:o.h-1,z:o.z},{x:0,y:1,z:0},.55),.55,o.label+' does not eat shots');
 }
 assert.ok(!clearAt(41.75,4,.38,world,0));
 for(const [x,z] of [[34.7,-4.3],[34.7,12.3]]){
  const p={x,z,y:0},dz=Math.sign(4-z)*.08;
  for(let n=0;n<61;n++)slide(p,0,dz,.38,world);
  assert.ok(Math.abs(p.z-z)>4,'Gridworks side approach at '+z);
 }
});

test('cover placements leave all primary lobby approaches, caches and insertion gates connected',()=>{
 const nav=navigation();
 for(const gate of insertionGates){
  assert.ok(clearAt(gate.x,gate.z,.68),JSON.stringify(gate));
  assert.ok(nav(gate,position).length,JSON.stringify(gate));
 }
 for(const room of buildings){
  assert.ok(nav(position,room).length,room.label);
  for(const door of room.doors){
   const isX=['east','west'].includes(door.face),side=['east','south'].includes(door.face)?1:-1;
   const edge=isX?room.x+side*room.w/2:room.z+side*room.d/2;
   // Signal's west access is a narrow north/south alley between
   // two real facades. Start inside the open alley, not inside the hotel.
   const distance=room.style==='signal'&&door.face==='west'?1.2:2.2;
   const x=isX?edge+side*distance:room.x+door.center,z=isX?room.z+door.center:edge+side*distance;
   for(const o of streetCover)assert.ok(Math.abs(x-o.x)>o.w/2+.85||Math.abs(z-o.z)>o.d/2+.85,`${o.label} blocks ${room.label} ${door.face}`);
   const body={x,z,y:0};assert.ok(clearAt(x,z,.45,world,0),room.label+' exterior '+door.face);
   for(let i=0;i<58;i++){
    slide(body,isX?-.075*side:0,isX?0:-.075*side,.45,world);
    body.y=supportAt(body.x,body.z,body.y);
   }
   assert.ok(((isX?body.x:body.z)-edge)*side<-.9,room.label+' doorway '+door.face);
  }
 }
 for(const s of stations){
  assert.ok(!clearAt(s.x,s.z,.38,world),s.weapon+' plinth is solid');
  const approaches=[[1.74,0],[-1.74,0],[0,1.74],[0,-1.74]].map(([x,z])=>({x:s.x+x,z:s.z+z}));
  assert.ok(approaches.some(p=>clearAt(p.x,p.z,.38,world)&&nav(position,p).length),s.weapon+' can be picked up from a reachable approach');
 }
});

test('west building strips and east Kiln strip stop the player at both ends and the middle, even sprint-jumping',()=>{
 const strips=rearExclusions.filter(o=>o.label.includes('frontage'));
 assert.equal(strips.length,4,'Municipal and Kiln continuous; Metro split around its approach');
 for(const o of strips){
  assert.ok(world.includes(o)&&o.movementOnly,o.label);
  assert.ok(o.w<1&&o.d>5&&o.h>=7,o.label+' stays narrow and unjumpable');
  const side=o.x>0?1:-1;
  for(const t of [-.46,0,.46]){
   const edge=o.x+side*o.w/2,z=o.z+t*o.d;
   for(const sprint of [false,true]){
    const g=new Game({explore:true}),p=g.player;
    Object.assign(p,{x:edge+side*1.84,z,y:0,yaw:side>0?Math.PI/2:-Math.PI/2,onGround:true});
    assert.ok(clearAt(p.x,p.z,.38,world,0),o.label+' open approach');
    let lifted=false;
    for(let i=0;i<72;i++){
     g.movePlayer(1/60,{forward:1,sprint,jump:sprint&&i===4});
     lifted||=p.y>.25;
    }
    if(sprint)assert.ok(lifted,o.label+' did exercise jumping');
    assert.ok((p.x-edge)*side>=.36,o.label+' blocks the whole player envelope');
   }
  }
 }
});

test('the split west Metro strip leaves a wide clear ramp portal for walking and pathfinding',()=>{
 const room=buildings.find(x=>x.style==='metro');
 const ramp=elevated.find(x=>x.id==='metro').ramps[0];
 const p0={x:ramp.x1-.7,y:0,z:ramp.z},goal={x:room.x,y:3.35,z:room.z};
 const west=rearExclusions.filter(x=>x.label.startsWith('Metro west frontage')).sort((a,b)=>a.z-b.z);
 assert.equal(west.length,2);
 assert.ok(west[1].z-west[1].d/2-(west[0].z+west[0].d/2)>=6);
 const g=new Game({explore:true}),p=g.player;
 Object.assign(p,{...p0,yaw:-Math.PI/2,onGround:true});
 for(let i=0;i<145;i++)g.movePlayer(1/60,{forward:1});
 assert.equal(p.y,goal.y);assert.ok(p.x>room.x-room.w/2+1);
 assert.ok(navigation()(p0,goal).some(x=>x.y>3.3));
});
