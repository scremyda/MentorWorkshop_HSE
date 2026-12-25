import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sea} from './water'
import skyUrl from './sky.png'

let seed=97
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const pi=Math.PI, V=T.Vector3
function paint(size,draw,linear=false){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size
 draw(canvas.getContext('2d'),size)
 const tex=new T.CanvasTexture(canvas)
 if(!linear)tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}
export async function createWorld(renderer,camera){
 const scene=new T.Scene()
 scene.fog=new T.FogExp2(0x172c46,.015)
 const skyTex=await new T.TextureLoader().loadAsync(skyUrl)
 skyTex.colorSpace=T.SRGBColorSpace
 const sky=new T.Mesh(new T.SphereGeometry(150,64,48),new T.ShaderMaterial({
 side:T.BackSide,uniforms:{sky:{value:skyTex}},
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 dir;uniform sampler2D sky;void main(){
 vec3 v=normalize(dir);float u=atan(v.x,-v.z)/6.283185+.5;
 float y=asin(v.y);vec3 c=texture2D(sky,vec2(u,clamp(.235+y*.96,.002,.997))).rgb;
 c=mix(c,vec3(.001,.004,.013),smoothstep(.58,1.,y));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
 scene.add(sky)
 const water=sea();scene.add(water)
 const group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g}
 const fixed=group(),bridge=group(),stairs=group(),locked=group(),unlocked=group(),echo=group()
 const basic=color=>new T.MeshBasicMaterial({color})
 const metal=(color,shininess=34)=>new T.MeshPhongMaterial({color,shininess,specular:0x64758b})
 const black=metal(0x101621), steel=metal(0x394353),rim=metal(0x607383),dark=metal(0x202939)
 const pink=basic(0xff1489),cyan=basic(0x56efff),red=basic(0xff1528),hot=basic(0xff9a82),gold=basic(0xffb969),white=basic(0xd3f6ff)
 const deck=paint(512,(c,n)=>{
  c.fillStyle='#465365';c.fillRect(0,0,n,n)
  for(let i=0;i<18000;i++){c.fillStyle=rand()<.5?'#fff1':'#0002';c.fillRect(rand()*n,rand()*n,rand()*6,1.5)}
  c.strokeStyle='#08111b';c.lineWidth=6;c.strokeRect(1,1,510,510);c.lineWidth=2;c.strokeRect(18,18,476,476)
  for(let x of [32,480])for(let y of [32,480]){c.fillStyle='#101820';c.beginPath();c.arc(x,y,7,0,7);c.fill()}
  for(let i=0;i<9;i++){c.fillStyle='#172431';c.fillRect(52+i*10,445,6,23)}
  c.fillStyle='#c4aa65';for(let i=0;i<5;i++)c.fillRect(388+i*16,44,8,5)
 })
 const floor=metal(0xbccddd,70);floor.map=deck;floor.bumpMap=deck;floor.bumpScale=.04
 const glowMap=paint(128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);for(const [p,a] of [[0,1],[.08,.65],[.28,.24],[.6,.065],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');c.fillStyle=g;c.fillRect(0,0,128,128)})
 function glow(parent,x,y,z,color,w,h=w,opacity=.5){
  const s=new T.Sprite(new T.SpriteMaterial({map:glowMap,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
  s.position.set(x,y,z);s.scale.set(w,h,1);parent.add(s);return s
 }
 const cube=new T.BoxGeometry()
 function mesh(parent,geo,mat,x,y,z){
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
 }
 function box(parent,mat,x,y,z,w,h,d,angle=0){
  const b=mesh(parent,cube,mat,x,y,z);b.scale.set(w,h,d);b.rotation.z=angle;return b
 }
 function light(x,y,z,color,intensity,distance){
  const l=new T.PointLight(color,intensity,distance,1.65);l.position.set(x,y,z);scene.add(l);return l
 }
 scene.add(new T.HemisphereLight(0xa5c9ff,0x434974,1.04))
 const sun=new T.DirectionalLight(0xff967c,2.1);sun.position.set(-8,8,-19);scene.add(sun)
 const gateLight=light(0,3,0,0xff1528,75,15)
 light(-10,4,1,0x0edfff,85,13);light(9,5,-2,0xfa148f,95,16);light(2,2.7,16,0x10bdeb,22,9)
 function platform(parent,x,y,z,w,d){
  box(parent,black,x,y-.31,z,w,.46,d)
  const nx=Math.ceil(w/2.4),nz=Math.ceil(d/2.3)
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)box(parent,floor,x-w/2+(i+.5)*w/nx,y-.06,z-d/2+(j+.5)*d/nz,w/nx-.014,.12,d/nz-.016)
 }
 platform(fixed,0,0,18,6,8);platform(fixed,0,0,-2,14,8);platform(fixed,-19,6,0,4.2,6)
 for(let sign of [-1,1]){
  for(let i=0;i<4;i++)box(fixed,gold,sign*2.68,.01,15+i*2,.09,.015,1.43)
  box(fixed,cyan,sign*2.94,.01,18,.04,.02,7.9)
  for(let j=0;j<5;j++)box(fixed,black,sign*6.5,.32,1-j*1.5,.4,.64,.3)
 }
 for(let i=0;i<9;i++){
  const z=14-(i+.5)*12/9
  platform(bridge,0,0,z,3.65,1.28)
  box(echo,cyan,0,-.31,z,3.44,.018,.34)
  box(bridge,cyan,0,-.085,z+.65,3.55,.065,.02)
  for(let s of [-1,1])box(bridge,i%3?gold:cyan,1.68*s,.008,z,.075,.02,.83)
 }
 for(let i=0;i<30;i++){
  const p=i<11?fixed:stairs,x=-6-(i+.5)*11/30,y=(i+1)*.2
  box(p,steel,x,y-.14,0,.37,.28,3.6)
  box(p,cyan,x+.186,y-.06,0,.026,.038,3.52)
  for(let s of [-1,1]){
   box(p,black,x,y-.27,s*1.75,.45,.52,.16,.0)
   if(i%3===0)box(p,rim,x,y+.46,s*1.75,.06,1.04,.06)
  }
 }
 // Stronger cues below the steps help when looking across the water.
 for(let i=11;i<30;i++)box(stairs,cyan,-6-(i+.5)*11/30,(i+1)*.2-.29,0,.18,.04,3.25)
 for(const [p,a,b] of [[fixed,0,11],[stairs,11,30]]){
  for(const s of [-1,1])box(p,rim,-6-(a+b)*11/60,1+(a+b)*.1,s*1.75,Math.hypot(11,6)*(b-a)/30,.085,.08,-Math.atan2(6,11))
 }
 for(let x of [-20,-18])for(let z of [-2,2])box(fixed,black,x,2.8,z,.35,6,.35)
 // Segment housings, recessed lamps and cooling fins.
 const ringY=4.55,ringZ=-3
 for(let i=0;i<64;i++){
  const t=(i+.5)*pi/32,co=Math.cos(t),si=Math.sin(t)
  function radial(parent,mat,r,z,w,h,d){return box(parent,mat,r*co,ringY+r*si,ringZ+z,w,h,d,t)}
  radial(fixed,black,5.26,0,1.33,.525,1.18)
  radial(fixed,steel,5.82,.56,.34,.51,.36)
  radial(fixed,dark,4.6,.12,.25,.446,1.25)
  radial(fixed,rim,5.55,.69,.14,.46,.08)
  radial(fixed,i%4===0?steel:black,5,.59,.65,.49,.1)
  if(i%8!==0){
   for(const [p,col,core] of [[locked,red,hot],[unlocked,cyan,white]]){
    radial(p,col,4.98,.676,.39,.423,.06)
    radial(p,core,4.98,.711,.29,.076,.03)
    radial(p,col,4.46,0,.04,.4,.9)
    if(i%2)glow(p,co*4.96,ringY+si*4.96,-2.16,col.color,3.5,3.5,.74)
   }
  }else {
   radial(fixed,rim,5.22,.67,1.49,.16,.28)
   radial(fixed,black,5.96,.69,.52,.53,.38)
   radial(fixed,steel,5.96,.9,.4,.36,.06)
   radial(fixed,gold,5.96,.94,.16,.056,.02)
  }
 }
 for(let i=0;i<4;i++)box(unlocked,cyan,0,.016,1-i,1.9,.02,.1)
 const env=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const probe=new T.CubeCamera(.15,145,env)
 const orb=mesh(scene,new T.SphereGeometry(2.55,80,48),new T.MeshBasicMaterial({envMap:env.texture,color:0xffffff}),0,4,-3)
 const aura=glow(scene,0,4,-3,0xff2e54,10,10,.56)
 const signTex=paint(512,c=>{
  c.fillStyle='#f21a89';c.fillRect(0,0,512,512);c.strokeStyle='#620e49';c.lineWidth=35
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(110,185+90*i);c.lineTo(265,98+90*i);c.lineTo(397,177+90*i);c.stroke()}
  c.fillStyle='#ffb2d6';c.font='bold 50px Arial';c.fillText('L U C I D',136,456)
  for(let i=0;i<512;i+=4){c.fillStyle='#14002133';c.fillRect(0,i,512,1)}
 })
 const sign=new T.MeshBasicMaterial({map:signTex})

 // The towers form two banks, with a clear opening onto the sunset.
 for(const s of [-1,1])for(let i=0;i<10;i++){
  const x=s*(i<3?19+rand()*6:24+rand()*11),z=-32+i*7,h=12+rand()*30
  box(fixed,black,x,h/2-1,z,8,h,6)
  for(let k=0;k<4;k++){
   const zz=z-2.7+k*1.78
   box(fixed,dark,x-4.1*s,h*.42,zz,.52,h,.3)
   if(k===1)box(fixed,i%3?steel:pink,x-4.4*s,h*.56,zz,.06,h*.45,.09)
  }
  for(let j=0;j<8;j++){
   const u=x+(rand()-.5)*8,v=z+(rand()-.5)*5
   box(fixed,steel,u,h,v,.16,rand()*5,.16)
   box(fixed,dark,u,h*.44,z+3.04,.35,h*.9,.25)
  }
  for(let j=1;j<h/2;j++){
   box(fixed,dark,x,2*j,z,8.6,.18,6.4)
   for(let k=0;k<5;k++)if(rand()<.52){
    let m=rand()>.5?gold:cyan
    box(fixed,m,x-3+k*1.45,2*j+.48,z+3.03,.8,.15,.03)
    box(fixed,m,x-4.02*s,2*j+.6,z-2+k,.03,.23,.6)
   }
  }
 }
 for(let s of [-1,1]){
  const x=s*13
  box(fixed,black,x,8,-10,5.7,19,5)
  for(let j=0;j<9;j++){
   box(fixed,steel,x-2.45+j*.59,7,-7.4,.13,17,.13)
   box(fixed,dark,x,j*2,-7.33,6,.23,.4)
   box(fixed,j%3?gold:cyan,x+1.5,j*2+.5,-7.29,1.8,.09,.15)
  }
  box(fixed,black,x,6,-7.05,3.9,8.8,.5)
  box(fixed,s>0?sign:cyan,x,6,-6.78,3.45,8.3,.06)
  if(s<0)for(let i=0;i<9;i++)box(fixed,black,x,2.5+i*.82,-6.7,3.46,.26,.1)
  glow(fixed,x,6,-6,s>0?0xff218c:0x08eaff,11,17,.4)
  for(let i=0;i<3;i++){
   const wire=new T.CatmullRomCurve3([new V(x,12+i,-9),new V(s*18,9+i*.5,2),new V(s*25,14,18)])
   mesh(fixed,new T.TubeGeometry(wire,30,.052,6,false),black,0,0,0)
  }
 }
 // Silhouettes behind the entrance, visible on the first turn.
 for(let i=-4;i<=4;i++){
  const h=5+rand()*14
  box(fixed,dark,i*5,h/2-1,34,4.7,h,6)
  for(let j=0;j<6;j++)box(fixed,j===0?pink:steel,i*5-2+j*.77,h*.47,30.96,.09,h*.8,.14)
  box(fixed,cyan,i*5,2,30.92,3,.08,.1)
 }
 box(fixed,steel,12,9,1,6,.62,4)
 for(let j=0;j<12;j++)box(fixed,black,9.2+j*.51,8.55,1,.19,.24,3.8)
 for(let s of [-1,1])for(let i=0;i<6;i++){
  const x=s*(8+i*2.3)
  glow(fixed,x,.42,-4+rand()*2,s<0?0x66bfff:0xdb76ae,8,1+rand()*2,.22)
  box(fixed,black,x,8,-15,.25,1.5,.2)
  box(fixed,gold,x,8.6,-15,.14,.08,.25)
 }
 for(let s of [-1,1]){
  box(fixed,dark,s*15,7.3,-15,15,.5,2)
  box(fixed,rim,s*15,8.5,-15,15,.09,.11)
 }
 box(fixed,cyan,12,8.7,3,6,.08,.05)
 const curtain=mesh(scene,new T.PlaneGeometry(4,9),new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{time:{value:0}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float time;
 float hash(float v){return fract(sin(v)*43758.48);}
 void main(){float x=v.x*225.+sin(v.y*6.+time*3.)*(1.-v.y)*2.;
 float seed=hash(floor(x));float a=pow(seed,3.)*(.45+.55*sin(v.y*25.+time*(8.+seed*4.)+seed*4.));
 gl_FragColor=vec4(.29,.7,1.,.08+a*.85+.35*pow(1.-v.y,8.));}`
 }),11.8,4.2,3)
 glow(fixed,11.8,.25,3.1,0x89dfff,9,3,.96)
 const drops=[]
 for(let i=0;i<2600;i++){const x=rand()*55-27,y=rand()*21,z=rand()*48-20;drops.push(x,y,z,x+.015,y+.09+rand()*.18,z)}
 const rainGeo=new T.BufferGeometry();rainGeo.setAttribute('position',new T.Float32BufferAttribute(drops,3))
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0x90c7e2,transparent:true,opacity:.19,depthWrite:false}))
 scene.add(rain)
 // Merge static geometry per material. Trigger groups remain independently switchable.
 for(const root of [fixed,bridge,stairs,locked,unlocked,echo]){
  const bins=new Map()
  for(const o of [...root.children]){
   if(!o.isMesh)continue
   const list=bins.get(o.material)||[]
   o.updateMatrix();list.push(o.geometry.clone().applyMatrix4(o.matrix));bins.set(o.material,list);root.remove(o)
  }
  for(const [mat,geos] of bins){
   const obj=mesh(root,mergeGeometries(geos),mat,0,0,0)
   if(root===bridge||root===stairs||root===echo)obj.layers.set(1)
   for(const geo of geos)geo.dispose()
  }
 }
 camera.layers.enable(2)
 const targets=[
  new T.Box3(new V(-1.85,-.32,2),new V(1.85,.1,14)),
  new T.Box3(new V(-17,1.7,-1.85),new V(-10,7.2,1.85)),
  new T.Box3(new V(-6,-.5,-4),new V(6,15,-2))
 ]
 let last=-1
 function update(t,dream,pulse,top,finished){
  const stage=dream.stage
  fixed.visible=water.visible=rain.visible=curtain.visible=bridge.visible=stairs.visible=unlocked.visible=!finished
  if(finished){
   sky.position.copy(camera.position)
   sky.rotation.x=.26
   return
  }
  sky.rotation.x=0
  water.material.uniforms.time.value=t;water.material.uniforms.pulse.value=t-pulse
  curtain.material.uniforms.time.value=t
  rain.position.y=-(t*8%10.5)
  sky.position.copy(camera.position)
  bridge.visible=true;stairs.visible=dream.touched;echo.visible=stage===0
  for(const o of bridge.children)o.layers.set(stage>=1?0:1)
  for(const o of stairs.children)o.layers.set(stage>=2?0:1)
  locked.visible=stage<3;unlocked.visible=!locked.visible
  gateLight.color.set(stage===3?0x11ffff:0xff1426)
  orb.position.y=(stage===3?13:3.47)+.11*Math.sin(t*1.25)
  aura.position.y=orb.position.y
  orb.layers.set(top&&stage===2?2:0);aura.layers.mask=orb.layers.mask
  if(last!==stage){
   last=stage;probe.position.copy(orb.position)
   water.visible=orb.visible=aura.visible=false
   probe.update(renderer,scene)
   water.visible=orb.visible=aura.visible=true
  }
 }
 return {scene,targets,update}
}
