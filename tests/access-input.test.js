import test from 'node:test';
import assert from 'node:assert/strict';
import {radialStick,padButtons,edgeSet,bindPad,defaults} from '../src/gamepad.js';
import {mapFloor,showMapObject} from '../src/hud-options.js';

test('controller dead zone is radial, bounded and reaches full stick magnitude',()=>{
 assert.deepEqual(radialStick(.06,.06,.16,1),[0,0]);
 assert.deepEqual(radialStick(1,0,.16,1),[1,0]);
 const cross=radialStick(1,1,.16,1.4);
 assert.ok(Math.abs(Math.hypot(...cross)-1)<.0001);
});
test('controller edges cannot repeat until release and collisions swap remapped controls',()=>{
 const before=padButtons([{pressed:false},{value:0}]),next=padButtons([{pressed:true},{value:.7}]);
 assert.deepEqual([...edgeSet(before,next)],[0,1]);
 assert.deepEqual([...edgeSet(next,next)],[]);
 const binds=bindPad(defaults,'reload',defaults.jump);
 assert.equal(binds.reload,defaults.jump);assert.equal(binds.jump,defaults.reload);
});
test('map floor labels and geometry filtering distinguish levels without hiding undecorated ground',()=>{
 assert.equal(mapFloor(0),'Street');
 assert.equal(mapFloor(3.35),'Upper');
 assert.equal(showMapObject({low:0,h:2.7},'upper'),false);
 assert.equal(showMapObject({low:3.35,h:6.2},'ground'),false);
 assert.equal(showMapObject({low:3.35,h:6.2},'all'),true);
});
