import meshData from './viewmodels/first-person.glb?inline';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

let source;
export async function loadGloves(){
 try{
  const payload=meshData.slice(meshData.indexOf(',')+1);
  const bytes=Uint8Array.from(atob(payload),n=>n.charCodeAt(0));
  source=(await new GLTFLoader().parseAsync(bytes.buffer,'')).scene;
  return ['Kite','Volt'].every(key=>['Hands','Support','Insert'].every(part=>source.getObjectByName(key+part)));
 }catch(error){
  console.warn('First-person gloves unavailable; using light procedural fallback:',error.message);
  return false;
 }
}
export function gloveRig(parent,key,fallback){
 const root=source?.getObjectByName(key+'Hands')?.clone(true);
 const support=root?.getObjectByName(key+'Support'),insert=root?.getObjectByName(key+'Insert');
 if(!support||!insert)return fallback?.(parent)??null;
 parent.add(root);
 const volt=key==='Volt';
 return {root,apply(pose){
  support.position.set(-.065*pose.hand,-(volt?.25:.22)*pose.hand,(volt?.131:.064)*pose.hand);
  support.rotation.set(-.18*pose.hand,0,.32*pose.hand);
  insert.position.set(-.045*pose.hand,-pose.insert,.025*pose.hand);
 }};
}
