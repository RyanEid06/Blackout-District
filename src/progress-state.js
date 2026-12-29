import {weapons,newKit,armoryCapacity} from './loadout.js';
import {abilities,maxRank,powerDuration} from './progression.js';
import {perks} from './surge.js';
import {clearAt} from './world.js';

export const attachments=Object.freeze({
 stabilizer:{name:'Stabilizer',cost:240,reload:1.13,spread:.82,recoil:.83,detail:'18% tighter spread, 17% less kick; 13% slower reload'},
 quickLatch:{name:'Quick Latch',cost:275,reload:.83,spread:1.06,recoil:1.12,detail:'17% quicker reload; 6% wider spread and 12% more kick'},
});
const stock={reload:1,spread:1,recoil:1};
export const attachmentFor=k=>Object.hasOwn(attachments,k)?attachments[k]:stock;
export const finishes=Object.freeze({standard:{name:'Factory',tint:null},circuit:{name:'Circuit Cyan',tint:0x46e1f0},copper:{name:'Copper Signal',tint:0xeaa66f}});
export const finishUnlocks=n=>['standard',...(n>=10?['circuit']:[]),...(n>=25?['copper']:[])];
const safeNum=(n,min,max,alt=min)=>typeof n==='number'&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):alt;
const whole=(n,min,max,alt=min)=>Math.floor(safeNum(n,min,max,alt));
const model=id=>typeof id==='string'&&Object.hasOwn(weapons,id);
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const copy=x=>JSON.parse(JSON.stringify(x));
export function runKey(game){return game.run.id+':'+game.difficultyId+(game.runSeed===null?'':':'+game.runSeed);}
export function afterAction(game){
 const t=game.telemetry??{shots:0,hits:0,weak:0};
 const source=game.deathKind;
 const cause=({storm:'Storm',heavy:'Colossus',hound:'Hound',stalker:'Stalker',ranged:'Ranged bolt',lancer:'Laser bolt',
  grenadier:'Grenade thrower',grenade:'Grenade blast',shield:'Shield unit',drone:'Drone',extraction:'Extraction timer'})[source]??(game.phase==='complete'?'Extracted':'District combat');
 return {accuracy:t.shots?Math.round(100*t.hits/t.shots):null,directShots:t.shots,weak:t.weak,cause};
}
export function intermissionSave(g){
 if(g.phase!=='break'||!g.wave||!g.player.onGround||g.player.slide||g.player.mantle||g.player.climb||g.enemies.length||g.bolts.length||g.grenades.length)return null;
 const p=g.player;
 if(!clearAt(p.x,p.z,.38,g.objects,p.y,1.68))return null;
 return copy({v:1,run:g.run.id,difficulty:g.difficultyId,seed:g.seedText,rng:g.random.state?.(),wave:g.wave,clock:g.clock,wait:g.wait,
  credits:g.credits,score:g.score,kills:g.kills,streak:g.streak,runStep:g.runStep,power:g.powerRestored,
  rewardWave:g.rewardWave,challengeWins:g.challengeWins,powerTier:g.powerTier,perkIndex:g.perkIndex,id:g.id,
  telemetry:g.telemetry,contract:g.contract,loot:g.loot,weaponDrops:g.weaponDrops,found:[...g.foundWeapons],preset:g.preset,
  p:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch,hp:p.hp,shield:p.shield,stamina:p.stamina,gun:p.gun,slots:p.slots,armor:p.armor,kit:p.kit,
   powers:p.powers,throwables:p.throwables,autoReload:p.autoReload,perk:p.perk,reload:p.reload||undefined,reloadTotal:p.reload?p.reloadTotal:undefined},
 });
}
export function restoreIntermission(Game,raw){
 if(!raw||raw.v!==1||!Number.isInteger(raw.wave)||raw.wave<1||raw.wave>99999||raw.run==='practice')return null;
 const g=new Game({run:typeof raw.run==='string'?raw.run:'survival',difficulty:raw.difficulty,seed:typeof raw.seed==='string'?raw.seed:'afterglow',preset:raw.preset});
 const p=g.player,v=obj(raw.p),k=obj(v.kit);
 const owned=Object.keys(k).filter(model).slice(0,armoryCapacity);
 if(!owned.includes('pistol')||!model(v.gun)||!owned.includes(v.gun)||!Array.isArray(v.slots))return null;
 const next=v.slots.slice(0,5).map(id=>owned.includes(id)?id:null);
 if(!next.includes(v.gun))return null;
 while(next.length<5)next.push(null);
 g.clock=safeNum(raw.clock,0,1e7);g.wait=safeNum(raw.wait,.25,30,30);g.wave=raw.wave;
 for(const field of ['credits','score','kills','streak','challengeWins','perkIndex','id'])g[field]=whole(raw[field],0,1e9);
 g.rewardWave=whole(raw.rewardWave,-1,g.wave,-1);g.powerTier=whole(raw.powerTier,0,4);
 g.runStep=whole(raw.runStep,0,g.run.stops?.length??0);
 if(raw.power&&g.shortcut)g.restorePower();
 g.powerRestored=raw.power===true;
 g.drain();
 if(Number.isInteger(raw.rng))g.random.restore?.(raw.rng);
 const x=safeNum(v.x,-43,43,0),z=safeNum(v.z,-43,43,6),y=safeNum(v.y,0,8,0);
 if(clearAt(x,z,.38,g.objects,y,1.68)){p.x=x;p.y=y;p.z=z;}
 p.yaw=safeNum(v.yaw,-1e7,1e7);p.pitch=safeNum(v.pitch,-1.3,1.28);
 p.hp=safeNum(v.hp,1,100,100);p.shield=safeNum(v.shield,0,100,100);p.stamina=safeNum(v.stamina,0,100,100);
 p.armor=whole(v.armor,0,maxRank);p.gun=v.gun;p.slots=next;p.throwables=whole(v.throwables,0,20);p.autoReload=v.autoReload===true;
 p.kit=Object.fromEntries(owned.map(id=>{
  const value=obj(k[id]),fresh=newKit(id),w=weapons[id];
  for(const key of ['damage','handling'])fresh[key]=whole(value[key],0,maxRank);
  if(w.heat)fresh.heat=safeNum(value.heat,0,1);
  else{fresh.mag=whole(value.mag,0,w.mag,w.mag);fresh.stock=whole(value.stock,0,w.cap,w.stock);}
  if(Object.hasOwn(attachments,value.attachment))fresh.attachment=value.attachment;
  return [id,fresh];
 }));
 const pending=obj(v.perk),duration=Object.hasOwn(perks,pending.kind)?perks[pending.kind].duration:0;
 if(duration&&Number.isFinite(pending.until)&&pending.until>g.clock&&pending.until<=g.clock+duration+1e-8)p.perk={kind:pending.kind,until:pending.until};
 const weapon=weapons[p.gun],equipped=p.kit[p.gun];
 // A reload can start before a handling upgrade or attachment change; accept the longest authored duration for the weapon.
 const maxReload=weapon.reload*Math.max(1,...Object.values(attachments).map(a=>a.reload));
 if(!weapon.heat&&equipped.mag<weapon.mag&&equipped.stock>0&&Number.isFinite(v.reload)&&Number.isFinite(v.reloadTotal)&&v.reload>0&&v.reload<=v.reloadTotal&&v.reloadTotal<=maxReload+1e-8){
  p.reload=v.reload;p.reloadTotal=v.reloadTotal;
 }
 for(const key of Object.keys(abilities)){
  const value=obj(obj(v.powers)[key]),seconds=powerDuration(key,g.powerTier);
  p.powers[key]={bought:whole(value.bought,0,g.wave+1),used:whole(value.used,0,g.wave+1),until:seconds?safeNum(value.until,0,g.clock+seconds):0};
 }
 g.foundWeapons=new Set([...owned,...(Array.isArray(raw.found)?raw.found.filter(model):[])]);
 for(const station of g.stations)station.taken=g.foundWeapons.has(station.weapon);
 for(const key of ['shots','hits','weak','launches'])g.telemetry[key]=whole(obj(raw.telemetry)[key],0,1e9);
 g.telemetry.hits=Math.min(g.telemetry.hits,g.telemetry.shots);
 const side=obj(raw.contract);
 if(['hold','recover'].includes(side.kind)&&side.phase==='active'&&Array.isArray(side.targets)){
  const targets=side.targets.slice(0,3).filter(t=>t&&Number.isFinite(t.x)&&Math.abs(t.x)<43&&Number.isFinite(t.z)&&Math.abs(t.z)<43&&Number.isFinite(t.y)&&t.y>=0&&t.y<=8)
   .map(t=>({id:String(t.id??'').slice(0,40),label:String(t.label??'').slice(0,60),x:t.x,y:t.y,z:t.z,collected:t.collected===true}));
  if(targets.length)g.contract={kind:side.kind,phase:'active',targets,time:safeNum(side.time,.01,60),held:safeNum(side.held,0,5),need:5,bonus:whole(side.bonus,0,100000)};
 }
 const drops=(input,filter,limit)=>Array.isArray(input)?input.filter(d=>d&&Number.isFinite(d.x)&&Math.abs(d.x)<43&&Number.isFinite(d.z)&&Math.abs(d.z)<43&&Number.isFinite(d.y)&&d.y>=0&&d.y<=15&&Number.isFinite(d.expiry)&&d.expiry>g.clock&&d.expiry<g.clock+45&&filter(d)).slice(0,limit):[];
 g.weaponDrops=drops(raw.weaponDrops,d=>model(d.weapon)&&!owned.includes(d.weapon)&&Number.isInteger(d.rank)&&d.rank>=0&&d.rank<=10,5);
 g.loot=drops(raw.loot,d=>d.type==='heal'||d.type==='ammo'&&model(d.ammo)||d.type==='perk'&&['vault','rush','guard'].includes(d.perk),80);
 g.lastKnown={x:p.x,y:p.y,z:p.z,eye:p.eye,vx:0,vz:0,stance:'stand'};
 return g;
}
