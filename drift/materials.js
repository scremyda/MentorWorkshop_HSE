import * as T from 'three'

// Shared between sky, geometry and water so the horizon stays continuous.
export const airTint=`
 uniform vec4 zone;
 vec3 tintAir(vec3 c){
  vec3 port=c*vec3(1.25,.51,.46)+vec3(.04,.002,.003);
  vec3 amber=c*vec3(1.43,1.09,.54)+vec3(.018,.012,0.);
  vec3 lunar=c.bgr*vec3(.44,.46,.96)+vec3(.011,.006,.06);
  vec3 garden=c.gbr*vec3(.51,1.23,.89)+vec3(.002,.032,.035);
  return c*(1.-dot(zone,vec4(1.)))+port*zone.x+amber*zone.y+lunar*zone.z+garden*zone.w;
 }
`

export function evening(skyMap,weather){
 return new T.Mesh(new T.SphereGeometry(560,80,56),new T.ShaderMaterial({
  uniforms:{...weather,skyTex:{value:skyMap}},
  side:T.BackSide,depthWrite:false,
  vertexShader:`
   varying vec3 dir;
   void main(){
    dir=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 dir;
   uniform sampler2D skyTex;
   ${airTint}
   uniform float night;
   float cloudRand(vec2 p){
    vec3 q=fract(p.xyx*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float cloud(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(cloudRand(i),cloudRand(i+vec2(1,0)),f.x),
               mix(cloudRand(i+vec2(0,1)),cloudRand(i+1.),f.x),f.y);
   }
   void main(){
    vec3 p=normalize(dir);
    float u=atan(p.x,-p.z)/6.283185+.5,h=asin(p.y);
    float horizon=exp(-abs(h-.086)*8.);
    float sun=exp(-length(vec2(p.x*.8,h-.088))*7.)*max(0.,-p.z);
    vec3 sky=texture2D(skyTex,vec2(u,clamp(.233+h*1.18,.002,.998))).rgb;
    float lum=dot(sky,vec3(.32,.56,.12));
    vec3 storm=mix(vec3(.025,.023,.043),vec3(.162,.087,.109),horizon);
    sky=mix(sky,vec3(lum)*vec3(1.14,1.,1.13),.31);
    vec2 coord=p.xz/max(.065,p.y)*2.1;
    float organic=0.,weight=.55;
    for(int i=0;i<6;i++){
     organic+=weight*cloud(coord);
     coord=mat2(1.65,1.25,-1.25,1.65)*coord;
     weight*=.52;
    }
    float overcast=smoothstep(.09,.48,h+organic*.14)*smoothstep(.07,.84,organic);
    sky=storm+sky*(.32+horizon*.59+sun*.21);
    sky=mix(sky,vec3(.026,.022,.039),.83*overcast);
    sky+=vec3(.85,.172,.028)*sun*(1.-overcast);
    sky=mix(sky,vec3(.31,.109,.109),1.-smoothstep(-.09,.074,h));
    sky=mix(sky,vec3(.012,.016,.03),smoothstep(.45,.76,h));
    sky=mix(sky,sky*vec3(.43,.61,.85)+vec3(.008,.008,.016),night);
    vec3 lunar=normalize(vec3(.015,.321,-1.));
    float orbit=length(p-lunar);
    vec3 dusk=tintAir(sky);
    dusk+=vec3(.33,.31,.82)*exp(-orbit*8.)*zone.z;
    float disc=1.-smoothstep(.116,.118,orbit);
    float phase=smoothstep(.086,.165,length(p-lunar+vec3(.073,.076,0.)));
    float maria=cloud(p.xy*57.)*.18+cloud(p.xy*18.)*.29;
    vec3 moon=mix(vec3(.17,.148,.32),vec3(1.11,1.16,1.55),phase)*(1.-maria);
    dusk=mix(dusk,moon,disc*zone.z*.91*(1.-overcast*.61));
    gl_FragColor=vec4(dusk,1.);
   }`
 }))
}

const varyings=`
 varying vec3 point,norm,tint,scale;
 // Use a covered sample on MSAA edges of very narrow light cones.
 centroid varying vec2 st;
 flat varying float id;
`
const vertex=varyings+`
 #if defined(FRONT) || defined(PILLAR) || defined(SIGN)
  attribute float variant;
 #endif
 void main(){
  point=(instanceMatrix*vec4(position,1.)).xyz;
  mat3 axes=mat3(instanceMatrix);
  scale=vec3(length(axes[0]),length(axes[1]),length(axes[2]));
  norm=normalize(axes*(normal/(scale*scale)));
  tint=instanceColor;
  st=uv;
  #if defined(FRONT) || defined(PILLAR) || defined(SIGN)
   id=variant;
  #else
   id=0.;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`

