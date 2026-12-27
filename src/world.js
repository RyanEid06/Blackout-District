export const bounds=43;
const buildings=[
 [-22,-23,18,16,17,'MUNICIPAL'],[21,-23,18,16,22,'KILN SYSTEMS'],
 [-23,22,19,17,13,'METRO / 07'],[22,23,18,17,18,'NO VACANCY'],
 [-33,-3,11,14,12,'WAREHOUSE'],[37,21,7,11,16,'SIGNAL LAB'],
 [-4,-38,15,6,9,'NORTH GATE'],[6,38,13,6,10,'SOUTH GATE']
];
const cars=[[-8,-22,2.2,4.8,.95,'#512536'],[7,12,2.2,4.7,.95,'#244e62'],[-14,6,4.7,2.25,1,'#89563a'],[18,-5,5.2,2.3,1.15,'#31474d'],[1,-25,2.1,4.6,.95,'#453365'],[-3,25,2.2,5.1,1.05,'#244958'],[24,9,5.1,2.25,1,'#753e3f']];
const barriers=[[-11,-2,2.4,.85,.84],[-9,-2,1.45,.85,.84],[11,3,2.6,.9,.82],[9,3,1,.9,.82],[-4,-9,1.3,1.3,1.35],[3,8,1.6,1.15,1.15],[9,-32,3.2,1.05,1],[-8,32,3.2,1.05,1],[-21,-7,3.5,1.7,1.6],[23,16,2.1,1.6,1.2],[-3,1,1.1,1.1,1.08],[15,7,2.7,.65,1.34],[18.2,7,2.2,.65,.82],[-15,-5,3.1,.57,1.17],[-18,-5,2.1,.57,.75],[6,-4,1.9,.62,1.22],[-6,-5,.6,2.2,1.32],[10,18,4,.62,1.2],[-12,15,.6,3,1.35],[21,3,2.1,.9,.89]];
export const terminal={x:34,z:4};
export const interiors=[
 {x:34,z:4,w:13,d:13,h:4.3,label:'GRIDWORKS',sub:'LIVE UPGRADE STATION'},
 {x:-19,z:11,w:10,d:5.7,h:3.1,label:'09 / TRANSIT',sub:'EVACUATION SHELTER'}
];
export const catwalk={x0:-10,x1:-3,x2:5,x3:12,z:-14,d:4.6,h:2.4};
const shell=[
 [27.5,-.65,.4,3.6],[27.5,8.65,.4,3.6], // west opens onto the street
 [40.5,4,.4,13],
 [30.2,-2.5,5.4,.44],[38.2,-2.5,4.6,.44], // north service door
 [30.2,10.5,5.4,.44],[38.2,10.5,4.6,.44], // south door
 [-19,13.85,10,.35],[-24,11.9,.35,3.9],[-14,11.9,.35,3.9]
];
export const world=[
 ...buildings.map(([x,z,w,d,h,label])=>({x,z,w,d,h,label,kind:'building'})),
 ...cars.map(([x,z,w,d,h,color])=>({x,z,w,d,h:Math.max(h,1.29),color,kind:'car'})),
 ...shell.map(([x,z,w,d],i)=>({x,z,w,d,h:i<7?4.25:2.95,kind:'shell'})),
 {x:34,z:4,w:1.8,d:1.3,h:1.56,kind:'terminal'},
 ...[[31,.4],[31,7.7],[38,7.4],[38,.6]].map(([x,z])=>({x,z,w:1.96,d:1.03,h:1.30,kind:'cover'})),
 {x:-19,z:12.53,w:6,d:.38,h:.58,kind:'cover'},
 ...interiors.map(o=>({x:o.x,z:o.z,w:o.w+.62,d:o.d+.62,h:o.h+.30,low:o.h-.07,kind:'ceiling'})),
 ...barriers.map(([x,z,w,d,h])=>({x,z,w,d,h,kind:'cover'})),
 ...[[-44,0,2,90],[44,0,2,90],[0,-44,90,2],[0,44,90,2]].map(([x,z,w,d])=>({x,z,w,d,h:4,kind:'wall'}))
];
export const stations=[
 {x:-17,z:0,weapon:'smg'},
 {x:18,z:2,weapon:'ar'},
 {x:7,z:-20,weapon:'scatter'},
 {x:0,z:20,weapon:'rail'},
 {x:-24,z:2.8,weapon:'laser'}
];
export const spawnGates=[[-1,-34],[10,-13],[-11,-11],[-27,1],[26,0],[10,31],[-12,31],[0,33]];
export const position={x:0,z:6,yaw:0};
export function groundAt(x,z){
 const a=catwalk;if(Math.abs(z-a.z)>a.d/2||x<a.x0||x>a.x3)return 0;
 if(x<a.x1)return a.h*(x-a.x0)/(a.x1-a.x0);
 if(x>a.x2)return a.h*(a.x3-x)/(a.x3-a.x2);
 return a.h;
}
export function upgradeNear(x,z){return Math.hypot(terminal.x-x,terminal.z-z)<2.7;}

