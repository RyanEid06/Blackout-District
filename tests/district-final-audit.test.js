import test from 'node:test';
import assert from 'node:assert/strict';
import {actorClearance,catwalk,clearAt,elevated,parkourDecks,slide,solidRay,world} from '../src/world.js';

test('every substantial static collider blocks torso-height walking, crouching, and slide sweeps through its short side',()=>{
 const solid=world.filter(o=>o.h-(o.low??0)>.19);
 assert.ok(solid.length>160);
 let probes=0;
 for(const o of solid){
  const alongX=o.w<=o.d;
  // Test identical geometry away from neighbouring solids, so another prop
  // cannot make a pass-through on this particular collider look successful.
  const box={...o,x:0,z:6};
  for(const sign of [-1,1])for(const stance of ['stand','crouch','slide']){
   const r=stance==='slide'?.31:.38,feet=(o.low??0)+.04;
   const side=(alongX?box.w:box.d)/2;
   const start=sign*(side+r+.51),travel=-sign*(side*2+r*2+1.5);
   const p={x:alongX?start:0,z:6+(alongX?0:start),y:feet,stance};
   if(!clearAt(p.x,p.z,r,[box],feet,actorClearance(p)))continue;
   slide(p,alongX?travel:0,alongX?0:travel,r,[box],true);
   const ownSide=sign*(alongX?p.x:p.z-6);
   assert.ok(ownSide>=side-(box.kind==='slab'?.015:.001),JSON.stringify({kind:o.kind,label:o.label,stance,sign,side,ownSide}));
   probes++;
  }
 }
 assert.ok(probes>950,'at least 950 independent collider approach probes');
});

test('the tall faces of every ramp/Overlook segment block lateral bodies and rays in both directions',()=>{
 const a=catwalk;
 const shapes=[...[...elevated,...parkourDecks].flatMap(d=>d.ramps),...[ [a.x0,a.x1,0,a.h],[a.x1,a.x2,a.h,a.h],[a.x2,a.x3,a.h,0] ].map(([x1,x2,y1,y2])=>({x1,x2,y1,y2,z:a.z,d:a.d}))];
 for(const shape of shapes)for(const side of [-1,1]){
  const {x1,x2,y1,y2,z,d}=shape,x=y1<=y2?x1+(x2-x1)*.82:x1+(x2-x1)*.18;
  const verge=z+side*d/2,originZ=verge+side*.66,time=solidRay({x,y:1,z:originZ},{x:0,y:0,z:-side},1.14,[]);
  assert.ok(Math.abs(time-.66)<.02,JSON.stringify({shape,side,time}));
  for(const stance of ['stand','crouch','slide']){
   const r=stance==='slide'?.31:.38,p={x,z:originZ,y:0,stance};
   slide(p,0,-side*1.7,r,[]);
   assert.ok((p.z-verge)*side>=r-.015,JSON.stringify({shape,side,stance}));
  }
 }
});
