import * as T from 'three'
import {plot,random,gate,stream,SIZE} from './city.mjs'
import faceURL from './facade.png'
import advertURL from './posters.png'
import skyURL from '../src/sky.png'
import {sea} from '../src/water.js'
const PI=Math.PI, HALF=PI/2, TAU=PI*2
const shades=[0x11f4ff,0xff284e,0xff981f,0xa063ff,0xff1389]
const accents=[0xfa2867,0x30dbff,0xff4438,0x39ffc2,0x708dff]
const hues=[0xff1188,0x00deff,0xff2932,0xffb322,0x65abff,0xdd86ff,0xff4a3b,0x29efff]
const tint=(color,gain=1)=>new T.Color(color).multiplyScalar(gain)
function gradient(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 for(let [a,b] of [[0,1],[.11,.61],[.32,.21],[.58,.057],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+b+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
export async function createScene(){
 const scene=new T.Scene(),load=new T.TextureLoader()
 const [facade,posters,skyMap]=await Promise.all([faceURL,advertURL,skyURL].map(url=>load.loadAsync(url)))
 for(const map of [facade,posters,skyMap]){
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 }
 const sky=new T.Mesh(new T.SphereGeometry(560,72,48),new T.ShaderMaterial({
  side:T.BackSide,uniforms:{skyTex:{value:skyMap},shift:{value:0}},
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;uniform sampler2D skyTex;uniform float shift;
  void main(){vec3 p=normalize(dir);float u=atan(p.x,-p.z)/6.283185+.5;float h=asin(p.y);
  vec3 sky=texture2D(skyTex,vec2(u,clamp(.236+h*.97,.002,.998))).rgb;
  sky=mix(sky,vec3(.001,.002,.014),smoothstep(.57,.8,h));
  sky=mix(sky,sky.bgr,shift);gl_FragColor=vec4(sky*1.04,1.);
  #include <colorspace_fragment>
  }`
 }))
 scene.add(sky)
 const mist=new T.FogExp2(0x273855,.0087);scene.fog=mist
 const water=sea()
 water.geometry.scale(3.3,3.3,1)
 water.position.y=0
 const mat=water.material
 mat.uniforms.craft={value:new T.Vector2()}
 mat.uniforms.origin={value:new T.Vector2()}
 mat.uniforms.back={value:new T.Vector2()}
 mat.uniforms.speed={value:0}
 mat.fragmentShader='uniform vec2 craft,back,origin;uniform float speed;\n'+mat.fragmentShader
  .replace('vec2 p=worldPos.xz;','vec2 p=worldPos.xz+origin;')
  .replace('length(p-vec2(0.,-3.))','length(worldPos.xz-craft)')
  .replace('min(1.,13./d)','min(1.,23./d)')
  .replace('vec3 col=texture2D(tDiffuse,uv).rgb*.68;',`
  vec2 rel=worldPos.xz-craft;
  float aft=dot(rel,back);
  float side=abs(dot(rel,vec2(back.y,-back.x)));
  float wake=exp(-abs(side-.8-max(aft,0.)*.25)*2.)*smoothstep(0.,2.,aft)*(1.-smoothstep(2.,18.,aft));
  uv.y+=wake*h*.1*speed;
  vec3 col=texture2D(tDiffuse,uv).rgb*.72;
  col+=vec3(.0,.40,.7)*(wake*speed*(.6+v)+exp(-length(rel)*.8));
  col+=texture2D(tDiffuse,uv+vec2(w*.007,v*.04)).rgb*.16;
  `)
 scene.add(water)
 const baseGeo=new T.BoxGeometry(),plane=new T.PlaneGeometry()
 const glowTexture=gradient()
 const materials={
  block:new T.MeshLambertMaterial({color:0xffffff}),
  edge:new T.MeshBasicMaterial(),
  halo:new T.MeshBasicMaterial({map:glowTexture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}),
  front:new T.MeshBasicMaterial({map:facade}),
  pillar:new T.MeshBasicMaterial({map:facade}),
  cable:new T.MeshLambertMaterial(),
  hoop:new T.MeshBasicMaterial(),
  band:new T.MeshBasicMaterial(),
  arch:new T.MeshLambertMaterial(),
  sign:new T.MeshBasicMaterial({map:posters}),
 }
 const geometry={
  block:baseGeo,edge:baseGeo,halo:plane,front:baseGeo.clone(),pillar:new T.CylinderGeometry(.5,.5,1,18),
  cable:new T.CylinderGeometry(.5,.5,1,6),hoop:new T.TorusGeometry(1,.024,8,64),
  band:new T.TorusGeometry(1,.009,5,64),arch:new T.TorusGeometry(1,.084,8,56),sign:plane.clone()
 }
 for(const k of ['front','pillar','sign']){
  const m=materials[k]
  m.customProgramCacheKey=()=>k
  m.onBeforeCompile=shader=>{
   const facadeUv=k==='pillar'?'vec2(uScale.x*3.14,uScale.y)': 'vec2(abs(normal.z)>.5 ? uScale.x:uScale.z,uScale.y)'
   const code=k==='sign'?`vMapUv=(vec2(mod(variant,4.),1.-floor(variant/4.))+uv*.986+.007)*vec2(.25,.5);`:
    `vec3 uScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     vMapUv=uv*${facadeUv}/31.+vec2(variant,variant*.27);`
   shader.vertexShader='attribute float variant;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n'+code)
   if(k!=='sign')shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb=diffuseColor.rgb*vec3(.88,.95,1.)+vec3(.001,.002,.006);`)
  }
 }
 const batches={}
 for(const [type,capacity] of Object.entries({front:760,pillar:200,edge:5600,block:6300,halo:1200,cable:1500,hoop:360,band:360,arch:350,sign:520})){
  const m=new T.InstancedMesh(geometry[type],materials[type],capacity)
  m.frustumCulled=false;m.count=0
  if(['front','sign','pillar'].includes(type))m.geometry.setAttribute('variant',new T.InstancedBufferAttribute(new Float32Array(capacity),1))
  batches[type]=m;scene.add(m)
 }
 const temp=new T.Object3D()
 function generate(i,j){
  const p=plot(seed,i,j),r=random(p.rseed,i,j),{x,z,w,d,h,kind,style}=p
  const a=shades[kind],b=accents[kind]
  const list=[]
  function item(type,color,X,Y,Z,W,H,D,ry=0,rz=0,rx=0,v=0,gain=1){
   temp.position.set(X-i*SIZE,Y,Z-j*SIZE)
   temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.set(W,H,D);temp.updateMatrix()
   list.push({type,matrix:temp.matrix.clone(),col:tint(color,gain),v})
  }
  const box=(color,...args)=>item('block',color,...args)
  const line=(color,X,Y,Z,W,H,D,ry=0,rz=0,gain=3)=>item('edge',color,X,Y,Z,W,H,D,ry,rz,0,0,gain)
  const glow=(color,X,Y,Z,W,H,ry=0,gain=.5)=>item('halo',color,X,Y,Z,W,H,1,ry,0,0,0,gain)
  const navy=0x202b42,iron=0x475875
  if(!p.open){
   const ww=w*(.67+r()*.29),dd=d*(.65+r()*.31),levels=1+Math.floor(r()*3)
   const podium=3+r()*5
   box(navy,x,.6,z,w,2,d)
   item('front',0xbcd0ec,x,podium*.5+1,z,w*.97,podium,d*.97,0,0,0,r())
   box(iron,x,podium+1,z,w+.4,.7,d+.4)
   for(let n=0;n<levels;n++){
    const sw=ww*(1-n*.15),sd=dd*(1-n*.15),height=h/levels,y=podium+1+n*height
    const round=style===1&&n>0||style===4
    const shade=[0xacc7ed,0x879db8,0xffaba3,0xd4c3ff,0xc4dde0][(style+kind+n)%5]
    item(round?'pillar':'front',shade,x,y+height/2,z,sw,height,sd,0,0,0,r(),1.12)
    item(round?'cable':'block',navy,x,y+height,z,sw+.6,.92,sd+.6)
    if(!round){
     for(const s of [-1,1]){
      box(iron,x+s*sw*.46,y+height*.5,z,1.15,height,sd+1)
      box(navy,x,y+height*.61,z,sw+.8,.72,sd+.75)
      if(n===0||r()>.45)line(n%2?b:a,x+s*sw*.46,y+height*.51,z+sd/2+.53,.125,height* .87,.09)
      line(b,x,y+height-.87,z+sd*.504*s,sw*.84,.11,.16)
     }
    }else{
     for(let q=0;q<5;q++){
      const phi=TAU*q/5
      line(b,x+sw*.502*Math.cos(phi),y+height*.5,z+sd*.502*Math.sin(phi),.15,height,.15)
     }
    }
   }
   for(let n=0;n<4;n++){
    const px=x+(r()-.5)*ww*.5,pz=z+(r()-.5)*dd*.5,l=2+r()*14
    box(iron,px,podium+h+l*.5,pz,.36,l+3,.35)
    line(0xff2244,px,podium+h+l+1.6,pz,.4,.4,.4,0,0,6)
   }
   for(let q=0;q<4;q++){
    const angle=q*HALF,nx=Math.sin(angle),nz=Math.cos(angle),fw=q%2?d:w,fd=q%2?w:d
    const cx=x+nx*(fd/2+.13),cz=z+nz*(fd/2+.13)
    line(q%2?a:b,cx,1.4,cz,fw,.17,.16,angle)
    line(a,cx,podium+.75,cz,fw*.91,.15,.12,angle)
    for(let k=0;k<3;k++){
     let off=(k-1)*fw*.37
     box(iron,cx+off*nz,3,cz-off*nx,.66,6.4,.9,angle)
    }
    if(r()>.61 && Math.abs(i)+Math.abs(j)>2)continue
    const art=(p.art+q*3)%8,sw=Math.min(fw*.5,5.7+r()*6.3),sh=sw*2,sy=sh*.5+2.8+r()*5
    const u=cx+nx*.87,v=cz+nz*.87
    box(navy,u,sy,v,sw+.54,sh+.56,.98,angle)
    item('sign',0xffffff,u+nx*.51,sy,v+nz*.51,sw,sh,1,angle,0,0,art,1.48)
    glow(hues[art],u+nx*1.1,sy,v+nz*1.1,sw*2.45,sh*1.55,angle,.11)
    for(const s of [-1,1])line(hues[art],u+nx*.55+nz*(sw*.5+.17)*s,sy,v+nz*.55-nx*(sw*.5+.17)*s,.065,sh,.09,angle)
   }
   for(let axis=0;axis<2;axis++){
    const other=plot(seed,i+(1-axis),j+axis)
    if(r()>.48||other.open)continue
    const angle=axis?HALF:0,X=axis?x:(x+other.x)/2,Z=axis?(other.z+z)/2:z
    const l=axis?other.z-z:other.x-x,y=14+r()*19
    box(navy,X,y,Z,l,1.3,3.3,angle)
    box(iron,X,y+1.34,Z,l,.16,3.4,angle)
    line(r()>.4?a:b,X,y-.66,Z,l,.09,3.32,angle)
    for(let q=0;q<9;q++){
     const u=(q/8-.5)*l
     box(iron,X+u*(1-axis),y+1,Z+u*axis,.22,.79,3.2,angle)
    }
   }
  }else if(style!==0){
   const radius=7+r()*6,Y=radius+6+r()*12
   for(let k=0;k<3;k++)item('band',k?b:a,x,Y,z,radius,radius,radius,k*PI/3,.3*k,.7*k,0,5)
   item('cable',navy,x,1,z,9,2,9)
   item('cable',a,x,Y/2,z,.4,Y,.4)
   line(a,x,Y*.5,z,.47,Y,.47)
   glow(a,x,Y,z,22,22,0,2)
  }
  p.gates=[gate(seed,i,j,0),gate(seed,i,j,1)].filter(g=>g.active)
  p.list=list
  return p
 }

 const cache=new Map(),matrix=new T.Matrix4()
 let seed,cx,cz,originX=0,originZ=0
 const nearby=[],lights=[]
 function emit(type,m,col,v=0){
  const obj=batches[type],n=obj.count++
  if(n>=obj.instanceMatrix.count)throw Error('Scene capacity: '+type)
  obj.setMatrixAt(n,m);obj.setColorAt(n,col)
  const attr=obj.geometry.attributes.variant
  if(attr)attr.setX(n,v)
 }
 function local(type,col,gain,x,y,z,w,h,d,yaw=0,roll=0){
  temp.position.set(x-originX,y,z-originZ)
  temp.scale.set(w,h,d);temp.rotation.set(0,yaw,roll,'YXZ')
  temp.updateMatrix();emit(type,temp.matrix,tint(col,gain))
 }
 function refresh(pos,id,history,force=false){
  const i=Math.floor(pos.x/SIZE),j=Math.floor(pos.z/SIZE)
  if(seed!==id){seed=id;cache.clear();force=true}
  if(!force&&cx===i&&cz===j)return
  cx=i;cz=j;originX=cx*SIZE;originZ=cz*SIZE
  stream(cache,cx,cz,generate)
  for(const obj of Object.values(batches))obj.count=0
  nearby.length=lights.length=0
  for(const p of cache.values()){
   const distance=Math.hypot(p.i-cx,p.j-cz)
   for(const obj of p.list){
    if(distance>4.6&&!['front','pillar','block'].includes(obj.type))continue
    if(distance>3&&['halo','sign'].includes(obj.type))continue
    matrix.copy(obj.matrix)
    matrix.elements[12]+=(p.i-cx)*SIZE
    matrix.elements[14]+=(p.j-cz)*SIZE
    emit(obj.type,matrix,obj.col,obj.v)
   }
   if(distance>4)continue
   for(const g of p.gates){
    nearby.push(g)
    const lit=history.has(g.id),A=g.axis*HALF,R=g.radius,X=g.x,Z=g.z,Y=R*.43
    const color=lit?0x70ffca:[0xff345c,0x2cf6ff,0xff802f][g.style]
    local('arch',0x29354d,1,X,Y,Z,R*1.08,R*1.08,7,A)
    local('hoop',color,5,X,Y,Z,R,R,R,A)
    local('band',color,4,X,Y,Z,R*1.19,R*1.19,R,A)
    for(let k=0;k<19;k++){
     const u=PI*(k/14-.14),dx=Math.cos(u)*R*1.091,dy=Math.sin(u)*R*1.091
     if(Y+dy<.05)continue
     const gx=X+dx*Math.cos(A),gz=Z-dx*Math.sin(A)
     local('block',0x394667,1,gx,Y+dy,gz,1.5,.26,1.4,A,u)
     local('edge',k%3?color:0xfff1db,4,gx,Y+dy,gz,.76,.1,1.46,A,u)
     if(k%2===0)local('halo',color,.44,gx,Y+dy,gz,4,4,1,A)
    }
    for(const side of [-1,1]){
     const delta=side*(g.radius*.925)
     local('block',0x283958,1,X+delta*Math.cos(A),.28,Z-delta*Math.sin(A),2.25,.82,3,A)
     local('edge',color,3,X+delta*Math.cos(A),.4,Z-delta*Math.sin(A),2.28,.1,3.07,A)
    }
   }
  }
  for(const obj of Object.values(batches)){
   obj.instanceMatrix.needsUpdate=true
   if(obj.instanceColor)obj.instanceColor.needsUpdate=true
   if(obj.geometry.attributes.variant)obj.geometry.attributes.variant.needsUpdate=true
  }
 }
 const sun=new T.DirectionalLight(0xff95a0,2.1)
 sun.position.set(-1,1,-1)
 scene.add(sun,new T.HemisphereLight(0x8ea6ff,0x253982,1.12))
 const rainGeo=new T.BufferGeometry(),v=[]
 for(let i=0;i<2400;i++){
  const x=Math.random()*95-48,z=Math.random()*95-48,y=Math.random()*45
  v.push(x,y,z,x-.045,y+.37,z)
 }
 rainGeo.setAttribute('position',new T.Float32BufferAttribute(v,3))
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xb6e1ff,transparent:true,opacity:.12,depthWrite:false}))
 scene.add(rain)
 const flights=new T.InstancedMesh(baseGeo,new T.MeshBasicMaterial(),180)
 flights.frustumCulled=false
 scene.add(flights)
 for(let i=0;i<60;i++)for(let j=0;j<3;j++)
  flights.setColorAt(i*3+j,j===0?tint(0x151a2a):tint(j===1?0xff3858:0x9fefff,4))
 const newFog=new T.Color()
 function update(camera,pos,t,speed,pulse){
  const x=pos.x-originX,z=pos.z-originZ
  sky.position.copy(camera.position)
  const night=(1-Math.cos(pos.z*.0019+pos.x*.0027))*.5
  sky.material.uniforms.shift.value=night*.69
  newFog.set(0x222b46).lerp(new T.Color(0x272042),night)
  mist.color.copy(newFog)
  mat.uniforms.time.value=t
  mat.uniforms.craft.value.set(x,z)
  mat.uniforms.origin.value.set(originX%16384,originZ%16384)
  mat.uniforms.back.value.set(-Math.sin(pos.yaw),Math.cos(pos.yaw))
  mat.uniforms.speed.value=Math.min(1,Math.abs(speed)/29)
  mat.uniforms.pulse.value=t-pulse
  rain.position.set(x,-(t*10%20),z)
  rain.material.opacity=.045+night*.17
  for(let i=0;i<60;i++){
   const sign=i%2?1:-1
   const ax=((i*37.71+sign*t*(9+i%15)-pos.x)%400+600)%400-200+x
   const az=((i*47.51-pos.z)%400+600)%400-200+z
   const ay=17+Math.sin(i*3.32)*8+i%6*5
   for(let j=0;j<3;j++){
    temp.rotation.set(0,0,0)
    temp.position.set(ax+sign*[0,-1.9,1.32][j],ay,az)
    temp.scale.set(...[[2.6,.39,.72],[1.28,.1,.62],[.12,.16,.6]][j])
    temp.updateMatrix();flights.setMatrixAt(i*3+j,temp.matrix)
   }
  }
  flights.instanceMatrix.needsUpdate=true
 }
 return {scene,refresh,update,nearby,cache,skyMap,glowTexture,get originX(){return originX},get originZ(){return originZ}}
}
