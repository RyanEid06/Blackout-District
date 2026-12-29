import * as T from 'three';
import {armory,combatant} from './assets.js';
import {rarity} from './loadout.js';
import {seeded} from './sim.js';
import {carFire} from './route-art-data.js';
import {fireTongue,thermalFracture} from './disaster-art.js';
import {ashPosition} from './disaster-layout.js';
import {buildings,interiors,caravan} from './world.js';

const TAU=Math.PI*2, clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const flesh=new Set(['drone','stalker','shield','grenadier']);
const ringGeo=new T.RingGeometry(.68,.73,36),innerGeo=new T.RingGeometry(.48,.51,32);
const columnGeo=new T.CylinderGeometry(.15,.38,1.85,14,1,true),patchGeo=new T.PlaneGeometry(1.3,1.16);
function softTexture(kind){
 const c=document.createElement('canvas');c.width=c.height=64;const p=c.getContext('2d');
 if(kind==='mark'){
  const seed=seeded(718);p.fillStyle='white';
  p.beginPath();
  for(let i=0;i<28;i++){const a=i/28*TAU,r=10+seed()*10,x=32+Math.cos(a)*r,y=32+Math.sin(a)*r;i?p.lineTo(x,y):p.moveTo(x,y);}
  p.closePath();p.fill();
  for(let i=0;i<19;i++){p.globalAlpha=.15+seed()*.72;const a=seed()*TAU,r=17+seed()*12;p.beginPath();p.arc(32+Math.cos(a)*r,32+Math.sin(a)*r,1+seed()*2.1,0,TAU);p.fill();}
 }else if(kind==='smoke'){
  const random=seeded(521);
  for(let j=0;j<14;j++){
   const angle=random()*TAU,dist=random()*18;
   const x=31+Math.cos(angle)*dist,y=34+Math.sin(angle)*dist,rad=9+random()*12;
   const cloud=p.createRadialGradient(x,y,0,x,y,rad);
   cloud.addColorStop(0,'#ffffff58');cloud.addColorStop(.32,'#ffffff2e');cloud.addColorStop(1,'#ffffff00');
   p.fillStyle=cloud;p.fillRect(x-rad,y-rad,rad*2,rad*2);
  }
 }else{
  const grad=p.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'#ffffffdd');grad.addColorStop(.36,'#ffffff66');grad.addColorStop(1,'#ffffff00');p.fillStyle=grad;p.fillRect(0,0,64,64);
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
const burnSites=[{x:-23,z:-12,y:.05},carFire,{x:13.76,z:-5.02,y:.055},{x:-26,z:12.2,y:.06},{x:29,z:16,y:.05}];

export function afterglowArt(scene,budget){
 const dustTex=softTexture('dust'),smokeTex=softTexture('smoke'),markTex=softTexture('mark');
 const bodies=new Map(),drops=new Map(),particles=[];
 const rng=seeded(64282);
 const mount=new T.Group();mount.name='Afterglow';scene.add(mount);
 const pulse={value:0},crackTime=thermalFracture(mount);
 const roofs=[...buildings,...interiors,{...caravan,h:caravan.y}];
 const sprite=(parent,map,color,opacity=1,add=false)=>{
  const o=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,opacity,
   blending:add?T.AdditiveBlending:T.NormalBlending,toneMapped:!add}));
  parent.add(o);return o;
 };
 const fires=burnSites.map((site,i)=>{
  const g=new T.Group();g.name=site.vehicle?'Hood fire - Cooling Walk':'Street fire '+i;mount.add(g);g.position.set(site.x,site.y,site.z);
  const l=i===0?new T.PointLight(0xff7629,13,5.8,2):null;if(l){l.position.y=.6;g.add(l);}
  const halo=sprite(g,dustTex,0xe95f1d,site.vehicle?.17:.22,true);halo.position.y=site.vehicle?.17:.21;halo.scale.set(site.vehicle?1.15:2.05,site.vehicle?.69:1.42,1);
  const flames=Array.from({length:4},(_,j)=>{
   const o=fireTongue(pulse,j+i*5,.36+j*Math.PI*.37,(site.vehicle?1.40:1.82)*(1-j*.08),(site.vehicle?1.63:1.86)*(1-j*.11));
   o.name='Flame '+j;o.position.set((j-1.5)*.086,0,(j-1.5)*.063);o.renderOrder=3;g.add(o);return o;
  });
  const smoke=Array.from({length:3},()=>{const s=sprite(g,smokeTex,site.vehicle?0x776256:0x695d62,.54);s.name='Smoke';return s;});
  return {g,l,flames,smoke,halo};
 });
 const ash=new Float32Array(44*3),ashGeo=new T.BufferGeometry();ashGeo.setAttribute('position',new T.BufferAttribute(ash,3));
 const ashDraw=new T.Points(ashGeo,new T.PointsMaterial({map:dustTex,color:0xcab2a0,size:.085,transparent:true,opacity:.50,depthWrite:false,toneMapped:false}));ashDraw.frustumCulled=false;ashDraw.name="Falling sky ash";mount.add(ashDraw);
 function dust(at,kind,count,reduced){
  if(reduced||!at)return;
  for(let i=0;i<count;i++){
   if(particles.length>=budget.ambientParticles){const old=particles.shift();old.o.removeFromParent();old.o.material.dispose();}
   const organic=kind==='blood',spark=kind==='spark',color=organic?0xe04452:spark?0xffb047:0xb7a6a0;
   const p=sprite(mount,organic?markTex:dustTex,color,organic?.76:.58,spark),ttl=organic?.31+rng()*.19:spark?.24+rng()*.24:.60+rng()*.25;
   const spread=organic?.12:.25;p.position.set(at.x+(rng()-.5)*spread,at.y+.05,at.z+(rng()-.5)*spread);
   const scale=organic?.078+rng()*.08:spark?.065+rng()*.055:.24+rng()*.24;
   p.scale.setScalar(scale);p.material.rotation=rng()*TAU;
   particles.push({o:p,x:(rng()-.5)*(spark?3.4:1.35),y:.29+rng()*(spark?3.2:1.5),z:(rng()-.5)*(spark?3.4:1.35),scale,ttl,age:0,kind});
  }
 }
 function impact(event,reduced){dust(event.point,flesh.has(event.enemyKind)?'blood':'spark',flesh.has(event.enemyKind)?2:3,reduced);}
 function body(rec,reduced){
  const unit=combatant(rec.kind),pivot=new T.Group(),lean=new T.Group(),materials=new Map();
  pivot.name='Downed '+rec.kind;pivot.rotation.y=rec.yaw;pivot.add(lean);lean.add(unit.g);
  for(const o of [unit.rings,unit.shadow,unit.shield])if(o){o.removeFromParent();if(o!==unit.shield)o.material.dispose();}
  unit.g.traverse(o=>{
   if(!o.isMesh)return;
   const wrap=m=>{
    if(!materials.has(m)){const n=m.clone();if(n.emissiveIntensity)n.emissiveIntensity*=.21;materials.set(m,n);}
    return materials.get(m);
   };
   o.material=Array.isArray(o.material)?o.material.map(wrap):wrap(o.material);
  });
  for(const [i,arm] of unit.arms.entries()){arm.rotation.z=i%2?.32:-.29;arm.rotation.x=i%2?.12:-.46;}
  for(const [i,leg] of unit.legs.entries())leg.rotation.x=i%2?.19:-.17;
  mount.add(pivot);
  const makeMark=flesh.has(rec.kind),mark=makeMark?new T.Mesh(patchGeo,new T.MeshBasicMaterial({map:markTex,color:0x461016,opacity:.62,transparent:true,depthWrite:false})):null;
  if(mark){mark.rotation.set(-Math.PI/2,0,rec.yaw);mark.position.set(rec.x,rec.y+.021,rec.z);mount.add(mark);mark.visible=!reduced;}
  return {pivot,lean,materials:[...materials.values()].map(m=>[m,m.opacity]),mark,dust:false};
 }
 function clearBody(o){
  o.pivot.removeFromParent();for(const [m] of o.materials)m.dispose();
  if(o.mark){o.mark.removeFromParent();o.mark.material.dispose();}
 }
 function loot(d){
  const g=new T.Group();g.name='Ground weapon '+d.weapon;mount.add(g);
  const c=rarity(d.rank).color;
  const ring=(geo,y,opacity)=>{
   const o=new T.Mesh(geo,new T.MeshBasicMaterial({color:c,transparent:true,opacity,side:T.DoubleSide,depthWrite:false,toneMapped:false}));
   o.rotation.x=-Math.PI/2;o.position.y=y;g.add(o);return o;
  };
  const r=ring(ringGeo,.025,.91),inner=ring(innerGeo,.028,.51);
  const ray=new T.Mesh(columnGeo,new T.MeshBasicMaterial({color:c,transparent:true,opacity:d.rank>=7?.23:.13,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  ray.position.y=.85;ray.scale.y=d.rank>=7?1.07:.70;g.add(ray);
  const glow=sprite(g,dustTex,c,.66,true);glow.position.y=.31;glow.scale.set(2.3,1.6,1);
  const model=armory(d.weapon);model.scale.setScalar(1.05);g.add(model);
  return {g,r,inner,ray,model};
 }
 function clearDrop(o){o.g.removeFromParent();for(const item of o.g.children)if(item!==o.model)item.material.dispose();}
 function sync(game,dt,reduced){
  const clock=game.clock,bodyIds=new Set(game.bodies.map(r=>r.id)),dropIds=new Set(game.weaponDrops.map(d=>d.id));
  for(const [id,o] of bodies)if(!bodyIds.has(id)){clearBody(o);bodies.delete(id);}
  for(const rec of game.bodies){
   let o=bodies.get(rec.id);if(!o){o=body(rec,reduced);bodies.set(rec.id,o);}
   const age=clock-rec.born,t=clamp(age/.43),ease=1-(1-t)**2,fallen=(rec.kind==='hound'?.74:1.54)*(rec.id%2?1:-1);
   o.lean.rotation.x=fallen*ease;o.lean.rotation.z=(rec.id%2?.07:-.12)*ease;
   o.pivot.position.set(rec.x,rec.y+(rec.fromY-rec.y)*(1-ease)+.07+ease*(rec.kind==='heavy'?.34:rec.kind==='hound'?.24:.20),rec.z);
   if(t>.83&&!o.dust){o.dust=true;dust({x:rec.x,y:rec.y,z:rec.z},'dust',rec.kind==='heavy'?7:3,reduced);}
   const fade=clamp((rec.expiry-clock)/1.25);for(const [m,base] of o.materials){
    if(fade<1&&!m.transparent){m.transparent=true;m.depthWrite=false;m.needsUpdate=true;}
    m.opacity=fade*base;
   }
   if(o.mark){o.mark.visible=!reduced;o.mark.material.opacity=.53*fade*ease;}
  }
  for(const [id,o] of drops)if(!dropIds.has(id)){clearDrop(o);drops.delete(id);}
  for(const item of game.weaponDrops){
   let o=drops.get(item.id);if(!o){o=loot(item);drops.set(item.id,o);}
   o.g.position.set(item.x,item.y,item.z);
   const s=reduced?0:Math.sin(clock*2.6+item.id);
   o.model.position.y=.32+s*.066;o.model.rotation.y=reduced?.53:clock*.61+item.id;o.model.rotation.z=.21;
   o.r.scale.setScalar(1+s*.06);o.inner.material.opacity=.48+s*.16;
  }
  for(let i=particles.length-1;i>=0;i--){
   const p=particles[i];p.age+=dt;if(p.age>=p.ttl||reduced){p.o.removeFromParent();p.o.material.dispose();particles.splice(i,1);continue;}
   const t=p.age/p.ttl;p.o.position.x+=p.x*dt;p.o.position.y+=p.y*dt;p.o.position.z+=p.z*dt;
   p.y-=dt*(p.kind==='dust'?.88:4.7);p.o.scale.setScalar(p.scale*(p.kind==='dust'?1+t*2.5:1+t*.23));
   p.o.material.opacity=(p.kind==='dust'?.39:.80)*(1-t);
  }
 }
 function weather(time,p,reduced){
  pulse.value=reduced?1.61:time;crackTime.value=reduced?2.0:time;
  for(const [i,f] of fires.entries()){
   const place=burnSites[i],near=Math.hypot(place.x-p.x,place.z-p.z)<28;f.g.visible=near;
   if(!near)continue;
   for(const [j,s] of f.smoke.entries()){
    if(!s.visible)continue;
    const t=reduced?j*.31:(time*.35+j*.32+i*.23)%1,size=.64+1.3*t;
    s.position.set(t*(place.vehicle?.91:1.3)-.10,.93+t*(place.vehicle?2.4:2.8),-t*.42);s.scale.set(size,size*1.1,1);s.material.opacity=(place.vehicle?.62:.55)*Math.sin(t*Math.PI);
   }
   if(i===0&&f.l.visible)f.l.intensity=reduced?10:11+2.1*Math.sin(time*7);
  }
  ashDraw.visible=!reduced&&budget.ash>0;
  if(reduced)return;
  for(let i=0;i<budget.ash;i++){
   const [x,y,z]=ashPosition(i,time,p.x,p.z);
   const covered=roofs.some(b=>y<b.h&&Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2);
   ash[i*3]=x;ash[i*3+1]=covered?-8:y;ash[i*3+2]=z;
  }
  ashGeo.attributes.position.needsUpdate=true;
 }
 function clear(){
  for(const o of bodies.values())clearBody(o);bodies.clear();
  for(const o of drops.values())clearDrop(o);drops.clear();
  while(particles.length){const p=particles.pop();p.o.removeFromParent();p.o.material.dispose();}
 }
 function setBudget(value){
  budget=value;ashGeo.setDrawRange(0,value.ash);
  while(particles.length>value.ambientParticles){const p=particles.shift();p.o.removeFromParent();p.o.material.dispose();}
  for(const fire of fires){
   fire.flames.forEach((o,i)=>o.visible=i<value.flames);
   fire.smoke.forEach((o,i)=>o.visible=i<value.smoke);
   if(fire.l)fire.l.visible=value.streetLights>0;
  }
 }
 setBudget(budget);
 return {sync,weather,clear,dust,impact,setBudget};
}
