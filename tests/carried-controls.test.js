import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game,powerStatus} from '../src/sim.js';
import {terminal} from '../src/world.js';
import {defaultKeys,changeBinding,normalizeBindings} from '../src/keys.js';
import * as progression from '../src/progression.js';

const atStation=g=>Object.assign(g.player,{x:terminal.x,z:terminal.z+1.55,y:0});
test('Med Surge stacks three, is retained across waves, and can be bought again immediately',()=>{
 const g=new Game({objects:[]});g.credits=10000;atStation(g);
 const cash=g.credits,cost=g.fieldCost('heal');
 for(let i=0;i<3;i++)assert.equal(g.buyPower('heal'),true);
 assert.equal(g.buyPower('heal'),false);assert.equal(g.credits,cash-3*cost);
 for(let i=0;i<5;i++)g.startWave();
 assert.equal(powerStatus(g,'heal'),'ready');assert.equal(g.usePower('heal'),false);
 g.player.shield=27;
 for(let i=0;i<3;i++){g.player.hp=31;assert.equal(g.usePower('heal'),true);assert.equal(g.player.hp,100);assert.equal(g.player.shield,27);}
 g.player.hp=31;assert.equal(g.usePower('heal'),false);
 assert.equal(g.buyPower('heal'),true);assert.equal(g.usePower('heal'),true);
});
test('Cloak and Scan hold unspent stock across waves and respect the once-per-wave activation limit',()=>{
 const g=new Game({objects:[]});g.credits=10000;atStation(g);
 assert.equal(g.buyPower('cloak'),true);assert.equal(g.buyPower('scan'),true);
 g.startWave();g.startWave();g.startWave();
 for(const k of ['cloak','scan']){
  assert.equal(powerStatus(g,k),'ready');assert.equal(g.buyPower(k),false);
  assert.equal(g.usePower(k),true);assert.equal(g.usePower(k),false);
  assert.equal(g.buyPower(k),true);g.clock+=10;
  assert.equal(g.usePower(k),false);
 }
 g.startWave();assert.equal(g.usePower('cloak'),true);assert.equal(g.usePower('scan'),true);
});
test('hotbar cycling skips empty slots, wraps in both directions, and leaves lone weapons alone',()=>{
 const p={slots:['pistol',null,'ar',null,'smg'],gun:'pistol'};
 assert.equal(progression.cycleSlot(p.slots,p.gun,1),3);
 assert.equal(progression.cycleSlot(p.slots,p.gun,-1),5);
 assert.equal(progression.cycleSlot(p.slots,'smg',1),1);
 assert.equal(progression.cycleSlot(p.slots,'ar',-1),1);
 assert.equal(progression.cycleSlot(['pistol',null,null,null,null],'pistol',1),0);
});
test('wheel bindings start enabled, survive old settings, and can be rebound without affecting number keys',()=>{
 assert.equal(normalizeBindings({forward:'ArrowUp'}).nextWeapon,'WheelDown');
 assert.equal(defaultKeys.previousWeapon,'WheelUp');
 const key=changeBinding(defaultKeys,'nextWeapon','BracketRight');
 assert.equal(key.nextWeapon,'BracketRight');assert.equal(key.slot1,'Digit1');
 const reversed=changeBinding(key,'nextWeapon','WheelUp');
 assert.equal(reversed.nextWeapon,'WheelUp');assert.notEqual(reversed.previousWeapon,'WheelUp');
 assert.equal(changeBinding(key,'forward','WheelUp'),null);
 const swap=changeBinding(defaultKeys,'nextWeapon','Digit2');
 assert.equal(swap.nextWeapon,'Digit2');assert.notEqual(swap.slot2,'WheelDown');
 assert.deepEqual(normalizeBindings(JSON.parse(JSON.stringify(swap))),swap);
});
