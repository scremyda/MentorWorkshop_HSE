import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export function glider(scene,skyMap,glowTexture){
 const craft=new T.Group()
 scene.add(craft)
 const env=skyMap.clone();env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true
 const coat=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,envMap:env,metalness,roughness,envMapIntensity:2.5})
 const hull=coat(0xecf4ff,.52,.24),shell=coat(0x273247,.72,.19),jet=coat(0x141829,.48,.32),glass=coat(0x263344,.8,.065),red=coat(0xff1536,.32,.27)
 const beam=(c,k)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)})
 const blue=beam(0x00caff,5),tail=beam(0xff1230,5),plasma=beam(0x92faff,5)
 function make(g,material,x,y,z,rx=0,ry=0,rz=0){
  const obj=new T.Mesh(g,material);obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);craft.add(obj);return obj
 }
 function part(m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  return make(new RoundedBoxGeometry(w,h,d,2,Math.min(.1,h*.28,w*.28,d*.25)),m,x,y,z,rx,ry,rz)
 }
 function fuselage(sections,material){
  const pos=[],idx=[]
  for(let i=0;i<sections.length;i++){
   const [z,w,y,h]=sections[i]
   for(let [vx,vy] of [[-.58,1],[.58,1],[1,.27],[.76,-.7],[0,-1],[-.76,-.7],[-1,.27]])pos.push(vx*w,y+h*vy,z)
   if(i>0)for(let j=0;j<7;j++){
    const a=i*7+j,b=i*7+(j+1)%7
    idx.push(a-7,b-7,a,b-7,b,a)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
  const flat=g.toNonIndexed();flat.computeVertexNormals();material.side=T.DoubleSide
  make(flat,material,0,0,0)
 }
 fuselage([[-3,.05,-.08,.03],[-1.1,.7,.04,.32],[.42,.92,.13,.49],[1.55,.72,.07,.34],[1.7,.6,.06,.24]],hull)
 fuselage([[-1.98,.04,.17,.07],[-.43,.48,.4,.43],[.23,.48,.4,.55],[.92,.38,.43,.19],[1.14,.08,.3,.04]],glass)
 part(jet,0,.09,1.53,1.36,.54,.44)
 part(tail,0,.17,1.77,1.16,.062,.045)
 for(let i=0;i<7;i++)part(shell,0,.32+i*.045,1.69-i*.112,1-i*.055,.075,.104,.08)
 const plumes=[]
 for(const s of [-1,1]){
  const X=s*1.37
  part(shell,s*.93,.08,.66,1.27,.21,1.65,0,-s*.42,s*.12)
  part(red,s*1.05,.19,.47,.94,.12,.51,0,-s*.42,s*.16)
  part(hull,X,.045,.08,.57,.52,3.68,-.026,s*.024,s*.13)
  part(shell,X,.28,.27,.59,.17,2.44,-.065)
  part(blue,X,.38,.13,.065,.025,1.64,-.065)
  part(jet,X,.01,1.63,.64,.59,1.08)
  part(red,X+s*.22,.52,1.23,.105,.93,.73,-.5,0,-s*.29)
  part(tail,X+s*.31,.94,1.47,.07,.065,.51,-.5,0,-s*.29)
  part(hull,s*1.1,.4,.38,.24,.19,2,-.11,-s*.23)
  for(let i=0;i<5;i++)part(jet,X,.43,1.41-i*.115,.46,.064,.056)
  for(const [r,d,m] of [[.34,2.12,shell],[.29,2.21,blue],[.23,2.24,jet],[.16,2.26,plasma]]){
   make(new T.CylinderGeometry(r,r,.13,16),m,X,0,d,Math.PI/2)
  }
  const g=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:0x16dfff,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  craft.add(g);g.position.set(X,0,2.42);g.scale.set(1.85,1.85,1)
  const plume=make(new T.ConeGeometry(.2,1,20),new T.MeshBasicMaterial({color:0x0bdeff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),X,0,2.5,Math.PI/2)
  plumes.push(plume)
 }
 const lamp=new T.PointLight(0x16cdff,6,6);lamp.position.set(0,2,3);craft.add(lamp)
 function update(x,z,t,yaw,bank,speed){
  craft.position.set(x,1.08+.095*Math.sin(t*2.6),z)
  craft.rotation.set(.015+.011*Math.sin(t*1.8)+Math.abs(speed)*.0006,-yaw,-bank*.34,'YXZ')
  for(const plume of plumes){
   plume.scale.y=.46+Math.abs(speed)*.084+.2*Math.sin(t*32)
   plume.position.z=2.27+plume.scale.y*.5
  }
 }
 return {update}
}
