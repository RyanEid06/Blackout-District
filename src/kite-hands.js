import * as T from 'three';

// Lightweight articulated glove silhouettes around the original Blender Kite.
// Shared primitive geometry/materials; no textures, skinning, or extra lights.
export function kiteHands(parent){
 const rounded=new T.SphereGeometry(1,10,7), box=new T.BoxGeometry(1,1,1);
 const cloth=new T.MeshStandardMaterial({color:0x454d60,roughness:.9});
 const glove=new T.MeshStandardMaterial({color:0x202733,roughness:.86});
 const pads=new T.MeshStandardMaterial({color:0x394455,roughness:.72});
 const stripe=new T.MeshStandardMaterial({color:0x528273,roughness:.55});
 const mesh=(group,geometry,material,x,y,z,sx,sy,sz)=>{
  const part=new T.Mesh(geometry,material);part.position.set(x,y,z);part.scale.set(sx,sy,sz);group.add(part);return part;
 };
 const ell=(g,m,...a)=>mesh(g,rounded,m,...a);
 const block=(g,m,...a)=>mesh(g,box,m,...a);
 const root=new T.Group();root.name='KiteHands';parent.add(root);
 const main=new T.Group(), support=new T.Group();support.name='KiteSupport';root.add(main,support);
 ell(main,cloth,.12,-.30,.22,.085,.092,.235).rotation.x=-.42;
 ell(main,pads,.094,-.223,.105,.084,.078,.095).rotation.x=-.35;
 ell(main,glove,.06,-.125,.100,.075,.105,.091).rotation.x=-.28;
 for(let i=0;i<3;i++)ell(main,pads,.029,-.102-i*.034,-.029+i*.014,.071,.019,.039).rotation.z=.09;
 ell(main,glove,.064,-.058,-.009,.025,.027,.076).rotation.x=-.22;
 ell(support,cloth,-.16,-.29,.24,.097,.085,.225).rotation.x=-.48;
 ell(support,pads,-.119,-.207,.09,.072,.073,.096).rotation.x=-.32;
 ell(support,glove,-.084,-.147,.019,.066,.084,.09).rotation.z=-.29;
 ell(support,pads,-.094,-.069,-.048,.034,.036,.093).rotation.y=-.19;
 const insert=new T.Group();insert.name='KiteInsert';root.add(insert);
 block(insert,pads,0,-.255,.068,.092,.064,.083);
 block(insert,stripe,0,-.283,.068,.098,.020,.088);
 return {root,apply(pose){
  support.position.set(-.065*pose.hand,-.22*pose.hand,.064*pose.hand);
  support.rotation.set(-.18*pose.hand,0,.32*pose.hand);
  insert.position.set(-.045*pose.hand,-pose.insert,.025*pose.hand);
 }};
}
