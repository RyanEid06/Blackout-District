import * as T from 'three';

// Designed for the existing, traversable room walls, not background buildings.
const exhibits={
 metro:{title:'METRO 07',kicker:'BLACKOUT DISTRICT TRANSIT',status:'LINE CLOSED',colors:['#ddd0aa','#243a42','#fbba57'],stations:['NORTH GATE','MUNICIPAL','METRO 07','SOUTH GATE'],note:'USE STREET EXIT  /  DO NOT ENTER TRACK AREA'},
 civic:{title:'EMERGENCY INTAKE',kicker:'MUNICIPAL SHELTER 04',status:'LAST SWEEP COMPLETE',colors:['#c2c5a9','#29342d','#e37e4e'],stations:['INTAKE','CHECK-IN','TRIAGE','ASSEMBLY'],note:'PROCEED TO SOUTH GATE'},
 hotel:{title:'NIGHT DESK',kicker:'GUEST SERVICES  /  LEVEL ONE',status:'EVACUATED',colors:['#c9aa83','#3d2a25','#ee9273'],stations:['201–202','203–204','205–206','207–208'],note:'PICKUP AT MUNICIPAL'},
 relay:{title:'RELAY HOUSE',kicker:'DISTRICT BACKUP CONTROLS',status:'PRIMARY CIRCUIT FAILED',colors:['#c2ccb8','#233836','#f0a147'],stations:['RELAY','COOLING WALK','SWITCHYARD','GRIDWORKS'],note:'STREET ROUTE OPEN  /  EAST RAMP CLEAR'}
};

export function disasterDirectory(group,room,reflector){
 const data=exhibits[room.style];
 if(!data)return;
 const {title,kicker,status,colors,stations,note}=data;
 const [paper,ink,accent]=colors,c=document.createElement('canvas');c.width=768;c.height=384;
 const p=c.getContext('2d');
 p.fillStyle=ink;p.fillRect(0,0,768,384);p.fillStyle=paper;p.fillRect(18,18,732,348);
 p.fillStyle=ink;p.font='700 19px system-ui';p.fillText(kicker,46,63);
 p.font='900 56px system-ui';p.fillText(title,44,127);
 p.fillStyle=accent;p.fillRect(46,149,675,50);
 p.fillStyle=ink;p.font='900 27px system-ui';p.fillText(status,59,183);
 p.strokeStyle=ink;p.lineWidth=6;p.beginPath();p.moveTo(94,252);p.lineTo(674,252);p.stroke();
 p.font='800 16px system-ui';p.textAlign='center';
 stations.forEach((label,i)=>{
  const x=102+i*184;p.fillStyle=i===2?accent:paper;p.strokeStyle=ink;
  p.beginPath();p.arc(x,252,14,0,Math.PI*2);p.fill();p.stroke();
  p.fillStyle=ink;p.fillText(label,x,293);
 });
 p.textAlign='left';p.font='700 15px system-ui';p.fillText(note,48,344);
 let seed=20119;
 for(let i=0;i<7900;i++){
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const x=r()*768,y=r()*384,w=2+r()*7;
  p.fillStyle=i%2?'#352e2020':'#f7e3b11a';p.fillRect(x,y,w,1+r()*2);
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const width=room.style==='relay'?2.65:3.7,height=width/2;
 const backing=new T.Mesh(new T.BoxGeometry(width+.075,height+.075,.045),reflector);
 const front=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xc1b3a0,emissiveIntensity:.11,roughness:.84}));
 const panel=new T.Group();panel.name=title+' / evacuation display';panel.add(backing,front);front.position.z=.0235;
 // Room with doors centered on this wall: mount left or right of the opening.
 const dir=room.style==='metro'?1:-1;
 panel.position.set(dir*(room.w*.26),1.94,room.d/2-.252);
 panel.rotation.y=Math.PI;
 if(room.style==='relay'){
  panel.scale.setScalar(.87);panel.position.set(2.85,1.67,-room.d/2+.249);panel.rotation.y=0;
 }
 group.add(panel);
}

