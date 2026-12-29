import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,weapons} from '../src/sim.js';
import {intermissionSave,restoreIntermission,finishUnlocks,runKey,afterAction} from '../src/progress-state.js';

test('intermission restore keeps exact seed continuation, stage, kit, ammo and position',()=>{
 const g=new Game({run:'challenge',difficulty:'scout',seed:'coast-7'}),p=g.player;
 g.wave=2;g.clock=135;g.wait=14;g.credits=960;g.obtain('smg');g.switch('smg');
 g.player.kit.smg.mag=19;g.player.kit.smg.attachment='stabilizer';
 g.random();g.random();
 const save=intermissionSave(g);
 assert.ok(save);assert.equal(save.v,1);
 const h=restoreIntermission(Game,JSON.parse(JSON.stringify(save)));
 assert.ok(h);assert.equal(h.run.id,'challenge');assert.equal(h.wave,2);assert.equal(h.wait,14);assert.equal(h.credits,960);
 assert.equal(h.player.gun,'smg');assert.equal(h.player.kit.smg.mag,19);
 assert.equal(h.player.kit.smg.attachment,'stabilizer');
 assert.equal(h.random(),g.random());
 assert.deepEqual([h.player.x,h.player.z],[p.x,p.z]);
 g.phase='fight';assert.equal(intermissionSave(g),null);
 assert.equal(restoreIntermission(Game,{v:58}),null);
});
test('rewards unlock only at authored thresholds and record categories are separate',()=>{
 assert.deepEqual(finishUnlocks(9),['standard']);
 assert.deepEqual(finishUnlocks(25),['standard','circuit','copper']);
 assert.notEqual(runKey(new Game()),runKey(new Game({run:'challenge',seed:'a'})));
});
test('attachments have explicit opposite stats without changing the stock article',()=>{
 const g=new Game();g.credits=300;Object.assign(g.player,{x:12,z:7});g.player.kit.pistol.mag=8;
 const base=g.reloadTime();
 assert.ok(g.installAttachment('pistol','quickLatch'));
 assert.equal(g.credits,25);assert.ok(g.reloadTime()<base);
 assert.equal(weapons.pistol.reload,1.18);assert.equal(g.installAttachment('pistol','stabilizer'),false);
});
test('after-action excludes launchers from direct-fire accuracy and handles empty runs',()=>{
 const g=new Game();
 assert.equal(afterAction(g).accuracy,null);
 g.fire();assert.equal(afterAction(g).accuracy,0);
 assert.equal(afterAction(g).directShots,1);
});

test('checkpoint resumes active perk, tier-four scan, and only the unfinished reload',()=>{
 const g=new Game({run:'challenge',seed:'quiet-break'}),p=g.player;
 g.wave=2;g.wait=29;g.clock=110;g.powerTier=4;g.credits=825;
 p.kit.pistol.mag=10;p.kit.pistol.attachment='quickLatch';const reserve=p.kit.pistol.stock;
 assert.ok(g.collectPerk('guard'));p.powers.scan.bought=3;assert.ok(g.usePower('scan'));
 assert.ok(g.reload());g.tick(.25,{});
 assert.deepEqual(g.drain().filter(e=>['kitePull','kiteSeat'].includes(e.kind)).map(e=>e.kind),['kitePull']);
 const h=restoreIntermission(Game,intermissionSave(g));assert.ok(h);
 assert.equal(h.clock,g.clock);assert.equal(h.credits,g.credits);assert.deepEqual(h.player.perk,p.perk);
 assert.deepEqual(h.player.powers.scan,p.powers.scan);assert.equal(h.player.reload,p.reload);
 assert.equal(h.player.reloadTotal,p.reloadTotal);assert.equal(h.player.kit.pistol.stock,reserve);
 assert.equal(h.random(),g.random());assert.deepEqual([h.player.x,h.player.z],[p.x,p.z]);
 for(let i=0;i<240;i++)h.tick(1/120,{});
 assert.equal(h.player.kit.pistol.mag,weapons.pistol.mag);
 assert.equal(h.player.kit.pistol.stock,reserve-(weapons.pistol.mag-10));
 const events=h.drain();assert.equal(events.filter(e=>e.kind==='loaded').length,1);
 assert.deepEqual(events.filter(e=>['kitePull','kiteSeat'].includes(e.kind)).map(e=>e.kind),['kiteSeat']);
 for(let i=0;i<1000;i++)h.tick(1/120,{});
 assert.equal(h.perk('guard'),false);assert.equal(h.power('scan'),false);
});

test('expired and malformed transient state is ignored without changing old version-one saves',()=>{
 const g=new Game();g.wave=2;g.clock=80;const raw=intermissionSave(g);
 const old=restoreIntermission(Game,raw);assert.ok(old);assert.equal(old.player.reload,0);
 raw.p.perk={kind:'guard',until:79};raw.p.reload=.9;raw.p.reloadTotal=.4;
 const expired=restoreIntermission(Game,raw);
 assert.equal(expired.perk('guard'),false);assert.equal(expired.player.reload,0);
 raw.p.perk={kind:'bogus',until:81};raw.p.reload=.2;raw.p.reloadTotal=1;
 const full=restoreIntermission(Game,raw);
 assert.equal(full.player.perk,undefined);assert.equal(full.player.reload,0);
});
