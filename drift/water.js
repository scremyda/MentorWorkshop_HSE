import * as T from 'three'
import {airTint} from './materials.js'
import {Reflector} from 'three/addons/objects/Reflector.js'

export function harbour(samples,weather,hdr){
 const surface=new Reflector(new T.PlaneGeometry(1160,1160),{
  textureWidth:1,textureHeight:1,multisample:samples,clipBias:.0001
 })
 surface.rotation.x=-Math.PI/2
 const target=surface.getRenderTarget()
 if(!hdr)target.texture.type=T.UnsignedByteType
 target.texture.generateMipmaps=true
 target.texture.minFilter=T.LinearMipmapLinearFilter
 function resize(width,height,quality){
  const scale=Math.min(quality.water,Math.sqrt(2073600/(width*height)))
  target.setSize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)))
 }
 const m=surface.material
 const u=m.uniforms
 u.reach=weather.reach
 u.time=weather.time
 u.night=weather.night
 u.zone=weather.zone
 u.craft={value:new T.Vector2()}
 u.origin={value:new T.Vector2()}
 u.back={value:new T.Vector2()}
 u.speed={value:0}
 u.tint={value:new T.Color()}
 m.vertexShader=`
  uniform mat4 textureMatrix;
  varying vec4 vUv;
  varying vec3 worldPos;
  void main(){
   vec4 p=vec4(position,1.);
   worldPos=(modelMatrix*p).xyz;
   vUv=textureMatrix*p;
   gl_Position=projectionMatrix*modelViewMatrix*p;
  }`
 m.fragmentShader=`
  varying vec4 vUv;
  varying vec3 worldPos;
  uniform sampler2D tDiffuse;
  uniform vec2 craft,back,origin;
  uniform float time,speed,night,reach;
  ${airTint}
  uniform vec3 tint;

  float hash(vec2 p){
   vec3 v=fract(p.xyx*.1031);
   v+=dot(v,v.yzx+33.33);
   return fract((v.x+v.y)*v.z);
  }
  float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
              mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y)-.5;
  }
  // Remove ripples smaller than the projected pixel BEFORE displacing reflection UVs.
  float wave(vec2 p){
   vec2 size=fwidth(p);
   float footprint=max(size.x,size.y);
   // The antialiasing filter already zeros subpixel waves. Skip their hashes.
   if(footprint>=1.4)return 0.;
   return noise(p)*(1.-smoothstep(.28,1.4,footprint));
  }
  float drops(vec2 p){
   vec2 cell=floor(p);
   float rnd=hash(cell);
   float age=fract(1.31*time+9.31*rnd);
   vec2 center=.25*vec2(sin(rnd*42.),cos(rnd*63.));
   float r=length(fract(p)-.5-center);
   return (1.-smoothstep(0.,.009+.42*fwidth(r),abs(r-age*.2)))*(1.-age)*step(.63,rnd);
  }
  void main(){
   vec2 p=worldPos.xz+origin;
   float d=distance(worldPos,cameraPosition);
   vec2 rel=worldPos.xz-craft;
   float aft=dot(rel,back),side=abs(dot(rel,vec2(back.y,-back.x)));
   float wash=speed*smoothstep(.55,2.65,aft)*(1.-smoothstep(4.,16.,aft));
   float width=.18+max(0.,aft)*.052;
   float drift=(side-1.13-.255*aft)/width;
   float wake=wash*exp(-drift*drift);
   float crest=wash*exp(-abs(drift-1.4)*3.);
   float t=time;
   float roll=wave(p*vec2(.165,.41)+vec2(.011,-.24)*t);
   float swell=wave(p*vec2(.46,1.32)+vec2(-.21,.34)*t);
   vec2 wind=vec2(p.x+.24*p.y,p.y-.14*p.x);
   float a=wave(wind*vec2(1.34,4.6)+vec2(.31,-.73)*t+swell*.78);
   float b=wave(p*vec2(3.5,10.)+vec2(-.51,-1.)*t+a*.69);
   float c=wave(wind*vec2(8.,24.)+vec2(.48,-1.31)*t+b*.65);
   float grain=wave(p*vec2(27.,56.)-t*2.);
   // Blend two fixed wave fields for cross-canals. Neither rotates with the camera.
   float crosswind=smoothstep(.24,.92,abs(worldPos.x-cameraPosition.x)/d);
   swell=mix(swell,wave(p.yx*vec2(.53,1.57)+vec2(.22,-.3)*t),crosswind);
   a=mix(a,wave(p.yx*vec2(1.17,4.9)+vec2(-.26,.66)*t+swell*.79),crosswind);
   b=mix(b,wave(wind.yx*vec2(3.1,9.7)+vec2(.48,-.93)*t+a*.83),crosswind);
   c=mix(c,wave(p.yx*vec2(8.2,24.5)+vec2(.46,1.16)*t+b*.6),crosswind);
   float rain=drops(p*1.42)*(1.-smoothstep(9.,22.,d));
   float rough=roll*.39+swell*.64+a*.72+b*.53+c*.39+grain*.22+rain*.16;
   rough+=wake*(.31+b*.78+c)+crest*.44;
   float farWater=smoothstep(15.,90.,d);
   float strength=mix(1.,.41,farWater)*min(1.,78./d);
   vec2 uv=vUv.xy/vUv.w;
   uv+=vec2(b*.007+a*.006+swell*.004+c*.003,rough*.132)*strength;
   float level=.22+farWater*1.96+min(1.,.34*abs(rough));
   float spread=(.002+.009*abs(rough))*strength;
   vec2 dy=vec2(0.,spread);
   vec3 reflection=textureLod(tDiffuse,uv,level).rgb*.46;
   reflection+=(textureLod(tDiffuse,uv+dy,level+.44).rgb+
                textureLod(tDiffuse,uv-dy,level+.44).rgb)*.19;
   reflection+=(textureLod(tDiffuse,uv+dy*2.5,level+1.).rgb+
                textureLod(tDiffuse,uv-dy*2.5,level+1.).rgb)*.08;

   // Smeared highlights from shallow angles on the moving wave faces.
   vec2 streak=vec2((a+b)*.008,(rough+.13*grain)*.32)*strength;
   vec3 light=textureLod(tDiffuse,vUv.xy/vUv.w+streak,level+1.32).rgb;
   reflection+=max(light-.115,0.)*.47;
   float fresnel=pow(clamp(1.-abs(cameraPosition.y)/d,0.,1.),3.);
   vec3 col=vec3(.006,.012,.019)*(.91+rough*.48);
   col+=reflection*(.29+.46*fresnel)*max(.12,1.+rough*1.22+c*.45);
   col+=vec3(.026,.032,.046)*max(rough+.49*c,0.);
   col+=vec3(.069,.081,.102)*rain;
   vec3 horizon=vec3(.199,.118,.136)+vec3(.18,.032,.016)*pow(max(0.,(cameraPosition.z-worldPos.z)/d),8.);
   horizon*=mix(vec3(1.),vec3(.51,.7,.91),night);
   horizon=tintAir(horizon);
   col=mix(col,horizon,smoothstep(74.,277.,d/reach)*.9);
   col=mix(col,horizon,.55*zone.w*smoothstep(28.,140.,d));
   col*=1.-.64*exp(-side*side*.53-aft*aft*.085);
   float foam=clamp(.56+1.24*b+.9*c+1.7*grain,0.,1.);
   col+=(wake*.57+crest*.44)*foam*mix(vec3(.21,.32,.44),tint,.34);
   float jet=exp(-abs(side-1.35+.24*b)*4.3-abs(aft-3.)*.75);
   col+=jet*tint*.76*(.34+speed)*(.8+rough);
   float taillight=exp(-abs(side+.32*a)*3.3-abs(aft-2.4)*.68);
   col+=taillight*vec3(.75,.012,.01)*max(0.,.72+rough*2.);
   gl_FragColor=vec4(col,1.);
  }`
 return {surface,u,resize}
}
