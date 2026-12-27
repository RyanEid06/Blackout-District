import {weakSpots} from './surge.js';
import * as T from 'three';
export function bossStrip(parent){
 const canvas=document.createElement('canvas');canvas.width=224;canvas.height=64;const c=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const m=new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
 const sprite=new T.Sprite(m);sprite.position.y=3.12;sprite.scale.set(2.25,.64,1);parent.add(sprite);
 let old='';
 return {sprite,update(e,visible){
  sprite.visible=visible;
  const percent=Math.max(0,Math.ceil(e.hp/e.max*100));
  const key=percent+':'+e.bossPhase+':'+e.weakSpot;if(key===old)return;old=key;
  c.clearRect(0,0,224,64);c.fillStyle='#080d19dd';c.fillRect(3,5,218,51);c.fillStyle='#ff9979';c.font='bold 18px monospace';c.textAlign='left';c.fillText(e.bossPhase===2?'COLOSSUS II':'COLOSSUS',11,23);
  if(e.weakSpot){c.fillStyle='#ffd37d';c.font='bold 11px monospace';c.fillText('WEAK: '+weakSpots[e.weakSpot].label,11,56);}
  c.fillStyle='#f2eee7';c.textAlign='right';c.font='bold 15px monospace';c.fillText(percent+'%',213,26);
  c.fillStyle='#553f4c';c.fillRect(11,35,202,10);c.fillStyle=percent<28?'#ff654e':'#e9aa74';c.fillRect(11,35,202*percent/100,10);
  for(let x=51;x<210;x+=40){c.fillStyle='#13202f99';c.fillRect(x,35,1,10);}
  texture.needsUpdate=true;
 },dispose(){texture.dispose();m.dispose();}};
}
const markerGeom=new T.RingGeometry(.89,1,42);
const columnGeom=new T.CylinderGeometry(.019,.15,2.3,6,1,true);
const crystalGeom=new T.OctahedronGeometry(.22);
export function contractMarks(scene){
 const markers=new Map(),baseColor=0xf3df71;
 const ringMat=new T.MeshBasicMaterial({color:baseColor,transparent:true,opacity:.91,depthWrite:false,side:T.DoubleSide});
 const lightMat=new T.MeshBasicMaterial({color:baseColor,transparent:true,opacity:.43,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
 const crystalMat=new T.MeshBasicMaterial({color:baseColor,toneMapped:false});
 function clear(){for(const obj of markers.values())scene.remove(obj.g);markers.clear();}
 function sync(game,reduced){
  const markersNow=game.contract?.phase==='active'?game.contract.targets.filter(t=>!t.collected&&game.contract.kind!=='storm'):[];
  for(const [id,o] of markers)if(!markersNow.some(t=>t.id===id)){scene.remove(o.g);markers.delete(id);}
  for(const t of markersNow){
   let o=markers.get(t.id);
   if(!o){
    const g=new T.Group(),r=new T.Mesh(markerGeom,ringMat),col=new T.Mesh(columnGeom,lightMat),crystal=new T.Mesh(crystalGeom,crystalMat);
    r.rotation.x=-Math.PI/2;r.position.y=.028;r.scale.setScalar(game.contract.kind==='hold'?2.15:.85);
    col.position.y=1.2;crystal.position.y=1.08;g.position.set(t.x,t.y,t.z);g.add(r,col,crystal);scene.add(g);o={g,r,col,crystal};markers.set(t.id,o);
   }
   o.crystal.rotation.y=reduced?0:game.clock*1.8;o.crystal.position.y=1.08+(reduced?0:Math.sin(game.clock*3)*.16);
  }
  lightMat.opacity=reduced?.35:.35+Math.sin(game.clock*4)*.11;
 }
 return {sync,clear};
}

export function damageReadouts(scene){
 const live=new Map(),ndc=new T.Vector3(),cameraPoint=new T.Vector3();
 function discard(id){const n=live.get(id);if(!n)return;scene.remove(n.s);n.map.dispose();n.s.material.dispose();live.delete(id);}
 function push(hit,clock){
  let n=live.get(hit.id);
  if(!n){
   const canvas=document.createElement('canvas');canvas.width=160;canvas.height=86;
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
   s.scale.set(1.00,.54,1);scene.add(s);n={s,map,c:canvas.getContext('2d')};live.set(hit.id,n);
  }
  n.hit=hit;n.start=clock;const {c}=n;c.clearRect(0,0,160,86);c.font='900 57px Arial';c.textAlign='center';c.lineJoin='round';
  c.strokeStyle='#07111e';c.lineWidth=9;c.strokeText(String(hit.total),80,63);
  c.fillStyle=hit.combo?'#ffdb68':'#83d8ff';c.fillText(String(hit.total),80,63);n.map.needsUpdate=true;n.s.material.opacity=1;
 }
 function sync(game,reduced,camera){
  camera.updateMatrixWorld();
  for(const [id,n] of live){
   const age=game.clock-n.start;if(age>1.05){discard(id);continue;}
   const e=game.enemies.find(x=>x.id===id),v=e??n.hit;
   n.s.position.set(v.x,(e?e.y+e.h+(e.kind==='heavy'?.98:.40):v.y)+(reduced?0:age*.34),v.z);
   const depth=-cameraPoint.copy(n.s.position).applyMatrix4(camera.matrixWorldInverse).z;
   n.s.visible=depth>.25;
   if(n.s.visible){
    const scale=Math.min(1,depth*.225*Math.tan(camera.fov*Math.PI/360)/Math.tan(35*Math.PI/180));
    n.s.scale.set(1.00*scale,.54*scale,1);
    ndc.copy(n.s.position).project(camera);
    // At close range, the boss's world-space label can rise beyond the top of the HUD.
    // Keep it on screen only when the target is still close to the viewing cone.
    if(ndc.y>.79&&ndc.y<1.7&&Math.abs(ndc.x)<.84&&ndc.z<1){
     ndc.y=.78;
     if(e?.kind==='heavy'&&Math.abs(ndc.x)<.38)ndc.x+=ndc.x>0?.32:-.32;
     n.s.position.copy(ndc.unproject(camera));
    }
   }
   n.s.material.opacity=Math.min(1,(1.05-age)*3.8);
  }
 }
 return {push,sync,clear:()=>{for(const id of live.keys())discard(id);}};
}

export function stormVisual(scene){
 const g=new T.Group(),floor=new T.Mesh(new T.RingGeometry(.985,1,96),new T.MeshBasicMaterial({color:0xc784ff,transparent:true,opacity:.83,depthWrite:false,side:T.DoubleSide}));
 floor.rotation.x=-Math.PI/2;floor.position.y=.07;g.add(floor);
 const veil=new T.Mesh(new T.CylinderGeometry(1,1,11,96,1,true),new T.MeshBasicMaterial({color:0x994fea,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide}));
 veil.position.y=5.49;g.add(veil);scene.add(g);
 return c=>{g.visible=c?.kind==='storm'&&c.phase==='active';if(!g.visible)return;g.position.set(c.targets[0].x,0,c.targets[0].z);g.scale.set(c.radius,1,c.radius);};
}
