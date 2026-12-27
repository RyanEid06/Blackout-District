import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,weapons,wavePlan} from '../src/sim.js';
import {planContract,updateContract} from '../src/contracts.js';
const game=(wave=1)=>new Game({objects:[],firstWave:wave,random:()=>.5});
const shot=(g,k,y,target)=>{
 if(!g.player.kit[k])g.obtain(k);
 g.switch(k);g.player.fire=0;g.player.pitch=Math.atan2(y-g.player.eye,g.player.z-target.z-target.r);g.fire();
};

test('thematic names expose classes and AR damage stacks 32, 64, 96 in gold',()=>{
 for(const [k,pattern] of Object.entries({pistol:/PISTOL/,ar:/\bAR\b/,scatter:/SHOTGUN/,smg:/SMG/,rail:/SNIPER/,laser:/BEAM AR/}))assert.match(weapons[k].name,pattern);
 const g=game(18), e=g.spawn('drone',[0,1]);
 for(let i=0;i<3;i++){g.clock+=.16;shot(g,'ar',1.35,e);}
 assert.deepEqual(g.drain().filter(x=>x.kind==='damageNumber').map(x=>[x.total,x.combo]),[[32,false],[64,false],[96,true]]);
 g.clock+=2;shot(g,'ar',1.35,e);assert.deepEqual(g.drain().filter(x=>x.kind==='damageNumber').map(x=>x.total),[32]);
});
test('sniper headshots show 295 and finish late troops, unlike body shots; a close shotgun can deal 200',()=>{
 const early=game(),first=early.spawn('drone',[0,3]);shot(early,'rail',1.33,first);assert.equal(early.enemies.length,0);
 const late=game(62),e=late.spawn('drone',[0,3]);shot(late,'rail',1.32,e);assert.ok(late.enemies.includes(e));
 late.clock+=2;shot(late,'rail',1.75,e);assert.equal(late.enemies.length,0);
 assert.equal(late.drain().filter(x=>x.kind==='damageNumber').at(-1).total,295);
 const g=game(62),dummy=g.spawn('drone',[0,3.8]);shot(g,'scatter',1.72,dummy);
 assert.equal(g.enemies.length,0);assert.equal(g.drain().filter(x=>x.kind==='damageNumber').at(-1).total,200);
});
test('energy overshields are independent from physical directional shields',()=>{
 assert.equal(game().spawn('drone',[0,2]).energy,0);
 assert.ok(!wavePlan(6).includes('shield'));assert.ok(wavePlan(8).includes('shield')||wavePlan(9).includes('shield'));
 const g=game(18), e=g.spawn('drone',[0,2]);assert.ok(e.energy>0);
 const hp=e.hp;g.hit(e,5);assert.equal(e.hp,hp);
 const guard=g.spawn('shield',[0,2]),energy=guard.energy;g.hit(guard,10,{x:0,y:1,z:9},{x:0,y:1,z:2});
 assert.equal(guard.energy,energy);assert.ok(guard.shield<120+g.wave*5);
});
test('contracts rotate through no contract, Hold, Recover and a closing Town Square storm',()=>{
 const p={x:0,y:0,z:6};
 assert.deepEqual([1,2,3,4,5,6,7,8].map(w=>planContract(w,p,()=>.5)?.kind??null),[null,'hold',null,'recover',null,'storm',null,'hold']);
 const c=planContract(6,p,()=>.5),r=c.radius;
 updateContract(c,p,18);assert.ok(c.radius<r);
 assert.equal(updateContract(c,p,40),'contractSuccess');
 const g=game(6);g.startWave();g.queue=['drone'];g.spawnDelay=100;
 Object.assign(g.player,{x:40,z:-40});g.contract.time=12;g.tick(1/60);assert.ok(g.player.shield<100);
});
test('each perk expires within ten seconds and changes its own game mechanic',()=>{
 const normal=game();normal.wait=100;normal.tick(.01,{forward:1});
 const g=game();g.wait=100;
 g.collectPerk('rush');g.tick(.01,{forward:1});assert.ok(g.player.z<normal.player.z);
 g.collectPerk('vault');g.tick(.01,{jump:true});assert.ok(g.player.vy>6);
 g.collectPerk('guard');g.damage(22,{});assert.ok(g.player.hp>78);
 g.clock+=10;const hp=g.player.hp;g.damage(10,{});assert.equal(g.player.hp,hp-10);
});
test('Colossi rotate weak spots and phase two can still fire both cannons at range',()=>{
 const g=game(10);g.startWave();g.queue=['heavy'];g.spawnDelay=100;
 const a=g.spawn('heavy',[0,-12]),b=g.spawn('heavy',[3,-11]);assert.notEqual(a.weakSpot,b.weakSpot);
 const old=a.weakSpot;g.hit(a,a.hp*.55);assert.equal(a.bossPhase,2);assert.notEqual(a.weakSpot,old);
 a.attack=0;g.moveEnemy(a,.01);assert.ok(a.wind>0);
 g.moveEnemy(a,1);assert.equal(g.bolts.length,2);assert.notEqual(g.bolts[0].x,g.bolts[1].x);
});
