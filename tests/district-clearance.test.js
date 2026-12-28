import test from 'node:test';
import assert from 'node:assert/strict';
import * as map from '../src/world.js';
import {Game,seeded} from '../src/sim.js';

test('sprinting into the tall side of a ramp keeps the whole player hull outside',()=>{
 const ramp=map.elevated[0].ramps[0],side=ramp.z+ramp.d/2;
 const p={x:ramp.x2-.85,z:side+.62,y:0,stance:'sprint'};
 for(let i=0;i<45;i++)map.slide(p,0,-.14,.38);
 assert.ok(p.z>=side+.32,'the head must not approach the solid ramp face');
});

test('jumping alongside a slab sweeps the player head and camera near plane',()=>{
 const slab={x:0,z:6,w:3,d:3,low:2.02,h:2.24,kind:'slab'},g=new Game({objects:[slab]});
 const p=g.player;Object.assign(p,{x:1.67,z:6,y:0});
 g.movePlayer(1/60,{jump:true});
 let top=0;
 for(let k=0;k<100;k++){
  g.movePlayer(1/60,{});
  top=Math.max(top,p.y+1.68);
 }
 assert.ok(top<=slab.low,'shoulder and eye must stay below the overhang');
 assert.ok(map.safeEyeHeight({...p,x:1.55,y:.34,eye:1.66},.025,[slab],.095)<=slab.low-.095);
});

test('a movement-only rear boundary stops movers without blocking sight',()=>{
 const wall={x:0,z:4,w:5,d:.45,h:9,movementOnly:true},p={x:0,z:5,y:0,stance:'stand'};
 map.slide(p,0,-2,.38,[wall]);
 assert.ok(p.z>4.5);
 assert.ok(map.sight(0,1.5,5,0,1.5,3,[wall]));
});

test('a drone takes a wide route when a visible shortcut is narrower than its body',()=>{
 const walls=[
  {x:-1.8,z:5,w:3,d:.8,h:2.8}, {x:1.8,z:5,w:3,d:.8,h:2.8}
 ];
 const g=new Game({objects:walls,random:seeded(8),firstWave:2}),p=g.player;
 Object.assign(p,{x:0,z:2,y:0,hp:100,shield:0});
 const e=g.spawn('drone',[0,8,0]);
 assert.ok(map.sight(e.x,1,e.z,p.x,1,p.z,walls),'a center ray can see through the gap');
 for(let i=0;i<780&&p.hp===100;i++){g.clock+=1/60;g.moveEnemy(e,1/60);}
 assert.ok(e.z<4.6,'the bot must walk around cover rather than stick in the gap');
 assert.ok(p.hp<100);
});

test('a pack from all three public approaches can reach a Gridworks defender',()=>{
 const g=new Game({random:seeded(19),firstWave:8});
 g.startWave();g.contract=null;g.queue=['drone'];g.spawnDelay=9999;
 Object.assign(g.player,{x:34.5,z:6.2,y:0,onGround:true});
 const pack=[[25,4],[25,7.2],[32,-7],[36,-5],[32,15],[36,14]].map(([x,z])=>{
  assert.ok(map.clearAt(x,z,.38));return g.spawn('drone',[x,z,0]);
 });
 const closest=pack.map(()=>Infinity);
 for(let i=0;i<1200;i++){
  g.player.hp=100;g.player.shield=100;g.tick(1/60);
  pack.forEach((e,j)=>closest[j]=Math.min(closest[j],Math.hypot(e.x-g.player.x,e.z-g.player.z)));
 }
 assert.ok(closest.every(distance=>distance<1.3),JSON.stringify(closest));
});
