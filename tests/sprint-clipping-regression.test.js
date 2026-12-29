import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/sim.js';
import * as map from '../src/world.js';

test('sprint stays exhausted until released, instead of flickering every frame',()=>{
 const g=new Game({objects:[]}),p=g.player;
 let started=false,exhausted=false;
 for(let i=0;i<600;i++){
  g.movePlayer(1/60,{forward:1,sprint:true});
  if(p.stance==='sprint'){assert(!exhausted,'sprint restarted without releasing');started=true;}
  else if(started)exhausted=true;
 }
 assert(started&&exhausted);
 g.movePlayer(1/60,{});
 g.movePlayer(1/60,{forward:1,sprint:true});
 assert.equal(p.stance,'sprint');
});

test('each tall ramp side keeps the entire mover outside the wedge',()=>{
 for(const deck of [...map.elevated,...map.parkourDecks])for(const ramp of deck.ramps)for(const side of [-1,1]){
  const x=ramp.y1>ramp.y2?ramp.x1+.85:ramp.x2-.85,z=ramp.z+side*(ramp.d/2+.62);
  const p={x,z,y:0,stance:'sprint'};
  // Test the ramp geometry independently of any adjacent scenery.
  for(let i=0;i<45;i++)map.slide(p,0,-side*.14,.38,[]);
  assert.ok(side*(p.z-ramp.z)>=ramp.d/2+.32,deck.id+' '+side+' hull pushed into ramp');
 }
});

test('jumping alongside a slab sweeps body and clamps bobbed camera near plane',()=>{
 const slab={x:0,z:6,w:3,d:3,low:2.02,h:2.24,kind:'slab'},g=new Game({objects:[slab]});
 const p=g.player;Object.assign(p,{x:1.67,z:6,y:0});
 g.movePlayer(1/60,{jump:true});let top=0;
 for(let k=0;k<100;k++){g.movePlayer(1/60,{});top=Math.max(top,p.y+1.68);}
 assert.ok(top<=slab.low,'head entered overhang');
 assert.ok(map.safeEyeHeight({...p,x:1.55,y:.34,eye:1.66},.025,[slab],.095)<=slab.low-.095);
});
import {defaultKeys,normalizeBindings,changeBinding} from '../src/keys.js';
test('keyboard sprint is inherited from double-tap forward, not a separate binding',()=>{
 assert(!Object.hasOwn(defaultKeys,'sprint'));
 const bound=normalizeBindings({forward:'ArrowUp',sprint:'KeyM'});
 assert.equal(bound.forward,'ArrowUp');assert.equal(bound.map,'KeyM');
 assert(!Object.hasOwn(bound,'sprint'));
 assert.equal(changeBinding(bound,'sprint','ShiftLeft'),null);
});
test('a slide ending under a low ceiling allows crawling out instead of trapping the player',()=>{
 const slab={x:0,z:6,w:2,d:2,low:.98,h:1.2,kind:'slab'},g=new Game({objects:[slab]}),p=g.player;
 Object.assign(p,{x:0,z:6,y:0,onGround:true,yaw:0,stance:'slide',eye:.69,slide:0});
 for(let t=0;t<100;t++)g.movePlayer(1/60,{forward:1});
 assert(p.z<4.5);
 assert.equal(p.stance,'stand');
});

test('landing near the raised catwalk after an angled Relay leap never snaps back to the old ramp',()=>{
 const g=new Game(),p=g.player;Object.assign(p,{x:5.45+7.8*.7,y:3.35*.3,z:-4.2-(2.225-.13),yaw:.7,onGround:true,stamina:100});
 for(let t=0;t<105;t++){const old={x:p.x,z:p.z};g.movePlayer(1/60,{forward:1,sprint:true,jump:t===8,crouch:t>40&&t<70});assert(Math.hypot(p.x-old.x,p.z-old.z)<.45,'unexpected displacement at step '+t);}
});
