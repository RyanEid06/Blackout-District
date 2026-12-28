import assert from 'node:assert/strict';
import test from 'node:test';
import { changeBinding, defaultKeys, normalizeBindings } from '../src/keys.js';
import { planContract, updateContract } from '../src/contracts.js';
import { Game, seeded } from '../src/sim.js';

test('Interact and Inventory can share E without reserving that privilege for other actions',()=>{
 const shared=changeBinding({...defaultKeys,inventory:'KeyI'},'inventory','KeyE');
 assert.equal(shared.use,'KeyE');
 assert.equal(shared.inventory,'KeyE');
 assert.deepEqual(normalizeBindings(shared),shared);
 const swapped=changeBinding(shared,'inventory','KeyW');
 assert.equal(swapped.inventory,'KeyW');
 assert.equal(swapped.use,'KeyE');
 assert.notEqual(swapped.forward,'KeyE');
 assert.deepEqual(normalizeBindings(swapped),swapped);
 assert.equal(changeBinding(shared,'use','Escape'),null);
});

test('the storm gives an opening grace period and reaches Town Square only much later',()=>{
 const p={x:0,y:0,z:6},c=planContract(6,p,()=>.5);
 updateContract(c,p,8);assert.equal(c.radius,62);
 updateContract(c,p,22);assert.ok(c.radius>30);
 assert.equal(updateContract(c,p,18),null);
 assert.equal(updateContract(c,p,12),'contractSuccess');
 assert.equal(c.radius,8);
});

test('low-health alert fires on entering critical health, not on every hit',()=>{
 const g=new Game({objects:[]});
 g.damage(60);assert.equal(g.drain().filter(e=>e.kind==='criticalHealth').length,0);
 g.damage(6);assert.equal(g.drain().filter(e=>e.kind==='criticalHealth').length,1);
 g.damage(6);assert.equal(g.drain().filter(e=>e.kind==='criticalHealth').length,0);
 g.player.hp=100;g.tick(.02);g.damage(70);
 assert.equal(g.drain().filter(e=>e.kind==='criticalHealth').length,1);
});

test('ammo drops fill a matching weapon family, even if the original weapon is full',()=>{
 const g=new Game({objects:[],random:seeded(6)});
 const p=g.player;g.obtain('ar');g.obtain('scar');
 p.kit.ar.stock=180;p.kit.scar.stock=3;
 g.loot.push({id:1,type:'ammo',ammo:'ar',x:p.x+1.55,y:p.y,z:p.z,expiry:30});
 g.tick(.02);
 assert.equal(g.loot.length,0);
 assert.ok(p.kit.scar.stock>3);
 assert.equal(p.kit.ar.stock,180);
});

test('med kit uses any missing health but is not consumed across a floor or at full health',()=>{
 const g=new Game({objects:[]}),p=g.player;
 g.loot.push({id:1,type:'heal',x:p.x,y:p.y,z:p.z,expiry:30});
 g.tick(.02);assert.equal(g.loot.length,1);
 p.hp=99;g.loot[0].y=p.y+1.8;
 g.tick(.02);assert.equal(g.loot.length,1);
 g.loot[0].y=p.y;
 g.tick(.02);assert.equal(g.loot.length,0);assert.equal(p.hp,100);
});

test('releasing crouch beneath a low slab never stands the player through it',()=>{
 const roof={kind:'slab',x:0,z:0,w:3,d:3,low:1.38,h:1.58};
 const g=new Game({objects:[roof]}),p=g.player;
 Object.assign(p,{x:0,z:0,y:0,stance:'crouch',eye:1.02});
 g.movePlayer(.02,{});
 assert.equal(p.stance,'crouch');
 assert.ok(p.eye<1.38);
 for(let i=0;i<60;i++)g.movePlayer(.02,{forward:1});
 assert.ok(p.z< -1.9);
 assert.equal(p.stance,'stand','standing recovers when the opening clears');
});
