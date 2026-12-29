import test from 'node:test';
import assert from 'node:assert/strict';
import {renderProfiles,renderProfile,pixelRatioFor,frameStats} from '../src/render-budget.js';

test('720p Balanced target keeps native 720p, independent of display scale',()=>{
 assert.equal(pixelRatioFor('balanced',720,2),1);
 assert.equal(pixelRatioFor('balanced',1080,1),2/3);
 assert.equal(pixelRatioFor('balanced',480,1),1);
 assert.equal(pixelRatioFor('invalid',1440,2),.5);
 assert.equal(renderProfile('invalid'),renderProfiles.balanced);
});
test('presets bound scene work separately from resolution',()=>{
 for(const key of ['rain','puddles','fx','ambientParticles','ash','flames','smoke','streetLights']){
  assert.ok(renderProfiles.low[key]<renderProfiles.high[key],key);
  assert.ok(renderProfiles.low[key]<=renderProfiles.balanced[key],key);
  assert.ok(renderProfiles.balanced[key]<=renderProfiles.high[key],key);
 }
 assert.ok(renderProfiles.low.fx>=12);
});
test('frame summary reports mean, p95 and frames over budget using finite intervals only',()=>{
 assert.deepEqual(frameStats([10,12,16,20,40,NaN,0,-1]),{samples:5,fps:51.02,p50:16,p95:40,long:2});
 assert.equal(frameStats([]),null);
});
