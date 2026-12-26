import * as T from 'three'
import {random} from './city.mjs'

export function rainfall(weather,water){
 const geometry=new T.BufferGeometry(),r=random(93,0,0)
 const points=[]
 for(let i=0;i<14500;i++){
  const x=r(),y=r(),z=r()
  points.push(x,y,z,x,y,z)
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const rain=new T.LineSegments(geometry,new T.ShaderMaterial({
  uniforms:{...weather,time:water.time,origin:water.origin},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float time,night;
   uniform vec4 zone;
   uniform vec2 origin;
   varying float opacity;
   void main(){
    float top=float(gl_VertexID%2);
    vec3 size=vec3(64.,34.,64.);
    vec3 travel=vec3(-2.36,-17.-position.x*6.,.78);
    vec3 v=position*size+time*travel;
    v.xz=mod(v.xz-origin-cameraPosition.xz+32.,64.)-32.;
    v.y=mod(v.y,34.);
    vec3 p=v+vec3(cameraPosition.x,0.,cameraPosition.z)-travel*top*.019;
    float dist=length(p-cameraPosition);
    opacity=(.018+.036*position.y+.014*night)*(.35+top*.65)
       *smoothstep(1.5,6.,dist)*(1.-smoothstep(19.,32.,dist));
    opacity*=1.+zone.x*.31-zone.y*.78-zone.z*.56+zone.w*.19;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){gl_FragColor=vec4(.62,.72,.82,opacity);}
  `
 }))
 rain.frustumCulled=false
 rain.layers.set(1)
 return rain
}
