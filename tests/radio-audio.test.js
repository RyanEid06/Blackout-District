import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {radioLines} from '../src/soundscape.js';
const manifest=JSON.parse(readFileSync(new URL('../src/radio/manifest.json',import.meta.url)));
test('offline prerecorded radio covers every authored line and exact caption text',()=>{
 assert.deepEqual(Object.keys(manifest).sort(),Object.keys(radioLines).sort());
 for(const [id,clip] of Object.entries(manifest)){
  assert.equal(clip.text,radioLines[id].text);
  const bytes=readFileSync(new URL('../src/radio/'+id+'.mp3',import.meta.url));
  assert.equal(bytes.length,clip.bytes);
  assert(clip.duration>=2&&clip.duration<=5);
  assert(bytes.length>=10000);
 }
});
