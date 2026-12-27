import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {enemy,gun} from './art.js';
const paths=import.meta.glob('./models/*/*.glb',{eager:true,query:'?inline',import:'default'});
const cache={};
const shadows=new T.PlaneGeometry(1.6,1.4);
export const muzzle={pistol:-.37,ar:-.86,laser:-.91,scatter:-.96,smg:-.67,rail:-1.13};
export async function loadModels(){
 const loader=new GLTFLoader();
 const results=await Promise.all(Object.entries(paths).map(async ([path,uri])=>{
  try{if(uri.startsWith('data:')&&uri.includes(';base64,')){
    const bytes=Uint8Array.from(atob(uri.slice(uri.indexOf(',')+1)),c=>c.charCodeAt(0));
    cache[path]=(await loader.parseAsync(bytes.buffer,'')).scene;
   }else cache[path]=(await loader.loadAsync(uri)).scene;return true;}
  catch(e){console.warn('Restored procedural model:',path,e.message);return false;}
 }));
 return {loaded:results.filter(Boolean).length,total:results.length};
}
function model(group,k){return cache['./models/'+group+'/'+k+'.glb']?.clone(true);}
export function armory(k){
 const m=model('armory',k);
 if(m)return m;
 if(k!=='pistol')return gun(k);
 const p=gun('smg');p.scale.setScalar(.62);return p;
}
export function combatant(k){
 const m=model('enemies',k==='lancer'?'ranged':k);
 if(!m)return enemy(k==='ranged'?'grenadier':k);
 const g=new T.Group();g.add(m);
 const lookup=(...ids)=>ids.map(id=>m.getObjectByName(id)).filter(Boolean);
 const dog=k==='hound';
 const legs=dog?lookup('Leg_Front_L','Leg_Front_R','Leg_Rear_R','Leg_Rear_L'):lookup('Leg_L','Leg_R');
 const arms=lookup('Arm_L','Arm_R');
 const head=lookup('Head')[0],torso=lookup('Torso')[0],tail=lookup('Tail')[0];
 const shadow=new T.Mesh(shadows,new T.MeshBasicMaterial({color:0x020609,transparent:true,opacity:.36,depthWrite:false}));
 shadow.position.y=.025;shadow.rotation.x=-Math.PI/2;g.add(shadow);
 return {g,legs,arms,head,torso,tail,shadow,authored:true};
}
export function streetCrate(){return model('enemies','crate');}
