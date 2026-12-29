import test from 'node:test';
import assert from 'node:assert/strict';
import {mapPlaces} from '../src/radar.js';
import {world,elevated} from '../src/world.js';

test('map gives the real Gridworks and Armory signs the same labels',()=>{
 assert.equal(mapPlaces.find(x=>x.x===34&&x.z===4)?.short,'GRIDWORKS');
 assert.equal(mapPlaces.find(x=>x.x===12&&x.z===7)?.short,'ARMORY');
});
test('junction graphics stand beside both existing Relay mouths and are presentation only',async()=>{
 const {openingMarks}=await import('../src/route-art-data.js');
 assert.ok(openingMarks.every(m=>!world.includes(m)));
 for(const ramp of elevated.find(d=>d.id==='relay').ramps){
  const x=ramp.y1<ramp.y2?ramp.x1:ramp.x2;
  assert.ok(openingMarks.some(m=>m.text.includes('BALCONY')&&Math.abs(m.x-x)<.5&&Math.abs(m.z-ramp.z)>ramp.d/2));
 }
 assert.ok(openingMarks.some(m=>m.text.includes('ARMORY')&&m.x<9));
 assert.ok(openingMarks.some(m=>m.text==='GRIDWORKS'&&m.x<27.5));
});
test('car fire is attached to the hood rather than centered on its roof',async()=>{
 const {carFire}=await import('../src/route-art-data.js');
 const o=world.find(o=>o.kind==='car'&&o.x===18&&o.z===-5);
 assert.ok(o);assert.ok(carFire.x<o.x-1);assert.equal(carFire.z,o.z);
 assert.ok(Math.abs(carFire.y-1.29*.82)<.022);
});
test('Volt tip waits for an affordable break and uses the active map prompt',async()=>{
 const {voltGuidance}=await import('../src/opening-cues.js');
 const g={run:{id:'survival'},phase:'fight',wave:1,credits:549,player:{kit:{pistol:{}}}};
 assert.equal(voltGuidance(g,'N'),null);
 g.phase='break';assert.match(voltGuidance(g,'N'),/Press N.*ARMORY/);
 g.credits=349;assert.equal(voltGuidance(g,'N'),null);
 g.credits=549;g.player.kit.smg={};assert.equal(voltGuidance(g,'N'),null);
});
test('arrival cue uses actual sector and staging duration, without a charge sound',async()=>{
 const {colossusEntryCue,colossusSound}=await import('../src/opening-cues.js');
 const entry={kind:'bossEntry',sector:'e',enemy:{entranceUntil:12}};
 assert.deepEqual(colossusEntryCue(entry,11),{text:'COLOSSUS ENTRY',sector:'EAST APPROACH',seconds:1});
 assert.equal(colossusSound('bossEntry'),null);
 assert.equal(colossusSound('bossPhase'),null);
 assert.equal(colossusSound('bossCharge'),'bossCharge');
});
