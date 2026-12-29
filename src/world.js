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
const barriers=[[-13,.6,2.4,.85,.84],[-9,1.6,1.45,.85,.84],[11,3,2.6,.9,.82],[9,3,1,.9,.82],[-4,-9.8,1.3,1.3,1.35],[3,8,1.6,1.15,1.15],[9,-32,3.2,1.05,1],[-8,32,3.2,1.05,1],[-21,-7,3.5,1.7,1.6],[25,16.9,2.1,1.6,1.2],[-3,2.1,1.1,1.1,1.08],[15,7,2.7,.65,1.34],[18.2,7,2.2,.65,.82],[-15,-5,3.1,.57,1.17],[-18,-5,2.1,.57,.75],[10,18,4,.62,1.2],[-12,15,.6,3,1.35],[21,3,2.1,.9,.89],[-6,14,2.8,.75,.95],[17,11.4,2.2,.72,.9],[-11,-23,1.0,2.4,1.0]];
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
 {x:-26,z:-8.4,w:1.55,d:1.65,h:.65,kind:'cover',style:'vault',color:colors.orange},
 {x:-22.15,z:-8.25,w:1.78,d:1.62,h:.95,kind:'cover',style:'vault',color:colors.orange},
 {x:20.2,z:-6.6,w:1.62,d:1.35,h:.62,kind:'cover',style:'vault',color:colors.cyan},
 {x:23.55,z:-6.45,w:1.78,d:1.57,h:.96,kind:'cover',style:'vault',color:colors.cyan},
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
function fixtures(x,z,w,d,h,type,room,low=0){
 return {x,z,w,d,h:h+low,low,kind:'fixture',fixture:type,room};
}
export const buildingFixtures=[
 fixtures(-25.8,-26.3,4.4,1.25,1.21,'counter','civic'),fixtures(-26.5,-19.4,2.8,1.1,.71,'seats','civic'),fixtures(-18.7,-26.8,1.75,1.2,1.45,'locker','civic'),
 fixtures(24.9,-25.1,3.1,1.25,1.82,'power','kiln'),fixtures(17.1,-25.75,1.8,2.0,1.13,'crate','kiln'),fixtures(25.8,-18.9,2.65,1.3,1.01,'workbench','kiln'),
 fixtures(-27.9,27.3,3.35,1.45,1.16,'counter','metro'),fixtures(-19.9,28.3,2.75,1.15,.75,'seats','metro'),fixtures(-26.8,19.5,2.1,1.12,.74,'seats','metro'),
 fixtures(-26.8,27.2,3.7,1.42,.72,'seats','metro',level),fixtures(-19.7,19.4,2.25,1.1,1.11,'kiosk','metro',level),
 fixtures(26,26.4,3.85,1.22,1.15,'counter','hotel'),fixtures(25.1,19.7,2.65,1.3,.74,'seats','hotel'),fixtures(18.45,26.1,1.55,1.12,1.30,'locker','hotel'),
 fixtures(-35.4,-6.7,2.03,1.62,1.44,'crate','warehouse'),fixtures(-34.40,1.5,2,1.58,1.3,'crate','warehouse'),fixtures(-29.7,-6.5,1.7,1.3,1.51,'locker','warehouse'),
 fixtures(39.1,23.6,1.15,2.75,1.76,'power','signal'),fixtures(37,24.9,1.25,1.45,1.17,'kiosk','signal'),
 fixtures(-7.7,-38.9,2.5,1.03,1.17,'counter','gate'),fixtures(-.5,-39.6,1.5,1.04,1.21,'locker','gate'),
 fixtures(8.7,39.1,2.25,1.06,1.20,'counter','gate'),fixtures(3.8,40.1,1.4,.7,.81,'crate','gate'),
 fixtures(-3,-6.3,1.36,1.06,1.36,'locker','relay'),fixtures(3,-2.15,1.36,1.05,1.06,'kiosk','relay'),
 fixtures(-3, -2.2,1.4,1.17,.83,'seats','relay',level),fixtures(2.75,-6.35,1.8,1.15,1.23,'counter','relay',level),
 fixtures(-3.64,1.34,3.77,.31,.79,'rail','relay',level),fixtures(3.64,1.34,3.77,.31,.79,'rail','relay',level)
];
// Flat-roof motorhome. Both doors line up with a completely clear aisle.
export const caravan={x:5,z:26,w:9,d:4.4,y:2.76,doorZ:25,
 ladder:{bottom:{x:-1,z:27,y:0},top:{x:1,z:27,y:2.76},railX:-.08}};
