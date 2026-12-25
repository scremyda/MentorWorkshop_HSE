import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
export function sea(){
 const water=new Reflector(new T.PlaneGeometry(320,320),{textureWidth:960,textureHeight:540,multisample:0,clipBias:.0001})
 water.rotation.x=-Math.PI/2;water.position.y=-.34
 water.camera.layers.enable(1)
 const mat=water.material
 mat.uniforms.time={value:0};mat.uniforms.pulse={value:-50}
 mat.vertexShader='varying vec3 worldPos;\n'+mat.vertexShader.replace('vUv =','worldPos=(modelMatrix*vec4(position,1.)).xyz; vUv =')
 mat.fragmentShader=`
 varying vec3 worldPos;
 varying vec4 vUv;
 uniform sampler2D tDiffuse;
 uniform float time,pulse;
 float hash(vec2 a){vec3 p=fract(a.xyx*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float n(vec2 a){vec2 i=floor(a);vec2 f=fract(a);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 p=worldPos.xz;
 float d=length(worldPos-cameraPosition);
 float v=n(p*vec2(1.8,11.)+vec2(time*.7,-time))-.5;
 float w=n(p*vec2(4.,22.)+time*1.45)-.5;
 float f=n(p*vec2(1.,4.)+vec2(-time*.4,time*.65))-.5;
 float h=(v+w*.37+f*.55)*min(1.,13./d);
 float wave=abs(length(p-vec2(0.,-3.))-pulse*6.);
 float rim=exp(-wave*3.);
 vec2 uv=vUv.xy/vUv.w+vec2(h*.011,h*.049+rim*.015);
 vec3 col=texture2D(tDiffuse,uv).rgb*.68;
 col+=texture2D(tDiffuse,uv+vec2(0.,w*.05)).rgb*.1;
 col+=vec3(.002,.014,.027)*(.8+v)+vec3(.02,.45,.65)*rim+pow(max(h,0.),6.)*vec3(.16,.33,.38);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
 return water
}
