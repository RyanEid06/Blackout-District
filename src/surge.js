export const townSquare={id:'town-square',label:'Town Square',x:0,y:0,z:6};
export const perks={
 vault:{label:'High Jump',color:0xbd9aff,glyph:'↑',duration:8},
 rush:{label:'Overdrive',color:0x8ff4df,glyph:'»',duration:8},
 guard:{label:'Resistance',color:0xffc87b,glyph:'+',duration:10}
};
export const weakSpots={
 head:{label:'OPTIC',height:.90,radius:.14},
 core:{label:'CORE',height:.61,radius:.22},
 leg:{label:'JOINT',height:.24,radius:.19}
};
export const bossSpot=(wave,index)=>['head','core','leg'][(Math.max(0,Math.floor(wave/5)-1)+index)%3];
export function weakHit(e,point){
 if(!e.weakSpot||!point)return false;
 const spot=weakSpots[e.weakSpot];
 return Math.abs(point.y-e.y-e.h*spot.height)<=spot.radius&&Math.min(Math.abs(point.x-e.x),Math.abs(point.z-e.z))<=e.r*.45;
}
export const energyShield=(wave,kind)=>wave<6||['heavy','hound'].includes(kind)?0:Math.min(110,14+(wave-6)*4+(kind==='shield'?16:0));
