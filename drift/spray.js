import * as T from 'three'
import {random} from './city.mjs'

// Each sample has a trajectory in engine space. Wide, low-opacity mist is
// interleaved with much smaller droplets that fan out and fall into the wake.
export function spray(craft){
 const count=5400,r=random(30713,2,1)
 const points=new Float32Array(count*4)
 for(let i=0;i<points.length;i++)points[i]=r()
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('seed',new T.BufferAttribute(points,4))
 geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
 const uniforms={time:{value:0},power:{value:0},surge:{value:0},tint:{value:new T.Color()},height:{value:810}}
 const material=new T.ShaderMaterial({
  uniforms,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec4 seed;
   varying vec4 particle;
   uniform float time,power,height,surge;
   uniform vec3 tint;
   void main(){
    float side=seed.x>.5?1.:-1.;
    float a=fract(time*(.97+seed.z*.36)+seed.y);
    float fog=step(.8,seed.w);
    float b=fract(seed.x*2.)*6.283185;
    float size=.06+a*(.32+power*.56);
    float cone=seed.z*size;
    float lengthZ=a*(.63+power*6.5);
    vec3 p=vec3(side*(1.37+.21*lengthZ*a)+cos(b)*cone,
       sin(b)*cone*.69-.24*lengthZ+.021*lengthZ*lengthZ,2.39+lengthZ);
    vec4 view=modelViewMatrix*vec4(p,1.);
    float life=(1.-smoothstep(.07,1.,a))*(.04+.96*power);
    float plume=exp(-a*4.);
    particle.rgb=mix(vec3(.48,.64,.74),tint,clamp(plume+surge*.62,0.,1.));
    particle.a=life*mix(.49,.012,fog)*(1.+surge*.65);
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp((1.16+seed.w*1.36+fog*24.)*height*.013/max(1.,-view.z),1.,64.);
   }`,
  fragmentShader:`
   varying vec4 particle;
   void main(){
    vec2 f=gl_PointCoord*2.-1.;
    gl_FragColor=vec4(particle.rgb,particle.a*pow(max(0.,1.-dot(f,f)),2.));
   }`
 })
 const cloud=new T.Points(geometry,material)
 cloud.frustumCulled=false
 cloud.layers.set(1)
 craft.add(cloud)
 return {...uniforms,setCount:n=>geometry.setDrawRange(0,n)}
}
