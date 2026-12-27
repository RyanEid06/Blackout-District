import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, seeded } from '../src/sim.js';
import { synthesize } from '../src/sfx.js';

test('holding sprint through exhaustion cannot stutter back into sprint', () => {
 const game=new Game({objects:[]}),p=game.player;
 let started=false,exhausted=false;
 for(let i=0;i<600;i++){
  game.movePlayer(1/60,{forward:1,sprint:true});
  if(p.stance==='sprint'){
   assert.equal(exhausted,false,'resumed sprint while holding the exhausted input');
   started=true;
  }else if(started)exhausted=true;
 }
 assert.ok(started&&exhausted);
 game.movePlayer(1/60,{});
 game.movePlayer(1/60,{forward:1,sprint:true});
 assert.equal(p.stance,'sprint','release and recovery permit the next sprint');
});

test('wave count stays hidden above ten and emits one threshold warning even after multi-kills', () => {
 const game=new Game({objects:[],firstWave:14,random:seeded(2)});
 game.startWave();
 game.contract=null;game.spawnDelay=100;
 assert.equal(game.hostileCount,null);
 const warning=()=>game.drain().filter(e=>e.kind==='lastEnemies').map(e=>[e.threshold,e.count]);
 game.queue.length=10;game.tick(.016);assert.equal(game.hostileCount,10);assert.deepEqual(warning(),[[10,10]]);
 game.tick(.016);assert.deepEqual(warning(),[]);
 game.queue.length=4;game.tick(.016);assert.deepEqual(warning(),[[5,4]]);
 game.queue.length=1;game.tick(.016);assert.equal(game.hostileCount,1);assert.deepEqual(warning(),[]);
 game.queue.length=0;game.tick(.016);assert.equal(game.hostileCount,null);assert.ok(game.drain().some(e=>e.kind==='clear'));
});

test('weapon confirmations and wave-clear cue have separate, bounded clips', () => {
 const cues=['hit','kill','waveClear'].map(k=>synthesize(k,44100));
 assert.ok(cues.every(c=>c?.some(x=>Math.abs(x)>.10)));
 assert.ok(cues[0].length<cues[1].length&&cues[1].length<cues[2].length);
 assert.ok(cues[2].length<44100);
});
