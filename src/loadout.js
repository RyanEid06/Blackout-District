import {heatCapacity} from './progression.js';
export const weapons={
 pistol:{ammo:'SIDEARM',name:'KITE PISTOL',class:'SIDEARM',mag:14,stock:76,cap:125,damage:36,rate:.245,reload:1.18,spread:.012,recoil:.022,color:0xffdb9f,range:46,automatic:false},
 ar:{ammo:'RIFLE',name:'VANGUARD AR',class:'ASSAULT RIFLE',mag:30,stock:120,cap:180,damage:32,rate:.142,reload:1.47,spread:.014,recoil:.014,color:0xffd28d,range:58,automatic:true},
 laser:{name:'SOLARIS BEAM AR',class:'BEAM ASSAULT',heat:true,damage:17,rate:.085,reload:.96,spread:.002,recoil:.004,color:0x79fbea,range:48,automatic:true},
 scatter:{ammo:'SHELLS',name:'BREACHER SHOTGUN',class:'SCATTERGUN',mag:8,stock:32,cap:55,damage:50/3,pellets:8,rate:.72,reload:1.58,spread:.081,recoil:.035,color:0xff9a71,range:34,automatic:false},
 smg:{ammo:'COMPACT',name:'VOLT-9 SMG',class:'AUTO SMG',mag:36,stock:144,cap:205,damage:18,rate:.087,reload:1.23,spread:.024,recoil:.012,color:0xa5e0ff,range:37,automatic:true},
 rail:{ammo:'PRECISION',name:'LONGSIGHT SNIPER',class:'SNIPER',mag:5,stock:22,cap:40,damage:590/3,rate:.81,reload:1.78,spread:.007,recoil:.045,color:0xd5bafa,range:78,automatic:false}
};
export const keys=Object.keys(weapons);
export function newKit(k){
 const w=weapons[k];return {mag:w.mag??0,stock:w.stock??0,heat:0,vent:0,damage:0,handling:0};
}
export const pulseHeat=handling=>.068/heatCapacity(handling);
export function startVent(kit,duration){kit.vent=duration;kit.ventTotal=duration;kit.ventFrom=kit.heat;}
export function coolLaser(kit,dt){
 if(!kit)return;
 if(kit.vent>0){
  kit.vent=Math.max(0,kit.vent-dt);
  if(!kit.vent){kit.heat=Math.min(.16,kit.ventFrom);return;}
  const goal=Math.min(.16,kit.ventFrom);kit.heat=goal+(kit.ventFrom-goal)*(kit.vent/kit.ventTotal);return;
 }
 if(kit.cool>0)kit.cool=Math.max(0,kit.cool-dt);
 else kit.heat=Math.max(0,kit.heat-dt*(.52+kit.handling*.018));
}
const baseMeta={
 pistol:['Pistol',0,0], ar:['AR',975,2], laser:['AR',2550,6],
 scatter:['Shotgun',575,1], smg:['SMG',350,0], rail:['Sniper',1700,4]
};
for(const [id,[group,price,unlock]] of Object.entries(baseMeta))
 Object.assign(weapons[id],{group,price,unlock,base:id,voice:0,scope:id==='rail'?3:0,execute:id==='rail'});
