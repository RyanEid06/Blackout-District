import test from 'node:test';
import assert from 'node:assert/strict';
import {crackLayout, wreckVariant, ashPosition} from '../src/disaster-layout.js';

test('crack branches are inset and finite, and never create movement geometry',()=>{
 const result=crackLayout();
 assert(result.length>=4);
 assert.deepEqual(result,crackLayout());
 for(const branch of result) for(const [x,z,w] of branch){
  assert([x,z,w].every(Number.isFinite));
  assert(x>=9&&x<=21&&z>=-8&&z<=-1&&w>0&&w<1.3);
 }
});
test('wreck selection covers three silhouettes with dedicated fire wreck',()=>{
 assert.equal(wreckVariant(18,-5),'BurnedInterceptor');
 assert.equal(new Set([[-8,-22],[7,12],[-14,6],[18,-5],[1,-25],[-3,25],[24,9]].map(([x,z])=>wreckVariant(x,z))).size,3);
});
test('ash descends and wraps without leaving the local weather volume',()=>{
 const a=ashPosition(1,0,3,4),b=ashPosition(1,.1,3,4);
 assert(b[1]<a[1]);
 for(let i=0;i<44;i++) for(const t of [0,1,100]){
  const [x,y,z]=ashPosition(i,t,3,4);
  assert(Math.abs(x-3)<20&&Math.abs(z-4)<20&&y>=0&&y<=8);
 }
});

import * as T from 'three';
import {disasterSky} from '../src/disaster-sky.js';
test('sky dome stays centered on camera at distant district edges so far plane cannot cut a hole',()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.036,145),dome=disasterSky(scene);
 cam.position.set(39,5,-39);dome.onBeforeRender(null,scene,cam);
 assert(dome.position.distanceTo(cam.position)<.001);assert(dome.geometry.parameters.radius<cam.far);
});
