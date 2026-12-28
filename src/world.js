import {streetCover,rearExclusions} from './district-layout.js';
export const bounds=43;
const level=3.35,wall=.42;
const colors={cyan:'#80f7ff',blue:'#91cfff',pink:'#f6a7da',orange:'#ffbf87',green:'#a8ffcb',purple:'#cab4ff'};
const D=(face,center=0,width=3.8)=>({face,center,width});
export const buildings=[
 {x:-22,z:-23,w:18,d:16,h:17,label:'MUNICIPAL',sub:'EMERGENCY INTAKE',style:'civic',color:colors.orange,doors:[D('south'),D('east')]},
 {x:21,z:-23,w:18,d:16,h:22,label:'KILN SYSTEMS',sub:'REACTOR ANNEX',style:'kiln',color:colors.cyan,doors:[D('south'),D('west')]},
 {x:-23,z:23.8,w:19,d:16.8,h:13,label:'METRO / 07',sub:'MEZZANINE • EAST + WEST RAMPS',style:'metro',color:colors.purple,doors:[D('north'),D('east',4.15,3.6),D('south')],upperDoors:[D('east',0,4.2),D('west',0,4.2)]},
 {x:22,z:23,w:18,d:17,h:18,label:'NO VACANCY',sub:'NIGHT DESK',style:'hotel',color:colors.pink,doors:[D('north'),D('west')]},
 {x:-33,z:-3,w:11,d:14,h:12,label:'WAREHOUSE',sub:'SHIPPING & RECEIVING',style:'warehouse',color:colors.orange,doors:[D('east',0,4.4),D('south')]},
 {x:37,z:21,w:7,d:11,h:16,label:'SIGNAL LAB',sub:'COMMUNICATIONS',style:'signal',color:colors.blue,doors:[D('west'),D('north',0,3.25)]},
 {x:-4,z:-38,w:15,d:6,h:9,label:'NORTH GATE',sub:'SECTOR ACCESS',style:'gate',color:colors.green,doors:[D('south',0,4.1),D('east',0,3.2)]},
 {x:6,z:38,w:13,d:6,h:10,label:'SOUTH GATE',sub:'EVACUATION CHECKPOINT',style:'gate',color:colors.pink,doors:[D('north',0,4.1),D('west',0,3.2)]},
 {x:0,z:-4.2,w:10.5,d:7.6,h:6.9,label:'RELAY HOUSE',sub:'OPERATIONS / BALCONY',style:'relay',color:colors.green,doors:[D('south',0,4.35),D('north',0,4.35),D('east',2.72,1.90),D('west',2.72,1.90)],upperDoors:[D('east',0,5.05),D('west',0,5.05),D('south',0,4.2),D('north',0,2.8)]}
];
const cars=[[-8,-22,2.2,4.8,.95,'#512536'],[7,12,2.2,4.7,.95,'#244e62'],[-14,6,4.7,2.25,1,'#89563a'],[18,-5,5.2,2.3,1.15,'#31474d'],[1,-25,2.1,4.6,.95,'#453365'],[-3,25,2.2,5.1,1.05,'#244958'],[24,9,5.1,2.25,1,'#753e3f']];
export const terminal={x:34,z:4};
export const interiors=[
 {x:34,z:4,w:13,d:13,h:4.3,label:'GRIDWORKS',sub:'LIVE UPGRADE STATION'},
 {x:-19,z:11,w:10,d:5.7,h:3.1,label:'09 / TRANSIT',sub:'EVACUATION SHELTER'}
];
export const catwalk={x0:-10,x1:-3,x2:5,x3:12,z:-14,d:4.6,h:2.4};
export const elevated=[
 {id:'relay',label:'RELAY HOUSE',x:0,z:-3.2,w:11.15,d:9.5,y:level,ramps:[
  {x1:-13.25,x2:-5.45,z:-4.2,d:4.45,y1:0,y2:level},
  {x1:5.45,x2:13.25,z:-4.2,d:4.45,y1:level,y2:0}
 ]},
 {id:'metro',label:'METRO / 07',x:-23,z:23.8,w:19.45,d:17.25,y:level,ramps:[
  {x1:-40.5,x2:-32.60,z:23.8,d:4.1,y1:0,y2:level},
  {x1:-13.40,x2:-5.4,z:23.8,d:4.1,y1:level,y2:0}
 ]}
];
// Open elevated structures use the same collision and navigation as indoor floors.
export const parkourDecks=[
 {id:'freight',label:'FREIGHT DECK',sub:'WEST CARGO LINK',color:colors.orange,x:-4,z:10.3,w:5.8,d:4.4,y:2.3,ramps:[
  {x1:-13.3,x2:-6.77,z:10.3,d:3.45,y1:0,y2:2.3},
  {x1:-1.23,x2:5.5,z:10.3,d:3.45,y1:2.3,y2:0}
 ]},
 {id:'cooling',label:'COOLING WALK',sub:'EAST EXCHANGER',color:colors.cyan,x:22,z:-10.7,w:5.8,d:5.1,y:2.65,ramps:[
  {x1:12.5,x2:19.22,z:-10.7,d:3.95,y1:0,y2:2.65},
  {x1:24.78,x2:31.5,z:-10.7,d:3.95,y1:2.65,y2:0}
 ]}
];
const walkableDecks=[...elevated,...parkourDecks];
const ramps=walkableDecks.flatMap(e=>e.ramps);
export const vaultBlocks=[
 {x:-5.1,z:17.1,w:1.48,d:1.46,h:.60,kind:'cover',style:'vault',color:colors.purple},
 {x:-2.7,z:17.3,w:1.62,d:1.69,h:1.0,kind:'cover',style:'vault',color:colors.purple},
 {x:2.7,z:18,w:1.65,d:1.53,h:.68,kind:'cover',style:'vault',color:colors.purple}
];
const shell=[
 [27.5,-.65,.4,3.6],[27.5,8.65,.4,3.6],
 [40.5,4,.4,13],
 [30.2,-2.5,5.4,.44],[38.2,-2.5,4.6,.44],
 [30.2,10.5,5.4,.44],[38.2,10.5,4.6,.44],
 [-17.55,13.85,7.1,.35],[-24,11.9,.35,3.9],[-14,11.9,.35,3.9]
];
function shellAt(b,doors,low,h,story){
 const out=[];
 for(const face of ['north','south','east','west']){
  const alongX=face==='north'||face==='south',span=alongX?b.w:b.d;
  const center=(alongX?b.z:b.x)+(face==='south'||face==='east'?.5:-.5)*(alongX?b.d:b.w);
  const cap=(start,end,bottom,top)=>{
   if(end-start<.025||top-bottom<.025)return;
   const along=(start+end)/2+(alongX?b.x:b.z),l=end-start;
   out.push({x:alongX?along:center,z:alongX?center:along,w:alongX?l:wall,d:alongX?wall:l,low:bottom,h:top,kind:'roomWall',room:b.style,story,face,color:b.color});
  };
  let cursor=-span/2;
  for(const port of doors.filter(d=>d.face===face).sort((a,b)=>a.center-b.center)){
   const a=port.center-port.width/2,z=port.center+port.width/2;
   cap(cursor,a,low,h);cap(a,z,low+2.66,h);cursor=z;
  }
  cap(cursor,span/2,low,h);
 }
 return out;
}
// Each divider provides two separated through routes. Use the same solid
// geometry for the mesh, movement, traces and enemy wayfinding.
export const roomPartitions=[
 {room:'civic',label:'INTAKE / DISPATCH',x:-23,from:-31,to:-15,doors:[-27,-19],width:3.2,low:0,top:3.28},
 {room:'kiln',label:'CONTROL / REACTOR',x:22,from:-31,to:-15,doors:[-27,-19],width:3.2,low:0,top:3.28},
 {room:'hotel',label:'RECEPTION / LOUNGE',x:18,from:14.5,to:31.5,doors:[19,27],width:3.2,low:0,top:3.28},
 {room:'hotel',label:'LOUNGE / SERVICE',x:25.8,from:14.5,to:31.5,doors:[19,27],width:3.2,low:0,top:3.28},
 {room:'metro',label:'TICKETS / CONCOURSE',x:-25.8,from:15.4,to:32.2,doors:[19,25],width:3.35,low:0,top:level-.18},
 {room:'warehouse',label:'RECEIVING / STORAGE',x:-34.9,from:-10,to:4,doors:[-7,-1],width:3.35,low:0,top:3.28}
];
function partitionParts(p){
 const color=buildings.find(r=>r.style===p.room).color;
 const box=(from,to,low,h)=>({x:p.x,z:(from+to)/2,w:wall,d:to-from,low,h,kind:'roomWall',room:p.room,story:p.low?2:1,face:'partition',color});
 const parts=[];
 let cursor=p.from;
 for(const center of p.doors){
  const from=center-p.width/2,to=center+p.width/2;
  parts.push(box(cursor,from,p.low,p.top),box(from,to,p.low+2.58,p.top));
  cursor=to;
 }
 return [...parts,box(cursor,p.to,p.low,p.top)];
}
function fixtures(x,z,w,d,h,type,room,low=0){
 return {x,z,w,d,h:h+low,low,kind:'fixture',fixture:type,room};
}
export const buildingFixtures=[
 fixtures(-27.25,-26.3,3.4,1.25,1.21,'counter','civic'),fixtures(-26.5,-19.4,2.8,1.1,.71,'seats','civic'),fixtures(-17.9,-26.8,1.75,1.2,1.45,'locker','civic'),
 fixtures(25.8,-25.1,3.1,1.25,1.82,'power','kiln'),fixtures(17.1,-24.95,1.8,2.0,1.13,'crate','kiln'),fixtures(27.4,-22.75,2.65,1.3,1.01,'workbench','kiln'),
 fixtures(-27.9,27.3,3.35,1.45,1.16,'counter','metro'),fixtures(-19.9,28.3,2.75,1.15,.75,'seats','metro'),fixtures(-29.6,21.5,2.1,1.12,.74,'seats','metro'),
 fixtures(-28.25,27.2,3.25,1.42,.72,'seats','metro',level),fixtures(-19.7,19.4,2.25,1.1,1.11,'kiosk','metro',level),
 fixtures(28.2,24.2,3.85,1.22,1.15,'counter','hotel'),fixtures(22.4,21.7,2.25,1.3,.74,'seats','hotel'),fixtures(15.6,23.7,1.55,1.12,1.30,'locker','hotel'),
 fixtures(-19.8,-24.8,2.2,.85,1.01,'workbench','civic'),fixtures(18.4,-20.8,2.2,.92,1.12,'workbench','kiln'),
 fixtures(21.9,29.65,2.5,1.03,.75,'seats','hotel'),fixtures(28.8,29.4,1.4,.98,1.42,'locker','hotel'),
 fixtures(-28.35,23.2,1.42,1.04,1.14,'kiosk','metro'),fixtures(-19.65,24.5,1.7,.85,1.13,'kiosk','metro',level),
 fixtures(-36.95,-4.1,1.54,1.62,1.44,'crate','warehouse'),fixtures(-36.15,2.1,1.47,1.33,1.3,'crate','warehouse'),fixtures(-29.7,-6.5,1.7,1.3,1.51,'locker','warehouse'),fixtures(-31.25,1.45,2.0,.9,1.05,'workbench','warehouse'),
 fixtures(39.1,23.6,1.15,2.75,1.76,'power','signal'),fixtures(37,24.9,1.25,1.45,1.17,'kiosk','signal'),
 fixtures(-7.7,-38.9,2.5,1.03,1.17,'counter','gate'),fixtures(-.5,-39.6,1.5,1.04,1.21,'locker','gate'),
 fixtures(8.7,39.1,2.25,1.06,1.20,'counter','gate'),fixtures(3.8,40.1,1.4,.7,.81,'crate','gate'),
 fixtures(-3,-6.3,1.36,1.06,1.36,'locker','relay'),fixtures(3,-2.15,1.36,1.05,1.06,'kiosk','relay'),
 fixtures(-3, -2.2,1.4,1.17,.83,'seats','relay',level),fixtures(2.75,-6.35,1.8,1.15,1.23,'counter','relay',level),
 fixtures(-3.64,1.34,3.77,.31,.79,'rail','relay',level),fixtures(3.64,1.34,3.77,.31,.79,'rail','relay',level)
];
// Flat-roof motorhome. Both doors line up with a completely clear aisle.
const caravanLadders=[
 {bottom:{x:-1,z:27,y:0},top:{x:1,z:27,y:2.76},railX:-.08,railZ:27},
 {bottom:{x:5,z:29,y:0},top:{x:5,z:27,y:2.76},railX:5,railZ:28.48}
];
export const caravan={x:5,z:26,w:9,d:4.4,y:2.76,doorZ:25,ladder:caravanLadders[0],ladders:caravanLadders};
export const coverScreens=[{x:10.4,z:15.05,w:4.7},{x:-9.2,z:-26.5,w:4.7}];
const shellPart=(x,z,w,d,low,h,kind='caravanWall')=>({x,z,w,d,low,h,kind});
const screenParts=coverScreens.flatMap(({x,z,w})=>[
 shellPart(x,z,w,.34,0,1.17,'windowCover'),
 shellPart(x,z,w,.34,2.08,2.55,'windowCover'),
 ...[-1,1].map(side=>shellPart(x+side*(w/2-.55),z,1.1,.34,1.17,2.08,'windowCover'))
]);
const caravanParts=[
 ...[-1,1].map(side=>shellPart(caravan.x,caravan.z+side*caravan.d/2,9,.23,0,2.53)),
 ...[-1,1].flatMap(side=>{
  const x=caravan.x+side*caravan.w/2;
  return [shellPart(x,23.99,.23,.38,0,2.53),shellPart(x,27.21,.23,2.01,0,2.53),
   shellPart(x,25,.23,1.64,2.21,2.53)];
 }),
 shellPart(caravan.x,caravan.z,caravan.w+.1,caravan.d+.1,2.53,caravan.y,'slab'),
 {...fixtures(3.0,27.45,2.2,1.03,.76,'seats','caravan'),kind:'caravanFurniture'},
 {...fixtures(6.0,27.43,1.52,1.05,.78,'table','caravan'),kind:'caravanFurniture'},
 {...fixtures(7.96,27.40,1.38,1.15,1.06,'kitchen','caravan'),kind:'caravanFurniture'},
 {...fixtures(6.8,24.00,2.51,.34,1.48,'bunk','caravan'),kind:'caravanFurniture'}
];
export function ladderEntry(direction){
 const ladder=caravanLadders[Math.abs(direction)-1];
 return direction>0?ladder?.bottom:ladder?.top;
}
export function ladderDirection(actor,objects=world){
 if(objects!==world||actor.climb||actor.onGround===false)return 0;
 for(let i=0;i<caravanLadders.length;i++)for(const direction of [i+1,-i-1]){
  const end=ladderEntry(direction);
  if(Math.abs(end.y-actor.y)<.27&&Math.hypot(end.x-actor.x,end.z-actor.z)<.85)return direction;
 }
 return 0;
}
export function climbLadder(actor,dt,direction=0){
 if(direction&&!actor.climb&&ladderEntry(direction)){actor.climb={direction,t:0};actor.slide=0;}
 const c=actor.climb;if(!c)return false;
 const {bottom,top,railX,railZ}=caravanLadders[Math.abs(c.direction)-1];
 c.t=Math.min(1,c.t+dt/1.28);
 const t=c.direction>0?c.t:1-c.t;
 const mix=(a,b,d)=>a+(b-a)*d;
 const along=(from,rail,to)=>t<.18?mix(from,rail,t/.18):t>.82?mix(rail,to,(t-.82)/.18):rail;
 actor.x=along(bottom.x,railX,top.x);
 actor.y=top.y*Math.max(0,Math.min(1,(t-.18)/.64));
 actor.z=along(bottom.z,railZ,top.z);actor.vy=0;actor.vx=0;actor.vz=0;
 if('onGround' in actor)actor.onGround=c.t===1;
 if(c.t===1)actor.climb=null;
 return true;
}
const street=[
 ...buildings.flatMap(b=>{
  const multilevel=!!b.upperDoors,lowRoof=multilevel?level-.18:3.28,roof=multilevel?6.58:3.46;
  return [
   ...shellAt(b,b.doors,0,lowRoof,1),
   ...multilevel?shellAt(b,b.upperDoors,level,6.51,2):[],
   {x:b.x,z:b.z,w:b.w+.1,d:b.d+.1,low:roof,h:b.h,kind:'upperMass',meta:b}
  ];
 }),
 ...roomPartitions.flatMap(partitionParts),
 ...walkableDecks.map(e=>({x:e.x,z:e.z,w:e.w,d:e.d,low:e.y-.22,h:e.y,kind:'slab'})),
 ...buildingFixtures,
 ...vaultBlocks
];
export const weaponShop={x:12,z:7,name:'Switchyard Armory'};
export const lampPosts=[[-10,-11],[10,11],[-12,12],[12,-12],[-25,-9],[25,11],[8,-28],[-8,28],[-27,9],[28,-7.3],[-1.1,16.7],[4,-17]];
export const stations=[
 {x:-17,z:0,weapon:'smg'},
 {x:18,z:2,weapon:'ar'},
 {x:7,z:-20,weapon:'scatter'},
 {x:0,z:20,weapon:'rail'},
 {x:-24,z:2.8,weapon:'laser'}
];
const cacheBodies=stations.flatMap(({x,z})=>[
 {x,z,w:2.1,d:1.45,h:.26,kind:'cover',renderElsewhere:true},
 {x,z,w:1.87,d:1.02,low:.26,h:.96,kind:'cover',renderElsewhere:true}
]);
const lampBodies=lampPosts.flatMap(([x,z])=>[
 {x,z,w:.36,d:.36,h:.30,kind:'fixture',renderElsewhere:true},
 {x,z,w:.19,d:.19,low:.30,h:5.4,kind:'fixture',renderElsewhere:true}
]);
const canopyPosts=interiors.flatMap(({x,z,w,d,h})=>[-1,1].flatMap(sx=>[-1,1].map(sz=>({
 x:x+sx*w*.46,z:z+sz*d*.46,w:.18,d:.20,h:h*1.01,kind:'fixture',renderElsewhere:true
}))));
const deckFascia=parkourDecks.flatMap(({x,z,w,d,y})=>[-1,1].map(side=>({
 x,z:z+side*(d*.5-.071),w,d:.15,low:y-.785,h:y-.135,kind:'fixture',renderElsewhere:true
})));
export const world=[
 ...street,
 ...caravanParts,
 ...screenParts,
 ...cars.map(([x,z,w,d,h,color])=>({x,z,w,d,h:Math.max(h,1.29),color,kind:'car'})),
 ...shell.map(([x,z,w,d],i)=>({x,z,w,d,h:i<7?4.25:2.95,kind:'shell'})),
 {x:34,z:4,w:1.8,d:1.3,h:1.56,kind:'terminal'},
 {x:weaponShop.x,z:weaponShop.z,w:1.72,d:1.1,h:1.56,kind:'terminal',shop:true},
 {x:31.05,z:.35,w:2.65,d:.85,h:1.12,kind:'cover',style:'utility'},
 {x:38.0,z:7.7,w:2.48,d:.91,h:1.13,kind:'cover',style:'utility'},
 ...interiors.map(o=>({x:o.x,z:o.z,w:o.w+.62,d:o.d+.62,h:o.h+.30,low:o.h-.07,kind:'ceiling'})),
 ...streetCover,
 ...rearExclusions,
 ...cacheBodies,
 ...lampBodies,
 ...canopyPosts,
 ...deckFascia,
 ...[[-44,0,2,90],[44,0,2,90],[0,-44,90,2],[0,44,90,2]].map(([x,z,w,d])=>({x,z,w,d,h:4,kind:'wall'}))
];
export const insertionGates=[
 ['n',-1,-34],['n',8,-36],
 ['ne',10,-29],['ne',32,-20],
 ['e',34,-8],['e',26,0],
 ['se',36,13],['se',33,29],
 ['s',10,31],['s',0,33],
 ['sw',-12,31],['sw',-34,17],
 ['w',-37,7],['w',-26,2],
 ['nw',-35,-16],['nw',-13,-33]
].map(([sector,x,z])=>({sector,x,z}));
export const contractSites=[
 {id:'gate-hall',label:'North Gate Hall',x:-4,y:0,z:-38},
 {id:'municipal-steps',label:'Municipal Steps',x:-22,y:0,z:-16.4},
 {id:'kiln-approach',label:'Kiln Approach',x:21,y:0,z:-13.7},
 {id:'relay-balcony',label:'Relay Balcony',x:0,y:level,z:1},
 {id:'metro-mezzanine',label:'Metro Mezzanine',x:-23,y:level,z:23.8},
 {id:'signal-lab',label:'Signal Lab',x:37,y:0,z:20},
 {id:'hotel-door',label:'Hotel Entrance',x:22,y:0,z:12.4},
 ...parkourDecks.map(({id,label,x,y,z})=>({id,label,x,y,z}))
];
export const position={x:0,z:6,yaw:0};
export function groundAt(x,z){
 const a=catwalk;if(Math.abs(z-a.z)>a.d/2||x<a.x0||x>a.x3)return 0;
 if(x<a.x1)return a.h*(x-a.x0)/(a.x1-a.x0);
 if(x>a.x2)return a.h*(a.x3-x)/(a.x3-a.x2);
 return a.h;
}
function rampHeight(x,z){
 for(const a of ramps)if(x>=a.x1&&x<=a.x2&&Math.abs(z-a.z)<=a.d/2)return a.y1+(a.y2-a.y1)*(x-a.x1)/(a.x2-a.x1);
 return 0;
}
const streetHeight=(x,z)=>Math.max(groundAt(x,z),rampHeight(x,z));
function within(o,x,z,r=0){return Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r;}
export function upgradeNear(x,z){return Math.hypot(terminal.x-x,terminal.z-z)<2.7;}
export function supportAt(x,z,feet,objects=world,maxStep=.46){
 let y=streetHeight(x,z);
 for(const o of objects)if(o.kind==='slab'&&within(o,x,z)&&o.h<=feet+maxStep)y=Math.max(y,o.h);
 return y;
}
function rampBlocksFootprint(x,z,feet,r){
 for(const a of traceRamps){
  const edgeX=Math.max(a.x1,Math.min(a.x2,x)),dz=Math.max(0,Math.abs(z-a.z)-a.d/2);
  if((edgeX-x)**2+dz**2>=r*r)continue;
  const top=a.y1+a.slope*(edgeX-a.x1);
  // Protect the side of a solid ramp without expanding the uphill surface
  // along an ascent; the centre height already follows that surface.
  if(top>feet+(dz===0&&edgeX!==x?.29:.14))return true;
 }
 return false;
}
export function clearAt(x,z,r=.38,objects=world,feet=streetHeight(x,z),bodyHeight=1.68){
 if(Math.abs(x)>=bounds-r||Math.abs(z)>=bounds-r||rampBlocksFootprint(x,z,feet,r))return false;
 return !objects.some(o=>o.h>feet+.095&&(o.low??0)<feet+bodyHeight&&within(o,x,z,o.kind==='slab'&&o.h-feet<=.36?0:r));
}
export const stanceHeight=stance=>stance==='slide'?.73:stance==='crouch'?1.20:1.68;
export const actorClearance=body=>body.kind==='hound'?.98:body.kind==='heavy'?2.0:stanceHeight(body.stance);
export function slide(body,dx,dz,r=.38,objects=world,air=false){
 const feet=body.y??streetHeight(body.x,body.z);
 // A projectile or actor above a ledge may cross its edge, but not gift a step up.
 const bodyHeight=actorClearance(body);
 const can=(x,z)=>{
  const floor=streetHeight(x,z);
  if(floor>feet+(air?.13:.49))return false;
  const leaning=air?feet:Math.max(feet,floor);
  return clearAt(x,z,r,objects,leaning,bodyHeight);
 };
 // Subdivide larger displacement so a lagged dash cannot skip thin geometry.
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.19));
 for(let i=0;i<n;i++){
  if(can(body.x+dx/n,body.z))body.x+=dx/n;
  if(can(body.x,body.z+dz/n))body.z+=dz/n;
 }
}
// Sweep the player's head during a rising jump so balcony floors stay solid from below.
export function ceilingAbove(x,z,head,nextHead,objects=world,radius=.23){
 let ceiling=Infinity;
 for(const o of objects){
  const low=o.low??0;
  if(low>0&&low>=head-.025&&low<=nextHead+.025&&within(o,x,z,radius))ceiling=Math.min(ceiling,low);
 }
 return ceiling;
}
export function safeEyeHeight(player,bob=0,objects=world,nearRadius=.085){
 const {x,z,y,eye}=player;
 let top=y+eye+bob;
 for(const o of objects){
  const low=o.low??0;
  if(low>y+.12&&low<top+nearRadius&&within(o,x,z,nearRadius))top=Math.min(top,low-nearRadius);
 }
 return top;
}
export function groundUnder(x,z,feet,objects=world){
 let y=supportAt(x,z,feet,objects,.15);
 for(const o of objects)if(['cover','fixture','car','terminal'].includes(o.kind)&&within(o,x,z,.17)&&o.h<=feet+.13)y=Math.max(y,o.h);
 return y;
}
export function floorLine(x,z,tx,tz,y=streetHeight(x,z),ty=streetHeight(tx,tz),objects=world){
 const d=Math.hypot(tx-x,tz-z),n=Math.ceil(d/.34);let last=y;
 for(let i=1;i<=n;i++){
  const h=supportAt(x+(tx-x)*i/n,z+(tz-z)*i/n,last,objects,.46);
  if(Math.abs(h-last)>.55)return false;last=h;
 }
 return Math.abs(last-ty)<.51;
}
// Unlike a centre ray, check the same width and height the mover needs.
// Broad-phase candidates first so long clear street approaches are cheap.
export function walkLine(from,to,r=.56,objects=world,bodyHeight=1.68){
 const xlo=Math.min(from.x,to.x)-r,xhi=Math.max(from.x,to.x)+r;
 const zlo=Math.min(from.z,to.z)-r,zhi=Math.max(from.z,to.z)+r;
 const candidates=objects.filter(o=>o.x+o.w/2>xlo&&o.x-o.w/2<xhi&&o.z+o.d/2>zlo&&o.z-o.d/2<zhi);
 const dx=to.x-from.x,dz=to.z-from.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.28));
 let previous=from.y;
 for(let i=1;i<=n;i++){
  const x=from.x+dx*i/n,z=from.z+dz*i/n,h=supportAt(x,z,previous,candidates);
  if(Math.abs(h-previous)>.52||!clearAt(x,z,r,candidates,h,bodyHeight))return false;
  previous=h;
 }
 return Math.abs(previous-to.y)<.53;
}
export function rayBox(origin,dir,b,max){
 let lo=0,hi=max;
 for(const [axis,a,z] of [['x',b.x-b.w/2,b.x+b.w/2],['y',b.low??0,b.h],['z',b.z-b.d/2,b.z+b.d/2]]){
  const v=dir[axis],o=origin[axis];
  if(Math.abs(v)<1e-8){if(o<a||o>z)return Infinity;continue;}
  const p=(a-o)/v,q=(z-o)/v;
  lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
  if(lo>hi)return Infinity;
 }
 return lo;
}
// Clip against the volume below each inclined top (convex wedge).
const traceRamps=[...ramps,...[
 [catwalk.x0,catwalk.x1,0,catwalk.h],
 [catwalk.x1,catwalk.x2,catwalk.h,catwalk.h],
 [catwalk.x2,catwalk.x3,catwalk.h,0]
].map(([x1,x2,y1,y2])=>({x1,x2,y1,y2,z:catwalk.z,d:catwalk.d}))].map(a=>({...a,slope:(a.y2-a.y1)/(a.x2-a.x1)}));
function rayWedge(o,v,a,max){
 let lo=0,hi=max;
 const clip=(outside,rate)=>{
  if(Math.abs(rate)<1e-9)return outside<=0;
  const t=-outside/rate;
  if(rate<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
  return lo<=hi;
 };
 return clip(a.x1-o.x,-v.x)&&clip(o.x-a.x2,v.x)&&
  clip(a.z-a.d/2-o.z,-v.z)&&clip(o.z-a.z-a.d/2,v.z)&&
  clip(-o.y,-v.y)&&clip(o.y-a.y1-a.slope*(o.x-a.x1),v.y-a.slope*v.x)?lo:Infinity;
}
export function solidRay(origin,dir,max,objects=world){
 let dst=max;
 const endX=origin.x+max*dir.x,endZ=origin.z+max*dir.z,endY=origin.y+max*dir.y;
 const xlo=Math.min(origin.x,endX),xhi=Math.max(origin.x,endX),zlo=Math.min(origin.z,endZ),zhi=Math.max(origin.z,endZ),ylo=Math.min(origin.y,endY),yhi=Math.max(origin.y,endY);
 for(const o of objects){
  if(o.movementOnly||o.x+o.w/2<xlo||o.x-o.w/2>xhi||o.z+o.d/2<zlo||o.z-o.d/2>zhi||o.h<ylo||(o.low??0)>yhi)continue;
  dst=Math.min(dst,rayBox(origin,dir,o,dst));
 }
 if(dir.y<-.001)dst=Math.min(dst,-origin.y/dir.y);
 for(const ramp of traceRamps){
  if(ramp.x2<xlo||ramp.x1>xhi||ramp.z+ramp.d/2<zlo||ramp.z-ramp.d/2>zhi||Math.max(ramp.y1,ramp.y2)<ylo)continue;
  dst=Math.min(dst,rayWedge(origin,dir,ramp,dst));
 }
 return dst;
}
export function sight(x,y,z,tx,ty,tz,objects=world){
 const dx=tx-x,dy=ty-y,dz=tz-z,l=Math.hypot(dx,dy,dz);
 if(l<.01)return true;
 return solidRay({x,y,z},{x:dx/l,y:dy/l,z:dz/l},l,objects)>=l-.045;
}
export function blocked(x,z,tx,tz,y=1.1,objects=world){return !sight(x,y,z,tx,y,tz,objects);}
const navCache=new WeakMap();
export function navigation(objects=world){
 if(navCache.has(objects))return navCache.get(objects);
 const cell=2,n=42,min=-42,nodes=[],cells=Array.from({length:n*n},()=>[]);
 const ix=v=>Math.max(0,Math.min(n-1,Math.floor((v-min)/cell)));
 const id=(x,z)=>ix(z)*n+ix(x);
 const slabs=objects.filter(o=>o.kind==='slab');
 for(let i=0;i<cells.length;i++){
  const x=min+(i%n+.5)*cell,z=min+(Math.floor(i/n)+.5)*cell,base=streetHeight(x,z);
  const floors=[base,...slabs.filter(o=>within(o,x,z)&&o.h>base+.035).map(o=>o.h)];
  for(const y of floors)if(clearAt(x,z,.68,objects,y)){
   cells[i].push(nodes.length);nodes.push({x,z,y,cell:i,links:[]});
  }
 }
 const linkable=(a,b)=>walkLine(a,b,.56,objects);
 for(const a of nodes){
  const i=a.cell,col=i%n;
  for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){
   if(col+dx<0||col+dx>=n)continue;
   for(const k of cells[i+dx+dz*n]??[]){
    const b=nodes[k];if(Math.abs(b.y-a.y)<1.1&&linkable(a,b))a.links.push(k);
   }
  }
 }
 const ladderLinks=new Map();
 if(objects===world){
  const exact=p=>nodes.findIndex(q=>q.x===p.x&&q.z===p.z&&Math.abs(q.y-p.y)<.025);
  let index=0;
  for(const {top,bottom} of caravanLadders){
   const climbFrom=exact(bottom),climbTo=exact(top);index++;
   if(climbFrom<0||climbTo<0)continue;
   nodes[climbFrom].links.push(climbTo);nodes[climbTo].links.push(climbFrom);
   ladderLinks.set(climbTo,{from:climbFrom,direction:index});
   ladderLinks.set(climbFrom,{from:climbTo,direction:-index});
  }
 }
 const near=raw=>{
  const q={...raw,y:raw.y??streetHeight(raw.x,raw.z)};const ox=ix(q.x),oz=ix(q.z);
  let best=-1,d=Infinity,backup=-1,bd=Infinity;
  for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){
   if(ox+x<0||ox+x>=n||oz+z<0||oz+z>=n)continue;
   for(const k of cells[id(q.x+x*cell,q.z+z*cell)]){
    const c=nodes[k],m=Math.hypot(c.x-q.x,c.z-q.z,(c.y-q.y)*1.65);
    if(m<bd){backup=k;bd=m;}
    if(m>=d||!linkable(c,q))continue;d=m;best=k;
   }
  }
  return best<0?backup:best;
 };
 const routeTo=(p,q)=>{
  const a=near(p),b=near(q);
  if(a<0||b<0||a===b)return [];
  const open=[a],prev=new Int32Array(nodes.length).fill(-1),g=new Float32Array(nodes.length).fill(Infinity),closed=new Uint8Array(nodes.length),goal=nodes[b];
  const h=i=>Math.hypot(nodes[i].x-goal.x,nodes[i].z-goal.z);g[a]=0;
  while(open.length){
   let k=0;for(let j=1;j<open.length;j++)if(g[open[j]]+h(open[j])<g[open[k]]+h(open[k]))k=j;
   const v=open.splice(k,1)[0];if(closed[v])continue;
   if(v===b){
    const route=[];for(let j=v;j!==a&&j>=0;j=prev[j]){const {x,y,z}=nodes[j],from=prev[j];
     const possible=ladderLinks.get(j),climb=possible?.from===from?possible.direction:0;
     if(climb)route.push({x,y,z,climb});else route.push({x,y,z});}
    route.reverse();
    const first=route[0],start={x:p.x,z:p.z,y:p.y??streetHeight(p.x,p.z)};
    if(first&&!walkLine(start,first,.56,objects)){
     const {x,y,z}=nodes[a];
     if(Math.hypot(start.x-x,start.z-z,start.y-y)>.35)route.unshift({x,y,z});
    }
    return route;
   }
   closed[v]=1;
   for(const u of nodes[v].links)if(!closed[u]){
    const distance=g[v]+Math.hypot(nodes[v].x-nodes[u].x,nodes[v].z-nodes[u].z)+Math.abs(nodes[v].y-nodes[u].y)*.22;
    if(distance>=g[u])continue;g[u]=distance;prev[u]=v;open.push(u);
   }
  }
  return [];
 };
 navCache.set(objects,routeTo);return routeTo;
}
