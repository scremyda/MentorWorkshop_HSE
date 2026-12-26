import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {spray} from './spray.js'

export function glider(scene,skyMap,glowTexture){
 const craft=new T.Group()
 scene.add(craft)
 const env=skyMap?.clone()??null
 if(env){env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true}
 const coat=(color,metalness,roughness)=>new T.MeshStandardMaterial({
  color,envMap:env,metalness,roughness,envMapIntensity:.88
 })
 const hull=coat(0x64717c,.78,.29),shell=coat(0x343943,.74,.25)
 const jet=coat(0x171a21,.58,.39),red=coat(0xc4452c,.74,.26)
 const glass=coat(0x111b28,.77,.095),trim=coat(0xa49a8d,.81,.28)
 const beam=(c,k)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)})
 const blue=beam(0x47caff,2.3),tail=beam(0xff1912,4.7),plasma=beam(0xb5ecff,4.8)
 const parts=new Map(),glows=[]
 function make(g,material,x,y,z,rx=0,ry=0,rz=0){
  g.rotateZ(rz);g.rotateY(ry);g.rotateX(rx);g.translate(x,y,z)
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  g.deleteAttribute('uv')
  if(!parts.has(material))parts.set(material,[])
  parts.get(material).push(g)
 }
 function part(m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const radius=Math.min(.115,h*.31,w*.28,d*.25)
  make(radius<.024?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,2,radius),m,x,y,z,rx,ry,rz)
 }
 function fuselage(sections,material){
  const pos=[],idx=[]
  for(let i=0;i<sections.length;i++){
   const [z,w,y,h]=sections[i]
   for(let [vx,vy] of [[-.58,1],[.58,1],[1,.27],[.76,-.7],[0,-1],[-.76,-.7],[-1,.27]])pos.push(vx*w,y+h*vy,z)
   if(i>0)for(let j=0;j<7;j++){
    const a=i*7+j,b=i*7+(j+1)%7
    idx.push(a-7,a,b-7,b-7,a,b)
   }
  }
  const end=(sections.length-1)*7
  for(let j=1;j<=5;j++)idx.push(0,j,j+1,end,end+j+1,end+j)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
  const flat=g.toNonIndexed();flat.computeVertexNormals()
  make(flat,material,0,0,0)
 }
 fuselage([[-3,.04,-.08,.025],[-1.1,.68,.04,.34],[.27,.94,.13,.53],[1.48,.76,.07,.36],[1.72,.63,.04,.26]],hull)
 fuselage([[-1.96,.07,.2,.035],[-.52,.52,.43,.48],[.24,.47,.47,.56],[.96,.38,.51,.19],[1.08,.08,.38,.04]],shell)
 fuselage([[-1.72,.11,.24,.07],[-.52,.47,.51,.43],[.24,.425,.54,.52],[.95,.305,.565,.14]],glass)
 part(jet,0,.017,1.58,1.39,.59,.51)
 part(shell,0,-.232,1.63,1.06,.18,.48)
 part(jet,0,.1,1.855,1.235,.19,.105)
 part(tail,0,.122,1.914,1.12,.064,.022)
 part(beam(0xff6045,4),0,.116,1.93,1.08,.017,.014)
 part(hull,0,.972,.32,.58,.046,.075,.24)
 for(let i=0;i<6;i++){
  part(jet,0,.333+i*.053,1.69-i*.124,1.04-i*.074,.085,.121,.13)
  part(shell,0,.36+i*.053,1.675-i*.124,1.04-i*.074,.042,.108,.18)
 }
 for(let i=-4;i<=4;i++)part(shell,i*.112,-.107,1.847,.044,.12,.071)
 for(const s of [-1,1]){
  const X=s*1.37
  part(trim,s*.338,.862,.612,.033,.042,.786,.475,-s*.122)
  part(hull,s*.39,.693,.69,.053,.071,.775,.475,-s*.125)
  part(shell,s*.53,.43,1.03,.13,.2,1.18,.36,s*.052)
  part(jet,s*.92,.012,.56,1.26,.25,1.76,0,-s*.42,s*.12)
  part(shell,s*1.05,.166,.47,.94,.12,.51,0,-s*.42,s*.16)
  part(hull,X,.038,.08,.64,.52,3.68,-.026,s*.024,s*.13)
  part(shell,X,.28,.27,.59,.17,2.44,-.065)
  part(jet,X,.38,.13,.36,.05,1.64,-.065)
  part(red,X+s*.16,.398,.13,.039,.028,1.64,-.065)
  part(jet,X,.009,1.52,.669,.588,1.07)
  part(red,X+s*.22,.544,1.24,.113,1.04,.69,-.5,0,-s*.29)
  part(shell,X+s*.256,.576,1.55,.102,.968,.145,-.47,0,-s*.29)
  part(trim,X+s*.364,.993,1.59,.11,.043,.48,-.5,0,-s*.29)
  part(hull,s*1.085,.4,.38,.26,.19,2,-.11,-s*.23)
  for(let i=0;i<6;i++)part(jet,X,.417,1.41-i*.108,.45,.064,.065)
  for(let i=0;i<3;i++)part(trim,s*.971,.164,1.05+i*.132,.47,.047,.045,0,-s*.39)
  for(const [r,d,depth,m] of [[.394,1.77,.78,hull],[.401,1.72,.084,shell],[.399,2.039,.067,jet],
    [.377,2.154,.136,shell],[.342,2.195,.13,jet],[.292,2.242,.11,hull],[.266,2.273,.079,jet],
    [.199,2.315,.067,blue],[.146,2.344,.064,plasma]]){
   make(new T.CylinderGeometry(r,r,depth,32),m,X,0,d,Math.PI/2)
  }
  for(const [r,d,thick,m] of [[.321,2.257,.018,trim],[.247,2.313,.01,blue],[.369,2.201,.021,hull]]){
   make(new T.TorusGeometry(r,thick,6,36),m,X,0,d)
  }
  for(let j=0;j<14;j++){
   const a=j/14*Math.PI*2
   part(shell,X+.39*Math.sin(a),.39*Math.cos(a),1.946,.048,.023,.32,0,0,-a)
   part(trim,X+.35*Math.sin(a),.35*Math.cos(a),2.225,.034,.034,.042,0,0,-a)
  }
  const g=new T.Sprite(new T.SpriteMaterial({
   map:glowTexture,color:0x31aeff,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.61
  }))
  glows.push(g);craft.add(g);g.position.set(X,0,2.44);g.scale.set(1.46,1.46,1)
 }
 for(const [mat,geos] of parts){
  craft.add(new T.Mesh(mergeGeometries(geos),mat))
  for(const g of geos)g.dispose()
 }
 const lamp=new T.PointLight(0x349eff,2.7,4.8);lamp.position.set(0,1.9,3.7);craft.add(lamp)
 const backlight=new T.PointLight(0xff1f0b,.46,1.5);backlight.position.set(0,.19,2.41);craft.add(backlight)
 const mist=spray(craft)
 function paint(color){
  const tint=new T.Color(color)
  lamp.color.copy(tint)
  blue.color.copy(tint).multiplyScalar(2.3)
  plasma.color.copy(tint).lerp(new T.Color(1,1,1),.42).multiplyScalar(4)
  mist.tint.value.copy(tint)
  for(const glow of glows)glow.material.color.copy(tint)
 }
 function update(x,z,t,yaw,bank,speed,height){
  craft.position.set(x,1.08+.077*Math.sin(t*2.6),z)
  craft.rotation.set(.015+.011*Math.sin(t*1.8)+Math.abs(speed)*.0006,-yaw,-bank*.34,'YXZ')
  mist.time.value=t
  mist.height.value=height
  mist.power.value=Math.min(1,Math.abs(speed)/34)
  mist.surge.value=T.MathUtils.smoothstep(speed,43,92)
  lamp.intensity=2.5+mist.surge.value*4
 }
 return {update,paint,quality:preset=>mist.setCount(preset.spray)}
}