const fragment=varyings+airTint+`
 uniform sampler2D facade,posters;
 uniform float reach;
 uniform float time;
 uniform float night;
 float hash(vec2 p){
  vec3 v=fract(p.xyx*.1031);
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
 }
 float turbulence(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float panel(vec2 p,float width){
  vec2 d=abs(fract(p+.5)-.5);
  vec2 aa=max(fwidth(p),vec2(.001));
  vec2 line=(1.-smoothstep(vec2(width),width+aa,d))*(1.-smoothstep(.05,.45,aa));
  return max(line.x,line.y);
 }
 void main(){
  vec3 ray=point-cameraPosition,N=normalize(norm);
  float distanceToEye=max(.001,length(ray));
  vec3 eye=-ray/distanceToEye;
  float dist=distanceToEye/reach;
  float low=exp(-abs(point.y)*.097);
  float light=pow(max(0.,eye.z),8.);
  float haze=1.-exp(-pow(max(0.,dist-16.)*.00485,2.));
  float fog=1.-(1.-haze)*(1.-low*smoothstep(42.,208.,dist)*.87);
  vec3 air=mix(vec3(.075,.063,.091),vec3(.199,.118,.136),low);
  air+=vec3(.18,.032,.016)*light*(.17+low*.83);
  air*=mix(vec3(1.),vec3(.51,.7,.91),night);
  air=tintAir(air);
  fog=1.-(1.-fog)*(1.-.55*zone.w*smoothstep(28.,140.,dist));
  vec3 col=vec3(0.);
  vec3 sun=normalize(vec3(-.27,.31,-1.));
  float rim=pow(1.-clamp(dot(eye,N),0.,1.),3.);
  float warm=clamp(dot(sun,N),0.,1.);
  float up=max(N.y,0.);
  vec2 face=abs(N.z)>.5 ? scale.xy : scale.zy;
  if(abs(N.y)>.5)face=scale.xz;
  vec2 m=st*face;
  #if defined(FRONT) || defined(PILLAR)
   #ifdef PILLAR
    m=st*vec2(scale.x*3.14159,scale.y);
   #endif
   vec2 uv=m/32.+vec2(id,id*.27);
   vec3 tex=texture2D(facade,uv).rgb;
   float value=dot(tex,vec3(.31,.5,.19));
   vec2 grid=uv*vec2(17.,12.5);
   float room=hash(floor(grid)+floor(id*100.));
   float occupied=smoothstep(.52,.67,room);
   vec3 bulb=mix(vec3(.4,.65,.91),vec3(1.,.425,.151),step(.225,hash(floor(grid)+.52)));
   bulb=mix(bulb,vec3(.45,.49,1.),zone.z*.68);
   bulb=mix(bulb,vec3(.33,.99,.79),zone.w*.67);
   vec3 base=mix(vec3(.009,.013,.021),vec3(.024,.029,.038),tint.r);
   col=base*(.52+rim*.6+warm*.32)+tex*.16;
   col+=max(value-.035,0.)*(occupied*2.1+.15)*bulb;
   col*=1.-.27*panel(m/vec2(3.76,5.12),.013);
   col*=.52+.48*smoothstep(0.,.8,m.y);
   col+=vec3(.062,.024,.012)*warm*rim;
   col+=vec3(.024,.031,.042)*rim;
   col*=.66+.34*smoothstep(.5,8.,point.y);
  #elif defined(SIGN)
   // Flat atlas indices prevent interpolation errors at tile boundaries.
   vec2 crop=vec2(.009)+st*.982;
   if(id==7.||id==2.)crop=vec2(.05,.286)+st*vec2(.9,.696);
   vec2 uv=(vec2(mod(id,4.),1.-floor(id/4.))+crop)*vec2(.25,.5);
   vec3 tex=texture2D(posters,uv).rgb;
   float l=dot(tex,vec3(.34,.5,.16));
   vec3 ink=mix(vec3(1.,.055,.036),vec3(.15,.73,.94),step(.5,tint.b));
   ink=mix(ink,vec3(.39,.32,1.),zone.z*.71);
   ink=mix(ink,vec3(.22,1.,.77),zone.w*.66);
   float value=max(l,max(tex.r*.74,tex.b*.55));
   col=mix(tex*.44,ink*value,.72)*(.72+value*.73);
   col+=vec3(.008,.012,.018)+rim*vec3(.044,.03,.03);
   col*=1.-.21*panel(m/vec2(1.6,3.2),.004);
   col*=.7+.3*smoothstep(.0,.12,min(st.x,1.-st.x));
  #elif defined(HOOP)
   float cut=abs(fract(st.x*16.)-.5);
   float led=smoothstep(.055,.11,.5-cut);
   float core=pow(abs(sin(st.y*6.28318)),9.);
   col=vec3(.044,.012,.013)+tint*(.08+led*(2.64+core*2.4));
   col+=vec3(.89,.33,.27)*core*led;
  #elif defined(EDGE) || defined(BAND) || defined(ORB)
   col=tint*exp(-dist*.0036);
  #elif defined(HALO)
   vec2 s=st*2.-1.;
   float r=dot(s,s);
   float glow=exp(-r*5.)*.52+exp(-r*28.)*.47;
   col=tint*glow*exp(-dist*.004);
   if(cameraPosition.y<0. && point.y<8.)col*=3.16;
   gl_FragColor=vec4(col*(1.-fog)*smoothstep(.24,1.35,dist),1.);
   return;
  #elif defined(STEAM)
   float y=clamp(st.y,0.,1.);
   vec2 q=(st-vec2(.09,.29)*time)*4.5+scale.y;
   float puff=turbulence(q)*.51+turbulence(q*2.6)*.32+turbulence(q*6.1)*.17;
   float swirl=turbulence(q*.76+2.);
   float x=st.x-.49-(swirl-.48)*.52*y-y*.16;
   float density=smoothstep(.23,.8,puff)*exp(-abs(x)*7./(.23+y))*smoothstep(0.,.12,y);
   gl_FragColor=vec4(tint*density*(1.-y)*(1.-fog),1.);
   return;
  #elif defined(CONE)
   // At a grazing angle the interpolation may extrapolate outside the quad.
   // A negative divisor used to overflow exp(), then contaminate all bloom mips.
   float y=clamp(1.-st.y,0.,1.);
   float pool=exp(-abs(st.x-.5)*8./(.16+y))*smoothstep(0.,.07,y)*(1.-y);
   gl_FragColor=vec4(tint*pool*(1.-fog)*smoothstep(.18,1.5,dist),1.);
   return;
  #else
   vec3 steel=tint*(vec3(.23,.26,.31)+.38*up);
   col=steel*(.68+.62*abs(N.x))+.003;
   float textureDetail=texture2D(facade,m*.09).g;
   col*=.72+min(.91,textureDetail*2.3);
   col+=vec3(.031,.035,.048)*rim;
   col+=vec3(.14,.052,.019)*warm*(.3+rim);
   col+=vec3(.061,.043,.043)*up;
   col+=vec3(.044,.07,.102)*pow(max(0.,dot(reflect(-eye,N),normalize(vec3(.4,.67,.89)))),16.);
   #ifdef BLOCK
    vec2 lip=min(st,1.-st)*face;
    float bevel=1.-smoothstep(.009,.042+min(.062,fwidth(m.x)),min(lip.x,lip.y));
    col*=1.-.51*panel(m/vec2(1.7,2.8),.007);
    col+=vec3(.055,.048,.044)*bevel*(.38+warm+up);
   #endif
   #ifdef ARCH
    float bands=abs(fract(st.x*64.)-.5);
    col*=.64+.62*smoothstep(.02,.14,bands);
    col+=vec3(.058,.003,.002)*smoothstep(.36,.5,abs(st.y-.5));
   #endif
   col*=.47+.53*smoothstep(0.,1.4,point.y);
  #endif
  #if defined(HOOP) || defined(EDGE) || defined(BAND)
   // Prevent the chase camera from filling up with an emitter as it crosses a gate.
   col*=.018+.982*smoothstep(.8,4.6,dist);
  #endif
  gl_FragColor=vec4(mix(col,air,fog),1.);
 }`

export function cityMaterial(type,facade,posters,weather){
 const transparent=type==='halo'||type==='cone'||type==='steam'
 return new T.ShaderMaterial({
  name:'Drift '+type,
  defines:{[type.toUpperCase()]:1},
  uniforms:{facade:{value:facade},posters:{value:posters},...weather},
  vertexShader:vertex,fragmentShader:fragment,
  transparent,depthWrite:!transparent,
  blending:transparent?T.AdditiveBlending:T.NormalBlending,
  side:transparent?T.DoubleSide:T.FrontSide,
  forceSinglePass:true
 })
}
