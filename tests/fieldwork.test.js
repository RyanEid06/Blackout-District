import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game,seeded} from '../src/sim.js';
import {defaultKeys,normalizeBindings} from '../src/keys.js';
import * as map from '../src/world.js';

test('full shield and health, sensor above both, powers within the armory',()=>{
 const {player}=new Game();assert.deepEqual([player.shield,player.shieldMax,player.hp],[100,100,100]);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const ids=['fieldSensor','shieldValue','hp'].map(id=>html.indexOf('id="'+id+'"'));
 assert.ok(ids[0]>0&&ids[0]<ids[1]&&ids[1]<ids[2]);
 assert.match(html,/<div class="armory"><div id="powersHud"[^>]*><\/div><div id="slots"/);
});
test('tactical map defaults to M without overwriting older bindings that already use M',()=>{
 assert.equal(defaultKeys.map,'KeyM');
 assert.equal(normalizeBindings({forward:'KeyM'}).forward,'KeyM');
 assert.notEqual(normalizeBindings({forward:'KeyM'}).map,'KeyM');
});
test('cover openings allow a ray through the window but block above, below and beside it',()=>{
 assert.ok(map.coverScreens?.length>=2);
 for(const s of map.coverScreens){
  const ray=(x,y)=>map.sight(x,y,s.z-1,x,y,s.z+1);
  assert.equal(ray(s.x,1.58),true);
  assert.equal(ray(s.x,.72),false);
  assert.equal(ray(s.x,2.34),false);
  assert.equal(ray(s.x+s.w*.40,1.58),false);
 }
});
test('caravan has a clear walk-through and both ladder landings are connected',()=>{
 const v=map.caravan;assert.ok(v);
 assert.ok(map.floorLine(v.x-v.w/2-1,v.doorZ,v.x+v.w/2+1,v.doorZ,0,0));
 for(let x=v.x-v.w/2-1;x<v.x+v.w/2+1;x+=.14)assert.ok(map.clearAt(x,v.doorZ,.40,map.world,0));
 const nav=map.navigation(),{bottom,top}=v.ladder;
 const outside={x:bottom.x,z:bottom.z+4,y:0};
 assert.ok(nav(outside,top).some(p=>p.climb===1));
 assert.ok(nav(top,outside).some(p=>p.climb===-1));
});
test('player operates the ladder both ways, and a pursuing drone climbs to a stationary roof player',()=>{
 const g=new Game({random:seeded(13),firstWave:2}),{bottom,top}=map.caravan.ladder;
 g.wait=100;Object.assign(g.player,bottom);
 g.tick(1/60,{use:true});for(let i=0;i<120;i++)g.tick(1/60,{});
 assert.equal(g.player.y,top.y);
 g.tick(1/60,{use:true});for(let i=0;i<120;i++)g.tick(1/60,{});
 assert.equal(g.player.y,bottom.y);
 Object.assign(g.player,top,{x:top.x+4});g.startWave();g.queue=['drone'];g.spawnDelay=100;
 const e=g.spawn('drone',[bottom.x,bottom.z+4]);
 for(let i=0;i<20*60&&g.phase!=='dead';i++)g.tick(1/60,{});
 assert.equal(e.y,top.y);assert.ok(g.player.hp<100);
});

test('authored caravan in a derived collision map still has both ladder interactions and links',()=>{
 const {bottom,top}=map.caravan.ladder, derived=[...map.world];
 assert.equal(map.ladderDirection(bottom,derived),1);
 assert.equal(map.ladderDirection(top,derived),-1);
 const route=map.navigation(derived);
 assert.ok(route({x:bottom.x,z:bottom.z+4,y:0},top).some(p=>p.climb===1));
 assert.ok(route(top,{x:bottom.x,z:bottom.z+4,y:0}).some(p=>p.climb===-1));
});

test('a custom map without the authored caravan has no physical or AI ladder',()=>{
 const {bottom,top}=map.caravan.ladder, custom=[];
 assert.equal(map.ladderDirection(bottom,custom),0);
 assert.equal(map.ladderDirection(top,custom),0);
 assert.ok(map.navigation(custom)(bottom,top).every(p=>!p.climb));
});

test('legacy profiles keep Reload on F and fallback aims when a newer shortcut collides',()=>{
 const legacy=normalizeBindings({reload:'KeyF',inventory:'KeyB'});
 assert.equal(legacy.reload,'KeyF');assert.equal(legacy.inventory,'KeyB');
 assert.notEqual(legacy.fallbackAim,'KeyB');
 assert.notEqual(legacy.mapFloor,'KeyF');
 assert.ok(legacy.mapFloor);
 assert.equal(new Set(Object.values(legacy)).size,Object.keys(legacy).length);
 assert.equal(defaultKeys.mapFloor,'KeyF');
});