export const coverScreens=[{x:10.4,z:15.05,w:4.7},{x:-9.2,z:-26.5,w:4.7}];
const shellPart=(x,z,w,d,low,h,kind='caravanWall')=>({x,z,w,d,low,h,kind});
const screenParts=coverScreens.flatMap(({x,z,w})=>[
 shellPart(x,z,w,.34,0,1.17,'windowCover'),
 shellPart(x,z,w,.34,2.08,2.55,'windowCover'),
 ...[-1,1].map(side=>shellPart(x+side*(w/2-.55),z,1.1,.34,1.17,2.08,'windowCover'))
]);
const caravanRoof={...shellPart(caravan.x,caravan.z,caravan.w+.1,caravan.d+.1,2.53,caravan.y,'slab'),feature:'caravanRoof'};
const hasCaravan=objects=>objects.some(o=>o.feature==='caravanRoof');
const caravanParts=[
 ...[-1,1].map(side=>shellPart(caravan.x,caravan.z+side*caravan.d/2,9,.23,0,2.53)),
 ...[-1,1].flatMap(side=>{
  const x=caravan.x+side*caravan.w/2;
  return [shellPart(x,23.99,.23,.38,0,2.53),shellPart(x,27.21,.23,2.01,0,2.53),
   shellPart(x,25,.23,1.64,2.21,2.53)];
 }),
 caravanRoof,
 {...fixtures(3.0,27.45,2.2,1.03,.76,'seats','caravan'),kind:'caravanFurniture'},
 {...fixtures(6.0,27.43,1.52,1.05,.78,'table','caravan'),kind:'caravanFurniture'},
 {...fixtures(7.96,27.40,1.38,1.15,1.06,'kitchen','caravan'),kind:'caravanFurniture'},
 {...fixtures(6.8,24.00,2.51,.34,1.48,'bunk','caravan'),kind:'caravanFurniture'}
];
export function ladderDirection(actor,objects=world){
 if(actor.climb||actor.onGround===false||!hasCaravan(objects))return 0;
 for(const [end,direction] of [[caravan.ladder.bottom,1],[caravan.ladder.top,-1]])
  if(Math.abs(end.y-actor.y)<.27&&Math.hypot(end.x-actor.x,end.z-actor.z)<.85)return direction;
 return 0;
}
export function climbLadder(actor,dt,direction=0){
 if(direction&&!actor.climb){actor.climb={direction,t:0};actor.slide=0;}
 const c=actor.climb;if(!c)return false;
 const {bottom,top,railX}=caravan.ladder;
 c.t=Math.min(1,c.t+dt/1.28);
 const t=c.direction===1?c.t:1-c.t;
 const mix=(a,b,d)=>a+(b-a)*d;
 actor.x=t<.18?mix(bottom.x,railX,t/.18):t>.82?mix(railX,top.x,(t-.82)/.18):railX;
 actor.y=top.y*Math.max(0,Math.min(1,(t-.18)/.64));
 actor.z=top.z;actor.vy=0;actor.vx=0;actor.vz=0;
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
 ...walkableDecks.map(e=>({x:e.x,z:e.z,w:e.w,d:e.d,low:e.y-.22,h:e.y,kind:'slab'})),
 ...buildingFixtures,
 ...vaultBlocks
];
// No-access yards cover the closed perimeter faces, not the street or door approaches.
// Metro has an upper-level west entrance: its ramp corridor is deliberately open.
const yard=(x0,x1,z0,z1,face)=>({x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,h:40,kind:'closedYard',face});
export const closedYards=[
 yard(-43,-31,-31,-15,'Municipal west'),yard(-31,-13,-43,-31,'Municipal north'),
 yard(30,43,-31,-15,'Kiln east'),yard(12,30,-43,-31,'Kiln north'),
 yard(-43,-32.5,15.4,21.3,'Metro west north of ramp'),yard(-43,-32.5,26.3,32.2,'Metro west south of ramp'),
 yard(13,31,31.5,43,'Night Desk south'),
 // The shared Signal west-door approach remains walkable along the east side.
 yard(31,31.8,14.5,18.5,'Night Desk east north'),yard(31,31.8,23.5,31.5,'Night Desk east south'),
 yard(-43,-38.5,-10,4,'Warehouse west'),yard(-38.5,-27.5,-13,-10,'Warehouse north'),
 yard(40.5,43,15.5,26.5,'Signal east'),yard(33.5,43,26.5,31.5,'Signal south'),
 yard(-11.5,3.5,-43,-41,'North Gate north'),yard(-14,-11.5,-41,-35,'North Gate west'),
 yard(-.5,12.5,41,43,'South Gate south'),yard(12.5,15,35,41,'South Gate east')
];
export const weaponShop={x:12,z:7,name:'Switchyard Armory'};
export const world=[
 ...street,
 ...closedYards,
 ...caravanParts,
 ...screenParts,
 ...cars.map(([x,z,w,d,h,color])=>({x,z,w,d,h:Math.max(h,1.29),color,kind:'car'})),
 ...shell.map(([x,z,w,d],i)=>({x,z,w,d,h:i<7?4.25:2.95,kind:'shell'})),
 {x:34,z:4,w:1.8,d:1.3,h:1.56,kind:'terminal'},
 {x:weaponShop.x,z:weaponShop.z,w:1.72,d:1.1,h:1.56,kind:'terminal',shop:true},
 ...[[31,.4],[31,7.7],[38,7.4],[38,.6]].map(([x,z])=>({x,z,w:1.96,d:1.03,h:1.30,kind:'cover'})),
 {x:-19,z:12.53,w:6,d:.38,h:.58,kind:'cover'},
 ...interiors.map(o=>({x:o.x,z:o.z,w:o.w+.62,d:o.d+.62,h:o.h+.30,low:o.h-.07,kind:'ceiling'})),
 ...barriers.map(([x,z,w,d,h])=>({x,z,w,d,h,kind:'cover'})),
 ...[[-44,0,2,90],[44,0,2,90],[0,-44,90,2],[0,44,90,2]].map(([x,z,w,d])=>({x,z,w,d,h:4,kind:'wall'}))
];
export const stations=[
 {x:-17,z:0,weapon:'smg'},
 {x:18,z:2,weapon:'ar'},
 {x:7,z:-20,weapon:'scatter'},
 {x:0,z:20,weapon:'rail'},
 {x:-24,z:2.8,weapon:'laser'}
];
export const insertionGates=[
 ['n',-1,-34],['n',8,-36],
 ['ne',10,-29],['ne',33,-12],
 ['e',34,-8],['e',26,0],
 ['se',36,13],['se',24,12.4],
 ['s',10,31],['s',0,33],
 ['sw',-12,31],['sw',-35,12],
 ['w',-37,7],['w',-26,2],
 ['nw',-23,-13.1],['nw',-10,-34]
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
const collisionRamps=[...ramps,...[
 [catwalk.x0,catwalk.x1,0,catwalk.h],
 [catwalk.x1,catwalk.x2,catwalk.h,catwalk.h],
 [catwalk.x2,catwalk.x3,catwalk.h,0]
].map(([x1,x2,y1,y2])=>({x1,x2,y1,y2,z:catwalk.z,d:catwalk.d}))].map(a=>({...a,slope:(a.y2-a.y1)/(a.x2-a.x1)}));
function rampContact(a,x,z,r){
 const edge=Math.max(a.x1,Math.min(a.x2,x)),dz=Math.max(0,Math.abs(z-a.z)-a.d/2);
 if((edge-x)**2+dz**2>=r*r)return null;
 return {height:a.y1+a.slope*(edge-a.x1),end:dz===0&&edge!==x};
}
function rampBlocksFootprint(x,z,feet,r){
 for(const a of collisionRamps){
  const contact=rampContact(a,x,z,r);
  if(contact&&contact.height>feet+(contact.end?.29:.14))return true;
 }
 return false;
}
function within(o,x,z,r=0){return Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r;}
export function upgradeNear(x,z){return Math.hypot(terminal.x-x,terminal.z-z)<2.7;}
export function supportAt(x,z,feet,objects=world,maxStep=.46){
 let y=streetHeight(x,z);
 for(const o of objects)if(o.kind==='slab'&&within(o,x,z)&&o.h<=feet+maxStep)y=Math.max(y,o.h);
 return y;
}
export function clearAt(x,z,r=.38,objects=world,feet=streetHeight(x,z),bodyHeight=1.68){
 return Math.abs(x)<bounds-r&&Math.abs(z)<bounds-r&&!objects.some(o=>o.h>feet+.095&&(o.low??0)<feet+bodyHeight&&within(o,x,z,o.kind==='slab'?0:r));
}
// Wider player hull and camera clearance must not change the established AI navigation lattice.
export function playerClearAt(x,z,r=.38,objects=world,feet=streetHeight(x,z),bodyHeight=1.68){
 return Math.abs(x)<bounds-r&&Math.abs(z)<bounds-r&&!rampBlocksFootprint(x,z,feet,r)&&!objects.some(o=>o.h>feet+.095&&(o.low??0)<feet+bodyHeight&&within(o,x,z,o.kind==='slab'&&o.h-feet<=.36?0:r));
}
export const stanceHeight=stance=>stance==='slide'?.73:stance==='crouch'?1.20:1.68;
export function slide(body,dx,dz,r=.38,objects=world,air=false){
 const feet=body.y??streetHeight(body.x,body.z);
 // A projectile or actor above a ledge may cross its edge, but not gift a step up.
 const bodyHeight=body.kind==='hound'?.98:body.kind==='heavy'?2.0:stanceHeight(body.stance);
 const can=(x,z)=>{
  const floor=streetHeight(x,z);
  if(floor>feet+(air?.13:.49))return false;
  const leaning=air?feet:Math.max(feet,floor);
  return (body.kind?clearAt:playerClearAt)(x,z,r,objects,leaning,bodyHeight);
 };
 const steps=body.kind?1:Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.19));
 for(let i=0;i<steps;i++){
  if(can(body.x+dx/steps,body.z))body.x+=dx/steps;
  if(can(body.x,body.z+dz/steps))body.z+=dz/steps;
 }
}
// Sweep the player's head during a rising jump so balcony floors stay solid from below.
export function ceilingAbove(x,z,head,nextHead,objects=world,r=.38){
 let ceiling=Infinity;
 for(const o of objects){
  const low=o.low??0;
  if(low>0&&low>=head-.025&&low<=nextHead+.025&&within(o,x,z,r))ceiling=Math.min(ceiling,low);
 }
 return ceiling;
}
// Keep the entire camera near-plane sphere below overhangs, even on a stance transition.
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
// Match the actual body footprint when descending, rather than the smaller
// support probe used by NPCs, loot and legacy map queries.
export function playerFloor(x,z,feet,objects=world,r=.38){
 let y=streetHeight(x,z);
 // A dismount remains supported until the player's footprint clears the edge.
 // Do not step onto a ramp from its high side.
 for(const a of collisionRamps){
  const contact=rampContact(a,x,z,r);
  if(contact&&contact.height<=feet+(contact.end?.29:.14))y=Math.max(y,contact.height);
 }
 for(const o of objects){
  if(o.kind==='closedYard'||o.h>feet+.095)continue;
  if(within(o,x,z,r))y=Math.max(y,o.h);
 }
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
const metalImpact=new Set(['car','terminal','slab','caravanShell']);
export function solidRay(origin,dir,max,objects=world,material){
 let dst=max;
 if(material)material.surface=null;
 const endX=origin.x+max*dir.x,endZ=origin.z+max*dir.z,endY=origin.y+max*dir.y;
 const xlo=Math.min(origin.x,endX),xhi=Math.max(origin.x,endX),zlo=Math.min(origin.z,endZ),zhi=Math.max(origin.z,endZ),ylo=Math.min(origin.y,endY),yhi=Math.max(origin.y,endY);
 for(const o of objects){
  if(o.kind==="closedYard")continue;
  if(o.x+o.w/2<xlo||o.x-o.w/2>xhi||o.z+o.d/2<zlo||o.z-o.d/2>zhi||o.h<ylo||(o.low??0)>yhi)continue;
  const hit=rayBox(origin,dir,o,dst);
  if(hit<dst){dst=hit;if(material)material.surface=metalImpact.has(o.kind)?'metal':'concrete';}
 }
 if(dir.y<-.001&&-origin.y/dir.y<dst){dst=-origin.y/dir.y;if(material)material.surface='concrete';}
 for(let t=.16;t<dst;t+=.20){
  const y=origin.y+t*dir.y,x=origin.x+t*dir.x,z=origin.z+t*dir.z;
  if(y<streetHeight(x,z)-.022){dst=t;if(material)material.surface='concrete';break;}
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
 const linkable=(a,b)=>{
  if(!floorLine(a.x,a.z,b.x,b.z,a.y,b.y,objects))return false;
  let h=a.y;
  for(const t of [.27,.54,.81]){
   const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
   h=supportAt(x,z,h,objects);
   if(!clearAt(x,z,.56,objects,h))return false;
  }
  return true;
 };
 for(const a of nodes){
  const i=a.cell;
  for(const j of [i%n>0?i-1:-1,i%n<n-1?i+1:-1,i-n,i+n])for(const k of cells[j]??[]){
   const b=nodes[k];if(Math.abs(b.y-a.y)<1.1&&linkable(a,b))a.links.push(k);
  }
 }
 let climbFrom=-1,climbTo=-1;
 if(hasCaravan(objects)){
  const {top,bottom}=caravan.ladder;
  const exact=p=>nodes.findIndex(q=>q.x===p.x&&q.z===p.z&&Math.abs(q.y-p.y)<.025);
  climbFrom=exact(bottom);climbTo=exact(top);
  if(climbFrom>=0&&climbTo>=0){nodes[climbFrom].links.push(climbTo);nodes[climbTo].links.push(climbFrom);}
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
  const h=i=>Math.abs(nodes[i].x-goal.x)+Math.abs(nodes[i].z-goal.z)+Math.abs(nodes[i].y-goal.y)*.18;g[a]=0;
  while(open.length){
   let k=0;for(let j=1;j<open.length;j++)if(g[open[j]]+h(open[j])<g[open[k]]+h(open[k]))k=j;
   const v=open.splice(k,1)[0];if(closed[v])continue;
   if(v===b){
    const route=[];for(let j=v;j!==a&&j>=0;j=prev[j]){const {x,y,z}=nodes[j],from=prev[j];
     const climb=from===climbFrom&&j===climbTo?1:from===climbTo&&j===climbFrom?-1:0;
     if(climb)route.push({x,y,z,climb});else route.push({x,y,z});}
    return route.reverse();
   }
   closed[v]=1;
   for(const u of nodes[v].links)if(!closed[u]){
    const distance=g[v]+2+Math.abs(nodes[v].y-nodes[u].y)*.22;
    if(distance>=g[u])continue;g[u]=distance;prev[u]=v;open.push(u);
   }
  }
  return [];
 };
 navCache.set(objects,routeTo);return routeTo;
}
