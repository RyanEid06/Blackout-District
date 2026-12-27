import {world,stations,spawnGates,position,slide,clearAt,rayBox,navigation,groundAt,groundUnder,supportAt,floorLine,sight,solidRay,upgradeNear} from './world.js';
import {weapons,keys,newKit,coolLaser,startVent,pulseHeat} from './loadout.js';
import {abilities,maxRank,upgradeRank,upgradeCost,armorReduction,damageMultiplier,reloadMultiplier,waveCredits,abilityCost,powerState,mechanicRound,powerStatus,pickSlot} from './progression.js';
export {weapons,keys,upgradeCost,upgradeRank,maxRank,abilities,abilityCost,powerStatus,mechanicRound,armorReduction};
export function seeded(seed=4291){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function wavePlan(w){
 const heavy=w%5===0,hounds=w%4===0;
 return Array.from({length:Math.min(46,4+w*2)},(_,i)=>{
  if(heavy&&(i%(w%10===0?2:4)===0||i===1))return 'heavy';
  if(hounds&&i%3!==0)return 'hound';
  if(w>=3&&i%9===3)return 'grenadier';
  if(w>=2&&i%Math.max(2,7-Math.floor(w/3))===Math.min(2,Math.max(2,7-Math.floor(w/3))-1))return 'ranged';
  if(w>=3&&i%7===4)return 'shield';
  return w>=3&&i%4===1?'stalker':'drone';
 });
}
const spec={
 drone:{hp:53,h:1.98,r:.38,speed:2.13,score:100},
 stalker:{hp:65,h:1.84,r:.38,speed:3.23,score:160},
 heavy:{hp:240,h:2.65,r:.69,speed:1.82,score:450},
 hound:{hp:40,h:.91,r:.34,speed:4.18,score:135},
 ranged:{hp:73,h:2.03,r:.43,speed:2.29,score:205},
 shield:{hp:87,h:2.04,r:.46,speed:1.72,score:190},
 grenadier:{hp:82,h:2.04,r:.40,speed:2.18,score:220}
};
export class Game{
 constructor({random=Math.random,objects=world,firstWave=1}={}){
  this.random=random;this.objects=objects;this.route=navigation(objects);this.clock=0;
  this.player={...position,y:0,vy:0,onGround:true,eye:1.66,stance:'stand',slide:0,slideX:0,slideZ:0,pitch:0,hp:100,shield:65,shieldMax:65,stamina:100,aiming:false,gun:'pistol',kit:{pistol:newKit('pistol')},slots:['pistol',null,null,null,null],powers:powerState(),armor:0,fire:0,reload:0,lastHit:-10,vx:0,vz:0};
  this.wave=firstWave-1;this.phase='break';this.wait=4;this.queue=[];this.spawnDelay=0;this.enemies=[];this.bolts=[];this.grenades=[];this.loot=[];this.events=[];this.kills=0;this.score=0;this.lastKnown={...position,y:0,eye:1.66,stance:'stand',vx:0,vz:0};this.credits=0;this.id=0;
  this.stations=stations.map(s=>({...s,ready:0}));
 }
 emit(kind,data={}){this.events.push({kind,...data});}
 drain(){const list=this.events;this.events=[];return list;}
 startWave(){
  this.wave++;this.phase='fight';this.queue=wavePlan(this.wave);this.spawnDelay=0;
  this.emit('wave',{wave:this.wave,heavy:this.wave%5===0,hounds:this.wave%4===0});
 }
 spawn(kind,at){
  let candidates=spawnGates.filter(([x,z])=>Math.hypot(x-this.player.x,z-this.player.z)>11&&clearAt(x,z,.7,this.objects));
  if(!candidates.length)candidates=spawnGates;
  const [x,z]=at??candidates[(this.random()*candidates.length)|0],s=spec[kind];
  const hp=s.hp+this.wave*(kind==='heavy'?15:kind==='hound'?3.5:5.7)+Math.max(0,this.wave-12)*3;
  const e={id:++this.id,x,z,y:groundAt(x,z),kind,hp,max:hp,h:s.h,r:s.r,speed:s.speed+Math.min(this.wave,17)*.076,attack:1+this.random(),repath:this.random(),path:[],yaw:0,flash:0,wind:0,lunge:0,lungeHit:false,burst:0,burstAt:0,shield:kind==='shield'?120+this.wave*5:0};
  this.enemies.push(e);this.emit('spawn',{enemy:e});return e;
 }
 obtain(k){
  if(!weapons[k]||this.player.kit[k])return false;
  const p=this.player;p.kit[k]=newKit(k);const slot=p.slots.indexOf(null);if(slot>=0)p.slots[slot]=k;return true;
 }
 assign(index,k){
  const p=this.player,next=pickSlot(p.slots,p.kit,index,k);if(!next)return false;p.slots=next;
  if(!p.slots.includes(p.gun))this.switch(k);
  this.emit('slots');return true;
 }
 switch(k){const p=this.player;if(p.kit[k]&&p.slots.includes(k)&&p.gun!==k){p.gun=k;p.reload=0;p.fire=.16;this.emit('equip',{weapon:k});}}
 reloadTime(){const p=this.player,w=weapons[p.gun],a=p.kit[p.gun];return w.reload*reloadMultiplier(a.handling);}
 reload(){
  const p=this.player,w=weapons[p.gun],a=p.kit[p.gun];
  if(w.heat){if(a.vent||a.heat<.17)return false;startVent(a,Math.min(.82,.28+a.heat*.37));this.emit('vent');return true;}
  if(p.reload||!a.stock||a.mag===w.mag)return false;
  p.reload=this.reloadTime();p.reloadTotal=p.reload;this.emit('reload',{duration:p.reload});return true;
 }
 nearby(){const p=this.player;return this.stations.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<2.55&&p.y<1.15);}
 canUpgrade(){const p=this.player;return upgradeNear(p.x,p.z)&&p.y<1.15;}
 upgrade(kind){
  const p=this.player;if(!this.canUpgrade()||this.phase==='dead'||!['damage','handling','armor'].includes(kind))return false;
  const rank=upgradeRank(p,kind),cost=upgradeCost(p,kind);
  if(rank>=maxRank||this.credits<cost){this.emit('upgradeDenied',{reason:rank>=maxRank?'MAX RANK':'NOT ENOUGH CREDITS'});return false;}
  this.credits-=cost;if(kind==='armor')p.armor++;else p.kit[p.gun][kind]++;
  this.emit('upgrade',{upgrade:kind,weapon:p.gun,rank:rank+1});return true;
 }
 use(){
  const s=this.nearby();if(!s||s.ready>this.clock)return false;
  const p=this.player,k=s.weapon,w=weapons[k],fresh=this.obtain(k),a=p.kit[k];
  if(!fresh&&w.heat){a.heat=0;a.vent=0;}else if(!fresh)a.stock=Math.min(w.cap,a.stock+Math.ceil(w.stock*.69));
  s.ready=this.clock+26;if(p.slots.includes(k))this.switch(k);this.emit('cache',{weapon:k,fresh,shelved:!p.slots.includes(k)});return true;
 }
 power(kind){
  const p=this.player,a=p.powers[kind];return !!a&&a.until>this.clock;
 }
 buyPower(kind){
  const p=this.player,r=mechanicRound(this),a=p.powers[kind];if(!a||r<1||!this.canUpgrade()||this.phase==='dead'||powerStatus(this,kind)!=='unbought')return false;
  const cost=abilityCost(kind,r);if(this.credits<cost){this.emit('upgradeDenied',{reason:'NOT ENOUGH CREDITS'});return false;}
  this.credits-=cost;a.bought=r;this.emit('powerBought',{ability:kind});return true;
 }
 usePower(kind){
  const p=this.player,r=mechanicRound(this),a=p.powers[kind];if(!a||this.phase==='dead'||powerStatus(this,kind)!=='ready')return false;
  if(kind==='heal'&&p.hp>=100){this.emit('upgradeDenied',{reason:'HEALTH ALREADY FULL'});return false;}
  a.used=r;a.until=abilities[kind].duration?this.clock+abilities[kind].duration:0;
  if(kind==='heal')p.hp=100;
  this.emit('powerUsed',{ability:kind});return true;
 }
 damage(n,source,ranged=false){
  const p=this.player;if(this.phase==='dead')return;
  let taken=n*(1-armorReduction(p.armor));
  if(ranged&&p.shield>0){
   const absorbed=Math.min(taken,p.shield);p.shield-=absorbed;taken-=absorbed;
   if(absorbed)this.emit('shieldDamage',{broken:!p.shield,source});
  }
  p.hp=Math.max(0,p.hp-taken);p.lastHit=this.clock;if(taken>0)this.emit('hurt',{source,hp:p.hp});
  if(!p.hp){this.phase='dead';this.emit('dead');}
 }
 hit(e,damage,origin,point){
  if(e.shield>0&&origin&&point){
   const dx=origin.x-e.x,dz=origin.z-e.z,dist=Math.hypot(dx,dz);
   if(dist&&point.y-e.y<1.78&&point.y-e.y>.41&&(dx*Math.sin(e.yaw)+dz*Math.cos(e.yaw))/dist>.48){
    e.shield=Math.max(0,e.shield-damage);this.emit(e.shield?'shieldHit':'shieldBreak',{point,enemy:e});return false;
   }
  }
  e.hp-=damage;e.flash=.13;if(e.hp>0)return false;
  this.enemies=this.enemies.filter(a=>a!==e);this.kills++;this.score+=spec[e.kind].score;
  const type=this.kills%6===0||e.kind==='heavy'&&this.random()<.35?'heal':'ammo';
  this.loot.push({id:++this.id,type,x:e.x,y:e.y,z:e.z,expiry:this.clock+38,heavy:e.kind==='heavy'});
  this.emit('kill',{enemy:e});return true;
 }
 fire(){
  const p=this.player,w=weapons[p.gun],a=p.kit[p.gun];
  if(this.phase==='dead'||p.reload||p.fire)return false;
  if(w.heat){
   if(a.vent){p.fire=.23;this.emit('dry');return false;}
   a.heat=Math.min(1,a.heat+pulseHeat(a.handling));a.cool=.27;
   if(a.heat>=1){startVent(a,1.16);this.emit('overheat');}
  }else{
   if(!a.mag){if(!this.reload()){p.fire=.28;this.emit('dry');}return false;}
   a.mag--;
  }
  p.fire=w.rate;
  const origin={x:p.x,y:p.y+p.eye,z:p.z};const tr=[];let hits=0,kills=0;
  for(let i=0;i<(w.pellets??1);i++){
   const spread=w.spread*(p.aiming?(p.gun==='rail'?.16:.54):1)*(p.stance==='slide'?1.48:1);
   const yaw=p.yaw+(this.random()-.5)*spread,pitch=p.pitch+(this.random()-.5)*spread;
   const cos=Math.cos(pitch),dir={x:-Math.sin(yaw)*cos,y:Math.sin(pitch),z:-Math.cos(yaw)*cos};
   let range=solidRay(origin,dir,w.range,this.objects),victim;
   const impact=range<w.range;
   for(const e of this.enemies){
    const t=rayBox(origin,dir,{x:e.x,z:e.z,w:e.r*2,d:e.r*2,h:e.y+e.h,low:e.y+.15},range);
    if(t<range){range=t;victim=e;}
   }
   const end={x:p.x+dir.x*range,y:origin.y+dir.y*range,z:p.z+dir.z*range};
   if(victim){
    hits++;const d=w.damage*damageMultiplier(a.damage)*(end.y-victim.y>victim.h*.80?1.48:1)*(p.gun==='scatter'?Math.max(.43,1-range/44):1);
    if(this.hit(victim,d,origin,end))kills++;
   }
   tr.push({end,impact:impact||!!victim});
  }
  p.pitch=Math.min(1.32,p.pitch+w.recoil*(p.aiming?.66:1));this.emit('shot',{origin,tr,color:w.color,weapon:p.gun,hits,kills});
  return true;
 }
 movePlayer(dt,input){
  const p=this.player;
  const f=input.forward||0,s=input.side||0,l=Math.max(1,Math.hypot(f,s));
  const dx=(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*s)/l,dz=(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*s)/l;
  p.aiming=Boolean(input.aim)&&!p.slide;
  const sprint=input.sprint&&f>0&&p.stamina>4&&!p.aiming;
  if(input.slide&&sprint&&p.onGround&&!p.slide&&p.stamina>16){p.slide=.68;p.slideX=dx;p.slideZ=dz;p.stamina-=16;this.emit('slide');}
  const sliding=p.slide>0,running=sprint&&!input.crouch&&!sliding;
  p.stance=sliding?'slide':input.crouch?'crouch':running?'sprint':'stand';
  p.eye+=( (sliding?.69:input.crouch?1.02:1.66)-p.eye)*(1-Math.exp(-dt*14));
  p.stamina=Math.max(0,Math.min(100,p.stamina+(running?-24:sliding?0:18)*dt));
  if(input.jump&&p.onGround){p.vy=6.02;p.onGround=false;p.slide=0;this.emit('jump');}
  const speed=sliding?6.35+6.1*(p.slide/.68):running?7.6:input.crouch?2.72:p.aiming?3.25:4.99;
  const oldX=p.x,oldZ=p.z;
  const airborne=!p.onGround;
  slide(p,(sliding?p.slideX:dx)*speed*dt,(sliding?p.slideZ:dz)*speed*dt,sliding?.31:.38,this.objects,airborne);
  if(sliding){p.slide=Math.max(0,p.slide-dt);if(Math.hypot(p.x-oldX,p.z-oldZ)<dt*.2)p.slide=0;}
  const h=groundUnder(p.x,p.z,p.y,this.objects);
  if(p.onGround&&Math.abs(h-p.y)<.24){p.y=h;}
  else{
   p.onGround=false;const prev=p.y;
   p.vy-=15.0*dt;p.y+=p.vy*dt;
   if(p.y<=h&&p.vy<=0){
    p.y=h;p.onGround=true;p.vy=0;if(prev-h>.018)this.emit('land');
   }
  }
  p.vx=(p.x-oldX)/dt;p.vz=(p.z-oldZ)/dt;
 }
 throwGrenade(e,p){
  const dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz),duration=.82+Math.min(d,18)*.027,y=e.y+1.45;
  this.grenades.push({id:++this.id,x:e.x,y,z:e.z,vx:dx/duration,vz:dz/duration,vy:(p.y-y+6.4*duration**2)/duration,life:duration+.82,tx:p.x,tz:p.z,r:4.3});
  this.emit('throw',{enemy:e});
 }
 rangedBolt(e,p,kind){
  const x=e.x,z=e.z,y=e.y+(kind==='heavy'?1.23:1.30),dy=(p.y+p.eye*.60)-y,dx=p.x-x,dz=p.z-z;
  const len=Math.hypot(dx,dy,dz)||1,speed=(kind==='heavy'?12.6:20)+Math.min(4,this.wave*.15);
  const aim=kind==='heavy'?0:(.042-Math.min(.025,this.wave*.0014));
  const vx=dx/len+(this.random()-.5)*aim,vz=dz/len+(this.random()-.5)*aim,vy=dy/len+(this.random()-.5)*aim;
  this.bolts.push({id:++this.id,kind,x:x+vx*.51,y:y+vy*.51,z:z+vz*.51,vx:vx*speed,vy:vy*speed,vz:vz*speed,life:2.8});
  this.emit(kind==='heavy'?'bolt':'rangedShot',{enemy:e});
 }
 moveEnemy(e,dt){
  const actual=this.player,cloaked=this.power('cloak');
  const p=cloaked?this.lastKnown:actual,dx=p.x-e.x,dz=p.z-e.z,dist=Math.hypot(dx,dz),height=Math.abs(e.y-p.y);
  const heavy=e.kind==='heavy',dog=e.kind==='hound',grenadier=e.kind==='grenadier',ranged=e.kind==='ranged';
  e.flash=Math.max(0,e.flash-dt);e.attack=Math.max(0,e.attack-dt);e.repath-=dt;
  const visible=!cloaked&&sight(e.x,e.y+(dog?.48:1.22),e.z,p.x,p.y+(p.stance==='crouch'?.72:1.1),p.z,this.objects);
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
    e.attack=heavy?Math.max(1.2,2.35-this.wave*.034):dog?1.38:ranged?Math.max(1.05,2.65-this.wave*.055):4.2;
    if(heavy&&visible&&dist<28){
     this.rangedBolt(e,p,'heavy');
    }else if(ranged&&visible&&dist<30){
     e.burst=this.wave>=12?3:2;e.burstAt=.14;this.rangedBolt(e,p,'ranged');e.burst--;
    }else if(dog&&visible&&height<1&&dist<7){e.lunge=.30;e.lungeHit=false;e.lungeX=dx/(dist||1);e.lungeZ=dz/(dist||1);this.emit('lunge',{enemy:e});}
    else if(grenadier&&visible&&dist<22)this.throwGrenade(e,p);
   }
   return;
  }
  if(!e.attack&&visible&&((heavy&&dist<24&&dist>2)||(dog&&dist>1.2&&dist<5.8&&height<.65)||(grenadier&&dist<20&&dist>4)||(ranged&&dist<29&&dist>3.6))){
   e.wind=dog?.23:heavy?.60:ranged?.49:.77;this.emit(dog?'houndWind':heavy?'charge':ranged?'rangedAim':'grenadeWind',{enemy:e});return;
  }
  const melee=e.r+.86;
  if(dist<melee&&height<(dog?.82:1.32)&&visible){
   e.yaw=Math.atan2(dx,dz);
   if(!e.attack){e.attack=heavy?1.3:dog?.78:1;this.damage(heavy?24:dog?12:e.kind==='stalker'?15:11,e);}
   return;
  }
  let tx=p.x,tz=p.z;
  if(e.kind==='stalker'&&this.wave>=4&&dist>4){
   const side=e.id%2?1:-1,lead=this.wave>=7?.50:.25,f=Math.min(4,dist*.25);
   const fx=p.x+p.vx*lead-dz/dist*f*side,fz=p.z+p.vz*lead+dx/dist*f*side;
   if(clearAt(fx,fz,e.r,this.objects)&&Math.abs(groundAt(fx,fz)-p.y)<1){tx=fx;tz=fz;}
  }
  if((heavy||grenadier||ranged)&&visible&&dist<(ranged?14:10)&&dist>4&&height<.6){
   const side=e.id%2?1:-1;const a=e.x-dz/dist*3*side,b=e.z+dx/dist*3*side;
   if(floorLine(e.x,e.z,a,b,e.y,e.y,this.objects)){tx=a;tz=b;}
  }
  const nearGround=tx===p.x&&tz===p.z?supportAt(tx,tz,p.y,this.objects,0):supportAt(tx,tz,e.y,this.objects);
  const canWalk=floorLine(e.x,e.z,tx,tz,e.y,nearGround,this.objects)&&sight(e.x,e.y+.62,e.z,tx,nearGround+.62,tz,this.objects);
  if(!canWalk||height>1.15){
   if(e.repath<=0){e.path=this.route(e,{x:tx,z:tz,y:nearGround});e.repath=(this.wave>=7?.47:this.wave>=2?.83:1.4)+this.random()*.35;}
   while(e.path.length&&Math.hypot(e.x-e.path[0].x,e.z-e.path[0].z,e.y-(e.path[0].y??groundAt(e.path[0].x,e.path[0].z)))<.69)e.path.shift();
   if(e.path.length){tx=e.path[0].x;tz=e.path[0].z;}
  }else e.path=[];
  let mx=tx-e.x,mz=tz-e.z;
  for(const o of this.enemies){if(o===e||Math.abs(o.y-e.y)>.9)continue;const ax=e.x-o.x,az=e.z-o.z,d=Math.hypot(ax,az),r=e.r+o.r+.17;if(d>.026&&d<r){mx=mx*.47+ax/d*(r-d)*1.8;mz=mz*.47+az/d*(r-d)*1.8;}}
  const length=Math.hypot(mx,mz);
  if(length>.05){e.yaw=Math.atan2(mx,mz);slide(e,mx/length*e.speed*dt,mz/length*e.speed*dt,e.r,this.objects);e.y=supportAt(e.x,e.z,e.y,this.objects);}
 }
 tick(dt,input={}){
  if(this.phase==='dead'||!(dt>0))return;const p=this.player;this.clock+=dt;
  p.fire=Math.max(0,p.fire-dt);coolLaser(p.kit.laser,dt);
  if(p.reload){p.reload=Math.max(0,p.reload-dt);if(!p.reload){const a=p.kit[p.gun],fill=Math.min(weapons[p.gun].mag-a.mag,a.stock);a.mag+=fill;a.stock-=fill;this.emit('loaded');}}
  if(input.switch)this.switch(p.slots[input.switch-1]);
  if(input.reload)this.reload();if(input.use)this.use();if(input.upgrade)this.upgrade(input.upgrade);if(input.power)this.usePower(input.power);if(input.buyPower)this.buyPower(input.buyPower);
  this.movePlayer(dt,input);
  if(!this.power('cloak'))this.lastKnown={x:p.x,y:p.y,z:p.z,eye:p.eye,stance:p.stance,vx:p.vx,vz:p.vz};
  if(input.pressed||input.fire&&weapons[p.gun].automatic)this.fire();
  if(this.clock-p.lastHit>8&&p.hp<100)p.hp=Math.min(100,p.hp+6*dt);
  for(const item of this.loot){
   if(item.expiry<=this.clock||Math.abs(p.y-item.y)>1.15||Math.hypot(p.x-item.x,p.z-item.z)>1.25)continue;
   if(item.type==='heal'){if(p.hp>=99)continue;p.hp=Math.min(100,p.hp+(item.heavy?45:29));}
   else{
    const k=weapons[p.gun].heat?keys.filter(k=>p.kit[k]&&!weapons[k].heat).sort((a,b)=>p.kit[a].stock/weapons[a].cap-p.kit[b].stock/weapons[b].cap)[0]:p.gun;
    const a=p.kit[k],w=weapons[k];if(a.stock>=w.cap)continue;a.stock=Math.min(w.cap,a.stock+(item.heavy?w.mag*2:Math.max(4,Math.ceil(w.mag*.65))));
   }
   item.expiry=0;this.emit('pickup',{type:item.type});
  }
  this.loot=this.loot.filter(i=>i.expiry>this.clock);
  if(this.phase==='break'){this.wait-=dt;if(this.wait<=0)this.startWave();}
  if(this.phase!=='fight')return;
  if(this.queue.length){this.spawnDelay-=dt;if(this.spawnDelay<=0&&this.enemies.length<13){this.spawn(this.queue.shift());this.spawnDelay=Math.max(.48,1.46-this.wave*.077);}}
  for(const e of this.enemies){this.moveEnemy(e,dt);if(this.phase==='dead')return;}
  this.bolts=this.bolts.filter(b=>{
   const x=b.x+b.vx*dt,y=b.y+(b.vy??0)*dt,z=b.z+b.vz*dt;b.life-=dt;
   if(b.life<=0){this.emit('boltImpact',{x,y,z});return false;}
   const dx=x-b.x,dy=y-b.y,dz=z-b.z,len=Math.hypot(dx,dy,dz)||.001;
   const dir={x:dx/len,y:dy/len,z:dz/len};
   const t=rayBox(b,dir,{x:p.x,z:p.z,w:.92,d:.92,h:p.y+p.eye+.16,low:p.y+.12},len);
   const wall=solidRay(b,dir,len,this.objects);
   if(t<len&&t<=wall){this.damage(b.kind==='ranged'?9+Math.min(this.wave,24)*.32:17+Math.min(this.wave,24)*.55,b,true);return false;}
   if(wall<len-.01){this.emit('boltImpact',{x:b.x+dir.x*wall,y:b.y+dir.y*wall,z:b.z+dir.z*wall});return false;}
   Object.assign(b,{x,y,z});return true;
  });
  this.grenades=this.grenades.filter(g=>{
   g.life-=dt;g.vy-=12.8*dt;
   const nx=g.x+g.vx*dt,nz=g.z+g.vz*dt,ny=g.y+g.vy*dt,floor=supportAt(nx,nz,g.y,this.objects,.05)+.14;
   if(!sight(g.x,g.y,g.z,nx,Math.max(floor,ny),nz,this.objects)){g.vx*=-.29;g.vz*=-.29;}
   else{g.x=nx;g.z=nz;}
   g.y=Math.max(ny,supportAt(g.x,g.z,g.y,this.objects,.05)+.14);
   if(ny<=floor){g.vy=Math.abs(g.vy)<1.4?0:-g.vy*.31;g.vx*=.67;g.vz*=.67;g.tx=g.x;g.tz=g.z;}
   if(g.life>0)return true;
   const d=Math.hypot(p.x-g.x,p.z-g.z,(p.y+.65-g.y)*1.18);
   if(d<g.r&&sight(g.x,g.y,g.z,p.x,p.y+.68,p.z,this.objects))this.damage(49*(1-d/(g.r*1.32)),g);
   this.emit('blast',{x:g.x,y:g.y,z:g.z,r:g.r});return false;
  });
  if(this.phase==='fight'&&!this.queue.length&&!this.enemies.length){
   const payout=waveCredits(this.wave);
   this.phase='break';this.wait=10;this.bolts=[];this.grenades=[];p.hp=Math.min(100,p.hp+15);p.shield=Math.min(p.shieldMax,p.shield+17);this.credits+=payout;this.score+=payout;
   this.emit('clear',{wave:this.wave,payout});
  }
 }
}
