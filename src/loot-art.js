import * as T from 'three';
import {cube,light,matte} from './art.js';

const cylinder=new T.CylinderGeometry(1,1,1,10),tip=new T.CylinderGeometry(.27,1,1,10);
const ring=new T.RingGeometry(.38,.415,24),gemGeometry=new T.OctahedronGeometry(.18);
const gemMaterials=new Map();
const steel=matte(0x544b36,.39),brass=matte(0xe4ac47,.34),copper=matte(0xd78348,.39),red=matte(0xdb553c);
const dark=matte(0x183c32),green=matte(0x40996a),white=light(0xd5ffeb),olive=matte(0x68724c);
const pickupColor={heal:0x51ff9c,ammo:0xffdc50};
const rings=Object.fromEntries(Object.entries(pickupColor).map(([key,color])=>[key,new T.MeshBasicMaterial({color,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide})]));
const profiles={
 SIDEARM:{count:3,r:.048,h:.20},COMPACT:{count:4,r:.04,h:.23},
 RIFLE:{count:3,r:.045,h:.32,pointed:true},PRECISION:{count:2,r:.056,h:.42,pointed:true},
 SHELLS:{count:3,r:.060,h:.28,shell:true},CANISTERS:{count:2,r:.079,h:.25,canister:true},
 ROCKETS:{count:1,r:.075,h:.47,rocket:true}
};
function shape(parent,geometry,material,x,y,z,r,h){
 const o=new T.Mesh(geometry,material);o.position.set(x,y,z);o.scale.set(r,h,r);parent.add(o);
 return o;
}
export function lootArt(item,ammo,perk,sprite){
 const g=new T.Group(),body=new T.Group();g.add(body);
 g.name=item.type==='heal'?'Med kit':item.type==='ammo'?'Ammo: '+ammo:'Field perk';
 if(item.type==='heal'){
  cube(body,dark,0,0,0,.51,.27,.34);cube(body,green,0,.014,0,.482,.22,.35);
  for(const x of [-.17,.17])cube(body,dark,x,0,.018,.038,.26,.37);
  // A medical cross on both faces stays identifiable as the pickup rotates.
  for(const z of [-.181,.181]){
   cube(body,white,0,.012,z,.145,.044,.011);
   cube(body,white,0,.012,z,.044,.145,.011);
  }
  cube(body,white,0,.127,0,.14,.015,.05);cube(body,white,0,.127,0,.05,.015,.14);
 }else if(item.type==='ammo'){
  const p=profiles[ammo]??profiles.RIFLE,{r,h}=p;
  for(let i=0;i<p.count;i++){
   const x=(i-(p.count-1)/2)*(r*2+.033),bottom=-.15,z=(i%2)*.038-.02;
   const casing=p.shell?red:p.canister||p.rocket?olive:brass;
   shape(body,cylinder,casing,x,bottom+h*.37,z,r,h*.74);
   shape(body,cylinder,p.rocket?steel:brass,x,bottom+.026,z,r*1.12,.046);
   const nose=p.pointed||p.rocket?tip:cylinder;
   shape(body,nose,p.shell?red:p.canister?steel:copper,x,bottom+h*.82,z,r*(p.pointed?.78:1),h*.28);
   if(p.rocket)for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    const fin=cube(body,olive,Math.sin(angle)*r,bottom+.08,z+Math.cos(angle)*r,.042,.13,.09);fin.rotation.y=angle;
   }
  }
 }else{
  if(!gemMaterials.has(perk.color))gemMaterials.set(perk.color,light(perk.color));
  body.add(new T.Mesh(gemGeometry,gemMaterials.get(perk.color)));
 }
 const color=pickupColor[item.type]??perk.color;
 sprite(g,color,0,.28,0,item.type==='heal'?1.25:1.02,.61);
 if(rings[item.type]){
  const rim=new T.Mesh(ring,rings[item.type]);rim.rotation.x=-Math.PI/2;rim.position.y=.03;g.add(rim);
 }
 return {g,body};
}
