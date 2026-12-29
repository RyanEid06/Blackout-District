import kitData from './district-kit/district-kit.glb?inline';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import { Group } from 'three';

let source;
export async function loadDistrictKit(){
 try{
  const payload=kitData.slice(kitData.indexOf(',')+1),bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));
  source=(await new GLTFLoader().parseAsync(bytes.buffer,'')).scene;
  return placements.every(([id])=>source.getObjectByName(id));
 }catch(error){console.warn('Optional district detail kit could not load:',error.message);return false;}
}
// Facade-mounted decorative pieces. Keep all ground routes and door geometry
// in world.js unchanged. Positions use the same world coordinates as colliders.
export const placements=Object.freeze([
 ['Storefront','Relay dispatch counter',-3.85,0,-.31,0,1],
 ['DamagedFacade','Relay emergency conduit',4.20,1.12,-.31,0,.86],
 ['UtilityBox','Metro west service cabinet',-31.95,.38,23.3,Math.PI/2,.82],
 ['ServiceVent','Metro exterior exhaust',-27.7,2.10,15.29,Math.PI,1.45],
 ['WindowFrame','Metro closed ticket glazing',-28.2,.83,15.31,Math.PI,1.04],
 ['LandingRail','Metro shallow facade railing',-28.2,0,15.29,Math.PI,1.25],
 ['DoorFrame','Night Desk closed maintenance panel',17.7,0,14.40,Math.PI,1.45],
 ['Storefront','Night Desk blackout glazing',25.8,0,14.37,Math.PI,.92],
 ['ServiceVent','Night Desk exterior exhaust',16.8,2.01,14.35,Math.PI,1.05],
 ['UtilityBox','Gridworks ceiling-mounted indicator',35.75,3.86,-1.90,Math.PI,.48],
 ['DamagedFacade','Switchyard cabinet wear',11.96,.24,7.555,0,.52],
].map(Object.freeze));

export function districtKit(scene){
 const g=new Group();g.name='Blender district kit';scene.add(g);
 for(const [id,name,x,y,z,yaw,scale] of placements){
  const part=source?.getObjectByName(id)?.clone(true);if(!part)continue;
  if(name==='Relay emergency conduit'){
   const cache=new Map();
   const matteSteel=m=>{
    if(m?.name!=='Dusty oxide steel')return m;
    if(!cache.has(m)){const n=m.clone();n.roughness=.82;n.metalness=.22;cache.set(m,n);}
    return cache.get(m);
   };
   part.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(matteSteel):matteSteel(o.material);});
  }
  part.name=name;part.position.set(x,y,z);part.rotation.y=yaw;part.scale.setScalar(scale);g.add(part);
 }
 return g;
}
