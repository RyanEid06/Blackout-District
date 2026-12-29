import source from './district-kit/disaster-wrecks.glb?inline';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {wreckVariant} from './disaster-layout.js';

let wrecks;
export async function loadWrecks(){
 try{
  const bytes=Uint8Array.from(atob(source.slice(source.indexOf(',')+1)),c=>c.charCodeAt(0));
  wrecks=(await new GLTFLoader().parseAsync(bytes.buffer,'')).scene;
  return ['BurnedInterceptor','AbandonedTaxi','EvacuationVan'].every(n=>wrecks.getObjectByName(n));
 }catch(error){console.warn('Optional wrecks could not load:',error.message);return false;}
}
export function attachWreck(parent,{x,z,w,d,h}){
 const id=wreckVariant(x,z),model=wrecks?.getObjectByName(id)?.clone(true);
 if(!model)return false;
 model.name='Wreck / '+id;
 model.scale.set(Math.min(w,d),h,Math.max(w,d));
 parent.add(model);
 return true;
}

