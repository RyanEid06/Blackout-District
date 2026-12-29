import test from 'node:test';
import assert from 'node:assert/strict';
import {findMantle,moveVelocity,mantleStep} from '../src/movement.js';
import {Game} from '../src/sim.js';

const vault={x:0,z:-1.1,w:1.4,d:1,h:.93,style:'vault',kind:'cover'};
const player=()=>({x:0,y:0,z:0});
test('mantle plans only to marked cover with continuous standing clearance',()=>{
 const plan=findMantle(player(),0,-1,[vault]);
 assert.ok(plan);
 assert.equal(mantleStep(plan,0).z,0);
 const finish=mantleStep(plan,1);
 assert.equal(finish.y,vault.h);
 assert.ok(finish.z<-.8);
 assert.equal(findMantle(player(),0,1,[vault]),null);
 assert.equal(findMantle(player(),0,-1,[{...vault,style:'other'}]),null);
 assert.equal(findMantle(player(),0,-1,[vault,{x:0,z:-.85,w:2,d:1,h:2.4,low:1.95,kind:'slab'}]),null);
});
test('velocity changes continuously and comes to a stable stop',()=>{
 const first=moveVelocity(0,0,0,-9,1/60);
 assert.ok(first[1]<0&&first[1]>-9);
 let next=first;
 for(let i=0;i<30;i++)next=moveVelocity(...next,0,0,1/60);
 assert.deepEqual(next,[0,0]);
});
test('buffered jump fires once on landing and consumes the ledge grace',()=>{
 const g=new Game({objects:[]}),p=g.player;
 Object.assign(p,{x:0,y:.09,z:0,onGround:false,vy:-2.6,groundGrace:0});
 g.movePlayer(1/60,{jump:true});
 assert.ok(p.vy<0);
 for(let i=0;i<5;i++)g.movePlayer(1/60,{});
 assert.ok(!p.onGround&&p.vy>0);
 assert.equal(p.groundGrace,0);
 const wait=p.vy;
 g.movePlayer(1/60,{jump:true});
 assert.ok(p.vy<wait);
});
