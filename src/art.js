import * as T from 'three';
import {world,stations,interiors,catwalk,terminal,groundAt} from './world.js';
import {weapons,seeded} from './sim.js';

export const rgb=(color)=>new T.Color(color);
export const matte=(color,roughness=.76)=>new T.MeshStandardMaterial({color,roughness,metalness:.26});
export const light=(color)=>new T.MeshBasicMaterial({color});
const boxGeo=new T.BoxGeometry(1,1,1);
const sphereGeo=new T.SphereGeometry(1,10,7);
const cylinderGeo=new T.CylinderGeometry(1,1,1,9);
const shadowGeo=new T.PlaneGeometry(1.3,1.3),ringGeo=new T.RingGeometry(.58,.64,22);
const headlight=light(0x9ad5ff);
export function cube(parent,m,x,y,z,w,h,d){
 const o=new T.Mesh(boxGeo,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
}
function ball(parent,m,x,y,z,w,h,d){
 const o=new T.Mesh(sphereGeo,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
}
function cylinder(parent,m,x,y,z,r,h,rz=0){
 const o=new T.Mesh(cylinderGeo,m);o.position.set(x,y,z);o.scale.set(r,h,r);o.rotation.z=rz;parent.add(o);return o;
}
const ink=matte(0x10151e),steel=matte(0x333c49),black=matte(0x0d141a),trim=matte(0x202630), glass=matte(0x283c4b,.28),yellow=light(0xffc472),cyan=light(0x6df9f6),orange=light(0xff602f),red=light(0xe63956);
const random=seeded(1628);
function canvasTexture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function facadePalette(){
 return ['#1d2834','#242535','#28323a','#292937'].map((base,j)=>{
  const map=canvasTexture(128,128,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h);c.fillStyle='#111b29';c.fillRect(4,5,120,85);
   c.fillStyle='#161f29';c.fillRect(2,91,124,7);c.fillRect(2,122,124,4);c.fillStyle='#3a4650';c.fillRect(2,92,124,2);
   for(let k=0;k<240;k++){c.fillStyle=k%2?'#ffffff08':'#00000026';c.fillRect(random()*w,random()*h,random()*19,1);}
   for(let x=9;x<120;x+=31){c.fillStyle=['#1b2b42','#283d51','#334456','#1c2632'][Math.floor(random()*4)];
    if(random()<.29)c.fillStyle=['#af8d50','#618894','#6c6e99'][Math.floor(random()*3)];
    c.fillRect(x,14,24,58);c.fillStyle='#0e1b28';c.fillRect(x+11,14,2,61);c.fillRect(x,60,24,2);c.fillStyle='#ffffff19';c.fillRect(x,15,24,1);}
  });
  return map;
 });
}
const signCache=new Map();
export function sign(parent,text,fore='#91fff0',width=7,height=1.1,label='NIGHT OPERATIONS'){
 const key=text+'|'+fore+'|'+label;let tex=signCache.get(key);
 if(!tex){
  tex=canvasTexture(512,90,(c,w,h)=>{
   c.fillStyle='#071520';c.fillRect(0,0,w,h);c.strokeStyle=fore;c.globalAlpha=.5;c.lineWidth=3;c.strokeRect(4,4,w-8,h-8);c.globalAlpha=1;
   c.textAlign='center';c.font='800 41px monospace';c.fillStyle=fore;c.shadowColor=fore;c.shadowBlur=9;c.fillText(text,256,48,475);
   c.shadowBlur=0;c.font='13px monospace';c.letterSpacing='4px';c.fillStyle='#aec4ce';c.fillText(label,256,71);
  });signCache.set(key,tex);
 }
 const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));parent.add(mesh);return mesh;
}
function asphalt(){
 return canvasTexture(256,256,(c,w,h)=>{
  c.fillStyle='#222b35';c.fillRect(0,0,w,h);
  for(let i=0;i<4600;i++){c.fillStyle=i%2?'#090b163b':'#a3bac02c';const s=random()*2+.2;c.fillRect(random()*w,random()*h,s,s);}
  for(let i=0;i<8;i++){c.strokeStyle='#080c19aa';c.beginPath();let x=random()*w,y=random()*h;c.moveTo(x,y);for(let k=0;k<6;k++){x+=random()*9;y+=(random()-.5)*19;c.lineTo(x,y);}c.stroke();}
 });
}
function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,31);
 g.addColorStop(0,'#fff');g.addColorStop(.13,'#fffc');g.addColorStop(.40,'#fff4');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);
}
export function art(scene,quality){
 const city=new T.Group();scene.add(city);const glow=glowTexture();
 const sprite=(parent,color,x,y,z,s,opacity=.65)=>{
  const a=new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity}));
  a.position.set(x,y,z);a.scale.set(s,s,1);parent.add(a);return a;
 };
 const at=(spec)=>{const g=new T.Group();g.position.set(spec.x,0,spec.z);city.add(g);return g;};
 const paving=matte(0x515259),line=new T.MeshBasicMaterial({color:0x8d7750}),white=new T.MeshBasicMaterial({color:0x7d8482});
 const road=asphalt();road.wrapS=road.wrapT=T.RepeatWrapping;road.repeat.set(26,26);
 const ground=new T.Mesh(new T.PlaneGeometry(220,220),new T.MeshStandardMaterial({map:road,roughness:.61,metalness:.37}));
 ground.rotation.x=-Math.PI/2;city.add(ground);
 const dash=(x,z,w,d,m=line)=>cube(city,m,x,.012,z,w,.018,d);
 for(let i=-40;i<41;i+=4){if(Math.abs(i)<10)continue;dash(.14,i,.09,2.2);dash(-.14,i,.09,2.2);dash(i,.13,2.1,.09);dash(i,-.13,2.1,.09);}
 for(let i=-4;i<=4;i++){dash(i*1.19,-6.25,.61,2.2,white);dash(i*1.19,6.25,.61,2.2,white);dash(-6.25,i*1.18,2.2,.58,white);dash(6.25,i*1.18,2.2,.58,white);}
 for(const x of [-11,11])for(const z of [-13,13])cube(city,paving,x,.1,z,3.1,.19,9);
 const facades=facadePalette();let bi=0;
 for(const o of world){
  if(o.kind==='ceiling')continue;
  const g=at(o),{w,d,h}=o;
  if(o.kind==='building'){
   const idx=bi++;const wallmap=facades[idx%facades.length].clone();wallmap.wrapS=wallmap.wrapT=T.RepeatWrapping;wallmap.repeat.set(Math.max(3,Math.round(w/3.7)),Math.round(h/3.1));
   const sideMap=wallmap.clone();sideMap.repeat.x=Math.max(2,Math.round(d/3.7));
   const side=new T.MeshStandardMaterial({map:sideMap,roughness:.74,metalness:.14,emissive:0x172237,emissiveIntensity:.26}),front=side.clone();front.map=wallmap;
   cube(g,[side,side,ink,ink,front,front],0,h/2,0,w,h,d);
   cube(g,paving,0,.115,0,w+2.3,.23,d+2.4);cube(g,steel,0,h+.09,0,w+.42,.25,d+.38);
   cube(g,ink,w*.21,h+.95,-d*.16,w*.34,1.7,d*.36);
   for(const x of [-w*.44,w*.44])for(const z of [-d*.44,d*.44])cube(g,trim,x,h/2,z,.42,h,.42);
   for(let y=3.15;y<h;y+=3.16)cube(g,trim,0,y,0,w+.11,.085,d+.11);
   const face=o.z<0?1:-1, tint=idx%3===0?'#ffc989':idx%3===1?'#75f4ff':'#fda9db';
   const s=sign(g,o.label,tint,Math.min(8,w*.72),1.10,idx%2?'AUTHORIZED ACCESS':'BLACKOUT DISTRICT');s.position.set(0,3.44,face*(d/2+.063));if(face<0)s.rotation.y=Math.PI;
   cube(g,black,0,1.42,face*(d/2+.05),2.6,2.84,.19);
   cube(g,idx%2?cyan:yellow,0,2.91,face*(d/2+.19),2.65,.061,.14);
   const sideSign=sign(g,o.label,tint,Math.min(6.6,d*.8),.96,'DISTRICT 07');sideSign.rotation.y=o.x<0?Math.PI/2:-Math.PI/2;sideSign.position.set((o.x<0?1:-1)*(w/2+.065),3.87,0);
   for(let k=0;k<3;k++)cube(g,steel,w*((k+1)/5-.5),h+.43,d*.31,.72,.7,1.1);
  }else if(o.kind==='car'){
   if(w>d)g.rotation.y=Math.PI/2;
   const cw=Math.min(w,d),len=Math.max(w,d),body=matte(o.color,.44);
   cube(g,black,0,.26,0,cw*.91,.27,len*.9);cube(g,body,0,.57,0,cw,.49,len);
   cube(g,body,0,.78,-len*.31,cw*.91,.14,len*.29);cube(g,body,0,.76,len*.30,cw*.94,.12,len*.29);
   cube(g,glass,0,1.00,.17,cw*.73,.48,len*.40);cube(g,body,0,1.255,.20,cw*.72,.08,len*.35);
   for(const x of [-cw*.43,cw*.43])for(const z of [-len*.3,len*.3]){cylinder(g,black,x,.33,z,.345,.19,Math.PI/2);cylinder(g,steel,x*1.118,.33,z,.17,.055,Math.PI/2);}
   for(const x of [-cw*.30,cw*.30]){cube(g,headlight,x,.58,-len/2-.012,.36,.12,.03);cube(g,red,x,.58,len/2+.012,.38,.13,.03);sprite(g,0xe13954,x,.58,len/2+.07,.49,.7);}
   cube(g,black,0,.44,-len/2-.04,cw*.5,.13,.08);cube(g,steel,0,.39,len/2+.045,cw*.88,.08,.08);
  }else if(o.kind==='shell'){
   cube(g,paving,0,h/2,0,w,h,d);cube(g,trim,0,.26,0,w+.045,.52,d+.045);
   cube(g,steel,0,h-.09,0,w+.1,.16,d+.1);
   for(let y=1.1;y<h-.4;y+=1.18)cube(g,ink,0,y,0,w+.025,.048,d+.025);
  }else if(o.kind==='terminal'){
   cube(g,ink,0,.21,0,1.92,.42,1.38);cube(g,steel,0,.81,0,1.64,1.38,1.15);
   cube(g,black,0,1.53,.06,1.76,.18,1.24);
   for(const x of [-.64,.64])for(const z of [-.592,.592])cube(g,cyan,x,.88,z,.11,.82,.024);
   for(const z of [-.60,.60]){
    const label=sign(g,'GRIDWORKS','#a2ffda',1.29,.39,'FIELD UPGRADES');
    label.position.set(0,1.11,z);if(z<0)label.rotation.y=Math.PI;
   }
   sprite(g,0x82ffce,0,1.73,0,3.9,.8);
   const inner=new T.PointLight(0x55e7ba,26,7.6,2);inner.position.set(0,2.68,0);g.add(inner);
  }else if(o.kind==='cover'){
   cube(g,paving,0,h/2,0,w,h,d);cube(g,trim,0,h-.055,0,w+.05,.095,d+.05);
   if(h>1.1)for(let i=0;i<5;i++){
    const lump=cube(g,i%2?steel:paving,(random()-.5)*(w*.83),h+.014,(random()-.5)*(d*.56),.18+random()*.23,.08+random()*.12,.14+random()*.12);
    lump.rotation.set(random()*.46,random()*3.2,random()*.42);
   }
   for(let i=-w/2+.14;i<w/2;i+=.30)for(const side of [-1,1]){
    const stripe=cube(g,i%2<.6?line:trim,i,.59*h,side*(d/2+.012),.13,.24*h,.025);stripe.rotation.z=-.39;
   }
   for(const x of [-w*.29,w*.29])cube(g,steel,x,h+.014,0,.14,.05,d*.75);
  }else{
   cube(g,trim,0,h*.19,0,w,h*.38,d);
   for(let k=-40;k<=40;k+=4)cube(g,steel,w>d?k:0,1.15,w>d?0:k,.17,2.3,.17);
   for(const y of [1.5,2.1])cube(g,steel,0,y,0,w>d?w:.07,.04,w>d?.07:d);
  }
 }
 const polePoints=[[-10,-11],[10,11],[-12,12],[12,-12],[-25,-9],[25,11],[8,-28],[-8,28],[-27,9],[28,-10],[-3,17],[4,-17]];
 for(let i=0;i<polePoints.length;i++){
  const [x,z]=polePoints[i],g=at({x,z}), tint=i%3===0?0xe39055:i%3===1?0x51bfff:0x72fff4, mat=light(tint);
  cylinder(g,steel,0,2.7,0,.095,5.4);cube(g,ink,0,.15,0,.36,.3,.36);cube(g,steel,.53,5.25,0,1.14,.09,.11);cube(g,mat,1.05,5.19,0,.6,.07,.29);
  sprite(g,tint,1.05,5.23,0,1.7,.62);
  const fade=new T.Mesh(new T.PlaneGeometry(7,9),new T.MeshBasicMaterial({map:glow,color:tint,blending:T.AdditiveBlending,transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  fade.rotation.x=-Math.PI/2;fade.position.set(1, .025,0);g.add(fade);
  if(quality&&i%3!==2){const p=new T.PointLight(tint,18,13,2);p.position.set(.99,4.8,0);g.add(p);}
  for(let j=0;j<3;j++){const puddle=new T.Mesh(new T.PlaneGeometry(.45+random()*1.15,2+random()*5),new T.MeshBasicMaterial({map:glow,color:tint,opacity:.2,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
   puddle.rotation.x=-Math.PI/2;puddle.position.set((random()-.5)*6,.036+j*.001,(random()-.5)*7);g.add(puddle);}
 }
 // Distant city silhouette: no collision or lighting burden.
 for(let i=0;i<58;i++){
  const angle=i/58*Math.PI*2, r=52+random()*42,h=7+random()*26,x=Math.sin(angle)*r,z=Math.cos(angle)*r;
  cube(city,i%2?ink:trim,x,h/2,z,3+random()*7,h,3+random()*6);
  if(i%8===0)sprite(city,0xd34363,x,h+.4,z,1.4,.55);
 }

 // Two interiors with real ground-level entrances, overhead canopies and lighting.
 for(const [i,room] of interiors.entries()){
  const g=at(room),{w,d,h}=room;
  cube(g,steel,0,h+.05,0,w+.62,.28,d+.62);cube(g,ink,0,h+.23,0,w*.92,.12,d*.92);
  cube(g,paving,0,.015,0,w,.026,d);
  for(const x of [-w*.46,w*.46])for(const z of [-d*.46,d*.46]){
   cube(g,steel,x,h*.51,z,.18,h,.20);
   cube(g,i?yellow:cyan,x,h-.31,z,.21,.15,.23);
  }
  if(i===0){
   for(const z of [-d/2-.19,d/2+.19]){
    const panel=sign(g,room.label,'#91ffe0',5.8,.89,room.sub);panel.position.set(1,3.82,z);if(z<0)panel.rotation.y=Math.PI;
   }
   const side=sign(g,'GRIDWORKS','#91ffe0',6.2,.91,room.sub);side.rotation.y=-Math.PI/2;side.position.set(-w/2-.23,3.83,0);
   for(const z of [-4.8,0,4.8]){
    cube(g,cyan,0,h-.18,z,4.4,.07,.16);
    cube(g,steel,0,h-.047,z,4.9,.19,.32);
    sprite(g,0x75ffc9,0,h-.19,z,2.6,.67);
   }
   for(const z of [-4,4]){const lum=new T.PointLight(0x74ffd3,21,9.0,2);lum.position.set(0,3.72,z);g.add(lum);}
  }else{
   const name=sign(g,room.label,'#f8c987',5.7,.82,room.sub);name.position.set(0,2.86,-d/2-.13);name.rotation.y=Math.PI;
   cube(g,yellow,0,h-.14,0,6,.04,.09);sprite(g,0xffb55d,0,h-.16,0,2,.56);

  }
 }
 // Open catwalk reached by two genuine sloped ramps. Low-profile edge strips
 // preserve sight lines without forming an invisible one-way rail.
 const a=catwalk;
 for(const [x1,x2,y1,y2] of [[a.x0,a.x1,0,a.h],[a.x1,a.x2,a.h,a.h],[a.x2,a.x3,a.h,0]]){
  const x=(x1+x2)/2,y=(y1+y2)/2,rot=Math.atan2(y2-y1,x2-x1),l=Math.hypot(x2-x1,y2-y1);
  cube(city,steel,x,y-.12,a.z,l,.24,a.d).rotation.z=rot;
  for(const side of [-1,1]){
   cube(city,trim,x,y+.032,a.z+side*(a.d/2-.078),l,.12,.15).rotation.z=rot;
   cube(city,iEdge(side),x,y+.102,a.z+side*(a.d/2-.09),l,.026,.075).rotation.z=rot;
  }
 }
 for(let x=a.x0+.55;x<a.x3;x+=.48){
  const y=groundAt(x,a.z);cube(city,trim,x,y+.018,a.z,.17,.022,a.d-.43);
 }
 for(const x of [-2.5,4.5])for(const z of [a.z-2,a.z+2])cube(city,trim,x,1.14,z,.22,2.28,.25);
 const placard=sign(city,'OVERLOOK / 02','#a5eaff',4.8,.53,'RAMP ACCESS BOTH SIDES');placard.position.set(1,2.41,a.z+2.32);
 function iEdge(side){return side>0?yellow:cyan;}

 // Batch repeating scenery into shared draw calls; moving props are added after this.
 batchStatic(city);
 const beaconModels=[];
 for(const s of stations){
  const g=at(s),w=weapons[s.weapon],m=light(w.color);
  cube(g,ink,0,.13,0,2.1,.25,1.45);cube(g,steel,0,.55,0,1.75,.62,.89);
  cube(g,black,0,.89,0,1.87,.14,1.02);cube(g,m,0,.82,.5,1.67,.06,.025);
  for(const x of [-.79,.79])cube(g,m,x,.17,.69,.14,.08,.05);
  const plate=sign(g,w.name,'#9cf9f6',2.05,.44,w.class);plate.position.set(0,.55,.46);
  const pick=gun(s.weapon);pick.scale.setScalar(.83);g.add(pick);pick.position.set(0,1.22,0);
  const star=sprite(g,w.color,0,1.33,0,2.65,.53);beaconModels.push({pick,star});
 }
 const rainCount=quality?560:235,rainBuffer=new Float32Array(rainCount*6),rain=new T.BufferGeometry();rain.setAttribute('position',new T.BufferAttribute(rainBuffer,3));
 const drops=Array.from({length:rainCount},()=>[random()*86-43,random()*24,random()*86-43,5+random()*8]);
 const fall=new T.LineSegments(rain,new T.LineBasicMaterial({color:0xa8d7f1,transparent:true,opacity:.23,depthWrite:false}));
 fall.frustumCulled=false;scene.add(fall);
 function weather(dt,clock,reduced,stationState){
  fall.visible=!reduced;
  if(!reduced){for(let i=0;i<rainCount;i++){const p=drops[i],o=i*6;p[1]-=dt*p[3];if(p[1]<0)p[1]+=24;rainBuffer.set([p[0],p[1],p[2],p[0]+.08,p[1]+.43,p[2]-.13],o);}rain.attributes.position.needsUpdate=true;}
  beaconModels.forEach(({pick,star},i)=>{const ready=clock>=stationState[i].ready;pick.visible=ready;star.material.opacity=ready?.61:.19;pick.position.y=1.27+(reduced?0:Math.sin(clock*2+i)*.15);pick.rotation.y=reduced?.42:clock*.65+i;});
 }
 return {sprite,weather};
}

function batchStatic(root){
 const buckets=new Map();root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material)||!(o.geometry===boxGeo||o.geometry===cylinderGeo))return;
  const key=o.geometry.id+':'+o.material.id;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(o);
 });
 for(const list of buckets.values()){
  if(list.length<4)continue;
  const sample=list[0],b=new T.InstancedMesh(sample.geometry,sample.material,list.length);
  list.forEach((o,i)=>{b.setMatrixAt(i,o.matrixWorld);o.removeFromParent();});
  b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere();root.add(b);
 }
}
const enemyMaterials={
 drone:[matte(0x6a4b57),matte(0x35313c),light(0xff7358)],
 grenadier:[matte(0x866345),matte(0x423a43),light(0xffa36a)],
 shield:[matte(0x465e77),matte(0x2d3445),light(0xa6edff)],
 hound:[matte(0x6d493d),matte(0x2f2732),light(0xff6557)],
 stalker:[matte(0x6a5261),matte(0x413638),light(0xf9b16d)],
 heavy:[matte(0x516779),matte(0x213441),light(0xff413c)]
};
export function enemy(kind){
 if(kind==='hound')return hound();
 const [body,dark,accent]=enemyMaterials[kind], g=new T.Group(), heavy=kind==='heavy';
 const legs=[],arms=[];
 const torso=cube(g,body,0,1.19,0,heavy?.88:.57,heavy?.65:.53,.40);
 cube(g,dark,0,1.22,.237,heavy?.64:.44,.29,.12);
 if(heavy){
  for(const x of [-.27,0,.27])cube(g,accent,x,1.28,.32,.082,.17,.026);
  cube(g,steel,0,1.49,-.32,.44,.22,.34);cube(g,steel,0,1.09,-.29,.62,.43,.25);
 }else{cube(g,steel,0,1.23,-.244,.45,.35,.14);cube(g,dark,.09,1.10,.26,.067,.39,.06);}
 const head=new T.Group();g.add(head);head.position.set(0,1.76,.045);
 cube(head,dark,0,0,0,heavy?.45:.37,.32,.34);cube(head,body,0,.12,0,heavy?.44:.36,.15,.37);
 cube(head,accent,0,-.018,.188,heavy?.35:.22,heavy?.084:.042,.03);
 for(const x of [-.19,.19])cube(head,steel,x,-.025,0,.082,.19,.21);
 for(const side of [-1,1]){
  const leg=new T.Group();leg.position.set(side*(heavy?.25:.153),.92,0);g.add(leg);legs.push(leg);
  cube(leg,dark,0,-.235,0,heavy?.38:.24,.46,.27);cube(leg,body,0,-.55,.035,heavy?.34:.214,.34,.24);cube(leg,steel,0,-.81,.085,heavy?.38:.25,.17,.41);
  const arm=new T.Group();arm.position.set(side*(heavy?.48:.35),1.44,0);g.add(arm);arms.push(arm);
  cube(arm,body,0,-.11,0,heavy?.37:.23,.29,.31);cube(arm,dark,0,-.31,.07,heavy?.325:.17,.29,.22);
  cube(arm,heavy?steel:body,0,-.47,.13,heavy?.33:.16,.21,heavy?.39:.19);
  if(heavy){cube(arm,accent,0,-.45,.34,.14,.13,.035);cube(arm,accent,0,-.09,.16,.14,.045,.026);}
 }
 let shield=null;
 if(kind==='shield'){
  shield=new T.Group();shield.position.set(.13,.97,.42);g.add(shield);
  cube(shield,steel,0,0,0,.99,1.34,.18);
  cube(shield,dark,0,0,.101,.82,1.15,.05);
  cube(shield,accent,-.36,.04,.15,.073,1.03,.07);
  cube(shield,accent,.36,.04,.15,.073,1.03,.07);
  const plate=sign(shield,'WARDEN','#a9e8ff',.65,.24,'SHIELD');plate.position.set(0,.28,.153);
  for(const side of [-1,1])cube(shield,accent,side*.17,-.28,.16,.21,.035,.034);
 }
 if(kind==='grenadier'){
  cube(g,body,0,1.28,-.32,.52,.61,.32);
  for(const x of [-.16,0,.16]){cylinder(g,steel,x,1.24,.267,.062,.25);cube(g,accent,x,1.36,.327,.061,.041,.053);}
 }
 const rings=heavy?new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xe65b45,side:T.DoubleSide,transparent:true,opacity:.42})):null;
 if(rings){rings.rotation.x=-Math.PI/2;rings.position.y=.034;g.add(rings);}
 const shadow=new T.Mesh(shadowGeo,new T.MeshBasicMaterial({color:0x02060b,transparent:true,opacity:.36,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.022;g.add(shadow);
 const stature=heavy?1.31:kind==='stalker'?.92:1;g.scale.setScalar(stature);
 return {g,legs,arms,head,torso,rings,shadow,shield};
}
function hound(){
 const [body,dark,accent]=enemyMaterials.hound,g=new T.Group(),legs=[];
 const torso=cube(g,body,0,.64,-.10,.45,.31,.96);
 cube(g,steel,0,.76,-.13,.36,.10,.71);
 const head=new T.Group();head.position.set(0,.79,.52);g.add(head);
 cube(head,dark,0,0,0,.36,.32,.37);cube(head,body,0,-.07,.245,.31,.19,.29);
 for(const x of [-.12,.12]){
  cube(head,accent,x,.035,.202,.068,.066,.047);
  cube(head,steel,x,.244,-.04,.085,.246,.16).rotation.x=-.32;
 }
 for(const x of [-.19,.19])for(const z of [-.43,.32]){
  const joint=new T.Group();joint.position.set(x,.60,z);g.add(joint);legs.push(joint);
  cube(joint,body,0,-.155,0,.15,.34,.21);cube(joint,dark,0,-.42,-.024,.13,.23,.15);
  cube(joint,steel,0,-.53,.058,.15,.095,.27);
 }
 const tail=cube(g,steel,0,.66,-.77,.07,.08,.43);tail.rotation.x=-.40;
 const shadow=new T.Mesh(shadowGeo,new T.MeshBasicMaterial({color:0x02060b,transparent:true,opacity:.35,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.023;g.add(shadow);
 return {g,legs,arms:[],head,torso,shadow,tail};
}
export function gun(kind){
 const g=new T.Group(),w=weapons[kind],colors={ar:0x646f76,laser:0x3e8085,scatter:0x825947,smg:0x466873,rail:0x635179},m=matte(colors[kind],.42),bright=light(w.color);
 const scatter=kind==='scatter',rail=kind==='rail',laser=kind==='laser',smg=kind==='smg';
 const len=rail?1.16:scatter?1.02:smg?.64:laser?.93:.88,z=-len;
 cube(g,black,0,-.19,-.07,.15,.29,.19).rotation.x=-.28;
 cube(g,trim,0,-.033,.045,.22,.18,.29);cube(g,m,0,.021,-len*.22,.242,.218,len*.62);
 cube(g,steel,0,.124,-len*.31,.177,.040,len*.70);cube(g,black,0,.020,z*.83,.115,.12,len*.44);
 if(laser){
  for(const x of [-.096,.096]){
   cube(g,steel,x,.022,z*.77,.055,.15,len*.49);cube(g,bright,x,.11,z*.71,.032,.019,len*.52);
   cube(g,bright,x,.026,z*1.04,.045,.09,.06);
  }
  cube(g,bright,0,-.048,-.23,.152,.081,.22);cube(g,steel,0,-.115,-.23,.17,.074,.235);
 }else if(scatter){
  cube(g,m,0,-.067,z*.62,.25,.16,len*.32);for(let i=0;i<7;i++){const c=-len*(.50+i*.043);cube(g,black,0,-.10,c,.261,.084,.017);}
  cube(g,steel,0,.07,z*.92,.151,.148,len*.24);cube(g,black,0,-.016,z*.88,.117,.109,len*.25);
 }else{
  const mono=cylinder(g,steel,0,.036,z*.96,rail?.071:.055,len*.43);mono.rotation.x=Math.PI/2;
  cube(g,black,0,.039,z*1.12,rail?.192:.136,rail?.145:.101,.16);
  const mag=cube(g,steel,0,smg?-.211:-.164,-len*.38,smg?.116:.148,smg?.29:.246,.15);mag.rotation.x=smg?.22:.13;
 }
 if(rail){
  cube(g,steel,0,.158,-.29,.094,.12,.16);
  const scope=cylinder(g,black,0,.247,-.24,.093,.34);scope.rotation.x=Math.PI/2;
  const end=cylinder(g,bright,0,.247,-.073,.063,.018);end.rotation.x=Math.PI/2;
  const cap=cylinder(g,steel,0,.247,-.414,.116,.105);cap.rotation.x=Math.PI/2;
 }else{
  cube(g,black,0,.147,-.16,.09,.055,.096);cube(g,bright,0,.18,-.16,.045,.016,.048);
 }
 cube(g,bright,-.123,.05,-len*.36,.013,.023,len*.30);
 cube(g,bright,.123,.05,-len*.36,.013,.023,len*.30);
 for(let i=0;i<7;i++)cube(g,black,.126,.022,-len*(.11+i*.051),.022,.091,.016);
 return g;
}
export function hands(parent){
 const glove=matte(0x262a37), cuff=matte(0x41495b);
 cube(parent,cuff,.31,-.33,.06,.26,.24,.61).rotation.x=-.44;
 cube(parent,cuff,-.34,-.35,-.19,.25,.24,.63).rotation.z=-.54;
 const right=ball(parent,glove,.08,-.19,-.11,.14,.19,.22), left=ball(parent,glove,-.16,-.16,-.46,.142,.11,.19);
 return {right,left};
}
