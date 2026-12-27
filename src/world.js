export const bounds=43;
const buildings=[
 [-22,-23,18,16,17,'MUNICIPAL'],[21,-23,18,16,22,'KILN SYSTEMS'],
 [-23,22,19,17,13,'METRO / 07'],[22,23,18,17,18,'NO VACANCY'],
 [-33,-3,11,14,12,'WAREHOUSE'],[34,4,11,14,15,'SIGNAL LAB'],
 [-4,-38,15,6,9,'NORTH GATE'],[6,38,13,6,10,'SOUTH GATE']
];
const cars=[[-8,-14,2.2,4.8,.95,'#512536'],[7,12,2.2,4.7,.95,'#244e62'],[-14,6,4.7,2.25,1,'#89563a'],[17,-4,5.2,2.3,1.15,'#31474d'],[1,-25,2.1,4.6,.95,'#453365'],[-3,25,2.2,5.1,1.05,'#244958'],[24,9,5.1,2.25,1,'#753e3f']];
const barriers=[[-11,-2,2.4,.85,.84],[-9,-2,1.45,.85,.84],[11,3,2.6,.9,.82],[9,3,1,.9,.82],[-4,-9,1.3,1.3,1.35],[3,8,1.6,1.15,1.15],[9,-32,3.2,1.05,1],[-8,32,3.2,1.05,1],[-21,-7,3.5,1.7,1.6],[23,16,2.1,1.6,1.2],[-3,1,1.1,1.1,1.08]];
export const world=[
 ...buildings.map(([x,z,w,d,h,label])=>({x,z,w,d,h,label,kind:'building'})),
 ...cars.map(([x,z,w,d,h,color])=>({x,z,w,d,h:Math.max(h,1.29),color,kind:'car'})),
 ...barriers.map(([x,z,w,d,h])=>({x,z,w,d,h,kind:'cover'})),
 ...[[-44,0,2,90],[44,0,2,90],[0,-44,90,2],[0,44,90,2]].map(([x,z,w,d])=>({x,z,w,d,h:4,kind:'wall'}))
];
export const stations=[
 {x:-17,z:0,weapon:'smg'},
 {x:7,z:-20,weapon:'scatter'},
 {x:0,z:20,weapon:'rail'}
];
export const spawnGates=[[-1,-34],[10,-13],[-11,-11],[-27,1],[26,0],[10,31],[-12,31],[0,33]];
export const position={x:0,z:6,yaw:0};
export function clearAt(x,z,r=.38,objects=world){
 return Math.abs(x)<bounds-r&&Math.abs(z)<bounds-r&&!objects.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
}
export function slide(body,dx,dz,r=.38,objects=world){
 if(clearAt(body.x+dx,body.z,r,objects))body.x+=dx;
 if(clearAt(body.x,body.z+dz,r,objects))body.z+=dz;
}
export function rayBox(origin,dir,b,max){
 let lo=0,hi=max;
 for(const [axis,a,z] of [['x',b.x-b.w/2,b.x+b.w/2],['y',b.low??0,b.h],['z',b.z-b.d/2,b.z+b.d/2]]){
  const v=dir[axis],o=origin[axis];
  if(Math.abs(v)<1e-8){if(o<a||o>z)return Infinity;continue;}
  const p=(a-o)/v,q=(z-o)/v;
  lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
  if(lo>hi)return Infinity;
 }
 return lo;
}
export function blocked(x,z,tx,tz,y=1.1,objects=world){
 const dx=tx-x,dz=tz-z,l=Math.hypot(dx,dz);
 if(l<.01)return false;
 return objects.some(o=>rayBox({x,y,z},{x:dx/l,y:0,z:dz/l},o,l)!==Infinity);
}
export function navigation(objects=world){
 const cell=2,n=42,min=-42, nodes=new Uint8Array(n*n);
 const ix=v=>Math.max(0,Math.min(n-1,Math.floor((v-min)/cell)));
 const ident=(x,z)=>ix(z)*n+ix(x);
 const coord=i=>({x:min+(i%n+.5)*cell,z:min+(Math.floor(i/n)+.5)*cell});
 for(let i=0;i<nodes.length;i++){const p=coord(i);nodes[i]=clearAt(p.x,p.z,.68,objects)?1:0;}
 return (p,q)=>{
  let a=ident(p.x,p.z), b=ident(q.x,q.z);
  const near=i=>{
   if(nodes[i])return i;const o=coord(i);
   let best=-1,d=Infinity;
   for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){const k=ident(o.x+x*cell,o.z+z*cell),m=x*x+z*z;if(nodes[k]&&m<d){best=k;d=m;}}
   return best;
  };
  a=near(a);b=near(b);if(a<0||b<0||a===b)return [];
  const open=[a],prev=new Int32Array(nodes.length).fill(-1),g=new Float32Array(nodes.length).fill(Infinity),closed=new Uint8Array(nodes.length);
  const h=i=>Math.abs(i%n-b%n)+Math.abs(Math.floor(i/n)-Math.floor(b/n));g[a]=0;
  for(let i=0;open.length&&i<nodes.length;i++){
   let k=0;for(let j=1;j<open.length;j++)if(g[open[j]]+h(open[j])<g[open[k]]+h(open[k]))k=j;
   const v=open.splice(k,1)[0];if(closed[v])continue;
   if(v===b){const route=[];for(let j=v;j!==a&&j>=0;j=prev[j])route.push(coord(j));return route.reverse();}
   closed[v]=1;
   for(const d of [v%n>0?-1:0,v%n<n-1?1:0,-n,n]){const u=v+d;if(d&&nodes[u]&&!closed[u]&&g[v]+1<g[u]){prev[u]=v;g[u]=g[v]+1;open.push(u);}}
  }
  return [];
 };
}
