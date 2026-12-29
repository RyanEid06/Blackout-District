import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/sim.js';
import { kitePose, kiteReloadCues } from '../src/kite-motion.js';

test('Kite settles centered on the authored sight line and has bounded recovery',()=>{
 const sample=(extra={})=>kitePose({clock:2,drawAt:0,shotAt:-Infinity,aim:1,...extra});
 const rest=sample();
 assert.deepEqual(rest.rotation,[0,0,0]);
 assert.equal(rest.position[0],0);
 assert.ok(Math.abs(rest.position[1]+.218*rest.scale)<1e-9);
 assert.ok(sample({shotAt:1.976}).position[2]>rest.position[2]);
 assert.deepEqual(sample({shotAt:1.7}),rest);
 assert.ok(sample({drawAt:1.94}).position[1]<rest.position[1]);
 assert.deepEqual(sample({reduced:true,shotAt:1.976,drawAt:1.94}),rest);
});

test('Kite reload hand and visible kit insert share the same pull and seat timing',()=>{
 const sample=reload=>kitePose({clock:2,drawAt:0,shotAt:-Infinity,aim:0,reload});
 assert.equal(sample(null).hand,0);
 assert.equal(sample(.43).hand,1);
 assert.ok(sample(.43).insert>.15);
 assert.equal(sample(.94).insert,0);
 assert.ok(sample(.94).hand<.4);
 assert.deepEqual(kiteReloadCues(0,.50),['kitePull']);
 assert.deepEqual(kiteReloadCues(.50,.9),['kiteSeat']);
 assert.deepEqual(kiteReloadCues(.9,1),[]);
});

test('Kite cues follow gameplay progress and only completion transfers ammo',()=>{
 const game=new Game(), p=game.player, a=p.kit.pistol;
 a.mag=8;const stock=a.stock;
 assert.equal(game.reload(),true);
 assert.deepEqual(game.drain().map(e=>[e.kind,e.weapon]),[['reload','pistol']]);
 game.tick(p.reloadTotal*.6);
 assert.equal(a.mag,8);assert.equal(a.stock,stock);
 assert.deepEqual(game.drain().filter(e=>e.kind==='kitePull').map(e=>e.weapon),['pistol']);
 game.tick(p.reloadTotal*.3);
 assert.equal(a.mag,8);
 assert.deepEqual(game.drain().filter(e=>e.kind==='kiteSeat').map(e=>e.weapon),['pistol']);
 game.tick(p.reloadTotal*.2);
 assert.equal(a.mag,14);assert.equal(a.stock,stock-6);
 assert.deepEqual(game.drain().filter(e=>e.kind==='loaded').map(e=>[e.weapon,e.manual]),[['pistol',true]]);
});

test('Switching off Kite cancels manual reload; upgrades scale cue timing',()=>{
 const game=new Game(), p=game.player;
 p.kit.pistol.mag=3;p.kit.pistol.handling=10;
 game.obtain('smg');
 assert.ok(game.reloadTime()<1.18);
 assert.equal(game.reload(),true);game.drain();
 game.tick(p.reloadTotal*.24);game.drain();
 game.switch('smg');game.tick(.85);
 assert.equal(p.kit.pistol.mag,3);
 assert.ok(!game.drain().some(e=>['kitePull','kiteSeat','loaded'].includes(e.kind)));
});
