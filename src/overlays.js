import * as T from 'three';
export function bossStrip(parent){
 const canvas=document.createElement('canvas');canvas.width=224;canvas.height=64;const c=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const m=new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
 const sprite=new T.Sprite(m);sprite.position.y=3.12;sprite.scale.set(2.25,.64,1);parent.add(sprite);
 let old=-1;
 return {sprite,update(e,visible){
  sprite.visible=visible;
  const percent=Math.max(0,Math.ceil(e.hp/e.max*100));
  if(percent===old)return;old=percent;
  c.clearRect(0,0,224,64);c.fillStyle='#080d19dd';c.fillRect(3,5,218,51);c.fillStyle='#ff9979';c.font='bold 18px monospace';c.textAlign='left';c.fillText('COLOSSUS',11,26);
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
  const markersNow=game.contract?.phase==='active'?game.contract.targets.filter(t=>!t.collected):[];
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
