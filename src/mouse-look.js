// Reject pointer-lock recentering spikes and cap single-event angular jumps.
export function mouseLookDelta(x,y,sensitivity,sinceCapture=Infinity){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(sensitivity))return [0,0];
 if(sinceCapture<120&&Math.hypot(x,y)>180)return [0,0];
 const cap=v=>Math.max(-.65,Math.min(.65,v));
 return [cap(x*.00235*sensitivity),cap(y*.00215*sensitivity)];
}
