import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,seeded,wavePlan} from '../src/sim.js';
import {waveCredits} from '../src/progression.js';
import {bossCount,safeInsertDistance} from '../src/director.js';
import {bounds} from '../src/world.js';

test('36 consecutive live-map wave cycles spawn safely, count elites and pay exactly once',()=>{
 const game=new Game({random:seeded(7791)});
 for(let wave=1;wave<=36;wave++){
  game.tick(.02,{skip:false});game.drain();
  const before=game.credits,plan=wavePlan(wave),actual=[];let clears=0,bonuses=0;
  game.wait=0; // Focus this test on wave/spawn/economy state, not wall-clock intermissions.
  for(let frame=0;frame<2100;frame++){
   game.tick(1/30);
   for(const event of game.drain()){
    if(event.kind==='spawn'){
     const e=event.enemy;actual.push(e.kind);
     assert.ok(Math.hypot(e.x-game.player.x,e.z-game.player.z)>=safeInsertDistance-.22);
     assert.ok([e.x,e.y,e.z,e.hp,e.attack].every(Number.isFinite));
     game.hit(e,1e6); // Isolates wave completion from human aim or ammo use.
    }
    if(event.kind==='clear')clears++;
    if(event.kind==='contractSuccess')bonuses+=event.contract.bonus;
    if(event.kind==='streakReward'&&!event.ability)bonuses+=180;
   }
   if(clears)break;
  }
  assert.deepEqual(actual,plan,`wave ${wave}: roster ordered and no duplicate spawn`);
  assert.equal(actual.filter(k=>k==='heavy').length,bossCount(wave));
  assert.equal(clears,1);assert.equal(game.phase,'break');
  assert.equal(game.credits-before,waveCredits(wave)+bonuses);assert.equal(game.wait,30);
 }
});
test('mixed jump, slide, sprint, aim, and collision inputs stay within physics and stat bounds',()=>{
 for(const seed of [7,53,301]){
  const random=seeded(seed),g=new Game({random});g.wait=10000;
  for(let frame=0;frame<2500;frame++){
   if(frame%40===0)g.player.yaw=random()*Math.PI*2;
   if(frame%255===0)g.collectPerk(['guard','vault','rush'][Math.floor(random()*3)]);
   g.tick(1/60,{forward:random()<.8?1:-1,side:random()<.40?1:0,jump:random()<.04,slide:random()<.06,crouch:random()<.11,sprint:random()<.65,aim:random()<.04});
   const p=g.player;assert.ok([p.x,p.y,p.z,p.vx,p.vz,p.vy,p.eye,p.hp,p.stamina].every(Number.isFinite));
   assert.ok(Math.abs(p.x)<=bounds&&Math.abs(p.z)<=bounds&&p.y>=0&&p.y<9);
   assert.ok(p.hp>=0&&p.hp<=100&&p.stamina>=0&&p.stamina<=100);g.drain();
  }
 }
});
