const TAU=2*Math.PI;
const clamp=n=>Math.min(1,Math.max(0,n));
export function wetSurface(x,y,size=96){
 const u=(x/size)*TAU,v=(y/size)*TAU;
 const geography=.54+.24*Math.sin(u+3*v)+.15*Math.cos(3*u-2*v)+.12*Math.sin(5*u+4*v);
 const wet=clamp((geography-.38)*1.48);
 const grain=.5+.23*Math.sin(u*23+v*31)+.17*Math.sin(u*41-v*29)+.10*Math.cos(u*17-v*37);
 return {wet,rough:.235+.57*(1-wet),bump:clamp(.5+(grain-.5)*(.85-.52*wet))};
}
export const routePools=Object.freeze([
 {site:'Town Square',x:0,z:1.6,w:11,d:6.0,color:0x6fa2e4,opacity:.18},
 {site:'Town Square',x:3.4,z:9.5,w:5.2,d:8.2,color:0x7bbae2,opacity:.15},
 {site:'Switchyard',x:11.25,z:7.55,w:3.3,d:4.65,color:0xe8a060,opacity:.26},
 {site:'Switchyard',x:12.13,z:7.65,w:2.8,d:2.6,color:0xffb879,opacity:.24},
 {site:'Gridworks',x:29.6,z:4.15,w:5.2,d:3.4,color:0x53d9b8,opacity:.23},
 {site:'Gridworks',x:33.8,z:4.0,w:5.6,d:5.3,color:0x74d8a8,opacity:.22},
 {site:'Gridworks',x:35.1,z:2.3,w:3.6,d:3.1,color:0x9af8d0,opacity:.18},
].map(Object.freeze));

export const openingMarks=Object.freeze([
 {name:'Relay west ramp marker',text:'BALCONY ↑',label:'WEST RAMP',x:-13.12,y:.94,z:-1.68,w:2.26,h:.48,yaw:0,color:'#a8ffcb'},
 {name:'Relay east ramp marker',text:'BALCONY ↑',label:'EAST RAMP',x:13.12,y:.94,z:-1.68,w:2.26,h:.48,yaw:0,color:'#a8ffcb'},
 {name:'Town Square east-turn marker',text:'ARMORY →',label:'SWITCHYARD / EAST LANE',x:8.94,y:1.39,z:3.50,w:2.27,h:.53,yaw:-.58,color:'#ffd18c'},
 {name:'Switchyard approach sign',text:'ARMORY',label:'SWITCHYARD / WEAPONRY',x:12,y:1.70,z:7.69,w:1.93,h:.51,yaw:0,color:'#ffd18c'},
 {name:'Gridworks west entrance marker',text:'GRIDWORKS',label:'LIVE UPGRADES',x:27.26,y:2.06,z:8.18,w:2.62,h:.53,yaw:-Math.PI/2,color:'#a2ffda'},
].map(Object.freeze));

// The Blender interceptor has an exposed hood at .82 of its 1.29 m collider.
export const carFire=Object.freeze({x:16.45,z:-5,y:1.065,vehicle:true});
