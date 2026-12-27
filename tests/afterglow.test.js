import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/sim.js';
import {normalizePreset,dropRank,bodyLimit,bodySeconds} from '../src/afterglow.js';
test('preset is validated, deduplicated, and does not grant a gun or ammo',()=>{
 const preset=[null,'pistol','group:AR','scar','scar'];
 assert.deepEqual(normalizePreset(preset),[null,'pistol','group:AR','scar',null]);
 const g=new Game({preset});
 assert.deepEqual(Object.keys(g.player.kit),['pistol']);assert.equal(g.player.slots[1],'pistol');
 assert.ok(g.obtain('scar'));assert.equal(g.player.slots[3],'scar');
 assert.ok(g.obtain('ar'));assert.equal(g.player.slots[2],'ar');
});
test('reserved slots are honored when the temporary starter is displaced',()=>{
 const g=new Game({preset:['group:SMG','group:Shotgun','group:AR','group:Sniper','group:RPG']});
 assert.equal(g.player.slots[0],'pistol');g.obtain('smg');assert.equal(g.player.slots[0],'smg');assert.equal(g.player.gun,'smg');assert.ok(g.player.kit.pistol);
});
test('ground pickup needs proximity, carries rarity rank into the picked slot, and does not respawn',()=>{
 const g=new Game({preset:[null,'group:SMG']});g.wave=9;
 const d=g.dropWeapon({x:4,y:0,z:8},'smg2',4);assert.ok(d);assert.equal(g.use(),false);
 Object.assign(g.player,{x:4,y:0,z:8});assert.equal(g.use(),true);
 assert.equal(g.player.kit.smg2.damage,4);assert.equal(g.player.slots[1],'smg2');
 assert.equal(g.use(),false);assert.equal(g.dropWeapon(g.player,'smg2',4),null);
 assert.equal(dropRank(2,.01),0);assert.equal(dropRank(20,.01),10);
});
test('defeated enemy leaves a non-living body, fades from state, and cannot drop duplicate credit',()=>{
 const g=new Game({objects:[]});
 const e=g.spawn('stalker',[0,2]);assert.equal(g.hit(e,1000),true);assert.equal(g.hit(e,1000),false);
 assert.equal(g.enemies.length,0);assert.equal(g.bodies.length,1);assert.equal(g.bodies[0].kind,'stalker');
 for(let i=0;i<bodyLimit+2;i++){const e=g.spawn('drone',[1,2]);g.hit(e,1000);}
 assert.equal(g.bodies.length,bodyLimit);g.tick(bodySeconds+1);assert.equal(g.bodies.length,0);
});
test('all Blender weapon enamels are unique and signature models have distinct silhouette proportions',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {weapons}=await import('../src/loadout.js');
 const manifest=JSON.parse(await readFile(new URL('../blender/armory-manifest.json',import.meta.url)));
 const colors=new Set();
 for(const k of Object.keys(weapons)){
  const bytes=await readFile(new URL('../src/models/armory/'+k+'.glb',import.meta.url));
  const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
  const enamel=json.materials.find(m=>m.name.endsWith(' enamel')&&!m.name.endsWith('deep enamel')).pbrMetallicRoughness.baseColorFactor;
  assert.equal(enamel.length,4);assert.ok(Math.max(...enamel.slice(0,3))-Math.min(...enamel.slice(0,3))>.24,k);
  colors.add(enamel.join(','));
 }
 assert.equal(colors.size,27);
 const span=(k,axis)=>manifest.weapons[k].bounds.max[axis]-manifest.weapons[k].bounds.min[axis];
 assert.ok(span('laser',0)>span('ar',0)*1.2,'Solaris open triple-prong silhouette');
 assert.ok(span('rail3',2)>span('rail',2)*1.12,'Monolith is visibly longer');
 assert.ok(span('rpg2',0)>span('rpg',0)*1.1,'Aftershock stabilizer fins');
});
