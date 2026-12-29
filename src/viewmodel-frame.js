import {Box3,Matrix4} from 'three';

const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));
const mix=(a,b,t)=>a+(b-a)*t;

// Fit the authored mesh and shared hands in camera space, not by weapon
// family guesses. Long stocks, tall receivers and wide launcher tubes all
// have different bounds. This is presentation only; aim and hit rays are unchanged.
export function makeViewFramer(){
 const rotated=new Box3(),rotation=new Matrix4();
 return function frame(rig,bounds,camera,aim){
  const a=clamp(aim,0,1);
  rotation.makeRotationFromEuler(rig.rotation);
  rotated.copy(bounds).applyMatrix4(rotation);
  const halfY=Math.tan(camera.fov*Math.PI/360),halfX=halfY*camera.aspect;
  const depth=mix(.63,.70,a);
  const scale=Math.min(mix(.86,.69,a),depth*halfX*mix(.82,.58,a)/Math.max(.01,rotated.max.x-rotated.min.x),
   depth*halfY*mix(1.46,1.12,a)/Math.max(.01,rotated.max.y-rotated.min.y));
  // Preserve reload and lowered poses. The highest point of a relaxed gun
  // stays below the crosshair in both hip and ADS; no opaque stock can cover it.
  const near=Math.max(depth,-rig.position.z-rotated.max.z*scale);
  rig.scale.setScalar(scale);
  rig.position.z=-near-rotated.max.z*scale;
  rig.position.y=Math.min(rig.position.y,-rotated.max.y*scale-near*halfY*mix(.11,.15,a));
 };
}
