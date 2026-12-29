import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,weapons} from '../src/sim.js';
import {viewProfile,viewMotion,reloadCues,aimSmoothing,wallPose} from '../src/first-person.js';

test('Kite and Volt have separate art anchors, failure-free draw and distinct presentation kick',()=>{
 const at=(weapon,values={})=>viewMotion(weapon,{clock:1,drawAt:0,shotAt:-Infinity,aim:1,...values});
 assert.ok(viewProfile('smg').muzzle[2]<viewProfile('pistol').muzzle[2]);
 assert.notEqual(at('smg').position[1],at('pistol').position[1]);
 assert.equal(at('smg').position[0],0);
 assert.equal(at('pistol').position[0],0);
 assert.ok(at('smg',{drawAt:.94}).position[1]<at('smg').position[1]);
 assert.ok(at('smg',{shotAt:.978}).rotation[0]>0);
 assert.deepEqual(at('smg',{shotAt:.65}),at('smg'));
 assert.ok(aimSmoothing('smg')>aimSmoothing('rail'));
 assert.ok(wallPose(.24)>wallPose(.60));
 assert.equal(wallPose(.90),0);
});
test('Volt magazine, audio milestones and fire gating follow one normalized clock',()=>{
 const g=new Game(),p=g.player;g.obtain('smg');g.switch('smg');g.drain();
 const a=p.kit.smg;a.mag=21;const stock=a.stock;
 assert.ok(g.reload());assert.equal(g.fire(),false);
 const total=p.reloadTotal;
 g.tick(total*.55);
 assert.deepEqual(g.drain().filter(e=>e.kind==='voltPull').map(e=>e.weapon),['smg']);
 assert.equal(a.mag,21);
 g.tick(total*.32);
 assert.deepEqual(g.drain().filter(e=>e.kind==='voltSeat').map(e=>e.weapon),['smg']);
 assert.equal(g.fire(),false);
 g.tick(total*.20);
 assert.equal(a.mag,36);assert.equal(a.stock,stock-15);
 assert.ok(g.drain().some(e=>e.kind==='loaded'&&e.weapon==='smg'&&e.manual));
 assert.equal(g.fire(),true);assert.equal(a.mag,35);
 assert.deepEqual(reloadCues('rail',0,1),[]);
 assert.equal(weapons.smg.rate,.087);
});

test('cover material tags do not change blocking distance or report a surface on a miss',async()=>{
 const {solidRay}=await import('../src/world.js');
 const origin={x:0,y:1,z:0},dir={x:0,y:0,z:-1};
 const tag={};
 for(const [kind,expected] of [['car','metal'],['roomWall','concrete']]){
  const blockers=[{x:0,z:-4,w:2,d:1,h:2,kind}];
  const basic=solidRay(origin,dir,12,blockers);
  assert.equal(solidRay(origin,dir,12,blockers,tag),basic);
  assert.equal(tag.surface,expected);
 }
 assert.equal(solidRay(origin,dir,6,[],tag),6);
 assert.equal(tag.surface,null);
});
