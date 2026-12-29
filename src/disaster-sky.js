import * as T from 'three';

// A static ceiling of soot above the city. No post-processing or image downloads.
export function disasterSky(scene){
 const dome=new T.Mesh(new T.SphereGeometry(123,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,toneMapped:false,
  vertexShader:/* glsl */`
   varying vec3 direction;
   void main(){
    direction=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:/* glsl */`
   varying vec3 direction;
   float hash(vec2 q){
    return fract(fract(dot(q,vec2(.3183099,.3678794)))*437.19);
   }
   float fogbank(vec2 q){
    vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
   }
   void main(){
    vec3 d=normalize(direction);
    float up=max(0.,d.y);
    float horizon=exp(-up*5.);
    vec2 q=d.xz*vec2(5.,9.)+d.y*vec2(1.,15.);
    float density=fogbank(q)*.71+fogbank(q*2.5)*.29;
    float plume=pow(max(0.,dot(d,normalize(vec3(.85,.18,-.44)))),4.);
    vec3 color=mix(vec3(.007,.012,.020),vec3(.036,.037,.049),horizon);
    color+=vec3(.073,.023,.009)*plume*horizon*(.39+1.18*density);
    color+=vec3(.020,.018,.020)*smoothstep(.30,.79,density)*(.5+horizon*.38);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }
  `
 }));
 dome.name='Disaster sky / soot front';dome.renderOrder=-10;dome.frustumCulled=false;scene.add(dome);
 // Keep the entire sphere inside the camera far plane everywhere in the district.
 dome.onBeforeRender=(_renderer,_scene,camera)=>{camera.getWorldPosition(dome.position);dome.updateMatrixWorld(true);};
 return dome;
}

