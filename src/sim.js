import {attachments,attachmentFor} from './progress-state.js';
import {runConfig,difficultyConfig,seedNumber,powerRelay,extractionPoint,extractionGate,approach,pressureQueue} from './run-modes.js';
import {attackWindow,contactGoal,flankLane,coverPocket} from './encounters.js';
import {findMantle,mantleStep,mantleDuration,moveVelocity,jumpLead,ledgeGrace} from './movement.js';
import {reloadCues} from './first-person.js';
import {normalizePreset,equipArrival,bodyLimit,bodySeconds,dropSeconds,dropRank} from './afterglow.js';
import {perks,bossSpot,weakHit,energyShield} from './surge.js';
import {world,stations,position,buildings,slide,clearAt,playerClearAt,rayBox,navigation,groundAt,groundUnder,playerFloor,ceilingAbove,stanceHeight,supportAt,floorLine,sight,solidRay,upgradeNear,weaponShop,caravan,ladderDirection,climbLadder} from './world.js';
import {assault,bossCount,fronts,insertion,escortDestination} from './director.js';
import {planContract,updateContract,nearestTarget} from './contracts.js';
import {weapons,keys,newKit,coolLaser,startVent,pulseHeat,armoryCapacity,autoReloadPrice,grenadePrice,grenadeCap} from './loadout.js';
import {abilities,maxRank,upgradeRank,upgradeCost,armorReduction,damageMultiplier,reloadMultiplier,waveCredits,wavePressure,ammoPickupSize,abilityCost,powerState,mechanicRound,powerStatus,pickSlot,powerDuration} from './progression.js';
export {weapons,keys,upgradeCost,upgradeRank,maxRank,abilities,abilityCost,powerStatus,mechanicRound,armorReduction};
export function seeded(seed=4291){
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 next.state=()=>seed>>>0;next.restore=n=>{seed=n>>>0;};return next;
}
export const wavePlan=assault;
const spec={
 drone:{hp:53,h:1.98,r:.38,speed:2.13,score:100},
 stalker:{hp:65,h:1.84,r:.38,speed:3.23,score:160},
 heavy:{hp:530,h:2.65,r:.69,speed:1.82,score:450},
 hound:{hp:40,h:.91,r:.34,speed:4.18,score:135},
 lancer:{hp:102,h:2.04,r:.46,speed:1.88,score:265},
 ranged:{hp:73,h:2.03,r:.43,speed:2.29,score:205},
 shield:{hp:87,h:2.04,r:.46,speed:1.72,score:190},
 grenadier:{hp:82,h:2.04,r:.40,speed:2.18,score:220}
};
export class Game{
 constructor({random,objects=world,firstWave=1,preset,run,difficulty,seed}={}){
  this.run=runConfig(run);this.difficultyId=['scout','blackout'].includes(difficulty)?difficulty:'standard';this.difficulty=difficultyConfig(this.difficultyId);
  this.seedText=typeof seed==='string'?seed.trim().slice(0,32)||'afterglow':'afterglow';
  this.runSeed=this.run.id==='challenge'?seedNumber(this.seedText):null;
  this.telemetry={shots:0,hits:0,weak:0,launches:0};
  this.random=random??(this.runSeed===null?Math.random:seeded(this.runSeed));
  this.sprintExhausted=false;this.evacSeconds=this.difficulty.evac;this.runStep=0;this.powerRestored=false;
  this.shortcut=this.run.id==='extraction'||this.run.id==='gridworks'?extractionGate:null;
  this.baseObjects=objects;
  this.objects=this.shortcut?[...this.baseObjects,this.shortcut]:this.baseObjects;
  this.baseRoute=navigation(this.baseObjects);
  this.route=this.shortcut?navigation(this.objects):this.baseRoute;this.clock=0;
  this.player={...position,y:0,vy:0,onGround:true,eye:1.66,stance:'stand',slide:0,slideX:0,slideZ:0,pitch:0,hp:100,shield:100,shieldMax:100,stamina:100,aiming:false,gun:'pistol',kit:{pistol:newKit('pistol')},slots:['pistol',null,null,null,null],powers:powerState(),armor:0,fire:0,reload:0,lastHit:-10,vx:0,vz:0};
  this.preset=normalizePreset(preset);this.player.slots=equipArrival(this.player.slots.fill(null),this.preset,'pistol');
  this.bodies=[];this.weaponDrops=[];this.foundWeapons=new Set(['pistol']);
  this.wave=firstWave-1;this.phase='break';this.wait=4;this.queue=[];this.spawnDelay=0;this.enemies=[];this.bolts=[];this.grenades=[];this.loot=[];this.events=[];this.kills=0;this.score=0;this.lastKnown={...position,y:0,eye:1.66,stance:'stand',vx:0,vz:0};this.credits=0;this.id=0;
  this.fronts=[];this.spawnIndex=0;this.contract=null;this.challengeWins=0;this.powerTier=0;this.streak=0;this.rewardWave=-1;this.steps=0;this.nextHeartbeat=0;this.contractRoute=[];this.routeTime=0;
  this.bossIndex=0;this.perkIndex=0;this.skipHeld=0;this.skipLatched=false;
  this.stations=stations.map(s=>({...s,taken:this.run.id==='practice',unlockAt:weapons[s.weapon].unlock+3}));
  if(this.run.id==='practice'){
   this.phase='practice';Object.assign(this.player,{x:12,z:9.45,y:0,yaw:0});
   for(const [x,z] of [[12,3.9],[14.6,1],[16.1,2.2]]){
    const e=this.spawn('drone',[x,z,0]);e.training=true;e.attack=Infinity;e.yaw=0;
   }
  }
 }
 emit(kind,data={}){this.events.push({...data,kind});}
 drain(){const list=this.events;this.events=[];return list;}
 currentRunPoint(){
  if(this.phase==='evac')return extractionPoint;
  if(this.phase==='dead'||this.phase==='complete'||this.run.id==='practice')return null;
  const stop=this.run.stops?.[this.runStep];
  if(stop)return stop;
  if(!this.powerRestored&&(!this.run.stops||this.run.id==='gridworks')&&(this.run.id!=='survival'||this.wave>=2))return powerRelay;
  return null;
 }
 canUseRunPoint(){const point=this.currentRunPoint();return !!point&&approach(this.player,point);}
 objectivesReady(){
  return this.run.stops?this.runStep>=this.run.stops.length
   :this.run.id==='challenge'||this.powerRestored;
 }
 restorePower(){
  if(this.powerRestored)return false;
  this.powerRestored=true;
  if(this.shortcut){
   this.objects=this.baseObjects;this.route=this.baseRoute;this.shortcut=null;
   for(const e of this.enemies){e.path=[];e.repath=0;}
  }
  this.emit('powerRestored');return true;
 }
 useRunPoint(){
  const point=this.currentRunPoint();
  if(!point||!approach(this.player,point))return false;
  if(this.phase==='evac'){
   this.phase='complete';this.emit('operationComplete',{run:this.run.id,wave:this.wave});
   return true;
  }
  const stop=this.run.stops?.[this.runStep];
  if(stop){this.runStep++;this.emit('operationStep',{label:stop.label});if(this.run.id==='gridworks'&&this.runStep===2)this.restorePower();}
  else this.restorePower();
  if(this.phase==='operation'&&this.objectivesReady())this.beginEvac();
  return true;
 }
 beginEvac(){
  this.phase='evac';this.evacUntil=this.clock+this.evacSeconds;
  this.emit('evacReady',{duration:this.evacSeconds});
 }
 startWave(){
  this.wave++;this.phase='fight';this.queue=pressureQueue(wavePlan(this.wave),this.difficulty,this.wave);this.spawnIndex=0;this.bossIndex=0;this.announcedFronts=new Set();
  this.fronts=fronts(this.player,this.objects,this.random);if(this.powerRestored)this.fronts=[...new Set(['e',...this.fronts])].slice(0,2);this.spawnDelay=.75;
  this.contract=planContract(this.wave,this.player,this.random);this.contractRoute=[];
  if(this.contract){this.routeTime=0;this.emit('contractStart',{contract:this.contract});}
  this.emit('wave',{wave:this.wave,heavy:bossCount(this.wave)>0,bosses:bossCount(this.wave),fronts:this.fronts,hounds:this.wave%4===0});
 }
 spawn(kind,at){
  const lane=this.fronts.length?this.fronts[Math.floor(this.spawnIndex/3)%this.fronts.length]:undefined;
  const g=at?{x:at[0],z:at[1],y:at[2]??groundAt(at[0],at[1]),sector:lane}:insertion(this.player,this.objects,this.enemies,this.random,lane);
  if(!g)return null;
  if(!at)this.spawnIndex++;
  const {x,y,z,sector}=g,s=spec[kind];
  const pressure=wavePressure(this.wave),hp=s.hp+pressure*(kind==='heavy'?24:kind==='hound'?3.5:5.7)+Math.max(0,pressure-12)*3;
  const e={id:++this.id,x,z,y,sector,kind,hp,max:hp,h:s.h,r:s.r,speed:s.speed+Math.min(this.wave,17)*.076,attack:1+this.random(),repath:this.random(),path:[],yaw:0,flash:0,wind:0,lunge:0,lungeHit:false,burst:0,burstAt:0,step:0,shield:kind==='shield'?120+pressure*5:0};
  e.energy=energyShield(this.wave,kind);e.energyMax=e.energy;
  if(kind==='heavy'&&this.wave>=5){const waveBoss=this.bossIndex++;e.bossPhase=1;e.weakSpot=bossSpot(this.wave,waveBoss);e.nextSpot=bossSpot(this.wave,waveBoss+1);}
  this.enemies.push(e);this.emit('spawn',{enemy:e});
  if(kind==='heavy'&&!at&&this.wave===5&&this.bossIndex===1){
   e.entranceUntil=this.clock+1.28;this.emit('bossEntry',{enemy:e,sector:e.sector});
  }
  if(!at&&(kind==='ranged'||kind==='lancer')&&!this.announcedFronts?.has(sector)){
   const reported=this.announcedFronts??=new Set();reported.add(sector);this.emit('frontContact',{enemy:e,sector});
  }
  return e;
 }
 obtain(k,rank=0){
  if(!Object.hasOwn(weapons,k)||this.player.kit[k]||Object.keys(this.player.kit).length>=armoryCapacity)return false;
  const p=this.player;p.kit[k]=newKit(k);p.kit[k].damage=rank;
  const active=p.gun;p.slots=equipArrival(p.slots,this.preset,k);
  if(!p.slots.includes(active)&&p.slots.includes(k))this.switch(k);
  this.foundWeapons.add(k);
  for(const s of this.stations)if(s.weapon===k)s.taken=true;
  this.weaponDrops=this.weaponDrops.filter(d=>d.weapon!==k);
  return true;
 }
 nearbyDrop(){
  const p=this.player;
  return this.weaponDrops.filter(d=>d.expiry>this.clock&&Math.abs(p.y-d.y)<1.25&&Math.hypot(p.x-d.x,p.z-d.z)<2.1&&sight(p.x,p.y+p.eye,p.z,d.x,d.y+.35,d.z,this.objects))
   .sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];
 }
 dropWeapon(at,k,rank){
  if(!Object.hasOwn(weapons,k)||this.foundWeapons.has(k)||this.wave<weapons[k].unlock+2||this.weaponDrops.some(d=>d.weapon===k)||this.weaponDrops.length>=5)return null;
  const item={id:++this.id,weapon:k,rank,x:at.x,z:at.z,y:supportAt(at.x,at.z,at.y,this.objects),expiry:this.clock+dropSeconds};
  this.weaponDrops.push(item);this.foundWeapons.add(k);return item;
 }
 maybeDropWeapon(e){
  if(this.wave<3||this.kills%14!==0&&e.kind!=='heavy')return;
  const pool=keys.filter(k=>!this.foundWeapons.has(k)&&!this.stations.some(s=>s.weapon===k)&&this.wave>=weapons[k].unlock+2);
  if(pool.length)this.dropWeapon(e,pool[Math.floor(this.random()*pool.length)],dropRank(this.wave,this.random()));
 }
 assign(index,k){
  const p=this.player,next=pickSlot(p.slots,p.kit,index,k);if(!next)return false;p.slots=next;
  if(!p.slots.includes(p.gun))this.switch(k);
  this.emit('slots');return true;
 }
 switch(k){const p=this.player;if(p.kit[k]&&p.slots.includes(k)&&p.gun!==k){p.gun=k;p.reload=0;p.fire=.16;this.emit('equip',{weapon:k});}}
 reloadTime(){const p=this.player,w=weapons[p.gun],a=p.kit[p.gun];return w.reload*reloadMultiplier(a.handling)*attachmentFor(a.attachment).reload;}
 reload(){
  const p=this.player,w=weapons[p.gun],a=p.kit[p.gun];
  if(w.heat){if(a.vent||a.heat<.17)return false;startVent(a,Math.min(.82,.28+a.heat*.37));this.emit('vent');return true;}
  if(p.reload||!a.stock||a.mag===w.mag)return false;
  p.reload=this.reloadTime();p.reloadTotal=p.reload;this.emit('reload',{weapon:p.gun,duration:p.reload});return true;
 }
 nearby(){const p=this.player;return this.stations.find(s=>!s.taken&&this.wave>=s.unlockAt&&Math.hypot(p.x-s.x,p.z-s.z)<2.55&&p.y<1.15);}
 installAttachment(weapon,id){
  if(!this.canShop()||!Object.hasOwn(this.player.kit,weapon)||!Object.hasOwn(attachments,id)||weapons[weapon].heat)return false;
  const a=this.player.kit[weapon],cost=this.run.id==='practice'?0:attachments[id].cost;
  if(a.attachment===id||this.credits<cost)return false;
  this.credits-=cost;a.attachment=id;this.emit('attachment',{weapon,id});return true;
 }
 canShop(){const p=this.player;return this.phase!=='dead'&&p.y<1.15&&Math.hypot(p.x-weaponShop.x,p.z-weaponShop.z)<3.1;}
 buyWeapon(k){
  const w=Object.hasOwn(weapons,k)&&weapons[k];
  const training=this.run.id==='practice';
  if(!w||!this.canShop()||(!training&&(this.wave<w.unlock||this.credits<w.price))||!this.obtain(k))return false;
  if(!training)this.credits-=w.price;
  if(this.player.slots.includes(k))this.switch(k);this.emit('purchase',{weapon:k});return true;
 }
 sellWeapon(k){
  const p=this.player;if(!this.canShop()||k==='pistol'||!Object.hasOwn(p.kit,k))return false;
  if(p.gun===k){if(!p.slots.includes('pistol'))p.slots[p.slots.indexOf(k)]='pistol';this.switch('pistol');}
  p.slots=p.slots.map(slot=>slot===k?null:slot);delete p.kit[k];if(this.run.id!=='practice')this.credits+=Math.floor(weapons[k].price*.40);return true;
 }
 buyGrenade(){
  if(!this.canShop()||this.credits<grenadePrice||(this.player.throwables??0)>=grenadeCap)return false;
  this.credits-=grenadePrice;this.player.throwables=(this.player.throwables??0)+1;return true;
 }
 buyAutoReload(){
  if(!this.canShop()||this.credits<autoReloadPrice||this.player.autoReload)return false;
  this.credits-=autoReloadPrice;this.player.autoReload=true;return true;
 }
 weaponPerk(){const p=this.player;return p.kit[p.gun].damage===maxRank?weapons[p.gun].perk:undefined;}
 tickReserve(dt){
  const p=this.player;
  for(const [k,a] of Object.entries(p.kit)){
   const w=weapons[k];if(w.heat){coolLaser(a,dt);continue;}
   const need=Math.min(w.mag-a.mag,a.stock);
   if(!p.autoReload||need<=0||(k===p.gun&&p.reload)){a.auto=0;continue;}
   a.auto=(a.auto??0)+dt;
   if(a.auto>=w.reload*reloadMultiplier(a.handling)*attachmentFor(a.attachment).reload+.85){a.stock-=need;a.mag+=need;a.auto=0;if(k===p.gun)this.emit('loaded',{weapon:k,manual:false});}
  }
  if(this.weaponPerk()==='regen'&&this.clock-p.lastHit>=5)p.hp=Math.min(100,p.hp+4*dt);
 }
 canUpgrade(){const p=this.player;return upgradeNear(p.x,p.z)&&p.y<1.15;}
 upgrade(kind){
  const p=this.player;if(!this.canUpgrade()||this.phase==='dead'||!['damage','handling','armor'].includes(kind))return false;
  const rank=upgradeRank(p,kind),cost=upgradeCost(p,kind);
  if(rank>=maxRank||this.credits<cost){this.emit('upgradeDenied',{reason:rank>=maxRank?'MAX RANK':'NOT ENOUGH CREDITS'});return false;}
  this.credits-=cost;if(kind==='armor')p.armor++;else p.kit[p.gun][kind]++;
  this.emit('upgrade',{upgrade:kind,weapon:p.gun,rank:rank+1});return true;
 }
 use(){
  const drop=this.nearbyDrop();
  if(drop){
   if(!this.obtain(drop.weapon,drop.rank)){this.emit('upgradeDenied',{reason:'INVENTORY FULL'});return false;}
   this.emit('cache',{weapon:drop.weapon,rank:drop.rank,fresh:true,shelved:!this.player.slots.includes(drop.weapon)});
   return true;
  }
  const s=this.nearby();if(!s||!this.obtain(s.weapon))return false;
  const p=this.player,k=s.weapon;
  if(p.slots.includes(k))this.switch(k);this.emit('cache',{weapon:k,fresh:true,shelved:!p.slots.includes(k)});return true;
 }
 launch({rocket=false,r=4,damage=110,hand=false}={}){
  const p=this.player,cos=Math.cos(p.pitch),speed=rocket?28:hand?11:15;
  const dx=-Math.sin(p.yaw)*cos,dz=-Math.cos(p.yaw)*cos;
  this.grenades.push({id:++this.id,x:p.x,y:p.y+p.eye,z:p.z,vx:dx*speed,vz:dz*speed,vy:Math.sin(p.pitch)*speed+(rocket?0:hand?2.8:1.8),life:rocket?2.4:hand?1.9:1.45,r,damage,rocket,friendly:true,tx:p.x,tz:p.z});
 }
 throwPlayerGrenade(){
  const p=this.player;if(!p.throwables||p.nextThrow>this.clock||this.phase==='dead')return false;
  p.throwables--;p.nextThrow=this.clock+.65;this.launch({hand:true});this.emit('playerThrow');return true;
 }
 power(kind){
  const p=this.player,a=p.powers[kind];return !!a&&a.until>this.clock;
 }
 buyPower(kind){
  const p=this.player,r=mechanicRound(this),a=p.powers[kind];if(!a||r<1||!this.canUpgrade()||this.phase==='dead'||powerStatus(this,kind)!=='unbought')return false;
  const cost=this.fieldCost(kind);if(this.credits<cost){this.emit('upgradeDenied',{reason:'NOT ENOUGH CREDITS'});return false;}
  this.credits-=cost;a.bought=r;this.emit('powerBought',{ability:kind});return true;
 }
 fieldCost(k){return Math.max(70,abilityCost(k,mechanicRound(this))-this.powerTier*25);}
 usePower(kind){
  const p=this.player,r=mechanicRound(this),a=p.powers[kind];if(!a||this.phase==='dead'||powerStatus(this,kind)!=='ready')return false;
  if(kind==='heal'&&p.hp>=100){this.emit('upgradeDenied',{reason:'HEALTH ALREADY FULL'});return false;}
  const duration=powerDuration(kind,this.powerTier);a.used=r;a.until=duration?this.clock+duration:0;
  if(kind==='heal')p.hp=100;
  this.emit('powerUsed',{ability:kind});return true;
 }
 perk(k){return this.player.perk?.kind===k&&this.player.perk.until>this.clock;}
 collectPerk(kind){
  if(!Object.hasOwn(perks,kind))return false;
  this.player.perk={kind,until:this.clock+perks[kind].duration};this.emit('perk',{perk:kind});return true;
 }
 dropPerk(at){
  const kind=Object.keys(perks)[this.perkIndex++%3];
  this.loot.push({id:++this.id,type:'perk',perk:kind,x:at.x,y:at.y,z:at.z,expiry:this.clock+18});
 }
 damage(n,source,ranged=false){
  const p=this.player;if(this.phase==='dead'||this.phase==='complete'||this.phase==='practice')return;
  let taken=n*(1-armorReduction(p.armor))*(this.perk('guard')?.58:1);
  if(ranged&&p.shield>0){
   const absorbed=Math.min(taken,p.shield);p.shield-=absorbed;taken-=absorbed;
   if(absorbed)this.emit('shieldDamage',{broken:!p.shield,source});
  }
  p.hp=Math.max(0,p.hp-taken);p.lastHit=this.clock;if(taken>0){this.streak=0;this.emit('hurt',{source,hp:p.hp});}
  if(!p.hp){this.deathKind=source?.storm?'storm':source?.kind??(source&&Number.isFinite(source.r)&&'tx' in source?'grenade':'drone');this.phase='dead';this.emit('dead');}
 }
 hit(e,damage,origin,point,precision=false){
  if(e.hp<=0)return false;
  if(!precision&&e.shield>0&&origin&&point){
   const dx=origin.x-e.x,dz=origin.z-e.z,dist=Math.hypot(dx,dz);
   if(dist&&point.y-e.y<1.78&&point.y-e.y>.41&&(dx*Math.sin(e.yaw)+dz*Math.cos(e.yaw))/dist>.48){
    e.shield=Math.max(0,e.shield-damage);this.emit(e.shield?'shieldHit':'shieldBreak',{point,enemy:e});return false;
   }
  }
  if(precision&&e.kind!=='heavy'){e.energy=0;e.hp=0;}
  else{
   if(e.energy>0){const shieldLoss=Math.min(e.energy,damage);e.energy-=shieldLoss;damage-=shieldLoss;
    if(shieldLoss&&point)this.emit(e.energy?'shieldHit':'shieldBreak',{point,enemy:e});
   }
   e.hp-=damage;
  }
  e.flash=.13;if(point&&damage>0)this.emit('fleshHit',{point,enemyKind:e.kind});
  if(e.training&&e.hp<=0){e.hp=e.max;this.emit('targetReset',{enemy:e});return true;}
  if(e.hp>0){
   if(e.bossPhase===1&&e.hp<=e.max*.52){e.bossPhase=2;e.weakSpot=e.nextSpot;e.wind=0;e.attack=Math.min(e.attack,.45);this.emit('bossPhase',{enemy:e});}
   return false;
  }
  this.enemies=this.enemies.filter(a=>a!==e);this.kills++;this.streak++;this.score+=spec[e.kind].score;
  const body={id:e.id,kind:e.kind,x:e.x,z:e.z,y:supportAt(e.x,e.z,e.y,this.objects),fromY:e.y,h:e.h,yaw:e.yaw,born:this.clock,expiry:this.clock+bodySeconds};
  this.bodies.push(body);if(this.bodies.length>bodyLimit)this.bodies.shift();
  this.maybeDropWeapon(e);
  const healthDrop=this.kills%12===0||(e.kind==='heavy'&&this.random()<.22);
  const ammoDrop=this.kills===1||this.kills%5===0||e.kind==='heavy'||this.random()<.26;
  if(healthDrop||ammoDrop){
   const byRole={drone:'pistol',stalker:'smg',hound:'scatter',heavy:'rail',grenadier:'scatter',shield:'ar',ranged:'ar',lancer:'rail'};
   const owned=keys.filter(k=>this.player.kit[k]&&weapons[k].ammo);
   const preferred=byRole[e.kind];
   const weapon=owned.includes(preferred)&&this.random()<.64?preferred:owned.reduce((best,k)=>!best||this.player.kit[k].stock/weapons[k].cap<this.player.kit[best].stock/weapons[best].cap?k:best,undefined);
   this.loot.push({id:++this.id,type:healthDrop?'heal':'ammo',ammo:weapon,x:e.x,y:e.y,z:e.z,expiry:this.clock+37,heavy:e.kind==='heavy'});
  }
  if(this.kills%16===0)this.dropPerk(e);
  if(this.streak>0&&this.streak%10===0&&this.rewardWave!==this.wave){
   const n=mechanicRound(this),kind=['cloak','scan','heal'].find(k=>powerStatus(this,k)==='unbought');
   if(kind&&n>0){this.player.powers[kind].bought=n;this.emit('streakReward',{ability:kind,streak:this.streak});}
   else{this.credits+=180;this.emit('streakReward',{streak:this.streak});}
   this.rewardWave=this.wave;
  }
  this.emit('kill',{enemy:e});return true;
 }
 fire(){
  const p=this.player,w=weapons[p.gun],a=p.kit[p.gun];
  if(this.phase==='dead'||p.reload||p.fire||p.mantle||this.phase==='complete')return false;
  if(w.heat){
   if(a.vent){p.fire=.23;this.emit('dry');return false;}
   a.heat=Math.min(1,a.heat+pulseHeat(a.handling));a.cool=.27;
   if(a.heat>=1){startVent(a,1.65*reloadMultiplier(a.handling));this.emit('overheat');}
  }else{
   if(!a.mag){if(!this.reload()){p.fire=.28;this.emit('dry');}return false;}
   a.mag--;
  }
  p.fire=w.rate;
  if(w.explosive){this.telemetry.launches++;this.launch({rocket:w.explosive==='rocket',r:w.radius,damage:w.damage*damageMultiplier(a.damage)});this.emit('shot',{origin:p,tr:[],color:w.color,weapon:p.gun,hits:0,kills:0,headshots:0});return true;}
  const origin={x:p.x,y:p.y+p.eye,z:p.z};const tr=[],targets=[...this.enemies],damageByTarget=new Map();let hits=0,kills=0,headshots=0;
  this.telemetry.shots++;const fitted=attachmentFor(a.attachment);
  for(let i=0;i<(w.pellets??1);i++){
   const spread=w.spread*fitted.spread*(p.aiming?(w.group==='Sniper'?.16:.54):1)*(p.stance==='slide'?1.48:1);
   const yaw=p.yaw+(this.random()-.5)*spread,pitch=p.pitch+(this.random()-.5)*spread;
   const cos=Math.cos(pitch),dir={x:-Math.sin(yaw)*cos,y:Math.sin(pitch),z:-Math.cos(yaw)*cos};
   const hitSurface={};const wall=solidRay(origin,dir,w.range,this.objects,hitSurface),contacts=[];
   for(const e of targets){
    const t=rayBox(origin,dir,{x:e.x,z:e.z,w:e.r*2,d:e.r*2,h:e.y+e.h,low:e.y+.15},wall);
    if(t<wall)contacts.push({e,t});
   }
   contacts.sort((a,b)=>a.t-b.t);
   const victims=contacts.slice(0,w.group==='Shotgun'?2:1),stops=[];let shieldStop=false;
   for(let j=0;j<victims.length;j++){
    const {e,t}=victims[j],point={x:p.x+dir.x*t,y:origin.y+dir.y*t,z:p.z+dir.z*t},head=point.y-e.y>e.h*.80;
    const shieldBefore=e.shield;hits++;if(head)headshots++;
    const precision=w.execute&&head&&e.kind!=='heavy',weak=weakHit(e,point);if(weak)this.telemetry.weak++;
    const falloff=w.group==='Shotgun'?Math.max(.37,1-Math.max(0,t-4)/21)*(j?.52:1):1;
    const d=w.damage*damageMultiplier(a.damage)*(head?(w.head??1.5):1)*falloff*(weak?1.65:1);
    const old=damageByTarget.get(e)??{damage:0,crit:false,pump:0};
    old.damage+=d;old.crit||=weak;damageByTarget.set(e,old);
    if(this.hit(e,d,origin,point,precision))kills++;
    if(w.group==='Shotgun'&&head&&j===0&&e.shield===shieldBefore)old.pump+=d;
    stops.push(point);
    // A live directional shield stops a pellet from piercing both targets.
    if(e.shield<shieldBefore){shieldStop=true;break;}
   }
   const range=stops.length&&(shieldStop||w.group!=='Shotgun'||stops.length>=2)?victims[stops.length-1].t:wall;
   const end={x:p.x+dir.x*range,y:origin.y+dir.y*range,z:p.z+dir.z*range};
   tr.push({end,impact:wall<w.range||!!stops.length,stops,surface:range===wall?hitSurface.surface:null});
  }
  for(const [e,{damage,crit,pump}] of damageByTarget){
   if(pump>=199.9&&e.kind!=='heavy'&&e.hp>0&&this.hit(e,0,undefined,undefined,true))kills++;
   const old=this.clock-(e.comboAt??-99)<=1.05;
   e.comboDamage=(old?e.comboDamage:0)+damage;e.comboHits=(old?e.comboHits:0)+1;e.comboAt=this.clock;
   this.emit('damageNumber',{id:e.id,x:e.x,y:e.y+e.h+(e.kind==='heavy'?.98:.40),z:e.z,total:Math.round(e.comboDamage),combo:crit||e.comboHits>=3});
  }
  p.pitch=Math.min(1.32,p.pitch+w.recoil*fitted.recoil*(p.aiming?.66:1));if(hits)this.telemetry.hits++;this.emit('shot',{origin,tr,color:w.color,weapon:p.gun,hits,kills,headshots});
  return true;
 }
 movePlayer(dt,input){
  const p=this.player;
  if(climbLadder(p,dt,input.use?ladderDirection(p,this.objects):0)){
   p.aiming=false;p.stance='stand';p.driveX=p.driveZ=p.vx=p.vz=0;p.jumpBuffer=p.groundGrace=0;p.mantle=null;return;
  }
  if(p.mantle){
   p.mantle.age+=dt;const t=Math.min(1,p.mantle.age/mantleDuration);
   const q=mantleStep(p.mantle,t);
   if(!playerClearAt(q.x,q.z,.38,this.objects,q.y,1.68)){p.mantle=null;p.onGround=false;p.vy=0;return;}
   p.x=q.x;p.z=q.z;p.y=q.y;p.vx=p.vz=0;
   if(t===1){p.mantle=null;p.onGround=true;p.vy=0;}
   return;
  }
  // Keep a valid standing location for recovery if an old checkpoint or an
  // unforeseen overlap leaves the player embedded in the world.
  const valid=(x,z,y,height=1.68)=>playerClearAt(x,z,.38,this.objects,y,height)&&playerFloor(x,z,y,this.objects)<=y+.095;
  const recover=()=>{
   const previous=this.lastSafePlayer;
   const at={x:p.x,z:p.z,y:playerFloor(p.x,p.z,p.y,this.objects)};
   const candidate=[at,previous,position].find(q=>q&&valid(q.x,q.z,q.y??0));
   if(!candidate)return false;
   Object.assign(p,{x:candidate.x,z:candidate.z,y:candidate.y??0,onGround:true,vy:0,vx:0,vz:0,driveX:0,driveZ:0,slide:0,stance:'stand',jumpBuffer:0,groundGrace:0});
   return true;
  };
  if(!valid(p.x,p.z,p.y,stanceHeight(p.stance)))recover();
  if(p.onGround&&valid(p.x,p.z,p.y))this.lastSafePlayer={x:p.x,z:p.z,y:p.y};
  p.jumpBuffer=input.jump?jumpLead:Math.max(0,(p.jumpBuffer??0)-dt);
  p.groundGrace=p.onGround?ledgeGrace:Math.max(0,(p.groundGrace??0)-dt);
  const f=input.forward||0,s=input.side||0,l=Math.max(1,Math.hypot(f,s));
  const dx=(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*s)/l,dz=(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*s)/l;
  p.aiming=Boolean(input.aim)&&!p.slide;
  const sprintIntent=!!input.sprint&&f>0;
  if(!sprintIntent)this.sprintExhausted=false;
  else if(p.stamina<=4)this.sprintExhausted=true;
  const sprint=sprintIntent&&!this.sprintExhausted&&(p.stance==='sprint'||p.stamina>=14)&&!p.aiming;
  if(input.slide&&sprint&&p.onGround&&!p.slide&&p.stamina>16){p.slide=.68;p.slideX=dx;p.slideZ=dz;p.stamina-=16;this.emit('slide');}
  const sliding=p.slide>0;
  const lowCeiling=!sliding&&!playerClearAt(p.x,p.z,.38,this.objects,p.y,1.68);
  const mustCrawl=lowCeiling&&!playerClearAt(p.x,p.z,.38,this.objects,p.y,1.2);
  const crouch=input.crouch||lowCeiling;
  const running=sprint&&!crouch&&!sliding;
  p.stance=sliding||mustCrawl?'slide':crouch?'crouch':running?'sprint':'stand';
  p.eye+=( (p.stance==='slide'?.69:crouch?1.02:1.66)-p.eye)*(1-Math.exp(-dt*14));
  p.eye=Math.min(p.eye,stanceHeight(p.stance)-.02);
  p.stamina=Math.max(0,Math.min(100,p.stamina+(running?-24:sliding?0:18)*dt));
  if(p.jumpBuffer>0&&p.groundGrace>0&&!lowCeiling){
   const mantle=p.onGround&&!crouch&&!sliding&&f>.15?findMantle(p,dx,dz,this.objects):null;
   p.groundGrace=p.jumpBuffer=0;
   if(mantle){p.mantle={...mantle,age:0};p.aiming=false;p.onGround=false;p.driveX=p.driveZ=0;p.vx=p.vz=0;this.emit('mantle');return;}
   p.vy=this.perk('vault')?9.6:6.02;p.onGround=false;p.slide=0;this.emit('jump');
  }
  const speed=(sliding?6.7+6.6*(p.slide/.68):mustCrawl?1.85:running?9.05:crouch?2.72:p.aiming?3.25:4.99)*(this.perk('rush')?1.50:1)*(this.weaponPerk()==='speed'?1.18:1);
  const oldX=p.x,oldZ=p.z;
  const airborne=!p.onGround;
  if(sliding){p.driveX=p.slideX*speed;p.driveZ=p.slideZ*speed;}
  else [p.driveX,p.driveZ]=moveVelocity(p.driveX??0,p.driveZ??0,dx*speed,dz*speed,dt,airborne);
  slide(p,p.driveX*dt,p.driveZ*dt,.38,this.objects,airborne);
  if(sliding){p.slide=Math.max(0,p.slide-dt);if(Math.hypot(p.x-oldX,p.z-oldZ)<dt*.2)p.slide=0;}
  const h=playerFloor(p.x,p.z,p.y,this.objects);
  if(p.onGround&&Math.abs(h-p.y)<.24){p.y=h;}
  else{
   p.onGround=false;const prev=p.y;
   p.vy-=15.0*dt;
   const next=p.y+p.vy*dt;
   const height=stanceHeight(p.stance),ceiling=p.vy>0?ceilingAbove(p.x,p.z,p.y+height,next+height,this.objects):Infinity;
   if(ceiling<Infinity){p.y=Math.max(p.y,ceiling-height-.028);p.vy=0;}else p.y=next;
   if(p.y<=h&&p.vy<=0){
    const speed=-p.vy;p.y=h;p.onGround=true;p.vy=0;if(speed>1.45||prev-h>.11)this.emit('land',{speed});
   }
  }
  if(!valid(p.x,p.z,p.y,stanceHeight(p.stance))&&recover())return;
  if(p.onGround&&valid(p.x,p.z,p.y))this.lastSafePlayer={x:p.x,z:p.z,y:p.y};
  p.vx=(p.x-oldX)/dt;p.vz=(p.z-oldZ)/dt;
  if(p.onGround&&!sliding){
   this.steps+=Math.hypot(p.x-oldX,p.z-oldZ);
   const stride=running?1.73:crouch?1.57:1.47;
   if(this.steps>=stride){
    this.steps%=stride;const inside=buildings.some(b=>Math.abs(p.x-b.x)<b.w*.48&&Math.abs(p.z-b.z)<b.d*.48);
    this.emit('step',{sprint:running,surface:p.y>.42?'metal':inside?'interior':'street',pan:this.stepLeft?.14:-.14});this.stepLeft=!this.stepLeft;
   }
  }
 }
 throwGrenade(e,p){
  const dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz),duration=.82+Math.min(d,18)*.027,y=e.y+1.45;
  this.grenades.push({id:++this.id,x:e.x,y,z:e.z,vx:dx/duration,vz:dz/duration,vy:(p.y-y+6.4*duration**2)/duration,life:duration+.82,tx:p.x,tz:p.z,r:4.3});
  this.emit('throw',{enemy:e});
 }
 rangedBolt(e,p,kind,arm=0){
  const x=e.x+Math.cos(e.yaw)*arm,z=e.z-Math.sin(e.yaw)*arm,y=e.y+(kind==='heavy'?1.52:1.30),dy=(p.y+p.eye*.60)-y,dx=p.x-x,dz=p.z-z;
  const len=Math.hypot(dx,dy,dz)||1,speed=(kind==='heavy'?12.6:kind==='lancer'?26:20)+Math.min(4,this.wave*.15);
  const aim=kind==='heavy'?0:(.042-Math.min(.025,this.wave*.0014));
  const vx=dx/len+(this.random()-.5)*aim,vz=dz/len+(this.random()-.5)*aim,vy=dy/len+(this.random()-.5)*aim;
  this.bolts.push({id:++this.id,kind,x:x+vx*.51,y:y+vy*.51,z:z+vz*.51,vx:vx*speed,vy:vy*speed,vz:vz*speed,life:2.8});
  this.emit(kind==='heavy'?'bolt':kind==='lancer'?'enemyLaser':'rangedShot',{enemy:e});
 }
 moveEnemy(e,dt){
  if(e.training){e.flash=Math.max(0,e.flash-dt);return;}
  const actual=this.player,cloaked=this.power('cloak');
  const p=cloaked?this.lastKnown:actual,dx=p.x-e.x,dz=p.z-e.z,dist=Math.hypot(dx,dz),height=Math.abs(e.y-p.y);
  const heavy=e.kind==='heavy',rush=e.bossPhase===2,dog=e.kind==='hound',grenadier=e.kind==='grenadier',ranged=e.kind==='ranged',lancer=e.kind==='lancer';
  e.flash=Math.max(0,e.flash-dt);e.attack=Math.max(0,e.attack-dt);e.repath-=dt;
  if(climbLadder(e,dt)||e.entranceUntil>this.clock)return;
  const visible=!cloaked&&sight(e.x,e.y+(dog?.48:1.22),e.z,p.x,p.y+(p.stance==='crouch'?.72:1.1),p.z,this.objects);
  if(heavy&&e.salvoAt&&this.clock>=e.salvoAt){
   e.salvoAt=0;
   if(!rush&&visible&&dist<35){e.yaw=Math.atan2(dx,dz);this.rangedBolt(e,p,'heavy',-.46);this.rangedBolt(e,p,'heavy',.46);}
  }
  if(ranged&&e.burst){
   e.burstAt-=dt;
   if(cloaked||!visible||dist>31){e.burst=0;}
   else if(e.burstAt<=0){e.burst--;e.burstAt=.145;e.yaw=Math.atan2(dx,dz);this.rangedBolt(e,p,'ranged');}
   if(e.burst)return;
  }
  if(dog&&e.lunge){
   const beforeX=e.x,beforeZ=e.z;const vx=e.lungeX,vz=e.lungeZ;
   e.lunge=Math.max(0,e.lunge-dt);slide(e,vx*10.8*dt,vz*10.8*dt,.34,this.objects);e.y=supportAt(e.x,e.z,e.y,this.objects);
   if(!e.lungeHit&&Math.abs(e.y-actual.y)<.88&&Math.hypot(e.x-actual.x,e.z-actual.z)<1.01){e.lungeHit=true;this.damage(16,e);}
   if(Math.hypot(e.x-beforeX,e.z-beforeZ)<.01)e.lunge=0;return;
  }
  if(e.wind){
   e.wind=Math.max(0,e.wind-dt);e.yaw=Math.atan2(dx,dz);
   if(!e.wind){
    if(e.striking){e.striking=false;e.attack=1.05;if(visible&&dist<2.95&&height<1.35)this.damage(32,e);return;}
    e.attack=heavy?Math.max(1.2,2.35-this.wave*.034):dog?1.38:ranged?Math.max(1.05,2.65-this.wave*.055):lancer?2.7:4.2;
    if(heavy&&visible&&dist<35){
     this.rangedBolt(e,p,'heavy',-.46);this.rangedBolt(e,p,'heavy',.46);if(!rush&&e.bossPhase===1)e.salvoAt=this.clock+.22;
    }else if(ranged&&visible&&dist<30){
     e.burst=this.wave>=12?3:2;e.burstAt=.14;this.rangedBolt(e,p,'ranged');e.burst--;
    }else if(lancer&&visible&&dist<40){this.rangedBolt(e,p,'lancer');
    }else if(dog&&visible&&height<1&&dist<7){e.lunge=.30;e.lungeHit=false;e.lungeX=dx/(dist||1);e.lungeZ=dz/(dist||1);this.emit('lunge',{enemy:e});}
    else if(grenadier&&visible&&dist<22)this.throwGrenade(e,p);
   }
   return;
  }
  if(rush&&!e.attack&&visible&&attackWindow(e,this.enemies,this.wave)&&dist<2.75&&height<1.2){e.striking=true;e.wind=e.windTotal=.36;this.emit('bossSlam',{enemy:e});return;}
  if(!e.attack&&visible&&attackWindow(e,this.enemies,this.wave)&&((heavy&&dist<(rush?32:30)&&dist>(rush?9:2.3))||(dog&&dist>1.2&&dist<5.8&&height<.65)||(grenadier&&dist<20&&dist>4)||(ranged&&dist<29&&dist>3.6)||(lancer&&dist<40&&dist>4))){
   e.wind=e.windTotal=dog?.23:heavy?.73:ranged?.49:lancer?.71:.77;this.emit(dog?'houndWind':heavy?'bossCharge':ranged||lancer?'rangedAim':'grenadeWind',{enemy:e});return;
  }
  const melee=e.r+.86;
  if(dist<melee&&height<(dog?.82:1.32)&&visible){
   e.yaw=Math.atan2(dx,dz);
   if(!e.attack){e.attack=heavy?1.3:dog?.78:1;this.damage(heavy?24:dog?12:e.kind==='stalker'?15:11,e);}
   return;
  }
  const focus=cloaked?p:contactGoal(e,p,visible,this.clock);
  let tx=focus.x,tz=focus.z;
  if(e.kind==='stalker'&&this.wave>=4&&dist>4&&visible){
   const side=flankLane(e),lead=this.wave>=7?.50:.25,f=Math.min(4,dist*.25);
   const fx=p.x+p.vx*lead-dz/dist*f*side,fz=p.z+p.vz*lead+dx/dist*f*side;
   if(clearAt(fx,fz,e.r,this.objects)&&Math.abs(groundAt(fx,fz)-p.y)<1){tx=fx;tz=fz;}
  }
  if((heavy&&!rush||grenadier||ranged||lancer)&&visible&&dist<(lancer?18:ranged?14:10)&&dist>4&&height<.6){
   const side=flankLane(e);const a=e.x-dz/dist*3*side,b=e.z+dx/dist*3*side;
   if(floorLine(e.x,e.z,a,b,e.y,e.y,this.objects)){tx=a;tz=b;}
  }
  if((ranged||lancer)&&visible&&this.wave>=6&&e.attack>.45&&dist>7&&dist<22&&height<.75){
   if(this.clock>=(e.coverAt??0)){
    e.coverAt=this.clock+.65+(e.id%4)*.08;
    e.cover=coverPocket(e,p,this.objects,(x,z)=>clearAt(x,z,e.r,this.objects,e.y)&&
     floorLine(e.x,e.z,x,z,e.y,e.y,this.objects));
   }
   if(e.cover){tx=e.cover.x;tz=e.cover.z;}
  }
  if(!heavy&&!dog&&!cloaked&&dist>5){
   const tank=this.enemies.find(o=>o.kind==='heavy'&&(e.sector===o.sector||!e.sector)&&Math.abs(o.y-e.y)<.8&&Math.hypot(o.x-e.x,o.z-e.z)<13&&Math.hypot(o.x-p.x,o.z-p.z)<dist+2);
   const dest=escortDestination(e,tank,p,(x,z)=>clearAt(x,z,e.r,this.objects)&&Math.abs(supportAt(x,z,e.y,this.objects)-e.y)<.58);
   if(dest){tx=dest.x;tz=dest.z;e.escorting=tank.id;}else e.escorting=0;
  }
  const nearGround=tx===focus.x&&tz===focus.z?supportAt(tx,tz,focus.y,this.objects,0):supportAt(tx,tz,e.y,this.objects);
  const canWalk=floorLine(e.x,e.z,tx,tz,e.y,nearGround,this.objects)&&sight(e.x,e.y+.62,e.z,tx,nearGround+.62,tz,this.objects);
  if(!canWalk||height>1.15){
   if(e.repath<=0){e.path=this.route(e,{x:tx,z:tz,y:nearGround});e.repath=(this.wave>=7?.47:this.wave>=2?.83:1.4)+this.random()*.35;}
   while(e.path.length&&Math.hypot(e.x-e.path[0].x,e.z-e.path[0].z,e.y-(e.path[0].y??groundAt(e.path[0].x,e.path[0].z)))<.69)e.path.shift();
   if(e.path.length){
    const next=e.path[0];
    if(next.climb){
     if(ladderDirection(e,this.objects)===next.climb){e.path.shift();climbLadder(e,dt,next.climb);return;}
     const entry=next.climb>0?caravan.ladder.bottom:caravan.ladder.top;
     tx=entry.x;tz=entry.z;
    }else{tx=next.x;tz=next.z;}
   }
  }else e.path=[];
  let mx=tx-e.x,mz=tz-e.z;
  for(const o of this.enemies){if(o===e||Math.abs(o.y-e.y)>.9)continue;const ax=e.x-o.x,az=e.z-o.z,d=Math.hypot(ax,az),r=e.r+o.r+.17;if(d>.026&&d<r){mx=mx*.47+ax/d*(r-d)*1.8;mz=mz*.47+az/d*(r-d)*1.8;}}
  const length=Math.hypot(mx,mz);
  if(length>.05){
   const oldX=e.x,oldZ=e.z;e.yaw=Math.atan2(mx,mz);const speed=e.speed*(rush?1.58:1);slide(e,mx/length*speed*dt,mz/length*speed*dt,e.r,this.objects);e.y=supportAt(e.x,e.z,e.y,this.objects);
   if(heavy){e.step+=Math.hypot(e.x-oldX,e.z-oldZ);if(e.step>.84){e.step%=.84;this.emit('bossStep',{enemy:e});}}
  }
 }
 tick(dt,input={}){
  if(this.phase==='dead'||this.phase==='complete'||!(dt>0))return;const p=this.player;this.clock+=dt;
  if(this.bodies.length)this.bodies=this.bodies.filter(e=>e.expiry>this.clock);
  if(this.weaponDrops.length)this.weaponDrops=this.weaponDrops.filter(e=>e.expiry>this.clock);
  p.fire=Math.max(0,p.fire-dt);this.tickReserve(dt);if(input.throwGrenade)this.throwPlayerGrenade();
  if(p.reload){
   const weapon=p.gun,before=1-p.reload/p.reloadTotal;
   p.reload=Math.max(0,p.reload-dt);
   for(const cue of reloadCues(weapon,before,1-p.reload/p.reloadTotal))this.emit(cue,{weapon});
   if(!p.reload){
    const a=p.kit[weapon],fill=Math.min(weapons[weapon].mag-a.mag,a.stock);
    a.mag+=fill;a.stock-=fill;this.emit('loaded',{weapon,manual:true});
   }
  }
  if(input.switch)this.switch(p.slots[input.switch-1]);
  if(input.reload)this.reload();if(input.use&&!ladderDirection(p,this.objects)&&!p.climb){if(!this.useRunPoint())this.use();}if(this.phase==='complete')return;if(input.upgrade)this.upgrade(input.upgrade);if(input.power)this.usePower(input.power);if(input.buyPower)this.buyPower(input.buyPower);
  this.movePlayer(dt,input);
  if(!this.power('cloak'))this.lastKnown={x:p.x,y:p.y,z:p.z,eye:p.eye,stance:p.stance,vx:p.vx,vz:p.vz};
  if(input.pressed||input.fire&&weapons[p.gun].automatic)this.fire();
  if(p.hp<=32&&this.clock>=this.nextHeartbeat){
   this.nextHeartbeat=this.clock+(p.hp<=15?.80:1.20);this.emit('heartbeat');
  }
  const cue=updateContract(this.contract,p,dt);
  if(this.phase==='fight'&&this.contract?.kind==='storm'&&this.contract.phase==='active'&&this.contract.outside&&this.clock>=(this.contract.damageAt??0)){this.contract.damageAt=this.clock+.5;this.damage(4,{storm:true},true);if(this.phase==='dead')return;}
  if(cue){
   if(cue==='contractSuccess'){
    this.challengeWins++;this.powerTier=Math.min(4,Math.floor(this.challengeWins/2));
    this.credits+=this.contract.bonus;this.score+=this.contract.bonus;this.dropPerk(p);
   }
   this.emit(cue,{contract:this.contract});
  }
  if(this.contract?.phase==='active'&&this.clock>=this.routeTime){
   const next=nearestTarget(this.contract,p);this.routeTime=this.clock+1.15;
   this.contractRoute=next?this.route(p,next):[];
  }else if(this.contract?.phase!=='active')this.contractRoute=[];

  for(const item of this.loot){
   if(item.expiry<=this.clock||Math.abs(p.y-item.y)>1.15||Math.hypot(p.x-item.x,p.z-item.z)>1.25)continue;
   if(item.type==='perk'){this.collectPerk(item.perk);item.expiry=0;continue;}
   if(item.type==='heal'){if(p.hp>=99)continue;p.hp=Math.min(100,p.hp+(item.heavy?38:24));}
   else{
    const k=item.ammo,a=p.kit[k],w=weapons[k];
    if(!a||!w?.ammo||a.stock>=w.cap)continue;
    a.stock=Math.min(w.cap,a.stock+ammoPickupSize(w,item.heavy));
   }
   item.expiry=0;this.emit('pickup',{type:item.type,ammo:item.ammo});
  }
  this.loot=this.loot.filter(i=>i.expiry>this.clock);
  if(this.phase==='evac'&&this.clock>=this.evacUntil){
   this.deathKind='extraction';this.phase='dead';this.emit('operationExpired');this.emit('dead');return;
  }
  if(!input.skip){this.skipHeld=0;this.skipLatched=false;}
  if(this.phase==='break'){this.wait-=dt;if(input.skip&&!this.skipLatched)this.skipHeld+=dt;if(this.wait<=0||this.skipHeld>=.95){this.skipLatched=!!input.skip;this.skipHeld=0;this.startWave();}}
  if(this.phase==='fight'&&this.queue.length){
   this.spawnDelay-=dt;
   if(this.spawnDelay<=0&&this.enemies.length<15){
    const e=this.spawn(this.queue[0]);
    if(e){this.queue.shift();this.spawnDelay=this.spawnIndex%3===0?Math.max(.67,1.43-this.wave*.033):Math.max(.33,.78-this.wave*.027);}
    else this.spawnDelay=.27;
   }
  }
  for(const e of this.enemies){this.moveEnemy(e,dt);if(this.phase==='dead')return;}
  this.bolts=this.bolts.filter(b=>{
   const x=b.x+b.vx*dt,y=b.y+(b.vy??0)*dt,z=b.z+b.vz*dt;b.life-=dt;
   if(b.life<=0){this.emit('boltImpact',{x,y,z});return false;}
   const dx=x-b.x,dy=y-b.y,dz=z-b.z,len=Math.hypot(dx,dy,dz)||.001;
   const dir={x:dx/len,y:dy/len,z:dz/len};
   const t=rayBox(b,dir,{x:p.x,z:p.z,w:.92,d:.92,h:p.y+p.eye+.16,low:p.y+.12},len);
   let wall=solidRay(b,dir,len,this.objects);
   if(b.kind==='ranged'||b.kind==='lancer'){
    for(const tank of this.enemies)if(tank.kind==='heavy')wall=Math.min(wall,rayBox(b,dir,{x:tank.x,z:tank.z,w:tank.r*2,d:tank.r*2,h:tank.y+tank.h,low:tank.y+.12},wall));
   }
   if(t<len&&t<=wall){this.damage(b.kind==='ranged'?9+Math.min(this.wave,24)*.32:b.kind==='lancer'?15+Math.min(this.wave,24)*.48:(this.wave<5?13:10)+Math.min(this.wave,24)*.35,b,true);return false;}
   if(wall<len-.01){this.emit('boltImpact',{x:b.x+dir.x*wall,y:b.y+dir.y*wall,z:b.z+dir.z*wall});return false;}
   Object.assign(b,{x,y,z});return true;
  });
  this.grenades=this.grenades.filter(g=>{
   g.life-=dt;if(!g.rocket)g.vy-=12.8*dt;
   const nx=g.x+g.vx*dt,nz=g.z+g.vz*dt,ny=g.y+g.vy*dt,floor=supportAt(nx,nz,g.y,this.objects,.05)+.14;
   if(g.rocket){
    const d=Math.hypot(nx-g.x,ny-g.y,nz-g.z)||.001,dir={x:(nx-g.x)/d,y:(ny-g.y)/d,z:(nz-g.z)/d};
    let stop=solidRay(g,dir,d,this.objects);if(ny<floor)stop=0;
    for(const e of this.enemies)stop=Math.min(stop,rayBox(g,dir,{x:e.x,z:e.z,w:e.r*2,d:e.r*2,h:e.y+e.h,low:e.y+.12},stop));
    g.x+=dir.x*Math.max(0,stop-.025);g.y+=dir.y*Math.max(0,stop-.025);g.z+=dir.z*Math.max(0,stop-.025);
    if(stop<d)g.life=0;g.tx=g.x;g.tz=g.z;
   }else{
    if(!sight(g.x,g.y,g.z,nx,Math.max(floor,ny),nz,this.objects)){g.vx*=-.29;g.vz*=-.29;}
    else{g.x=nx;g.z=nz;}
    g.y=Math.max(ny,supportAt(g.x,g.z,g.y,this.objects,.05)+.14);
    if(ny<=floor){g.vy=Math.abs(g.vy)<1.4?0:-g.vy*.31;g.vx*=.67;g.vz*=.67;g.tx=g.x;g.tz=g.z;}
   }
   if(g.life>0)return true;
   if(g.friendly)for(const e of [...this.enemies]){
    const point={x:e.x,y:e.y+Math.min(1,e.h*.5),z:e.z},d=Math.hypot(point.x-g.x,point.y-g.y,point.z-g.z);
    if(d>=g.r||!sight(g.x,g.y,g.z,point.x,point.y,point.z,this.objects))continue;
    const n=g.damage*(1-d/(g.r*1.18));this.hit(e,n,g,point);
    this.emit('damageNumber',{id:e.id,x:e.x,y:e.y+e.h+.45,z:e.z,total:Math.round(n),combo:false});
   }
   const d=Math.hypot(p.x-g.x,p.z-g.z,(p.y+.65-g.y)*1.18);
   if(!g.friendly&&d<g.r&&sight(g.x,g.y,g.z,p.x,p.y+.68,p.z,this.objects))this.damage(49*(1-d/(g.r*1.32)),g);
   this.emit('blast',{x:g.x,y:g.y,z:g.z,r:g.r});return false;
  });
  if(this.phase==='fight'&&!this.queue.length&&!this.enemies.length&&!(this.contract?.kind==='storm'&&this.contract.phase==='active')){
   const payout=Math.round(waveCredits(this.wave)*this.difficulty.payout);
   this.phase='break';this.wait=30;this.bolts=[];this.grenades=this.grenades.filter(g=>g.friendly);p.shield=Math.min(p.shieldMax,p.shield+this.difficulty.shield);this.credits+=payout;this.score+=payout;
   this.emit('clear',{wave:this.wave,payout});
   if(this.run.waves&&this.wave>=this.run.waves){
    if(this.objectivesReady())this.beginEvac();
    else {this.phase='operation';this.emit('operationFinalObjective');}
   }
  }
 }
}
