import * as T from 'three';
import {crackLayout} from './disaster-layout.js';
import {seeded} from './sim.js';

const vertex = /* glsl */ `
varying vec2 field;
#include <fog_pars_vertex>
void main(){
 field=uv;
 vec4 mvPosition=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
const noise = /* glsl */ `
float hash21(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float grain(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
            mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);
}`;
const fireFragment = /* glsl */ `
uniform float clock;
uniform float offset;
varying vec2 field;
#include <fog_pars_fragment>
`+noise+/* glsl */ `
void main(){
 float y=field.y;
 vec2 p=vec2(field.x*4.3+offset,y*3.2-clock*3.2);
 float coarse=grain(p);
 float fine=grain(vec2(p.x*2.7,p.y*2.2-clock*.9));
 float sway=(coarse-.5)*(.25+y*.6)+.15*y;
 float dx=abs((field.x-.5+sway)*2.);
 float body=1.-y*1.13-dx*(.87+y*.85);
 float folds=body+(.53*coarse+.25*fine-.35)*(.55+1.65*y);
 float alpha=smoothstep(-.10,.16,folds)*smoothstep(0.,.078,y)*(1.-smoothstep(.76,1.,y));
 alpha*=smoothstep(0.,.11,field.x)*smoothstep(0.,.11,1.-field.x);
 if(alpha<.016)discard;
 vec3 tint=mix(vec3(.56,.014,.001),vec3(1.,.21,.012),smoothstep(-.08,.30,folds));
 tint=mix(tint,vec3(1.,.80,.31),smoothstep(.16,.63,folds)*(1.-y*.7));
 gl_FragColor=vec4(tint,alpha*.9);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`;
const flamePlane=new T.PlaneGeometry(1,1);
flamePlane.translate(0,.5,0);
export function fireTongue(clock,phase,angle,width,height){
 const m=new T.ShaderMaterial({
  uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{clock,offset:{value:phase}}]),
  vertexShader:vertex,fragmentShader:fireFragment,transparent:true,depthWrite:false,
  side:T.DoubleSide,forceSinglePass:true,fog:true,toneMapped:false
 });
 m.uniforms.clock=clock;
 const o=new T.Mesh(flamePlane,m);o.name='Flame '+phase;
 o.rotation.y=angle;o.scale.set(width,height,1);
 return o;
}

const crackFragment = /* glsl */ `
uniform float clock;
varying vec2 field;
#include <fog_pars_fragment>
`+noise+/* glsl */ `
void main(){
 float t=field.x, d=abs(field.y*2.-1.);
 float strata=grain(vec2(t*6.,d*15.));
 float split=d+(.50-strata)*.135;
 vec3 color=vec3(.009,.007,.007);
 float plates=grain(vec2(t*2.7,d*15.0));
 color=mix(color,vec3(.085,.068,.057)*(.5+.90*plates),smoothstep(.45,.96,split));
 float crust=grain(vec2(t*1.7-clock*.42,field.y*9.+clock*.09));
 float breakup=grain(vec2(t*7.6-clock*.57,field.y*18.-clock*.11));
 float flow=smoothstep(.26,.69,crust*.65+breakup*.35);
 float inner=(1.-smoothstep(.21,.40,split))*smoothstep(.12,.44,flow);
 vec3 lava=mix(vec3(.30,.012,.001),vec3(1.,.32,.012),flow);
 lava=mix(lava,vec3(1.,.71,.12),smoothstep(.69,1.,flow)*.73);
 color=mix(color,lava,inner);
 color+=vec3(.075,.021,.003)*max(0.,1.-split*1.35);
 float edge=smoothstep(0.,.20,1.-d);
 gl_FragColor=vec4(color,edge);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`;
export function thermalFracture(parent){
 const clock={value:0},g=new T.BufferGeometry(),xyz=[],uv=[],indices=[];
 const lateral=[-1,-.80,-.48,-.17,.17,.48,.80,1];
 for(const [pathId,path] of crackLayout().entries()){
  let distance=pathId*23;const base=xyz.length/3;
  path.forEach(([x,z,width],i)=>{
   const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
   if(i)distance+=Math.hypot(x-a[0],z-a[1]);
   const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
   lateral.forEach((s,j)=>{
    xyz.push(x+dz/len*s*width,.025+(j===1||j===6?.044:.005)+(j%2)*.006,z-dx/len*s*width);
    uv.push(distance,(s+1)/2);
    const k=base+i*lateral.length+j;
    if(i&&j)indices.push(k-1-lateral.length,k-lateral.length,k,k-1-lateral.length,k,k-1);
   });
  });
 }
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);
 const material=new T.ShaderMaterial({
  uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{clock}]),
  vertexShader:vertex,fragmentShader:crackFragment,fog:true,toneMapped:false,
  side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false
 });
 material.uniforms.clock=clock;
 const crack=new T.Mesh(g,material);crack.name='Cooling Walk / Thermal Fracture';crack.renderOrder=2;parent.add(crack);
 const debris=[],colors=[],random=seeded(83811);
 const tones=[new T.Color(0x30282d),new T.Color(0x463932),new T.Color(0x211e25),new T.Color(0x5d4d44)];
 for(const path of crackLayout())for(let i=1;i<path.length;i++){
  const [ax,az,aw]=path[i-1],[bx,bz,bw]=path[i],dx=bx-ax,dz=bz-az;
  const length=Math.hypot(dx,dz),nx=dz/length,nz=-dx/length;
  for(const side of [-1,1])for(let j=0;j<6;j++){
   const u=(j+.14+random()*.72)/6,edge=aw+(bw-aw)*u;
   const rim=(edge*(.88+random()*.19)+random()*.14)*side;
   const x=ax+dx*u+nx*rim,z=az+dz*u+nz*rim,r=.047+random()*.122,turn=random()*Math.PI*2;
   const top=.045+random()*.068;
   for(let k=0;k<5;k++){
    const a=turn+k*Math.PI*.4,b=a+Math.PI*.4;
    debris.push(x,.027+top,z,x+Math.cos(a)*r,.027,z+Math.sin(a)*r,x+Math.cos(b)*r,.027,z+Math.sin(b)*r);
    const c=tones[(k+j+i)%tones.length];
    for(let v=0;v<3;v++)colors.push(c.r,c.g,c.b);
   }
  }
 }
 const gRim=new T.BufferGeometry();gRim.setAttribute('position',new T.Float32BufferAttribute(debris,3));
 gRim.setAttribute('color',new T.Float32BufferAttribute(colors,3));gRim.computeVertexNormals();
 const rim=new T.Mesh(gRim,new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide}));
 rim.name='Cooling Walk / fractured asphalt';parent.add(rim);
 return clock;
}

