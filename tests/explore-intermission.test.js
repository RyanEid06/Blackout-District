import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,seeded,weapons} from '../src/sim.js';
import {terminal,weaponShop} from '../src/world.js';

test('Explore keeps waves and enemies off, and makes all gear and upgrades available for free',()=>{
 const g=new Game({explore:true,objects:[],random:seeded(7)});
 g.startWave();for(let i=0;i<480;i++)g.tick(.125,{skip:true});
 assert.equal(g.phase,'explore');
 assert.equal(g.wave,0);assert.equal(g.enemies.length,0);assert.equal(g.contract,null);
 assert.ok(Object.values(weapons).every(w=>g.weaponAvailable(w)));
 Object.assign(g.player,{x:weaponShop.x,z:weaponShop.z});g.buyWeapon('rpg2');assert.ok(g.player.kit.rpg2);
 assert.ok(g.buyAutoReload());assert.ok(g.buyGrenade());
 Object.assign(g.player,{x:terminal.x,z:terminal.z});
 assert.ok(g.upgrade('armor'));assert.ok(g.buyPower('cloak'));assert.equal(g.credits,0);
 assert.equal(new Game().exploring,false);
});

test('enemy grenades stick to their first landing and use a smaller warning radius',()=>{
 const g=new Game({objects:[],random:seeded(3)});
 Object.assign(g.player,{x:0,z:4,y:0});
 g.throwGrenade({x:0,z:10,y:0},g.player);
 const frag=g.grenades[0];assert.ok(frag.r<4.3&&frag.r>=3.7);
 Object.assign(g.player,{x:9,z:4});
 let landing;
 for(let i=0;i<170&&g.grenades.length;i++){
  g.tick(1/60);
  if(frag.settled){
   if(!landing)landing={x:frag.x,y:frag.y,z:frag.z};
   assert.deepEqual({x:frag.x,y:frag.y,z:frag.z},landing);
   assert.equal(frag.tx,frag.x);assert.equal(frag.tz,frag.z);
  }
 }
 assert.ok(landing,'enemy grenade should settle before detonating');
 assert.equal(g.player.hp,100);
});

test('intermission previews the actual next challenge and does not reroll it on wave start',()=>{
 const g=new Game({objects:[],firstWave:1,random:seeded(6)});
 g.startWave();g.queue=[];
 g.tick(.016);
 assert.equal(g.phase,'break');assert.equal(g.wait,30);
 assert.equal(g.upcomingContract.kind,'hold');
 const planned=g.upcomingContract;
 g.player.x+=15;
 g.startWave();
 assert.deepEqual(g.contract.targets,planned.targets);
 assert.equal(g.upcomingContract,null);
});