function variant(id,base,name,price,unlock,voice,patch){
 weapons[id]={...weapons[base],name,price,unlock,voice,...patch};keys.push(id);
}
variant('pistol2','pistol','MOTH PISTOL',240,0,1,{mag:9,stock:54,damage:51,rate:.34,spread:.009});
variant('pistol3','pistol','ZIPLINE PISTOL',485,1,2,{mag:18,stock:90,damage:24,rate:.096,automatic:true});
variant('pistol4','pistol','WATCHMAN PISTOL',780,2,3,{mag:6,stock:42,damage:85,rate:.51,range:53});
variant('pistol5','pistol','NIGHTJAR PISTOL',1020,3,4,{mag:12,stock:72,damage:39,rate:.19,recoil:.010,spread:.004});
variant('scar','ar','IRON SCAR AR',1550,3,1,{class:'HEAVY AR',mag:20,stock:100,damage:70,rate:.31,reload:1.87,recoil:.026});
variant('ar3','ar','THREADLINE AR',1250,2,2,{mag:39,stock:150,damage:24,rate:.091,spread:.009,reload:1.56});
variant('ar4','ar','WATCHTOWER AR',1950,5,3,{class:'MARKSMAN AR',mag:16,stock:84,damage:61,rate:.27,automatic:false,range:75,perk:'scope'});
variant('smg2','smg','SPARK-7 SMG',650,1,1,{mag:30,stock:150,damage:14,rate:.052,spread:.027});
variant('smg3','smg','BULWARK SMG',920,2,2,{mag:54,stock:162,damage:18,rate:.113,reload:1.95});
variant('smg4','smg','QUICKSILVER SMG',1150,3,3,{mag:24,stock:118,damage:32,rate:.14,range:42});
variant('smg5','smg','VITALSIGN SMG',1870,5,4,{mag:32,stock:140,damage:23,rate:.092,perk:'regen'});
variant('scatter2','scatter','DOUBLE ECHO SHOTGUN',875,2,1,{class:'DOUBLE BARREL',mag:2,stock:28,damage:20,pellets:9,rate:.23,reload:1.45,spread:.096});
variant('scatter3','scatter','DOWNPOUR SHOTGUN',1340,3,2,{mag:10,stock:38,damage:11.5,pellets:7,rate:.26,automatic:true,reload:1.92});
variant('scatter4','scatter','TAILWIND SHOTGUN',1630,4,3,{mag:5,stock:30,damage:20,pellets:8,rate:.62,perk:'speed',spread:.071});
variant('scatter5','scatter','SINGLEPOINT SHOTGUN',1875,5,4,{class:'SLUG SHOTGUN',mag:5,stock:24,damage:107,pellets:1,rate:.64,spread:.009,range:52,head:2});
variant('rail2','rail','AFTERIMAGE SNIPER',2200,5,1,{class:'AUTO SNIPER',mag:9,stock:27,damage:81,rate:.32,automatic:true,spread:.008});
variant('rail3','rail','MONOLITH SNIPER',2900,7,2,{class:'HEAVY SNIPER',mag:1,stock:14,cap:22,damage:223,head:1.66,rate:1.08,reload:2.25,scope:4});
variant('gl','ar','BOUNCEHOUSE GL',1490,4,4,{group:'Grenade Launcher',base:'gl',class:'GRENADE LAUNCHER',ammo:'CANISTERS',mag:4,stock:12,cap:25,damage:104,rate:.69,reload:1.82,recoil:.09,automatic:false,explosive:'lob',radius:3.9});
variant('gl2','gl','CLOUDBURST GL',2230,6,1,{mag:6,stock:18,damage:77,rate:.35,radius:3.35,automatic:true});
variant('rpg','gl','LAMPLIGHT RPG',2050,5,2,{group:'RPG',base:'rpg',class:'ROCKET LAUNCHER',ammo:'ROCKETS',mag:1,stock:7,cap:14,damage:185,rate:.89,reload:2.2,explosive:'rocket',radius:5.0});
variant('rpg2','rpg','AFTERSHOCK RPG',3100,8,3,{stock:5,cap:10,damage:240,rate:1.18,reload:2.75,radius:6.0});
const rarities=[{name:'Common',color:'#b0bcc7'},{name:'Uncommon',color:'#77e38c'},{name:'Rare',color:'#6fc5ff'},{name:'Epic',color:'#d7a0ff'},{name:'Legendary',color:'#ffbf6a'}];
export const rarity=rank=>rarities[rank>=10?4:rank>=7?3:rank>=4?2:rank>=2?1:0];
export const autoReloadPrice=1200,grenadePrice=140,grenadeCap=4,armoryCapacity=6;
export const weaponPerks={speed:'Legendary · +18% movement while held',scope:'Legendary · 4× optics while aiming',regen:'Legendary · Restores 4 health/sec after 5 seconds out of damage'};
