import * as T from 'three';
import {asphaltChannels,routeLighting} from './route-lighting.js';
import {openingMarks} from './route-art-data.js';
import {attachWreck} from './disaster-wrecks.js';
import {interiorWear} from './interior-wear.js';
import {disasterDirectory} from './disaster-directory.js';
import {world,stations,buildings,interiors,elevated,parkourDecks,catwalk,terminal,groundAt,caravan} from './world.js';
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
    if(random()<.21)c.fillStyle=['#6c543b','#506474','#615767'][Math.floor(random()*3)];
    c.fillRect(x,14,24,58);
    if(random()<.45){
     c.fillStyle='#0d121b';c.beginPath();c.moveTo(x+3,16);c.lineTo(x+18,16);c.lineTo(x+11,39);c.lineTo(x+21,51);c.lineTo(x+8,58);c.lineTo(x+3,36);c.fill();
    }
    c.fillStyle='#0e1b28';c.fillRect(x+11,14,2,61);c.fillRect(x,60,24,2);c.fillStyle='#ffffff19';c.fillRect(x,15,24,1);}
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
export function art(scene,budget,helpers={}){
 const makeGun=helpers.gunFactory??gun;
 const city=new T.Group();scene.add(city);const glow=glowTexture();
 const sprite=(parent,color,x,y,z,s,opacity=.65)=>{
  const a=new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity}));
  a.position.set(x,y,z);a.scale.set(s,s,1);parent.add(a);return a;
 };
 const at=(spec)=>{const g=new T.Group();g.position.set(spec.x,0,spec.z);city.add(g);return g;};
 const route=routeLighting(city,glow);
 const paving=matte(0x515259),line=new T.MeshBasicMaterial({color:0x8d7750}),white=new T.MeshBasicMaterial({color:0x7d8482});
 const road=asphalt();road.wrapS=road.wrapT=T.RepeatWrapping;road.repeat.set(26,26);
 const channels=asphaltChannels(26);
 const pavement=new T.MeshStandardMaterial({map:road,roughness:1,metalness:.24,...channels,bumpScale:.014});
 const ground=new T.Mesh(new T.PlaneGeometry(220,220),pavement);
 ground.rotation.x=-Math.PI/2;city.add(ground);
 const dash=(x,z,w,d,m=line)=>cube(city,m,x,.012,z,w,.018,d);
 for(let i=-40;i<41;i+=4){if(Math.abs(i)<10)continue;dash(.14,i,.09,2.2);dash(-.14,i,.09,2.2);dash(i,.13,2.1,.09);dash(i,-.13,2.1,.09);}
 for(let i=-4;i<=4;i++){dash(i*1.19,-6.25,.61,2.2,white);dash(i*1.19,6.25,.61,2.2,white);dash(-6.25,i*1.18,2.2,.58,white);dash(6.25,i*1.18,2.2,.58,white);}
 for(const x of [-11,11])for(const z of [-13,13])cube(city,paving,x,.1,z,3.1,.19,9);
 const facades=facadePalette();
 const theme={};
 const fracturedCladding=canvasTexture(512,256,(ctx,w,h)=>{
  const rnd=seeded(15039);
  ctx.fillStyle='#d9d3c9';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#b1aaa3';ctx.fillRect(0,h*.57,w,h*.43);
  ctx.fillStyle='#776c64';ctx.fillRect(0,h*.575,w,3);
  for(let i=0;i<4300;i++){
   const x=rnd()*w,y=rnd()*h;
   ctx.fillStyle=i%2?'#40352d24':'#f6e9cd37';ctx.fillRect(x,y,.5+rnd()*12,.4+rnd()*6);
  }
  for(let i=0;i<28;i++){
   const x=rnd()*w,y=rnd()*h*.41;
   const stain=ctx.createLinearGradient(x,y,x+19,y+143);
   stain.addColorStop(0,'#30221c44');stain.addColorStop(1,'#1a141000');
   ctx.fillStyle=stain;ctx.fillRect(x,y,4+rnd()*31,31+rnd()*123);
  }
  for(let i=0;i<9;i++){
   let x=rnd()*w,y=rnd()*h;
   ctx.strokeStyle=i%2?'#332824ac':'#5d514f7c';ctx.lineWidth=i%2?1.4:.8;
   ctx.beginPath();ctx.moveTo(x,y);
   for(let j=0;j<5;j++){x+=rnd()*36-17;y+=5+rnd()*24;ctx.lineTo(x,y);}
   ctx.stroke();
  }
 });
 for(const room of buildings)if(!theme[room.style]){
  const i=Object.keys(theme).length;
  theme[room.style]={glow:light(room.color),panel:matte([0x48495a,0x4c5d61,0x494457,0x56414f,0x504c4b,0x44535f,0x475b50,0x425966][i]),tile:matte([0x585566,0x405359,0x59506e,0x624c57,0x4a4d53,0x4b5668,0x4c645b,0x4a6067][i])};
 }
 for(const deck of parkourDecks)theme[deck.id]={
  glow:light(deck.color),
  tile:matte(deck.id==='freight'?0x584b40:0x435964,.63)
 };
 const vaultGlow=new Map();
 const camperBody=matte(0x6e7971,.43),camperRoof=matte(0x465254,.68),
  camperStripe=matte(0xa36a41,.44),oak=matte(0x765c48,.77),fabric=matte(0x55757a,.92);
 const windowConcrete=matte(0x666971,.88),windowTrim=matte(0x52595c,.60);
 const motorhome=at(caravan),{w:vW,d:vD,y:vY}=caravan;
 cube(motorhome,camperRoof,0,vY-.115,0,vW+.1,.23,vD+.1);
 cube(motorhome,oak,0,.031,0,vW,.061,vD);
 for(const z of [-vD/2,vD/2]){
  const side=Math.sign(z);
  cube(motorhome,camperStripe,0,.92,z+side*.128,vW-.16,.16,.022);
  for(const x of [-2.57,.38,2.50]){
   cube(motorhome,trim,x,1.67,z+side*.124,1.28,.70,.035);
   cube(motorhome,glass,x,1.67,z+side*.147,1.16,.58,.020);
   cube(motorhome,steel,x,1.67,z+side*.162,.037,.58,.023);
  }
  for(const x of [-2.96,2.7]){
   cylinder(motorhome,black,x,.43,z,.44,.22,0).rotation.x=Math.PI/2;
   cylinder(motorhome,steel,x,.43,z+side*.116,.23,.03,0).rotation.x=Math.PI/2;
  }
  const label=sign(motorhome,'ROLLING REST','#ffcd9d',2.42,.31,'NO VACANCY');
  label.position.set(-.12,2.31,z+side*.132);if(z<0)label.rotation.y=Math.PI;
 }
 for(const x of [-vW/2,vW/2]){
  for(const z of [-1.83,-.17])cube(motorhome,steel,x,1.11,z,.255,2.22,.066);
  cube(motorhome,steel,x,2.21,-1,.26,.075,1.72);
  cube(motorhome,yellow,x,.045,-1,.37,.05,1.48);
 }
 cube(motorhome,steel,2.5,vY+.06,-.85,1.10,.12,.93);
 cube(motorhome,fabric,2.5,vY+.126,-.85,.9,.018,.73);
 const ladder=caravan.ladder;
 const lx=ladder.railX-caravan.x,lz=ladder.top.z-caravan.z;
 for(const z of [lz-.37,lz+.37]){
  cube(motorhome,steel,lx,1.65,z,.077,3.3,.079);
  for(const y of [.30,1.34,2.47])cube(motorhome,trim,lx+.20,y,z,.4,.069,.086);
 }
 for(let y=.24;y<vY+.08;y+=.255)cube(motorhome,yellow,lx,y,lz,.072,.056,.76);
 const cabinGlow=new T.PointLight(0xffbc85,9,6.5,2);cabinGlow.position.set(.6,2.35,-.45);motorhome.add(cabinGlow);
 cube(motorhome,light(0xffcfa1),.6,2.53,-.45,1.1,.03,.16);

 const notices={
  civic:['INTAKE / 02','ID • TRIAGE • SHELTER'],kiln:['CORE OFFLINE','MANUAL VENT CLOSED'],metro:['LINE 07 / CLOSED','↙ STREET  /  MEZZANINE ↗'],
  hotel:['NIGHT DESK','ROOM KEYS  /  201–208'],warehouse:['CARGO CONTROL','LOT 47  /  HOLD FOR INSPECTION'],
  signal:['UPLINK LOST','SWITCH TO LOCAL CHANNEL'],gate:['ACCESS CONTROL','CURFEW IN EFFECT'],relay:['FIELD OPERATIONS','WEST POST / EAST POST']
 };
 const screenCase=matte(0x182731,.38),paper=matte(0xc9c2af,.91),brass=matte(0xd49b59,.34),cloth=matte(0x653e50,.85);
 function dressFixture(room,o,g){
  const title=notices[room],{w,d,h}=o;if(!title||o.fixture==='rail')return;
  const tint=buildings.find(b=>b.style===room).color,glow=theme[room].glow;
  const plate=(text,sub,x,y,z,width)=>{
   const label=sign(g,text,tint,width,.235,sub);label.position.set(x,y,z);return label;
  };
  if(o.fixture==='counter'||o.fixture==='kiosk'||o.fixture==='workbench'){
   const x=-w*.27,z=-d*.17;
   cube(g,screenCase,x,h+.22,z,.60,.36,.095);cube(g,steel,x,h+.036,z,.38,.07,.22);cube(g,glow,x,h+.24,z+.052,.45,.19,.015);
   const view=plate(title[0],title[1],x,h+.247,z+.065,.54);view.scale.y=1.24;
   const keys=cube(g,screenCase,x,h+.018,z+.20,.39,.037,.16);keys.rotation.y=.12;
   for(let i=0;i<3;i++){const file=cube(g,i===2?paper:theme[room].panel,w*.19+i*.064,h+.012+i*.013,d*.11,.31,.018,.22);file.rotation.y=(i-1)*.23;}
   if(room==='hotel'||room==='civic'){
    const lx=w*.38;cube(g,brass,lx,h+.025,z,.20,.055,.20);cylinder(g,brass,lx,h+.165,z,.022,.27);
    cube(g,yellow,lx,h+.32,z,.275,.115,.19);sprite(g,0xffaf60,lx,h+.30,z,.67,.4);
   }else if(room==='kiln'||room==='signal'){
    for(let i=0;i<4;i++){const cell=cube(g,i%2?glow:brass,w*.33,h+.06+i*.057,d*.05,.29,.052,.20);cell.rotation.y=i*.12;}
   }
  }else if(o.fixture==='seats'){
   if(room==='hotel')for(const x of [-w*.27,w*.18]){const pillow=cube(g,cloth,x,h*.85,d*.22,.38,.23,.27);pillow.rotation.z=x>0?.12:-.16;}
   const ticket=cube(g,paper,w*.21,h*.56,-d*.13,.14,.014,.10);ticket.rotation.y=-.37;
  }else if(o.fixture==='crate'||o.fixture==='locker'||o.fixture==='power'){
   plate(room==='warehouse'?'LOT 47':title[0],title[1],0,h*.78,d*.514,Math.min(1.12,w*.83));
   for(const x of [-w*.28,w*.27])cube(g,glow,x,h+.014,0,.043,.028,d*.69);
  }
 }
 function dressWall(room,g,w,d,story){
  const labels=notices[room.style],tint=room.color;
  const face=room.doors.find(o=>o.face==='north'&&o.width>3);
  const pos=face?Math.min(w*.35,face.center+face.width/2+1.48):-w*.27;
  const board=sign(g,labels[0],tint,Math.min(2.35,w*.32),.54,labels[1]);
  board.position.set(pos,story+1.98,-d/2+.255);
  cube(g,trim,pos,story+1.98,-d/2+.238,Math.min(2.44,w*.34),.65,.023);
  if(room.style==='metro'){
   const route=sign(g,'07 — TRANSIT',tint,3.45,.52,'NORTH GATE  •  MUNICIPAL  •  SOUTH GATE');route.position.set(w*.24,story+1.33,-d/2+.267);
   for(let i=0;i<6;i++){const x=w*.24+(i-2.5)*.38;cube(g,i!==3?theme.metro.glow:yellow,x,story+1.01,-d/2+.27,.07,.07,.025);}
  }
  // Distinct blackout stories built into the existing room footprints.
  if(room.style==='metro'&&!story){
   const queue=sign(g,'QUEUE HERE',tint,2.48,.40,'TICKETS  /  SERVICE SUSPENDED');
   queue.position.set(-w*.27,1.78,-d/2+.29);queue.material.side=T.FrontSide;
   for(let i=0;i<6;i++){
    const x=-w*.36+i*.22;
    cube(g,i%2?white:yellow,x,.039,d*.25,.08,.011,.8).rotation.y=.035;
   }
  }
  if(room.style==='relay'){
   const status=sign(g,story?'SIGNAL RING':'BACKUP RELAY','#78efc9',2.55,.44,story?'SECTOR RECEIVERS':'PRIMARY CIRCUIT OFFLINE');
   status.position.set(w*.31,story+1.72,d/2-.26);status.rotation.y=Math.PI;status.material.side=T.FrontSide;
   for(let i=0;i<5;i++)cube(g,i===2?orange:trim,w*.31+(i-2)*.19,story+1.40,d/2-.24,.11,.065,.026);
  }
  if(room.style==='hotel'){
   const keyWall=sign(g,'GUEST SERVICES','#ffca91',2.2,.40,'SHELTER ACCESS  /  KEY REQUESTS');
   keyWall.position.set(-w*.23,story+1.89,d/2-.242);keyWall.rotation.y=Math.PI;keyWall.material.side=T.FrontSide;
   for(let col=0;col<5;col++)for(let row=0;row<2;row++)cube(g,col===2?yellow:brass,-w*.23+(col-2)*.15,story+1.44-row*.16,d/2-.21,.066,.090,.025);
  }
  if(room.style==='warehouse'||room.style==='kiln'){
   for(const side of [-1,1])for(let i=0;i<5;i++){
    const stripe=cube(g,i%2?black:yellow,w*.34*side+i*.14-.30,story+.035,d*.32,.08,.015,.75);stripe.rotation.y=.55*side;
   }
  }
  if(room.style==='hotel'||room.style==='civic'){
   const mat=room.style==='hotel'?cloth:oak;
   cube(g,mat,0,story+.044,d*.20,2.9,.018,2.65);
   for(const x of [-1.39,1.39])cube(g,brass,x,story+.055,d*.20,.026,.009,2.54);
   const lamp=cube(g,yellow,-w*.28,story+2.37,-d/2+.27,.62,.082,.29);lamp.rotation.z=-.035;
   sprite(g,0xffb873,-w*.28,story+2.31,-d/2+.46,1.6,.42);
  }
 }
 const warmTube=light(0xf2c8a1),coldTube=light(0xf5ecdd);
 function drawFixture(room,o,g){
  const {glow,panel}=theme[room],low=o.low??0,height=o.h-low,{w,d}=o,t=o.fixture;
  if(t==='crate'){
   const prop=helpers.streetCrate?.();
   if(prop){prop.position.y=low;prop.scale.set(w/1.35,height/1.085,d/1.027);g.add(prop);return;}
  }
  if(t==='seats'){
   cube(g,trim,0,low+height*.27,0,w,height*.54,d);
   cube(g,panel,0,low+height*.59,d*.25,w,height*.82,d*.49);
   for(let x=-w/2+.20;x<w/2-.1;x+=.59){
    cube(g,trim,x,low+height*.55,0,.06,height*.7,d*.83);
   }
   cube(g,glow,0,low+.11,d*.50,w*.9,.025,.026);
  }else if(t==='rail'){
   cube(g,steel,0,low+height*.5,0,w,height,d);
   cube(g,trim,0,o.h+.009,0,w,.021,d+.056);
   cube(g,glow,0,o.h-.06,d/2+.011,w*.92,.028,.025);
   cube(g,glow,0,o.h-.06,-d/2-.011,w*.92,.028,.025);
  }else{
   cube(g,trim,0,low+height/2,0,w,height,d);
   cube(g,panel,0,o.h-.035,0,w+.06,.07,d+.055);
   for(const z of [-d*.508,d*.508]){
    cube(g,panel,0,low+height*.49,z,w*.89,height*.73,.029);
    if(t==='locker'||t==='power'){
     for(let x=-w*.37;x<w*.4;x+=.27){
      cube(g,black,x,low+height*.50,z+Math.sign(z)*.018,.132,height*.58,.026);
      cube(g,glow,x,low+height*.72,z+Math.sign(z)*.026,.081,.071,.025);
     }
    }else if(t==='crate'){
     for(const x of [-w*.42,w*.42])cube(g,steel,x,low+height/2,z+.018,w*.10,height,.058);
     for(let x=-w*.32;x<w*.38;x+=.23)cube(g,black,x,low+height*.53,z+.022,.11,height*.70,.032);
     cube(g,glow,-w*.26,low+height*.71,z+.026,.17,.038,.026);
    }else{
     cube(g,ink,0,low+height*.66,z,w*.78,.24,.053);
     cube(g,glow,0,low+height*.68,z+Math.sign(z)*.031,w*.67,.021,.023);
     if(t==='kiosk')for(const x of [-w*.28,0,w*.28])cube(g,glow,x,low+height*.39,z+.043,.08,.09,.03);
    }
   }
  }
 }
 for(const o of world){
  if(o.kind==='ceiling'||o.kind==='slab'||o.kind==='closedYard')continue;
  const g=at(o),{w,d,h}=o;
  if(o.kind==='caravanWall'){
   const low=o.low??0;
   cube(g,camperBody,0,(h+low)/2,0,w,h-low,d);
   cube(g,steel,0,low+.045,0,w+.017,.09,d+.017);
  }else if(o.kind==='windowCover'){
   const low=o.low??0;
   cube(g,windowConcrete,0,(h+low)/2,0,w,h-low,d);
   cube(g,windowTrim,0,h-.055,0,w+.024,.10,d+.024);
   if(low===0)for(let x=-w/2+.32;x<w/2;x+=.45){
    const chip=cube(g,yellow,x,.29,d/2+.008,.12,.19,.018);chip.rotation.z=-.45;
   }
  }else if(o.kind==='caravanFurniture'){
   if(o.fixture==='seats'){
    cube(g,oak,0,.26,0,w,.52,d);
    cube(g,fabric,0,.56,-.055,w,.16,d*.80);
    cube(g,fabric,0,.60,d*.39,w,.31,d*.20);
   }else if(o.fixture==='table'){
    cube(g,steel,0,.36,0,.14,.72,.20);
    cube(g,oak,0,.74,0,w,.08,d);
    cube(g,trim,.28,.80,-.11,.29,.038,.23);
   }else if(o.fixture==='kitchen'){
    cube(g,oak,0,.49,0,w,.98,d);
    cube(g,steel,0,1.02,0,w,.075,d);
    for(const x of [-.31,.31])cube(g,trim,x,.83,-d/2-.02,.29,.03,.045);
    cube(g,trim,.22,1.061,0,.46,.023,.54);
   }else{
    cube(g,oak,0,.83,0,w,1.23,d);
    cube(g,fabric,0,1.46,0,w,.08,d);
   }
  }else if(o.kind==='upperMass'){
   const b=o.meta,i=buildings.indexOf(b),height=h-o.low,rt=theme[b.style];
   const wallmap=facades[i%facades.length].clone();wallmap.wrapS=wallmap.wrapT=T.RepeatWrapping;wallmap.repeat.set(Math.max(2,Math.round(w/3.7)),Math.max(1,Math.round(height/3.1)));
   const sideMap=wallmap.clone();sideMap.repeat.x=Math.max(2,Math.round(d/3.7));
   const side=new T.MeshStandardMaterial({map:sideMap,roughness:.74,metalness:.14,emissive:0x172237,emissiveIntensity:.30}),front=side.clone();front.map=wallmap;
   cube(g,b.style==='relay'?rt.panel:[side,side,ink,ink,front,front],0,o.low+height/2,0,w,height,d);
   cube(g,steel,0,h+.09,0,w+.46,.25,d+.42);
   cube(g,ink,w*.21,h+.85,-d*.16,w*.34,1.45,d*.35);
   for(let y=o.low+.2;y<h;y+=3.16)cube(g,trim,0,y,0,w+.11,.087,d+.11);
   for(const x of [-w*.45,w*.45])for(const z of [-d*.45,d*.45])cube(g,trim,x,o.low+height/2,z,.25,height,.25);
   if(b.style==='relay'){
    for(const z of [-d*.50,d*.50])cube(g,rt.glow,0,h+.095,z,w*.91,.047,.074);
    for(const x of [-w*.3,w*.3]){
     cylinder(g,steel,x,h+1.36,-d*.21,.077,2.37);cube(g,steel,x,h+2.28,-d*.21,.81,.062,.09);
     sprite(g,0x76edfc,x,h+2.55,-d*.21,.65,.54);
    }
   }else for(let k=0;k<3;k++)cube(g,steel,w*((k+1)/5-.5),h+.47,d*.31,.71,.76,1.04);
  }else if(o.kind==='roomWall'){
   const rt=theme[o.room],low=o.low??0,height=h-low;
   const panel=cube(g,rt.panel,0,low+height/2,0,w,height,d);
   if(o.story===1&&height>2.6){
    if(!rt.wear){rt.wear=rt.panel.clone();rt.wear.map=fracturedCladding;rt.wear.color.multiplyScalar(1.74);rt.wear.roughness=.96;}
    panel.material=rt.wear;
   }
   cube(g,trim,0,low+.12,0,w+.047,.20,d+.047);
   cube(g,steel,0,h-.062,0,w+.08,.12,d+.08);
   if(height>1.8){
    const alongX=w>d;
    for(let v=-(alongX?w:d)/2+.57;v<(alongX?w:d)/2-.48;v+=1.35){
     const x=alongX?v:0,z=alongX?0:v;
     cube(g,trim,x,low+.82,z,alongX?.031:w+.027,.61,alongX?d+.028:.031);
    }
    cube(g,steel,0,low+1.49,0,w+.022,.05,d+.022);
   }
  }else if(o.kind==='fixture'){
   drawFixture(o.room,o,g);dressFixture(o.room,o,g);
  }else if(o.kind==='car'){
   if(w>d)g.rotation.y=Math.PI/2;
   if(attachWreck(g,o))continue;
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
   if(o.shop)for(const z of [-.591,.591])cube(g,yellow,0,.42,z,1.39,.035,.022);
   cube(g,black,0,1.53,.06,1.76,.18,1.24);
   for(const x of [-.64,.64])for(const z of [-.592,.592])cube(g,o.shop?yellow:cyan,x,.88,z,.11,.82,.024);
   for(const z of [-.60,.60]){
    const label=sign(g,o.shop?'ARMORY':'GRIDWORKS',o.shop?'#ffcb7a':'#a2ffda',1.29,.39,o.shop?'WEAPONRY':'FIELD UPGRADES');
    label.position.set(0,1.11,z);if(z<0)label.rotation.y=Math.PI;
   }
   sprite(g,o.shop?0xffb460:0x82ffce,0,1.58,0,o.shop?2.4:3.0,.62);
   const inner=new T.PointLight(o.shop?0xffbb6b:0x55e7ba,26,7.6,2);inner.position.set(0,2.68,0);g.add(inner);
  }else if(o.kind==='cover'&&o.style==='vault'){
   if(!vaultGlow.has(o.color))vaultGlow.set(o.color,light(o.color));
   const edge=vaultGlow.get(o.color);
   cube(g,ink,0,h*.48,0,w,h*.93,d);
   cube(g,steel,0,h-.065,0,w-.03,.13,d-.03);
   for(const x of [-1,1]){
    cube(g,trim,x*w*.383,h*.44,0,w*.11,h*.76,d+.025);
    cube(g,edge,x*w*.351,h+.009,0,.062,.018,d*.89);
   }
   for(const z of [-1,1])cube(g,edge,0,h-.134,z*(d*.5+.014),w*.66,.039,.023);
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
 const streetLights=[],reflections=[];
 const polePoints=[[-10,-11],[10,11],[-12,12],[12,-12],[-25,-9],[25,11],[8,-28],[-8,28],[-27,9],[28,-10],[-3,17],[4,-17]];
 for(let i=0;i<polePoints.length;i++){
  const [x,z]=polePoints[i],g=at({x,z}), tint=i%3===0?0xe39055:i%3===1?0x51bfff:0x72fff4, mat=light(tint);
  cylinder(g,steel,0,2.7,0,.095,5.4);cube(g,ink,0,.15,0,.36,.3,.36);cube(g,steel,.53,5.25,0,1.14,.09,.11);cube(g,mat,1.05,5.19,0,.6,.07,.29);
  sprite(g,tint,1.05,5.23,0,1.7,.62);
  const fade=new T.Mesh(new T.PlaneGeometry(7,9),new T.MeshBasicMaterial({map:glow,color:tint,blending:T.AdditiveBlending,transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  fade.rotation.x=-Math.PI/2;fade.position.set(1, .025,0);g.add(fade);
  if(i%3!==2){const p=new T.PointLight(tint,18,13,2);p.position.set(.99,4.8,0);g.add(p);streetLights.push(p);}
  for(let j=0;j<3;j++){const puddle=new T.Mesh(new T.PlaneGeometry(.45+random()*1.15,2+random()*5),new T.MeshBasicMaterial({map:glow,color:tint,opacity:.2,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
   puddle.rotation.x=-Math.PI/2;puddle.position.set((random()-.5)*6,.036+j*.001,(random()-.5)*7);g.add(puddle);reflections.push([puddle,j]);}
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
    const panel=sign(g,room.label,'#91ffe0',5.8,.89,room.sub);panel.material.side=T.FrontSide;panel.position.set(1,3.82,z);if(z<0)panel.rotation.y=Math.PI;
    const exitMark=sign(g,'STREET ACCESS','#ffca83',3.1,.35,z<0?'NORTH WALKWAY':'SOUTH WALKWAY');exitMark.material.side=T.FrontSide;exitMark.position.set(1,3.59,z*.94);if(z>0)exitMark.rotation.y=Math.PI;
   }
   const desk=sign(g,'SYSTEMS BAY','#9efbdb',3.14,.42,'ARMOR / WEAPON MODS');desk.position.set(3.4,2.09,-d*.37);
   for(const x of [2.8,3.45,4.1])cube(g,cyan,x,.031,-d*.32,.053,.015,1.12);
   const side=sign(g,'GRIDWORKS','#91ffe0',6.2,.91,room.sub);side.rotation.y=-Math.PI/2;side.position.set(-w/2-.23,3.83,0);
   for(const z of [-4.8,0,4.8]){
    cube(g,cyan,0,h-.18,z,4.4,.07,.16);
    cube(g,steel,0,h-.047,z,4.9,.19,.32);
    sprite(g,0x75ffc9,0,h-.19,z,2.6,.67);
   }
   for(const z of [-4,4]){const warm=z>0;const lum=new T.PointLight(warm?0xffbd77:0x74ffd3,warm?23:17,8.5,2);lum.position.set(0,3.72,z);g.add(lum);}
   for(const x of [-4,4]){cube(g,yellow,x,h-.22,4.6,1.48,.066,.16);sprite(g,0xffc473,x,h-.28,4.6,1.5,.48);}
  }else{
   const name=sign(g,room.label,'#f8c987',5.7,.82,room.sub);name.position.set(0,2.86,-d/2-.13);name.rotation.y=Math.PI;
   const insideLabel=sign(g,room.label,'#f8c987',5.8,.83,room.sub);insideLabel.position.set(0,2.86,-d/2+.20);
   const notice=sign(g,'SHELTER 09','#ffcc93',3.41,.40,'ASSEMBLY POINT');notice.position.set(0,1.95,d/2-.23);notice.rotation.y=Math.PI;
   cube(g,yellow,0,h-.14,0,6,.04,.09);sprite(g,0xffb55d,0,h-.16,0,2,.56);

  }
 }
 // Labelled ground-floor routes. Each opening is cut from the physical wall.
 for(const room of buildings){
  const g=at(room),{w,d,doors,label,sub,color}=room,rt=theme[room.style],hasUpper=!!room.upperDoors;
  const upper=hasUpper?3.35:0;
  cube(g,rt.tile,0,.013,0,w-.24,.023,d-.24);
  const floorStripe=room.style==='relay'?rt.glow:white;
  for(let z=-d/2+1;z<d/2-.65;z+=1.34){
   cube(g,steel,0,.029,z,w-.56,.010,.022);
   if(Math.abs(z)<d*.37)for(const x of [-.75,.75])cube(g,floorStripe,x,.033,z,.06,.014,.53);
  }
  for(let x=-w/2+1.1;x<w/2-.65;x+=1.34)cube(g,steel,x,.029,0,.022,.010,d-.5);
  function door(port,F,above){
   const side=port.face,alongX=side==='north'||side==='south';
   const dir=side==='north'||side==='west'?-1:1;
   const wallPos=dir*(alongX?d:w)/2, x=alongX?port.center:wallPos,z=alongX?wallPos:port.center;
   const angle=side==='north'?Math.PI:side==='east'?Math.PI/2:side==='west'?-Math.PI/2:0;
   const y=F+2.695;
   const a=new T.Group();a.position.set(x,F,z);a.rotation.y=angle;g.add(a);
   for(const signX of [-port.width/2-.054,port.width/2+.054]){
    cube(a,steel,signX,1.38,.015,.101,2.76,.091);
    if(!above)cube(a,rt.glow,signX,1.14,.072,.032,1.47,.036);
   }
   cube(a,steel,0,y-F,.04,port.width+.16,.11,.20);
   cube(a,rt.glow,0,y-F-.046,.126,port.width*.94,.035,.062);
   if(!above){
    const plaque=sign(a,label,color,Math.min(5.6,port.width+.20),.46,sub);plaque.position.set(0,2.99,.254);
    cube(a,white,0,.029,.35,port.width*.63,.014,.14);
    const wash=new T.Mesh(new T.PlaneGeometry(port.width*1.8,3.8),new T.MeshBasicMaterial({map:glow,color:new T.Color(color),blending:T.AdditiveBlending,transparent:true,opacity:.27,depthWrite:false}));
    wash.rotation.x=-Math.PI/2;wash.position.set(0,.045,.45);a.add(wash);
   }
  }
  interiorWear(g,room,sign);disasterDirectory(g,room,trim);
  doors.forEach(d=>door(d,0,false));
  room.upperDoors?.forEach(d=>door(d,upper,true));
  for(const storyY of hasUpper?[0,upper]:[0]){
   dressWall(room,g,w,d,storyY);
   const height=hasUpper?3.08:3.26;
   for(const [strip,z] of [-d*.33,0,d*.33].entries()){
    const l=Math.min(w*.62,7.4);
    cube(g,ink,0,storyY+height-.035,z,l+.28,.15,.27);
    const tube=room.style==="hotel"?warmTube:room.style==="metro"?coldTube:rt.glow;
    if(strip!==1||room.style!=="metro")cube(g,tube,0,storyY+height-.128,z,l,.049,.14);
    if(strip!==1||room.style!=="metro")sprite(g,new T.Color(color).getHex(),0,storyY+height-.16,z,1.48,.39);
   }
   if(room.style==='relay'){
    const arrows=sign(g,storyY?'BALCONY / SOUTH':'RELAY HOUSE',color,3.75,.53,storyY?'STAIRS EAST + WEST':'GROUND CONTROL');arrows.position.set(0,storyY+2.18,-d*.25);
   }else{
    const name=sign(g,label,color,Math.min(w*.7,5.7),.65,sub);
    name.position.set(w*.13,storyY+2.16,-d*.46);
   }
  }
  for(const x of [-w*.42,w*.42])for(const z of [-d*.41,d*.41]){
   cube(g,trim,x,2.9,z,.21,.16,.23);
   cube(g,rt.glow,x,2.83,z,.15,.047,.15);
  }
 }
 // Solid stair-ramp wedges and independent upper slabs allow a ground-level room below them.
 const wedgeMaterial=new T.MeshStandardMaterial({color:0x354855,roughness:.75,metalness:.35,side:T.DoubleSide});
 function makeWedge(o){
  const {x1,x2,z,y1,y2,d}=o,k=d/2,p=new Float32Array([
   x1,.01,z-k,x2,.01,z-k,x2,.01,z+k,x1,.01,z+k,
   x1,y1,z-k,x2,y2,z-k,x2,y2,z+k,x1,y1,z+k
  ]);
  const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(p,3));
  q.setIndex([0,1,5,0,5,4,2,3,7,2,7,6,1,2,6,1,6,5,3,0,4,3,4,7,4,5,6,4,6,7]);
  q.computeVertexNormals();city.add(new T.Mesh(q,wedgeMaterial));
 }
 for(const d of [...elevated,...parkourDecks]){
  const rt=theme[d.id];
  if(d.sub){
   const freight=d.id==='freight';
   for(const z of [d.z-d.d*.5,d.z+d.d*.5]){
    const label=sign(city,d.label,d.color,Math.min(d.w*.7,3.7),.39,d.sub);
    label.position.set(d.x,d.y-.56,z+Math.sign(z-d.z)*.049);
    if(z<d.z)label.rotation.y=Math.PI;
    cube(city,trim,d.x,d.y-.46,z+Math.sign(d.z-z)*.071,d.w,.65,.15);
    cube(city,rt.glow,d.x,d.y-.74,z+Math.sign(z-d.z)*.062,d.w-.18,.025,.045);
   }
   for(let x=d.x-d.w/2+.3;x<d.x+d.w/2-.1;x+=.38){
    for(const side of [-1,1]){
     const tread=cube(city,freight?yellow:cyan,x,d.y+.022,d.z+side*(d.d/2-.29),.13,.018,.39);
     tread.rotation.y=.62*side;
    }
   }
  }
  cube(city,rt.tile,d.x,d.y-.111,d.z,d.w,.221,d.d);
  for(let z=d.z-d.d/2+.42;z<d.z+d.d/2;z+=.53)cube(city,steel,d.x,d.y+.01,z,d.w*.96,.017,.026);
  for(const z of [d.z-d.d/2+.06,d.z+d.d/2-.06])cube(city,rt.glow,d.x,d.y+.026,z,d.w*.97,.018,.076);
  for(const r of d.ramps){
   makeWedge(r);
   const length=Math.hypot(r.x2-r.x1,r.y2-r.y1),tilt=Math.atan2(r.y2-r.y1,r.x2-r.x1);
   for(const offset of [-r.d/2+.08,r.d/2-.08]){
    const x=(r.x1+r.x2)/2,y=(r.y1+r.y2)/2;
    cube(city,steel,x,y+.023,r.z+offset,length,.049,.13).rotation.z=tilt;
    cube(city,rt.glow,x,y+.051,r.z+offset,length,.015,.042).rotation.z=tilt;
   }
   for(let x=r.x1+.26;x<r.x2;x+=.43){
    const y=r.y1+(r.y2-r.y1)*(x-r.x1)/(r.x2-r.x1);
    cube(city,trim,x,y+.018,r.z,.13,.029,r.d*.83);
   }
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

 // Original route plaques reuse canvas signs and do not add collision or new lights.
 for(const m of openingMarks){
  const plaque=sign(city,m.text,m.color,m.w,m.h,m.label);plaque.name=m.name;plaque.material.side=T.FrontSide;
  plaque.position.set(m.x,m.y,m.z);plaque.rotation.y=m.yaw;
  if(m.name==='Town Square east-turn marker')for(const x of [-.28,.28])cube(city,steel,m.x+x,.98,m.z-.075,.055,.38,.055);
  if(m.text.startsWith('BALCONY'))for(const side of [-1,1])cube(city,steel,m.x+side*.72,.40,m.z-.035,.055,.80,.055);
 }
 for(const x of [-1.85,-.54,.78,1.55])cube(city,trim,x,.043,-.31,.36,.014,.39);
 cube(city,steel,2.56,.048,-.31,.57,.023,.37);
 // Batch repeating scenery into shared draw calls; moving props are added after this.
 batchStatic(city);
 const beaconModels=[];
 for(const s of stations){
  const g=at(s),w=weapons[s.weapon],m=light(w.color);
  cube(g,ink,0,.13,0,2.1,.25,1.45);cube(g,steel,0,.55,0,1.75,.62,.89);
  cube(g,black,0,.89,0,1.87,.14,1.02);cube(g,m,0,.82,.5,1.67,.06,.025);
  for(const x of [-.79,.79])cube(g,m,x,.17,.69,.14,.08,.05);
  const plate=sign(g,w.name,'#9cf9f6',2.05,.44,w.class);plate.position.set(0,.55,.46);
  const pick=makeGun(s.weapon);pick.scale.setScalar(.83);g.add(pick);pick.position.set(0,1.22,0);
  const star=sprite(g,w.color,0,1.33,0,2.65,.53);beaconModels.push({pick,star});
 }
 const rainCount=560,rainBuffer=new Float32Array(rainCount*6),rain=new T.BufferGeometry();rain.setAttribute('position',new T.BufferAttribute(rainBuffer,3));
 const rooms=[...buildings,...interiors];
 const drops=Array.from({length:rainCount},()=>{
  const x=random()*86-43,y=random()*24,z=random()*86-43,v=5+random()*8,roof=rooms.find(o=>Math.abs(x-o.x)<o.w/2&&Math.abs(z-o.z)<o.d/2)?.h??-1;
  return [x,y,z,v,roof];
 });
 const fall=new T.LineSegments(rain,new T.LineBasicMaterial({color:0xaaa2a2,transparent:true,opacity:.12,depthWrite:false}));
 fall.frustumCulled=false;fall.name="DistrictRain";scene.add(fall);
 function weather(dt,clock,reduced,stationState,wave){
  fall.visible=!reduced&&budget.rain>0;
  if(!reduced){for(let i=0;i<budget.rain;i++){const p=drops[i],o=i*6;p[1]-=dt*p[3];if(p[1]<0)p[1]+=24;const y=p[1]<p[4]?-8:p[1];rainBuffer.set([p[0],y,p[2],p[0]+.08,y+.43,p[2]-.13],o);}rain.attributes.position.needsUpdate=true;}
  beaconModels.forEach(({pick,star},i)=>{const ready=!stationState[i].taken&&wave>=stationState[i].unlockAt;pick.visible=ready;star.visible=ready;star.material.opacity=.47;pick.position.y=1.27+(reduced?0:Math.sin(clock*2+i)*.15);pick.rotation.y=reduced?.42:clock*.65+i;});
 }
 function setBudget(value){
  budget=value;rain.setDrawRange(0,value.rain*2);route.setBudget(value);
  const bump=value.puddles>1?channels.bumpMap:null;
  if(pavement.bumpMap!==bump){pavement.bumpMap=bump;pavement.needsUpdate=true;}
  for(const [i,light] of streetLights.entries())light.visible=i<value.streetLights;
  for(const [puddle,i] of reflections)puddle.visible=i<value.puddles;
 }
 setBudget(budget);
 return {sprite,weather,setBudget};
}

function batchStatic(root){
 const buckets=new Map();root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material)||!(o.geometry===boxGeo||o.geometry===cylinderGeo))return;
  // Partition otherwise district-wide instances so the built-in frustum can
  // reject whole blocks instead of submitting every copy of a repeated prop.
  const cell=24, x=o.matrixWorld.elements[12],z=o.matrixWorld.elements[14];
  const key=o.geometry.id+':'+o.material.id+':'+Math.floor(x/cell)+':'+Math.floor(z/cell);
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(o);
 });
 for(const list of buckets.values()){
  if(list.length<2)continue;
  const sample=list[0],b=new T.InstancedMesh(sample.geometry,sample.material,list.length);
  list.forEach((o,i)=>{b.setMatrixAt(i,o.matrixWorld);o.removeFromParent();});
  b.name="StaticCityBatch";b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere();root.add(b);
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
