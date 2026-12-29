import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,seeded} from '../src/sim.js';
import {attackWindow,contactGoal,enemyPose,flankLane} from '../src/encounters.js';

test('ranged windups respect the group budget and keep a slot for a Colossus',()=>{
 const group=[{kind:'ranged',wind:.4},{kind:'hound',lunge:.1},{kind:'heavy',wind:0}];
 assert.equal(attackWindow(group[0],group,5),true);
 assert.equal(attackWindow({kind:'ranged'},group,5),false);
 assert.equal(attackWindow(group[2],group,5),true);
 group[2].wind=.3;
 assert.equal(attackWindow({kind:'heavy'},group,5),false);
});
test('contact search uses the last sighting and keeps a bounded sweep',()=>{
 const e={id:3,x:0,y:0,z:0},seen={x:4,y:1,z:-5};
 assert.equal(contactGoal(e,seen,true,1),seen);
 const hidden={x:24,y:1,z:17};
 const last=contactGoal(e,hidden,false,1.9);
 assert.deepEqual(last,{x:4,y:1,z:-5});
 const scan=contactGoal(e,hidden,false,4.4);
 assert.ok(Math.hypot(scan.x-4,scan.z+5)<4.2);
 assert.notDeepEqual(scan,hidden);
 assert.equal(e.contactAt,1);
 assert.notEqual(flankLane({id:1,sector:'n'}),flankLane({id:2,sector:'n'}));
});
test('first Colossus has a visible staging cue and normal phase timings afterward',()=>{
 const g=new Game({firstWave:5,random:seeded(21)});g.startWave();
 const e=g.spawn('heavy');
 assert.ok(e&&e.entranceUntil>g.clock);
 const entry=g.drain().find(x=>x.kind==='bossEntry');
 assert.equal(entry.enemy.id,e.id);
 assert.ok(Math.hypot(g.player.x-e.x,g.player.z-e.z)>=14);
 const before={x:e.x,z:e.z};g.moveEnemy(e,.15);
 assert.deepEqual({x:e.x,z:e.z},before);
});
test('animation poses differentiate turning, stopping, hit feedback, and reduced-effects tells',()=>{
 const still=enemyPose({kind:'ranged',speed:0,wind:0,t:2});
 const moving=enemyPose({kind:'ranged',speed:4,wind:0,t:2});
 assert.equal(still.step,0);assert.notEqual(moving.step,0);
 const boss=enemyPose({kind:'heavy',speed:0,wind:.45,t:2,reduced:true,flash:.08});
 const hound=enemyPose({kind:'hound',speed:0,wind:.16,t:2,reduced:true});
 assert.ok(boss.aim>.35&&boss.hit>0);
 assert.ok(hound.pitch>0);
});
