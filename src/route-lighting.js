import * as T from 'three';
import {wetSurface,routePools} from './route-art-data.js';

export function asphaltChannels(repeat){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const ctx=canvas.getContext('2d'),rough=ctx.createImageData(96,96),bump=ctx.createImageData(96,96);
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const s=wetSurface(x,y),p=4*(y*96+x);
  for(let i=0;i<3;i++){rough.data[p+i]=Math.round(s.rough*255);bump.data[p+i]=Math.round(s.bump*255);}
  rough.data[p+3]=255;bump.data[p+3]=255;
 }
 const map=image=>{
  ctx.putImageData(image,0,0);
  const copy=document.createElement('canvas');copy.width=copy.height=96;copy.getContext('2d').drawImage(canvas,0,0);
  const t=new T.CanvasTexture(copy);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);return t;
 };
 return {roughnessMap:map(rough),bumpMap:map(bump)};
}

export function routeLighting(city,glow){
 const group=new T.Group();group.name='AfterglowRoutePools';city.add(group);
 const surface=new T.PlaneGeometry(1,1);
 const decals=routePools.map((s,i)=>{
  const mat=new T.MeshBasicMaterial({map:glow,color:s.color,transparent:true,
   blending:T.AdditiveBlending,depthWrite:false,opacity:s.opacity,toneMapped:false});
  const m=new T.Mesh(surface,mat);m.name=s.site+' light pool';m.rotation.x=-Math.PI/2;
  m.position.set(s.x,.041+i*.0004,s.z);m.scale.set(s.w,s.d,1);group.add(m);return m;
 });
 return {setBudget(budget){
  for(let i=0;i<decals.length;i++)decals[i].visible=budget.puddles>1||[0,2,4].includes(i);
 }};
}
