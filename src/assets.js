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
 if(!m)return enemy(k==='ranged'||k==='lancer'?'grenadier':k);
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

// Render a small orthographic side view from the actual Blender mesh used in play.
export function weaponPreviews(){
 const cache=new Map();let renderer,stage,camera;
 return k=>{
  if(cache.has(k))return cache.get(k);
  try{
   if(!renderer){
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(180,96,false);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.55;
    stage=new T.Scene();
    stage.add(new T.HemisphereLight(0xc8e5ff,0x647186,2.7));
    const key=new T.DirectionalLight(0xffdfbd,3.15);key.position.set(4,5,3);stage.add(key);
    const rim=new T.DirectionalLight(0x8ad9ff,2.9);rim.position.set(-2,4,-4);stage.add(rim);
    camera=new T.OrthographicCamera(-.85,.85,.453,-.453,.1,20);
   }
   const item=armory(k),pivot=new T.Group(),box=new T.Box3().setFromObject(item);
   const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
   item.position.sub(center);pivot.scale.setScalar(1.48/Math.max(size.z,size.y*1.85,.5));
   pivot.add(item);stage.add(pivot);
   camera.position.set(5,1.22,.73);camera.lookAt(0,0,0);renderer.render(stage,camera);stage.remove(pivot);
   const image=renderer.domElement.toDataURL('image/png');cache.set(k,image);return image;
  }catch{return '';}
 };
}
