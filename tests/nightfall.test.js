import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game,seeded,wavePlan,powerStatus} from '../src/sim.js';
import {terminal} from '../src/world.js';
import {defaultKeys,normalizeBindings,changeBinding} from '../src/keys.js';
const tick=(g,sec)=>{for(let i=0;i<Math.round(sec*60);i++)g.tick(1/60);};
const shop=g=>{Object.assign(g.player,{x:terminal.x,z:terminal.z+1.55,y:0});g.credits=3000;};
test('field systems bought in intermission target the next wave and cannot be bought or used twice',()=>{
 const g=new Game({random:seeded()});g.credits=3000;assert.equal(g.buyPower('scan'),false);
 shop(g);assert.ok(g.buyPower('scan'));assert.equal(powerStatus(g,'scan'),'ready');assert.equal(g.buyPower('scan'),false);
 g.startWave();g.queue=['drone'];g.spawnDelay=120;
 assert.ok(g.usePower('scan'));assert.ok(g.power('scan'));assert.equal(g.usePower('scan'),false);
 tick(g,6.02);assert.equal(g.power('scan'),false);assert.equal(powerStatus(g,'scan'),'used');
 g.queue=[];g.tick(.01);assert.equal(g.phase,'break');assert.equal(powerStatus(g,'scan'),'unbought');assert.ok(g.buyPower('scan'));
});
test('med restores health only, while ranged damage depletes shield before health',()=>{
 const g=new Game();shop(g);assert.ok(g.buyPower('heal'));
 g.damage(18,{kind:'ranged'},true);assert.equal(g.player.shield,82);assert.equal(g.player.hp,100);assert.equal(g.usePower('heal'),false);
 g.damage(25,{kind:'drone'});assert.equal(g.player.hp,75);assert.equal(g.player.shield,82);
 assert.ok(g.usePower('heal'));assert.equal(g.player.hp,100);assert.equal(g.player.shield,82);
 g.damage(96,{kind:'ranged'},true);assert.equal(g.player.shield,0);assert.equal(g.player.hp,86);
 assert.equal(g.usePower('heal'),false);
});
test('four-second cloak disables target acquisition but not incoming damage from an existing shot',()=>{
 const g=new Game({objects:[],random:seeded(555),firstWave:3});shop(g);
 assert.ok(g.buyPower('cloak'));g.startWave();g.queue=['drone'];g.spawnDelay=100;
 Object.assign(g.player,{x:0,y:0,z:6});g.tick(.01);
 const bot=g.spawn('ranged',[0,-7]);bot.attack=0;bot.wind=.14;
 assert.ok(g.usePower('cloak'));
 g.bolts.push({id:500,x:0,y:1,z:4.9,vx:0,vy:0,vz:21,life:1,kind:'ranged'});
 tick(g,.24);assert.equal(bot.burst,0);assert.ok(g.player.shield<g.player.shieldMax);
 assert.equal(g.drain().filter(x=>x.kind==='rangedShot').length,0);
 tick(g,3.74);assert.equal(g.power('cloak'),true);
 tick(g,.05);assert.equal(g.power('cloak'),false);assert.equal(powerStatus(g,'cloak'),'used');
});
test('late rounds deploy more ranged bots and ranged bursts actually drain the shield',()=>{
 const early=wavePlan(2).filter(k=>k==='ranged').length,late=wavePlan(18).filter(k=>k==='ranged').length;
 assert.ok(early>=1);assert.ok(late>=early+9);assert.ok(wavePlan(40).length>wavePlan(12).length);
 const g=new Game({objects:[],firstWave:9,random:seeded(42)});
 g.startWave();g.queue=['drone'];g.spawnDelay=100;
 const e=g.spawn('ranged',[0,-10]);e.attack=0;tick(g,2.6);
 assert.ok(g.drain().filter(x=>x.kind==='rangedShot').length>=2);assert.ok(g.player.shield<g.player.shieldMax);
});
test('custom key swap stays unique, is persisted as codes, and reserves Escape',()=>{
 const original=normalizeBindings(null);assert.equal(original.inventory,'KeyE');
 const next=changeBinding(original,'jump','KeyH');
 assert.equal(next.jump,'KeyH');assert.equal(next.heal,'Space');
 assert.deepEqual(normalizeBindings(JSON.parse(JSON.stringify(next))),next);
 assert.equal(changeBinding(next,'jump','Escape'),null);assert.deepEqual(normalizeBindings({...next,jump:'KeyD'}),defaultKeys);
});

test('contextual E survives old default bindings, custom remaps and unrelated conflicts',()=>{
 const original=normalizeBindings(null);assert.equal(original.inventory,original.use);
 assert.equal(normalizeBindings({use:'KeyE',inventory:'KeyI'}).inventory,'KeyE');
 assert.deepEqual(normalizeBindings(original),original);
 const separated=changeBinding(original,'inventory','KeyO');assert.equal(separated.use,'KeyE');assert.equal(separated.inventory,'KeyO');
 assert.deepEqual(changeBinding(separated,'inventory','KeyE'),original);
 const conflict=changeBinding(original,'jump','KeyE');assert.equal(conflict.jump,'KeyE');assert.notEqual(conflict.use,'KeyE');assert.notEqual(conflict.inventory,'KeyE');assert.deepEqual(normalizeBindings(conflict),conflict);
});
