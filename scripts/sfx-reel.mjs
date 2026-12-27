import {writeFile,mkdir} from 'node:fs/promises';
import {synthesize} from '../src/sfx.js';
const rate=36000,length=10.4;
const cues=[
 [0.22,'pistol'],[0.98,'ar'],[1.18,'ar'],[1.95,'scatter'],[2.85,'smg'],[2.96,'smg'],
 [3.75,'rail'],[4.83,'laser'],[5.01,'laser'],[5.68,'sprintStreet'],[5.99,'sprintStreet'],[6.28,'sprintMetal'],
 [7.10,'bossStep'],[7.56,'bossCharge'],[8.30,'enemyLaser'],[8.90,'hurt'],[9.59,'heartbeat']
];
const out=new Float32Array(Math.ceil(rate*length)),chunks=[];
for(const [s,name] of cues){const sound=synthesize(name,rate,617+chunks.length);const start=Math.round(s*rate);chunks.push(sound);
 for(let i=0;i<sound.length;i++)out[start+i]+=sound[i]*.66;
}
const pcm=Buffer.alloc(44+out.length*2);pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);
pcm.writeUInt32LE(rate,24);pcm.writeUInt32LE(rate*2,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);pcm.write('data',36);pcm.writeUInt32LE(out.length*2,40);
for(let i=0;i<out.length;i++)pcm.writeInt16LE(Math.round(Math.tanh(out[i])*32760),44+i*2);
await mkdir('release',{recursive:true});await writeFile('release/Blackout District - Crossfire SFX.wav',pcm);
