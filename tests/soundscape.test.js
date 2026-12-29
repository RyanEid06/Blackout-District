import test from 'node:test';
import assert from 'node:assert/strict';
import {acoustics,audioScene,spatialCue,ambientBuffer,radioLines} from '../src/soundscape.js';

test('the same sound uses different reflection budgets outdoors, indoors, and under Metro',()=>{
 for(const key of ['street','interior','metro','roof','gridworks'])assert.ok(acoustics[key]);
 assert.ok(acoustics.street.send<acoustics.interior.send);
 assert.ok(acoustics.metro.delay>acoustics.interior.delay);
 const room={style:'metro',x:0,z:0,w:10,d:12,h:5};
 assert.equal(audioScene({x:1,y:0,z:1},[room],[]),'metro');
 assert.equal(audioScene({x:1,y:6,z:1},[room],[]),'roof');
 assert.equal(audioScene({x:30,y:0,z:30},[room],[]),'street');
 assert.equal(audioScene({x:34,y:0,z:4},[],[{x:34,z:4,w:13,d:13,h:4.3,label:'GRIDWORKS'}]),'gridworks');
});
test('occlusion preserves directional and elevated critical audio instead of silencing it',()=>{
 const player={x:0,y:0,z:0,yaw:0},source={x:8,y:4,z:6};
 const clear=spatialCue(player,source,true),blocked=spatialCue(player,source,false);
 assert.ok(clear.pan>0&&clear.above);
 assert.ok(blocked.cutoff<clear.cutoff&&blocked.gain<clear.gain&&blocked.gain>.01);
});
test('loop beds are deterministic, quiet, nonconstant and have an inaudible wrap boundary',()=>{
 for(const k of ['rain','roof','grid','score']){
  const out=ambientBuffer(k,4000);
  assert.deepEqual(out,ambientBuffer(k,4000));
  assert.equal(out[0],0);
  assert.ok(Math.abs(out.at(-1))<.001);
  assert.ok(out.some(x=>Math.abs(x)>.007)&&out.every(x=>Number.isFinite(x)&&Math.abs(x)<.65));
 }
 assert.ok(radioLines.boss.text.includes('Colossus'));
});
