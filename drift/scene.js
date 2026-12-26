import * as T from 'three'
import {plot,random,gate,stream,SIZE} from './city.mjs'
import faceURL from './facade.png'
import advertURL from './posters.png'
import skyURL from '../src/sky.png'
import {landmark} from './landmarks.js'
import {airTraffic} from './traffic.js'
import {rainfall} from './rain.js'
import {visibleBatches} from './visibility.js'
import {harbour} from './water.js'
import {evening,cityMaterial} from './materials.js'
const PI=Math.PI, HALF=PI/2, TAU=PI*2
const shades=[0x69dbff,0xff7458,0xffbe79,0x9adbff,0x69bded]
const hues=[0xff3126,0x29c9ff,0xff2319,0xff621f,0x72caff,0x86b9ff,0xff3729,0x63d7ff]
const tint=(color,gain=1)=>new T.Color(color).multiplyScalar(gain)
function gradient(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 for(let [a,b] of [[0,1],[.11,.61],[.32,.21],[.58,.057],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+b+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
export async function createScene(samples,preset,hdr,touch){
 const scene=new T.Scene(),load=new T.TextureLoader()
 const [facade,posters,skyMap]=await Promise.all([faceURL,advertURL,skyURL].map(url=>load.loadAsync(url)))
 for(const map of [facade,posters,skyMap]){
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 }
 const weather={reach:{value:preset.reach},night:{value:0},time:{value:0},zone:{value:new T.Vector4(0,0,0,0)}}
 const sky=evening(skyMap,weather)
 scene.add(sky)
 scene.fog=new T.FogExp2(0x514355,.009)
 const {surface,u,resize}=harbour(samples,weather,hdr)
 // Depth-test the expensive wave and cloud shaders against the opaque city.
 // Render the mirror before starting the main pass. Switching framebuffers
 // midway through opaque surfaces would force a tile GPU to store the scene.
 const reflect=surface.onBeforeRender.bind(surface)
 surface.onBeforeRender=()=>{}
 scene.onBeforeRender=(renderer,scene,camera)=>{
  // Reflector hides itself during the nested render.
  if(surface.visible)reflect(renderer,scene,camera)
 }
 surface.renderOrder=1
 sky.renderOrder=2
 scene.add(surface)
 const baseGeo=new T.BoxGeometry(),plane=new T.PlaneGeometry()
 const glowTexture=gradient()
 const geometry={
  block:baseGeo,edge:baseGeo,halo:plane,steam:plane,cone:plane,front:baseGeo.clone(),
  pillar:new T.CylinderGeometry(.5,.5,1,40),cable:new T.CylinderGeometry(.5,.5,1,10),
  orb:new T.SphereGeometry(.5,10,8),tower:new T.CylinderGeometry(.21,.5,1,16),drum:new T.CylinderGeometry(.5,.5,1,36),
  hoop:new T.TorusGeometry(1,.018,8,96),band:new T.TorusGeometry(1,.005,5,96),
  arch:new T.TorusGeometry(1,.098,12,96),sign:plane.clone()
 }
 // Keep nearby portals at full resolution. A distant arch only spans
 // a few dozen pixels, even in the highest mobile preset.
 if(touch){
  geometry.farHoop=new T.TorusGeometry(1,.018,5,48)
  geometry.farArch=new T.TorusGeometry(1,.098,6,48)
 }
 const batches={}
 const capacities={front:760,pillar:380,edge:8700,block:31500,orb:1700,halo:5300,cone:780,steam:310,cable:2300,tower:200,drum:500,hoop:440,band:400,arch:150,sign:260}
 if(touch)Object.assign(capacities,{farHoop:440,farArch:150})
 for(const [type,capacity] of Object.entries(capacities)){
  const base=type==='farArch'?'arch':type==='farHoop'?'hoop':type
  const material=batches[base]?.material??cityMaterial(base,facade,posters,weather)
  const m=new T.InstancedMesh(geometry[type],material,capacity)
  if(['front','sign','pillar'].includes(type))m.geometry.setAttribute('variant',new T.InstancedBufferAttribute(new Float32Array(capacity),1))
  batches[type]=m;scene.add(m)
 }
 const view=visibleBatches(batches)
 const temp=new T.Object3D()
 function generate(i,j){
  const p=plot(seed,i,j),r=random(p.rseed,i,j),{x,z,w,d,h,kind,style}=p
  const a=shades[kind],b=0xffaf67
  const list=[]
  let detail=false
  function item(type,color,X,Y,Z,W,H,D,ry=0,rz=0,rx=0,v=0,gain=1){
   temp.position.set(X-i*SIZE,Y,Z-j*SIZE)
   temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.set(W,H,D);temp.updateMatrix()
   list.push({type,matrix:temp.matrix.clone(),lx:temp.position.x,lz:temp.position.z,col:tint(color,gain),v,detail})
  }
  const box=(color,...args)=>item('block',color,...args)
  const line=(color,X,Y,Z,W,H,D,ry=0,rz=0,gain=3)=>item('edge',color,X,Y,Z,W,H,D,ry,rz,0,0,gain)
  const glow=(color,X,Y,Z,W,H,ry=0,gain=.5)=>item('halo',color,X,Y,Z,W,H,1,ry,0,0,0,gain)
  const navy=0x27303d,iron=0x454957
  if(!p.open){
   const ww=w*(.67+r()*.29),dd=d*(.65+r()*.31),levels=1+Math.floor(r()*3)
   const podium=3+r()*5
   box(navy,x,.51,z,w+1.35,1.48,d+1.35)
   item('front',0x565752,x,podium*.5+1,z,w*.98,podium,d*.98,0,0,0,r())
   box(iron,x,podium+1,z,w+.4,.7,d+.4)
   for(let n=0;n<levels;n++){
    const sw=ww*(1-n*.15),sd=dd*(1-n*.15),height=h/levels,y=podium+1+n*height
    const round=kind===3||kind===4||(style===1&&n>0)||style===4
    const shade=[0x9ba7be,0x627182,0xc49f8f,0x938691,0x819595][(style+kind+n)%5]
    item(round?'pillar':'front',shade,x,y+height/2,z,sw,height,sd,0,0,0,r())
    item(round?'drum':'block',navy,x,y+height,z,sw+.6,.92,sd+.6)
    if(!round){
     for(const s of [-1,1]){
      box(iron,x+s*sw*.46,y+height*.5,z,.72,height,sd+1)
      if(s===1)box(navy,x,y+height*.61,z,sw+.8,.66,sd+.75)
      if(n===0||r()>.45)box(navy,x+s*sw*.46,y+height*.51,z+sd/2+.53,.37,height*.87,.28)
      box(iron,x,y+height-.87,z+sd*.504*s,sw*.88,.13,.28)
      line(0xff3524,x+s*sw*.45,y+height+.53,z+sd*.44*s,.2,.21,.2,0,0,5)
     }
    }else{
     for(let q=0;q<12;q++){
      const phi=TAU*q/12
      box(iron,x+sw*.5*Math.cos(phi),y+height*.5,z+sd*.5*Math.sin(phi),.37,height,.42,HALF-phi)
     }
     item('drum',iron,x,y+height*.53,z,sw+.59,.45,sd+.59)
    }
   }
   landmark(p,podium+1,item)
   box(navy,x,h+podium+2.3,z,ww*.44,4.4,dd*.42)
   for(let n=0;n<4;n++){
    const px=x+(r()-.5)*ww*.5,pz=z+(r()-.5)*dd*.5,l=2+r()*14
    box(iron,px,podium+h+l*.5,pz,.24,l+3,.25)
    line(0xff3425,px,podium+h+l+1.6,pz,.33,.42,.33,0,0,8)
    glow(0xff2313,px,podium+h+l+1.6,pz,3.2,3.2,0,1)
   }
   for(let q=0;q<4;q++){
    const angle=q*HALF,nx=Math.sin(angle),nz=Math.cos(angle),fw=q%2?d:w,fd=q%2?w:d
    const cx=x+nx*(fd/2+.13),cz=z+nz*(fd/2+.13)
    // Local tangent and normal of this stretch of quay.
    const at=(along,out)=>[cx+along*nz+out*nx,cz-along*nx+out*nz]
    function rail(offset,Y,out,W,H,D,color=iron){
     const [xx,zz]=at(offset,out)
     box(color,xx,Y,zz,W,H,D,angle)
    }
    rail(0,1.18,.37,fw+1.4,.22,.53)
    rail(0,podium+.42,.26,fw+.56,.19,.28)
    detail=true
    for(let k=0;k<2;k++)rail(0,1.54+k*.43,.45,fw+.9,.056,.075)
    for(let k=0;k<=10;k++)rail((k/10-.5)*fw,1.59,.44,.091,.78,.083)
    detail=false
    for(let k=0;k<3;k++){
     const off=(k-1)*fw*.379,y=podium+.08
     rail(off-.97,y*.5,.012,.49,y,.66)
     rail(off,y+.07,.28,1.62,.32,.65,navy)
     const [xx,zz]=at(off,.44)
     const lamp=(k+q+style)%7===0?b:a
     const power=.7+.36*Math.sin(x+z+k*7.3+q*9.7)
     line(lamp,xx,y-.12,zz,1.1,.1,.48,angle,0,7.2*power)
     glow(lamp,xx,y-.23,zz,6.8,4.8,angle,.68*power)
     item('cone',lamp,xx,y*.5,zz,7.9,y,1,angle,0,0,0,.56*power)
     glow(lamp,xx,1.66,zz,4.91,2.23,angle,.46*power)
     detail=true
     rail(off+1.34,y*.51,.09,.14,y,.47)
     rail(off,.52,.61,1.99,1,.25,navy)
     const [sx,sz]=at(off+1.56,.66)
     line(b,sx,1.91,sz,.108,.16,.127,angle,0,3.1)
     detail=false
    }
    detail=true
    const berth=(style+q)%2===0?-.195:.21
    const [ventX,ventZ]=at(fw*berth,.7)
    rail(fw*berth,1.34,.35,1.39,.43,.56,navy)
    for(const h of [1.26,1.36,1.46])rail(fw*berth,h,.65,1.25,.038,.061)
    item('steam',0xafcadd,ventX,3.02,ventZ,5.2,3.8,1,angle,0,0,0,.27)
    detail=false
    if(r()>.61 && Math.abs(i)+Math.abs(j)>2)continue
    if((kind===4||kind===3)&&(q+style)%2===0)continue
    const art=(p.art+q*3)%8,sw=Math.min(fw*.5,5.7+r()*6.3),sh=sw*1.79
    const sy=sh*.5+podium+1.36+r()*3.1
    const [u,v]=at(0,.87)
    box(navy,u,sy,v,sw+.67,sh+.72,.98,angle)
    item('sign',hues[art],u+nx*.565,sy,v+nz*.565,sw,sh,1,angle,0,0,art)
    glow(hues[art],u+nx*1.1,sy,v+nz*1.1,sw*1.6,sh*1.42,angle,.051)
    for(const s of [-1,1]){
     rail((sw*.5+.14)*s,sy,1.39,.24,sh+.64,.14)
     rail(0,sy+s*(sh*.5+.17),1.39,sw+.36,.27,.21)
    }
   }
   for(let axis=0;axis<2;axis++){
    const other=plot(seed,i+(1-axis),j+axis)
    if(r()>(kind===3?.12:kind===1?.66:.48)||other.open)continue
    const angle=axis?HALF:0,X=axis?x:(x+other.x)/2,Z=axis?(other.z+z)/2:z
    const l=axis?other.z-z:other.x-x,y=14+r()*19
    box(navy,X,y,Z,l,1.3,3.3,angle)
    box(iron,X,y+1.34,Z,l,.095,3.4,angle)
    const lamp=r()>.4?a:b
    for(const side of [-1,1])box(iron,X+axis*side*1.67,y-.4,Z+(1-axis)*side*1.67,l,.17,.14,angle)
    for(let q=0;q<13;q++){
     const u=(q/12-.5)*l,c=X+u*(1-axis),e=Z+u*axis
     box(iron,c,y+1,e,.125,.79,3.2,angle)
     if(q%3===0){
      line(lamp,c,y-.67,e,.48,.09,.97,angle,0,2.6)
      glow(lamp,c,y-.9,e,6.9,3.2,angle,.21)
     }
    }
   }
  }else if(style!==0){
   const radius=p.basin?18:7+r()*6,Y=radius+6+r()*12
   for(let k=0;k<3;k++){
    item('band',kind===3?0x9f97ff:kind===4?0x6dffc4:0xffbf8f,x,Y,z,radius,radius,radius,k*PI/3,.3*k,.7*k,0,4.5)
   }
   if(p.basin){
    for(const angle of [.15,.8,1.4])item('band',a,x,Y,z,11,11,11,angle,0,angle,0,2.05)
    item('orb',0xffab72,x,Y,z,2.74,2.74,2.74,0,0,0,0,4.76)
   }
   item('drum',navy,x,.8,z,10.84,1.94,10.84)
   item('drum',iron,x,1.67,z,10.97,.37,10.97)
   item('drum',navy,x,2.17,z,4.25,1.6,4.25)
   item('tower',iron,x,Y*.5+1,z,1.72,Y-1,1.72)
   item('cable',iron,x,Y+radius*.38,z,.19,radius*.94,.19)
   item('drum',navy,x,Y+radius*.79,z,1.41,.26,1.41)
   line(0xff952f,x,Y,z,.42,1.42,.42,0,0,8)
   for(let q=0;q<12;q++){
    const angle=TAU*q/12,xx=Math.cos(angle),zz=-Math.sin(angle)
    const cx=x+4.64*xx,cz=z+4.64*zz
    if(q%2===0){
     const height=Y*.87-1.8
     item('cable',navy,x+2.32*xx,height*.5+1.8,z+2.32*zz,.057,Math.hypot(4.64,height),.057,angle,Math.atan2(4.64,height))
     line(b,cx,2.71,cz,.19,.21,.19,0,0,4)
     glow(b,cx,2.72,cz,2.76,2.76,angle+HALF,.72)
    }
    box(iron,cx,2.24,cz,.1,.98,.11,angle)
    box(iron,x+4.72*xx,2.61,z+4.72*zz,.09,.07,2.61,angle)
    box(iron,x+5.36*xx,.97,z+5.36*zz,.27,1.61,.31,angle)
    line(b,x+5.45*xx,1.23,z+5.45*zz,.1,.14,.26,angle,0,1.36)
   }
   glow(0xff621c,x,Y,z,8,8,0,1.23)
   glow(0xff621c,x,Y,z,8,8,HALF,1.23)
  }
  p.gates=[gate(seed,i,j,0),gate(seed,i,j,1)].filter(g=>g.active)
  p.list=list
  return p
 }

 const cache=new Map()
 let seed,cx,cz,originX=0,originZ=0
 const nearby=[]
 function buildGate(g,detail,far){
  const A=g.axis*HALF,R=g.radius,X=g.x,Z=g.z,Y=R*.43
  const items=[],lights=[]
  function local(type,color,gain,x,y,z,w,h,d,yaw=0,roll=0){
   if(far&&type==='arch')type='farArch'
   if(far&&type==='hoop')type='farHoop'
   temp.position.set(x-X,y,z-Z)
   temp.scale.set(w,h,d);temp.rotation.set(0,yaw,roll,'YXZ')
   temp.updateMatrix()
   const item={type,matrix:temp.matrix.clone(),lx:x-X,lz:z-Z,col:tint(color??0xff161a,gain),gain}
   items.push(item)
   if(color===null)lights.push(item)
  }
  const ring=R*1.078,dx=Math.cos(A),dz=-Math.sin(A)
  local('arch',0x322e35,1,X,Y,Z,ring,ring,7.2,A)
  for(const side of [-1,1]){
   local('hoop',null,1,X-dz*.703*side,Y,Z+dx*.703*side,R*1.047,R*1.047,R,A)
   const offset=side*ring
   const x=X+offset*dx,z=Z+offset*dz
   local('block',0x282937,1,x,.39,z,4.33,1.15,3.2,A)
   local('block',0x51525a,1,x,.94,z,4.48,.18,3.28,A)
   local('block',0x423e42,1,x,1.28,z,2.51,.55,2.3,A)
   local('edge',null,2,x,.74,z,.32,.09,3.29,A)
   for(const s of [-1,1]){
    local('block',0x60585b,1,x+dx*1.49*s,.48,z+dz*1.49*s,.22,1.06,3.39,A)
    local('edge',0xff8f37,2,x+dx*1.49*s,.84,z+dz*1.49*s,.1,.093,3.44,A)
   }
   local('halo',null,.47,x,1.27,z,7,4,1,A)
   if(detail){
    for(const s of [-1,1]){
     local('block',0x42414a,1,x+dx*1.91*s,1.27,z+dz*1.91*s,.093,.65,3.11,A)
     local('block',0x55515a,1,x+dx*1.48*s,1.56,z+dz*1.48*s,1.04,.083,3.15,A)
     local('edge',0xffba6b,1.51,x+dx*1.96*s,1.63,z+dz*1.96*s,.11,.11,.11,A)
    }
   }
  }
  for(let k=-1;k<=9;k++){
   const u=TAU*k/16,xx=Math.cos(u),yy=Math.sin(u)
   const gx=X+ring*xx*dx,gz=Z+ring*xx*dz,y=Y+yy*ring
   if(y<.07)continue
   local('block',0x423b43,1,gx,y,gz,1.72,.29,1.62,A,u)
   local('block',0x655057,1,gx+xx*.77*dx,y+yy*.77,gz+xx*.77*dz,.24,.53,1.64,A,u)
   local('edge',null,1.24,gx+xx*.65*dx,y+yy*.65,gz+xx*.65*dz,.084,.18,1.66,A,u)
   const v=u+PI/16,r=ring*.973
   const hx=X+Math.cos(v)*r*dx,hz=Z+Math.cos(v)*r*dz,hy=Y+Math.sin(v)*r
   for(const s of [-1,1])local('halo',null,.29,hx-dz*.86*s,hy,hz+dx*.86*s,5.72,5.72,1,A)
  }
  local('halo',null,.028,X,Y,Z,22,22,1,A)
  g.model={items,lights,detail,far,lit:false}
 }
 function lightGate(g,lit){
  if(g.model.lit===lit)return
  g.model.lit=lit
  for(const item of g.model.lights){
   item.col.setHex(lit?0x68ceff:0xff161a).multiplyScalar(item.gain)
   view.changed(item)
  }
 }
 function place(items,obj,x,z){
  obj.matrix.elements[12]=obj.lx+x
  obj.matrix.elements[14]=obj.lz+z
  items.push(obj)
 }
 function refresh(pos,id,history,force=false){
  const i=Math.floor(pos.x/SIZE),j=Math.floor(pos.z/SIZE)
  if(seed!==id){lastTime=Infinity;seed=id;cache.clear();cx=undefined}
  if(cx===i&&cz===j){
   if(force)for(const g of nearby)lightGate(g,history.has(g.id))
   return
  }
  cx=i;cz=j;originX=cx*SIZE;originZ=cz*SIZE
  stream(cache,cx,cz,generate,preset.radius)
  view.clear()
  nearby.length=0
  for(const p of cache.values()){
   const distance=Math.hypot(p.i-cx,p.j-cz)
   const x=(p.i-cx)*SIZE,z=(p.j-cz)*SIZE
   // Include bridges reaching the next plot in +X / +Z, cranes and roof lights.
   const top=p.open?60:p.h+40
   const items=view.group(x+48,top/2-2,z+48,64,top/2+4,64)
   for(const obj of p.list){
    if(obj.detail&&distance>preset.detail)continue
    if(distance>4.6*preset.reach&&!['front','pillar','block','edge'].includes(obj.type))continue
    if(distance>3*preset.reach&&['halo','cone','sign'].includes(obj.type))continue
    place(items,obj,x,z)
   }
   if(distance>4*preset.reach)continue
   for(const g of p.gates){
    nearby.push(g)
    const X=g.x-originX,Z=g.z-originZ,detail=distance<preset.detail
    const far=touch&&Math.hypot(X-SIZE/2,Z-SIZE/2)>135
    if(g.model?.detail!==detail||g.model.far!==far)buildGate(g,detail,far)
    lightGate(g,history.has(g.id))
    const gateItems=view.group(X,4,Z,13,13,13)
    for(const item of g.model.items)place(gateItems,item,X,Z)
   }
  }
 }
 const sun=new T.DirectionalLight(0xffbe98,2.9)
 sun.position.set(-.4,.65,-1)
 const softbox=new T.DirectionalLight(0xbfe5ff,1.44)
 softbox.position.set(1.8,1,.68)
 scene.add(sun,softbox,new T.HemisphereLight(0xb1cfff,0x282346,.77))
 const rain=rainfall(weather,u)
 scene.add(rain)
 function quality(next){
  preset=next
  weather.reach.value=preset.reach
  rain.geometry.setDrawRange(0,2*preset.rain)
  // Force the next refresh to rebuild the streamed area even while stationary.
  cx=undefined
 }
 const flood=new T.PointLight(0xff240d,0,15)
 scene.add(flood)
 const flights=airTraffic()
 scene.add(flights.mesh)
 const mood=new T.Vector4(0,0,0,0)
 let lastTime=Infinity
 function update(camera,pos,t,speed,kind){
  view.update(camera)
  mood.set(0,0,0,0)
  if(kind)mood.setComponent(kind-1,1)
  weather.zone.value.lerp(mood,t<=lastTime?1:1-Math.exp(-1.55*(t-lastTime)))
  lastTime=t
  const x=pos.x-originX,z=pos.z-originZ
  sky.position.copy(camera.position)
  const night=(1-Math.cos(pos.z*.0019+pos.x*.0027))*.5
  weather.night.value=night
  weather.time.value=t
  u.craft.value.set(x,z)
  u.origin.value.set(originX%16384,originZ%16384)
  u.back.value.set(-Math.sin(pos.yaw),Math.cos(pos.yaw))
  u.speed.value=Math.min(1,Math.abs(speed)/29)
  let closest=225
  for(const g of nearby){
   const squared=(pos.x-g.x)**2+(pos.z-g.z)**2
   if(squared<closest){
    closest=squared
    flood.position.set(g.x-originX,5,g.z-originZ)
   }
  }
  flood.intensity=90*(1-closest/225)**2
  flights.update(x,z,pos,t)
 }
 return {scene,quality,paint:color=>u.tint.value.set(color),resize,refresh,update,nearby,cache,skyMap,glowTexture,get originX(){return originX},get originZ(){return originZ}}
}