export function clearAt(x,z,r=.38,objects=world){
 return Math.abs(x)<bounds-r&&Math.abs(z)<bounds-r&&!objects.some(o=>o.kind!=='ceiling'&&Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
}
export function slide(body,dx,dz,r=.38,objects=world,air=false){
 const playerY=body.y??groundAt(body.x,body.z);
 const can=(x,z)=>Math.abs(x)<bounds-r&&Math.abs(z)<bounds-r&&groundAt(x,z)<=playerY+(air?.1:.46)&&!objects.some(o=>o.kind!=='ceiling'&&Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r&&(!air||playerY<o.h-.05));
 if(can(body.x+dx,body.z))body.x+=dx;
 if(can(body.x,body.z+dz))body.z+=dz;
}
export function groundUnder(x,z,feet,objects=world){
 let y=groundAt(x,z);
 for(const o of objects)if(o.kind!=='ceiling'&&o.kind!=='shell'&&o.kind!=='building'&&o.kind!=='wall'&&Math.abs(x-o.x)<o.w/2+.19&&Math.abs(z-o.z)<o.d/2+.19&&o.h<=feet+.12)y=Math.max(y,o.h);
 return y;
}
export function floorLine(x,z,tx,tz){
 const d=Math.hypot(tx-x,tz-z),n=Math.ceil(d/.4);let last=groundAt(x,z);
 for(let i=1;i<=n;i++){const h=groundAt(x+(tx-x)*i/n,z+(tz-z)*i/n);if(Math.abs(h-last)>.55)return false;last=h;}
 return true;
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
export function solidRay(origin,dir,max,objects=world){
 let dst=max;
 for(const o of objects)dst=Math.min(dst,rayBox(origin,dir,o,dst));
 if(dir.y<-.001)dst=Math.min(dst,-origin.y/dir.y);
 for(let t=.24;t<dst;t+=.25){
  const y=origin.y+t*dir.y,x=origin.x+t*dir.x,z=origin.z+t*dir.z;
  if(y<groundAt(x,z)-.02){dst=t;break;}
 }
 return dst;
}
export function sight(x,y,z,tx,ty,tz,objects=world){
 const dx=tx-x,dy=ty-y,dz=tz-z,l=Math.hypot(dx,dy,dz);
 if(l<.01)return true;
 return solidRay({x,y,z},{x:dx/l,y:dy/l,z:dz/l},l,objects)>=l-.045;
}
export function blocked(x,z,tx,tz,y=1.1,objects=world){return !sight(x,y,z,tx,y,tz,objects);}
export function navigation(objects=world){
 const cell=2,n=42,min=-42, nodes=new Uint8Array(n*n);
 const ix=v=>Math.max(0,Math.min(n-1,Math.floor((v-min)/cell)));
 const ident=(x,z)=>ix(z)*n+ix(x);
 const coord=i=>({x:min+(i%n+.5)*cell,z:min+(Math.floor(i/n)+.5)*cell});
 for(let i=0;i<nodes.length;i++){const p=coord(i);nodes[i]=clearAt(p.x,p.z,.68,objects)?1:0;}
 return (p,q)=>{
  let a=ident(p.x,p.z), b=ident(q.x,q.z);
  const near=(i,target)=>{
   const o=coord(i);let best=-1,d=Infinity,backup=-1,bd=Infinity;
   for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){
    const k=ident(o.x+x*cell,o.z+z*cell),c=coord(k),m=Math.hypot(c.x-target.x,c.z-target.z);
    if(!nodes[k])continue;
    if(m<bd){backup=k;bd=m;}
    if(m>=d||!floorLine(c.x,c.z,target.x,target.z))continue;
    if([.25,.50,.75].every(t=>clearAt(c.x+(target.x-c.x)*t,c.z+(target.z-c.z)*t,.53,objects))){d=m;best=k;}
   }
   return best<0?backup:best;
  };
  a=near(a,p);b=near(b,q);if(a<0||b<0||a===b)return [];
  const open=[a],prev=new Int32Array(nodes.length).fill(-1),g=new Float32Array(nodes.length).fill(Infinity),closed=new Uint8Array(nodes.length);
  const h=i=>Math.abs(i%n-b%n)+Math.abs(Math.floor(i/n)-Math.floor(b/n));g[a]=0;
  for(let i=0;open.length&&i<nodes.length;i++){
   let k=0;for(let j=1;j<open.length;j++)if(g[open[j]]+h(open[j])<g[open[k]]+h(open[k]))k=j;
   const v=open.splice(k,1)[0];if(closed[v])continue;
   if(v===b){const route=[];for(let j=v;j!==a&&j>=0;j=prev[j])route.push(coord(j));return route.reverse();}
   closed[v]=1;
   for(const d of [v%n>0?-1:0,v%n<n-1?1:0,-n,n]){
    const u=v+d;if(!d||!nodes[u]||closed[u]||g[v]+1>=g[u])continue;
    const s=coord(v),t=coord(u);
    if(!clearAt((s.x+t.x)*.5,(s.z+t.z)*.5,.52,objects)||!floorLine(s.x,s.z,t.x,t.z))continue;
    prev[u]=v;g[u]=g[v]+1;open.push(u);
   }
  }
  return [];
 };
}
