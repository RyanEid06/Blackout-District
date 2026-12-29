import * as T from 'three';

const stories={
 relay:{name:'Relay / scorched control floor',label:'MANUAL OVERRIDE',sub:'CIRCUIT 03 FAILED  /  EAST RAMP CLEAR',color:'#a8c2ab',u:.24,v:-.18,r:-.17},
 metro:{name:'Metro / abandoned ticket line',label:'SERVICE SUSPENDED',sub:'07   /   USE STREET EXIT',color:'#dcc39b',u:-.01,v:.08,r:.15},
 hotel:{name:'Night Desk / evacuated lobby',label:'EVACUATED',sub:'GUEST LEDGER LEFT AT DESK',color:'#e0b296',u:-.06,v:-.14,r:.27},
 civic:{name:'Municipal / intake markings',label:'INTAKE CLOSED',sub:'LAST SWEEP COMPLETE',color:'#edc49a',u:-.32,v:.29,r:-.08}
};

export function interiorWear(group,room,sign){
 const entry=stories[room.style];
 if(!entry)return;
 const c=document.createElement('canvas');c.width=384;c.height=256;
 const g=c.getContext('2d');
 let a=room.style.length*11203;
 const rand=()=>((a=(Math.imul(a,1664525)+1013904223)>>>0)/4294967296);
 const soft=g.createRadialGradient(200,126,19,194,125,173);
 soft.addColorStop(0,'#131010e8');soft.addColorStop(.63,'#1f17138b');soft.addColorStop(1,'#241a1300');
 g.fillStyle=soft;g.fillRect(0,0,384,256);
 for(let i=0;i<2100;i++){
  const x=rand()*384,y=rand()*256,d=Math.hypot((x-194)/192,(y-125)/128);
  if(d>.90||rand()<d*.9)continue;
  g.fillStyle=i%3?'#68524835':'#d7b99745';
  g.fillRect(x,y,.9+rand()*6,.55+rand()*2);
 }
 for(let i=0;i<34;i++){
  const x=85+rand()*210,y=52+rand()*154,r=2+rand()*7;
  g.fillStyle=i%4?'#302821aa':'#978775ad';g.beginPath();g.moveTo(x,y);
  g.lineTo(x+r,y-2);g.lineTo(x+.6*r,y+4);g.closePath();g.fill();
 }
 if(room.style==='hotel'||room.style==='metro'){
  for(let i=0;i<8;i++){
   const x=78+rand()*208,y=45+rand()*160;
   g.save();g.translate(x,y);g.rotate(rand()*3);
   g.fillStyle=i%3?'#a99c79':'#c3b393';g.fillRect(0,0,10,14);
   g.fillStyle='#776f5d';for(let j=1;j<=3;j++)g.fillRect(2,j*3,5,1);
   g.restore();
  }
 }else{
  g.lineWidth=1.4;g.strokeStyle='#150f0dda';
  for(let i=0;i<8;i++){
   g.beginPath();g.moveTo(190,125);
   for(let j=1;j<6;j++)g.lineTo(190+j*21*Math.cos(i*.79)+rand()*11,125+j*17*Math.sin(i*.79)+rand()*14);
   g.stroke();
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 const decal=new T.Mesh(new T.PlaneGeometry(4.8,3.1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.89}));
 decal.name=entry.name;decal.rotation.set(-Math.PI/2,0,entry.r);
 decal.position.set(room.w*entry.u,.047,room.d*entry.v);group.add(decal);
 const notice=sign(group,entry.label,entry.color,2.22,.51,entry.sub);
 notice.name=entry.name+' / notice';notice.position.set(room.w*.30,1.60,room.d/2-.245);notice.rotation.y=Math.PI;
 notice.rotation.z=entry.r*.21;
}

