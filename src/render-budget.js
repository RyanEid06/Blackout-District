export const renderProfiles=Object.freeze(Object.fromEntries(Object.entries({
 low:{height:540,dpr:1, rain:90,puddles:1,fx:28,ambientParticles:24,ash:8,flames:2,smoke:0,streetLights:0},
 balanced:{height:720,dpr:1, rain:200,puddles:2,fx:60,ambientParticles:48,ash:24,flames:3,smoke:2,streetLights:0},
 high:{height:1080,dpr:1.65, rain:560,puddles:3,fx:104,ambientParticles:75,ash:44,flames:4,smoke:3,streetLights:7},
}).map(([key,v])=>[key,Object.freeze(v)])));
export const renderProfile=key=>Object.hasOwn(renderProfiles,key)?renderProfiles[key]:renderProfiles.balanced;
export function pixelRatioFor(key,height,dpr){
 const p=renderProfile(key);
 return Math.min(p.dpr,Math.max(.1,dpr),p.height/Math.max(1,height),key==='low'?.75:Infinity);
}
export function frameStats(frames){
 const sorted=frames.filter(x=>x>0&&Number.isFinite(x)).sort((a,b)=>a-b);
 if(!sorted.length)return null;
 const round=n=>Math.round(n*100)/100;
 return {
  samples:sorted.length,
  fps:round(sorted.length*1000/sorted.reduce((a,b)=>a+b,0)),
  p50:round(sorted[Math.ceil(sorted.length*.50)-1]),
  p95:round(sorted[Math.ceil(sorted.length*.95)-1]),
  long:sorted.filter(t=>t>16.67).length,
 };
}
