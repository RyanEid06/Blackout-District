import {world,stations,spawnGates,position,slide,clearAt,blocked,rayBox,navigation} from './world.js';
export const weapons={
 pistol:{name:'VECTOR',class:'SIDEARM',mag:12,stock:60,cap:96,damage:34,rate:.29,reload:1.12,spread:.006,recoil:.019,color:0xf8ce8f,range:44,automatic:false},
 smg:{name:'VOLT-9',class:'AUTO SMG',mag:26,stock:104,cap:156,damage:19,rate:.091,reload:1.28,spread:.018,recoil:.011,color:0x90f9f3,range:39,automatic:true},
 scatter:{name:'BREACHER',class:'SCATTERGUN',mag:6,stock:30,cap:48,damage:21,pellets:7,rate:.74,reload:1.55,spread:.076,recoil:.035,color:0xff946e,range:31,automatic:false},
 rail:{name:'LONGSIGHT',class:'PULSE RIFLE',mag:9,stock:45,cap:72,damage:76,rate:.40,reload:1.48,spread:.005,recoil:.026,color:0xd3aafe,range:67,automatic:false}
};
const keys=Object.keys(weapons),eye=1.66;
export function seeded(seed=4291){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function wavePlan(w){
 const heavy=w%5===0;
 return Array.from({length:Math.min(25,4+w*2)},(_,i)=>heavy&&(i%3===0||i===1)?'heavy':w>=3&&i%4===1?'stalker':'drone');
}
export class Game{
 constructor({random=Math.random,objects=world,firstWave=1}={}){
  this.random=random;this.objects=objects;this.route=navigation(objects);this.clock=0;
  this.player={...position,pitch:0,hp:100,stamina:100,aiming:false,gun:'pistol',kit:{pistol:this.load('pistol')},fire:0,reload:0,lastHit:-10,vx:0,vz:0};
  this.wave=firstWave-1;this.phase='break';this.wait=4;this.queue=[];this.spawnDelay=0;this.enemies=[];this.bolts=[];this.loot=[];this.events=[];this.kills=0;this.score=0;this.id=0;
  this.stations=stations.map(s=>({...s,ready:0}));
 }
 load(k){const w=weapons[k];return {mag:w.mag,stock:w.stock};}
 emit(kind,data={}){this.events.push({kind,...data});}
 drain(){const list=this.events;this.events=[];return list;}
 startWave(){
  this.wave++;this.phase='fight';this.queue=wavePlan(this.wave);this.spawnDelay=0;
  this.emit('wave',{wave:this.wave,heavy:this.wave%5===0});
 }
 spawn(kind,at){
  let candidates=spawnGates.filter(([x,z])=>Math.hypot(x-this.player.x,z-this.player.z)>11&&clearAt(x,z,.7,this.objects));
  if(!candidates.length)candidates=spawnGates;
  const [x,z]=at??candidates[(this.random()*candidates.length)|0], heavy=kind==='heavy',stalker=kind==='stalker';
  const hp=heavy?240+this.wave*13:(stalker?65:52)+this.wave*5;
  const e={id:++this.id,x,z,kind,hp,max:hp,h:heavy?2.65:stalker?1.84:1.98,r:heavy?.7:.38,speed:(heavy?1.85:stalker?3.1:2.25)+Math.min(this.wave,14)*.08,attack:1+this.random(),repath:this.random(),path:[],yaw:0,flash:0,wind:0};
  this.enemies.push(e);this.emit('spawn',{enemy:e});return e;
 }
 switch(k){const p=this.player;if(p.kit[k]&&p.gun!==k){p.gun=k;p.reload=0;p.fire=.19;this.emit('equip',{weapon:k});}}
 reload(){
  const p=this.player,w=weapons[p.gun],a=p.kit[p.gun];if(p.reload||!a.stock||a.mag===w.mag)return false;
  p.reload=w.reload;this.emit('reload',{duration:w.reload});return true;
 }
 nearby(){const p=this.player;return this.stations.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<2.55);}
 use(){
  const s=this.nearby();if(!s||s.ready>this.clock)return false;
  const p=this.player,k=s.weapon,was=!!p.kit[k],w=weapons[k];
  if(was){if(p.kit[k].stock>=w.cap){this.switch(k);return false;}p.kit[k].stock=Math.min(w.cap,p.kit[k].stock+Math.ceil(w.stock*.6));}else p.kit[k]=this.load(k);
  s.ready=this.clock+27;this.switch(k);this.emit('cache',{weapon:k,was});return true;
 }
 damage(n,source){
  const p=this.player;if(this.phase==='dead')return;
  p.hp=Math.max(0,p.hp-n);p.lastHit=this.clock;this.emit('hurt',{source,hp:p.hp});
  if(!p.hp){this.phase='dead';this.emit('dead');}
 }
 hit(e,damage){
  e.hp-=damage;e.flash=.13;if(e.hp>0)return false;
  this.enemies=this.enemies.filter(a=>a!==e);this.kills++;this.score+=e.kind==='heavy'?450:e.kind==='stalker'?160:100;
  const type=this.kills%6===0||e.kind==='heavy'&&this.random()<.35?'heal':'ammo';
  this.loot.push({id:++this.id,type,x:e.x,z:e.z,expiry:this.clock+35,heavy:e.kind==='heavy'});
  this.emit('kill',{enemy:e});return true;
 }
 fire(){
  const p=this.player,w=weapons[p.gun],a=p.kit[p.gun];
  if(this.phase==='dead'||p.reload||p.fire)return false;
  if(!a.mag){if(!this.reload()){p.fire=.28;this.emit('dry');}return false;}
  a.mag--;p.fire=w.rate;
  const origin={x:p.x,y:eye,z:p.z};const tr=[];let hits=0,kills=0;
  for(let i=0;i<(w.pellets??1);i++){
   const spread=w.spread*(p.aiming?.54:1);
   const yaw=p.yaw+(this.random()-.5)*spread, pitch=p.pitch+(this.random()-.5)*spread;
   const cos=Math.cos(pitch), dir={x:-Math.sin(yaw)*cos,y:Math.sin(pitch),z:-Math.cos(yaw)*cos};
   let range=dir.y<-.001?Math.min(w.range,-eye/dir.y):w.range,victim;
   for(const b of this.objects)range=Math.min(range,rayBox(origin,dir,b,range));
   const impact=range<w.range;
   for(const e of this.enemies){
    const t=rayBox(origin,dir,{x:e.x,z:e.z,w:e.r*2,d:e.r*2,h:e.h,low:.18},range);
    if(t<range){range=t;victim=e;}
   }
   const end={x:p.x+dir.x*range,y:eye+dir.y*range,z:p.z+dir.z*range};
   if(victim){hits++;const d=w.damage*(end.y>victim.h*.79?1.45:1)*(p.gun==='scatter'?Math.max(.48,1-range/48):1);if(this.hit(victim,d))kills++;}
   tr.push({end,impact:impact||!!victim});
  }
  p.pitch=Math.min(1.32,p.pitch+w.recoil*(p.aiming?.7:1));this.emit('shot',{origin,tr,color:w.color,weapon:p.gun,hits,kills});
  return true;
 }
 moveEnemy(e,dt){
  const p=this.player,dx=p.x-e.x,dz=p.z-e.z,dist=Math.hypot(dx,dz), heavy=e.kind==='heavy';
  e.flash=Math.max(0,e.flash-dt);e.attack=Math.max(0,e.attack-dt);e.repath-=dt;
  const visible=!blocked(e.x,e.z,p.x,p.z,1.05,this.objects);
  if(heavy&&e.wind){
   e.wind=Math.max(0,e.wind-dt);
   if(!e.wind){e.attack=Math.max(1.1,2.35-this.wave*.038);if(visible&&dist<26){
    const vx=dx/Math.max(.01,dist),vz=dz/Math.max(.01,dist),speed=11+this.wave*.12;
    this.bolts.push({id:++this.id,x:e.x+vx*.75,z:e.z+vz*.75,vx:vx*speed,vz:vz*speed,y:1.05,life:3});this.emit('bolt',{enemy:e});
   }}
   return;
  }
  if(heavy&&dist<22&&dist>1.9&&visible&&!e.attack){e.wind=.58;this.emit('charge',{enemy:e});return;}
  const melee=e.r+.92;
  if(dist<melee&&visible){
   e.yaw=Math.atan2(dx,dz);
   if(!e.attack){e.attack=heavy?1.3:.96;this.damage(heavy?25:e.kind==='stalker'?15:11,e);}
   return;
  }
  let tx=p.x,tz=p.z;
  if(e.kind==='stalker'&&this.wave>=4&&dist>4){
   const side=e.id%2?1:-1,lead=this.wave>=7?.48:.25,f=Math.min(3.9,dist*.25);
   const fx=p.x+p.vx*lead-dz/dist*f*side,fz=p.z+p.vz*lead+dx/dist*f*side;
   if(clearAt(fx,fz,e.r,this.objects)){tx=fx;tz=fz;}
  }
  if(heavy&&visible&&dist<11&&dist>4){
   const side=e.id%2?1:-1;tx=e.x-dz/dist*3*side;tz=e.z+dx/dist*3*side;
  }
  if(visible||this.wave>=2){
   if(blocked(e.x,e.z,tx,tz,1.05,this.objects)){
    if(e.repath<=0){e.path=this.route(e,{x:tx,z:tz});e.repath=(this.wave>=7?.55:.95)+this.random()*.35;}
    while(e.path.length&&Math.hypot(e.x-e.path[0].x,e.z-e.path[0].z)<.7)e.path.shift();
    if(e.path.length){tx=e.path[0].x;tz=e.path[0].z;}
   }
  }else if(blocked(e.x,e.z,tx,tz,.85,this.objects)){
   if(e.repath<=0){e.path=this.route(e,p);e.repath=1.6+this.random()*.5;}
   while(e.path.length&&Math.hypot(e.x-e.path[0].x,e.z-e.path[0].z)<.7)e.path.shift();
   if(e.path.length){tx=e.path[0].x;tz=e.path[0].z;}
  }
  let mx=tx-e.x,mz=tz-e.z;
  for(const o of this.enemies){if(o===e)continue;const ax=e.x-o.x,az=e.z-o.z,d=Math.hypot(ax,az),r=e.r+o.r+.18;if(d>.025&&d<r){mx=mx*.45+ax/d*(r-d)*2;mz=mz*.45+az/d*(r-d)*2;}}
  const l=Math.hypot(mx,mz);if(l>.05){e.yaw=Math.atan2(mx,mz);slide(e,mx/l*e.speed*dt,mz/l*e.speed*dt,e.r,this.objects);}
 }
 tick(dt,input={}){
  if(this.phase==='dead')return;const p=this.player;this.clock+=dt;
  p.fire=Math.max(0,p.fire-dt);
  if(p.reload){p.reload=Math.max(0,p.reload-dt);if(!p.reload){const a=p.kit[p.gun],fill=Math.min(weapons[p.gun].mag-a.mag,a.stock);a.mag+=fill;a.stock-=fill;this.emit('loaded');}}
  if(input.switch)this.switch(keys[input.switch-1]);
  if(input.reload)this.reload();if(input.use)this.use();
  const f=input.forward||0,s=input.side||0,l=Math.max(1,Math.hypot(f,s));
  p.aiming=Boolean(input.aim);
  const running=input.sprint&&f>0&&p.stamina>5&&!p.aiming, speed=running?7.35:p.aiming?3.12:4.85;
  p.stamina=Math.max(0,Math.min(100,p.stamina+(running?-26:19)*dt));
  const oldX=p.x,oldZ=p.z;
  slide(p,(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*s)*speed/l*dt,(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*s)*speed/l*dt,.38,this.objects);
  p.vx=(p.x-oldX)/dt;p.vz=(p.z-oldZ)/dt;
  if(input.pressed||input.fire&&weapons[p.gun].automatic)this.fire();
  if(this.clock-p.lastHit>8&&p.hp<100)p.hp=Math.min(100,p.hp+6*dt);
  for(const item of this.loot){
   if(item.expiry<=this.clock||Math.hypot(p.x-item.x,p.z-item.z)>1.25)continue;
   if(item.type==='heal'){if(p.hp>=99)continue;p.hp=Math.min(100,p.hp+(item.heavy?45:30));}
   else{const a=p.kit[p.gun], w=weapons[p.gun];if(a.stock>=w.cap)continue;a.stock=Math.min(w.cap,a.stock+(item.heavy?w.mag*2:Math.max(4,Math.ceil(w.mag*.64))));}
   item.expiry=0;this.emit('pickup',{type:item.type});
  }
  this.loot=this.loot.filter(i=>i.expiry>this.clock);
  if(this.phase==='break'){this.wait-=dt;if(this.wait<=0)this.startWave();}
  if(this.phase!=='fight')return;
  if(this.queue.length){this.spawnDelay-=dt;if(this.spawnDelay<=0&&this.enemies.length<12){this.spawn(this.queue.shift());this.spawnDelay=Math.max(.48,1.55-this.wave*.082);}}
  for(const e of this.enemies){this.moveEnemy(e,dt);if(this.phase==='dead')return;}
  this.bolts=this.bolts.filter(b=>{
   const x=b.x+b.vx*dt,z=b.z+b.vz*dt;b.life-=dt;
   if(b.life<=0||blocked(b.x,b.z,x,z,b.y,this.objects)){this.emit('boltImpact',{x,y:b.y,z});return false;}
   b.x=x;b.z=z;if(Math.hypot(p.x-x,p.z-z)<.57){this.damage(16+Math.min(this.wave,16)*.55,b);return false;}return true;
  });
  if(this.phase==='fight'&&!this.queue.length&&!this.enemies.length){this.phase='break';this.wait=9;this.bolts=[];p.hp=Math.min(100,p.hp+15);this.emit('clear',{wave:this.wave});}
 }
}
