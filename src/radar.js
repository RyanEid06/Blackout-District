import {rarity} from './loadout.js';
import {townSquare} from './surge.js';
import {catwalk,world,terminal,weaponShop,parkourDecks,caravan,bounds,buildings,interiors} from './world.js';
import {radians} from './director.js';
import {showMapObject} from './hud-options.js';
import {nearestTarget} from './contracts.js';
export const mapPlaces=[
 {...weaponShop,w:5,d:5,label:weaponShop.name,short:"ARMORY",color:"#efc78a"},
 {...townSquare,w:12,d:9,short:'TOWN SQUARE'},
 {...interiors[0],label:'Gridworks',short:'GRIDWORKS',color:'#a0ffba'},
 ...buildings.map(b=>({x:b.x,z:b.z,w:b.w,d:b.d,label:({civic:'Municipal Hall',kiln:'Reactor Annex',hotel:'Night Desk Hotel',signal:'Signal Lab',warehouse:'Shipping Warehouse',relay:'Relay House',metro:'Metro Station'})[b.style]??b.label,short:({civic:'MUNICIPAL HALL',kiln:'REACTOR ANNEX',hotel:'NIGHT DESK HOTEL',signal:'SIGNAL LAB',warehouse:'WAREHOUSE',relay:'RELAY HOUSE',metro:'METRO STATION'})[b.style]??b.label})),
 {x:caravan.x,z:caravan.z,w:caravan.w,d:caravan.d,label:'Rolling Rest Caravan',short:'CARAVAN',color:'#f5bb86'},
 ...parkourDecks.map(d=>({x:d.x,z:d.z,w:d.w,d:d.d,label:d.label,short:d.label}))
];
export function currentPlace(p){
 const inside=mapPlaces.filter(b=>Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2);
 if(inside.length)return inside.reduce((a,b)=>a.w*a.d<=b.w*b.d?a:b);
 const distance=b=>Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.w/2),Math.max(0,Math.abs(p.z-b.z)-b.d/2))+.06*Math.hypot(p.x-b.x,p.z-b.z);
 return mapPlaces.reduce((a,b)=>distance(a)<=distance(b)?a:b);
}
export function radar(canvas,game,expanded=false,floor='all'){
 const c=canvas.getContext('2d'),p=game.player;
 const size=canvas.width,mid=size/2,mapScale=expanded?(size-24)/(bounds*2):2.64;
 c.clearRect(0,0,size,size);
 if(expanded){
  c.fillStyle='#08131e';c.fillRect(0,0,size,size);
  c.save();c.translate(mid,mid);c.strokeStyle='#91b8c022';
  for(let i=-36;i<=36;i+=9){
   const q=i*mapScale;c.beginPath();c.moveTo(q,-mid+12);c.lineTo(q,mid-12);
   c.moveTo(-mid+12,q);c.lineTo(mid-12,q);c.stroke();
  }
 }else{

 c.save();c.translate(92,92);c.beginPath();c.arc(0,0,90,0,Math.PI*2);c.clip();c.fillStyle='#08131e';c.fillRect(-94,-94,188,188);
 for(const r of [24,48,72,89]){c.strokeStyle=r===89?'#65878d':'#91b8c02b';c.lineWidth=1;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}
 c.strokeStyle='#8eb6bf27';c.beginPath();c.moveTo(-86,0);c.lineTo(86,0);c.moveTo(0,-86);c.lineTo(0,86);c.stroke();
 }
 c.save();c.scale(mapScale,mapScale);
 if(!expanded){c.rotate(p.yaw);c.translate(-p.x,-p.z);}

 for(const b of (game.objects??world)){if(expanded&&!showMapObject(b,floor)||['ceiling','upperMass'].includes(b.kind)||!expanded&&(b.low??0)>p.y+.35)continue;c.fillStyle=b.kind==='closedYard'?'#513d3c':b.kind==='building'?'#364c5e':b.kind==='cover'||b.kind==='car'?'#749095':(b.kind==='shell'||b.kind==='roomWall')?'#526977':'#2c4450';c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);}
 const a=catwalk;c.fillStyle='#4b88ad';c.fillRect(a.x0,a.z-a.d/2,a.x3-a.x0,a.d);
 c.fillStyle='#76abbf';c.fillRect(a.x1,a.z-a.d/2,a.x2-a.x1,a.d);
 for(const deck of parkourDecks){
  c.strokeStyle='#7ab6d5';c.lineWidth=.38;c.strokeRect(deck.x-deck.w/2,deck.z-deck.d/2,deck.w,deck.d);
 }
 c.strokeStyle='#f5bb86';c.lineWidth=.3;
 c.strokeRect(caravan.x-caravan.w/2,caravan.z-caravan.d/2,caravan.w,caravan.d);
 if(game.contract?.kind==='storm'&&game.contract.phase==='active'){
  c.strokeStyle='#c895ff';c.lineWidth=.58;c.beginPath();c.arc(townSquare.x,townSquare.z,game.contract.radius,0,Math.PI*2);c.stroke();
 }
 const objective=nearestTarget(game.contract,p),mission=game.currentRunPoint?.();
 if(objective){
  const route=game.contractRoute;
  c.strokeStyle='#ffda7b';c.lineWidth=.47;c.setLineDash([1.45,1]);c.beginPath();c.moveTo(p.x,p.z);
  if(route.length)for(const q of route)c.lineTo(q.x,q.z);
  else c.lineTo(objective.x,objective.z);
  c.stroke();c.setLineDash([]);
  for(const q of game.contract.targets){if(q.collected)continue;c.strokeStyle='#f7dc82';c.lineWidth=q===objective?.64:.39;c.beginPath();c.arc(q.x,q.z,1.3,0,Math.PI*2);c.stroke();}
 }
 if(mission){
  const x=mission.x,z=mission.z,r=1.35;
  c.strokeStyle='#8ef7dd';c.lineWidth=.59;
  c.beginPath();c.moveTo(x,z-r);c.lineTo(x+r,z);c.lineTo(x,z+r);c.lineTo(x-r,z);c.closePath();c.stroke();
 }
 c.strokeStyle="#efc78a";c.lineWidth=.64;c.strokeRect(weaponShop.x-.9,weaponShop.z-.9,1.8,1.8);
 for(const q of game.stations){if(q.taken||game.wave<(q.unlockAt??0))continue;c.strokeStyle='#78d9ef';c.lineWidth=.48;c.strokeRect(q.x-.65,q.z-.65,1.3,1.3);}
 for(const d of game.weaponDrops??[]){c.strokeStyle=rarity(d.rank).color;c.lineWidth=.53;c.strokeRect(d.x-.42,d.z-.42,.84,.84);}
 c.fillStyle='#a0ffba';c.beginPath();c.arc(terminal.x,terminal.z,1.25,0,Math.PI*2);c.fill();
 for(const b of game.grenades){if(b.friendly)continue;c.strokeStyle='#ffad65';c.lineWidth=.36;c.beginPath();c.arc(b.tx,b.tz,b.r,0,Math.PI*2);c.stroke();}
 for(const e of game.enemies){
  if(expanded&&floor!=='all'&&(floor==='upper')!==(e.y>=1.8))continue;
  const d=Math.hypot(e.x-p.x,e.z-p.z);if(d>(game.power('scan')?44:31))continue;
  c.fillStyle=e.kind==='heavy'?'#fbac73':e.kind==='hound'?'#f5d18e':e.kind==='lancer'?'#d7a9ff':e.kind==='shield'?'#ffa0c5':'#ff6b66';
  c.globalAlpha=d<24?1:.52;c.beginPath();c.arc(e.x,e.z,e.kind==='heavy'?1.24:e.kind==='hound'?.64:.87,0,Math.PI*2);c.fill();c.globalAlpha=1;
  if(e.y>p.y+.75){c.fillRect(e.x-.12,e.z-1.8,.24,.59);}
 }
 c.restore();
 if(expanded){
  c.font='bold 9px monospace';c.textAlign='center';c.textBaseline='middle';
  const labels=[];
  for(const place of mapPlaces){
   const x=place.x*mapScale,z=place.z*mapScale,dy=place.id==='town-square'?11:5,w=c.measureText(place.short).width+6;
   const x2=Math.min(mid-w/2-11,Math.max(-mid+w/2+11,x));
   const y=[z+dy,z-9,z+15,z-18].find(y=>!labels.some(q=>Math.abs(q[1]-y)<13&&Math.abs(q[0]-x2)<(q[2]+w)/2));
   if(y===undefined)continue;
   labels.push([x2,y,w]);c.fillStyle='#0b1723e9';c.fillRect(x2-w/2,y-5.5,w,11);
   c.fillStyle=place.color??(place.id==='town-square'?'#f1db9c':'#c4d7df');c.fillText(place.short,x2,y+.55);
  }
  c.save();c.translate(p.x*mapScale,p.z*mapScale);c.rotate(-p.yaw);
  c.fillStyle='#e6fff2';c.beginPath();c.moveTo(0,-8);c.lineTo(-6,5);c.lineTo(0,2);c.lineTo(6,5);c.closePath();c.fill();c.restore();
  c.fillStyle='#d4e7e9';c.font='bold 14px monospace';c.textAlign='left';c.fillText('↑ N',-mid+19,-mid+26);
  c.restore();return;
 }
 if(game.phase==='fight'){
  c.fillStyle='#ee9077';
  for(const lane of game.fronts){
   const t=radians[lane.toUpperCase()]+p.yaw;
   const x=81*Math.cos(t),z=81*Math.sin(t);c.save();c.translate(x,z);c.rotate(t);c.beginPath();c.moveTo(5,0);c.lineTo(-4,3.8);c.lineTo(-4,-3.8);c.closePath();c.fill();c.restore();
  }
 }
 const arrow=mission??objective;
 if(arrow){
  const x=arrow.x-p.x,z=arrow.z-p.z,a=Math.atan2(z,x)+p.yaw,d=Math.hypot(x,z)*2.64;
  if(d>77){c.save();c.translate(Math.cos(a)*74,Math.sin(a)*74);c.rotate(a);c.fillStyle=mission?'#8ef7dd':'#f3d980';c.beginPath();c.moveTo(6,0);c.lineTo(0,4.5);c.lineTo(-5,0);c.lineTo(0,-4.5);c.closePath();c.fill();c.restore();}
 }
 const glow=c.createLinearGradient(0,-51,0,1);glow.addColorStop(0,'#a7f8de02');glow.addColorStop(1,'#a7f8de31');
 c.fillStyle=glow;c.beginPath();c.moveTo(0,0);c.lineTo(-26,-52);c.lineTo(26,-52);c.closePath();c.fill();
 c.fillStyle='#e6fff2';c.beginPath();c.moveTo(0,-7);c.lineTo(-5,5);c.lineTo(0,2);c.lineTo(5,5);c.closePath();c.fill();
 const nx=Math.sin(p.yaw)*78,nz=-Math.cos(p.yaw)*78;
 c.fillStyle='#d4e7e9';c.font='bold 12px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('N',nx,nz);c.restore();
}
