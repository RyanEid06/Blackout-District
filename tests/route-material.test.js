import test from 'node:test';
import assert from 'node:assert/strict';
import {wetSurface,routePools} from '../src/route-art-data.js';

test('wet asphalt is deterministic and includes dark, smooth puddles and coarser dry areas',()=>{
 const samples=[];
 for(let y=0;y<96;y++)for(let x=0;x<96;x++)samples.push(wetSurface(x,y));
 assert.deepEqual(wetSurface(9,8),wetSurface(9,8));
 assert.ok(Math.min(...samples.map(s=>s.rough))<.33);
 assert.ok(Math.max(...samples.map(s=>s.rough))>.65);
 assert.ok(samples.every(s=>s.rough>=.2&&s.rough<=.95&&s.bump>=0&&s.bump<=1));
});
test('route lighting covers all three connected sites within a small fixed render budget',()=>{
 assert.deepEqual([...new Set(routePools.map(s=>s.site))],['Town Square','Switchyard','Gridworks']);
 assert.ok(routePools.length<=9);
 for(const p of routePools)assert.ok(p.w>0&&p.d>0&&p.opacity>0&&p.opacity<=.4);
});
